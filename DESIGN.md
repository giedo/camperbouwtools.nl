---
name: Camperbouwtools
description: The calculator map for van builders across Europe, built as an unfolded road atlas.
colors:
  zee: "#a6cbe0"
  papier: "#fbfaf5"
  papier-2: "#ece9e0"
  inkt: "#161616"
  inkt-zacht: "#4a4740"
  grens: "#7b7768"
  lijn: "#cfcab9"
  snelweg: "#d7301f"
  snelweg-donker: "#a82314"
  middenstreep: "#ffd34d"
  eweg: "#18734a"
  water-tekst: "#2c6b8f"
  zon-1: "#dce8d3"
  zon-2: "#e9ecc6"
  zon-3: "#f1e0ae"
  zon-4: "#f2c98d"
  buiten: "#ece9e0"
  ok: "#18734a"
  waarschuw: "#9a5a00"
  fout: "#b3261e"
typography:
  display:
    fontFamily: "Sofia Sans Extra Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(3.5rem, 2rem + 5.4vw, 6rem)"
    fontWeight: 900
    lineHeight: 0.88
    letterSpacing: "0em"
  headline:
    fontFamily: "Sofia Sans Extra Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(2.5rem, 1.6rem + 3.6vw, 4.75rem)"
    fontWeight: 900
    lineHeight: 0.88
    letterSpacing: "0em"
  title:
    fontFamily: "Sofia Sans Extra Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(1.75rem, 1.4rem + 1vw, 2.5rem)"
    fontWeight: 900
    lineHeight: 0.88
  figure:
    fontFamily: "Sofia Sans Extra Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(1.375rem, 1.15rem + 0.6vw, 1.75rem)"
    fontWeight: 900
    lineHeight: 1
    fontFeature: "tnum"
  label:
    fontFamily: "Sofia Sans Extra Condensed, Arial Narrow, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.03em"
  map-label:
    fontFamily: "Sofia Sans Extra Condensed, Arial Narrow, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    letterSpacing: "0.02em"
  lead:
    fontFamily: "Sofia Sans, system-ui, sans-serif"
    fontSize: "clamp(1.1875rem, 1.05rem + 0.5vw, 1.4375rem)"
    fontWeight: 400
    lineHeight: 1.35
  body:
    fontFamily: "Sofia Sans, system-ui, sans-serif"
    fontSize: "clamp(1.0625rem, 1rem + 0.2vw, 1.1875rem)"
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontFamily: "Sofia Sans, system-ui, sans-serif"
    fontSize: "clamp(0.9375rem, 0.9rem + 0.1vw, 1rem)"
    fontWeight: 400
    lineHeight: 1.35
rounded:
  none: "0px"
spacing:
  kader: "3px"
  paneel: "18px"
  rand: "clamp(18px, 2.4vw, 30px)"
  sectie: "clamp(80px, 9vw, 140px)"
  max: "1380px"
components:
  button-primary:
    backgroundColor: "{colors.snelweg}"
    textColor: "#ffffff"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "52px"
  button-primary-hover:
    backgroundColor: "{colors.snelweg-donker}"
    textColor: "#ffffff"
  button-secondary:
    backgroundColor: "{colors.papier}"
    textColor: "{colors.inkt}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "52px"
  button-secondary-hover:
    backgroundColor: "{colors.inkt}"
    textColor: "{colors.papier}"
  index-link:
    backgroundColor: "{colors.papier}"
    textColor: "{colors.inkt}"
    typography: "{typography.label}"
    padding: "10px 12px"
  index-link-hover:
    backgroundColor: "{colors.zon-3}"
  index-link-current:
    backgroundColor: "{colors.inkt}"
    textColor: "{colors.papier}"
  index-language:
    backgroundColor: "{colors.eweg}"
    textColor: "#ffffff"
  option-segment:
    backgroundColor: "{colors.papier}"
    textColor: "{colors.inkt}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    height: "44px"
    padding: "0 16px"
  option-segment-checked:
    backgroundColor: "{colors.inkt}"
    textColor: "{colors.papier}"
  input-field:
    backgroundColor: "#ffffff"
    textColor: "{colors.inkt}"
    rounded: "{rounded.none}"
    height: "48px"
    padding: "10px 12px"
  panel-kader:
    backgroundColor: "{colors.papier}"
    textColor: "{colors.inkt}"
    rounded: "{rounded.none}"
    padding: "18px 22px 20px"
  panel-zee:
    backgroundColor: "{colors.zee}"
    textColor: "{colors.inkt}"
    rounded: "{rounded.none}"
  card-recommended:
    backgroundColor: "{colors.inkt}"
    textColor: "{colors.papier}"
    rounded: "{rounded.none}"
    padding: "22px"
  map-shield:
    backgroundColor: "{colors.eweg}"
    textColor: "#ffffff"
    width: "76px"
    height: "34px"
