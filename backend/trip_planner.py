"""Constraint-based trip planner.

Facts (places, hours, fees, roads, prices) come only from data/<region>.json.
The planner searches for the best sequence of overnight bases and daily stops
that respects opening hours, closed days, permits, driving limits and budget.
`check_plan` then re-verifies the finished plan independently of the search.

Trips start in the region's home town (Gangtok or Manali) on the first morning
and end there on the last day. Travel to and from it is not included.
"""

import heapq
import json
import math
from collections import Counter
from datetime import date, timedelta
from functools import lru_cache
from itertools import islice
from operator import itemgetter
from pathlib import Path

DATA_DIR = Path(__file__).parent / "data"
REGIONS = {"Sikkim": "sikkim", "Himachal Pradesh": "himachal"}  # name -> file in data/
MAX_DAYS = 10
MAX_MEMBERS = 20
MAX_STOPS = 4
LUNCH_FROM, LUNCH_BY, LUNCH_MIN = 12 * 60, 14 * 60, 45
BEAM_WIDTH, BRANCHES = 60, 5
FREE_DAY_PENALTY = 4
MAX_CACHED_OPTIONS = 200
DOWNGRADE_PENALTY = 3  # per step below the comfort level that suits the style
TIERS = ["economy", "standard", "comfort"]

# start / end: earliest departure, latest return to the hotel (minutes)
# max_drive: longest time on the road in one day (minutes)
# likes: multiplier applied to a place's value for each matching tag
STYLES = {
    "budget": {"tier": "economy", "start": 480, "end": 1110, "max_drive": 390,
               "likes": {"free": 1.3}},
    "family": {"tier": "standard", "start": 480, "end": 1080, "max_drive": 390,
               "likes": {"easy": 1.2, "kids": 1.3, "high_altitude": 0.8}},
    "adventure": {"tier": "standard", "start": 420, "end": 1140, "max_drive": 540,
                  "likes": {"adventure": 1.5, "high_altitude": 1.2, "easy": 0.8}},
    "honeymoon": {"tier": "comfort", "start": 510, "end": 1080, "max_drive": 390,
                  "likes": {"romantic": 1.5, "view": 1.1}},
}


class PlanError(ValueError):
    """The request can't be planned; the message is safe to show to the user."""


# ---------------------------------------------------------------- data access

@lru_cache
def load_region(region="Sikkim"):
    data = json.loads((DATA_DIR / f"{REGIONS[region]}.json").read_text(encoding="utf-8"))
    graph = {}
    for road in data["roads"]:
        for a, b in ((road["a"], road["b"]), (road["b"], road["a"])):
            graph.setdefault(a, []).append((b, road["min"], road["km"], road["basis"]))
    data["drives"] = {node: _shortest_paths(graph, node) for node in graph}
    return data


def _shortest_paths(graph, start):
    """Dijkstra by driving time -> {node: (minutes, km, is_estimate)}."""
    best, queue = {}, [(0, 0, False, start)]
    while queue:
        minutes, km, estimate, node = heapq.heappop(queue)
        if node in best:
            continue
        best[node] = (minutes, km, estimate)
        for nxt, m, k, basis in graph[node]:
            if nxt not in best:
                heapq.heappush(queue, (minutes + m, km + k, estimate or basis == "estimate", nxt))
    return best


@lru_cache(maxsize=2048)
def to_minutes(clock):
    hours, minutes = clock.split(":")
    return int(hours) * 60 + int(minutes)


def to_clock(minutes):
    return f"{minutes // 60:02d}:{minutes % 60:02d}"


# ------------------------------------------------------------------- request

def _whole_number(payload, key, default=None):
    value = payload.get(key, default)
    try:
        if isinstance(value, bool) or float(value) != int(float(value)):
            raise ValueError
        return int(float(value))
    except (TypeError, ValueError, OverflowError):
        raise PlanError(f"'{key}' must be a whole number.") from None


