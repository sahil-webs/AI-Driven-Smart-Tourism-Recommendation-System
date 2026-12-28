"""Estimate how busy a place is on a date.

Each month is compared with an average month, using reported visitor numbers
(data/*_visitors.json). Weekends and holidays count as a bit busier. The numbers
are for a whole state or district, because none are published for single places.
"""

import json
from datetime import date
from functools import lru_cache

from trip_planner import DATA_DIR, closed_reason, load_region

AREAS = {
    "Sikkim": {"file": "sikkim_visitors.json", "region": "Sikkim"},
    "Kullu district": {"file": "kullu_visitors.json", "region": "Himachal Pradesh"},
}
# The place's area, and its key in the planner's data if it is there
SPOTS = {
    "Gangtok": ("Sikkim", None), "Tsomgo Lake": ("Sikkim", "tsomgo"),
    "Nathula Pass": ("Sikkim", "nathula"), "Pelling": ("Sikkim", None),
    "Yuksom": ("Sikkim", "yuksom"), "Ravangla": ("Sikkim", None), "Namchi": ("Sikkim", None),
    "Lachung": ("Sikkim", None), "Lachen": ("Sikkim", None),
    "Rumtek Monastery": ("Sikkim", "rumtek"), "Zuluk": ("Sikkim", None),
    "Manali": ("Kullu district", None), "Solang Valley": ("Kullu district", "solang"),
    "Rohtang Pass": ("Kullu district", "rohtang"), "Naggar Castle": ("Kullu district", "naggar"),
    "Kasol": ("Kullu district", None),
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


def predict_crowd(spot, date_text):
    """Raises KeyError for an unknown place and ValueError for a date that isn't YYYY-MM-DD."""
    area, key = SPOTS[spot]
    day = date.fromisoformat(date_text)
    # Day 2, because day 1 is only about arranging a permit
    closed = key and closed_reason(load_region(AREAS[area]["region"])["places"][key], day, 2, indian=True)
    return {
        "destination": spot, "area": area, "date": date_text,
        "crowd_level": "Closed" if closed else crowd_level(area, day),
        "reason": f"{spot}: {closed}. Choose another date." if closed else explain(area, day),
    }
