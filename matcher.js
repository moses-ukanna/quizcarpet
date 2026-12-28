// Checks typed answers on Hard. Forgives small typos, missing filler words, and "14th" vs "fourteen".
const Matcher = (() => {
  const UNITS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  const ORDINALS = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, tenth: 10, thirteenth: 13, fourteenth: 14, fifteenth: 15, sixteenth: 16, nineteenth: 19 };
  const STOP = new Set("a an the of to in for is are was were be and or it its they them their that this by with on at from as so because there who our we my i into says states".split(" "));
  // Words that turn a right answer into a different one.
  const GUARD = ["vice", "west", "anti", "theodore", "teddy"];
  // Short forms of the official answers. A number after one says which answer it stands for.
  const ALSO = {
    15: ["checks balances"], 20: ["make law", "pass law", "budget"], 26: ["public opinion"], 28: ["equal representation"],
    33: ["people district"], 35: ["population"], 47: ["advises"], 49: ["elects president"], 56: ["independent"],
    63: ["18 vote", "women vote", "no poll tax"], 67: ["obey law", "loyal us"], 68: ["born us", "naturalization"],
    83: ["Madison", "Hamilton", "Jay"], 85: ["library", "postmaster"], 87: ["Louisiana Purchase"], 94: ["Gettysburg Address", "Emancipation Proclamation"],
    99: ["Anthony", "Stanton", "Truth", "Tubman", "Mott", "Stone"], 101: ["Germany attacked ships"], 103: ["economic recession"],
    104: ["1929"], 105: ["FDR"], 107: ["interstate"], 110: ["communism"], 111: ["communism"], 112: ["racial discrimination"], 114: ["Kuwait"],
    115: ["terrorist attack"], 118: ["car", "moon landing"], 119: ["Washington"], 120: ["New Jersey", "Hudson River"], 121: ["13 colonies"], 122: ["50 states"],
    125: ["birthday", "independence Britain"], 126: [["New Year", 0], ["MLK Day", 1], ["July 4", 4], ["Thanksgiving", 8], ["Christmas", 9]], 127: ["soldiers died"], 128: ["veterans served", "people served military"]
  };

  function words(text) {
    let s = text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, "")
      .replace(/\b([a-z])\.(?=[a-z]\b)/g, "$1").replace(/[^a-z0-9]+/g, " ")
      .replace(/\bunited states( of america)?\b|\busa\b|\bu s\b|\bamerica\b/g, "us")
      .replace(/\bhundred and\b/g, "hundred").replace(/\b(ww|world war) ?(ii|2|two)\b/g, "world war 2").replace(/\b(ww|world war) ?(i|1|one)\b/g, "world war 1").trim();
    const raw = s ? s.split(" ") : [], out = [];
    for (let i = 0; i < raw.length; i++) {
      if (raw[i] in UNITS || raw[i] in TENS) {
        let n = 0;
        for (; i < raw.length; i++) {
          if (raw[i] in UNITS) n += UNITS[raw[i]];
          else if (raw[i] in TENS) n += TENS[raw[i]];
          else if (raw[i] === "hundred") n *= 100;
          else break;
        }
        i--;
        out.push(String(n));
      } else if (raw[i] in ORDINALS) out.push(String(ORDINALS[raw[i]]));
      else out.push(raw[i].replace(/^(\d+)(st|nd|rd|th)$/, "$1"));
    }
    return out;
  }
  function tokens(text) {
    let t = [...new Set(words(text).filter(w => !STOP.has(w)).map(w => w.length > 3 && !/\d/.test(w) ? w.replace(/s$/, "") : w))];
    if (t.length > 1) t = t.filter(w => w !== "us");
    if (t.some(w => /^\d+$/.test(w))) t = t.filter(w => w !== "year" && w !== "amendment");
    return t;
  }
  function distance(a, b) {
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      row = next;
    }
    return row[b.length];
  }
  const same = (want, got) => want === got ||
    (!/\d/.test(want + got) && want.length >= 5 && got.length >= 4 && distance(want, got) <= (want.length >= 8 ? 2 : 1));

  function score(typed, answer) {
    const want = tokens(answer), got = tokens(typed);
    if (!want.length || !got.length) return 0;
    if (GUARD.some(g => got.includes(g) !== want.includes(g))) return 0;
    return want.filter(w => got.some(g => same(w, g))).length / want.length;
  }
  const passes = (typed, answer) => score(typed, answer) >= (tokens(answer).length <= 3 ? 1 : 0.6);

  // The official wording puts optional words in brackets, so try it with and without them.
  const variants = b => [b.replace(/\s*\[.*\]/, "")].flatMap(a => [a, a.replace(/[()]/g, ""), a.replace(/\s*\([^)]*\)\s*/g, " ")]);

  // Which official answers does one typed line match?
  function hits(q, typed) {
    if (q.wrong.some(w => tokens(w).join(" ") === tokens(typed).join(" "))) return [];
    const list = q.accepted.map((a, i) => variants(a).some(v => passes(typed, v)) ? i : -1).filter(i => i >= 0);
    if (list.length) return list;
    const extra = (ALSO[q.n] || []).map(a => [].concat(a)).find(([a]) => passes(typed, a));
    return extra ? [extra[1] ?? extra[0]] : [];
  }
  // True when every line matches, and no answer is used twice.
  function check(q, lines) {
    const all = lines.map(l => hits(q, l));
    const place = (i, used) => i === all.length || all[i].some(h => !used.includes(h) && place(i + 1, [...used, h]));
    return place(0, []);
  }
  return { check, hits };
})();
if (typeof module !== "undefined") module.exports = Matcher;