def parse_request(payload):
    if not isinstance(payload, dict):
        raise PlanError("Send the trip details as a JSON object.")
    wanted = str(payload.get("destination", "")).strip().lower()
    region = next((name for name in REGIONS if name.lower() == wanted), None)
    if region is None:
        raise PlanError(f"Choose one of these destinations: {', '.join(REGIONS)}.")
    days = _whole_number(payload, "days")
    if not 1 <= days <= MAX_DAYS:
        raise PlanError(f"Choose between 1 and {MAX_DAYS} days.")
    members = _whole_number(payload, "members", 1)
    if not 1 <= members <= MAX_MEMBERS:
        raise PlanError(f"Choose between 1 and {MAX_MEMBERS} members.")
    budget = _whole_number(payload, "budget")
    if budget <= 0:
        raise PlanError("Budget must be more than 0.")
    style = payload.get("travel_style", "family")
    if not isinstance(style, str) or style not in STYLES:
        raise PlanError(f"Travel style must be one of: {', '.join(STYLES)}.")
    try:
        start = date.fromisoformat(payload.get("start_date"))
    except (TypeError, ValueError):
        raise PlanError("Choose a start date (YYYY-MM-DD). Closed days depend on it.") from None
    if start < date.today() - timedelta(days=1):  # one day of slack for time zones
        raise PlanError("The start date is in the past.")
    if start > date.today() + timedelta(days=730):
        raise PlanError("Choose a start date within the next two years.")
    indian = payload.get("indian_citizens", True)
    if not isinstance(indian, bool):
        raise PlanError("'indian_citizens' must be true or false.")
    return {"destination": region, "days": days, "members": members, "budget": budget,
            "travel_style": style, "start_date": start, "indian_citizens": indian}


# --------------------------------------------------------------- constraints

def closed_reason(place, on, day_no, indian):
    """Why a place can't be visited on this day, or None if it can."""
    if place.get("indians_only") and not indian:
        return "open to Indian citizens only"
    if on.month in place.get("closed_months", []):
        return place["closed_months_reason"]
    if on.strftime("%A") in place.get("closed_weekdays", []):
        return "closed on " + " and ".join(f"{d}s" for d in place["closed_weekdays"])
    if place.get("permit") and day_no == 1:
        return "the permit has to be arranged a day ahead"
    return None


def day_end(style, on):
    """Latest return to the hotel: an hour earlier in winter, to avoid mountain roads in the dark."""
    return style["end"] - (60 if on.month in (11, 12, 1, 2) else 0)


def base_open(data, base, on):
    """Whether the road to a base is open in this month."""
    return on.month not in data["bases"][base].get("closed_months", [])


def base_reachable(data, base, day_no, on):
    """A base inside a permit area can't be reached on day 1, and some need even more days first."""
    record = data["bases"][base]
    return base_open(data, base, on) and day_no >= record.get("earliest_day", 2 if "permit" in record else 1)


def simulate_day(data, style, origin, stops, end, on):
    """Clock through one day. Returns None if it breaks a time or driving limit."""
    now, here, lunch = style["start"], origin, None
    drive_min, drive_km, visits = 0, 0, []
    for key in [*stops, end]:
        minutes, km, estimate = (0, 0, False) if key == here else data["drives"][here][key]
        visit_min = 0 if key == end else data["places"][key]["visit_min"]
        # Stop for lunch before or during this leg if waiting until after it would be too late
        if lunch is None and minutes + visit_min and now + minutes + visit_min > LUNCH_BY:
            lunch, now = max(now, LUNCH_FROM), now + LUNCH_MIN
        now, drive_min, drive_km = now + minutes, drive_min + minutes, drive_km + km
        if drive_min > style["max_drive"]:
            return None
        if key == end:
            break
        place = data["places"][key]
        arrive = max(now, to_minutes(place["open"]))
        leave = arrive + place["visit_min"]
        if leave > to_minutes(place["close"]):
            return None
        visits.append({"key": key, "arrive": arrive, "leave": leave, "drive_min": minutes,
                       "drive_km": km, "drive_estimate": estimate})
        now, here = leave, key
    if now > day_end(style, on):
        return None
    return {"origin": origin, "end": end, "visits": visits, "finish": now, "lunch": lunch,
            "last_drive_min": minutes, "last_drive_km": km,
            "drive_min": drive_min, "drive_km": drive_km}


# --------------------------------------------------------------------- costs

