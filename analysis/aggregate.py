"""Recompute quarter-break comeback rates using the competition copy of games.parquet."""

import argparse
import ast
from collections import Counter, defaultdict
from itertools import accumulate
import json
from pathlib import Path
import re

import duckdb

BANDS = ("1–3", "4–6", "7–9", "10–12", "13–15", "16+")
CHECKPOINTS = ("Q1", "Half", "Q3")
SEASONS = (2024, 2025, 2026)
ROOT = Path(__file__).resolve().parent


def parse_line(raw):
    """The Parquet strings contain Python dicts in a numpy-style array."""
    if raw is None:
        return []
    records = ast.literal_eval(re.sub(r"}\s+{", "},{", raw))
    scores = []
    for period, entry in enumerate(records, start=1):
        value = entry.get("value")
        if (
            entry.get("period", period) != period
            or not isinstance(value, (int, float))
            or int(value) != value
            or value < 0
        ):
            return []
        scores.append(int(value))
    return scores


def main(source, output):
    db = duckdb.connect()
    table = db.read_parquet(str(source))
    table.create_view("games")
    rows = db.execute("""
        SELECT game_id, season, game_date, status_type_name, status_type_completed,
               status_period, format_regulation_periods, home_id, home_display_name,
               home_score, home_winner, home_linescores, away_id, away_display_name,
               away_score, away_winner, away_linescores
        FROM games WHERE season IN (2024, 2025, 2026)
        ORDER BY game_id
    """).fetchall()
    counts = defaultdict(Counter)
    seen = set()
    examples = []
    for (
        game_id,
        season,
        date,
        status,
        completed,
        periods,
        quarters,
        hid,
        hname,
        hfinal,
        hwon,
        hraw,
        aid,
        aname,
        afinal,
        awon,
        araw,
    ) in rows:
        tally = counts[season]
        if game_id is None or game_id in seen:
            raise ValueError(f"Duplicate or missing game ID {game_id}")
        seen.add(game_id)
        tally["source"] += 1
        if status != "STATUS_FINAL" or not completed:
            tally["excluded_final_status"] += 1
            continue
        home = parse_line(hraw)
        away = parse_line(araw)
        if (
            quarters != 4
            or periods is None
            or periods < 4
            or len(home) != periods
            or len(away) != periods
        ):
            tally["excluded_incomplete_line"] += 1
            continue
        if (
            sum(home) != hfinal
            or sum(away) != afinal
            or hfinal == afinal
            or hwon != (hfinal > afinal)
            or awon != (afinal > hfinal)
        ):
            tally["excluded_inconsistent_score"] += 1
            continue
        home = list(accumulate(home))
        away = list(accumulate(away))
        if any(a != b for a, b in zip(home[3:-1], away[3:-1])):
            tally["excluded_untied_overtime"] += 1
            continue
        tally["included"] += 1
        tally["overtime"] += periods > 4
        winner, loser = (home, away) if hwon else (away, home)
        for quarter, checkpoint in enumerate(CHECKPOINTS):
            margin = winner[quarter] - loser[quarter]
            if margin == 0:
                tally[checkpoint, "tied"] += 1
                continue
            deficit = abs(margin)
            band = BANDS[min((deficit - 1) // 3, 5)]
            tally[checkpoint, band, "games"] += 1
            tally[checkpoint, band, "wins"] += margin < 0
        examples.append(
            {
                "date": date.isoformat(),
                "season": season,
                "gameId": str(game_id),
                "winner": hname if hwon else aname,
                "loser": aname if hwon else hname,
                "winnerScores": winner,
                "loserScores": loser,
                "purdueWon": (hid if hwon else aid) == 2509,
            }
        )
    total = sum(counts.values(), Counter())
    for tally in [total, *counts.values()]:
        for q in CHECKPOINTS:
            assert tally["included"] == tally[q, "tied"] + sum(
                tally[q, b, "games"] for b in BANDS
            )

    def matrix(tally):
        return [
            {
                "checkpoint": q,
                "band": b,
                "games": tally[q, b, "games"],
                "wins": tally[q, b, "wins"],
            }
            for q in CHECKPOINTS
            for b in BANDS
        ]

    def audit(tally):
        return {
            k: tally[k]
            for k in (
                "source",
                "excluded_final_status",
                "excluded_incomplete_line",
                "excluded_inconsistent_score",
                "excluded_untied_overtime",
                "included",
                "overtime",
            )
        }

    def margin(game, quarter):
        return game["loserScores"][quarter] - game["winnerScores"][quarter]

    purdue = sorted(
        (x for x in examples if x["purdueWon"]),
        key=lambda x: margin(x, 2),
        reverse=True,
    )
    late = sorted(examples, key=lambda x: margin(x, 2), reverse=True)
    result = {
        "games": total["included"],
        "seasons": list(SEASONS),
        "bands": BANDS,
        "rows": matrix(total),
        "seasonRows": {s: matrix(counts[s]) for s in SEASONS},
        "tied": {q: total[q, "tied"] for q in CHECKPOINTS},
        "audit": audit(total),
        "seasonAudit": {s: audit(counts[s]) for s in SEASONS},
        "examples": [purdue[0], late[0]],
    }
    output.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n")
    print("Audit", result["audit"])
    print("Leading Purdue cases", purdue[:5])
    print("Leading overall cases", late[:5])
    for q in CHECKPOINTS:
        print(
            q,
            " | ".join(
                f"{b} {total[q, b, 'wins']}/{total[q, b, 'games']}" for b in BANDS
            ),
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=ROOT / "raw/games.parquet")
    parser.add_argument("--output", type=Path, default=ROOT / "comeback.json")
    args = parser.parse_args()
    main(args.source, args.output)