---

# Design System: Camperbouwtools

## Overview

**Creative North Star: "The Fold-Out Road Atlas of Europe"**

Every surface is a sheet of a European road atlas in the Falk-Plan, Michelin, Generalkarte tradition. The sea owns the ground, land is tinted by measured sun hours, the boxes that carry text are cartouches and legends printed on atlas paper and framed in ink, and every route is a motorway. The calculator is not placed next to the map; the legend box *is* the calculator, and its rows print the builder's sizes the way an atlas legend prints its symbols.

The density is that of a printed map: tight condensed capitals for names and figures, generous sea and paper around them, no decorative imagery. Hierarchy comes from the cartographic vocabulary (ink frames, road classes, shields, exit numbers) rather than from shadows, gradients or rounded cards. Tool pages carry the same world in a working register: a title cartouche, a sea-blue "what you get" legend, a road-shaped progress strip and paper panels.

The voice on every surface is the owner speaking in the first person singular ("ik reken", "mijn advies", "I count"), in Dutch and English. Rejected looks recorded in product truth: the yellow-plus-sky-blue motoring-club look, and van-silhouette logos.

**Key Characteristics:**
- Total palette commitment: every colour is an atlas colour (sea, paper, ink, motorway red, centre-line yellow, E-road green, water blue, four sun tints). No neutral grey UI chrome.
- Square everywhere: zero radius, 3px ink frames drawn as inset outlines.
- Condensed uppercase capitals for titles, place names, labels and figures; a humanist sans for running text.
- Road vocabulary as UI: routes, road classes, exit squares, shields and an arrow symbol replace generic widgets.
- The map unfolds once, the route draws itself; nothing else moves unless the visitor acts.

## Colors

An atlas palette: a pale sea for ground, warm map paper for every box, ink for frames and text, and three road colours that each carry exactly one meaning.

### Primary
- **Motorway Red** (snelweg): the route line, the primary action, selected destination squares, focus rings, link hover, progress fill. Red means "the road you take" and "the step you take next".
- **Motorway Red, Pressed** (snelweg-donker): hover state of red buttons only.

### Secondary
- **E-Road Green** (eweg): road-sign shields (the E12V brand mark, map sun-hour shields), the language switch, the colophon header band, toggles in the on state, the healthy state of fill bars, source bullets.
- **Centre-Line Yellow** (middenstreep): the dashed centre line inside every motorway (map route, stage strip, the "Snelweg" road class), the "Hoofdweg" road class, text selection, accents on ink-filled cards (checkmarks, links, recommended badge).

### Tertiary
- **Sea** (zee): the ground of the map sheet, the folded-map cover, and secondary information panels (tool "what you get" box, formula strips, the first spec chip, the feedback card). Also the browser theme colour.
- **Water Lettering** (water-tekst): italic sea names, ferry and tunnel dashes on the road net, the water legend swatch.
- **Sun Tints** (zon-1 to zon-4): land fill by measured PVGIS summer sun hours, thresholds below 4.6, 4.95 and 5.8 hours per day, then 4 and above. zon-3 doubles as the hover fill for index links, segments and tabs; zon-2 for choice cards.
- **Outside Europe** (buiten): land without sun data.

