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
const app = document.getElementById("app");
const EXAM = { size: 20, pass: 12 };
let mode = "practice", run = null, view = null;

// Saved on this device only: unfinished practice, one per level. Exams are never saved.
let saved = {};
try { saved = JSON.parse(localStorage.getItem("quizcarpet")) || {}; } catch { }
const keep = () => { try { localStorage.setItem("quizcarpet", JSON.stringify(saved)); } catch { } };

const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const $ = s => app.querySelector(s), $$ = s => [...app.querySelectorAll(s)];
const NUM = ["", "one", "two", "three", "four", "five"];

// Draws the carpet. knots: one entry per question, "right", "missed", "answered" (exam, not marked yet) or undefined.
const DYES = ["#ffb81c", "#c41e4a", "#ff9dbb", "#0b7a75", "#ffffff", "#2a1f73"];
function carpet(knots, rows, isNew = false) {
  const cols = Math.ceil(knots.length / rows), midC = (cols - 1) / 2, midR = (rows - 1) / 2;
  let out = "";
  knots.forEach((k, i) => {
    const c = Math.floor(i / rows), y = i % rows, x = c + 1;
    const ring = Math.round(Math.abs(Math.abs(c - midC) % 6 - 3) + Math.abs(y - midR));
    const a = DYES[ring % 6], b = DYES[(ring + 2) % 6];
    if (k === "answered") out += `<rect x="${x + .04}" y="${y + .04}" width=".92" height=".92" fill="#ff9dbb"/>`;
    else if (!k) out += `<rect x="${x + .04}" y="${y + .04}" width=".92" height=".92" fill="#1d1552"/>`;
    else if (k === "missed") out += `<g><rect x="${x + .04}" y="${y + .04}" width=".92" height=".92" fill="#1d1552"/><path d="M${x + .28} ${y + .28}l.44 .44m0-.44l-.44 .44" stroke="#fff" stroke-width=".12"/></g>`;
    else out += `<g${isNew && !knots[i + 1] ? ' class="new"' : ""}><rect x="${x}" y="${y}" width="1.01" height="1.01" fill="${a}"/><path d="M${x + .5} ${y + .08}l.42 .42-.42 .42-.42-.42z" fill="${b}"/></g>`;
  });
  let fringe = "";
  for (let y = .125; y < rows; y += .25) fringe += `M.25 ${y}H1M${cols + 1} ${y}h.75`;
  return `<svg class="carpet" viewBox="0 0 ${cols + 2} ${rows}" aria-hidden="true"><rect x="1" width="${cols}" height="${rows}" fill="#1d1552"/><path d="${fringe}" stroke="#fff" stroke-width=".09"/>${out}</svg>`;
}
const knots = () => run.list.map((n, i) => i >= run.at ? undefined : run.exam && run.at < run.list.length ? "answered" : run.missed.includes(n) ? "missed" : "right");
const strip = isNew => carpet(knots(), run.list.length > 40 ? 4 : run.list.length > 9 ? 2 : 1, isNew);
const page = name => { document.body.dataset.page = name; document.documentElement.dataset.page = name; };
function show(html) { app.innerHTML = html; scrollTo(0, 0); app.focus({ preventScroll: true }); }

function home() {
  view = "home"; run = null; page("home");
  const block = ([k, l]) => {
    const old = mode === "practice" && saved[k + 128];
    return `<button class="level ${k}" data-level="${k}"><b>${l.name}</b><span>${old ? `Continue at question ${old.at + 1} of ${old.list.length}` : l.about}</span></button>` +
      (old ? `<button class="link" data-again="${k}">Start ${l.name} again</button>` : "");
  };
  const tab = (m, text) => `<button role="radio" aria-checked="${mode === m}" data-mode="${m}">${text}</button>`;
  show(`${carpet(Array(96).fill("right"), 6)}
    <h1>Quizcarpet</h1>
    <p class="lead">Practice for the U.S. civics test. Every right answer weaves a knot. Finish the carpet.</p>
    <div class="length" role="radiogroup" aria-label="Practice or exam">${tab("practice", "Practice")}${tab("exam", "Exam")}</div>
    <p class="about">${mode === "exam" ? `${EXAM.size} random questions, different every time. Get ${EXAM.pass} right to pass. You see your marks at the end.` : "All 128 questions. Stop any time, your place is saved on this device."}</p>
    ${Object.entries(LEVELS).map(block).join("")}`);
}

