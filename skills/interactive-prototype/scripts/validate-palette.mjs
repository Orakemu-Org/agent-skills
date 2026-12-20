#!/usr/bin/env node
// Checks whether chart colors can be told apart: lightness band, chroma,
// contrast against the chart surface, and separation for normal and
// color-blind vision. Dependency-free; run it with Node 20 or newer.
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs as parseNodeArgs } from "node:util";

const USAGE = `Usage: validate-palette.mjs "<hex,hex,...>" [options]

Colors are six-digit hex values in segment order, at least two.

Options:
  --surface <hex>   Chart background. Default #ffffff, or #1a1a19 in dark mode.
  --mode <mode>     light (default) or dark. Selects the lightness band.
  --pairs <pairs>   adjacent (default, linear bars), cyclic (rings and pies,
                    also checks last against first) or all.
  --help            Show this text.

Exit codes: 0 every check passes, 1 a WARN or FAIL, 2 invalid arguments.`;

export const COLOR_MODES = { LIGHT: "light", DARK: "dark" };
export const PAIR_MODES = {
  ADJACENT: "adjacent",
  CYCLIC: "cyclic",
  ALL: "all",
};
export const PALETTE_VERDICTS = { PASS: "PASS", WARN: "WARN", FAIL: "FAIL" };

const LIGHTNESS = {
  [COLOR_MODES.LIGHT]: [0.43, 0.77],
  [COLOR_MODES.DARK]: [0.48, 0.67],
};
const CHROMA_MIN = 0.1;
const CVD_PASS = 8;
const CVD_FAIL = 6;
const NORMAL_MIN = 15;
const CONTRAST_MIN = 3;

// Machado et al. 2009, severity 1.0, applied to linear sRGB.
const CVD = {
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
};

const HEX = /^#?[0-9a-f]{6}$/i;
const isHex = (value) => typeof value === "string" && HEX.test(value);