### Neutral
- **Atlas Paper** (papier): the page and every framed panel. This is the paper of a road atlas, slightly warm, never a generic cream and never pure white. Pure white is reserved for form fields, the road net and shield borders.
- **Map Margin** (papier-2): the footer, wizard track, result blocks, hover rows; the unprinted margin of the sheet.
- **Ink** (inkt): text, 3px frames, route casing, checked controls, recommended cards.
- **Soft Ink** (inkt-zacht): grid references, hints, inactive steps, secondary labels.
- **Border Grey-Brown** (grens): country borders and swatch outlines.
- **Rule** (lijn): 1px row dividers in legends, lists, FAQ and footer.
- **State** (ok, waarschuw, fout): result figures and fill bars; their pale backgrounds are currently literal values in the stylesheet.

### Named Rules
**The One Meaning Per Road Colour Rule.** Red is the route, the next action, the selection and focus. Yellow is the centre line and the accent on ink. Green is a road sign, the language tab and a healthy state. No red decoration, no green call-to-action buttons, no yellow fills outside road classes, badges and accents on ink.

**The Atlas Paper Rule.** Panels sit on papier framed in 3px inkt. Never substitute white, cream or grey; the paper is part of the map.

## Typography

**Display Font:** Sofia Sans Extra Condensed (with Arial Narrow, sans-serif), self-hosted, weights 600 to 900
**Body Font:** Sofia Sans (with system-ui, sans-serif), self-hosted, weights 400 to 700

**Character:** The condensed face is the lettering of a road atlas: place names, sheet titles, road numbers and legend figures. Sofia Sans is the readable companion for sentences. All headings are uppercase, set tight (line-height 0.88) with balanced wrapping.

### Hierarchy
- **Display** (900, `--t-display`, 0.88): one per page; the tool cartouche title and the closing cover. The home cartouche title also shrinks with viewport height (clamp from 3rem via 8.4vh to display) so it never covers Scotland and Scandinavia on low screens.
- **Headline** (900, `--t-kop`, 0.88): section titles, FAQ title, text-page titles.
- **Title** (900, about 1.75rem to 2.5rem, 0.88): tool names, stage names, kit names, explanation subheads.
- **Lead** (400, `--t-lead`, 1.35): the one sentence under a title, section intros; 34 to 42ch.
- **Body** (400, `--t-body`, 1.5): running text, 60 to 74ch.
- **Small** (400, `--t-klein`, never below 15px): legend explanations, hints, footer, notes.
- **Label** (800, about 1.0625rem, 0.03em, uppercase): buttons, index links, segments, field labels, column heads, "gives" units.
- **Figure** (900, tabular numerals): legend values, prices, result figures (up to 4.5rem). Units are set smaller next to the number (legend 0.62em, results 0.4em), so "6,9 u", "210 Wp", "270 Ah" read like an atlas legend.
- **Map label** (700, 13px, 0.02em, paper halo of 3px): destinations; junction labels 600 at 11.5px; sea names Sofia Sans italic 600 14px tracked 0.18em in water blue.

### Named Rules
**The Small Floor Rule.** No reading text below `--t-klein` (15px minimum). The only smaller type is map lettering and the grid references, which are part of the drawing.

**The Number And Unit Rule.** Every result is a condensed 900 figure with its unit set smaller beside it. A figure without a unit does not ship.

## Layout

**The sheet (home, above 1100px).** A paper margin (`--rand`, 18 to 30px at the sides, 26px at the top) carries grid references A to H across the top and 1 to 6 down the left in soft ink. Inside it the map sheet fills at least 780px or the viewport height, outlined 2px in ink, with three vertical fold lines at 25, 50 and 75% and one horizontal fold at 50%. Overlay panels sit 18px from the sheet edge: the title cartouche top-left (at most 460px or 34%), the legend calculator bottom-right (at most 440px or 34%), the tool index top-right and the scale box directly beneath it (scale bar sized live to 500 km, sun-tint key, road distance).

**The Clear Destinations Rule.** Panels never cover a destination. On load and on every resize, font load or panel resize, the map fit searches downward from the largest scale (capped at 1.4) for a viewBox in which every destination square plus its label is clear of every panel (panels padded 10px, destinations 14 map units), preferring the most central position. If nothing fits completely it takes the position with the fewest covered destinations, never a fixed default. Sea names that would fall under a panel are hidden rather than half shown.

