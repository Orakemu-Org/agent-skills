# Coverage audit

A coverage audit checks that one element behaves correctly in every combination of layout, view, and scenario. It differs from the [contact sheet](contact-sheet.md): a contact sheet previews what changed this round (about 12 images); an audit proves one element is right everywhere (often over 100 screens).

Run it for anything whose position or size depends on the surrounding layout: a mascot, a badge, an overlay, a pill row, long copy in unhappy scenarios. Run it before you say "fixed everywhere", and whenever the user asks to "check everything" or to check "in all layouts".

It has two parts, and you need both:

- an **automatic overlap check**, which catches collisions;
- **contact sheets that you look at**, which catch what a check cannot: an element floating in the middle of a header, a caption wrapping badly, text squeezed into a narrow column. On one budget prototype the check reported 0 overlaps several times while the sheets still showed problems.

## Procedure

Progress:

- [ ] 1. Define the matrix
- [ ] 2. Capture and check in one pass
- [ ] 3. Compose the sheets
- [ ] 4. Look at every sheet
- [ ] 5. Fix, then re-run the whole matrix
- [ ] 6. Report

### 1. Define the matrix

List the groups to vary (for example layouts L1 to L11 and mascot placements F1 and F2), the views (month, week), the viewports for a browser frame (desktop, tablet, mobile), and the scenarios (ample, tight, short, uncovered). Name each capture `<variant>-<layout>-<view>-<scenario>.png` in `<mockups folder>/shots/<audit-name>/`, using values without hyphens and naming scenarios with words (`ample`, not `2150`), so files and sheet columns sort and read sensibly. For a web UI, the viewport usually replaces or joins the view part of the name.

### 2. Capture and check in one pass

With the folder served (see Verify in SKILL.md), open the prototype with the Playwright MCP and run the whole matrix in **one** `browser_run_code_unsafe` call, based on the template below. Per combination:

- Set the state through `window.prototype.setState(patch)` instead of clicking: it is fast and deterministic. The real-click pass in Verify still applies separately.
- Use the prototype's own group and input keys; `setState` drops fields it does not know. The example comes from a prototype with `mascot`, `layout` and `view` groups and a `budget` input. Set `compare: null` so one frame is drawn; add `viewport` to the patch to loop over viewports of a browser frame.
- Wait where layout settles asynchronously: once for `document.fonts.ready` after load, and about 350 ms after rendering a scroll-snap carousel.
- In a carousel, capture and check the visible pane, not the first one.
- Crop to the union of the component and anything sticking out of it (a mascot peeking above the card), plus 6 px margin. Keep the audited element fully inside the capture; use a larger viewport or a full-page capture if the union exceeds the viewport.
- Pass an **absolute** path to `page.screenshot`. A relative path lands in the MCP server's working directory, not in the prototype folder.
- Run the overlap check in the same pass and return the issues as the call's result.

