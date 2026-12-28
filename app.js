const LEVELS = {
  easy: { name: "Easy", about: "Pick from 3 choices.", wrong: 2 },
  medium: { name: "Medium", about: "Pick from 5 choices.", wrong: 4 },
  hard: { name: "Hard", about: "No choices. Type the answer.", wrong: 0 }
};
const LOCAL = {
  23: ["https://www.senate.gov/senators/senators-contact.htm", "Find your senators on senate.gov"],
  29: ["https://www.house.gov/representatives/find-your-representative", "Find your representative on house.gov"],
  61: ["https://www.usa.gov/state-governor", "Find your governor on usa.gov"]
};
const CAPITALS = "Alabama:Montgomery|Alaska:Juneau|Arizona:Phoenix|Arkansas:Little Rock|California:Sacramento|Colorado:Denver|Connecticut:Hartford|Delaware:Dover|Florida:Tallahassee|Georgia:Atlanta|Hawaii:Honolulu|Idaho:Boise|Illinois:Springfield|Indiana:Indianapolis|Iowa:Des Moines|Kansas:Topeka|Kentucky:Frankfort|Louisiana:Baton Rouge|Maine:Augusta|Maryland:Annapolis|Massachusetts:Boston|Michigan:Lansing|Minnesota:Saint Paul|Mississippi:Jackson|Missouri:Jefferson City|Montana:Helena|Nebraska:Lincoln|Nevada:Carson City|New Hampshire:Concord|New Jersey:Trenton|New Mexico:Santa Fe|New York:Albany|North Carolina:Raleigh|North Dakota:Bismarck|Ohio:Columbus|Oklahoma:Oklahoma City|Oregon:Salem|Pennsylvania:Harrisburg|Rhode Island:Providence|South Carolina:Columbia|South Dakota:Pierre|Tennessee:Nashville|Texas:Austin|Utah:Salt Lake City|Vermont:Montpelier|Virginia:Richmond|Washington:Olympia|West Virginia:Charleston|Wisconsin:Madison|Wyoming:Cheyenne".split("|").map(s => s.split(":"));

const BANK = Object.fromEntries(QUESTIONS.map(q => [q.n, { ...q, ...(OFFICIALS[q.n] || {}) }]));
const ALL = QUESTIONS.map(q => q.n);
const app = document.getElementById("app"), marks = document.getElementById("marks");
let level = "easy", size = 128, run = null, view = null;

// Saved on this device only: unfinished runs, one per level and length.
let saved = {};
try { saved = JSON.parse(localStorage.getItem("civics128")) || {}; } catch { }
const keep = () => { try { localStorage.setItem("civics128", JSON.stringify(saved)); } catch { } };
const slot = () => level + size;

const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const $ = s => app.querySelector(s), $$ = s => [...app.querySelectorAll(s)];
const NUM = ["", "one", "two", "three", "four", "five"];

function drawMarks(done, total) {
  const n = 24, full = total ? Math.floor(done / total * n) : n;
  marks.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < full ? "" : "todo"}"></i>`).join("");
}
function show(html) { app.innerHTML = html; scrollTo(0, 0); app.focus({ preventScroll: true }); }

function home() {
  view = "home"; run = null;
  drawMarks(0, 0);
  const row = (group, value, title, about, on, state = "") =>
    `<button class="row ${on ? "on" : ""}" role="radio" aria-checked="${on}" data-${group}="${value}"><span class="oval"></span><span><b>${title}</b><small>${about}</small></span><span class="state">${state}</span></button>`;
  const progress = l => { const r = saved[l + size]; return r ? `${r.at} of ${r.list.length}` : ""; };
  const old = saved[slot()];
  show(`<h1>Practice for the U.S. civics test</h1>
    <p class="lead">All 128 questions from the 2025 test, at every level. Fill in an oval to choose.</p>
    <section class="contest"><div class="head"><h2 id="l1">Level</h2></div><div role="radiogroup" aria-labelledby="l1">
      ${Object.entries(LEVELS).map(([k, l]) => row("level", k, l.name, l.about, k === level, progress(k))).join("")}</div></section>
    <section class="contest"><div class="head"><h2 id="l2">Length</h2></div><div role="radiogroup" aria-labelledby="l2">
      ${row("size", 128, "All 128 questions", "Stop any time. Your place is saved on this device.", size === 128)}
      ${row("size", 20, "20 questions", "A random 20, as many as the real test can ask.", size === 20)}</div></section>
    ${old ? `<button class="go" data-do="resume">Continue at question ${old.at + 1}</button><button class="go plain" data-do="start">Start again</button>`
      : `<button class="go" data-do="start">Start ${LEVELS[level].name.toLowerCase()} quiz</button>`}`);
}

