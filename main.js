// FLAGS
const flags = {
  Brazil: "BR",
  Germany: "DE",
  Japan: "JP",
  Serbia: "RS",
  France: "FR",
  Spain: "ES",
  USA: "US",
  Mexico: "MX",
  Argentina: "AR",
  Italy: "IT",
  Netherlands: "NL",
  Korea: "KR",
  England: "GB",
  Portugal: "PT",
  Belgium: "BE",
  Canada: "CA",
};

const getFlag = (t) => `https://flagsapi.com/${flags[t]}/flat/64.png`;

// STATE
const initial = {
  groups: {
    A: ["Brazil", "Germany", "Japan", "Serbia"],
    B: ["France", "Spain", "USA", "Mexico"],
    C: ["Argentina", "Italy", "Netherlands", "Korea"],
    D: ["England", "Portugal", "Belgium", "Canada"],
  },
  matches: {},
  tables: {},
  knockout: { quarter: [], semi: [], final: [] },
  champion: null,
  locked: false,
};

let state = JSON.parse(localStorage.getItem("wc")) || initial;

const save = () => localStorage.setItem("wc", JSON.stringify(state));

// PAIRS
function pair(t) {
  return [
    [t[0], t[1]],
    [t[2], t[3]],
    [t[0], t[2]],
    [t[1], t[3]],
    [t[0], t[3]],
    [t[1], t[2]],
  ];
}

// INIT
function init() {
  for (let g in state.groups) {
    if (!state.matches[g]) {
      state.matches[g] = pair(state.groups[g]).map((m, i) => ({
        home: m[0],
        away: m[1],
        hs: "",
        as: "",
        date: `2026-06-${10 + i}`,
      }));
    }
  }
}

// GROUPS UI
function renderGroups() {
  init();
  let html = "";

  for (let g in state.groups) {
    html += `<div class="card"><h2>Group ${g}</h2>`;

    state.matches[g].forEach((m, i) => {
      html += `
<div class="match">
<div class="team"><img class="flag" src="${getFlag(m.home)}">${m.home}</div>

<div class="score-box">
<input type="number" min="0" inputmode="numeric" lang="en"
value="${m.hs}" ${state.locked ? "disabled" : ""}
data-g="${g}" data-i="${i}" data-s="hs">

<span>-</span>

<input type="number" min="0" inputmode="numeric" lang="en"
value="${m.as}" ${state.locked ? "disabled" : ""}
data-g="${g}" data-i="${i}" data-s="as">
</div>

<div class="team">${m.away}<img class="flag" src="${getFlag(m.away)}"></div>
</div>

<div class="date">${m.date}</div>
`;
    });

    html += "</div>";
  }

  document.getElementById("groups").innerHTML = html;

  // INPUT CONTROL
  document.querySelectorAll("#groups input").forEach((inp) => {
    inp.oninput = (e) => {
      let val = parseInt(e.target.value) || 0;
      if (val < 0) val = 0;
      e.target.value = val;

      let { g, i, s } = e.target.dataset;
      state.matches[g][i][s] = val;
      save();
    };
  });
}

// CALC
function calc() {
  let tables = {};

  for (let g in state.groups) {
    let teams = state.groups[g].map((t) => ({
      team: t,
      pts: 0,
      gd: 0,
      gf: 0,
      ga: 0,
    }));

    state.matches[g].forEach((m) => {
      if (m.hs === "" || m.as === "") return;

      let h = teams.find((t) => t.team === m.home);
      let a = teams.find((t) => t.team === m.away);

      let hs = +m.hs,
        as = +m.as;

      h.gf += hs;
      h.ga += as;
      a.gf += as;
      a.ga += hs;

      h.gd = h.gf - h.ga;
      a.gd = a.gf - a.ga;

      if (hs > as) h.pts += 3;
      else if (as > hs) a.pts += 3;
      else {
        h.pts++;
        a.pts++;
      }
    });

    teams.sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf);
    tables[g] = teams;
  }

  state.tables = tables;
}

