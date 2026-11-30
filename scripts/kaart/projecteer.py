"""
Europa-kaart voor camperbouwtools: Natural Earth (publiek domein) → SVG-paden
in ETRS89-LAEA (EPSG:3035), de officiële Europese gelijkoppervlakte-projectie.

Gebruik:  python -I scripts/kaart/projecteer.py <countries.geojson> <uit.json>
Uitvoer:  {"viewBox": "...", "landen": [{"iso": "NL", "naam": "...", "d": "M..."}]}
"""
import json, math, sys

LAT0, LON0 = math.radians(52), math.radians(10)
R = 6371.0
# Kern in km (x,y in LAEA rond 10°O/52°N): Portugal t/m Finland, Noordkaap t/m Kreta. Landen lopen
# door tot 90°O, zodat de kaart naar het oosten mag schuiven als de legenda rechts ruimte vraagt.
X_MIN, X_MAX, Y_MIN, Y_MAX = -2650, 2550, -2150, 2450
BREEDTE = 1000.0
SCHAAL = BREEDTE / (X_MAX - X_MIN)
HOOGTE = (Y_MAX - Y_MIN) * SCHAAL


def laea(lon, lat):
    l, p = math.radians(lon), math.radians(lat)
    k = math.sqrt(2 / (1 + math.sin(LAT0) * math.sin(p) + math.cos(LAT0) * math.cos(p) * math.cos(l - LON0)))
    x = R * k * math.cos(p) * math.sin(l - LON0)
    y = R * k * (math.cos(LAT0) * math.sin(p) - math.sin(LAT0) * math.cos(p) * math.cos(l - LON0))
    return (x - X_MIN) * SCHAAL, (Y_MAX - y) * SCHAAL


def vereenvoudig(pts, eps):
    """Douglas-Peucker."""
    if len(pts) < 3:
        return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dx, dy = x2 - x1, y2 - y1
    norm = math.hypot(dx, dy) or 1e-9
    i_max, d_max = 0, 0.0
    for i in range(1, len(pts) - 1):
        d = abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / norm
        if d > d_max:
            i_max, d_max = i, d
    if d_max > eps:
        return vereenvoudig(pts[: i_max + 1], eps)[:-1] + vereenvoudig(pts[i_max:], eps)
    return [pts[0], pts[-1]]


def in_venster(pts, marge=120):
    # Rechts en onder ruimer: daar mag de kaart heen schuiven (Turkije, Kaukasus, Midden-Oosten als rand).
    return any(-marge <= x <= 1450 and -marge <= y <= 1050 for x, y in pts)


def main(bron, doel):
    data = json.load(open(bron, encoding="utf-8"))
    landen = []
    for f in data["features"]:
        p = f["properties"]
        iso = p.get("ISO_A2_EH") or p.get("ISO_A2")
        geom = f["geometry"]
        polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
        delen = []
        for poly in polys:
            for ring in poly[:1]:  # buitenrand volstaat op deze schaal
                pts = [laea(lon, lat) for lon, lat in ring if -35 <= lon <= 90 and 22 <= lat <= 84]
                if len(pts) < 4 or not in_venster(pts):
                    continue
                mid = len(pts) // 2  # gesloten ring: in twee helften vereenvoudigen
                pts = vereenvoudig(pts[: mid + 1], 0.45)[:-1] + vereenvoudig(pts[mid:], 0.45)
                if len(pts) < 4:
                    continue
                delen.append("M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in pts) + "Z")
        if delen:
            landen.append({"iso": iso, "naam": p.get("NAME_NL") or p["NAME"], "naam_en": p["NAME"], "d": "".join(delen)})
    out = {"viewBox": f"0 0 {BREEDTE:.0f} {HOOGTE:.0f}", "landen": landen}
    json.dump(out, open(doel, "w", encoding="utf-8"), ensure_ascii=False)
    print(len(landen), "landen,", sum(len(l["d"]) for l in landen) // 1024, "KB paden, viewBox", out["viewBox"])


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
