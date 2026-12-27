// Plays whole runs with no engine. node tools/bots.mjs [games] [winter]
import * as S from '../src/sim.js';
import { STALLS, N, RIVERS, W, H } from '../src/data.js';
const argv = globalThis.process?.argv || ['', ''], G = +(argv[2] || 30), WIN = +(argv[3] || 0);
const LIMIT = +(globalThis.process?.env?.LIMIT || 11.6);
const value = (s, plan) => { // look one day ahead
  const f = S.forecast(s, 2); let v = f.gold * plan.gold - f.lost * 400;
  for (let i = 0; i < N; i++) { const q = S.stallAt(s, i); if (f.sink[i]) v -= f.sink[i] * (q ? (q.type === 'tower' ? 15 * q.level : STALLS[q.type].cost + 12) : 3); v -= f.crack[i] * 1.5; }
  return v;
};
const spots = (s, type) => { const o = []; for (let i = 0; i < N; i++) if (!S.canPlace(s, type, i)) o.push(i); return o; };
let R = { r: 5 }; const rnd = () => S.rand(R);
const sample = (a, k) => { a = a.slice(); const o = []; while (a.length && o.length < k) o.push(a.splice(Math.floor(rnd() * a.length), 1)[0]); return o; };
const nearStalls = (s, o) => o.filter(i => S.N8[i].some(j => s.at[j]));

function shop(s, plan) {
  for (let guard = 0; guard < 3; guard++) {
    let base = value(s, plan), best = null;
    s.offer.forEach((t, k) => {
      if (!t || S.cost(s, t) > s.gold - plan.keep(s) || !plan.want(s, t)) return;
      const left = 10 - s.day + 1;
      for (const i of [...sample(nearStalls(s, spots(s, t)), 9), ...sample(spots(s, t), 4)]) {
        const c = S.clone(s); if (!S.buy(c, k, i)) continue;
        const v = (value(c, plan) - base) * Math.min(left, 5) * 0.7 - S.cost(s, t) * plan.gold + plan.bonus(s, t, i);
        if (v > 0 && (!best || v > best.v)) best = { v, k, i };
      }
    });
    if (!best) return; S.buy(s, best.k, best.i);
  }
}
const lighten = s => { while (S.stallWeight(s, S.bandstand(s)) + 3.2 > S.holds(s, S.bandstand(s).i) && s.gold >= 25 && S.sledge(s)); };
const live = (s, run, plan) => { const b = S.bandstand(s); if (!b) return; if (run.load[b.i] > S.holds(s, b.i) - 0.5) { if (s.blocks && s.crack[b.i]) S.patch(s, b.i); else if (s.gold >= 25) S.sledge(s); } for (let i = 0; i < N; i++) if ((s.crack[i] >= 1 || S.stallAt(s, i)?.type === 'tower') && s.at[i] && run.load[i] > S.holds(s, i)) { if (s.blocks > 0) S.patch(s, i); else if (plan.site && s.gold >= S.hireCost(s) && s.hires < 9 && !s.hands) S.hire(s); else if (plan.site && s.hands > 0 && plan.quarry(s)) S.patch(s, i); else if (s.hands > 0 && !run.roped.has(i) && s.crack[i] >= 2) S.rope(s, run, i); } };