def day_kind(data, day):
    areas = {data["places"][v["key"]]["area"] for v in day["visits"]}
    areas |= {data["bases"][base].get("area") for base in (day["origin"], day["end"])}
    for area in data["special_areas"]:  # these have their own vehicle prices
        if area in areas:
            return area
    return "transfer" if day["origin"] != day["end"] else "local"


def day_cost(data, req, tier, day, on, last):
    """Cost of one day for the whole group, as {category: (low, high)}."""
    costs, members, kind = data["costs"], req["members"], day_kind(data, day)
    out = {"stay": (0, 0), "transport": (0, 0)}
    if not last:
        rooms, rate = math.ceil(members / 2), costs["room_per_night"][tier]
        out["stay"] = (rooms * rate["low"], rooms * rate["high"])
    food = costs["food_per_person_day"][tier]
    out["food"] = (members * food["low"], members * food["high"])
    if day["drive_min"]:
        if tier == "economy":
            count, rate = members, costs["shared_seat_day"][kind]
        else:
            count, rate = math.ceil(members / 6), costs["private_vehicle_day"][kind]
        low, high = count * rate["low"], count * rate["high"]
        if kind == "east" and tier != "economy" and on >= date(2027, 1, 1):
            # Not known whether the fixed fare absorbs this fee: count it in the high figure
            high += count * costs["east_vehicle_fee_2027"]["small" if members <= 4 else "large"]
        out["transport"] = (low, high)
    fees = 0
    for visit in day["visits"]:
        place = data["places"][visit["key"]]
        fees += place["fee"] if req["indian_citizens"] else place.get("fee_foreigner", place["fee"])
    out["entry_and_permits"] = (members * fees, members * fees)
    return out


def middle(cost):
    return sum(low + high for low, high in cost.values()) / 2


# -------------------------------------------------------------------- search

def place_score(place, style):
    score = place["value"]
    for tag in place["tags"]:
        score *= style["likes"].get(tag, 1)
    return score


_options_cache = {}


def day_options(data, req, style, origin, end, on, day_no):
    """Every feasible set of stops between two bases, best first."""
    if not base_reachable(data, end, day_no, on) or not base_open(data, origin, on):
        return []
    allowed = tuple(k for k, p in data["places"].items()
                    if not closed_reason(p, on, day_no, req["indian_citizens"]))
    # Most days of a trip have the same open places and daylight, so the result is reused
    key = (req["destination"], req["travel_style"], origin, end, allowed, day_end(style, on))
    if key not in _options_cache:
        if len(_options_cache) >= MAX_CACHED_OPTIONS:
            _options_cache.clear()
        _options_cache[key] = _find_options(data, style, origin, end, allowed, on)
    return _options_cache[key]


def _find_options(data, style, origin, end, allowed, on):
    scores = {k: place_score(data["places"][k], style) for k in allowed}
    best = {}

    def extend(stops):
        day = simulate_day(data, style, origin, stops, end, on)
        if day is None:
            return
        score = sum(scores[k] for k in stops)
        score -= day["drive_min"] / 120 + (1 if origin != end else 0)
        if not stops and origin == end:
            score -= FREE_DAY_PENALTY
        found = best.get(frozenset(stops))
        if found is None or (score, -day["finish"]) > (found[0], -found[1]["finish"]):
            best[frozenset(stops)] = (score, day)
        if len(stops) < MAX_STOPS:
            for key in allowed:
                if key not in stops:
                    extend([*stops, key])

    extend([])
    return sorted(((s, stops, d) for stops, (s, d) in best.items()), key=lambda o: -o[0])


