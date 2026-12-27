from datetime import date

import pytest

import crowd_predictor as cp
from app import app


def post(**body):
    return app.test_client().post("/predict", json=body)


@pytest.mark.parametrize("spot", cp.SPOTS)
def test_every_spot_has_a_prediction_in_every_month(spot):
    for month in range(1, 13):
        response = post(destination=spot, date=f"2027-{month:02d}-15")
        assert response.status_code == 200
        assert response.get_json()["crowd_level"] in ("Low", "Medium", "High", "Closed")


@pytest.mark.parametrize("area", cp.AREAS)
def test_years_add_up_and_average_month_is_one(area):
    years = cp.load_visitors(area)["years"]
    for year in years:
        if "total" in year:
            assert sum(cp.full_year(year, years[0]).values()) == pytest.approx(year["total"])
    assert sorted(cp.month_factors(area)) == list(range(1, 13))
    assert sum(cp.month_factors(area).values()) / 12 == pytest.approx(1)


@pytest.mark.parametrize("area", cp.AREAS)
def test_2025_pattern_predicts_2026(area):
    """Without the 2025 floods in Kullu, which the predictor leaves out as well."""
    first, second = cp.load_visitors(area)["years"]
    months = first["visitors"].keys() & second["visitors"].keys() - set(first.get("unusual_months", []))
    growth = cp.growth(first, second)
    errors = [abs(first["visitors"][m] * growth - second["visitors"][m]) / second["visitors"][m] for m in months]
    print(f"average error {sum(errors) / len(errors):.1%}")
    assert sum(errors) / len(errors) < 0.08


def test_levels_follow_the_season_and_the_weekend():
    assert cp.crowd_level("Sikkim", date(2027, 5, 12)) == "High"  # peak season
    assert cp.crowd_level("Sikkim", date(2027, 7, 14)) == "Low"  # monsoon
    assert cp.crowd_level("Sikkim", date(2027, 10, 6)) == "Medium"
    assert cp.crowd_level("Sikkim", date(2027, 1, 29)) == "Medium"  # Friday
    assert cp.crowd_level("Sikkim", date(2027, 1, 30)) == "High"  # Saturday
    assert cp.crowd_level("Sikkim", date(2027, 1, 26)) == "High"  # Republic Day, a Tuesday


def test_closed_places_say_so():
    monday = post(destination="Nathula Pass", date="2027-05-10").get_json()
    assert monday["crowd_level"] == "Closed" and "Mondays" in monday["reason"]
    assert post(destination="Nathula Pass", date="2027-05-12").get_json()["crowd_level"] == "High"


def test_higher_places_are_colder():
    day = date(2027, 1, 15)
    assert cp.typical_weather("Sikkim", day, 4310)[0] < 0 < cp.typical_weather("Sikkim", day, 1650)[0]


@pytest.mark.parametrize("bad", ["", "tomorrow", "2027-02-30", None])
def test_bad_dates_are_explained(bad):
    response = post(destination="Gangtok", date=bad)
    assert response.status_code == 400
    assert "date" in response.get_json()["error"]


def test_kullu_levels():
    assert cp.crowd_level("Kullu district", date(2027, 6, 16)) == "High"  # summer holidays
    assert cp.crowd_level("Kullu district", date(2027, 8, 11)) == "Low"  # monsoon
    assert cp.crowd_level("Kullu district", date(2027, 5, 12)) == "Medium"  # Wednesday
    assert cp.crowd_level("Kullu district", date(2027, 5, 15)) == "High"  # Saturday
    assert post(destination="Rohtang Pass", date="2027-06-15").get_json()["crowd_level"] == "Closed"  # Tuesday


def test_unknown_places_are_refused():
    response = post(destination="Dharamshala", date="2027-05-12")
    assert response.status_code == 400
    assert "no crowd prediction" in response.get_json()["error"]


def test_missing_body():
    assert app.test_client().post("/predict", data="x").status_code == 400