function start(list, review = false) {
  run = { level, size, review, list: shuffle(list || ALL).slice(0, list ? list.length : size), at: 0, missed: [] };
  store(); ask();
}
function store() {
  if (run.review) return;
  if (run.at >= run.list.length) delete saved[run.level + run.size]; else saved[run.level + run.size] = run;
  keep();
}

let q, picked, done;
function ask() {
  view = "ask"; done = false; picked = [];
  q = BANK[run.list[run.at]];
  drawMarks(run.at, run.list.length);
  let body, hint = "";
  if (q.kind === "local") {
    hint = `<p class="hint">The answer depends on where you live. Say it out loud, then check.</p>`;
    body = `<div class="write"><button class="go" data-do="look">Show me where to check</button></div>`;
  } else if (run.level === "hard") {
    if (q.pick > 1) hint = `<p class="hint">Type ${NUM[q.pick]} answers.</p>`;
    body = `<form class="write">${Array.from({ length: q.pick }, (_, i) => `<label>${q.pick > 1 ? `Answer ${i + 1}` : "Your answer"}<input type="text" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="${i + 1 < q.pick ? "next" : "done"}"></label>`).join("")}<button class="go">Check answer</button><button type="button" class="link" data-do="unknown">I don’t know</button></form>`;
  } else {
    if (q.pick > 1) hint = `<p class="hint">Choose ${NUM[q.pick]}.</p>`;
    const options = shuffle([...shuffle(q.right).slice(0, q.pick).map(t => [t, 1]), ...shuffle(q.wrong).slice(0, LEVELS[run.level].wrong).map(t => [t, 0])]);
    body = `<div>${options.map(([t, ok]) => `<button class="row" aria-pressed="false" data-ok="${ok}"><span class="oval"></span><span>${esc(t)}</span><span class="state"></span></button>`).join("")}</div>`;
  }
  show(`<div class="top"><span>${LEVELS[run.level].name}, question ${run.at + 1} of ${run.list.length}</span><button class="link" data-do="home">${run.review ? "Stop" : "Save and stop"}</button></div>
    <section class="contest"><div class="head"><h1 class="question" style="max-width:none">${esc(q.q)}</h1>${hint}</div>${body}</section>
    <div id="after" aria-live="polite"></div>`);
  if (run.level === "hard" && q.kind !== "local" && matchMedia("(hover: hover)").matches) $("input").focus();
}

function mark(ok) {
  run.missed = run.missed.filter(n => n !== q.n);
  if (!ok) run.missed.push(q.n);
}
function finish(ok, { typed = false } = {}) {
  done = true; mark(ok);
  run.at++; store();
  drawMarks(run.at, run.list.length);
  const many = q.accepted.length > 1;
  const office = q.kind === "official" ? `<p>Checked ${CHECKED}. <a href="https://www.uscis.gov/citizenship/testupdates" target="_blank" rel="noopener">See the current answer on uscis.gov</a></p>` : "";
  const paint = good => {
    $("#after").innerHTML = `<div class="result ${good ? "" : "bad"} ${q.accepted.length > 8 ? "many" : ""}"><h2>${good ? "Correct" : typed ? "Not a match" : "Wrong"}</h2>
      <p>${many ? "Accepted answers:" : "Accepted answer:"}</p><ul>${q.accepted.map(a => `<li>${esc(a)}</li>`).join("")}</ul>${office}
      ${typed ? `<button class="link" data-do="flip">${good ? "Count it as wrong" : "I was right, count it"}</button>` : ""}</div>${nextButton()}`;
  };
  finish.flip = () => { ok = !ok; mark(ok); store(); paint(ok); };
  paint(ok);
  $("#after").scrollIntoView({ block: "nearest" });
  $("[data-do=next]").focus({ preventScroll: true });
}
const nextButton = () => `<button class="go" data-do="next">${run.at < run.list.length ? "Next question" : "See your result"}</button>`;

