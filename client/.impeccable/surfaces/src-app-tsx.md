---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: []
---

# Create short link

- Scope: the only page. Mode: Operate. Path: code-led.
- Audience and job: anyone with a long link who wants a short one in seconds.
- Constraints: result replaces the form; short URL shown exactly as returned; standard controls; server owns the rules.
- Chosen sketch: `.impeccable/mocks/decision/flags.html`

## Direction contract

- **THESIS:** A short code is a signal: a few marks that stand for a long message. The code flies as ship flags. Refuses the white page with a centred card.
- **OWN-WORLD:** Drenched signal blue, white fields, one yellow action, red only inside flags and never as error text on blue. Overpass. Flat bunting colours, small radii, no shadows or gradients.
- **STORY:** Paste the link, optionally choose an ending and a last day, get a short link, copy it.
- **FIRST VIEWPORT:** Left-aligned name and heading, full-width long link field, a row with ending, last day and the yellow button, then the readable ending with its row of flags. Before an ending is typed, the flags spell the product name. Signature: flags change live with the ending and rise one by one on the result.
- **FORM:** International Code of Signals flags, position 5 of 7, re-roll 1, seed:fbea51005b7b5ba1.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Decisions

- Flags do not show letter case, so the plain text always leads and flags are hidden from screen readers.
- `_` and `-` have no flag. They fly as a tackline: a gap with bare line.