```js
async (page) => {
  const captureDirectory =
    "/ABSOLUTE/PATH/<mockups folder>/shots/<audit-name>/";
  const variants = ["side", "peek"]; // REPLACE: the element's variants
  const layouts = ["purple", "stack", "swipe"]; // REPLACE: every layout
  const views = ["period", "week"];
  const scenarios = { ample: 2150, tight: 1050, short: 600, uncovered: 380 }; // REPLACE: name -> input value
  const SINK = 7; // px of the element meant to hide behind the next section
  const OUTSIDE_OK = ["peek"]; // variants designed to stick out of the card
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const issues = [];
  for (const variant of variants)
    for (const layout of layouts)
      for (const view of views)
        for (const [scenarioName, budget] of Object.entries(scenarios)) {
          await page.evaluate(
            ([variant, layout, view, budget]) => {
              window.prototype.setState({
                mascot: variant,
                layout,
                budget: budget,
                view: view,
                compare: null,
              });
              document.querySelector(".scroll").scrollTop = 0;
            },
            [variant, layout, view, budget],
          );
          await page.waitForTimeout(layout === "swipe" ? 350 : 30);
          const measurement = await page.evaluate(
            ([view, SINK, outsideOk]) => {
              const panes = document.querySelectorAll(".scroll .swipe .pane");
              const scope = panes.length
                ? panes[view === "week" ? 1 : 0]
                : document.querySelector(".scroll");
              const card = scope.querySelector(".hero-card"); // REPLACE: the component
              const auditedElement = scope.querySelector(
                ".mascot-side, .mascot-peek-img",
              ); // REPLACE: the element under audit
              const cardRect = card.getBoundingClientRect(),
                out = [];
              const elementRect = auditedElement?.getBoundingClientRect();
              const visible =
                !!auditedElement &&
                elementRect.width > 0 &&
                elementRect.height > 0 &&
                auditedElement.checkVisibility({
                  visibilityProperty: true,
                  opacityProperty: true,
                });
              if (visible) {
                const box = {
                  left: elementRect.left,
                  right: elementRect.right,
                  top: elementRect.top,
                  bottom: elementRect.bottom - SINK,
                };
                const CONTROLS = "button, .pill, .segtop, .htabs, .stackwrap"; // REPLACE: controls and the bar
                const TEXT = ".cap, .amount, .badge, .sub, p"; // REPLACE: text elements
                const targets = [
                  ...card.querySelectorAll(CONTROLS + ", " + TEXT),
                ].filter((target) => !target.closest(".subtabs")); // REPLACE: the section allowed to cover it
                for (const target of targets) {
                  let rects;
                  if (target.matches(CONTROLS))
                    rects = [target.getBoundingClientRect()];
                  else {
                    const range = document.createRange();
                    range.selectNodeContents(target);
                    rects = [...range.getClientRects()];
                  }
                  const hit = rects.some(
                    (q) =>
                      q.width > 0 &&
                      Math.min(q.right, box.right) -
                        Math.max(q.left, box.left) >
                        2 &&
                      Math.min(q.bottom, box.bottom) -
                        Math.max(q.top, box.top) >
                        2,
                  );
                  if (hit)
                    out.push(
                      target.className.split(" ")[0] +
                        ":" +
                        target.textContent.trim().slice(0, 20),
                    );
                }
                if (
                  !outsideOk &&
                  (elementRect.top < cardRect.top ||
                    elementRect.bottom > cardRect.bottom ||
                    elementRect.right > cardRect.right ||
                    elementRect.left < cardRect.left)
                )
                  out.push("outside the card");
              }
              const left =
                Math.min(
                  cardRect.left,
                  visible ? elementRect.left : cardRect.left,
                ) - 6;
              const right =
                Math.max(
                  cardRect.right,
                  visible ? elementRect.right : cardRect.right,
                ) + 6;
              const top =
                Math.min(
                  cardRect.top,
                  visible ? elementRect.top : cardRect.top,
                ) - 6;
              const bottom =
                Math.max(
                  cardRect.bottom,
                  visible ? elementRect.bottom : cardRect.bottom,
                ) + 6;
              return {
                clip: {
                  x: left,
                  y: top,
                  width: right - left,
                  height: bottom - top,
                },
                found: visible,
                out: [...new Set(out)],
              };
            },
            [view, SINK, OUTSIDE_OK.includes(variant)],
          );
          const name = `${variant}-${layout}-${view}-${scenarioName}.png`;
          await page.screenshot({
            path: captureDirectory + name,
            clip: measurement.clip,
            scale: "device",
          });
          if (!measurement.found) issues.push(`${name} missing element`);
          if (measurement.out.length)
            issues.push(`${name} overlaps ${measurement.out.join(", ")}`);
        }
  return (
    `${variants.length * layouts.length * views.length * Object.keys(scenarios).length} combinations\n` +
    (issues.join("\n") || "no overlaps")
  );
};
```

Check rules behind the template:

- **Text:** test the actual line boxes from `Range.selectNodeContents(auditedElement).getClientRects()`, not the element box; padding otherwise causes false positives.
- **Controls** (pills, switches, tabs, buttons, the bar): test the element box.
- **Intended overlaps:** allow them explicitly. When the element's rounded bottom is meant to hide behind the next section by N px, shrink its box by N before testing, and skip elements inside the covering section.
- **Visibility:** count missing, zero-size, hidden, and fully transparent elements as missing.
- **Clipping:** check all four edges and flag the element when it extends outside the card, except for variants designed to stick out (`OUTSIDE_OK`).
- Aim for "no overlaps", reported as `<file> overlaps <class>:<first 20 characters>`.

### 3. Compose the sheets

One row per layout, one column per view and scenario, labelled. Put at most 6 rows on a sheet so it stays readable when the Read tool scales it down to about 1000 px wide.