def search(data, req, options, tier, thrift, memo):
    """Beam search over days. `thrift` trades score for money (points per rupee).

    `memo` is shared by the searches for one trip, because they compare many of the same days.
    """
    home = data["home"]
    states = [(0.0, 0.0, home, frozenset(), ())]  # rank, cost, base, visited, days
    for index in range(req["days"]):
        last, on = index == req["days"] - 1, req["start_date"] + timedelta(days=index)
        ends = [home] if last else list(data["bases"])
        grown = []
        for state in states:
            rank, cost, base, visited, _ = state
            key = tier, index, base, visited
            if key not in memo:
                memo[key] = [(score, _price(data, req, tier, day, on, last, index, memo), end, stops, day)
                             for end in ends
                             for score, stops, day in _best_unvisited(options[index, base, end], visited)]
            for choice in memo[key]:
                grown.append((rank + choice[0] - thrift * choice[1], cost + choice[1], choice, state))
        # Keep the best few per base, so a promising detour isn't crowded out early
        grown.sort(key=itemgetter(0), reverse=True)
        states, per_base = [], Counter()
        for rank, cost, (_, _, end, stops, day), (_, _, _, visited, days) in grown:
            if per_base[end] < BEAM_WIDTH:
                per_base[end] += 1
                states.append((rank, cost, end, visited | stops, (*days, day)))
    return states


def _best_unvisited(options, visited):
    """The best few options without a place that was already visited."""
    return list(islice((o for o in options if visited.isdisjoint(o[1])), BRANCHES))


def _price(data, req, tier, day, on, last, index, memo):
    key = tier, index, id(day)
    if key not in memo:
        memo[key] = middle(day_cost(data, req, tier, day, on, last))
    return memo[key]


def choose_plan(data, req, style):
    """Best plan that fits the budget, or the cheapest one found if none does.

    Comfort levels are compared with each other, so a cheaper room with full days
    can win over a nicer room with nothing to do.
    """
    options, home = {}, data["home"]
    for index in range(req["days"]):
        on = req["start_date"] + timedelta(days=index)
        origins = [home] if index == 0 else data["bases"]
        ends = [home] if index == req["days"] - 1 else data["bases"]
        for origin in origins:
            for end in ends:
                options[index, origin, end] = day_options(data, req, style, origin, end, on, index + 1)
    fee = req["members"] * data["costs"]["tourist_fee_per_person"]["amount"]
    best, cheapest, memo = None, None, {}
    for steps_down, tier in enumerate(reversed(TIERS[:TIERS.index(style["tier"]) + 1])):
        for thrift in (0, 0.0005, 0.002, 0.01):
            states = search(data, req, options, tier, thrift, memo)
            for rank, cost, _, _, days in states:
                if cost + fee <= req["budget"]:
                    score = rank + thrift * cost - DOWNGRADE_PENALTY * steps_down
                    if best is None or score > best[0]:
                        best = (score, tier, days)
            low = min(states, key=lambda s: s[1])
            if cheapest is None or low[1] < cheapest[0]:
                cheapest = (low[1], tier, low[4])
    return (best or cheapest)[1:]


# ------------------------------------------------------------------ response

