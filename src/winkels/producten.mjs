/* ============================================================
   Productcatalogus: welke producten linken direct naar bol?
   ------------------------------------------------------------
   Eén bron voor de site (build.mjs maakt er js/winkel-data.js van)
   en voor de prijscontrole (netlify/lib/bol-prijzen.mjs).

   id    product-ID uit de bol-URL
   slug  leesbare deel van de bol-URL
   eis   woorden die in de producttitel van bol móéten staan
   niet  woorden die er juist niet in mogen staan
         (kleine letters, zonder spaties en leestekens: "100/30" wordt "10030")

   Hier staan bewust GEEN prijzen. Een prijs komt altijd live van bol.
   Verdwijnt een product, haal dan de regel weg: de link wordt een zoekopdracht.
   ============================================================ */
export const PRODUCTEN = {
  "accu-budget-100": { id: "9300000232584417", slug: "lifepo4-accu-12-8v-100ah-lithium-accu-met-bms-1280wh-deep-cycle-lifepo4-12v-accu-tot-12000-cycli-lifepo4-lader-lifepo4-acculader-geschikt-voor-camper-solar-power-station-back-up-systeem-veilige-en-duurzame-accu", eis: ["lifepo4", "100ah"] },
  "accu-beter-100": { id: "9300000230832730", slug: "aqua-marina-lifepo4-accu-12v-100ah-met-bluetooth-krachtige-lithiumbatterij", eis: ["lifepo4", "100ah", "bluetooth"] },
  "accu-beter-150": { id: "9300000271521855", slug: "humsienk-12v-150ah-lifepo4-lithiumaccu-bci-groep-31-bluetooth-ingebouwde-110a-bms-deep-cycle-accu-voor-zonne-energie-campers-maritiem-gebruik-en-off-grid-toepassingen-15-000-levenscycli-veilig-en-lichtgewicht-150ah-basismodel", eis: ["lifepo4", "150ah", "bluetooth"] },
  "accu-victron-200": { id: "9300000225009049", slug: "victron-lifepo4-accu-12-8v-200ah-ng-bat512120620", eis: ["victron", "200ah", "ng"], niet: ["smart"] },
  "mppt-75/15": { id: "9200000083566244", slug: "victron-smartsolar-mppt-75-15-laadregelaar", eis: ["smartsolar", "7515"] },
  "mppt-100/30": { id: "9200000090864638", slug: "victron-smartsolar-mppt-100-30", eis: ["smartsolar", "10030"] },
  "mppt-100/50": { id: "9200000090864642", slug: "victron-smartsolar-mppt-100-50", eis: ["smartsolar", "10050"] },
  "mppt-150/60": { id: "9300000027760900", slug: "victron-smartsolar-mppt-150-60-mc4", eis: ["smartsolar", "15060"] },
  "mppt-150/85": { id: "9300000015070584", slug: "victron-smartsolar-mppt-150-85-tr-ve-can", eis: ["smartsolar", "15085"] },
  "mppt-150/100": { id: "9300000019491825", slug: "victron-smartsolar-mppt-150-100-tr", eis: ["smartsolar", "150100"] },
  "phoenix-375": { id: "9200000123494052", slug: "victron-phoenix-omvormer-12-375-schuko", eis: ["phoenix", "12375"] },
  "phoenix-500": { id: "9200000122842854", slug: "victron-phoenix-ve-direct-12-500-omvormer", eis: ["phoenix", "12500"] },
  "phoenix-800": { id: "9300000017348749", slug: "phoenix-inverter-12-800-ve-direct-schuko", eis: ["phoenix", "12800"] },
  "phoenix-1200": { id: "9200000104520133", slug: "victron-omvormer-phoenix-12-1200-ve-direct-schuko-outlet", eis: ["phoenix", "121200"] },
  "phoenix-smart-1600": { id: "9300000124989425", slug: "victron-omvormer-phoenix-12-1600-smart", eis: ["phoenix", "smart", "121600"] },
  "phoenix-smart-2000": { id: "9300000148645369", slug: "phoenix-inverter-smart-12-2000-230v", eis: ["phoenix", "smart", "122000"] },
  "phoenix-smart-3000": { id: "9200000122904918", slug: "victron-phoenix-inverter-12-3000-230v-smart", eis: ["phoenix", "smart", "123000"] },
  "orion-18": { id: "9200000131119867", slug: "victron-orion-tr-smart-12-12-18a-acculader", eis: ["oriontrsmart", "121218"] },
  "orion-30": { id: "9300000000216946", slug: "victron-orion-tr-smart-12-12-30a-niet-geisoleerd", eis: ["oriontrsmart", "121230", "nietgeisoleerd"] },
  "orion-30-isolated": { id: "9200000122650089", slug: "victron-orion-tr-smart-12-12-30a-isolated", eis: ["oriontrsmart", "121230"], niet: ["nonisolated", "nietgeisoleerd"] },
  "smartshunt-500": { id: "9300000000270387", slug: "victron-smartshunt-500a-50mv-accumonitor", eis: ["smartshunt", "500a"] },
  "jerrycan-20": { id: "9200000115911468", slug: "watertank-jerrycan-20-liter-voor-de-camping-picknick-waterjerrycans", eis: ["jerrycan", "20liter"] },
  "shurflo-12v": { id: "9200000110953877", slug: "waterpomp-shurflo-zelfaanzuigend", eis: ["shurflo"] },
  "truma-therme": { id: "9300000043692019", slug: "therme-2-truma-boiler", eis: ["truma", "therme"] },
  "aqualogic-inline": { id: "9300000110655111", slug: "aqua-logic-inline-c-ultra-5-inch-camper-caravan-boot", eis: ["aqualogic", "inline"] },
  "armaflex-19-rol": { id: "9200000129136025", slug: "armaflex-19mm-plaat-op-rol-zelfklevend", eis: ["armaflex", "19mm"] },
  "accu-budget-200": { id: "9300000179757923", slug: "lifepo4-accu-12v-200ah", eis: ["lifepo4", "200ah"] },
  "bluesolar-75/15": { id: "9200000061661091", slug: "victron-bluesolar-mppt-75-15", eis: ["bluesolar", "7515"] },
  "bluesolar-100/30": { id: "9200000086587533", slug: "victron-bluesolar-mppt-100-30", eis: ["bluesolar", "10030"] },
  "bluesolar-100/50": { id: "9200000086583449", slug: "victron-bluesolar-mppt-100-50", eis: ["bluesolar", "10050"] },
  "paneel-victron-115": { id: "9200000112729790", slug: "victron-bluesolar-115wp-mono", eis: ["victron", "115w"] },
  "paneel-victron-175": { id: "9200000112729788", slug: "victron-zonnepaneel-12v-monocrystallijn-12-volt-175-watt", eis: ["victron", "175w"] },
  "edecoa-1000": { id: "9300000024305118", slug: "edecoa-12v-230v-zuivere-sinus-omvormer-1000w-2000w-controller-usb-poort", eis: ["edecoa", "1000w"] },
  "fiamma-rolltank-23": { id: "9200000110953959", slug: "fiamma-afvalwatertank-afvalwatertanks-grijs", eis: ["fiamma", "23"] },
  "whale-babyfoot": { id: "9300000038403365", slug: "whale-voetpomp-babyfoot-galley-gp4618", eis: ["whale", "babyfoot"] },
  "seaflo-druktank": { id: "9200000123477459", slug: "seaflo-druktank-accumulatortank-0-75liter", eis: ["seaflo", "druktank"] },
  "easycamp-douche-20": { id: "9200000026334038", slug: "easy-camp-solar-shower-campingdouche-20l-zwart", eis: ["easycamp", "solarshower"] },
  "armaflex-32": { id: "9300000170758362", slug: "armacell-armaflex-microban-isolerende-panelen-zelfklevend-32-mm", eis: ["armaflex", "32mm"] },
  "tesa-alutape-50": { id: "9200000061998352", slug: "tesa-63652-aluminiumtape-premium-50mm-x-25m", eis: ["tesa", "aluminiumtape", "50mm"] },
  "dometic-crx-50": { id: "9200000105075071", slug: "dometic-coolmatic-crx-50-compressor-koelkast-50l", eis: ["dometic", "crx50"] },
  "dometic-cfx3-45": { id: "9300000038055224", slug: "dometic-cfx3-45-compressor-koelbox", eis: ["dometic", "cfx345"] },
  "dometic-rm-5310": { id: "9200000094695374", slug: "koelkast-5000-serie", eis: ["koelkast", "5000"] },
  "autoterm-2d": { id: "9200000105757055", slug: "autoterm-2d-dieselkachel-scheepsverwarming-2kw", eis: ["autoterm", "2d"] },
  "webasto-at2000": { id: "9300000010292842", slug: "webasto-air-top-2000-stc-diesel-12v-standverwarming", eis: ["webasto", "airtop2000"], niet: ["inbouwkit", "evo"] },
  "webasto-at2000-kit": { id: "9300000010303288", slug: "webasto-inbouwkit-standaard-airtop-2000-stc", eis: ["webasto", "inbouwkit", "airtop2000"] },
  "webasto-multicontrol": { id: "9300000010308242", slug: "multicontrol-hd-webasto-air-top-2000stc-air-top-evo-40-55", eis: ["webasto", "multicontrol"] },
  "fiamma-200dj": { id: "9300000024724881", slug: "fiamma-carry-bike-200-dj-ducato-2006-model-2020", eis: ["fiamma", "carrybike200dj"] },
  "thule-easyfold-xt2": { id: "9200000127713449", slug: "thule-easyfold-xt-2-933-black-fietsendrager-2-fietsen-13-polig", eis: ["thule", "easyfoldxt2"] },
  "maxxfan-wit": { id: "9300000070572569", slug: "maxxfan-deluxe-white", eis: ["maxxfan"] },
  "midi-heki": { id: "9300000024331903", slug: "dometic-dakluik-midi-heki-style-700x500-mm-met-slinger-ventilatie", eis: ["midiheki"] },
  "dometic-ce00": { id: "9300000037170365", slug: "dometic-2-pits-kookplaat-met-spoelbak-afdekplaat-ce00-mini-bo-30mb", eis: ["dometic", "ce00"] },
  "armaflex-tape": { id: "9200000091448606", slug: "armaflex-ace-tape-50mm-zelfklevend", eis: ["armaflex", "tape", "50mm"] },
};
