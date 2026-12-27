"""Estimate how busy Sikkim is on a date, with typical weather.

Each month is compared with an average month, using reported visitor numbers
(data/sikkim_visitors.json). Weekends and holidays count as a bit busier. The
numbers are for the whole state, because none are published for single places.
"""

import json
from datetime import date
from functools import lru_cache
from pathlib import Path

from trip_planner import closed_reason, load_region

VISITORS_PATH = Path(__file__).parent / "data" / "sikkim_visitors.json"

# The place's height in metres, and its key in the planner's data if it is there
SPOTS = {
    "Gangtok": (1650, None), "Tsomgo Lake": (3753, "tsomgo"), "Nathula Pass": (4310, "nathula"),
    "Pelling": (2150, None), "Yuksom": (1780, "yuksom"), "Ravangla": (2100, None), "Namchi": (1675, None),
    "Lachung": (2600, None), "Lachen": (2750, None), "Rumtek Monastery": (1500, "rumtek"), "Zuluk": (2865, None),
}
HOLIDAYS = {"01-01", "01-26", "04-14", "05-16", "08-15", "10-02", "12-25"}  # same date every year

# Our own choices, not measured: no daily numbers are published
BUSY_DAY = 1.15
MEDIUM_FROM, HIGH_FROM = 0.8, 1.4  # times an average day

# Typical temperature by month at sea level in this region. It drops 6.5 °C for every 1,000 m.
SEA_LEVEL_TEMP = {1: 20, 2: 23, 3: 28, 4: 33, 5: 35, 6: 34, 7: 32, 8: 31, 9: 31, 10: 29, 11: 25, 12: 21}
MONSOON = range(6, 10)


def _by_month(table):
    return {int(month): value for month, value in table.items()}


@lru_cache
def load_visitors():
    """The data file, with months as numbers."""
    data = json.loads(VISITORS_PATH.read_text(encoding="utf-8"))
    return {
        "2025": _by_month(data["visitors"]["2025"]), "2026": _by_month(data["visitors"]["2026"]),
        "total_2025": data["year_totals"]["2025"], "monsoon": _by_month(data["monsoon_split_2007"]),
        "long_term": _by_month(data["long_term_share"]), "notes": _by_month(data["notes"]),
    }


def full_year():
    """{month: visitors} for 2025, with the unreported monsoon months sharing what is left of the total."""
    data = load_visitors()
    rest, weights = data["total_2025"] - sum(data["2025"].values()), data["monsoon"]
    return data["2025"] | {month: rest * w / sum(weights.values()) for month, w in weights.items()}


@lru_cache
def month_factors():
    """{month: visitors compared with an average month}, combining everything known about that month."""
    data, first = load_visitors(), full_year()
    average = sum(first.values()) / 12
    known = {month: [count / average] for month, count in first.items()}
    # 2026 had more visitors overall, so scale it by the growth in months reported for both years
    both = data["2025"].keys() & data["2026"].keys()
    growth = sum(data["2026"][m] for m in both) / sum(data["2025"][m] for m in both)
    for month, count in data["2026"].items():
        known[month].append(count / growth / average)
    for month, share in data["long_term"].items():
        known[month].append(share * 12)
    means = {month: sum(values) / len(values) for month, values in known.items()}
    overall = sum(means.values()) / 12
    return {month: mean / overall for month, mean in means.items()}


def is_busy_day(day):
    return day.weekday() >= 5 or day.strftime("%m-%d") in HOLIDAYS


def crowd_level(day):
    factor = month_factors()[day.month] * (BUSY_DAY if is_busy_day(day) else 1)
    return "High" if factor >= HIGH_FROM else "Medium" if factor >= MEDIUM_FROM else "Low"


def explain(day):
    percent = round((month_factors()[day.month] - 1) * 100)
    text = (f"In {day.strftime('%B')}, Sikkim gets about {abs(percent)}% "
            f"{'more' if percent > 0 else 'fewer'} visitors than in an average month.")
    if day.month in load_visitors()["notes"]:
        text += " " + load_visitors()["notes"][day.month]
    return text + (" Weekends and holidays are usually busier." if is_busy_day(day) else "")


def typical_weather(day, altitude):
    temp = SEA_LEVEL_TEMP[day.month] - altitude / 1000 * 6.5
    if day.month in MONSOON:
        weather = "rain"
    else:
        weather = "cloudy" if temp < 15 else "clear"
    return round(temp, 1), weather


def predict_crowd(spot, date_text):
    """Raises KeyError for an unknown place and ValueError for a date that isn't YYYY-MM-DD."""
    altitude, key = SPOTS[spot]
    day = date.fromisoformat(date_text)
    temp, weather = typical_weather(day, altitude)
    # Day 2, because day 1 is only about arranging a permit
    closed = key and closed_reason(load_region()["places"][key], day, 2, indian=True)
    return {
        "destination": spot, "date": date_text, "avg_temp": temp, "weather": weather,
        "crowd_level": "Closed" if closed else crowd_level(day),
        "reason": f"{spot}: {closed}. Choose another date." if closed else explain(day),
    }