def plan_trip(payload):
    req = parse_request(payload)
    data = load_region(req["destination"])
    style = STYLES[req["travel_style"]]
    tier, days = choose_plan(data, req, style)
    fee = req["members"] * data["costs"]["tourist_fee_per_person"]["amount"]
    totals, out_days, used_sources = {"entry_and_permits": [fee, fee]}, [], set(data["costs"]["tourist_fee_per_person"].get("sources", []))

    for index, day in enumerate(days):
        on, last = req["start_date"] + timedelta(days=index), index == len(days) - 1
        cost = day_cost(data, req, tier, day, on, last)
        for name, (low, high) in cost.items():
            entry = totals.setdefault(name, [0, 0])
            entry[0] += low
            entry[1] += high
        stops = []
        for visit in day["visits"]:
            place = data["places"][visit["key"]]
            used_sources.update(place["sources"])
            foreign_fee = place.get("fee_foreigner", place["fee"])
            stops.append({
                "id": visit["key"], "name": place["name"], "description": place["description"],
                "lat": place["lat"], "lng": place["lng"],
                "arrive": to_clock(visit["arrive"]), "leave": to_clock(visit["leave"]),
                "drive_minutes": visit["drive_min"], "drive_km": visit["drive_km"],
                "fee_per_person": place["fee"] if req["indian_citizens"] else foreign_fee,
                "fee_is_estimate": place["fee_basis"] == "estimate",
                "hours": f"{place['open']}-{place['close']}",
                "hours_are_estimate": place["hours_basis"] == "estimate",
                "permit_required": "permit" in place,
                "sources": [data["sources"][s] for s in place["sources"]],
            })
        out_days.append({
            "day": index + 1, "date": on.isoformat(), "weekday": on.strftime("%A"),
            "start_base": data["bases"][day["origin"]]["name"],
            "end_base": data["bases"][day["end"]]["name"],
            "overnight": None if last else data["bases"][day["end"]]["name"],
            "start": to_clock(style["start"]) if day["drive_min"] else None,
            "finish": to_clock(day["finish"]) if day["drive_min"] else None,
            "lunch": to_clock(day["lunch"]) if day["lunch"] else None,
            "stops": stops,
            "last_drive_minutes": day["last_drive_min"], "last_drive_km": day["last_drive_km"],
            "drive_minutes": day["drive_min"], "drive_km": day["drive_km"],
            "cost": {"low": sum(c[0] for c in cost.values()), "high": sum(c[1] for c in cost.values())},
        })

    low, high = (sum(t[i] for t in totals.values()) for i in (0, 1))
    expected = round((low + high) / 2)
    status = "over" if expected > req["budget"] else "tight" if high > req["budget"] else "fits"
    visited = {s["id"] for d in out_days for s in d["stops"]}
    result = {
        "request": {**req, "start_date": req["start_date"].isoformat()},
        "start_town": data["bases"][data["home"]]["name"],
        "days": out_days,
        "totals": {"places": len(visited), "drive_km": sum(d["drive_km"] for d in out_days),
                   "drive_minutes": sum(d["drive_minutes"] for d in out_days)},
        "budget": {"status": status, "requested": req["budget"], "low": low, "high": high,
                   "expected": expected, "comfort_level": tier,
                   "transport": "shared taxis" if tier == "economy" else "private vehicle",
                   "breakdown": {k: {"low": v[0], "high": v[1]} for k, v in totals.items()}},
        "warnings": _warnings(data, req, days, tier, style, status, expected),
        "permits": [data["permits"][p] for p in sorted(_permits_needed(data, days))],
        "excluded": _excluded(data, req, style, visited),
        "sources": [data["sources"][s] for s in sorted(used_sources)],
        "data_reviewed": data["last_reviewed"],
    }
    problems = check_plan(result, data)
    if problems:  # a bug, never the user's fault: fail loudly instead of showing a bad plan
        raise RuntimeError("Planner produced an invalid plan: " + "; ".join(problems))
    return result


def _permits_needed(data, days):
    spots = [data["places"][v["key"]] for d in days for v in d["visits"]]
    spots += [data["bases"][d["end"]] for d in days]
    return {s["permit"] for s in spots if "permit" in s}


def _warnings(data, req, days, tier, style, status, expected):
    out = []
    if status == "over":
        out.append(f"This is the cheapest plan found, but it is expected to cost Rs {expected:,}, "
                   f"above your budget of Rs {req['budget']:,}. Try fewer days or a higher budget.")
    elif status == "tight":
        out.append("The expected cost fits your budget, but the upper estimate does not. "
                   "Keep some spare money.")
    if tier == "economy":
        out.append("Prices assume shared taxis. They run fixed routes and leave early, so stops "
                   "between towns may need a hired taxi for part of the day.")
    if tier != style["tier"]:
        out.append(f"We used {tier} stays and transport so the plan costs less.")
    visits = [data["places"][v["key"]] for d in days for v in d["visits"]]
    if any("high_altitude" in p["tags"] for p in visits):
        out.append("This plan goes above 3,500 m. Go slowly and ask a doctor first if you travel "
                   "with small children, older people or anyone with heart or lung problems.")
    months = {(req["start_date"] + timedelta(days=i)).month for i in range(req["days"])}
    # Things to know about one place or base, such as its altitude
    used = visits + [data["bases"][base] for base in dict.fromkeys(d["end"] for d in days)]
    out += [record["note"] for record in used if "note" in record]
    if not req["indian_citizens"]:
        out += [record["foreign_note"] for record in used if "foreign_note" in record]
    if months & {6, 7, 8, 9}:
        out.append("Monsoon season: landslides often block roads. Keep a spare day.")
    if months & {12, 1, 2, 3} and any(p.get("permit") for p in visits):
        out.append("Snow can close high roads at short notice. Confirm the day before.")
    if any(not d["visits"] and not d["drive_min"] for d in days):
        out.append("Some days are free: nothing else in our database fits, so a shorter trip may suit you.")
    return out


