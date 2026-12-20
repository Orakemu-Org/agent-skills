// Checks the starter's state rules (the prototype-config and prototype-state
// script blocks) without a browser. Run: node --test skills/interactive-prototype/tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const html = readFileSync(
  fileURLToPath(new URL("../assets/prototype-starter.html", import.meta.url)),
  "utf8",
);
const block = (id) => {
  const match = html.match(
    new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`),
  );
  assert.ok(match, `script block ${id} is missing`);
  return match[1];
};

// One fresh context per call, so a test can change CONFIG freely.
function load(editConfig = (config) => config) {
  const context = vm.createContext({});
  vm.runInContext(
    `${block("prototype-config")}\n${block("prototype-state")}\n;globalThis.api = { CONFIG, validateConfig, normalise, defaultState, stateHash, parseHash, escapeHtml };`,
    context,
  );
  const api = context.api;
  api.CONFIG = editConfig(structuredClone(api.CONFIG));
  return api;
}

const BROWSER = (config) => ({
  ...config,
  FRAME: {
    kind: "browser",
    url: "app.example.com",
    viewports: { desktop: 1280, mobile: 390 },
  },
});

test("the starter's configuration is valid as shipped", () => {
  const { CONFIG, validateConfig } = load();
  assert.doesNotThrow(() => validateConfig(CONFIG));
});

test("a phone has no viewport; a browser opens on its first viewport", () => {
  const phone = load();
  assert.equal(phone.defaultState(phone.CONFIG).viewport, null);
  const web = load(BROWSER);
  assert.doesNotThrow(() => web.validateConfig(web.CONFIG));
  assert.equal(web.defaultState(web.CONFIG).viewport, "desktop");
  assert.equal(
    web.normalise({ viewport: "mobile" }, web.CONFIG).viewport,
    "mobile",
  );
  assert.equal(
    web.normalise({ viewport: "watch" }, web.CONFIG).viewport,
    "desktop",
  );
  assert.equal(
    phone.normalise({ viewport: "mobile" }, phone.CONFIG).viewport,
    null,
  );
});

test("bad frames and reserved keys are refused", () => {
  const cases = [
    (config) => ({ ...config, FRAME: { kind: "tablet" } }),
    (config) => ({ ...config, FRAME: { kind: "browser", viewports: {} } }),
    (config) => ({
      ...config,
      FRAME: { kind: "browser", viewports: { desktop: "wide" } },
    }),
    (config) => ({
      ...config,
      INPUTS: [{ ...config.INPUTS[0], key: "viewport" }],
    }),
  ];
  for (const edit of cases) {
    const { CONFIG, validateConfig } = load(edit);
    assert.throws(() => validateConfig(CONFIG), /Prototype configuration/);
  }
});

test("a link restores the state that produced it", () => {
  const { CONFIG, normalise, stateHash, parseHash } = load(BROWSER);
  const state = normalise(
    { scenario: "tight", summary: "S2", compare: "list", viewport: "mobile" },
    CONFIG,
  );
  assert.deepEqual(normalise(parseHash(stateHash(state)), CONFIG), state);
});

test("a hostile link falls back to the defaults", () => {
  const { CONFIG, normalise, defaultState, parseHash } = load(BROWSER);
  const hostile = parseHash(
    "#" +
      encodeURIComponent(
        '{"scenario":"<img onerror=x>","amount":"<b>","summary":"S9","order":["context","context",1],"compare":"__proto__","viewport":{},"__proto__":{"polluted":true}}',
      ),
  );
  const state = normalise(hostile, CONFIG);
  const defaults = defaultState(CONFIG);
  assert.equal(state.scenario, defaults.scenario);
  assert.equal(state.amount, defaults.amount);
  assert.equal(state.summary, defaults.summary);
  assert.equal(state.compare, null);
  assert.equal(state.viewport, "desktop");
  assert.deepEqual([...state.order], ["context", "summary", "list"]);
  assert.equal({}.polluted, undefined);
  assert.equal(
    normalise(parseHash("#%E0%A4%A"), CONFIG).scenario,
    defaults.scenario,
  );
});

test("moving a preset's input marks the scenario Custom", () => {
  const { CONFIG, normalise } = load();
  assert.equal(
    normalise({ scenario: "tight", amount: 999 }, CONFIG).scenario,
    "custom",
  );
  assert.equal(
    normalise({ scenario: "tight", amount: 450 }, CONFIG).scenario,
    "tight",
  );
});

test("notes in the starter start closed", () => {
  const notes = [...html.matchAll(/<details class="note-section"([^>]*)>/g)];
  assert.ok(notes.length > 0, "the starter shows how a note looks");
  for (const [, attributes] of notes)
    assert.doesNotMatch(attributes, /\bopen\b/);
});
