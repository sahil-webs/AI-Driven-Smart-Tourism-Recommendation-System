import copy
from datetime import date, timedelta

import pytest

import trip_planner as tp
from app import app


def next_day(month, weekday):
    """Next future date in `month` on `weekday` (0 = Monday), so the tests never expire."""
    day = date.today() + timedelta(days=1)
    while day.month != month or day.weekday() != weekday:
        day += timedelta(days=1)
    return day.isoformat()


def request(**changes):
    return {"destination": "Sikkim", "days": 5, "budget": 100000, "members": 2,
            "travel_style": "family", "start_date": next_day(4, 2), "indian_citizens": True, **changes}


def visited(plan):
    return {stop["id"] for day in plan["days"] for stop in day["stops"]}


# ---- data

@pytest.mark.parametrize("region", tp.REGIONS)
def test_every_reference_in_the_data_exists(region):
    data = tp.load_region(region)
    nodes = set(data["places"]) | set(data["bases"])
    assert {r[side] for r in data["roads"] for side in "ab"} == nodes
    for record in [*data["places"].values(), *data["roads"], *data["not_offered"]]:
        assert set(record.get("sources", [])) <= set(data["sources"])
    for place in data["places"].values():
        assert place.get("permit") in {None, *data["permits"]}
    assert data["home"] in data["bases"]
    # Every kind of day has vehicle prices
    assert {"local", "transfer", *data["special_areas"]} <= set(data["costs"]["private_vehicle_day"])


@pytest.mark.parametrize("region", tp.REGIONS)
def test_published_values_have_a_source(region):
    data = tp.load_region(region)
    priced = [v for group in data["costs"].values() for v in ([group] if "basis" in group else group.values())]
    for record in [*data["roads"], *priced]:
        assert record["basis"] == "estimate" or record["sources"]
    for place in data["places"].values():
        if "published" in (place["fee_basis"], place["hours_basis"]):
            assert place["sources"]


# ---- rules hold for every kind of trip

@pytest.mark.parametrize("style", tp.STYLES)
@pytest.mark.parametrize("month", [1, 4, 7, 10])
@pytest.mark.parametrize("days", [1, 2, 4, 6, 10])
@pytest.mark.parametrize("region", tp.REGIONS)
def test_plans_pass_every_check(region, style, month, days):
    plan = tp.plan_trip(request(destination=region, travel_style=style, days=days, start_date=next_day(month, days % 7)))
    assert tp.check_plan(plan) == []
    assert visited(plan)
    for day in plan["days"]:
        assert day["lunch"] is None or "12:00" <= day["lunch"] <= "14:00"
        assert day["lunch"] or not day["finish"] or day["finish"] <= "14:00"


@pytest.mark.parametrize("tamper, problem", [
    (lambda d: d["stops"][0].update(arrive="05:00"), "travel time"),
    (lambda d: d["stops"][-1].update(leave="23:00"), "opening hours"),
    (lambda d: d["stops"].append(d["stops"][0]), "repeated"),
    (lambda d: d.update(drive_km=999), "driving totals"),
])
def test_checker_catches_bad_plans(tamper, problem):
    plan = copy.deepcopy(tp.plan_trip(request()))
    tamper(plan["days"][0])
    assert any(problem in p for p in tp.check_plan(plan))


# ---- closures and permits

@pytest.mark.parametrize("weekday", range(7))
def test_nathula_is_never_on_monday_or_tuesday(weekday):
    plan = tp.plan_trip(request(travel_style="adventure", days=4, start_date=next_day(5, weekday)))
    days = [d["weekday"] for d in plan["days"] for s in d["stops"] if s["id"] == "nathula"]
    assert days  # it is picked, so the check below means something
    assert not {"Monday", "Tuesday"} & set(days)


def test_nathula_rules():
    foreign = tp.plan_trip(request(travel_style="adventure", indian_citizens=False))
    winter = tp.plan_trip(request(travel_style="adventure", start_date=next_day(1, 2)))
    for plan in (foreign, winter):
        assert "nathula" not in visited(plan)
        assert "Nathula Pass" in {e["name"] for e in plan["excluded"]}


