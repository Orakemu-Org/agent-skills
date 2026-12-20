# Contact sheet for the chat preview

A contact sheet is one image with a labelled grid of what changed this round, so the user can compare variants in chat before opening Plannotator.

## Capture

1. With the folder served (see Verify), open the round's file in a browser tool. Set each variant and scenario with `window.prototype.setState(...)`, through the URL hash (format in [starter.md](starter.md)), or with real clicks. Capture each frame on its own, also when the side-by-side view is on. For a browser frame, capture each viewport that the round changes.
2. Capture each variant or state as its own PNG in `shots/variants/`, named `<group><id>-<state>.png` (for example `H2-row.png`, `F1-tight.png`, `T2-mobile.png`):
   - a whole-screen change: screenshot the frame element (`.frame`) only, not the page;
   - a local change (an icon, a row, a mascot): screenshot or crop just that region, plus enough surroundings to place it;
   - a state that needs a tap (an open sheet, a tooltip): click first, then capture.
3. Keep the same scenario and data across a row, unless the scenario is the thing being compared.

## Compose

Write `shots/variants/<round>.html` next to the PNGs, then screenshot the whole page to `shots/variants/<round>.png`:

```html
<html>
  <head>
    <style>
      body {
        margin: 0;
        padding: 24px;
        background: #e9ebef;
        font-family: -apple-system, sans-serif;
      }
      h1 {
        font-size: 20px;
        margin: 0 0 12px;
      }
      .g {
        display: grid;
        grid-template-columns: repeat(4, 300px);
        gap: 16px;
        align-items: start;
        margin-bottom: 16px;
      }
      figure {
        margin: 0;
      }
      img {
        width: 300px;
        display: block;
        border-radius: 14px;
      }
      figcaption {
        font-size: 13px;
        font-weight: 600;
        margin-top: 6px;
      }
    </style>
  </head>
  <body>
    <h1>Round 5 · "How is this calculated?" placement</h1>
    <div class="g">
      <figure>
        <img src="H1-icon.png" />
        <figcaption>H1 · info icon</figcaption>
      </figure>
      <figure>
        <img src="H2-row.png" />
        <figcaption>H2 · info row</figcaption>
      </figure>
    </div>
  </body>
</html>
```

- One row per question the round should answer. Use extra rows for scenarios or zoomed details, such as cropped close-ups above the full phones.
- Caption every image with the variant ID and a few words, plus the scenario or viewport when it differs: "F2 · Tight", "T2 · mobile".
- Use 4 to 6 columns and at most about 12 images per sheet. Split bigger rounds into several sheets. Desktop-width captures need fewer, wider columns: set `grid-template-columns` and the `img` width to fit, for example 2 columns of 640 px.

## Show

Embed each sheet in the round report with Markdown image syntax and an absolute path, for example `![Round 5](</abs/path/<mockups folder>/shots/variants/round5.png>)`. Look at the image before sending: a caption that doesn't match its picture, or a crop that cuts off the change, is worse than no preview.
