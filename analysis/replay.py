"""Derive score changes and period boundaries from ESPN's two game summaries."""

import json
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
ENDPOINT = "https://site.api.espn.com/apis/site/v2/sports/basketball/womens-college-basketball/summary"


def replay(example):
    game_id = example["gameId"]
    cached = ROOT / "raw" / f"plays-{game_id}.json"
    if cached.exists():
        source = json.loads(cached.read_text())
    else:
        with urlopen(f"{ENDPOINT}?event={game_id}", timeout=30) as response:
            source = json.load(response)
    teams = source["header"]["competitions"][0]["competitors"]
    winner = next(team for team in teams if team["winner"])
    assert winner["team"]["displayName"] == example["winner"]
    winning_side = winner["homeAway"]
    losing_side = "away" if winning_side == "home" else "home"
    previous_time = 0
    timeline = [[0, 0, 0]]
    period_ends = []
    for play in source["plays"]:
        period = play["period"]["number"]
        minutes, seconds = map(int, play["clock"]["displayValue"].split(":"))
        end_time = min(period, 4) * 600 + max(period - 4, 0) * 300
        elapsed = end_time - minutes * 60 - seconds
        assert previous_time <= elapsed <= end_time
        previous_time = elapsed
        scores = [play[f"{winning_side}Score"], play[f"{losing_side}Score"]]
        changes = [score - prev for score, prev in zip(scores, timeline[-1][1:])]
        if changes != [0, 0]:
            assert min(changes) == 0 and max(changes) in (1, 2, 3)
            timeline.append([elapsed, *scores])
        if play["type"]["text"] == "End Period":
            assert elapsed == end_time
            period_ends.append(scores)
            if timeline[-1][0] != elapsed:
                timeline.append([elapsed, *scores])
    expected = list(zip(example["winnerScores"], example["loserScores"]))
    assert [tuple(scores) for scores in period_ends] == expected
    return timeline


if __name__ == "__main__":
    examples = json.loads((ROOT / "comeback.json").read_text())["examples"]
    timelines = {game["gameId"]: replay(game) for game in examples}
    (ROOT / "timeline.json").write_text(
        json.dumps(timelines, separators=(",", ":")) + "\n"
    )
    for game_id, events in timelines.items():
        print(game_id, len(events), events[0], events[-1])
