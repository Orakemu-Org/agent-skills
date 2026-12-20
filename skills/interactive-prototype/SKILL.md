---
name: interactive-prototype
description: Ideate several structurally different variants of one component or screen as a clickable HTML prototype, then mix and match them. Works for mobile apps (variants in phone frames) and web UI (variants in browser windows with switchable viewports), in any project. Variants sit side by side, switchable per section, across scenarios with live state controls, grounded in the project's own tokens and components and reviewed round by round in Plannotator. Use when the user runs /interactive-prototype or asks to explore how a component or screen could look and behave before it is built. User-invoked only; do not start it on your own.
metadata:
  version: "0.1.0"
---

# Interactive prototype

A prototype here answers "which of these, and how should it behave?" for one component or one screen. The loop follows the user's reactions: spread out variants that really differ, converge on favourites, combine them across the screen, then deepen. The result is one self-contained HTML file in a git-ignored mockups folder, opened in Plannotator for the user to annotate, with a short report in chat each round. This skill never writes production code.

It works for two kinds of product, chosen once per prototype:

- **Mobile app:** each variant is drawn in a phone frame.
- **Web UI:** each variant is drawn in a browser window, with a viewport switch (desktop, tablet, mobile) so responsive behaviour is part of the review.

To explore one component in real code and promote the winner into the codebase, point the user to Emil Kowalski's `prototype` skill instead (`npx skills@latest add emilkowalski/skills --skill prototype`). Its picker is built for the web; if the project already has a skill named `prototype`, installing it replaces that one.

## Preflight

- `plannotator --version`. If it is missing, tell the user that Plannotator is needed for reviews and continue; until it is installed, they open the files in a browser and give feedback in chat.
- Pick the mockups folder: `.context/<slug>-mockups/` when `git check-ignore .context` succeeds. Otherwise ask the user where to keep the prototypes, so they never land on the product branch.
- The bundled scripts need Node.js 20 or newer.

## Set up

1. **Frame.** Name the piece (a component or a screen) and the decision the prototype should settle, in the user's words. Pick a slug in kebab case (`savings-goals`) and confirm it. Decide the frame: **phone** for a native or mobile-first app, **browser** for a web UI, and confirm it when the project does both. Ask for any shaping document, spec, issue or design file (Figma or similar) and read what exists; without them, continue from the code and the user's description, and list your assumptions in every report. When the project documents product or design principles, use the relevant ones when comparing variants.
2. **Ground.** Do this once, before the first mockup, and reuse it every round. Search the project; do not assume a layout:
   - **Tokens:** find where the design values live: CSS custom properties, a Tailwind or UnoCSS theme, DTCG or Style Dictionary JSON, a theme file of a component library, or a native theme. Copy the values you use into the starter's CSS custom properties, each with a comment naming its source token. When the project has no tokens, take the values from its existing screens and say so in the report.
   - **Components:** start a search sub-agent to find reusable pieces: the design system or UI package, the screen's route or page, its feature folder, and shared components. Ask for component names, what each would need to fit, and what is missing entirely (for example, no slider exists).
   - **Conventions:** read the project's agent instructions (`AGENTS.md`, `CLAUDE.md`) and any architecture decision records about UI structure, so the report can say where a new piece would live. Call a proposed decision a proposal.
   - **Design file:** when one exists and a design tool (such as the Figma MCP) is available, take screenshots and variables of the screens involved. Save them as `design-<screen>.png` in the mockups folder for reference. When the code and the design disagree, follow the design and raise the difference as a question.
   - **Locale and language:** note the product's language, number and currency format, and date format, so mock data reads like the real product.
3. **Ask where to start.** Not every piece needs every stage. Start at concepts when the decision is still abstract, at Diverge when the concept is settled, at Combine when the user already knows the parts.

## Stages

Each stage is one or more rounds. Move on only when the user's reactions say so, and say which stage the next round is in.

1. **Compare concepts.** Only when the open decision is conceptual (for example, one headline number or two). Show the options side by side on one free-form page with the same example numbers and a few live controls wired to redraw every option. This is a thinking aid, not app UI: say so. Give each option a short label on the page and put the trade-offs in the report. File: `<slug>-concepts.html`.
2. **Diverge.** Build 3 variants of the piece, up to 5 when the design space is wide. Before building, give each a direction name and the axis it explores (layout, density, interaction model, information hierarchy, motion, and for web UI also responsive strategy); no two variants sit at the same point of the same axis. Two variants that differ only in color or copy are one direction: replace one. Every variant fully works: real clicks, realistic content, no dead buttons. Show them with the starter's side-by-side view, each in its own full-size frame with the rest of the screen around it, never as thumbnails.
3. **Converge.** Keep what the user liked, including single components they point at, combine favourites, and draw alternatives only for the parts they flagged (for example, "takes too much space"). Remove variants the user rejects. Ideas they like that do not belong in this version move out of the variants.
4. **Combine.** When the screen has several open parts, give each its own group in the same file, so the user can mix and match across sections and flows, reorder sections, and compare any one group side by side.
5. **Deepen.** Add what makes it real: unhappy scenarios (not enough money, empty, error), flows such as adding, editing and deleting with confirmation, settings sheets or dialogs, how details reveal on click, and brand illustrations (read [references/illustrations.md](references/illustrations.md) when a variant needs a mascot or illustration). For web UI, check every variant at each viewport and add hover and focus states. Wire every in-scope action to a visible result with mouse and keyboard support. Ideas outside this version go in a "Not in this version" note below the builder, built from the chosen variants so the page reads as one product.
6. **Wrap up.** When the user says the iteration is done, turn `pending-decisions.md` into a proposed list of decisions, open questions, scope notes and ideas for later; when there is a shaping document or spec, propose them as changes to it. Leave out the prototype itself (links, screenshots, mentions) unless the user asks for it. Apply only what the user approves.

