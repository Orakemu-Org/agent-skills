# Prototype starter

`assets/prototype-starter.html` is one hand-edited file: no build, no dependencies, and it runs in a browser or a sandboxed frame as it is. Copy it to `<mockups folder>/prototype.html`, set `CONFIG.FRAME`, then replace every `REPLACE` note with the feature's own content: the tokens and fonts at the top, the example styles, `CONFIG`, `numbers()`, the variants and `renderApp()`.

## Layout

- **Controls panel (left):** the scenario controls, the viewport switch (browser frame only), one collapsible group per decision with its current choice in the header, the section order, and "Copy my screen as text". The panel's intro line is where you say that numbers are mock data and which parts of the frame are visual context only. The panel scrolls on its own and the frames stay in view, so a control far down the panel shows its effect without scrolling back up. Keep it that way when the layout changes.
- **Frame (right):** what `CONFIG.FRAME` names.
  - `{ kind: "phone" }`: about 350 × 740 px, with a status bar, the app's header, the sections in order, and a tab bar.
  - `{ kind: "browser", url, height, viewports }`: a browser window with a toolbar and address bar, as wide as the chosen viewport (`viewports: { desktop: 1280, tablet: 820, mobile: 390 }`; the first is the default) and `height` tall, default 800. The page scrolls inside the window. A window wider than the stage is scaled down to fit it with CSS `zoom`; the viewport switch only appears with more than one viewport.
  - The header and navigation come from `renderApp()`, which has an example for each kind; delete the one you don't use. Navigation is visual context; replace it with working controls when navigation is part of the decision.
- **Side-by-side view:** every group has a "Show side by side" switch that draws each of its variants in its own full-size frame. The caption above each frame picks that variant. One group is compared at a time. Phones sit on one row: three need a window about 1,500 px wide, and in a narrower one the row scrolls sideways, so tell the user when a comparison needs scrolling. Browser windows stack, one above the other, each scaled to the stage's width.
- **Notes (below):** optional. Each note is a `<details class="note-section">`, closed by default, for an idea parked for later ("Not in this version") or anything else that must stay on the page but is not the product. Delete the section when there are no notes.

There is no explanation column. What a variant builds on and what it leaves open belong in the chat report.

## How the file is organised

Three script blocks, in this order:

1. `prototype-config`: the `CONFIG` object, plain data. Most edits happen here.
2. `prototype-state`: pure rules with no DOM access, mainly `validateConfig()` and `normalise()`. This skill's `tests/starter.test.mjs` loads this block in Node, so keep it free of `document` and `window`.
3. `prototype-app`: `numbers()`, the `VARIANTS` render functions, `ACTIONS`, `renderApp()`, and the rendering and wiring.

The frames are redrawn on every change, so every element inside them is replaced. The controls are built once and updated in place, which is why a slider keeps working while it is dragged and focus, open groups and scroll survive.

**Keys share one namespace.** Every input key and every group key becomes a field of the state, next to `scenario`, `order`, `compare` and `viewport`. Two of them cannot have the same name, and the page refuses to load when they do. Name an input after what it measures (`goalCount`) and a group after the part it decides (`goals`).

## Editing recipes

### Add a variant to a group

1. Add `{ id, name, hint }` to the group's `options` in `CONFIG.GROUPS`. `name` is the direction name, `hint` one short line. IDs are the group's letter plus a number and are unique across the whole file.
2. Add a render function under the same ID in `VARIANTS[<group key>]`. It receives `(current, n, index)`: the state this frame is drawn with, the result of `numbers(current)`, and the frame's position on the stage. It returns HTML.

The first option is the default. To change the default, move the option to the top and renumber the group. A group whose section can be left out ends with a "Hidden" option that renders an empty string.

### Add a group

1. Add `{ key, title, options }` to `CONFIG.GROUPS`. Add `open: true` to show it expanded on load (the first group always is).
2. If the group is a section of the screen, add `VARIANTS[key]` with one function per option, and add the same key to `CONFIG.SECTIONS`.
3. If the group decides a flow (how adding works, for example), it needs no `VARIANTS` entry and no section. Other render functions and actions branch on the chosen option instead. Read it from `current[key]`, the state the frame was drawn with, never from the global `state`: in the side-by-side view each frame has its own value. Name the option IDs once (`const ADD_INLINE = "A2"`), so renumbering a group means changing one line.

### Add a section that has no variants