function start(level, list, review = false) {
  const exam = mode === "exam" && !review;
  run = { level, exam, review, list: shuffle(list || ALL).slice(0, exam ? EXAM.size : undefined), at: 0, missed: [], given: {} };
  store(); ask();
}
function store() {
  if (run.review || run.exam) return;
  if (run.at >= run.list.length) delete saved[run.level + 128]; else saved[run.level + 128] = run;
  keep();
}

let q, picked, done;
function ask() {
  view = "ask"; done = false; picked = []; page(run.level);
  q = BANK[run.list[run.at]];
  let body, hint = "";
  if (q.kind === "local") {
    hint = `<p class="hint">The answer depends on where you live. Say it out loud, then check.</p>`;
    body = `<div class="write"><button class="go" data-do="look">Show me where to check</button></div>`;
  } else if (run.level === "hard") {
    if (q.pick > 1) hint = `<p class="hint">Type ${NUM[q.pick]} answers.</p>`;
    body = `<form class="write">${Array.from({ length: q.pick }, (_, i) => `<label>${q.pick > 1 ? `Answer ${i + 1}` : "Your answer"}<input type="text" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="${i + 1 < q.pick ? "next" : "done"}"></label>`).join("")}<button class="go">${run.exam ? "Next question" : "Check answer"}</button><button type="button" class="link" data-do="unknown">I don’t know</button></form>`;
  } else {
    if (q.pick > 1) hint = `<p class="hint">Choose ${NUM[q.pick]}.</p>`;
    const options = shuffle([...shuffle(q.right).slice(0, q.pick).map(t => [t, 1]), ...shuffle(q.wrong).slice(0, LEVELS[run.level].wrong).map(t => [t, 0])]);
    body = `<div>${options.map(([t, ok]) => `<button class="row" aria-pressed="false" data-ok="${ok}"><span>${esc(t)}</span><span class="state"></span></button>`).join("")}</div>${run.exam ? `<button class="go" data-do="submit" disabled>Next question</button>` : ""}`;
  }
  show(`<div class="top"><span>${LEVELS[run.level].name}${run.exam ? " exam" : ""}, ${run.exam ? "" : "question "}${run.at + 1} of ${run.list.length}</span><button class="link" data-do="home">${run.exam ? "End exam" : run.review ? "Stop" : "Save and stop"}</button></div>
    <div id="strip">${strip()}</div>
    <h1 class="question">${esc(q.q)}</h1>${hint}${body}
    <div id="after" aria-live="polite"></div>`);
  if (run.level === "hard" && q.kind !== "local" && matchMedia("(hover: hover)").matches) $("input").focus();
}

function mark(ok) {
  run.missed = run.missed.filter(n => n !== q.n);
  if (!ok) run.missed.push(q.n);
}
// Exam answers are kept quiet until the results page.
function record(ok, given) { done = true; mark(ok); run.given[q.n] = given; run.at++; next(); }
function finish(ok, { typed = false } = {}) {
  done = true; mark(ok);
  run.at++; store();
  $("#strip").innerHTML = strip(true);
  const many = q.accepted.length > 1;
  const office = q.kind === "official" ? `<p>Checked ${CHECKED}. <a href="https://www.uscis.gov/citizenship/testupdates" target="_blank" rel="noopener">See the current answer on uscis.gov</a></p>` : "";
  const paint = good => {
    $("#after").innerHTML = `<div class="result ${good ? "" : "bad"} ${q.accepted.length > 8 ? "many" : ""}"><h2>${good ? "Correct" : typed ? "Not a match" : "Wrong"}</h2>
      <p>${many ? "Accepted answers:" : "Accepted answer:"}</p><ul>${q.accepted.map(a => `<li>${esc(a)}</li>`).join("")}</ul>${office}
      ${typed ? `<button class="link" data-do="flip">${good ? "Count it as wrong" : "I was right, count it"}</button>` : ""}</div>${nextButton()}`;
  };
  finish.flip = () => { ok = !ok; mark(ok); store(); $("#strip").innerHTML = strip(); paint(ok); };
  paint(ok);
  $("#after").scrollIntoView({ block: "nearest" });
  $("[data-do=next]").focus({ preventScroll: true });
}
const nextButton = () => `<button class="go" data-do="next">${run.at < run.list.length ? "Next question" : "See your result"}</button>`;