def test_no_permit_area_on_the_first_day():
    plan = tp.plan_trip(request(travel_style="adventure", days=7))
    assert not any(s["permit_required"] for s in plan["days"][0]["stops"])
    assert plan["days"][0]["end_base"] != "Lachung"
    assert plan["permits"]


def test_week_long_trip_reaches_yumthang():
    assert "yumthang" in visited(tp.plan_trip(request(days=7, travel_style="adventure")))


# ---- budget and style

def test_budget_changes_the_plan():
    rich, poor = tp.plan_trip(request(budget=200000)), tp.plan_trip(request(budget=22000))
    assert poor["budget"]["expected"] <= 22000 < rich["budget"]["expected"]
    assert poor["budget"]["comfort_level"] == "economy"


@pytest.mark.parametrize("style", tp.STYLES)
def test_small_budget_does_not_leave_empty_days(style):
    plan = tp.plan_trip(request(days=4, budget=25000, travel_style=style))
    assert plan["budget"]["expected"] <= 25000
    assert all(day["stops"] for day in plan["days"])


def test_impossible_budget_is_reported():
    plan = tp.plan_trip(request(budget=2000))
    assert plan["budget"]["status"] == "over"
    assert "above your budget" in plan["warnings"][0]


def test_cost_grows_with_group_size():
    small, big = (tp.plan_trip(request(members=m, budget=900000))["budget"]["expected"] for m in (2, 8))
    assert big > small


def test_style_changes_the_plan():
    assert visited(tp.plan_trip(request(travel_style="adventure"))) != visited(tp.plan_trip(request()))


def test_breakdown_adds_up():
    budget = tp.plan_trip(request())["budget"]
    for side in ("low", "high"):
        assert sum(item[side] for item in budget["breakdown"].values()) == budget[side]


# ---- Himachal Pradesh

def himachal(**changes):
    return tp.plan_trip(request(destination="Himachal Pradesh", days=10, **changes))


def test_himachal_trip_starts_and_ends_in_manali():
    plan = himachal()
    assert plan["start_town"] == plan["days"][0]["start_base"] == plan["days"][-1]["end_base"] == "Manali"
    assert plan["budget"]["breakdown"]


@pytest.mark.parametrize("weekday", range(7))
def test_rohtang_is_never_on_a_tuesday(weekday):
    plan = himachal(travel_style="adventure", start_date=next_day(6, weekday))
    days = [d["weekday"] for d in plan["days"] for stop in d["stops"] if stop["id"] == "rohtang"]
    assert days and "Tuesday" not in days


def test_spiti_only_in_summer_on_adventure_trips():
    spiti = {k for k, p in tp.load_region("Himachal Pradesh")["places"].items() if p["area"] == "spiti"}
    summer = himachal(travel_style="adventure", start_date=next_day(8, 2))
    assert visited(summer) & spiti
    first = next(d for d in summer["days"] if d["overnight"] == "Kaza (Spiti)")
    assert first["day"] >= 3  # time to get used to the height
    assert any("3,800 m" in w for w in summer["warnings"])
    assert not visited(himachal(travel_style="adventure", start_date=next_day(1, 2))) & spiti


def test_far_places_explain_which_style_to_choose():
    plan = himachal(start_date=next_day(8, 2))
    reasons = {e["name"]: e["reason"] for e in plan["excluded"]}
    assert "adventure style" in reasons["Key Monastery"]


# ---- API

@pytest.mark.parametrize("changes", [
    {"destination": "Goa"}, {"days": 0}, {"days": 11}, {"days": "abc"}, {"days": 2.5}, {"days": True},
    {"budget": 0}, {"budget": None}, {"budget": "inf"}, {"members": 0}, {"travel_style": "luxury"},
    {"travel_style": []}, {"start_date": None}, {"start_date": "2020-01-01"}, {"start_date": "soon"},
    {"indian_citizens": "yes"},
])
def test_api_rejects_bad_requests(changes):
    response = app.test_client().post("/plan-trip", json=request(**changes))
    assert response.status_code == 400
    assert response.get_json()["error"]


def test_api_returns_a_plan():
    client = app.test_client()
    assert client.get("/health").status_code == 200
    assert client.post("/plan-trip", data="not json").status_code == 400
    response = client.post("/plan-trip", json=request(days="3"))  # form fields may send strings
    assert response.status_code == 200
    assert len(response.get_json()["days"]) == 3
