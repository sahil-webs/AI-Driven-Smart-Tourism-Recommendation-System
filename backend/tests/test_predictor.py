from datetime import date

import pytest

import sikkim_predictor as sp
from app import app

SPOTS = ["Gangtok", "Tsomgo Lake", "Nathula Pass", "Pelling", "Yuksom", "Ravangla",
         "Namchi", "Lachung", "Lachen", "Rumtek Monastery", "Zuluk"]


def post(**body):
    return app.test_client().post("/predict", json=body)


@pytest.mark.parametrize("spot", SPOTS)
def test_every_spot_on_the_page_has_a_prediction(spot):
    for month in range(1, 13):
        response = post(destination=spot, date=f"2027-{month:02d}-15")
        assert response.status_code == 200
        assert response.get_json()["crowd_level"] in ("Low", "Medium", "High")


def test_weekends_and_fixed_holidays_are_busier():
    assert sp.predict_level(date(2027, 4, 8), "Gangtok") == "Low"  # Thursday
    assert sp.predict_level(date(2027, 4, 10), "Gangtok") == "High"  # Saturday
    assert sp.predict_level(date(2027, 1, 26), "Gangtok") != "Low"  # Republic Day, a Tuesday


def test_higher_places_are_colder():
    day = date(2027, 1, 15)
    assert sp.typical_weather(day, 4310)[0] < 0 < sp.typical_weather(day, 1650)[0]


@pytest.mark.parametrize("bad", ["", "tomorrow", "2027-02-30", None])
def test_bad_dates_are_explained(bad):
    response = post(destination="Gangtok", date=bad)
    assert response.status_code == 400
    assert "date" in response.get_json()["error"]


def test_missing_body():
    assert app.test_client().post("/predict", data="x").status_code == 400
