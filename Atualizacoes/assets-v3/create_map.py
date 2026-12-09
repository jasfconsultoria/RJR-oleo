import json

geojson_path = r"C:\RJR-oleo\Atualizacoes\assets-v3\brasil-estados.geo.json"
svg_path = r"C:\RJR-oleo\Atualizacoes\assets-v3\mapa-brasil-estados.svg"

with open(geojson_path, "r", encoding="utf-8") as source:
    data = json.load(source)

points = []
for feature in data["features"]:
    geometry = feature["geometry"]
    if geometry["type"] == "Polygon":
        for ring in geometry["coordinates"]:
            points.extend(ring)
    else:
        for polygon in geometry["coordinates"]:
            for ring in polygon:
                points.extend(ring)

min_x = min(point[0] for point in points)
max_x = max(point[0] for point in points)
min_y = min(point[1] for point in points)
max_y = max(point[1] for point in points)
width = height = 760
scale = min(width / (max_x - min_x), height / (max_y - min_y))

def svg_points(ring):
    return " ".join(
        f"{(point[0] - min_x) * scale:.1f},{height - (point[1] - min_y) * scale:.1f}"
        for point in ring
    )

groups = []
for feature in data["features"]:
    properties = feature["properties"]
    state = str(properties.get("hc-key", properties.get("name", ""))).replace("br-", "").upper()
    geometry = feature["geometry"]
    state_colors = {"PA": "#B9E879", "TO": "#B9E879", "MA": "#B9E879"}
    fill = state_colors.get(state, "#dce8e2")

    polygons = []
    if geometry["type"] == "Polygon":
        polygons = geometry["coordinates"]
    else:
        polygons = [ring for polygon in geometry["coordinates"] for ring in polygon]

    shapes = "".join(
        f'<polygon points="{svg_points(ring)}" fill="{fill}" stroke="#ffffff" stroke-width="3"/>'
        for ring in polygons
    )
    groups.append(f'<g id="{state.lower()}">{shapes}</g>')

svg = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 760">'
    '<rect width="760" height="760" fill="none"/>'
    + "".join(groups)
    + "</svg>"
)

with open(svg_path, "w", encoding="utf-8") as output:
    output.write(svg)
