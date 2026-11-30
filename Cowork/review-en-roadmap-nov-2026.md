# Camperbouwtools.nl — review, onderzoek en roadmap (25 nov 2026)

## 1. Inhoudelijke review van de tools

| Tool | Gevonden | Was | Nu |
| --- | --- | --- | --- |
| Elektra | Zonuren NL ~2,5× te laag | zomer 1,7 / winter 0,8 | apr–sep 4,2 / okt–mrt 1,0 (KNMI: juni ± 200 W/m² daggemiddeld ≈ 4,8 kWh/m²/dag) |
| Elektra | Gevolg: absurd zonadvies | weekendprofiel → **1042 Wp** | weekendprofiel → **200 Wp** |
| Elektra | Koelkast draaide 24 u op vol vermogen | 45 W × 24 u = 1080 Wh (en uitleg zei zelf 180 Wh) | 45 W × 9 u ≈ 400 Wh (± 40% looptijd) |
| Elektra | Zuid-Europa te laag | zomer 5,5 | 6,3 / winter 2,7 (PVGIS-orde Sevilla/Marseille) |
| Elektra | Ah altijd ÷ 12 V | ook voor LiFePO4 | LiFePO4 ÷ 12,8 V, AGM/lood ÷ 12 V |
| Elektra | "Best"-tier = flexibele panelen | flexibel als premium | rigide back-contact als premium (flex wordt heter, gaat korter mee) |
| Elektra | Omvormer-eigenverbruik niet genoemd | — | melding: 150–250 Wh/dag als hij aan blijft |
| Elektra | Dakruimte niet bewaakt | — | waarschuwing boven ± 600 Wp |
| Kabels | Zekering op 100% van de stroom | 30 A-lader → 30 A-zekering | ≥ 1,25 × stroom → 40 A (zekering continu max. ± 80%) |
| Kabels | Omvormerstroom zonder rendement | 1000 W → 83 A | optie "omvormer": 1000 W → 93 A → 35 mm² + 125 A |
| Kabels | AWG-label | 50 mm² = 1 AWG | 50 mm² = 1/0 AWG |
| Water | **Drinken ontbrak** in de verbruikslijst | 6,5 L p.p. | 8,5 L p.p. (2 L drinken erbij) |
| Gewicht | Onduidelijk welk gewicht van het kenteken | "eigengewicht" | "massa rijklaar" (veld G, incl. 75 kg bestuurder + 90% brandstof); bestuurder niet dubbel geteld |
| Gewicht | "Laat wegen bij de RDW" | RDW weegt niet op verzoek | openbare weegbrug; aslast apart benoemd; rijbewijs B 3500 kg (+ NL-regeling e-bussen) |
| Isolatie | **Luchtlaag als materiaal (λ 0,025)** | 50 mm lucht → R 2,0 | EN ISO 6946: max. R 0,18 vanaf 25 mm |
| Isolatie | Overgangsweerstand altijd wand | 0,13 + 0,04 | dak 0,14 / wand 0,17 / vloer 0,21 |
| Isolatie | Vergelijking nieuwbouw verouderd | Rc 3,5 | Rc 4,7 (gevel, Bbl) |

Alle rekenkernen zijn in Node getest (zie sessie); uitkomsten komen overeen met praktijkwaarden (Victron-handleiding: 1000 W-omvormer → 35 mm²).

## 2. Amazon-affiliate: wat we weten

- **Amazon.nl** heeft sinds maart 2020 een eigen partnerprogramma (PartnerNet). Commissie per categorie; de enige openbare cijfers zijn van de lancering (gemiddeld ± 9,8%, sommige categorieën 14%) en kunnen intussen lager zijn. Controleer de actuele tabel in PartnerNet.
- **EU-landen**: met één Associates-account (store ID) kun je verdienen in UK, DE, FR, IT, ES. **Nederland** zit in een aparte groep: daar stel je betaling apart in. **België (amazon.com.be)** kwamen we niet tegen in de OneLink-lijsten.
- **OneLink** (automatisch doorsturen naar het juiste land) werkt volgens Geniuslink niet voor amazon.nl. Daarom kiest de site zelf de winkel per bezoeker (`kiesWinkel()` in `js/shared.js`).
- **Regels**: drie kwalificerende verkopen binnen 180 dagen, anders sluit Amazon het account. De zin "Als Amazon-partner verdienen wij aan kwalificerende aankopen" staat al in de disclaimer.
- **Aanpak in de code**: Bol blijft voor NL/BE (met directe productlinks); Amazon-zoeklinks per land met `&tag=` zodra je tags invult in `WINKELS`. Zoektermen zijn per taal (NL/EN), zodat ze op elke Amazon-site werken.

## 3. Ontbrekende tools (onderzoek + prioriteit)

Concurrenten zijn vooral Amerikaans (Far Out Ride: elektra-, kabel-, MPPT-calculator en dakindeling; VanPowerCalc; Mowgli Adventures). Geen ervan rekent metrisch met 230 V, EU-regels en Europese zonuren: dat is onze niche, in NL én EN.

1. **Standkachel & verwarming** — warmteverlies = Σ U × A × ΔT uit de isolatietool → benodigd kW (2 vs 4 kW) en liters diesel per nacht. Unieke koppeling tussen twee tools.
2. **Aslast-check** — gewicht per positie × afstand tot de assen → voor- en achteraslast tegen de RDW-limieten. Niemand in Europa heeft dit; grootste veiligheidsrisico bij zelfbouw.
3. **Gas (LPG)-planner** — verbruik per toestel → dagen per 5/11 kg-fles of tankgrootte.
4. **Dakindeling** — panelen, dakluik en imperiaal op de echte maten van Ducato, Sprinter, Transit, Crafter, Master.
5. **Condens & ventilatie** — vochtproductie per persoon en dauwpunt in de wand; sluit aan op isolatie.
6. **Walstroom-check** — 4/6/10/16 A camping-aansluiting → wat kan tegelijk aan.
7. **Laadtijd** — hoe lang laden via DC-DC, zon en walstroom.
8. **Mijn bouwplan** — alle uitkomsten bij elkaar (lokaal in de browser opgeslagen) met totaalbudget en totaalgewicht.
9. **RDW-ombouwchecklist kampeerauto** (NL) — veel zoekvolume; eisen eerst bij de RDW verifiëren.

## 4. Nog te doen door de eigenaar

- [ ] Logo kiezen (`ontwerp/logo-keuze.html`); site staat nu op A · Blokbus.
- [ ] Netlify: build command `node build.mjs`, publish `dist` (staat in `netlify.toml`). **Formulierdetectie aanzetten** onder Forms, anders komt feedback niet binnen.
- [ ] E-mailadres `hallo@camperbouwtools.nl` bestaat? Anders aanpassen in `src/pages/cookies.html` en `disclaimer.html`.
- [ ] Bol Partner-deeplink en Amazon-tags invullen in `WINKELS` (`js/shared.js`).
- [ ] Wil je statistiek? Zet `METING.src` (bijv. Plausible of GoatCounter); laadt pas na toestemming.
- [ ] Voorbeeldgetallen op de homepage (tegels, pakketprijs) controleren.