export function hexToLinear(hexColor) {
  if (!isHex(hexColor))
    throw new Error(`"${hexColor}" is not a six-digit hex color`);
  const digits = hexColor.replace(/^#/, "");
  return [0, 2, 4].map((channelIndex) => {
    const channel =
      parseInt(digits.slice(channelIndex, channelIndex + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
}

const luminance = ([red, green, blue]) =>
  0.2126 * red + 0.7152 * green + 0.0722 * blue;

export function contrast({ first, second }) {
  const firstLuminance = luminance(first);
  const secondLuminance = luminance(second);
  return (
    (Math.max(firstLuminance, secondLuminance) + 0.05) /
    (Math.min(firstLuminance, secondLuminance) + 0.05)
  );
}

function linearToOklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const simulate = ({ rgb, matrix }) =>
  matrix.map((row) =>
    clamp01(row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2]),
  );
const deltaE = ({ first, second }) =>
  100 *
  Math.hypot(first[0] - second[0], first[1] - second[1], first[2] - second[2]);

function pairsOf({ count, mode }) {
  const pairs = [];
  for (let i = 0; i < count; i++)
    for (let j = i + 1; j < count; j++)
      if (mode === PAIR_MODES.ALL || j === i + 1) pairs.push([i, j]);
  if (mode === PAIR_MODES.CYCLIC && count > 2) pairs.push([count - 1, 0]);
  return pairs;
}

export function evaluatePalette({ colors, surface, mode, pairs }) {
  const linearColors = colors.map(hexToLinear);
  const labColors = linearColors.map(linearToOklab);
  const linearSurface = hexToLinear(surface);
  const results = [];
  const report = ({ status, check, detail }) =>
    results.push({ status, check, detail });

  const [lo, hi] = LIGHTNESS[mode];
  colors.forEach((hex, i) => {
    const [L, a, b] = labColors[i];
    const C = Math.hypot(a, b);
    report({
      status:
        L >= lo && L <= hi ? PALETTE_VERDICTS.PASS : PALETTE_VERDICTS.FAIL,
      check: "lightness",
      detail: `${hex} L=${L.toFixed(3)} (band ${lo}-${hi})`,
    });
    report({
      status: C >= CHROMA_MIN ? PALETTE_VERDICTS.PASS : PALETTE_VERDICTS.FAIL,
      check: "chroma",
      detail: `${hex} C=${C.toFixed(3)} (min ${CHROMA_MIN})`,
    });
    const contrastRatio = contrast({
      first: linearColors[i],
      second: linearSurface,
    });
    report({
      status:
        contrastRatio >= CONTRAST_MIN
          ? PALETTE_VERDICTS.PASS
          : PALETTE_VERDICTS.WARN,
      check: "contrast",
      detail: `${hex} ${contrastRatio.toFixed(2)}:1 vs ${surface} (min ${CONTRAST_MIN}:1)`,
    });
  });

  for (const [i, j] of pairsOf({ count: colors.length, mode: pairs })) {
    const pair = `${colors[i]} / ${colors[j]}`;
    const cvd = Math.min(
      ...Object.values(CVD).map((matrix) =>
        deltaE({
          first: linearToOklab(simulate({ rgb: linearColors[i], matrix })),
          second: linearToOklab(simulate({ rgb: linearColors[j], matrix })),
        }),
      ),
    );
    report({
      status:
        cvd >= CVD_PASS
          ? PALETTE_VERDICTS.PASS
          : cvd >= CVD_FAIL
            ? PALETTE_VERDICTS.WARN
            : PALETTE_VERDICTS.FAIL,
      check: "cvd",
      detail: `${pair} dE=${cvd.toFixed(1)} (pass ${CVD_PASS}, fail below ${CVD_FAIL})`,
    });
    const normal = deltaE({ first: labColors[i], second: labColors[j] });
    report({
      status:
        normal >= NORMAL_MIN ? PALETTE_VERDICTS.PASS : PALETTE_VERDICTS.FAIL,
      check: "normal",
      detail: `${pair} dE=${normal.toFixed(1)} (min ${NORMAL_MIN})`,
    });
  }

  return {
    results,
    verdict: results.some((result) => result.status === PALETTE_VERDICTS.FAIL)
      ? PALETTE_VERDICTS.FAIL
      : results.some((result) => result.status === PALETTE_VERDICTS.WARN)
        ? PALETTE_VERDICTS.WARN
        : PALETTE_VERDICTS.PASS,
  };
}

export function parseArgs(argv) {
  const { values, positionals } = parseNodeArgs({
    args: argv,
    allowPositionals: true,
    options: {
      mode: { type: "string", default: COLOR_MODES.LIGHT },
      surface: { type: "string" },
      pairs: { type: "string", default: PAIR_MODES.ADJACENT },
      help: { type: "boolean", default: false },
    },
  });
  if (values.help) return { help: true };

  const colors = positionals.flatMap((value) =>
    value
      .split(",")
      .map((color) => color.trim())
      .filter(Boolean),
  );
  if (colors.length < 2) throw new Error("Give at least two colors");
  const invalid = colors.find((color) => !isHex(color));
  if (invalid) throw new Error(`"${invalid}" is not a six-digit hex color`);
  if (!Object.values(COLOR_MODES).includes(values.mode))
    throw new Error(`--mode must be light or dark, got "${values.mode}"`);
  if (!Object.values(PAIR_MODES).includes(values.pairs))
    throw new Error(
      `--pairs must be adjacent, cyclic or all, got "${values.pairs}"`,
    );
  const surface =
    values.surface ??
    (values.mode === COLOR_MODES.DARK ? "#1a1a19" : "#ffffff");
  if (!isHex(surface))
    throw new Error(`--surface "${surface}" is not a six-digit hex color`);

  return { colors, mode: values.mode, surface, pairs: values.pairs };
}

export function main({ argv = process.argv.slice(2) } = {}) {
  let options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(`${error.message}\n\n${USAGE}`);
    return 2;
  }
  if (options.help) {
    console.log(USAGE);
    return 0;
  }
  const { results, verdict } = evaluatePalette(options);
  for (const result of results)
    console.log(
      `${result.status.padEnd(4)}  ${result.check.padEnd(9)}  ${result.detail}`,
    );
  const count = (status) =>
    results.filter((result) => result.status === status).length;
  console.log(
    `\n${verdict}: ${count(PALETTE_VERDICTS.FAIL)} failing, ${count(PALETTE_VERDICTS.WARN)} warnings (${options.mode} mode, ${options.pairs} pairs)`,
  );
  return verdict === PALETTE_VERDICTS.PASS ? 0 : 1;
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

if (invokedDirectly()) process.exitCode = main();