export const PLANS = {
  fortune: { gold: 1, keep: () => 0, want: (s, t) => s.day < 9 && t !== 'straw', bonus: () => 0,
    morning(s) {
      const goal = S.goldGoal(s) - s.shore, left = 11 - s.day;
      if (s.day <= 8) shop(s, this); lighten(s);
      if (s.day >= 8) while (s.gold > S.hireCost(s) + 25 && s.hands < (s.day - 3)) S.hire(s);
      while (!s.over && s.hands > 1 && (s.gold >= (s.day < 5 ? 45 : 25) || s.day >= 9) && S.sledge(s));
    },
    during(s, run) { live(s, run, this); if (s.day >= 6 && s.gold >= S.sledgeLoad(s) && s.hands) S.sledge(s); if (s.day === 10 && run.t > 19) while (s.gold && !s.over && S.sledge(s)); if (s.day >= 8 && s.gold > S.hireCost(s) + 28 && !s.hands) S.hire(s); } },
  winter: { gold: 0.5, keep: s => s.day > 2 ? 6 : 0, want: (s, t) => !STALLS[t].fire && t !== 'elephant' && t !== 'bridge',
    bonus: (s, t, i) => t === 'carver' ? 22 + 14 * S.N4[i].filter(j => S.stallAt(s, j)?.type === 'tower').length : t === 'straw' ? 30 * S.N4[i].filter(j => S.stallAt(s, j)?.type === 'tower').length - 5 : t === 'hut' ? 8 * S.N8[i].filter(j => s.water[j]).length : 0,
    pickDemand: (s, d) => d.slice().sort((a, b) => ['quiet', 'court', 'tithe', 'crown', 'moat'].indexOf(a) - ['quiet', 'court', 'tithe', 'crown', 'moat'].indexOf(b))[0],
    quarry(s) { let b = -1, v = 0; for (let i = 0; i < N; i++) if (!S.canSaw(s, i) && !s._site.some(t => t === i || S.N4[t].includes(i)) && !S.N4[i].some(j => s.at[j]) && S.sawYield(s, i) > v) { v = S.sawYield(s, i); b = i; } if (b < 0) return false; S.saw(s, b); return true; },
    site(s) { let b = null; for (const [w, h] of [[3, 2], [2, 3]]) for (let y = 0; y <= H - h; y++) for (let x = 0; x <= W - w; x++) { const t = []; for (let k = 0; k < w * h; k++) t.push(S.idx(x + k % w, y + (k / w | 0))); if (t.some(i => s.at[i] || s.water[i])) continue; const v = t.reduce((a, i) => a + S.holds(s, i), 0) - (t.some(i => S.N4[i].some(j => s.at[j])) ? 6 : 0); if (!b || v > b.v) b = { v, t }; } return b?.t; },
    morning(s) {
      if (!s._site) s._site = this.site(s);
      for (let k = 0; k < 3 && s.day >= 4 && s.gold > 14 && !s.offer.some(t => t === 'straw' || t === 'carver') && Object.values(s.stalls).filter(q => q.type === 'tower' && !S.sheltered(s, q.i)).length > 1; k++) S.reroll(s);
      shop(s, this); lighten(s);
      const site = s._site, target = 4;
      while (s.gold >= S.hireCost(s) + (s.day < 3 ? 6 : 2) && s.hires < (s.day >= 8 ? 9 : 5)) S.hire(s);
      this.catcher(s);
      while (s.hands > 0) {
        const o = []; if (s.day >= 9 && s.blocks > 16) break; for (let i = 0; i < N; i++) if (!S.canSaw(s, i) && !site.some(t => t === i || S.N4[t].includes(i)) && !S.N4[i].some(j => s.at[j])) o.push([S.sawYield(s, i) * 10 + S.N4[i].filter(j => s.water[j]).length, i]);
        if (!o.length || s.blocks > 22) break; o.sort((a, b) => b[0] - a[0]); const gold = S.forecast(s, 1).gold; let cut = -1; for (const [, i] of o.slice(0, 8)) { const c = S.clone(s); S.saw(c, i); if (S.forecast(c, 1).gold >= gold * 0.8) { cut = i; break; } } if (cut < 0) break; S.saw(s, cut);
      }
      if (s.day >= 4 && s.blocks >= 8 && !s.ice.every(v => v > 9)) S.offering(s);
      this.catcher(s); this.shore(s); this.build(s); this.shore(s);
    },
    catcher(s) { if (s.day < 4 || !s.hands || s._catch) return; const c = [...new Set(s._site.flatMap(i => S.N4[i]))].filter(j => !s._site.includes(j) && !s.at[j]).sort((a, b) => S.N4[b].filter(k => s._site.includes(k)).length - S.N4[a].filter(k => s._site.includes(k)).length); if (c.some(j => s.water[j])) { s._catch = 1; return; } if (c[0] != null) { S.saw(s, c[0]); s._catch = 1; } },
    shore(s) { const m = { thaw: 4.5, warm: 2.6, mild: 1.6 }[s.weather[s.day - 1]] || 0.8; for (const q of Object.values(s.stalls)) if (q.type === 'tower') while (s.blocks > 0 && S.stallWeight(s, q) + 1.2 + (S.strawed(s, q.i) ? 0.5 : m) > S.holds(s, q.i) && S.patch(s, q.i)); },
    build(s) { // raise the lowest tower that the ice can bear, and stop at grand enough
      const done = () => { return S.afterThaw(s).grand >= S.grandGoal(s) + 6; };
      const sorted = s._site.slice().sort((a, b) => (S.stallAt(s, a)?.level || 0) - (S.stallAt(s, b)?.level || 0));
      for (const i of sorted) { if (done() && s.blocks < 14) return; if (S.canLay(s, i)) continue; const q = S.stallAt(s, i), w = ((q?.level || 0) + 1) * 1.5 + (q?.rime || 0) + 1.6, carved = S.N4[i].some(j => S.stallAt(s, j)?.type === 'carver') ? 0.6 : 1; let g = 0;
        if ((w + S.RIME * (10 - s.day) * (s.demands.includes('crown') ? 2 : 1)) * carved > LIMIT) continue;
        /* that skips anything too heavy for the last day's ice */ while (w > S.holds(s, i) && s.blocks > (q?.level || 0) + 1 && g++ < 3 && S.patch(s, i)); if (w <= S.holds(s, i)) S.lay(s, i); }
    },
    during(s, run) { live(s, run, this); } },
  floe: { gold: 1, keep: () => 0, want: (s, t) => ['bridge', 'rink', 'carver', 'fiddler', 'hut', 'seer', 'brazier'].includes(t), bonus: () => 3,
    morning(s) {
      const b = S.bandstand(s).i, x0 = Math.max(0, Math.min(W - 3, S.X(b) - 1)), y0 = Math.max(1, Math.min(H - 3, S.Y(b) - (S.Y(b) > 3 ? 1 : 0)));
      const inside = new Set(); for (let y = y0; y < y0 + 2; y++) for (let x = x0; x < x0 + 3; x++) inside.add(S.idx(x, y));
      for (let k = 0; k < 3; k++) if (s.offer[k] && s.gold >= S.cost(s, s.offer[k])) for (const i of inside) if (S.buy(s, k, i)) break;
      if (s.day >= 5) { while (s.gold >= S.hireCost(s) && s.hires < 2) S.hire(s); for (const t of inside) for (const j of S.N4[t]) if (!inside.has(j) && !s.water[j]) { if (s.at[j]) S.pack(s, j); S.saw(s, j); } }
      if (s.day >= 8) for (const t of inside) while (s.blocks > 2 && !s.water[t] && s.ice[t] < 9 && S.patch(s, t)); },
    during(s, run) { live(s, run, this); } },
  random: { morning(s) { for (let k = 0; k < 3; k++) if (s.offer[k]) { const o = spots(s, s.offer[k]); if (o.length) S.buy(s, k, o[Math.floor(rnd() * o.length)]); } if (s.gold > 30) S.sledge(s); lighten(s); }, during() {} },
  packer: { morning(s) { const b = S.bandstand(s).i; for (let k = 0; k < 3; k++) if (s.offer[k]) { const o = spots(s, s.offer[k]).filter(i => !s.water[i]).sort((x, y) => Math.hypot(S.X(x) - S.X(b), S.Y(x) - S.Y(b)) - Math.hypot(S.X(y) - S.X(b), S.Y(y) - S.Y(b))); if (o.length) S.buy(s, k, o[0]); } if (s.gold > 30) S.sledge(s); }, during() {} }, // a beginner: everything it can afford, as near the bandstand as it will go
  idle: { morning(s) { lighten(s); }, during() {} },
};
export function play(seed, river, plan, winter = 0, log) {
  R = { r: seed ^ 0x55 }; const s = S.newGame(seed, river, winter), trace = [], days = [];
  while (!s.over) {
    let dm; while ((dm = S.checkDemand(s))) S.takeDemand(s, plan.pickDemand ? plan.pickDemand(s, dm) : dm[0]);
    plan.morning(s); if (s.over) break;
    const run = S.startDay(s); let n = 0;
    while (!S.dayDone(run) && !s.over) { S.step(s, run, S.DT); if (n++ % 5 === 0) plan.during(s, run); }
    days.push({ day: s.day, shore: s.shore, grand: S.palace(s).grand, after: S.afterThaw(s).grand, goal: S.grandGoal(s) });
    trace.push(`d${s.day} ${s.weather[s.day - 1]} took ${run.taken} purse ${s.gold} shore ${s.shore} grand ${S.palace(s).grand}/${S.grandGoal(s)} blocks ${s.blocks} sunk ${s.stats.sunk} stalls ${Object.values(s.stalls).map(q => q.type.slice(0, 4) + (q.level || '')).join(',')}`);
    if (s.over) break; S.endDay(s);
    let f; while ((f = S.checkFavour(s))) S.takeFavour(s, f.picks[0]);
  }
  if (log) console.log(trace.join('\n'));
  s.trace = days; return s;
}
if (argv[1].endsWith('bots.mjs')) {
  const only = argv[4];
  for (const [name, plan] of Object.entries(PLANS)) {
    if (only && only !== name) continue;
    for (const river of Object.keys(RIVERS)) {
      const res = {}; let shore = 0, grand = 0, gold = 0, sunk = 0, day = 0; const t0 = Date.now();
      for (let g = 0; g < G; g++) { const s = play(1000 + g * 37, river, plan, WIN, argv[5] && g === 0); const o = s.over; res[o.how] = (res[o.how] || 0) + 1; shore += o.shore; gold += o.gold; grand += o.grand; sunk += s.stats.sunk; day += o.day; }
      const a = v => (v / G).toFixed(1);
      console.log(name.padEnd(8), river.padEnd(6), JSON.stringify(res), 'shore', a(shore), 'purse', a(gold), 'grand', a(grand), 'sunk', a(sunk), 'day', a(day), ((Date.now() - t0) / G | 0) + 'ms/run');
    }
  }
}