Add its key and label to `CONFIG.SECTIONS` and a render function to `STATIC_SECTIONS`. It receives the same `(current, n, index)`.

### Add an input or a scenario

- **Slider:** an entry in `CONFIG.INPUTS` with `type: "range"`, `min`, `max`, `step`, `default`, and `unit` (`"currency"`, formatted with `CONFIG.LOCALE` and `CONFIG.CURRENCY`; `"percent"`; or left out for a plain number). The panel shows the current value next to the label.
- **Thresholds** (`{ value, label }`) mark where the screen changes state. They are drawn as tick marks under the slider and named in one line: "Changes at $600 tight below · $200 short below". Phrase each label so it reads after its value. A threshold at the slider's minimum is not drawn.
- **Toggle:** an entry with `type: "toggle"`, `default`, and an optional `hint`.
- **Scenario:** an entry in `CONFIG.SCENARIOS` with a `label` and the inputs it sets. Inputs a preset leaves out keep their current value. Chips appear in this order, and the page opens on the first one unless `CONFIG.DEFAULT_SCENARIO` names another. The opening preset's values win over each input's `default`, which only applies to inputs that preset leaves out.
- **Custom:** the key `custom` is reserved. The panel switches to it when an input no longer matches what the active preset sets. Changing an input that the preset does not name leaves the preset active.
- Update `numbers()` so the screen reacts, and `stateLine()` so the panel shows the resulting state.

The panel is in the language you and the user work in, including scenario labels. The state line may quote the product's own status word.

### Make something clickable

Draw it as `<button data-action="name" data-focus-id="some-id">` and add `name` to `ACTIONS`. An action receives:

| Argument  | What it is                                                       |
| --------- | ---------------------------------------------------------------- |
| `target`  | the clicked element                                              |
| `device`  | the frame it sits in                                             |
| `current` | the state that frame was drawn with; read choices from it        |
| `index`   | the frame's position on the stage                                |
| `event`   | the click or key event                                           |
| `form`    | the enclosing `data-enter` wrapper, or `null` (see Build a form) |

An action changes state only through `commit(patch)`. The redraw that follows replaces `target` and everything else in the frames, so read what you need from them first.

**Focus.** An element with a `data-focus-id` gets focus back after a redraw. To move focus somewhere else, pass it to commit: `commit(patch, { focus: "name-field", device })` focuses the element with that focus ID in the same frame.

**Scroll.** The screen keeps its scroll position across redraws. Mark any other scrolling element with `data-keep-scroll="some-name"` (a tile row, a carousel) to keep its position too.

**IDs.** In the side-by-side view the same markup is drawn once per frame. Where an `id` is needed (`aria-describedby`, `aria-labelledby`), add `index` to it: `id="name-error-${index}"`.

### Open a sheet or dialog

```js
openSheet({
  device,
  focusId: target.dataset.focusId,
  title: "Title",
  body: `<p>…</p><button class="btn primary" data-action="close-sheet">Close</button>`,
});
```

In a phone it is a bottom sheet; in a browser window the same call draws a centred dialog. It opens inside the frame it was triggered from, makes the rest of the page inert, moves focus to its first control, scrolls when its content is taller than the frame, and closes on Escape, on a click outside it, and on any `commit()`. Focus then returns to the element with that `focusId`, or to the copy button when it is gone.

For the next step of a flow, call `openSheet()` again from an action inside the sheet and leave `focusId` out: the content is replaced and the original opener stays the place focus returns to.

### Build a form

Do not use `<form>`: a sandboxed frame blocks form submission, so the submit handler never runs. Wrap the fields in an element that names the actions instead:

```html
<div data-enter="save-goal" data-escape="cancel-goal">
  <label>Name <input data-focus-id="goal-name" /></label>
  <button data-action="save-goal">Save</button>
</div>
```

Enter in a text field runs the `data-enter` action and Escape runs the `data-escape` action. A click on the button runs the same action with the button as `target`, so read the fields from `form`, the wrapper, which both paths provide. Inside a sheet, leave `data-escape` out: Escape already closes the sheet.

Read the field values in the action (`form.querySelector("input").value`) before calling `commit()`. Do not commit while the user is typing: the redraw replaces the field and loses the text.

An inline form that opens and closes needs somewhere to keep "is it open". A state field survives a shared link; a variable in the script does not. Either way it is shared by every frame in the side-by-side view, so the form opens in all of them.

### Build a flow (add, edit, delete)