// FINISH GROUPS
function finishGroups() {
  for (let g in state.matches) {
    for (let m of state.matches[g]) {
      if (m.hs === "" || m.as === "") {
        alert("Enter all scores!");
        return;
      }
    }
  }

  calc();

  let { A, B, C, D } = state.tables;

  state.knockout.quarter = [
    {
      home: A[0].team,
      away: B[1].team,
      hs: "",
      as: "",
      date: "2026-07-01",
    },
    {
      home: B[0].team,
      away: A[1].team,
      hs: "",
      as: "",
      date: "2026-07-02",
    },
    {
      home: C[0].team,
      away: D[1].team,
      hs: "",
      as: "",
      date: "2026-07-03",
    },
    {
      home: D[0].team,
      away: C[1].team,
      hs: "",
      as: "",
      date: "2026-07-04",
    },
  ];

  state.locked = true;
  save();
  render();
}

// SEMI
function generateSemi() {
  let w = state.knockout.quarter.map((m) => (m.hs > m.as ? m.home : m.away));

  state.knockout.semi = [
    { home: w[0], away: w[1], hs: "", as: "", date: "2026-07-08" },
    { home: w[2], away: w[3], hs: "", as: "", date: "2026-07-09" },
  ];
}

// FINAL
function generateFinal() {
  let w = state.knockout.semi.map((m) => (m.hs > m.as ? m.home : m.away));

  state.knockout.final = [
    { home: w[0], away: w[1], hs: "", as: "", date: "2026-07-12" },
  ];
}

// KO UI
function renderKO() {
  let html = `<h2 class="section-title">Knockout Stage</h2>`;

  const draw = (m, i, r) => {
    let isLocked = false;
    if (r === "quarter" && state.knockout.semi.length > 0) isLocked = true;
    if (r === "semi" && state.knockout.final.length > 0) isLocked = true;
    if (r === "final" && state.champion) isLocked = true;

    return `
      <div class="card match">
        <div class="team"><img class="flag" src="${getFlag(m.home)}">${m.home}</div>
        <div class="score-box">
          <input type="number" min="0" inputmode="numeric" lang="en"
            value="${m.hs}" data-r="${r}" data-i="${i}" data-s="hs" 
            ${isLocked ? "disabled" : ""}>
          <span>-</span>
          <input type="number" min="0" inputmode="numeric" lang="en"
            value="${m.as}" data-r="${r}" data-i="${i}" data-s="as" 
            ${isLocked ? "disabled" : ""}>
        </div>
        <div class="team">${m.away}<img class="flag" src="${getFlag(m.away)}"></div>
      </div>
      <div class="date">${m.date}</div>
    `;
  };

  html += "<h3>Quarter Finals</h3>";
  state.knockout.quarter.forEach((m, i) => (html += draw(m, i, "quarter")));

  if (state.knockout.semi.length) {
    html += "<h3>Semi Finals</h3>";
    state.knockout.semi.forEach((m, i) => (html += draw(m, i, "semi")));
  }

  if (state.knockout.final.length) {
    html += "<h3>Final</h3>";
    state.knockout.final.forEach((m, i) => (html += draw(m, i, "final")));
  }

  document.getElementById("knockout").innerHTML = html;

  document.querySelectorAll("#knockout input").forEach((inp) => {
    inp.oninput = (e) => {
      let val = e.target.value === "" ? "" : parseInt(e.target.value);
      if (val < 0) val = 0;

      let { r, i, s } = e.target.dataset;
      state.knockout[r][i][s] = val;

      if (
        state.knockout.quarter.every((m) => m.hs !== "" && m.as !== "") &&
        !state.knockout.semi.length
      ) {
        generateSemi();
        save();
        render();
      }

      if (
        state.knockout.semi.length &&
        state.knockout.semi.every((m) => m.hs !== "" && m.as !== "") &&
        !state.knockout.final.length
      ) {
        generateFinal();
        save();
        render();
      }

      if (
        state.knockout.final.length &&
        state.knockout.final[0].hs !== "" &&
        state.knockout.final[0].as !== ""
      ) {
        let f = state.knockout.final[0];

        if (f.hs !== f.as) {
          state.champion = f.hs > f.as ? f.home : f.away;
          save();
          render();
        }
      }
    };
  });
}

// CHAMPION
function showChampion() {
  document.getElementById("champion").innerHTML = state.champion
    ? `🏆 Champion: ${state.champion}`
    : "";
}

// RESET
function resetAll() {
  if (confirm("Reset tournament?")) {
    localStorage.clear();
    location.reload();
  }
}

// RENDER
function render() {
  renderGroups();
  if (state.knockout.quarter.length) renderKO();
  showChampion();
}

render();