The Diverge rules are adapted from Emil Kowalski's `prototype` skill (github.com/emilkowalski/skills, MIT). Unlike that skill, variant IDs (`L1`, `L2`) stay next to the direction names, because annotations and screenshots refer to them, and each report ends with a recommendation.

### The prototype file

From Diverge on there is one file, `prototype.html`, edited in place for the rest of the work. Start it as a copy of [assets/prototype-starter.html](assets/prototype-starter.html): a working page with a controls panel, one or more frames, scenarios with live state controls, variant groups with a side-by-side view, a section order control, a sheet or dialog, collapsed notes, copy-as-text, and state that survives a shared link. Set `CONFIG.FRAME` to the phone or the browser frame first. It is one hand-edited file with no build. Read [references/starter.md](references/starter.md) before the first edit: it explains how to add a group, a variant, a scenario, a section, a flow and a note, and what must keep working.

One variant group is a Diverge round; several groups are a Combine round. The default variant of every group is listed first and numbered 1.

### Explore states live

Give every input that changes the screen's state a live control, so the user can sweep through states instead of only jumping between presets:

- a **slider** for amounts, dates, counts and progress (the balance, the day of the month, the number of items);
- a **toggle** for yes/no conditions (account connected, signed in, first visit);
- **chips** for named presets that set several inputs at once, which is what scenarios are.

Group them under what they simulate ("Scenario: money in checking accounts"): preset chips (Comfortable, Tight, Short), a slider for the same input with the thresholds marked where the screen changes state, and the resulting state in one line underneath ("$450 · Tight"). These controls live in the panel, never inside the frame: they simulate the world, while the frame holds the product's own UI. Every control changes the one state object and redraws the whole screen, so all sections react together. The browser frame's viewport switch is a panel control too.

### Mock data

Every prototype runs on invented data, defined in the starter's `CONFIG` block and `numbers()` function:

- **Invented, never real.** No production data, real customer names, account numbers or transactions, not even anonymized: prototypes may get published as public links.
- **Believable for the product's users:** one invented persona across all screens, names, merchants, places and amounts that fit the product's market, numbers in the product's locale (`CONFIG.LOCALE`, `CONFIG.CURRENCY`), labels as the product shows them, and dates relative to today.
- **Stable:** reuse the shaping document's example numbers when there is one, and keep the same dataset across every round so the user compares designs, not numbers.
- **Built for edge cases:** cover long names, an empty list, zero amounts, a shortfall and more items than fit, each as a scenario.
- **Labelled:** say it is mock data in the panel's intro line when a number could be mistaken for a real calculation or a promise.

## Each round

1. **Build.** Copy inside the frame in the product's language, everything outside it in the language you and the user work in, including scenario names. On the first round, `git init` the mockups folder.
2. **Verify** as described below.
3. **Make the chat preview:** capture each variant and state that changed this round and compose them into one labelled contact sheet, following [references/contact-sheet.md](references/contact-sheet.md). Every round gets one; the user should be able to compare variants in chat before opening anything.
4. **Commit** in the mockups folder's own git repo, with a message that says what changed. One commit per round keeps every earlier round recoverable.
5. **Open in Plannotator:** `plannotator annotate <mockups folder>/<file>`, following `/plannotator-annotate` when that skill is installed. The command blocks until the user submits, so run it in the background with the longest timeout and read the session URL from its output. HTML opens in annotate mode, where clicks place comments; tell the user to press Esc or the mode button for interact mode. There is no setting to start in interact mode.
6. **Report** in chat with this template:

```markdown
[Round N · stage] is open in Plannotator at <url> (close the <old port> tab).

![<round>](<absolute path to shots/variants/<round>.png>)

| Variant          | Axis | What you can click | Builds on                        | Wins when / costs |
| ---------------- | ---- | ------------------ | -------------------------------- | ----------------- |
| A1 · Stacked bar | …    | …                  | `ExistingComponent`; what is new | …                 |

**My take:** a recommendation, and the trade-off behind it.
**What the code search turned up:** constraints that shape the design (missing components, required native sheets, design-system rules, failed color checks), each as a question when it needs a decision.
**This round should answer:** 1 to 3 questions, including any open question a variant raises.
```

