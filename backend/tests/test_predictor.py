import json
from datetime import date

import pytest

import sikkim_predictor as sp
from app import app


def post(**body):
    return app.test_client().post("/predict", json=body)


@pytest.mark.parametrize("spot", sp.SPOTS)
def test_every_spot_has_a_prediction_in_every_month(spot):
    for month in range(1, 13):
        response = post(destination=spot, date=f"2027-{month:02d}-15")
        assert response.status_code == 200
        assert response.get_json()["crowd_level"] in ("Low", "Medium", "High", "Closed")


def test_year_adds_up_and_average_month_is_one():
    data = json.loads(sp.VISITORS_PATH.read_text(encoding="utf-8"))
    assert sum(sp.full_year(data).values()) == pytest.approx(data["year_totals"]["2025"])
    assert sum(sp.month_factors().values()) / 12 == pytest.approx(1, abs=0.001)


def test_2025_pattern_predicts_2026():
    data = json.loads(sp.VISITORS_PATH.read_text(encoding="utf-8"))
    first, second = sp.full_year(data), {int(m): v for m, v in data["visitors"]["2026"].items()}
    growth = sum(second.values()) / sum(first[m] for m in second)
    errors = [abs(first[m] * growth - v) / v for m, v in second.items()]
    print(f"average error {sum(errors) / len(errors):.1%}")
    assert sum(errors) / len(errors) < 0.08


def test_levels_follow_the_season_and_the_weekend():
    assert sp.crowd_level(date(2027, 5, 12)) == "High"  # peak season
    assert sp.crowd_level(date(2027, 7, 14)) == "Low"  # monsoon
    assert sp.crowd_level(date(2027, 1, 29)) == "Medium"  # Friday
    assert sp.crowd_level(date(2027, 1, 30)) == "High"  # Saturday
    assert sp.crowd_level(date(2027, 1, 26)) == "High"  # Republic Day, a Tuesday


def test_closed_places_say_so():
    monday = post(destination="Nathula Pass", date="2027-05-10").get_json()
    assert monday["crowd_level"] == "Closed" and "Mondays" in monday["reason"]
    assert post(destination="Nathula Pass", date="2027-05-12").get_json()["crowd_level"] == "High"


def test_higher_places_are_colder():
    day = date(2027, 1, 15)
    assert sp.typical_weather(day, 4310)[0] < 0 < sp.typical_weather(day, 1650)[0]


@pytest.mark.parametrize("bad", ["", "tomorrow", "2027-02-30", None])
def test_bad_dates_are_explained(bad):
    response = post(destination="Gangtok", date=bad)
    assert response.status_code == 400
    assert "date" in response.get_json()["error"]


def test_places_outside_sikkim_are_refused():
    response = post(destination="Manali", date="2027-05-12")
    assert response.status_code == 400
    assert "Sikkim" in response.get_json()["error"]


def test_missing_body():
    assert app.test_client().post("/predict", data="x").status_code == 400
