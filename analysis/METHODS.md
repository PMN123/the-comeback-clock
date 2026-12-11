# The comeback clock

## Data and coverage

The analysis uses `games.parquet` from the official NCAA Women’s Basketball Data Set. The data dictionary credits ESPN and the SportsDataverse wehoop project. The file contains seasons ending in 2006 through 2026. Both teams’ quarter scores first appear in the season ending in 2024. The analysis therefore covers 2023–24, 2024–25 and 2025–26, including regular-season and postseason games in the supplied file. [Competition dataset](https://uofi.app.box.com/s/vhbl9evt5aoqyiduq4pkgehm5on9cuaq)

| Season | First and last game | Source games | Final games | Games reaching overtime |
| --- | --- | ---: | ---: | ---: |
| 2023–24 | Nov 6, 2023 to Apr 7, 2024 | 5,923 | 5,898 | 234 |
| 2024–25 | Nov 4, 2024 to Apr 6, 2025 | 5,648 | 5,631 | 223 |
| 2025–26 | Nov 3, 2025 to Apr 5, 2026 | 6,054 | 6,029 | 257 |
| Total | | 17,625 | 17,558 | 714 |

Each season runs through its Division I national championship game. The sample includes cross-division matchups, including Ohio State against Grand Valley State. [Ohio State opponent history](https://ohiostatebuckeyes.com/sports/wbb/opponent-history/grand-valley-state/183)

Each source game had a unique identifier. The final-status filter excluded 67 canceled, postponed, suspended or forfeited entries. Both teams’ period scores had to sum to the reported final scores. Every game had to have four regulation quarters and entries for all overtime periods played. Every overtime game had to be tied after regulation and before any additional overtime period. All 17,558 games with final status passed these checks.

## Calculation

At the end of each of the first three quarters, compute each team’s running score. For each untied game, record the trailing team’s deficit and whether that team ultimately won, including overtime. Divide the number of such winners in each deficit band by the number of games in that band at that break. A game contributes at most once per break. Each break can contain a different set of games. The rates describe the observed games and do not adjust for team strength, schedule or venue.

Tied games supply no trailing team for that break. There were 830 ties after Q1, 582 at halftime and 454 after Q3. The corresponding untied samples contain 16,728, 16,976 and 17,104 games.

The selected games illustrate the largest deficit overcome entering the fourth quarter by Purdue and by any winning team in this three-season sample. Independent university box scores corroborate each period score. [Washington at Purdue](https://gohuskies.com/sports/womens-basketball/stats/2025/purdue/boxscore/24817) · [Charlotte at Temple](https://owlsports.com/news/2026/1/24/womens-basketball-owls-rally-for-historic-comeback-win-over-charlotte)

## Reproduction

With Python and DuckDB installed, run `python aggregate.py --source /path/to/games.parquet`. The script generates `comeback.json` beside the script. The input file SHA-256 is `5ee5077a7d36a4972f40872ee0286c399113e7a0cf7d6606014fce9fb24a7ddc`. A separate SQL aggregation using signed home-away margins reproduced the win counts and denominators of all 18 cells.

The two game replays use cumulative scoreboard values from ESPN’s play-by-play. The trace begins at tipoff and changes on the game clock second when either team’s score changes. Several free throws can share a second. The fourth quarter ends at 40 minutes and each overtime adds five minutes. The score at every period boundary was checked against the competition file. Run `python replay.py` after generating `comeback.json` to rebuild `timeline.json`. [Purdue play-by-play](https://www.espn.com/womens-college-basketball/playbyplay/_/gameId/401825269) · [Temple play-by-play](https://www.espn.com/womens-college-basketball/playbyplay/_/gameId/401828076)
