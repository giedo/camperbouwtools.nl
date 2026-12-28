# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

DIY builders who convert a panel van (Fiat Ducato, Mercedes Sprinter, VW Crafter/Transporter, Ford Transit, Renault Master and similar) into a campervan themselves, before and during the build. They are planning purchases and layout: how big a battery, how much solar, which wire size and fuse, how much water, whether they stay under their maximum mass, how thick the insulation must be. They visit on a laptop at home while planning and on a phone in the van or in a shop.

Priority markets (confirmed Nov 2026): Germany and Austria, the Benelux, Scandinavia and the rest of Europe. The UK is not a first target. Languages today: Dutch and English; German is the logical next language.

## Product Purpose

Free, account-free calculators that turn a builder's own situation (appliances, travel region, people, van size, season) into sizes they can order: Ah, Wp, VA, mm², A, litres, kg, R-value. Every result shows its formula and sources. Success: a builder makes the right purchase the first time, and trusts the site enough to come back for the next system in their build.

## Positioning

Built by a vanlifer, for European builds: metric units, 230 V/12 V, European sun hours (KNMI, PVGIS), EU weight and licence rules (3,500 kg category B, "Masse in fahrbereitem Zustand"/massa rijklaar), European van models. The main competitors (Far Out Ride, VanPowerCalc, Mowgli Adventures) are American: imperial/AWG, 120 V, US rules. The tools are meant to connect to each other (water litres and battery kilos into the payload calculation), which a single-purpose calculator cannot copy. Since 30 Nov 2026 the tools hand values to each other through a build plan stored in the browser (js/bouwplan.js), and "Mijn bouw" collects one shopping list.

## Operating Context

- Five calculators: electrics & battery (5-step wizard), wire size & fuse (live calculator), water & tanks (wizard), weight & payload (wizard), insulation & R-value (wizard). Electrics, water and insulation end in Good/Better/Best product kits; the cable tool ends in a product list and the weight tool in kilos of margin.
- The homepage map legend is a quick check (from, to, season, people, days → sun hours, Wp, Ah, water, R-value) that hands off to the electrics tool.
- Product links go to bol (NL/BE) or Amazon (all other countries) per visitor. Partner IDs are Netlify environment variables, not set yet; the disclosure texts follow from them. The site never shows a fixed price: only a price fetched live from bol's API, on Dutch pages, with the time it was fetched. See Cowork/affiliate-aansluiten.md.
- Visitors can say whether a tool was useful and write a review (Netlify Function + Netlify Blobs). Reviews only appear after the owner approves them on /beheer/ (password in env var BEHEER_WACHTWOORD) and only if the writer gave permission.
- A five-stage build route (src/route.json) runs through twelve tools; new since 30 Nov 2026: bike rack, heater, fridge, cooking, gas, roof layout, axle load.

## Capabilities and Constraints

- Static site: bilingual templates in `src/` rendered by `node build.mjs` into `dist/`, published by Netlify. Calculator logic in `js/` is plain JavaScript, Node-testable, no framework.
- Name: currently "camperbouwtools.nl". An international brand name is allowed (owner decision, Nov 2026); the .nl domain may stay as the Dutch entry. Any new name/domain is undecided and must be checked for availability by the owner.
- Privacy: no tracking without consent, self-hosted fonts, inputs never leave the browser.
- Results are indicative; disclaimer and non-liability clause are in place.
- It is a side project run by one person. The bar is factually correct and useful to builders, not perfect (owner, 29 Nov 2026).

## Brand Commitments

- The sender is the owner, a vanlifer who started this project alone. The site speaks in their first person ("ik"/"I"), not as an anonymous tool brand.
- The owner is not a full self-builder; never present them as having done a complete conversion. In 2016 they bought an already self-built Peugeot Boxer L1H2 ("The Oceantracker"), travelled seven months solo along Europe's coast in it, and built its electrics with an electrician friend. On their second van, a 2020 Peugeot Boxer L4H2, a converter did the windows, insulation and electrics, and the family built the interior themselves. (Owner interview, 29 Nov 2026.)
- The owner's stance on kits: what you need depends on the trip, long stretches off-grid or short trips mostly on campsites; on campsites only, you don't really need solar. So no fixed tier is labelled "my pick" on the homepage; in the tools, the pick follows the visitor's own budget choice.
- The owner's build advice: think the layout through before building anything, because the layout decides where the facilities go. (Owner interview, 29 Nov 2026.)
- Sentence-level voice (register, cadence, word choice) is in VOICE.md.
- Real photos of the owner's vans do not exist in the repo yet.
- Rejected (Nov 2026): the yellow + sky-blue look ("feels like ANWB", the Dutch motoring club), and van-silhouette logos as too literal and uncreative.

## Evidence on Hand

- Calculation sources: KNMI, PVGIS, RDW, EN ISO 6946, Victron manuals (documented on each tool page).
- Photos: none on the site since the map redesign. Earlier openly licensed Wikimedia Commons pictures are kept in `ontwerp/oude-fotos/` with credits in `ontwerp/foto-credits.json`; none show the owner's vans.
- No testimonials, user counts, press or reviews exist. Do not fabricate them.

## Product Principles

1. Sizes you can order, not vague advice: every answer ends in a unit.
2. Show the working: formula and source next to every result.
3. Europe first: metric, 230 V, EU rules, European weather and vans.
4. One build, many systems: the tools feed each other through the build plan.
5. A vanlifer talking to builders: honest, practical, first person.

## Accessibility & Inclusion

Calculators must work by keyboard and on a phone in a workshop or shop (large targets, readable numbers). No product-specific standard beyond WCAG 2.2 AA has been set.
