# The Comeback Clock

An interactive entry by Praniil Nagaraj for Purdue’s 2027 Boiler Up, Hammer Data Challenge. How often does a team trailing at a quarter break come back to win? Explore three seasons of NCAA women’s basketball, then replay two games that beat the odds.

[Open the visualization](https://pmn123.github.io/the-comeback-clock/)

The analysis covers 17,558 final games from the competition dataset. It includes overtime. Each percentage gives the share of trailing teams that won among games with that deficit at that break. Teams trailing by 10–12 points won 225 of 2,024 games after the first quarter and 101 of 1,949 after the third.

## Reproduce the analysis

Download `games.parquet` from the [official Big Ten competition dataset](https://uofi.app.box.com/s/vhbl9evt5aoqyiduq4pkgehm5on9cuaq). Install Python 3 and DuckDB, then run the following from the repository root.

```sh
python -m pip install duckdb
python analysis/aggregate.py --source /path/to/games.parquet
python analysis/replay.py
python analysis/build_web_data.py docs/data.js
```

The interactive page lives in `docs/`. The [methods and data checks](analysis/METHODS.md) document season coverage, game selection and how the scoring-play replays were checked. OpenAI Codex performed the data analysis, wrote the visualization and its text, and ran the verification checks for this entry.
