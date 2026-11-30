"""
Zonuren voor de kaart: haalt maandelijkse globale instraling op een horizontaal
vlak (H(h)_m, kWh/m² per maand) op bij PVGIS (EU Joint Research Centre,
database PVGIS-SARAH3, 2015–2020) en zet die om naar piekzonuren per dag.

  zomer  = gemiddelde kWh/m²/dag april t/m september
  winter = gemiddelde kWh/m²/dag oktober t/m maart
  maand  = 12 waarden (kWh/m²/dag)

Gebruik:  python -I scripts/kaart/zonuren.py assets/kaart/zonuren.json
Draai opnieuw als je bestemmingen toevoegt; de site leest alleen het JSON-bestand.
"""
import json, sys, time, urllib.request

API = "https://re.jrc.ec.europa.eu/api/v5_3/MRcalc?lat={lat}&lon={lon}&horirrad=1&outputformat=json&startyear=2015&endyear=2020"
DAGEN = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

# id, naam NL, naam EN, lon, lat
BESTEMMINGEN = [
    ("utrecht", "Utrecht", "Utrecht", 5.12, 52.09),
    ("brussel", "Brussel", "Brussels", 4.35, 50.85),
    ("keulen", "Keulen", "Cologne", 6.96, 50.94),
    ("berlijn", "Berlijn", "Berlin", 13.40, 52.52),
    ("munchen", "München", "Munich", 11.58, 48.14),
    ("wenen", "Wenen", "Vienna", 16.37, 48.21),
    ("zurich", "Zürich", "Zurich", 8.54, 47.37),
    ("kopenhagen", "Kopenhagen", "Copenhagen", 12.57, 55.68),
    ("oslo", "Oslo", "Oslo", 10.75, 59.91),
    ("lofoten", "Lofoten", "Lofoten", 13.6, 68.15),
    ("stockholm", "Stockholm", "Stockholm", 18.07, 59.33),
    ("edinburgh", "Schotland", "Scotland", -3.19, 55.95),
    ("parijs", "Parijs", "Paris", 2.35, 48.86),
    ("bretagne", "Bretagne", "Brittany", -3.0, 48.2),
    ("alpen", "Franse Alpen", "French Alps", 6.87, 45.92),
    ("provence", "Provence", "Provence", 5.4, 43.53),
    ("pyreneeen", "Pyreneeën", "Pyrenees", 0.6, 42.7),
    ("porto", "Porto", "Porto", -8.61, 41.15),
    ("madrid", "Madrid", "Madrid", -3.70, 40.42),
    ("andalusie", "Andalusië", "Andalusia", -5.98, 37.39),
    ("algarve", "Algarve", "Algarve", -8.67, 37.10),
    ("dolomieten", "Dolomieten", "Dolomites", 11.85, 46.43),
    ("toscane", "Toscane", "Tuscany", 11.25, 43.77),
    ("sicilie", "Sicilië", "Sicily", 13.36, 38.12),
    ("kroatie", "Kroatische kust", "Croatian coast", 16.44, 43.51),
    ("griekenland", "Peloponnesos", "Peloponnese", 22.4, 37.6),
]

# Eén representatief punt per land, voor de tint op de kaart.
LANDEN = {
    "NL": (5.3, 52.2), "BE": (4.5, 50.6), "LU": (6.1, 49.7), "DE": (10.0, 51.0), "AT": (14.3, 47.6), "CH": (8.2, 46.8),
    "DK": (9.5, 56.0), "NO": (9.0, 61.0), "SE": (15.0, 61.0), "FI": (26.0, 62.5), "IS": (-19.0, 64.9), "IE": (-8.0, 53.2),
    "GB": (-1.8, 53.0), "FR": (2.5, 46.6), "ES": (-3.7, 40.2), "PT": (-8.0, 39.6), "IT": (12.5, 42.8), "SI": (14.8, 46.1),
    "HR": (16.0, 45.4), "BA": (17.8, 44.2), "RS": (20.8, 44.0), "ME": (19.3, 42.8), "AL": (20.0, 41.1), "MK": (21.7, 41.6),
    "GR": (22.5, 39.3), "BG": (25.3, 42.7), "RO": (25.0, 45.9), "HU": (19.4, 47.2), "SK": (19.5, 48.7), "CZ": (15.3, 49.8),
    "PL": (19.3, 52.1), "LT": (23.9, 55.3), "LV": (24.6, 56.9), "EE": (25.5, 58.7), "UA": (31.2, 49.0), "BY": (28.0, 53.5),
    "MD": (28.4, 47.2), "TR": (30.5, 39.0), "CY": (33.2, 35.0), "MT": (14.4, 35.9),
}


def haal(lon, lat):
    url = API.format(lat=lat, lon=lon)
    for poging in range(3):
        try:
            with urllib.request.urlopen(url, timeout=40) as r:
                data = json.load(r)
            break
        except Exception as e:  # netwerkhik: even wachten en opnieuw
            if poging == 2:
                raise
            time.sleep(2)
    som, n = [0.0] * 12, [0] * 12
    for m in data["outputs"]["monthly"]:
        som[m["month"] - 1] += m["H(h)_m"]
        n[m["month"] - 1] += 1
    maand = [round(som[i] / n[i] / DAGEN[i], 2) for i in range(12)]
    zomer = round(sum(maand[3:9]) / 6, 2)
    winter = round((sum(maand[9:12]) + sum(maand[0:3])) / 6, 2)
    return {"zomer": zomer, "winter": winter, "maand": maand}


def main(doel):
    uit = {"bron": "PVGIS-SARAH3 (EU JRC), 2015–2020, horizontaal vlak", "bestemmingen": [], "landen": {}}
    for bid, nl, en, lon, lat in BESTEMMINGEN:
        z = haal(lon, lat)
        uit["bestemmingen"].append({"id": bid, "nl": nl, "en": en, "lon": lon, "lat": lat, **z})
        print(f"{nl:18} zomer {z['zomer']:4}  winter {z['winter']:4}")
        time.sleep(0.25)
    for iso, (lon, lat) in LANDEN.items():
        z = haal(lon, lat)
        uit["landen"][iso] = {"zomer": z["zomer"], "winter": z["winter"]}
        time.sleep(0.25)
    json.dump(uit, open(doel, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("klaar:", len(uit["bestemmingen"]), "bestemmingen,", len(uit["landen"]), "landen")


if __name__ == "__main__":
    main(sys.argv[1])
