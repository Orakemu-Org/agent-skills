#!/usr/bin/env node
// Composes coverage-audit captures into labelled HTML sheets: one row per
// layout, one column per view and scenario. Dependency-free; run it with
// Node 20 or newer.
import {
  existsSync,
  readdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs as parseNodeArgs } from "node:util";

const USAGE = `Usage: make-audit-sheets.mjs <capture-folder> [options]

Reads every <row>-<column>.png in the folder (skipping sheet-*.png) and writes
sheet-1.html, sheet-2.html, ... next to them. An optional order.json in the
folder sets the order and labels:
  { "rows": [["key", "Label"]], "cols": [["key", "Label"]] }

Options:
  --row-parts <n>        Dash-separated name parts that form the row key. Default 2.
  --rows-per-sheet <n>   Default 6.
  --cols-per-sheet <n>   Default 4.
  --title <text>         Default "Coverage audit".
  --help                 Show this text.

Prints the written sheet paths, one per line. Exit codes: 0 written, 1 error.`;

const COLUMN_WIDTH = 240;

const escapeHtml = (text) =>
  String(text).replace(
    /[&<>"]/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[character],
  );

function positiveInteger({ flag, value }) {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number <= 0)
    throw new Error(`${flag} must be a positive whole number, got "${value}"`);
  return number;
}

export function parseArgs(argv) {
  const { values, positionals } = parseNodeArgs({
    args: argv,
    allowPositionals: true,
    options: {
      "row-parts": { type: "string", default: "2" },
      "rows-per-sheet": { type: "string", default: "6" },
      "cols-per-sheet": { type: "string", default: "4" },
      title: { type: "string", default: "Coverage audit" },
      help: { type: "boolean", default: false },
    },
  });
  if (values.help) return { help: true };
  if (positionals.length !== 1 || !positionals[0])
    throw new Error("Give exactly one capture folder");
  return {
    dir: positionals[0],
    rowParts: positiveInteger({
      flag: "--row-parts",
      value: values["row-parts"],
    }),
    rowsPerSheet: positiveInteger({
      flag: "--rows-per-sheet",
      value: values["rows-per-sheet"],
    }),
    colsPerSheet: positiveInteger({
      flag: "--cols-per-sheet",
      value: values["cols-per-sheet"],
    }),
    title: values.title,
  };
}

function orderingEntries({ name, entries }) {
  if (entries === undefined) return undefined;
  if (!Array.isArray(entries)) throw new Error(`"${name}" must be a list`);
  for (const entry of entries) {
    const valid =
      Array.isArray(entry) &&
      entry.length === 2 &&
      typeof entry[0] === "string" &&
      entry[0].length > 0 &&
      typeof entry[1] === "string";
    if (!valid)
      throw new Error(
        `"${name}" entries must be ["key", "Label"], got ${JSON.stringify(entry)}`,
      );
  }
  if (new Set(entries.map(([key]) => key)).size !== entries.length)
    throw new Error(`"${name}" has duplicate keys`);
  return entries;
}

export function readOrdering(path) {
  try {
    const ordering = JSON.parse(readFileSync(path, "utf8"));
    if (
      ordering === null ||
      typeof ordering !== "object" ||
      Array.isArray(ordering)
    )
      throw new Error("expected an object with rows and cols");
    const unknown = Object.keys(ordering).filter(
      (key) => key !== "rows" && key !== "cols",
    );
    if (unknown.length) throw new Error(`unknown key "${unknown[0]}"`);
    return {
      rows: orderingEntries({ name: "rows", entries: ordering.rows }),
      cols: orderingEntries({ name: "cols", entries: ordering.cols }),
    };
  } catch (error) {
    throw new Error(`Invalid order.json: ${error.message}`, { cause: error });
  }
}

function pngSize(path) {
  const imageBytes = readFileSync(path);
  if (imageBytes.toString("ascii", 1, 4) !== "PNG")
    throw new Error(`${path} is not a PNG`);
  return {
    width: imageBytes.readUInt32BE(16),
    height: imageBytes.readUInt32BE(20),
  };
}

function renderAuditSheet({
  rows,
  columns,
  cells,
  widths,
  scale,
  title,
  sheetNumber,
  sheetCount,
}) {
  const head = `<div></div>${columns.map(([, label]) => `<div class="h">${escapeHtml(label)}</div>`).join("")}`;
  const body = rows
    .map(
      ([rowKey, rowLabel]) =>
        `<div class="r">${escapeHtml(rowLabel)}</div>${columns
          .map(([columnKey]) => {
            const filename = cells.get(`${rowKey}|${columnKey}`);
            return filename
              ? `<img src="${escapeHtml(filename)}" width="${Math.round(widths.get(filename) * scale)}" alt="${escapeHtml(`${rowLabel} ${columnKey}`)}">`
              : '<div class="missing">missing</div>';
          })
          .join("")}`,
    )
    .join("");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title)} ${sheetNumber}</title><style>
