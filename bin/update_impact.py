#!/usr/bin/env python3
"""Build assets/json/impact.json (citation card on the home page) from OpenAlex.

OpenAlex is an open scholarly index with a free public data service
(https://openalex.org). Its counts are usually lower than Google Scholar's.
If the request fails, the existing file is left unchanged.
Usage: python3 bin/update_impact.py
"""
import datetime as dt
import json
import os
import sys
import urllib.request

AUTHOR = "A5077711449"  # Ahmed Imteaj on OpenAlex
URL = f"https://api.openalex.org/authors/{AUTHOR}?mailto=aimteaj@fau.edu"
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "json", "impact.json")


def main():
    try:
        with urllib.request.urlopen(URL, timeout=30) as r:
            a = json.load(r)
    except Exception as e:  # keep the last good data
        print(f"OpenAlex request failed: {e}", file=sys.stderr)
        return 0
    years = sorted(
        ({"y": c["year"], "c": c.get("cited_by_count", 0), "w": c.get("works_count", 0)} for c in a.get("counts_by_year", [])),
        key=lambda x: x["y"],
    )
    s = a.get("summary_stats") or {}
    out = {
        "source": "OpenAlex",
        "profile": f"https://openalex.org/{AUTHOR}",
        "scholar": "https://scholar.google.com/citations?user=I5IZ4GQAAAAJ",
        "updated": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d"),
        "citations": a.get("cited_by_count", 0),
        "works": a.get("works_count", 0),
        "h_index": s.get("h_index"),
        "i10_index": s.get("i10_index"),
        "by_year": years,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, separators=(",", ":"))
    print(f"{out['citations']} citations, h={out['h_index']} -> {os.path.normpath(OUT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