Flows are built per feature in the Deepen stage. Keep the data they change in state (next recipe) and change it through `commit()`. Then check each of these:

- [ ] A destructive action asks for confirmation first.
- [ ] Cancel and Escape keep the data unchanged.
- [ ] Errors appear beside the input and are announced: call `announce("…")` after `commit()`, in the product's language. Every redraw writes the state line to the same live region, so a message set before the commit is lost.
- [ ] Every total that depends on the data updates together, because it comes from `numbers()`.
- [ ] An edit marks the scenario as Custom.
- [ ] It works with the keyboard alone, including Enter to save.

### Add a state field

State arrives from shared links, so nothing reaches the page unless `normalise()` lets it through. For a new field:

1. Add its default in `defaultState()`.
2. Validate it in `normalise()`: type, range, allowed values. For a list, validate every entry and cap its length. Free text a flow lets the user type must be a string of bounded length.
3. Add its key to `RESERVED_KEYS`, so no group or input can take the same name.
4. Escape it with `escapeHtml()` wherever it is rendered.

Decide what a preset does to the field, because `commit()` only applies a preset's inputs. The simplest rule, and the one that makes "an edit marks the scenario as Custom" true: every flow edit includes `scenario: CUSTOM` in its patch, and `normalise()` resets the field to its default whenever the scenario is not Custom. Choosing a preset then clears the edits.

Keep one source of truth. When a slider sets how many items exist and a flow adds items, generate the base list from the inputs in `numbers()` and keep only the user's own additions, changes and removals in state.

### Add a note

Add a `<details class="note-section">` to the notes section below the builder, without the `open` attribute: notes start closed, so the builder keeps the room. The `<summary>` holds a short label (a `flag` such as "Not in this version" or "Open question") and a one-line title; the content goes in `<div class="note-body">`. A note that shows an idea for later is built from the chosen variants, so the page reads as one product. Keep notes out of the panel and away from the frames, and keep explanations of variants in the chat report.

### Make a web layout responsive

The browser frame is not an iframe, so CSS media queries follow the page's width, not the window's. The screen is a size container named `screen`: write responsive app styles as container queries, and the viewport switch changes the layout.

```css
@container screen (max-width: 640px) {
  .filters {
    flex-direction: column;
  }
}
```

Compare a variant at every viewport before calling it done, and treat a different responsive strategy (a sidebar that collapses to a sheet, a table that becomes cards) as a variant of its own.

## State, links and the API

The whole state is one object, written to the URL hash as URI-encoded JSON:

```text
prototype.html#%7B%22scenario%22%3A%22tight%22%2C%22summary%22%3A%22S2%22%2C%22compare%22%3A%22list%22%7D
```

Its keys are `scenario`, one key per input, one key per group (the chosen option ID), `order` (section keys), `compare` (a group key or `null`) and `viewport` (a viewport name for a browser frame, `null` for a phone). A partial object is enough: a link that names a scenario gets that preset's inputs, and missing or invalid fields fall back to their defaults. Build such a link with `"#" + encodeURIComponent(JSON.stringify({ … }))`.

For audits and screenshots, drive the page through its API instead of reaching into globals:

```js
const state = window.prototype.getState(); // a copy
window.prototype.setState({
  amount: 450,
  summary: "S2",
  compare: null,
  viewport: "mobile",
});
```

`setState(patch)` merges the patch, validates the result, closes any open sheet and redraws. Setting `scenario` to a preset applies that preset's inputs.

## What must keep working

After editing, these still hold. The Verify step in SKILL.md is where you check them.

- The configuration is rejected at load, with a visible message, when a key is duplicated or reserved, an option ID repeats, or a scenario sets an unknown input.
- A link restores exactly the state that produced it. A broken or hostile link yields the defaults, and text from a link reaches the page only where a field allows it, validated and escaped.
- "Copy my screen as text" always produces the summary and a full link, built from the state, and shows it as selectable text when the clipboard is blocked.
- Changing an input that the active preset sets marks the scenario Custom; a preset sets every input it names.
- Slider thresholds never overlap: they are tick marks, named in one line of text.
- Controls keep focus while they are used, and the console stays clean, also in a sandboxed frame.
- A sheet or dialog keeps focus inside it, closes on Escape, and returns focus to what opened it, or to the copy button when that element is gone.
- Notes start closed.
- A browser frame fits the stage at every viewport, and its responsive styles follow the viewport switch.
