"use strict";

const data = comebackData;
const checkpoints = ["Q1", "Half", "Q3"];
const labels = { Q1: "After Q1", Half: "Halftime", Q3: "After Q3" };
const phrases = { Q1: "after the first quarter", Half: "at halftime", Q3: "after the third quarter" };
const shortSeasons = { 2024: "2023–24", 2025: "2024–25", 2026: "2025–26" };
const allSeasons = "All three seasons";
const number = value => value.toLocaleString("en-US");
const winPercent = row => row.wins / row.games * 100;
const rate = row => {
  const value = winPercent(row);
  return value.toFixed(value > 0 && value < 1 ? 2 : 1) + "%";
};
const cases = {
  "401828076": {
    teams: ["Temple", "Charlotte"],
    headline: "A 22-point deficit. A one-point win.",
    story: "Temple trailed 76–54 after three quarters. The Owls outscored Charlotte 29–6 in the fourth. Two free throws with 3.5 seconds left gave Temple its only lead of the game.",
    link: "https://owlsports.com/news/2026/1/24/womens-basketball-owls-rally-for-historic-comeback-win-over-charlotte",
    linkName: "Temple’s game report"
  },
  "401825269": {
    teams: ["Purdue", "Washington"],
    headline: "Down five. Then overtime.",
    story: "Purdue trailed at each of the first three breaks. Down 52–47 entering the fourth, the Boilermakers caught Washington at 63–63, then scored 15 points in overtime to win 78–72.",
    link: "https://purduesports.com/news/2026/1/11/layden-zay-breaks-record-boilers-down-23-washington",
    linkName: "Purdue’s game report"
  }
};
let season = "all";
let selectedBand = "10–12";
let selectedCheckpoint = "Q3";

function currentRows() { return season === "all" ? data.rows : data.seasonRows[season]; }
function seasonLabel() { return season === "all" ? allSeasons : shortSeasons[season]; }
function matching(rows, band, checkpoint) {
  return rows.find(row => row.band === band && row.checkpoint === checkpoint);
}
function cellColor(value) {
  const t = Math.min(1, value / 45);
  const start = [234, 239, 225], end = [10, 92, 79];
  const rgb = start.map((v, i) => Math.round(v + t * (end[i] - v)));
  const linear = rgb.map(v => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  return `background:rgb(${rgb.join(",")});color:${luminance > .255 ? "#112c27" : "#fffdf4"}`;
}

function drawMatrix() {
  const rows = currentRows();
  const bandRows = data.bands.map(band => {
    const cells = checkpoints.map(checkpoint => {
      const row = matching(rows, band, checkpoint);
      return `<td><button type="button" class="heat-cell" data-band="${band}" data-break="${checkpoint}" aria-label="Down ${band} points ${phrases[checkpoint]}, ${number(row.wins)} wins in ${number(row.games)} games, ${rate(row)}" aria-pressed="false" style="${cellColor(winPercent(row))}">${rate(row)}</button></td>`;
    });
    return `<tr><th scope="row">${band} pts</th>${cells.join("")}</tr>`;
  });
  document.querySelector("#heatmap").innerHTML = `<table class="matrix" aria-label="Comeback win rates by deficit and checkpoint, ${seasonLabel()}"><thead><tr><th scope="col">Deficit</th>${checkpoints.map(c => `<th scope="col">${labels[c]}</th>`).join("")}</tr></thead><tbody>${bandRows.join("")}</tbody></table>`;
  const exact = data.bands.flatMap(band => checkpoints.map(checkpoint => matching(rows, band, checkpoint)));
  document.querySelector("#numbers-table").innerHTML = `<table><caption class="number-caption">${seasonLabel()} · one observation per non-tied game at each break</caption><thead><tr><th scope="col">Deficit</th><th scope="col">Break</th><th scope="col">Wins</th><th scope="col">Games</th><th scope="col">Win rate</th></tr></thead><tbody>${exact.map(r => `<tr><th scope="row">${r.band} pts</th><td>${labels[r.checkpoint]}</td><td>${number(r.wins)}</td><td>${number(r.games)}</td><td>${rate(r)}</td></tr>`).join("")}</tbody></table>`;
  drawSelection();
}

function drawSelection() {
  const row = matching(currentRows(), selectedBand, selectedCheckpoint);
  document.querySelectorAll(".heat-cell").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.band === selectedBand && button.dataset.break === selectedCheckpoint));
  });
  const normalized = Math.round(winPercent(row));
  const dots = Array.from({ length: 100 }, (_, i) => `<i${i < normalized ? ' class="won"' : ""}></i>`).join("");
  let frequency;
  if (row.wins === 0) {
    frequency = '<p class="rare">No comeback wins were recorded in this group.</p>';
  } else if (winPercent(row) < 1) {
    frequency = `<p class="rare">About <b>1 win in ${number(Math.round(row.games/row.wins))} games</b> with this deficit at this break.</p>`;
  } else {
    frequency = `<div class="outcomes" aria-hidden="true">${dots}</div><p class="sample">Each mark represents 1% of games, rounded to the nearest whole percent.</p>`;
  }
  document.querySelector("#readout").innerHTML = `<p class="kicker">${seasonLabel()}</p><h3>Down ${row.band} points ${phrases[row.checkpoint]}</h3><p class="big">${rate(row)}</p><p class="summary"><b>${number(row.wins)} of ${number(row.games)}</b> trailing teams went on to win.</p>${frequency}`;
}

