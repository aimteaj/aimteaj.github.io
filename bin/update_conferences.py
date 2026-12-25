#!/usr/bin/env python3
"""Build assets/json/conferences.json for the Conferences tab.

Source: ccf-deadlines (https://github.com/ccfddl/ccf-deadlines, MIT License).
Usage: python3 bin/update_conferences.py <path-to-ccf-deadlines-clone>
Keeps editions from last year onward. Deadlines are converted to UTC.
"""
import datetime as dt
import glob
import json
import os
import re
import sys

import yaml

SRC = sys.argv[1] if len(sys.argv) > 1 else "ccf-deadlines"
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "json", "conferences.json")
FIRST_YEAR = dt.date.today().year - 1

AREAS = {
    "AI": "Artificial intelligence",
    "CG": "Graphics and multimedia",
    "CT": "Theory",
    "DB": "Data mining, databases and IR",
    "DS": "Architecture and systems",
    "HI": "Human-computer interaction",
    "MX": "Interdisciplinary",
    "NW": "Networking",
    "SC": "Security and privacy",
    "SE": "Software engineering and PL",
}
MONTHS = {m: i for i, m in enumerate(
    ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], 1)}


def tz_offset(tz):
    """Hours east of UTC for 'AoE', 'UTC-12', 'UTC+8', 'UTC' ..."""
    tz = (tz or "AoE").strip()
    if tz.upper() in ("AOE", "ANYWHERE ON EARTH"):
        return -12
    m = re.match(r"(?:UTC|GMT)\s*([+-]\s*\d{1,2})(?::?(\d{2}))?$", tz, re.I)
    if m:
        h = int(m.group(1).replace(" ", ""))
        mins = int(m.group(2) or 0)
        return h + (mins / 60 if h >= 0 else -mins / 60)
    return 0


def to_utc(stamp, tz):
    if not stamp or str(stamp).upper() in ("TBD", "TBA"):
        return None
    try:
        t = dt.datetime.strptime(str(stamp).strip(), "%Y-%m-%d %H:%M:%S")
    except ValueError:
        return None
    return (t - dt.timedelta(hours=tz_offset(tz))).strftime("%Y-%m-%dT%H:%M:%SZ")


def conf_dates(text, year):
    """Best-effort start and end dates from strings like 'July 12-18, 2027'."""
    if not text or "TBD" in str(text).upper():
        return None, None
    s = str(text)
    found = []
    for m in re.finditer(r"([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:\s*[-–]\s*(?:([A-Za-z]{3,9})\.?\s+)?(\d{1,2}))?", s):
        mon = MONTHS.get(m.group(1)[:3].lower())
        if not mon:
            continue
        found.append((mon, int(m.group(2))))
        if m.group(4):
            mon2 = MONTHS.get((m.group(3) or m.group(1))[:3].lower(), mon)
            found.append((mon2, int(m.group(4))))
    if not found:
        return None, None
    ys = re.findall(r"(20\d\d)", s)
    y = int(ys[-1]) if ys else year
    try:
        start = dt.date(y, *found[0])
        end = dt.date(y, *found[-1])
        if end < start:
            end = dt.date(y + 1, *found[-1])
        if start.month > 10 and year > y:
            pass
        return start.isoformat(), end.isoformat()
    except ValueError:
        return None, None


def main():
    venues = []
    for path in sorted(glob.glob(os.path.join(SRC, "conference", "*", "*.yml"))):
        for c in yaml.safe_load(open(path, encoding="utf-8")) or []:
            rank = c.get("rank") or {}
            core = rank.get("core")
            core = core if core in ("A*", "A", "B", "C") else "U"
            eds = []
            for e in c.get("confs") or []:
                if int(e.get("year", 0)) < FIRST_YEAR:
                    continue
                tz = e.get("timezone", "AoE")
                rounds = []
                for t in e.get("timeline") or []:
                    r = {k: v for k, v in {
                        "a": to_utc(t.get("abstract_deadline"), tz),
                        "p": to_utc(t.get("deadline"), tz),
                        "rb": to_utc(t.get("rebuttal_deadline"), tz),
                        "n": to_utc(t.get("decision_deadline"), tz),
                        "c": (t.get("comment") or "").strip() or None,
                    }.items() if v}
                    if r.get("a") or r.get("p"):
                        rounds.append(r)
                start, end = conf_dates(e.get("date"), int(e["year"]))
                ed = {k: v for k, v in {
                    "y": int(e["year"]), "l": e.get("link"), "tz": tz,
                    "d": e.get("date"), "pl": e.get("place"),
                    "s": start, "e": end, "r": rounds,
                }.items() if v not in (None, "", [])}
                eds.append(ed)
            if not eds:
                continue
            venues.append({k: v for k, v in {
                "t": c.get("title"), "f": c.get("description"), "a": c.get("sub"),
                "k": core, "ccf": rank.get("ccf") if rank.get("ccf") in ("A", "B", "C") else None,
                "x": eds,
            }.items() if v})
    out = {
        "generated": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": "https://github.com/ccfddl/ccf-deadlines",
        "areas": AREAS,
        "venues": venues,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(venues)} venues -> {os.path.normpath(OUT)}")


if __name__ == "__main__":
    main()