**Sections on paper.** Below the sheet, content sits in a 1380px wrap on a 12-column grid. Section heads put the headline in columns 1 to 6 and the lead in 8 to 12, bottom-aligned. Explanation, FAQ, text pages and feedback use a 4/8 split with a sticky headline. Sections are separated by `--sectie` (80 to 140px). Card grids use a 14px gap.

**Breakpoints.**
- **1100px:** the sheet stops being an overlay. Cartouche, map (380 to 520px tall, standard view) and legend stack in that order; grid references, folds and the scale box disappear; the site header with index returns; the tool legend becomes one column; stages go to three columns with a red bar above each instead of the continuous road.
- **860px:** every split (section heads, routes, colophon, cover, tool head, explanation, FAQ, text pages, feedback) collapses to one column; the recommended kit card moves first; footer navs span half.
- **720px:** wizard step names hide behind the bar segments and the current step name shows as a label below; the cookie bar stacks.
- **680px:** editable rows (appliances, weights, layers) wrap into two-column areas and column heads hide.
- **560px:** the index fills the width; stages go to one column; colophon becomes one column; tool rows shrink their symbol to 56px.
- **400px:** index links tighten (0.875rem) so all six entries stay on one row at 360px.

## Elevation & Depth

Flat. Depth comes from the map itself: panels are paper laid on the sea, separated by ink frames, not shadows. The only shadow in the system is the fold crease: a 1px line at 16% ink with a soft light side and a soft dark side, drawn over the map and never on a panel.

### Shadow Vocabulary
- **Fold crease, vertical** (`border-left: 1px solid rgba(40,40,30,.16); box-shadow: -10px 0 22px rgba(255,255,255,.2), 8px 0 22px rgba(0,0,0,.05)`): the three vertical folds of the sheet.
- **Fold crease, horizontal** (`border-top: 1px solid rgba(40,40,30,.14); box-shadow: 0 -10px 22px rgba(255,255,255,.18), 0 8px 22px rgba(0,0,0,.04)`): the middle fold.

### Named Rules
**The Paper On Sea Rule.** Panels never cast shadows. If something needs to stand forward, frame it in ink or fill it with ink.

## Shapes

Square and printed. Radius is zero everywhere; frames are 3px ink outlines inset into the element (`outline-offset: -3px`), 2px for fields, segments and inner cards, 1px rules for rows. Bullets are small filled squares (7 to 10px), map destinations and junctions are squares, stage numbers sit in 32px exit squares. The only rounded form is the E12V road-sign shield of the brand mark, whose corners belong to the sign, not to the UI.

## Components

### Buttons
Red motorway signs: decisive and flat.
- **Shape:** square, 52px tall, 3px inset ink frame.
- **Primary:** motorway red with white condensed uppercase label and the arrow symbol at the right; justified space-between.
- **Hover / Focus:** pressed red; the arrow travels 4px right; 1px press on active; focus is a 3px red ring offset 3px (global).
- **Secondary:** atlas paper with ink label; inverts to ink on hover. A light variant (paper, yellow on hover) is used on red and sea grounds.
- **Add row:** dashed 2px ink frame on paper, hover sun tint.

### Chips
- **Segments and tabs:** joined square options with overlapping 2px frames; hover zon-3; checked or active is ink with paper text; keyboard focus raises a 3px red frame.
- **Recommended badge:** centre-line yellow on ink cards, condensed uppercase.

### Cards / Containers
- **Corner Style:** square.
- **Background:** atlas paper (cartouche, legend, colophon, tool legend, kits); sea for secondary information; ink for the one recommended kit; map margin for result blocks.
- **Shadow Strategy:** none (see Elevation & Depth).
- **Border:** 3px inset ink frame for primary panels, 2px for inner cards.
- **Internal Padding:** 18 to 24px in panels, clamp up to 40 to 44px in tool panels.

### Inputs / Fields
- **Style:** white field, 2px inset ink frame, 48px tall, tabular numerals; selects carry a drawn chevron. In the legend, selects are borderless inside a framed label and print the value as an 800 condensed uppercase figure.
- **Focus:** frame turns 3px motorway red.
- **Error:** pale red block with a 2px red frame and dark red text.
- **Choice cards:** framed paper cards with condensed title; checked turns ink with a yellow drawn checkmark and yellow meta line.

