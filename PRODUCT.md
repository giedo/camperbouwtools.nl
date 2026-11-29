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

Built by a self-builder, for European builds: metric units, 230 V/12 V, European sun hours (KNMI, PVGIS), EU weight and licence rules (3,500 kg category B, "Masse in fahrbereitem Zustand"/massa rijklaar), European van models. The main competitors (Far Out Ride, VanPowerCalc, Mowgli Adventures) are American: imperial/AWG, 120 V, US rules. The tools also connect to each other (water litres and battery kilos land in the payload calculation), which a single-purpose calculator cannot copy.

## Operating Context

- Five calculators: electrics & battery (5-step wizard), wire size & fuse (live calculator), water & tanks (wizard), weight & payload (wizard), insulation & R-value (wizard). Each ends in a copyable summary and Good/Better/Best product kits.
- The homepage carries a quick off-grid check (people × days × power → water, battery, payload kilos).
- Product links go to Bol.com (NL/BE) or Amazon marketplaces per visitor; affiliate IDs not active yet.
- Visitors can say whether a tool was useful (Netlify Forms).

## Capabilities and Constraints

- Static site: bilingual templates in `src/` rendered by `node build.mjs` into `dist/`, published by Netlify. Calculator logic in `js/` is plain JavaScript, Node-testable, no framework.
- Name: currently "camperbouwtools.nl". An international brand name is allowed (owner decision, Nov 2026); the .nl domain may stay as the Dutch entry. Any new name/domain is undecided and must be checked for availability by the owner.
- Privacy: no tracking without consent, self-hosted fonts, inputs never leave the browser.
- Results are indicative; disclaimer and non-liability clause are in place.

## Brand Commitments

- The sender is the owner: a self-builder. A personal, first-person voice ("I built my own van") is allowed and preferred over an anonymous tool brand. Real photos of the owner's own van do not exist in the repo yet.
- Rejected (Nov 2026): the yellow + sky-blue look ("feels like ANWB", the Dutch motoring club), and van-silhouette logos as too literal and uncreative.

## Evidence on Hand

- Calculation sources: KNMI, PVGIS, RDW, EN ISO 6946, Victron manuals (documented on each tool page).
- Photos: openly licensed Wikimedia Commons pictures in `assets/img/` (credited in the footer); none show the owner's own van.
- No testimonials, user counts, press or reviews exist. Do not fabricate them.

## Product Principles

1. Sizes you can order, not vague advice: every answer ends in a unit.
2. Show the working: formula and source next to every result.
3. Europe first: metric, 230 V, EU rules, European weather and vans.
4. One build, many systems: the tools feed each other.
5. A builder talking to a builder: honest, practical, first person.

## Accessibility & Inclusion

Calculators must work by keyboard and on a phone in a workshop or shop (large targets, readable numbers). No product-specific standard beyond WCAG 2.2 AA has been set.