body{margin:0;padding:20px;background:#fff;font-family:-apple-system,sans-serif}
h1{font-size:18px;margin:0 0 12px}
.g{display:grid;grid-template-columns:90px repeat(${columns.length},${COLUMN_WIDTH}px);gap:10px;align-items:start}
.h{font-size:12px;font-weight:600}.r{font-size:13px;font-weight:700;padding-top:8px}
img{height:auto;display:block;border-radius:10px;outline:1px solid #eee}
.missing{font-size:12px;color:#c62828;border:1px dashed #c62828;border-radius:10px;padding:16px}
</style></head><body><h1>${escapeHtml(title)} · sheet ${sheetNumber} of ${sheetCount}</h1>
<div class="g">${head}${body}</div></body></html>`;
}

const chunk = ({ list, size }) =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, index) =>
    list.slice(index * size, (index + 1) * size),
  );

export function main({ argv = process.argv.slice(2) } = {}) {
  const args = parseArgs(argv);
  if (args.help) {
    console.log(USAGE);
    return [];
  }
  const files = readdirSync(args.dir).filter(
    (filename) => filename.endsWith(".png") && !filename.startsWith("sheet-"),
  );
  if (!files.length) throw new Error(`No .png captures in ${args.dir}`);

  const cells = new Map();
  const rowKeys = new Set();
  const colKeys = new Set();
  for (const filename of files) {
    const parts = filename.slice(0, -4).split("-");
    if (parts.length <= args.rowParts) {
      console.warn(
        `Skipping ${filename}: needs more than ${args.rowParts} name parts`,
      );
      continue;
    }
    const row = parts.slice(0, args.rowParts).join("-");
    const col = parts.slice(args.rowParts).join("-");
    rowKeys.add(row);
    colKeys.add(col);
    cells.set(`${row}|${col}`, filename);
  }
  if (!cells.size) throw new Error(`No usable captures in ${args.dir}`);

  // One scale for every capture, so a narrower crop stays narrower.
  const widths = new Map(
    [...cells.values()].map((filename) => [
      filename,
      pngSize(join(args.dir, filename)).width,
    ]),
  );
  const scale = COLUMN_WIDTH / Math.max(...widths.values());

  const orderPath = join(args.dir, "order.json");
  const order = existsSync(orderPath) ? readOrdering(orderPath) : {};
  const label = (key) => key.split("-").join(" · ");
  const orderedKeys = ({ listed = [], discovered }) => [
    ...listed,
    ...[...discovered]
      .filter((key) => !listed.some(([existing]) => existing === key))
      .map((key) => [key, label(key)]),
  ];
  const rows = orderedKeys({ listed: order.rows, discovered: rowKeys });
  const cols = orderedKeys({ listed: order.cols, discovered: colKeys });
  for (const [key] of rows)
    if (!rowKeys.has(key))
      console.warn(`order.json row "${key}" has no captures`);
  for (const [key] of cols)
    if (!colKeys.has(key))
      console.warn(`order.json column "${key}" has no captures`);

  const sheets = chunk({ list: cols, size: args.colsPerSheet }).flatMap(
    (columns) =>
      chunk({ list: rows, size: args.rowsPerSheet }).map((sheetRows) => [
        sheetRows,
        columns,
      ]),
  );
  const written = sheets.map(([sheetRows, columns], index) => {
    const sheetNumber = index + 1;
    const outputPath = join(args.dir, `sheet-${sheetNumber}.html`);
    writeFileSync(
      outputPath,
      renderAuditSheet({
        rows: sheetRows,
        columns,
        cells,
        widths,
        scale,
        title: args.title,
        sheetNumber,
        sheetCount: sheets.length,
      }),
    );
    return outputPath;
  });
  if (written.length) console.log(written.join("\n"));
  return written;
}

// Skills are installed behind a symlink, so compare resolved paths.
function invokedDirectly() {
  try {
    return (
      realpathSync(process.argv[1]) ===
      realpathSync(fileURLToPath(import.meta.url))
    );
  } catch {
    return false;
  }
}

if (invokedDirectly())
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