def _too_far_areas(data, style):
    """{area: hours} for areas whose only base is too long a drive away for this travel style."""
    out = {}
    for key, base in data["bases"].items():
        nearest = min(data["drives"][other][key][0] for other in data["bases"] if other != key)
        if "area" in base and nearest > style["max_drive"]:
            out[base["area"]] = nearest / 60
    return out


def _excluded(data, req, style, visited):
    """Places that were ruled out for the whole trip, with the reason."""
    too_far = _too_far_areas(data, style)
    out = [{"name": n["name"], "reason": n["reason"]} for n in data["not_offered"]]
    for key, place in data["places"].items():
        if key in visited:
            continue
        reasons = [closed_reason(place, req["start_date"] + timedelta(days=i), i + 1,
                                 req["indian_citizens"]) for i in range(req["days"])]
        if all(reasons):
            out.append({"name": place["name"], "reason": reasons[-1][0].upper() + reasons[-1][1:] + "."})
        elif place["area"] in too_far:
            out.append({"name": place["name"], "reason": f"Needs a day of about {too_far[place['area']]:.0f} hours "
                                                         "on the road. Choose the adventure style to include it."})
    return out


# -------------------------------------------------------------- verification

def check_plan(plan, data=None):
    """Re-check a finished plan against the data. Returns a list of problems."""
    req, problems, seen = plan["request"], [], set()
    data = data or load_region(req["destination"])
    style = STYLES[req["travel_style"]]
    keys = {b["name"]: k for k, b in data["bases"].items()}
    here = data["home"]
    if len(plan["days"]) != req["days"]:
        problems.append("wrong number of days")
    for day in plan["days"]:
        on, label = date.fromisoformat(day["date"]), f"day {day['day']}"
        if keys[day["start_base"]] != here:
            problems.append(f"{label} does not start where the previous day ended")
        now, km, driving = style["start"], 0, 0
        for stop in day["stops"]:
            place = data["places"][stop["id"]]
            arrive, leave = to_minutes(stop["arrive"]), to_minutes(stop["leave"])
            minutes, dist, _ = data["drives"][here][stop["id"]]
            km, driving = km + dist, driving + minutes
            if stop["id"] in seen:
                problems.append(f"{stop['name']} is repeated")
            if arrive < now + minutes:
                problems.append(f"{label}: not enough travel time to {stop['name']}")
            if arrive < to_minutes(place["open"]) or leave > to_minutes(place["close"]):
                problems.append(f"{label}: {stop['name']} is outside opening hours")
            reason = closed_reason(place, on, day["day"], req["indian_citizens"])
            if reason:
                problems.append(f"{label}: {stop['name']} {reason}")
            seen.add(stop["id"])
            now, here = leave, stop["id"]
        end = keys[day["end_base"]]
        if not base_reachable(data, end, day["day"], on):
            problems.append(f"{label}: {day['end_base']} can't be reached yet, or its road is closed")
        minutes, dist, _ = (0, 0, False) if end == here else data["drives"][here][end]
        km, driving, now, here = km + dist, driving + minutes, now + minutes, end
        if (km, driving) != (day["drive_km"], day["drive_minutes"]):
            problems.append(f"{label}: driving totals are wrong")
        if driving > style["max_drive"]:
            problems.append(f"{label}: too much driving")
        latest = day_end(style, on)
        if now > latest or (day["finish"] and not now <= to_minutes(day["finish"]) <= latest):
            problems.append(f"{label}: finishes too late")
    if here != data["home"]:
        problems.append(f"trip does not end in {plan['start_town']}")
    if plan["totals"]["drive_km"] != sum(d["drive_km"] for d in plan["days"]):
        problems.append("total distance is wrong")
    over = plan["budget"]["expected"] > req["budget"]
    if over != (plan["budget"]["status"] == "over"):
        problems.append("budget status is wrong")
    return problems