function choose(row) {
  if (done) return;
  if (run.exam && !row.classList.contains("on") && picked.length === q.pick) {
    const first = picked.shift();
    first.classList.remove("on"); first.setAttribute("aria-pressed", false);
  }
  const on = row.classList.toggle("on");
  row.setAttribute("aria-pressed", on);
  picked = on ? [...picked, row] : picked.filter(r => r !== row);
  if (run.exam) { $("[data-do=submit]").disabled = picked.length < q.pick; return; }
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
  const total = run.list.length, right = total - run.missed.length;
  const pass = run.exam ? right >= EXAM.pass : right / total >= .6;
  const item = n => {
    const m = BANK[n], given = run.given?.[n];
    return `<div class="missed"><b>${esc(m.q)}</b>${given ? `<p>You said: ${esc(given)}</p>` : ""}<p>${m.kind === "local" ? "Depends on where you live." : `${m.accepted.length > 1 ? "Accepted answers" : "Accepted answer"}: ${esc(m.accepted.slice(0, Math.max(3, m.pick)).join("; "))}`}</p>${run.exam && run.level === "hard" && given ? `<button class="link" data-count="${n}">I was right, count it</button>` : ""}</div>`;
  };
  const line = run.exam ? `The pass mark is ${EXAM.pass} out of ${EXAM.size}.` : "The real test needs 12 right out of 20, which is 60%.";
  show(`${carpet(knots(), total > 40 ? 8 : total > 9 ? 4 : 1)}
    <p class="score">${right}/${total}</p><p class="verdict">${right === total ? "A perfect carpet" : pass ? (run.exam ? "You passed the exam" : "You passed") : "Not a pass yet"}</p>
    <p class="lead">${line} You got ${Math.round(right / total * 100)}% on ${LEVELS[run.level].name}.</p>
    ${run.exam ? `<button class="go" data-do="another">Take another exam</button>` : ""}
    ${run.missed.length ? `<section class="review"><h2>Questions to review (${run.missed.length})</h2>${run.missed.map(item).join("")}</section>
    <button class="go" data-do="retry">Practice these ${run.missed.length}</button>` : ""}
    <button class="go plain" data-do="home">Choose a level</button>`);
}

app.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.mode) {
    mode = d.mode;
    const y = scrollY; home(); scrollTo(0, y);
    $(`[data-mode=${mode}]`).focus({ preventScroll: true });
  } else if (d.count) {
    run.missed = run.missed.filter(n => n !== +d.count);
    results();
  } else if (d.level) {
    run = mode === "practice" ? saved[d.level + 128] : null;
    run ? ask() : start(d.level);
  } else if (d.again) {
    start(d.again);
  } else if (d.ok) choose(b);
  else ({
    home, next, look, another: () => start(run.level),
    submit: () => record(picked.every(r => r.dataset.ok === "1"), picked.map(r => r.firstElementChild.textContent).join("; ")),
    retry: () => start(run.level, run.missed, true), flip: () => finish.flip(), had: () => selfMark(true), hadnot: () => selfMark(false),
    unknown: () => { if (run.exam) return record(false, ""); lock(); finish(false); }
  })[d.do]?.();
});
const lock = () => $$(".write input").forEach(i => i.disabled = true) || $$(".write button").forEach(b => b.remove());
app.addEventListener("submit", e => {
  e.preventDefault();
  if (done) return;
  const fields = $$(".write input"), empty = fields.find(i => !i.value.trim());
  if (empty) return empty.focus();
  const lines = fields.map(i => i.value);
  if (run.exam) return record(Matcher.check(q, lines), lines.join("; "));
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