function chooseCell(button) {
  selectedBand = button.dataset.band;
  selectedCheckpoint = button.dataset.break;
  drawSelection();
}
const matrix = document.querySelector("#heatmap");
matrix.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (button) chooseCell(button);
});
matrix.addEventListener("keydown", event => {
  const steps = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] };
  const step = steps[event.key], button = event.target.closest("button");
  if (!step || !button) return;
  event.preventDefault();
  const band = data.bands[data.bands.indexOf(button.dataset.band) + step[0]];
  const checkpoint = checkpoints[checkpoints.indexOf(button.dataset.break) + step[1]];
  if (band && checkpoint) {
    const next = matrix.querySelector(`[data-band="${band}"][data-break="${checkpoint}"]`);
    next.focus();
    chooseCell(next);
  }
});
const seasonSelect = document.querySelector("#season");
seasonSelect.innerHTML = '<option value="all">All seasons</option>' + data.seasons.map(s => `<option value="${s}">${shortSeasons[s]}</option>`).join("");
document.querySelector("#season-label").hidden = false;
seasonSelect.addEventListener("change", () => {
  season = seasonSelect.value;
  drawMatrix();
});

function renderGame(gameId) {
  const game = data.examples.find(example => example.gameId === gameId);
  const info = cases[gameId];
  const events = data.timelines[gameId];
  const date = new Date(game.date + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  document.querySelectorAll(".case-choices button").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.id === gameId)));
  const thirdDeficit = game.loserScores[2] - game.winnerScores[2];
  const band = thirdDeficit >= 16 ? "16+" : data.bands[Math.floor((thirdDeficit-1)/3)];
  const group = matching(data.rows, band, "Q3");
  document.querySelector("#game-story").innerHTML = `<p class="game-meta">${date} · ${info.teams.join(" vs. ")}</p><h3 class="matchup">${info.headline}</h3><p>${info.story}</p><p>Across all three seasons, ${number(group.wins)} of ${number(group.games)} teams trailing by ${band} after Q3 recovered to win (${rate(group)}).</p><div class="case-ref"><a href="${info.link}">${info.linkName} ↗</a><a href="https://www.espn.com/womens-college-basketball/playbyplay/_/gameId/${gameId}">Play-by-play ↗</a></div>`;
  document.querySelector("#lead-caption").textContent = `${info.teams[0]}’s lead, play by play`;
  const width = 520, height = 180, left = 29, right = 8, top = 19, bottom = 27;
  const elapsedEnd = events.at(-1)[0];
  const margins = events.map(e => e[1] - e[2]);
  const minLead = Math.min(-10, Math.floor(Math.min(...margins)/10)*10);
  const maxLead = Math.max(10, Math.ceil(Math.max(...margins)/10)*10);
  const axisTicks = [];
  for (let mark = minLead; mark <= maxLead; mark += 10) axisTicks.push(mark);
  const y = lead => top + (maxLead-lead) / (maxLead-minLead) * (height-top-bottom);
  const x = seconds => left + seconds / elapsedEnd * (width-left-right);
  const path = "M" + x(0) + " " + y(0) + events.slice(1).map(e => `H${x(e[0]).toFixed(2)}V${y(e[1]-e[2]).toFixed(2)}`).join("");
  const stops = elapsedEnd > 2400 ? [0,600,1200,1800,2400,elapsedEnd] : [0,600,1200,1800,2400];
  const quarterLabels = ["Tip","Q1","Half","Q3",elapsedEnd > 2400 ? "Q4" : "Final","OT"];
  const grid = axisTicks.map(v => `<line x1="${left}" y1="${y(v)}" x2="${width-right}" y2="${y(v)}" stroke="${v===0 ? '#87958c' : '#d9dcd2'}"/><text x="${left-5}" y="${y(v)+4}" text-anchor="end">${v>0 ? '+' : ''}${v}</text>`).join("");
  const quarters = stops.map((t,i) => `<line x1="${x(t)}" y1="${top}" x2="${x(t)}" y2="${height-bottom}" stroke="#d7dbce" stroke-dasharray="2 3"/><text x="${x(t)}" y="${height-8}" text-anchor="${i===0?'start':i===stops.length-1?'end':'middle'}">${quarterLabels[i]}</text>`).join("");
  document.querySelector("#game-chart").innerHTML = `<svg class="game-chart" role="img" aria-label="${info.teams[0]}’s lead in points, positive above the tie line and negative below. A score table follows." viewBox="0 0 ${width} ${height}"><defs><clipPath id="above"><rect x="0" y="0" width="${width}" height="${y(0)}"/></clipPath><clipPath id="below"><rect x="0" y="${y(0)}" width="${width}" height="${height}"/></clipPath></defs>${quarters}${grid}<path d="${path}" fill="none" stroke="#a33b1d" stroke-width="2.3" clip-path="url(#below)"/><path d="${path}" fill="none" stroke="#0d6754" stroke-width="2.3" clip-path="url(#above)"/><circle cx="${x(elapsedEnd)}" cy="${y(margins.at(-1))}" r="3" fill="#0d6754"/><g id="marker"><line id="marker-line" y1="${top}" y2="${height-bottom}" stroke="#3a433d" stroke-dasharray="3 3"/><circle id="marker-dot" r="4" stroke="#faf7eb" stroke-width="1.5" fill="#192f2b"/></g></svg>`;
  document.querySelector("#game-control").innerHTML = `<div class="replay"><label for="replay-clock">Explore the game clock</label><input id="replay-clock" type="range" min="0" max="${elapsedEnd}" step="1" value="1800" aria-describedby="replay-score"><output id="replay-score" for="replay-clock"></output></div>`;
  const slider = document.querySelector("#replay-clock");
  function trackClock() {
    const elapsed = Number(slider.value);
    let point = events[0];
    for (const entry of events) {
      if (entry[0] > elapsed) break;
      point = entry;
    }
    const quarter = elapsed > 2400 ? 5 : Math.max(1,Math.ceil(elapsed/600));
    const remaining = quarter === 5 ? elapsedEnd-elapsed : quarter*600-elapsed;
    const clock = `${quarter === 5 ? "OT" : "Q"+quarter} ${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,"0")}`;
    const score = `${clock} · ${info.teams[0]} ${point[1]}, ${info.teams[1]} ${point[2]}`;
    slider.setAttribute("aria-valuetext", score);
    document.querySelector("#replay-score").textContent = score;
    document.querySelector("#marker-line").setAttribute("x1", x(elapsed));
    document.querySelector("#marker-line").setAttribute("x2", x(elapsed));
    document.querySelector("#marker-dot").setAttribute("cx", x(elapsed));
    document.querySelector("#marker-dot").setAttribute("cy", y(point[1]-point[2]));
  }
  slider.addEventListener("input", trackClock);
  trackClock();
  const columns = game.winnerScores.map((_, i) => i < 4 ? "Q" + (i+1) : "OT");
  document.querySelector("#game-table").innerHTML = `<table class="score-rows"><caption>Cumulative score at each buzzer</caption><thead><tr><th scope="col">Team</th>${columns.map(c=>`<th scope="col">${c}</th>`).join("")}</tr></thead><tbody>${[game.winnerScores,game.loserScores].map((scores,i)=>`<tr><th scope="row">${info.teams[i]}</th>${scores.map(v=>`<td>${v}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
document.querySelector(".case-choices").addEventListener("click", event => {
  const button = event.target.closest("button");
  if (button) renderGame(button.dataset.id);
});

document.querySelector("#method-notes").innerHTML = `<p><strong>Sample.</strong> The competition’s ESPN game file, distributed via SportsDataverse’s wehoop, contains ${number(data.audit.source)} game records across the 2023–24, 2024–25 and 2025–26 seasons. The analysis uses all ${number(data.games)} completed games, including ${number(data.audit.overtime)} overtime games. The other ${data.audit.excluded_final_status} records lacked a final status.</p><p><strong>Calculation.</strong> At each break, take the team behind, group its deficit into a point range, and divide eventual wins by games in that group. A game tied at a given break contributes no observation there. The final score decides the winner, including overtime.</p><p><strong>Interpretation.</strong> Each column groups games afresh. The teams down 10–12 at halftime can differ from those down 10–12 after three quarters. These are observed rates within this dataset. Team strength, opponent and possession can change the outlook for an individual game.</p><p><strong>Credits.</strong> Entry by Praniil Nagaraj. OpenAI Codex assisted with the analysis, writing and visualization code. Game timelines use ESPN scoring plays, checked against the competition’s quarter totals. <a href="https://github.com/PMN123/the-comeback-clock/tree/main/analysis">View analysis code ↗</a></p>`;
drawMatrix();
renderGame("401828076");
