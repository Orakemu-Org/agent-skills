# Chart colors

Read this before a prototype draws a chart (a bar, a ring, a pie) with category colors. Many product palettes fail colorblind and contrast checks when their colors sit next to each other, even when each color looks fine alone. Take the category colors from the project's own chart code or tokens, then validate them.

## Validate before drawing

From the product root, with `SKILL_DIR` set to this installed skill's absolute directory:

```bash
node "$SKILL_DIR/scripts/validate-palette.mjs" "<hex,hex,...>" --surface "<chart background>"
```

- Give the colors in their segment order, and only those of categories that are actually drawn with a positive width, including the unplanned remainder.
- `--surface` is the real chart background. Add `--mode dark` when it is dark.
- Add `--pairs cyclic` for rings and pies, so the last color is also checked against the first. The default, `adjacent`, fits linear bars.

It prints one line per check and a verdict, and exits 0 only for PASS (1 for WARN or FAIL, 2 for invalid arguments). `--help` lists the options.

## Act on the verdict

1. **PASS for every check:** draw the chart.
2. **FAIL:** shift the failing hue one step in its token ramp, validate again, and say so in the report.
3. **Still WARN or FAIL, or fewer distinct colors than categories:** do not draw the chart. Show a named breakdown instead: every category with its name and amount, as rows.

## Rules that hold either way

- Never repeat a color, cap the number of items, or merge categories into "Other" to make a palette fit.
- Keep category labels visible even when the editable list is hidden. A category with a zero amount keeps its label and gets no segment.
- Pick the text color on a segment from the segment's own color, so labels stay readable.
- Status colors (ok, warning, problem) are separate from category colors. Give every status a text label and an icon, never color alone.
