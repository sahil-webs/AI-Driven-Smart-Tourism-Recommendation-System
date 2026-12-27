"""Predict the crowd level at a Sikkim tourist spot, with typical weather.

The model is a logistic regression trained by train_sikkim_model.py. It is
stored as weights in a small JSON file, so predicting is only adding them up.
"""

import json
from datetime import date
from functools import lru_cache
from pathlib import Path

MODEL_PATH = Path(__file__).with_name("crowd_model.json")

# Typical temperature by month at sea level in this region. It drops 6.5 °C for every 1,000 m.
SEA_LEVEL_TEMP = {1: 20, 2: 23, 3: 28, 4: 33, 5: 35, 6: 34, 7: 32, 8: 31, 9: 31, 10: 29, 11: 25, 12: 21}
MONSOON = range(6, 10)


@lru_cache
def load_model():
    return json.loads(MODEL_PATH.read_text(encoding="utf-8"))


def predict_level(day: date, spot: str) -> str:
    model = load_model()
    is_holiday = day.weekday() >= 5 or day.strftime("%m-%d") in model["fixed_holidays"]
    features = {"tourist_spot": spot, "month": day.month, "weekday": day.weekday(), "is_holiday": int(is_holiday)}
    scores = list(model["intercept"])
    for feature, value in features.items():
        for i, weight in enumerate(model["weights"][feature][str(value)]):
            scores[i] += weight
    return model["levels"][scores.index(max(scores))]


def typical_weather(day: date, altitude: float):
    temp = SEA_LEVEL_TEMP[day.month] - altitude / 1000 * 6.5
    if day.month in MONSOON:
        weather = "rain"
    else:
        weather = "cloudy" if temp < 15 else "clear"
    return round(temp, 1), weather


def predict_crowd(date_text: str, spot: str, altitude: float) -> dict:
    """Raises ValueError if date_text is not a YYYY-MM-DD date."""
    day = date.fromisoformat(date_text)
    temp, weather = typical_weather(day, altitude)
    return {"crowd_level": predict_level(day, spot), "weather": weather, "avg_temp": temp}