1. Write `shots/<audit-name>/order.json` to set the order and the labels. Do this by default: without it, rows and columns follow name order and the labels are raw keys.

   ```json
   {
     "rows": [
       ["side-purple", "F1 · L1"],
       ["side-stack", "F1 · L6"]
     ],
     "cols": [
       ["period-ample", "month · ample"],
       ["period-tight", "month · tight"],
       ["week-ample", "week · ample"]
     ]
   }
   ```

2. From the product repository root, resolve this installed skill's absolute directory as `SKILL_DIR` (for example `.agents/skills/interactive-prototype` or `~/.agents/skills/interactive-prototype`) and run `node "$SKILL_DIR/scripts/make-audit-sheets.mjs" <mockups folder>/shots/<audit-name>`. Keep the working directory at the product root so the captures resolve there. It writes `sheet-1.html`, `sheet-2.html`, … next to the captures, at most 6 rows and 4 columns each (`--rows-per-sheet`, `--cols-per-sheet`). All captures share one scale, so a narrower crop (a carousel pane) stays narrower instead of being enlarged. Pass `--row-parts 1` when the row key is only the first part of the file name.
3. With the folder served, open each sheet, wait until every image has loaded (`[...document.images].every((i) => i.complete && i.naturalWidth)`; reload when one failed), and take a full-page screenshot to `shots/<audit-name>/sheet-<n>.png`, using an absolute path.

### 4. Look at every sheet

Read every sheet image. Check what the overlap check cannot: whether the element sits where it was meant to (on an edge, beside a caption) rather than floating; whether captions and amounts wrap acceptably; whether any column of text has become too narrow.

### 5. Fix, then re-run the whole matrix

Fix the cause, then re-run the **whole** matrix, not only the failing cell: a placement fix for one layout often moves another. Rebuild the sheets and repeat until the check and the sheets are both clean. Commit the sheets with the fix.

### 6. Report

```markdown
**Coverage audit: <element>.** 176 combinations (11 layouts × 2 mascot variants × 2 views × 4 scenarios), 0 overlaps.

- **F1 on dark headers:** was <what was wrong>; now <what changed>.
- **F2 in L7 and L10:** …

Trade-offs: the caption now wraps to two lines in L7 and L10.

![Sheet 1](</absolute/path/shots/<audit-name>/sheet-1.png>)
```

## Placing layout-dependent elements

When an audit finds placement bugs, do not fix them with fixed offsets per layout. Measure after render and apply one rule everywhere. In the reference prototype this is `placeMascot(root)`, called at the end of `render()` and again after `document.fonts.ready`:

1. Never cover a control.
2. On a header, stand on its bottom edge and let the next section hide the rounded bottom by a measured sink.
3. Elsewhere, sit next to the caption and push the next block below.
4. Give room (`padding-right`) only to the lines beside the element, never to the whole block.
5. A block that only starts beside the element's lower part moves below it instead of being squeezed.
6. Padding only ever grows, so the loop settles.

Measure image assets instead of guessing offsets: transparent padding, how far the rounded bottom extends (the sink), and the head centre, so different poses line up at the same anchor. Read the alpha channel, for example with `uv run --quiet --with pillow python -c '…'` (Pillow is not installed system-wide; `uv` fetches it). Keep the results in named constants with a comment saying how they were measured:

```js
// Measured per image: display pixels of rounded hand tips below the hands' widest row, plus 3 px so the hands rest on the card edge.
const PEEK_SINK = { ample: 5, tight: 3, short: 3, uncovered: 6 };
// Measured per image: display pixels from the image's right edge to the centre of the head, so every pose peeks from the same spot.
const PEEK_HEAD = { ample: 51, tight: 29, short: 35, uncovered: 42 };
```

## Gotchas

- Screenshots can land in the MCP server's working directory instead of where you meant: a relative `path` in `page.screenshot` always does, and the browser tools' own screenshot commands can too. Pass absolute paths, then `ls` the target folder to confirm the files are there.
- Measuring before fonts load gives wrong line boxes. Await `document.fonts.ready` once, and re-run the placement function after it in the prototype itself.
- A scroll-snap carousel settles after rendering; capture it about 350 ms later, and from the visible pane.
- The overlap check only knows the selectors you give it. A new control type in a variant needs adding to `CONTROLS`, or collisions with it go unreported.