7. **When annotations arrive,** apply them, then run the next round. The submitted session is closed; give the new URL. Before replacing a session that is still open, read its command output: if annotations came back, apply them first, so nothing the user sent is lost.

### Verify

Scale the check to what changed:

- **Every round.** Serve the folder (`python3 -m http.server 8765 --bind 127.0.0.1 --directory <mockups folder>`, in the background). With a browser tool (chrome-devtools or Playwright MCP), open the file, check the console is clean, use what changed with real clicks, and look at every variant once. For a browser frame, look at every viewport too. Keep the server running for the chat preview, then stop it.
- **Whenever the file is new or its script changed,** including the first round: also load it the way Plannotator does. Create `sandbox-test.html` once (`<!DOCTYPE html><link rel="icon" href="data:,"><iframe src="http://127.0.0.1:8765/<file>" sandbox="allow-scripts" style="width:1320px;height:1100px;border:0"></iframe>`), open it, and repeat the sheet, form, copy, note and scenario actions inside the frame. With a sheet or dialog open, Tab past its last control: focus must stay in it.
- **Before sharing, and when the user asks to check everything:** click through every control, scenario, variant, viewport, flow, sheet and note.

When a change depends on layout (a mascot, badge, overlay or pill row whose position follows the surrounding layout, long copy in unhappy scenarios, or a web layout across viewports), run the [coverage audit](references/coverage-audit.md) across every layout, view, viewport and scenario before saying it is fixed everywhere.

## Working with the user

- **Critique, then offer variants.** When the user asks what you think, and every few rounds anyway, review the whole screen as a UX critic: copy that needs explaining, information shown twice (a legend repeating the rows below), permanent instructions that help only once, one idea split across two click targets, choices hidden in a toggle that deserve a sheet or dialog. Recommend concrete changes. When the user agrees, add each as a new variant, and make it the default when you think it is best, rather than replacing what exists.
- **Defaults come first.** When a default changes, move it to the top of its group, renumber the group, and say so in the report, since earlier IDs no longer match.
- **Placement is a variant too.** Besides different components, offer different positions for the same ones: the amount in a header or in the card, a switch at the top or in a footer, a status label next to the amount or under the bar, a filter in a sidebar or above the table.
- **Screenshots from the user** usually point at one part. Name that part by its variant ID in your reply so you both mean the same thing.
- **Decisions vs prototype defaults.** Values the user sets "for this prototype" are not product decisions. Record reactions, decisions and scope notes ("v1 does X, a follow-up does Y") in `pending-decisions.md` in the mockups folder; edit the shaping document only when the user says so, and never add prototype links or screenshots to it unless asked.
- **Explanations stay out of the page.** The page shows the product and the controls. What a variant builds on, what it costs and what it leaves open go in the report. When something must stay on the page (an idea parked for later, an open question to keep next to the design), put it in a note: a collapsed section below the builder, closed by default. Never open notes by default or place them beside the frames.
- **Pausing.** When the user steps away, stop the Plannotator session and any local server without losing unsent annotations; reopen the same file when they return.
- **Sharing.** For team feedback, use the project's own publishing workflow when it has one (a preview deploy, a share skill); publish only when the user asks, since links can be public. Plannotator stays the channel between the user and the agent on the local file; comments on a published link are the team's channel. Collect both before changing the source.

## Gotchas

- Plannotator renders the file in a sandboxed frame, where `history.replaceState`, `localStorage` and the clipboard can throw, and where `<form>` submission is blocked. The starter already guards its own calls and offers a form pattern without `<form>`; wrap any call you add in `try/catch`, so a blocked call never leaves the UI half updated.
- State arrives from shared links, so it is untrusted. Keep every new state field inside the starter's `normalise()` rules, and escape anything that is not a literal before it reaches HTML.
- In a browser frame, CSS media queries follow the page, not the frame. Write responsive app styles as container queries on the screen (`@container screen (max-width: 640px)`), so the viewport switch changes the layout.
- Wide browser frames are scaled down with CSS `zoom` to fit the stage. Screenshot them at the scale shown, or set a larger browser window when a capture needs full size.
- Emoji icons render as broken glyphs in some viewers. Draw icons as inline SVG.
- Give every status a text label and an icon, never color alone.
- Before a prototype draws a chart with category colors, read [references/chart-colors.md](references/chart-colors.md): many palettes fail colorblind and contrast checks when their colors sit next to each other.
- Never place a layout-dependent element with fixed offsets per layout. Measure after render with one placement rule; see the coverage audit reference.
- Derive every number from the one `numbers()` function over the one state object, so all variants and sections agree. Flows change the state, never the numbers directly.
- Load nothing from the network except Google Fonts. Inline scripts, images and icons, or use relative files.

## Scripts

Run them from the product root with this skill's installed directory as `SKILL_DIR`. Both print their options with `--help`.

- `scripts/validate-palette.mjs`: checks chart colors for lightness, chroma, surface contrast and colorblind separation. Used by the chart colors reference.
- `scripts/make-audit-sheets.mjs`: composes coverage-audit captures into labelled HTML sheets. Used by the coverage audit reference.
