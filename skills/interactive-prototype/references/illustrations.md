# Brand illustrations

Use this when a variant needs the product's mascot or brand illustration in a pose, mood or crop that no existing asset has, such as one mood per scenario or a version peeking over a card's edge. Never draw a brand character with SVG or CSS shapes; it comes out off-model.

## Sources

- **Existing artwork:** search the project's assets (for example `assets/`, `public/`, `static/`, an illustrations or graphics folder, or the design file). Use these when they fit, and as references for anything new.
- **Brand guide:** when the project describes its mascot or illustration style (a brand document, the design file, agent instructions), use that description. Otherwise write one from the existing artwork and show it to the user before generating.
- **New artwork:** an image generation tool that accepts reference images, such as Codex's built-in image generation (`codex --version`) or an image tool of your own harness. Without one, use existing artwork only and say what is missing.

## Generate

Delegate generation to a sub-agent, and keep its working files in `<mockups folder>/<illustration>/`:

1. Convert the references to PNG in `refs-png/`. On macOS, use `sips -s format png <in>.webp --out refs-png/<name>.png`. Elsewhere, use the cross-platform Pillow route (requires `uv`):

   ```bash
   uv run --quiet --with pillow python - <in>.webp refs-png/<name>.png <<'PYTHON'
   import sys
   from pathlib import Path
   from PIL import Image

   output = Path(sys.argv[2])
   output.parent.mkdir(parents=True, exist_ok=True)
   with Image.open(sys.argv[1]) as image:
       image.convert("RGBA").save(output)
   PYTHON
   ```

   If neither conversion route is available, use existing artwork and report that new generation needs `uv` or macOS `sips`.

2. Write the shared prompt to `prompts/common.txt`:

   - use the image tool, not code;
   - the on-model description from the brand guide: shape, colors, materials, clothing or props, rendering style;
   - the crop and canvas (for example a 1024 × 1024 bust, or a 1024 × 512 peek whose hands rest on the bottom edge);
   - a fully transparent background, no text, and a silhouette that reads at about 80 px;
   - the mood the brand allows (for example calm and friendly, never scary or sad).

   Then add one line per image for the pose and expression, such as a thumbs-up for an "ample" scenario or a calculator for "short".

3. Run one image per call. With Codex, pass the prompt on stdin, because `-i` otherwise swallows it as another image:

   ```bash
   printf "%s" "$PROMPT" | codex exec --skip-git-repo-check -s workspace-write -C <dir> -o <dir>/logs/<out>.last.txt -i refs-png/a.png -i refs-png/b.png
   ```

4. Check every output: it must be RGBA with fully transparent corners, and on-model. Regenerate an image only when it fails, and change only the images the user asks to change.
5. Make small versions for the page (for example `@192`), and embed them as relative files or data URIs.

## Place

- A peeking image must sit exactly on the card's top edge, or overlap it slightly. Crop each image tight to its opaque pixels (alpha above about 24) so its bottom row is the hands, and check the gap in pixels for each image; the images differ.
- Check the padding around the illustration in a screenshot and remove empty space above it.
- Show the moods side by side in the round's contact sheet, one per scenario.
