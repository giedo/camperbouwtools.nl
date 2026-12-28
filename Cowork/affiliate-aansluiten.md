# Affiliate aansluiten

De site is klaar voor bol (Nederland en België) en Amazon (alle andere landen). Zolang de gegevens hieronder niet zijn ingevuld, werken alle links gewoon, zonder commissie en zonder prijzen. De site zegt dat dan ook eerlijk.

## Wat jij moet doen

Vul in bij Netlify: Site configuration → Environment variables. Daarna opnieuw deployen.

| Naam | Waar vind je het | Waarvoor |
|---|---|---|
| `BOL_SITE_ID` | bol-affiliateaccount, bij je websitegegevens (alleen cijfers) | commissie op bol-links |
| `BOL_CLIENT_ID` en `BOL_CLIENT_SECRET` | bol-affiliateaccount → Account → Open API → Toevoegen | actuele prijzen en productcontrole |
| `AMAZON_TAG_DE` | Amazon PartnerNet Duitsland, je tracking-ID (`naam-21`) | commissie via amazon.de |
| `AMAZON_TAG_FR`, `_ES`, `_IT`, `_SE`, `_PL`, `_IE`, `_UK`, `_US` | idem, per land | commissie per land |

1. Meld camperbouwtools.nl aan op https://partner.bol.com/account/registratie/start. bol antwoordt meestal binnen 7 dagen. De API-knop verschijnt pas na goedkeuring.
2. Zet `BOL_CLIENT_SECRET` als geheim in Netlify, nooit in de code of in een chat.
3. Begin bij Amazon met Duitsland: landen zonder eigen Amazon (Oostenrijk, Denemarken, Noorwegen, Finland) gaan ook daarheen.
4. Klik na de deploy op een productlink. Bij bol eindigt het adres op een code met jouw SiteId.
5. Open `/beheer/` en klik op "Controleer Nederland" en "Controleer België".

## Hoe de prijscontrole werkt

- Er staan geen vaste prijzen meer op de site.
- Een prijs komt live van bol en is hooguit 10 minuten oud. De tijd staat erbij.
- Voor elk product controleert de server of bol nog hetzelfde product teruggeeft (nummer en titel), of het nieuw is en of het te koop is. Klopt er iets niet, dan is er geen prijs en wordt de link een zoekopdracht.
- Is bol niet bereikbaar, dan is er geen prijs.
- Prijzen staan alleen op Nederlandse pagina's: de API-voorwaarden (art. 3.5) staan andere talen niet toe.
- Bij Amazon staan nooit prijzen. Dat mag alleen via hun eigen API.

Producten beheer je in `src/winkels/producten.mjs`.

## Regels om te onthouden

- bol: https://affiliate.bol.com/nl/algemene-voorwaarden/ (versie 26 februari 2026). Prijzen moeten kloppen (3.6), alleen gericht op NL en BE (3.16), duidelijk vermelden dat je doorlinkt (3.8 v), niet via je eigen link voor jezelf bestellen (3.12 a).
- Amazon: https://partnernet.amazon.nl/help/operating/policies. De verplichte zin "Als Amazon-partner verdien ik aan kwalificerende aankopen" verschijnt vanzelf in de voettekst en de disclaimer zodra er een tag is.