function choose(row) {
  if (done) return;
  const on = row.classList.toggle("on");
  row.setAttribute("aria-pressed", on);
  picked = on ? [...picked, row] : picked.filter(r => r !== row);
  if (picked.length < q.pick) return;
  $$(".row").forEach(r => {
    const good = r.dataset.ok === "1", mine = picked.includes(r);
    r.disabled = true;
    if (good) { r.classList.add("right", "on"); r.querySelector(".state").textContent = "Correct"; }
    else if (mine) { r.classList.add("wrong"); r.querySelector(".state").textContent = "Wrong"; }
  });
  finish(picked.every(r => r.dataset.ok === "1"));
}

function look() {
  const link = LOCAL[q.n];
  const body = link ? `<p><a href="${link[0]}" target="_blank" rel="noopener">${link[1]}</a></p>`
    : `<label>Your state<select id="state"><option value="">Choose a state</option>${CAPITALS.map(([s]) => `<option>${s}</option>`).join("")}</select></label><p id="capital" aria-live="polite"></p>`;
  $(".write").remove();
  $("#after").innerHTML = `<div class="result look"><h2>Check your answer</h2><div class="${link ? "" : "write"}" style="padding:0">${body}</div><p>${esc(q.note)}</p></div>
    <button class="go" data-do="had">I got it right</button><button class="go plain" data-do="hadnot">I got it wrong</button>`;
}
function selfMark(ok) { mark(ok); run.at++; store(); next(); }
function next() { run.at < run.list.length ? ask() : results(); }

function results() {
  view = "results";
  const total = run.list.length, right = total - run.missed.length, pass = right / total >= .6;
  drawMarks(1, 1);
  show(`<div class="sticker ${pass ? "" : "no"}"><strong>${right}/${total}</strong><span>${pass ? "I know my civics" : "Keep practicing"}</span></div>
    <p class="lead">${pass ? "That is a passing score." : "Not a passing score yet."} The real test needs 12 right out of 20, which is 60%. You got ${Math.round(right / total * 100)}% on ${LEVELS[run.level].name}.</p>
    ${run.missed.length ? `<section class="contest"><div class="head"><h2>Questions to review (${run.missed.length})</h2></div>${run.missed.map(n => { const m = BANK[n]; return `<div class="missed"><b>${esc(m.q)}</b><p>${m.kind === "local" ? "Depends on where you live." : esc(m.accepted.slice(0, Math.max(3, m.pick)).join("; "))}</p></div>`; }).join("")}</section>
    <button class="go" data-do="retry">Practice these ${run.missed.length} again</button>` : ""}
    <button class="go ${run.missed.length ? "plain" : ""}" data-do="home">Choose a level</button>`);
}

app.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.level || d.size) {
    if (d.level) level = d.level; else size = +d.size;
    const y = scrollY; home(); scrollTo(0, y);
    $(d.level ? `[data-level=${level}]` : `[data-size="${size}"]`).focus({ preventScroll: true });
  } else if (d.ok) choose(b);
  else ({
    start: () => start(), resume: () => { run = saved[slot()]; ask(); }, home, next, look,
    retry: () => start(run.missed, true), flip: () => finish.flip(), had: () => selfMark(true), hadnot: () => selfMark(false),
    unknown: () => { lock(); finish(false); }
  })[d.do]?.();
});
const lock = () => $$(".write input").forEach(i => i.disabled = true) || $$(".write button").forEach(b => b.remove());
app.addEventListener("submit", e => {
  e.preventDefault();
  if (done) return;
  const fields = $$(".write input"), empty = fields.find(i => !i.value.trim());
  if (empty) return empty.focus();
  const lines = fields.map(i => i.value);
  lock(); finish(Matcher.check(q, lines), { typed: true });
});
app.addEventListener("change", e => {
  if (e.target.id !== "state") return;
  const c = CAPITALS.find(([s]) => s === e.target.value);
  $("#capital").textContent = c ? `The capital of ${c[0]} is ${c[1]}.` : "";
});
document.addEventListener("keydown", e => {
  if (view === "ask" && !done && /^[1-9]$/.test(e.key) && !e.target.matches("input, select")) $$(".row")[e.key - 1]?.click();
});
home();
