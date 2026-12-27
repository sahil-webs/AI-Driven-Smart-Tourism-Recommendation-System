"""Estimate how busy a place is on a date, with typical weather.

Each month is compared with an average month, using reported visitor numbers
(data/*_visitors.json). Weekends and holidays count as a bit busier. The numbers
are for a whole state or district, because none are published for single places.
"""

import json
from datetime import date
from functools import lru_cache

from trip_planner import DATA_DIR, closed_reason, load_region

# "sea_level_temp" is the typical temperature by month at sea level. It drops 6.5 °C for every 1,000 m.
# Kullu's comes from Manali's averages on Wikipedia.
AREAS = {
    "Sikkim": {
        "file": "sikkim_visitors.json", "region": "Sikkim", "monsoon": range(6, 10),
        "sea_level_temp": [20, 23, 28, 33, 35, 34, 32, 31, 31, 29, 25, 21],
    },
    "Kullu district": {
        "file": "kullu_visitors.json", "region": "Himachal Pradesh", "monsoon": range(7, 10),
        "sea_level_temp": [18, 19.5, 23.5, 27.2, 30.4, 33, 34.2, 34, 31.5, 27.3, 23.3, 20.2],
    },
}
# The place's area, its height in metres, and its key in the planner's data if it is there
SPOTS = {
    "Gangtok": ("Sikkim", 1650, None), "Tsomgo Lake": ("Sikkim", 3753, "tsomgo"),
    "Nathula Pass": ("Sikkim", 4310, "nathula"), "Pelling": ("Sikkim", 2150, None),
    "Yuksom": ("Sikkim", 1780, "yuksom"), "Ravangla": ("Sikkim", 2100, None), "Namchi": ("Sikkim", 1675, None),
    "Lachung": ("Sikkim", 2600, None), "Lachen": ("Sikkim", 2750, None),
    "Rumtek Monastery": ("Sikkim", 1500, "rumtek"), "Zuluk": ("Sikkim", 2865, None),
    "Manali": ("Kullu district", 2050, None), "Solang Valley": ("Kullu district", 2560, "solang"),
    "Rohtang Pass": ("Kullu district", 3980, "rohtang"), "Naggar Castle": ("Kullu district", 1760, "naggar"),
    "Kasol": ("Kullu district", 1580, None),
}
HOLIDAYS = {"01-01", "01-26", "04-14", "05-16", "08-15", "10-02", "12-25"}  # same date every year

# Our own choices, not measured: no daily numbers are published
BUSY_DAY = 1.15
MEDIUM_FROM, HIGH_FROM = 0.8, 1.4  # times an average day


def _by_month(table):
    return {int(month): value for month, value in table.items()}


@lru_cache
def load_visitors(area):
    """The data file, with months as numbers."""
    data = json.loads((DATA_DIR / AREAS[area]["file"]).read_text(encoding="utf-8"))
    for year in data["years"]:
        year["visitors"] = _by_month(year["visitors"])
        year["split_rest"] = _by_month(year.get("split_rest", {}))
    return data | {"long_term": _by_month(data.get("long_term_share", {})), "notes": _by_month(data["notes"])}


def growth(first, other):
    """How much busier a year was than the first one, from the months reported for both."""
    both = first["visitors"].keys() & other["visitors"].keys() - set(first.get("unusual_months", []))
    return sum(other["visitors"][m] for m in both) / sum(first["visitors"][m] for m in both)


def full_year(year, first):
    """{month: visitors}, with the unreported months sharing what is left of the year's total."""
    months = dict(year["visitors"])
    for month in year.get("from_other_year", []):
        months[month] = first["visitors"][month] * growth(first, year)
    weights = year["split_rest"]
    if weights:
        rest = year["total"] - sum(months.values())
        months |= {month: rest * w / sum(weights.values()) for month, w in weights.items()}
    return months


@lru_cache
def month_factors(area):
    """{month: visitors compared with an average month}, combining everything known about that month."""
    data = load_visitors(area)
    first = data["years"][0]
    known = {month: [] for month in range(1, 13)}
    for year in data["years"]:
        scale = growth(first, year)
        for month, count in full_year(year, first).items():
            if month not in year.get("unusual_months", []):
                known[month].append(count / scale)
    for month, share in data["long_term"].items():
        known[month].append(share * first["total"])
    means = {month: sum(values) / len(values) for month, values in known.items()}
    average = sum(means.values()) / 12
    return {month: mean / average for month, mean in means.items()}


def is_busy_day(day):
    return day.weekday() >= 5 or day.strftime("%m-%d") in HOLIDAYS


def crowd_level(area, day):
    factor = month_factors(area)[day.month] * (BUSY_DAY if is_busy_day(day) else 1)
    return "High" if factor >= HIGH_FROM else "Medium" if factor >= MEDIUM_FROM else "Low"


def explain(area, day):
    percent = round((month_factors(area)[day.month] - 1) * 100)
    text = (f"In {day.strftime('%B')}, {area} gets about {abs(percent)}% "
            f"{'more' if percent > 0 else 'fewer'} visitors than in an average month.")
    note = load_visitors(area)["notes"].get(day.month)
    if note:
        text += " " + note
    return text + (" Weekends and holidays are usually busier." if is_busy_day(day) else "")


def typical_weather(area, day, altitude):
    temp = AREAS[area]["sea_level_temp"][day.month - 1] - altitude / 1000 * 6.5
    if day.month in AREAS[area]["monsoon"]:
        weather = "rain"
    else:
        weather = "cloudy" if temp < 15 else "clear"
    return round(temp, 1), weather


def predict_crowd(spot, date_text):
    """Raises KeyError for an unknown place and ValueError for a date that isn't YYYY-MM-DD."""
    area, altitude, key = SPOTS[spot]
    day = date.fromisoformat(date_text)
    temp, weather = typical_weather(area, day, altitude)
    # Day 2, because day 1 is only about arranging a permit
    closed = key and closed_reason(load_region(AREAS[area]["region"])["places"][key], day, 2, indian=True)
    return {
        "destination": spot, "area": area, "date": date_text, "avg_temp": temp, "weather": weather,
        "crowd_level": "Closed" if closed else crowd_level(area, day),
        "reason": f"{spot}: {closed}. Choose another date." if closed else explain(area, day),
    }