### Navigation
- **Index:** a framed paper strip of condensed uppercase links like a map's sheet index; hover sun tint, current page ink, the language switch is an E-road green tab. On the home sheet it floats top-right on the map; elsewhere it sits beside the brand mark.
- **Wizard progress:** a road strip on map-margin paper; finished and current segments fill motorway red; finished step names are underlined links back.

### Atlas Legend (signature)
The calculator printed as a map legend: framed paper box, two framed selects (From, To), joined segments for season, people and days, then rows of swatch, explanation and figure separated by 1px rules, ending in the full-width red button. Rows update live (polite live region). A pale red note appears only when the solar figure exceeds what fits on a van roof.

### Map Lettering And Route (signature)
- **Destinations:** 8px ink squares with the name to the right by default. Fixed exceptions are set at build time: Brussels, Porto, Lofoten, Edinburgh, Zürich and the French Alps label to the left; Algarve labels below. Hover and focus turn the square red and scale it 1.4; the chosen start and destination squares turn red at 1.5 and their names grow to 16px.
- **Route:** shortest path over the road net, drawn as an ink casing (7.5) under a motorway red line (4.6) with a yellow dashed centre line (1.1, 6/7 dash). Ferry and tunnel legs are dashed red; on the base net they are dashed water blue, ordinary roads are white.
- **Junctions:** named route junctions get a 7px white square with an ink stroke and a small label. They yield: a junction whose square touches a destination or a shield is removed entirely; one whose label touches is kept without its label.
- **Shields:** E-road green road signs (76 by 34) with white border print the sun hours at start and destination, placed to the left of the point.
- **Road classes as kit tiers:** Binnendoor (back road, double thin rule), Hoofdweg (yellow main road in an ink frame), Snelweg (red motorway with yellow dashes). On the homepage the three tiers stand as equals, because the owner's advice depends on the trip. Inside a tool, the ink-filled recommended card follows the visitor's own budget choice.
- **Stages:** a continuous red motorway strip with numbered exit squares above five columns.
- **Arrow:** a single SVG symbol (`#pijl`) in currentColor for every forward affordance; no text arrows.

### Motion
One-time and purposeful, on the custom ease `cubic-bezier(.16, 1, .3, 1)`. The map unfolds once from the left (clip-path, 1.1s); the cartouche and legend slide up into place (0.7s, staggered 0.45s and 0.65s); the route draws itself (1.1s) on every new choice. Sections below rise in once on scroll, staggered 70ms, with a 3s fallback that reveals them if the observer never runs. Wizard steps fade up 0.45s. Under reduced motion all animation and transition time drops to effectively zero and revealed content shows immediately.

## Do's and Don'ts

### Do:
- **Do** put every new box on atlas paper (papier) with a 3px inset ink frame, or on sea (zee) when it is secondary information.
- **Do** express choices and progress in road vocabulary: motorway red for the chosen way, yellow centre lines, exit-square numbers, road classes for tiers, the `#pijl` symbol for forward.
- **Do** keep every destination and its label clear of every panel; add new map panels to the fit's panel list and stack them below 1100px.
- **Do** set figures in condensed 900 tabular numerals with a smaller unit beside them.
- **Do** write in the owner's first person singular, in both Dutch and English.
- **Do** keep reading text at or above `--t-klein` (15px).
- **Do** respect reduced motion; new animation runs once and only on the sheet or on a visitor action.

### Don't:
- **Don't** round corners or add drop shadows to panels, buttons or cards.
- **Don't** introduce grey UI chrome, white panels or a cream that is not the atlas paper.
- **Don't** use motorway red, centre-line yellow or E-road green outside the roles in the One Meaning Per Road Colour Rule.
- **Don't** use text glyphs as icons or arrows; draw them as SVG.
- **Don't** add a small label above a heading; titles stand on their own, and legend keys sit beside their symbol.
- **Don't** use "we", "ons" or "our"; the sender is one builder.
- **Don't** revive the yellow-plus-sky-blue motoring-club look or a van-silhouette mark.
