# Phase 1 audit: camperbouwtools.nl (baseline at commit 2d0b233, measured 1 Dec 2026)

Scope: homepage (NL + EN) and the electrics advisor (/elektra/). Intensity: medium (default; owner inputs were empty placeholders).
Method: local build (`node build.mjs`), served from dist/ with python http.server, measured in headless Chromium via Playwright (computed styles of every visible element) and Lighthouse 12.2.1.
Screenshots: audit/baseline/*.png (home-nl 375/768/1440, home-en 375/1440, elektra-nl 375/768/1440, elektra result 1440; each as -fold and -full).

## 1. Volume inventory (homepage, 1440px, visible text elements incl. SVG map text)

| Metric | Measured | Brief said |
|---|---|---|
| Text elements | 240 | |
| Condensed face | 152 (63%) | ~70% |
| Uppercase | 85 (35%) | ~47% |
| Weight 800+ | 106 (44%) | ~37% |
| Condensed AND uppercase AND 800+ | 82 (34%) | |
| Electrics page: condensed / uppercase / 800+ / all three | 57% / 48% / 54% / 45% | |

The gap with the brief is most likely method (I count SVG map labels and every text-owning node) [hypothesis]. The direction is the same: the tool page is louder than the homepage [verified].

| Role | Selector (count) | Face / case / weight / size |
|---|---|---|
| Heading | `.kartouche h1` (1) | cond / UPPER / 900 / 75.6px |
| Heading | `.sectie-kop h2`, `.colofon-kop h2`, faq h2 (5) | cond / UPPER / 900 / 76px |
| Heading | `.omslag-band h2` "Begin bij je stroom." (1) | cond / UPPER / 900 / **96px, larger than the H1** |
| Heading | `.tool-regel h3` (6), `.etappe h3` (5), `.route-kaart h3` (3) | cond / UPPER / 900 / 37-43px |
| Heading | `.legenda h2` (1), footer h2 (3) | cond / UPPER / 900 / 20-28px |
| Nav | `.index a` (3), etappe tool links `.etappe-tools a` (35) | cond / UPPER / 800 / 17px |
| Button | `.btn-primary`, `.btn-secundair`, cookie buttons (6) | cond / UPPER / 800 / 16-20px |
| Control label | `.knoppenrij label` segments (10), legend selects (2) | cond / UPPER / 800 / 17-20px |
| Label | `.geeft` units (6), `.wegnaam` (3), `.schaalbox span` (3), `.faq summary` (6), `.colofon dt` (6), cookie `b` (1) | cond / UPPER / 700-900 |
| Map | destinations (26) 700 13px (16px chosen), junctions (3) 600 11.5px, grid refs (14) 700 13px, shields (2) 900 21px, sea names (4) Sofia Sans italic 600 14px | cond, mixed case |
| Data | `.leg .waarde` (5) 900 27px, `.prijs` (3) 900 48px | cond, tabular |
| Electrics page extra | routebalk numbers (5) 900, stage names (5) 900 UPPER, stage chips (13) 800 UPPER, wizard step names (5) 800 UPPER, choice titles (4) 900 UPPER 28px, `.keuze-meta` (4) 800 UPPER, `.formule` (4) 800 | |

## 2. Color usage per token (visible HTML elements, 1440px; SVG map colors listed separately)

| Token | Homepage roles | Electrics page roles |
|---|---|---|
| --snelweg (red) | cookie Accept, legend CTA, routes CTA, legend swatch, etappes road strip, Snelweg road class, **closing cover band (full red slab)**; on map: route line, chosen squares; global: focus ring, link hover | cookie Accept, route-gate CTA, wizard Next, legend swatch, routebalk road, wizard progress fill, "Mijn bouw" link text; result: product CTAs, `.waarom-lijst` bullets |
| --eweg (green) | language tab, legend swatch, **colofon header block (full green slab)**, E12V mark, map shields | language tab, swatch, done-stage numbers, chosen tier ring (4px box-shadow) and "In mijn bouwplan" button, source bullets, toggles |
| --middenstreep (yellow) | Hoofdweg road class, cookie link text, dashes in road strip and route, selection | "Volgende op je route" label, links on ink card, recommended badge |
| --zee | map sheet, closing mini-map | "Wat je krijgt" panel, 4 formula strips, feedback card, first spec chip |
| --zon-1..4 | map land fill (data), scale key (data), legend sun swatch (data), hover on segments/index/tool chips (non-data) | route gate background (zon-3, non-data), hover states |
| --inkt fill | cookie bar, checked segments, closing-cover button | current nav item, stage chip, current stage number, ink "next step" card, recommended tier card |

Saturated accents visible at once in the 1440 first viewport [verified, home-nl-1440-fold.png]: red (route, CTA, cookie, swatch), green (2 shields, E12V, language tab, swatch), yellow (route dashes), blue sea, 4 sun tints. Below the fold the page alternates large red, green and ink slabs.

## 3. Frames and lines

| Page | 3px ink frames (visible) | 2px frames | 1px rules |
|---|---|---|---|
| Home 1440 | 24: cookie ×2, index, kartouche, legenda, legend CTA, schaalbox, toolslegenda, etappes road, exit squares ×5, route cards ×3, road-class swatches ×3, routes CTA, colofon, omslag, omslag CTA | 14: sheet outline, 2 select labels, 10 segments, scale bar | legend rows, tool rows, FAQ, colofon, footer |
| Electrics 1440 (step 1) | 13: cookie ×2, index, route gate, 2 gate buttons, tool cartouche, "wat je krijgt", tool panel, Next, feedback card, 2 feedback buttons | 23: stage numbers ×5, stage chips ×13, choice cards ×4, input | |

Contrast of the hairline token: `--lijn` #cfcab9 on paper = **1.57:1** [verified]. Fine for decorative row rules, but below the 3:1 WCAG 1.4.11 minimum if a hairline becomes the only boundary of a field or control. `--grens` #7b7768 = 4.29:1.

## 4. Map layers (homepage 1440)

| Layer | Count | Treatment |
|---|---|---|
| Land fill by sun tint | 87 paths, 4 tints + outside | stroke --grens .55 |
| Base road net | 84 white segments, width 2.4, opacity .85 | always on |
| Ferry/tunnel | 2 | dashed water blue |
| Destinations | 26 squares + labels | 700 13px, paper halo 3px, all equal weight |
| Route | casing 7.5 + red 4.6 + yellow dash 1.1 | redraws on every change |
| Junctions on route | 3 (Bordeaux, Irun, Burgos) | 600 11.5px |
| Sun-hour shields | 2 | green 76×34, 900 21px |
| Sea names | 5 (4 visible) | italic tracked .18em; water-tekst on zee = 3.39:1 |
| Grid references | 14 (A-H, 1-6) | 700 13px soft ink |
| Folds | 4 | 1px line + soft shadow |
| Overlays | 4 framed panels (cartouche, legend, index, scale box) | |

## 5. Motion inventory

| Motion | Trigger | Duration / delay / easing | Purpose | Verdict |
|---|---|---|---|---|
| `openvouwen` map clip-path | every page load (not once per session) | 1.1s, delay .1s, --ease | orient | tune: shorter, once per session |
| `route-teken` stroke-dashoffset | load and every legend change | 1.1s, --ease | connect | keep, tune (shorter on change) |
| `kader-in` cartouche / legend | load | .7s, delays .45s/.65s, 14px | orient | tune: sequence ends at 1.35s; target ≤1.2s, 8-12px |
| `.opkomst` scroll reveal (18 elements home) | IntersectionObserver | .7s, 18px, 70ms stagger | orient (weak) | tune: shorter, fewer, smaller offset |
| `vangnet` | 3s fallback if `js-ok` never set | 0s | safety | keep. Note: `js-ok` is set synchronously when shared.js parses, so the fallback only covers shared.js failing to load |
| `stap-in` wizard step | step change | .45s, 10px | orient | keep, tune |
| Button bg/color, arrow +4px | hover | .2s / .25s | confirm | keep |
| Tool row arrow +6px | hover | .25s | confirm | keep; focus parity missing (`:hover` only) |
| Destination square scale 1.4 | hover/focus | .2s | confirm | keep |
| FAQ plus rotate | toggle | .25s | confirm | keep; panel itself opens with no transition |
| Choice-card check, toggle knob | select | .2-.3s | confirm | keep |
| `.balk-vol` fill bar | result | **width** .6s | confirm | tune: animates a layout property (constraint violation), use scaleX |
| Product CTA translateX | hover | .2s | confirm | keep |
| Smooth scroll | anchors | browser | orient | keep (already off under reduced motion) |
| Number tween, View Transitions, FAQ height | none | | | absent |

Transitions in use: 58 elements on home, 28 on electrics step 1 [verified, matches brief]. Reduced motion: global block sets durations to .01ms and shows `.opkomst` content; colour/state changes still apply instantly [verified in CSS].

## 6. Top 10 noise sources (ranked by visual impact) [ranking is design judgment; evidence verified]

1. **Every heading at full volume.** All h1/h2/h3 are 900 uppercase condensed; 5 section h2 at 76px equal the H1 (75.6px), and the closing h2 (96px) is larger than it. No single loud element per viewport. (`h1, h2, h3` rule line 60; `.omslag-band h2` line 275; home-nl-1440-full.png)
2. **Condensed 800 uppercase for all small interactive text.** 82 of 240 home elements (34%) and 45% on the tool page combine all three; 35 stage tool links alone. (`.etappe-tools a`, `.knoppenrij label`, `.index a`, `.geeft`)
3. **Frame count.** 24 heavy 3px frames on home, 13 heavy + 23 medium on tool step 1. Nothing reads as the special one. (`.kader`, `outline: var(--kader)` in 20+ rules)
4. **Large saturated slabs below the fold.** Full green colofon header, full red closing band (about 840×440px), red road strip, and on tools an ink "next step" card. (`.colofon-kop`, `.omslag-band`, `.etappes-weg`, `.vs-kaart`)
5. **Red has too many jobs.** 7 red fill roles on home (cookie, two CTAs, swatch, road strip, road class, cover band) plus route, selection, focus and hover. The closing CTA is ink instead of red, so the primary button is inconsistent.
6. **Dense map with flat label hierarchy.** 26 equal-weight destinations, 84 always-on white roads, 14 grid refs, 4 folds and 4 sun tints all at one level; only the chosen route stands forward. (home-nl-1440-fold.png)
7. **Top-right double strip.** Framed index plus framed scale box with five uppercase items (bar, 500 km, tint key, caption, distance) in 13px caps. (`.schaalbox`)
8. **Tool page header stack.** Framed nav, red routebalk with 18 framed numbers and chips, yellow framed route gate with two buttons, cartouche, sea panel and red progress strip all sit before the first question; at 1440×900 the first question is below the fold. (elektra-nl-1440-fold.png)
9. **Result tiers on tool page.** Ink card, yellow badge, red CTAs, a green 4px ring and a green "in bouwplan" button all signal selection at once. (`.tier-kaart.is-aanbevolen`, `.is-gekozen`, `.btn-kies-tier[aria-pressed]`; elektra-nl-1440-result-full.png)
10. **Cookie bar as a shout.** Ink full-width bar with a 900 uppercase lead and a red button, about 145px of an 812px phone fold, and it causes layout shift (see 8).

## 7. Regression baseline (default trip: Utrecht → Algarve, summer, 2 persons, 3 days)

| Output | NL as displayed | EN as displayed |
|---|---|---|
| Sun per day at destination | 6,9 u | 6.9 h |
| Solar for 1 kWh/day | 210 Wp | 210 Wp |
| Battery row | Accu, 3 dagen zonder bijladen · 270 Ah | Battery, 3 days without charging · 270 Ah |
| Water row | Drinkwater, 2 personen · 60 L | Fresh water, 2 people · 60 L |
| Insulation | R 1,0 | R 1.0 |
| Sun swatch | var(--zon-4) | var(--zon-4) |
| Distance (scale box) | Over de weg ± 2.430 km | By road about 2,430 km |
| Start shield / destination shield | 4,7 u / 6,9 u | 4.7 h / 6.9 h |
| Route junction labels | Bordeaux, Irun, Burgos | same |
| Roof note (>600 Wp) | hidden | hidden |
| Kit prices (JS) | Goed 750 · Beter 942 · Best 2.094 | 750 · 942 · 2,094 |

Note: the static HTML fallback prices are 600 / 940 / 1.350, so visitors without JS see different numbers from those with JS [verified]. Flag only, not in scope.

Extra anchor, electrics advisor (profile "Weekendkampeerder", all other steps default, Next ×4): Dagverbruik 559 Wh · Accu (min.) 98 Ah · Zonnepanelen 175 Wp · Omvormer 300 W · Goed ≈ € 730 · Beter ≈ € 902 · Best ≈ € 2.044. Unit tests: 8/8 pass.

## 8. Performance and accessibility baseline (local static server, no compression; compare relatively only)

| Page | Lighthouse perf (2 runs) | A11y | LCP | FCP | TBT | CLS (Lighthouse) | CLS (Playwright, 3 runs) |
|---|---|---|---|---|---|---|---|
| Home | 83, 84 | 100 | 3.9 s | 2.7 s | 120 / 50 ms | 0 | 0.000 (375), 0.0002 (1440) |
| Electrics | 77, 97 | 100 | 2.6 s | 1.2 s | 0 / 10 ms | 0.447, 0 | **0.509 (375), 0.159 (1440)**, all runs |

CLS source [verified by attribution plus a run with consent pre-set]: the cookie banner is unhidden by JS after first render and pushes `main` down. With consent stored: 1440 → 0, 375 → 0.157 (the rest is most likely the route gate inserted by bouwplan.js [hypothesis]). Home HTML is 350 KB because the map is inlined.

Contrast checks [verified]: white on red 4.85, white on green 5.85, ink on paper 17.32, soft ink on paper 8.87, red text on paper 4.64, yellow on ink 12.65, ink on sea 10.55, sea names 3.39 (below 4.5 for 14px text), hairline 1.57.

## 9. Copy that adds visual noise (flag only, no changes)

- "Legenda: de rekentools" repeats "Legenda van je reis" and uses the "label: heading" pattern DESIGN.md forbids. Possible alternative: "De rekentools".
- "Cookies? Alleen met jouw ja." set as an uppercase 900 lead inside a sentence; could be sentence case at body weight.
- Scale box caption "Zonuren apr–sep: 4 tot 7" plus distance in caps; could move to the legend or appear on hover.
- `.geeft` unit strings ("Ah · Wp · VA") repeat what the descriptions say; candidates to drop or quiet.
