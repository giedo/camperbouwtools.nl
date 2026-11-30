---
version: 1
slug: "src-pages-home-html"
primary_target: "src/pages/home.html"
related_targets: ["src/pages/elektra.html","src/pages/kabels.html","src/pages/water.html","src/pages/gewicht.html","src/pages/isolatie.html"]
---

## Scope

Homepage of camperbouwtools.nl (NL `/`, EN `/en/`), visitor mode Persuade. Tool pages (`src/pages/elektra.html` etc.) inherit the same world in Operate mode.

## Audience, job, action

European DIY van builders (DACH, Benelux, Scandinavia first) planning their electrics, water, weight and insulation. Primary action: get a first answer in the hero (destination + season → sun hours, Wp, Ah, water, insulation target), then open a calculator.

## Direction contract

THESIS: The site is an unfolded European road map. Where you drive decides your numbers: the land is tinted by measured sun hours and the legend box is the calculator. It refuses the category default of a van-at-sunset photo hero over a row of tool cards.

OWN-WORLD: Sea #a6cbe0 owns the ground; land tinted in four sun-hour classes (#dce8d3, #e9ecc6, #f1e0ae, #f2c98d) with neutral #ece9e0 outside Europe; map paper #fbfaf5 for cartouche, legend and colophon boxes framed in 3px ink #161616; motorway red #d7301f with ink casing for routes and the primary action; E-road green #18734a shields for key figures; water labels italic #2c6b8f. Sofia Sans Extra Condensed 800–900 uppercase for titles, place names and figures; Sofia Sans for running text. Fold creases, A–H / 1–6 grid references in the paper margin, a scale bar.

STORY: The visitor sees Europe, picks where they will drive, watches a red route draw itself and the legend print their sizes. They believe the numbers because the land itself carries them (PVGIS data, colophon names the sources). They open the calculator the legend points to.

FIRST VIEWPORT: Full-bleed map sheet inside a 30px paper margin with grid references. Title cartouche top-left: small wordmark, "Waar rijd je heen?" at display size, one sentence. Tool index box top-right (five tools + language). Legend box bottom-right is the live quick check: Van / Naar selects, season, people, days; rows for sun hours, Wp, Ah, water, insulation target; motorway-red "Maak mijn bouwplan" button. Clicking a city on the map sets the destination. Scale bar and sun-hour key bottom-left.

FORM: Fold-out European road map (Falk-Plan, Michelin, Generalkarte), position 3 of the ordered grounded list, assigned by the roll and confirmed by the owner after a bolder re-roll. seed:779660634ff1f081. Raises kept: total palette commitment (no grey UI chrome), results print as legend rows, one monumental figure per result, the map unfolds once on load.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Memorable moment

Choosing "Lofoten, winter" and watching the legend drop to 0.2 sun hours and ask for R 2.5 insulation, while "Algarve, summer" needs a third of the solar.

## Unresolved

- Brand name: owner allows an international name; candidates proposed alongside the logos.
- German translation is the next language; not built yet.
