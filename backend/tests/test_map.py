from tests.helpers import OPENING
from tests.test_requests import open_request, publish


def place(client, people, name, lon, lat, category="cafe", scores=(7, 8, 6.5, 5, 7.5), criteria=(("wheelchair_ramps", "met"),)):
    body = {"establishment": OPENING["establishment"] | {"name": name, "category": category, "position": {"longitude": lon, "latitude": lat}}}
    sent = client.post("/api/business/opening-requests", json=body, headers=people["business"][0]).json()
    publish(sent["id"], people["admin"][1]["id"], scores, criteria)
    return sent["establishment"]["id"]


def names(answer):
    return [p["name"] for p in answer.json()]


def test_map_search(client, people):
    place(client, people, "Tunis", 10.18, 36.80)
    place(client, people, "Sousse", 10.64, 35.82, "restaurant", (5, 3, 7, 6, 6), (("braille_menu", "met"),))
    hidden = open_request(client, people["business"][0], "Caché")
    assert names(client.get("/api/establishments")) == ["Sousse", "Tunis"]
    area = client.get("/api/establishments?west=10&south=36&east=11&north=37")
    assert names(area) == ["Tunis"]
    near = client.get("/api/establishments?near_longitude=10.18&near_latitude=36.81&radius_m=5000").json()
    assert [p["name"] for p in near] == ["Tunis"] and 1000 < near[0]["distance_m"] < 1200
    assert names(client.get("/api/establishments?min_score=6")) == ["Tunis"]
    assert names(client.get("/api/establishments?need=mobility&min_score=4")) == ["Tunis"]
    assert names(client.get("/api/establishments?need=mobility&need=vision&min_score=5")) == ["Tunis"]
    assert names(client.get("/api/establishments?criterion=braille_menu")) == ["Sousse"]
    assert names(client.get("/api/establishments?category=Restaurant")) == ["Sousse"]
    assert client.get("/api/establishments?west=11&south=36&east=10&north=37").status_code == 422
    assert hidden["establishment"]["id"] not in client.get("/api/establishments").text


def test_nearest_first(client, people):
    place(client, people, "Loin", 10.30, 36.80)
    place(client, people, "Près", 10.19, 36.80)
    near = client.get("/api/establishments?near_longitude=10.18&near_latitude=36.80&radius_m=50000").json()
    assert [p["name"] for p in near] == ["Près", "Loin"]


def test_place_details(client, people):
    place_id = place(client, people, "Tunis", 10.18, 36.80, criteria=(("wheelchair_ramps", "met"), ("ambiance", "partly_met")))
    details = client.get(f"/api/establishments/{place_id}").json()
    assert details["scores"]["overall"] == 7 and details["distance_m"] is None
    assert [c["criterion"] for c in details["criteria"]] == ["wheelchair_ramps", "ambiance"]
    assert details["criteria"][0]["needs"] == ["mobility"]
    assert details["verified_by"] == "incluvia"  # The kind of auditor, never a name (D-06).
    assert details["review_count"] == 0 and details["average_stars"] is None and details["promo_codes"] == []
    assert client.get("/api/establishments/00000000-0000-4000-8000-000000000000").status_code == 404
    assert "audit" not in client.get(f"/api/establishments/{place_id}").text.lower()
