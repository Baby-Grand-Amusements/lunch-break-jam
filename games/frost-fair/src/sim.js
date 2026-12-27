// The rules of the river. Pure logic, no engine: the game, the forecast and the test bots all run this file.
import { W, H, N, DAYS, STALLS, POOL, GRAND, TOWER_W, WEATHER, NEWS, FAVOURS, WINTERS, DEMANDS, DEMAND_DAYS, RUSH } from './data.js';

export const DT = 0.1, DAY_LEN = 22, MAX_ICE = 12, FROST_MAX = 10, RUN_LEN = 4, PATCH_ICE = 2;
export const idx = (x, y) => y * W + x, X = i => i % W, Y = i => (i / W) | 0;

export const N4 = [], N8 = [];
for (let i = 0; i < N; i++) {
  const a = [], b = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const x = X(i) + dx, y = Y(i) + dy;
    if ((!dx && !dy) || x < 0 || y < 0 || x >= W || y >= H) continue;
    b.push(idx(x, y)); if (!dx || !dy) a.push(idx(x, y));
  }
  N4.push(a); N8.push(b);
}

// ---------- random ----------
export function rand(o) { // o.r is a 32-bit seed held in saved state
  o.r = (o.r + 0x6D2B79F5) | 0;
  let t = Math.imul(o.r ^ (o.r >>> 15), 1 | o.r);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (o, a) => a[Math.floor(rand(o) * a.length)];
const shuffle = (o, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand(o) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- new run ----------
export function newGame(seed, river = 'reach', winter = 0) {
  const s = {
    v: 2, seed, r: seed | 0, river, winter, day: 1, phase: 'morning',
    gold: 22, shore: 0, blocks: 0, hands: 3, hires: 0, freeSledge: false, fright: 0,
    ice: Array(N).fill(0), crack: Array(N).fill(0), strain: Array(N).fill(0), water: Array(N).fill(0),
    deep: Array(N).fill(0), pier: Array(N).fill(0), at: Array(N).fill(0),
    stalls: {}, nextId: 1, offer: [], weather: [], news: {}, favours: [], favourOffer: null, favourTaken: { town: 0, winter: 0 },
    stairs: [], over: null, loose: false, laid: {}, demands: [], demandOffer: null, escaped: winter > 0, stats: { sunk: 0, guests: 0, best: 0, sawn: 0 },
  };
  let cy = 3 + (rand(s) < 0.5 ? 0 : -0.6), drift = 0;
  const pierX = [2, 5, 8, 11].map(p => p - (rand(s) < 0.5 ? 1 : 0));
  for (let x = 0; x < W; x++) {
    drift = Math.max(-0.7, Math.min(0.7, drift + (rand(s) - 0.5) * 0.9));
    cy = Math.max(1.5, Math.min(4.5, cy + drift));
    for (let y = 0; y < H; y++) {
      const i = idx(x, y); let v;
      if (river === 'reach') { const d = Math.abs(y - cy); s.deep[i] = d < 1 ? 1 : 0; v = 5.2 + d * 1.15; }
      else if (river === 'piers') {
        const p = pierX.includes(x) && (y === 1 || y === 3 || y === 5); s.pier[i] = p ? 1 : 0;
        const row = (y === 2 || y === 4) && !p; s.deep[i] = row ? 1 : 0; v = p ? 8 : row ? 5.6 : 7;
      } else { s.deep[i] = y <= 2 ? 1 : 0; v = 4.6 + y * 0.85; }
      s.ice[i] = Math.max(4, Math.min(11, v + (rand(s) - 0.5) * 1.6));
    }
  }
  if (river === 'bend') for (const c of shuffle(s, [2, 4, 7, 9]).slice(0, 3)) { const i = idx(c, 1); s.water[i] = 1; s.ice[i] = 0; }
  const cols = shuffle(s, [1, 3, 5, 6, 8, 10]);
  s.stairs = river === 'bend' ? [[cols[0], 1], [cols[1], 1], [cols[2], 0]] : [[cols[0], 0], [cols[1], 1], [cols[2], rand(s) < 0.5 ? 0 : 1]];
  // bandstand: near the middle, on the best ice there
  let best = -1, bv = -1;
  for (let y = 2; y <= 4; y++) for (let x = 4; x <= 7; x++) { const i = idx(x, y); if (s.ice[i] + (s.pier[i] ? 1 : 0) > bv) { bv = s.ice[i]; best = i; } }
  s.ice[best] = Math.max(s.ice[best], 8);
  put(s, 'bandstand', best);
  // the weather, all ten days of it. Cold early, a cold snap somewhere in the middle, soft at the end.
  const wk = ['clear', pick(s, ['clear', 'snow', 'bitter']), pick(s, ['clear', 'mild', 'snow']), pick(s, ['bitter', 'clear', 'mild']),
    pick(s, ['clear', 'snow', 'mild']), pick(s, ['bitter', 'clear', 'mild']), pick(s, ['clear', 'snow', 'mild']), pick(s, ['clear', 'mild', 'mild']), pick(s, ['mild', 'warm']), 'thaw'];
  if (!wk.slice(3, 7).includes('bitter')) wk[4] = 'bitter';
  s.weather = wk;
  const n = shuffle(s, Object.keys(NEWS)); [3, 5, 7, 8].forEach((d, k) => { s.news[d] = n[k]; });
  deal(s, true);
  return s;
}

function put(s, type, i) { const id = s.nextId++; s.stalls[id] = { id, type, i, level: 0, earned: 0, day: s.day }; s.at[i] = id; return s.stalls[id]; }
export const stallAt = (s, i) => s.at[i] ? s.stalls[s.at[i]] : null;
const near4 = (s, i, type) => { let n = 0; for (const j of N4[i]) { const q = stallAt(s, j); if (q && q.type === type) n++; } return n; };
export const fires = (s, i) => { let n = 0; for (const j of N4[i]) { const q = stallAt(s, j); if (q && STALLS[q.type].fire) n++; } return n; };
export const fireCount = s => Object.values(s.stalls).filter(q => STALLS[q.type].fire).length;
export const strawed = (s, i) => (stallAt(s, i)?.type === 'straw') || near4(s, i, 'straw') > 0;

function deal(s, first) {
  const water = s.water.some(Boolean), have = new Set(Object.values(s.stalls).map(q => q.type));
  let pool = shuffle(s, POOL).filter(t => t !== 'bridge' || water).filter(t => !(['elephant', 'press', 'seer'].includes(t) && have.has(t)));
  if (first) { // one fire, one cold thing, one crowd: a real choice from the first click
    s.offer = [pick(s, ['oven', 'brazier', 'ale']), pick(s, ['rink', 'carver', 'hut']), pick(s, ['fiddler', 'seer', 'rink'])];
    if (s.offer[1] === s.offer[2]) s.offer[2] = 'fiddler';
    return;
  }
  s.offer = pool.slice(0, 3);
  if (s.day >= 2 && !s.offer.some(t => STALLS[t].cost <= 9)) s.offer[2] = pick(s, ['brazier', 'fiddler', 'rink', 'straw'].filter(t => !s.offer.includes(t)));
}

// ---------- reading the ice ----------
export function cost(s, type) { const c = STALLS[type].cost; return s.news[s.day] === 'rival' ? Math.ceil(c / 2) : c; }
export function stallWeight(s, q) {
  if (q.type === 'bandstand') return 3 + Math.floor(s.gold / 25);
  if (q.type === 'tower') return (q.level * TOWER_W + Math.max(0, q.rime || 0)) * (near4(s, q.i, 'carver') ? 0.6 : 1);
  return STALLS[q.type].w;
}
export const edge = (s, i) => N4[i].some(j => s.water[j]);
export const holds = (s, i) => s.water[i] ? 0 : Math.max(0, s.ice[i] + (s.pier[i] ? 3 : 0) - s.crack[i] - (edge(s, i) ? 1 : 0));
export function standing(s, i) { const q = stallAt(s, i); return q ? stallWeight(s, q) : 0; }
// A crack always runs to the weakest ice beside it, and open water swallows it.
export function crackPath(s, i) {
  const path = [], seen = new Set([i]); let c = i;
  if (s.favours.includes('black')) return { path, swallowed: -1 };
  for (let k = 0; k < RUN_LEN; k++) {
    let b = -1, bv = 1e9;
    for (const j of N4[c]) {
      if (seen.has(j)) continue;
      if (s.water[j]) return { path, swallowed: j };
      const v = holds(s, j); if (v < bv) { bv = v; b = j; }
    }
    if (b < 0) break; seen.add(b); path.push(b); c = b;
  }
  return { path, swallowed: -1 };
}
export function region(s, i) { // the slab of ice this tile belongs to, and whether it reaches a bank
  const seen = new Set([i]), q = [i]; let bank = false;
  while (q.length) { const c = q.pop(); if (Y(c) === 0 || Y(c) === H - 1) bank = true; for (const j of N4[c]) if (!s.water[j] && !seen.has(j)) { seen.add(j); q.push(j); } }
  return { tiles: seen, bank };
}
export const bandstand = s => Object.values(s.stalls).find(q => q.type === 'bandstand');
function reaches(s, i) { // can a sledge get from here to a bank, over ice or planks?
  const seen = new Set([i]), q = [i];
  while (q.length) { const c = q.pop(); if (Y(c) === 0 || Y(c) === H - 1) return true; for (const j of N4[c]) if (!seen.has(j) && walkable(s, j)) { seen.add(j); q.push(j); } }
  return false;
}
const walkable = (s, i) => !s.water[i] || stallAt(s, i)?.type === 'bridge';

export function palace(s) { // best touching group of towers
  const seen = new Set(); let best = { grand: 0, tiles: [] };
  for (const q of Object.values(s.stalls)) {
    if (q.type !== 'tower' || seen.has(q.i)) continue;
    const st = [q.i], tiles = []; seen.add(q.i); let g = 0;
    while (st.length) { const c = st.pop(); tiles.push(c); g += GRAND[s.stalls[s.at[c]].level]; for (const j of N4[c]) if (!seen.has(j) && stallAt(s, j)?.type === 'tower') { seen.add(j); st.push(j); } }
    if (g > best.grand) best = { grand: g, tiles };
  }
  return best;
}
export const goldGoal = s => WINTERS[s.winter].gold;
export const FIRE_COST = 4;
export const COURT = 6, STEP = 4; // each visit he expects a grander palace, whatever else he asks

export const grandGoal = s => WINTERS[s.winter].grand + FIRE_COST * fireCount(s) + s.demands.length * STEP + (s.demands.includes('court') ? COURT : 0);
export const rush = s => RUSH[s.day] || 1;
export const sheltered = (s, i) => s.favours.includes('rime') || strawed(s, i) || near4(s, i, 'carver') > 0;
export function duskMelt(s, q) { const w = WEATHER[s.weather[s.day - 1]]; if (!w.melt) return 0; const c = sheltered(s, q.i) ? 0 : 1; return Math.min(q.level, s.day === DAYS ? c + 1 : c); }
// what the palace would be worth once the Thaw has had its bite: the number Old Winter judges
export function afterThaw(s) { if (s.day === DAYS) return palaceAtDusk(s); const c = clone(s); c.day = DAYS; return palaceAtDusk(c); }
export function palaceAtDusk(s) { const c = clone(s); for (const q of Object.values(s.stalls)) if (q.type === 'tower') { const n = duskMelt(s, q), t = c.stalls[q.id]; t.level -= n; if (!t.level) { c.at[t.i] = 0; delete c.stalls[t.id]; } } return palace(c); }
export function floe(s) { const b = bandstand(s); if (!b) return null; const r = region(s, b.i); if (r.bank) return null; let n = 0; for (const t of r.tiles) if (s.at[t]) n++; return { size: r.tiles.size, stalls: n }; }
export const FLOE_STALLS = 5;

// ---------- actions. Each returns null if it can't be done, with why() giving the reason ----------
export function canPlace(s, type, i) {
  if (s.at[i]) return 'Something is already there';
  if (type === 'bridge') return s.water[i] ? '' : 'A bridge needs open water';
  if (s.water[i]) return 'That is open water';
  return '';
}
export function buy(s, k, i) {
  const type = s.offer[k]; if (!type || canPlace(s, type, i) || s.gold < cost(s, type) || s.phase !== 'morning') return null;
  s.gold -= cost(s, type); s.offer[k] = null; return put(s, type, i);
}
export function reroll(s) { if (s.gold < 2 || s.phase !== 'morning') return false; s.gold -= 2; deal(s); return true; }
export const hireCost = s => 5 + s.hires * 4;
export function hire(s) { if (s.gold < hireCost(s)) return false; s.gold -= hireCost(s); s.hires++; s.hands++; return true; }
export const sawYield = (s, i) => Math.max(1, Math.floor(s.ice[i] / 4)) + (s.favours.includes('rime') ? 1 : 0);
export function canSaw(s, i) { return s.water[i] ? 'Already open water' : s.at[i] ? 'Move the stall first' : s.pier[i] ? 'Stone footing: no saw will cut it' : s.hands < 1 ? 'No hands left today' : ''; }
export function saw(s, i) {
  if (canSaw(s, i)) return 0;
  const n = sawYield(s, i); s.hands--; s.blocks += n; s.stats.sawn++; open(s, i);
  return n;
}
function open(s, i) { s.water[i] = 1; s.ice[i] = 0; s.crack[i] = 0; s.strain[i] = 0; s.topo = (s.topo || 0) + 1; }
export function canPatch(s, i) {
  if (s.at[i] && s.water[i]) return 'There is a bridge there';
  if (s.water[i]) return s.blocks < 2 ? 'Filling open water takes 2 blocks' : '';
  return s.blocks < 1 ? 'No ice blocks. Saw some' : s.ice[i] >= MAX_ICE && !s.crack[i] ? 'As thick as it gets' : '';
}
export function patch(s, i) {
  if (canPatch(s, i)) return false;
  if (s.water[i]) { s.blocks -= 2; s.water[i] = 0; s.ice[i] = 4; s.topo = (s.topo || 0) + 1; }
  else { s.blocks--; s.ice[i] = Math.min(MAX_ICE, s.ice[i] + PATCH_ICE); if (s.crack[i]) s.crack[i]--; s.strain[i] = 0; }
  return true;
}
export function canLay(s, i) {
  const q = stallAt(s, i), lim = s.favours.includes('masons') ? 2 : 1;
  if (s.water[i]) return 'Towers need ice under them';
  if (q && q.type !== 'tower') return 'Something is already there';
  if (q && q.level >= 5) return 'This tower is finished';
  if ((s.laid[i] || 0) >= lim) return 'This course must freeze overnight first';
  const n = (q?.level || 0) + 1; if (s.blocks < n) return s.blocks ? `The next course takes ${n} blocks` : 'No ice blocks. Saw some';
  return '';
}
export function lay(s, i) {
  if (canLay(s, i)) return false;
  const q = stallAt(s, i) || put(s, 'tower', i); q.level++; s.blocks -= q.level; s.laid[i] = (s.laid[i] || 0) + 1; return true;
}
export function canMove(s, a, b) {
  const q = stallAt(s, a); if (!q) return 'Nothing there to move';
  if (q.type === 'tower') return 'A tower cannot be moved';
  if (s.phase !== 'morning') return 'Stalls can only move in the morning';
  if (q.type !== 'elephant' && s.hands < 1) return 'No hands left today';
  return b == null ? '' : canPlace(s, q.type, b);
}
export function move(s, a, b) { if (canMove(s, a, b)) return false; const q = stallAt(s, a); if (q.type !== 'elephant') s.hands--; s.at[a] = 0; s.at[b] = q.id; q.i = b; s.topo = (s.topo || 0) + 1; return true; }
export const refund = (s, q) => Math.floor(STALLS[q.type].cost / 2);
export function pack(s, i) { const q = stallAt(s, i); if (!q || q.type === 'bandstand') return -1; const g = q.type === 'tower' ? 0 : refund(s, q); if (q.type === 'tower') s.blocks += Math.floor(GRAND[q.level] / 2); s.gold += g; s.at[i] = 0; delete s.stalls[q.id]; s.topo = (s.topo || 0) + 1; return g; }
export const sledgeLoad = s => Object.values(s.stalls).some(q => q.type === 'elephant') ? 60 : 30;
export function canSledge(s) {
  if (s.over || !bandstand(s)) return 'The fair is over';
  if (s.gold < 1) return 'The strongbox is empty';
  if (s.hands < 1 && !s.freeSledge) return 'No hands left today';
  return reaches(s, bandstand(s).i) ? '' : 'Open water all round the bandstand: no way ashore';
}
export function sledge(s) {
  if (canSledge(s)) return 0;
  const g = Math.min(s.gold, sledgeLoad(s)); if (s.freeSledge) s.freeSledge = false; else s.hands--;
  s.gold -= g; s.shore += g;
  if (s.shore >= goldGoal(s)) finish(s, 'fortune');
  return g;
}
export function rope(s, run, i) { // shut one tile for the rest of the day
  if (s.hands < 1 || run.roped.has(i)) return false; s.hands--; run.roped.add(i);
  for (const g of run.guests) if (g.tile === i || g.goal === i) sendOn(s, run, g);
  return true;
}

// Old Winter can be bribed: ice for cold. He needs a palace to sit in, and he keeps guests indoors tomorrow.
export const OFFERING = 4, RIME = 0.35;
export function canOffer(s) { return s.offered ? 'He has had his gift today' : !palace(s).grand ? 'He needs a palace tower to sit in' : s.day >= DAYS ? 'Too late: the thaw is here' : s.blocks < OFFERING ? `He wants ${OFFERING} ice blocks` : ''; }
export function offering(s) { if (canOffer(s)) return false; s.blocks -= OFFERING; s.offered = 1; return true; }

// Old Winter's demands
export function checkDemand(s) {
  if (s.demandOffer || s.over || s.demands.length >= DEMAND_DAYS.filter(d => s.day >= d).length || palace(s).grand < 10) return null;
  return s.demandOffer = shuffle(s, Object.keys(DEMANDS).filter(k => !s.demands.includes(k))).slice(0, 2);
}
export function takeDemand(s, k) { // returns the tiles it touched
  s.demands.push(k); s.demandOffer = null; const p = palace(s);
  if (k === 'moat') { const t = shuffle(s, [...new Set(p.tiles.flatMap(i => N4[i]))].filter(j => !s.at[j] && !s.water[j] && !s.pier[j])).slice(0, 3); t.forEach(j => open(s, j)); return t; }
  if (k === 'tithe') { const t = p.tiles.slice().sort((a, b) => stallAt(s, b).level - stallAt(s, a).level).slice(0, 2); for (const i of t) { const q = stallAt(s, i); if (!--q.level) { s.at[i] = 0; delete s.stalls[q.id]; } } return t; }
  return [];
}

function finish(s, how) { if (!s.over) { s.over = { how, day: s.day, grand: palace(s).grand, shore: s.shore, gold: s.gold }; s.phase = 'over'; } }

// Favours arrive as either plan makes headway
export function checkFavour(s) {
  if (s.favourOffer || s.over) return null;
  const prog = { town: s.shore / goldGoal(s), winter: palace(s).grand / WINTERS[s.winter].grand };
  for (const side of ['town', 'winter']) {
    const t = s.favourTaken[side]; if (t >= 2 || prog[side] < [0.18, 0.5][t]) continue;
    const left = shuffle(s, Object.keys(FAVOURS).filter(f => FAVOURS[f].side === side && !s.favours.includes(f)));
    s.favourOffer = { side, picks: left.slice(0, 2) }; return s.favourOffer;
  }
  return null;
}
export function takeFavour(s, f) { s.favours.push(f); s.favourTaken[s.favourOffer.side]++; s.favourOffer = null; if (f === 'sledge') s.freeSledge = true; }

// ---------- the day ----------
export function price(s, q, g) { // what one guest pays at one stall
  const d = STALLS[q.type]; if (!d.price) return 0;
  let p = d.price + near4(s, q.i, 'brazier');
  if (q.type === 'oven') p += 2 * Math.min(1, near4(s, q.i, 'hut'));
  if (q.type === 'rink') p += near4(s, q.i, 'rink');
  if (q.type === 'press') p += 2 * (g ? g.kinds.filter(k => k !== 'press').length : 1);
  if (q.type === 'seer') { let c = s.crack[q.i]; for (const j of N8[q.i]) c += s.crack[j]; p += Math.min(10, 2 * c); }
  return Math.round(p * rush(s));
}
export const cap = (s, q) => { const c = STALLS[q.type].cap; return c ? c + (near4(s, q.i, 'fiddler') ? 3 : 0) : 0; };
export function shut(s, q) { return q.type === 'rink' && (s.crack[q.i] > 0 || s.ice[q.i] < 5); }
const drawOf = (s, q) => q.type === 'tower' ? (q.level >= 2 ? q.level * 0.8 : 0) : STALLS[q.type].draw;

export function expectedGuests(s) {
  let d = 0; for (const q of Object.values(s.stalls)) if (!shut(s, q)) d += drawOf(s, q);
  const w = WEATHER[s.weather[s.day - 1]], nw = s.news[s.day];
  let n = (5 + d * 0.5 + s.day * 0.3) * w.crowd * (nw === 'rival' ? 0.67 : 1) * (s.chill ? 0.75 : 1) * (s.demands.includes('quiet') ? 0.67 : 1) * (1 - Math.min(0.4, s.fright * 0.1));
  if (s.favours.includes('crier')) n += 6;
  return Math.min(44, Math.round(n));
}

export function startDay(s, seed) {
  s.phase = 'day'; s.topo = (s.topo || 0) + 1;
  const o = { r: seed ?? Math.floor(rand(s) * 4294967296) | 0 };
  const run = { t: 0, r: o.r, len: DAY_LEN * (s.favours.includes('night') ? 1.33 : 1), guests: [], plan: [], roped: new Set(), load: Array(N).fill(0), fields: new Map(), fv: s.topo, nid: 1, taken: 0, served: {}, melted: 0, occ: {} };
  const n = expectedGuests(s), nw = s.news[s.day];
  const add = (kind, k) => { for (let i = 0; i < k; i++) run.plan.push({ t: 0.3 + rand(run) * run.len * 0.62, kind }); };
  add('town', n);
  if (nw === 'school') add('child', 12);
  if (nw === 'regiment') add('soldier', 10);
  if (nw === 'duchess') run.plan.push({ t: run.len * 0.35, kind: 'duchess' });
  run.plan.sort((a, b) => a.t - b.t);
  s.stats.guests += run.plan.length;
  return run;
}

function field(s, run, i) { // walking distance to a tile, around open water
  if (run.fv !== s.topo) { run.fields.clear(); run.fv = s.topo; }
  let f = run.fields.get(i); if (f) return f;
  f = Array(N).fill(99); f[i] = 0; const q = [i];
  for (let h = 0; h < q.length; h++) { const c = q[h]; for (const j of N4[c]) if (f[j] === 99 && walkable(s, j)) { f[j] = f[c] + 1; q.push(j); } }
  run.fields.set(i, f); return f;
}
const KIND = { town: { w: 0.5, pay: 1, visits: 2, sp: 2.4 }, child: { w: 0.05, pay: 1, visits: 2, sp: 3.4 }, soldier: { w: 1.5, pay: 2, visits: 2, sp: 2.2 }, duchess: { w: 4, pay: 1, visits: 1, sp: 1.8 } };

function choose(s, run, g) {
  const opts = []; let sum = 0;
  for (const q of Object.values(s.stalls)) {
    const d = drawOf(s, q); if (!d || g.seen.includes(q.id) || run.roped.has(q.i) || shut(s, q)) continue;
    const dist = field(s, run, q.i)[g.tile]; if (dist > 60) continue;
    const full = (run.occ[q.id] || 0) >= cap(s, q); if (full && g.kind !== 'duchess') continue;
    const v = g.kind === 'duchess' ? d ** 4 : d / (1 + dist * 0.22); opts.push([q, v]); sum += v;
  }
  if (!opts.length) return false;
  let r = rand(run) * sum, q = opts[0][0];
  if (g.kind === 'duchess') q = opts.sort((a, b) => b[1] - a[1])[0][0];
  else for (const [c, v] of opts) { if ((r -= v) <= 0) { q = c; break; } }
  g.goal = q.i; g.stall = q.id; g.st = 'walk'; run.occ[q.id] = (run.occ[q.id] || 0) + 1; return true;
}
function drop(run, g) { if (g.stall) { run.occ[g.stall]--; g.stall = 0; } }
function sendOn(s, run, g) { drop(run, g); if (g.visits <= 0 || !choose(s, run, g)) leave(s, run, g); }
function leave(s, run, g) {
  drop(run, g); g.st = 'leave'; let b = null, bd = 99;
  for (const [x, side] of s.stairs) { const i = idx(x, side ? H - 1 : 0); if (s.water[i] && !walkable(s, i)) continue; const d = field(s, run, i)[g.tile]; if (d < bd) { bd = d; b = i; } }
  if (b == null) for (let x = 0; x < W; x++) for (const y of [0, H - 1]) { const i = idx(x, y); if (!walkable(s, i)) continue; const d = field(s, run, i)[g.tile]; if (d < bd) { bd = d; b = i; } }
  g.goal = b ?? g.tile; if (b == null) g.gone = true;
}

// Once, on the first winter only, the band drags its stand clear. Half the strongbox goes down instead.
function escape(s, i, path) {
  if (s.escaped) return -1; let b = -1, bv = 3.5;
  for (let j = 0; j < N; j++) { if (j === i || s.at[j] || s.water[j] || path.includes(j)) continue; const v = holds(s, j) - Math.hypot(X(j) - X(i), Y(j) - Y(i)) * 0.6; if (v > bv) { bv = v; b = j; } }
  return b;
}
function breakTile(s, run, i, ev) {
  let q = stallAt(s, i); const { path, swallowed } = crackPath(s, i);
  if (q?.type === 'bandstand') { const to = escape(s, i, path); if (to >= 0) { const lost = Math.ceil(s.gold / 2); s.escaped = true; s.gold -= lost; s.at[i] = 0; s.at[to] = q.id; q.i = to; for (const g of run.guests) if (g.stall === q.id) { g.visits = 0; leave(s, run, g); } ev?.push({ e: 'escape', i, to, lost }); q = null; } }
  if (q && q.type !== 'bridge') {
    s.stats.sunk++; if (s.favours.includes('insurance') && q.type !== 'tower' && q.type !== 'bandstand') { s.gold += STALLS[q.type].cost; ev?.push({ e: 'gold', i, n: STALLS[q.type].cost, why: 'insured' }); }
    s.at[i] = 0; delete s.stalls[q.id];
  }
  open(s, i); s.fright = Math.min(4, s.fright + 1);
  ev?.push({ e: 'break', i, stall: q?.type, level: q?.level, path, swallowed });
  for (const j of path) { if (!s.pier[j]) s.crack[j] = Math.min(3, s.crack[j] + 1); }
  for (const g of run.guests) {
    if (g.tile === i) { g.gone = true; drop(run, g); ev?.push({ e: 'splash', x: g.x, y: g.y, kind: g.kind }); }
    else if (g.stall === q?.id && g.stall) { g.visits = 0; leave(s, run, g); }
    else if (N8[i].includes(g.tile)) { g.visits = 0; g.scared = 1; leave(s, run, g); }
    else if (g.st === 'walk' || g.st === 'leave') { if (field(s, run, g.goal)[g.tile] > 60) sendOn(s, run, g); }
  }
  if (q?.type === 'bandstand') finish(s, 'sunk');
  return path;
}

export function step(s, run, dt, ev) {
  if (s.over) return;
  run.t += dt;
  const w = WEATHER[s.weather[s.day - 1]], frac = dt / DAY_LEN;
  while (run.plan.length && run.plan[0].t <= run.t) {
    const p = run.plan.shift(), k = KIND[p.kind]; let st = pick(run, s.stairs), i = idx(st[0], st[1] ? H - 1 : 0);
    if (!walkable(s, i)) { const o = s.stairs.map(a => idx(a[0], a[1] ? H - 1 : 0)).filter(a => walkable(s, a)); if (!o.length) continue; i = pick(run, o); }
    const g = { id: run.nid++, kind: p.kind, x: X(i), y: Y(i) ? H - 0.3 : -0.7, tile: i, next: i, jx: (rand(run) - 0.5) * 0.62, jy: (rand(run) - 0.5) * 0.4, sp: k.sp * (0.85 + rand(run) * 0.3), w: k.w, pay: k.pay, visits: k.visits, seen: [], kinds: [], wait: 0, merry: 0, st: 'walk', stall: 0, goal: i };
    if (!choose(s, run, g)) { g.visits = 0; leave(s, run, g); }
    run.guests.push(g);
  }
  // guests
  const load = run.load; load.fill(0);
  for (const g of run.guests) {
    if (g.gone) continue;
    if (g.st === 'at') {
      g.wait -= dt;
      if (g.wait <= 0) {
        const q = s.stalls[g.stall];
        if (q) {
          let p = g.kind === 'duchess' ? 25 : price(s, q, g) * g.pay * (g.merry ? 2 : 1);
          if (p) { s.gold += p; q.earned += p; run.taken += p; ev?.push({ e: 'gold', i: q.i, n: p, g: g.id }); }
          g.visits--; g.seen.push(q.id); if (!g.kinds.includes(q.type)) g.kinds.push(q.type);
          if (q.type === 'oven' && g.kind !== 'duchess' && !g.fed) { g.visits += 2; g.fed = 1; }
          if (q.type === 'ale' && !g.merry && g.kind !== 'child' && g.kind !== 'duchess') { g.merry = 1; g.w *= 2; }
        }
        sendOn(s, run, g);
      }
    } else {
      const tx = X(g.next) + g.jx, ty = Y(g.next) + g.jy, dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy), m = g.sp * dt;
      if (d <= m) {
        g.x = tx; g.y = ty; g.tile = g.next;
        const q = stallAt(s, g.tile);
        if (q?.type === 'bridge' && !g.seen.includes(q.id)) { g.seen.push(q.id); s.gold += 1; q.earned++; run.taken++; ev?.push({ e: 'gold', i: q.i, n: 1 }); }
        if (g.tile === g.goal) {
          if (g.st === 'leave') { g.gone = true; ev?.push({ e: 'left', x: g.x, y: g.y }); continue; }
          const t = s.stalls[g.stall];
          if (!t || run.roped.has(g.goal) || shut(s, t)) sendOn(s, run, g);
          else { g.st = 'at'; g.wait = (g.kind === 'duchess' ? 4 : 2.3) * (near4(s, t.i, 'fiddler') ? 0.5 : 1) * (0.85 + rand(run) * 0.3); }
        } else {
          const f = field(s, run, g.goal); let b = -1, bd = f[g.tile];
          if (bd > 60) { sendOn(s, run, g); continue; }
          const opt = N4[g.tile].filter(j => f[j] < bd); if (opt.length) b = opt.length > 1 && rand(run) < 0.5 ? opt[1] : opt[0];
          if (b >= 0) g.next = b;
        }
      } else {
        g.x += dx / d * m; g.y += dy / d * m;
        const cx = Math.round(g.x - g.jx), cy = Math.round(g.y - g.jy);
        if (cx >= 0 && cx < W && cy >= 0 && cy < H) { const i = idx(cx, cy); if (i === g.next) g.tile = i; }
      }
    }
    if (!g.gone && !s.water[g.tile]) {
      const q = g.st === 'at' ? s.stalls[g.stall] : null;
      if (!(q && q.type === 'rink')) load[g.tile] += g.w;
      if (!strawed(s, g.tile)) s.ice[g.tile] -= 0.014 * dt * (g.w > 1 ? 1.5 : 1);
    }
  }
  if (run.guests.length > 60 || (run.t * 10 | 0) % 10 === 0) run.guests = run.guests.filter(g => !g.gone);
  // heat
  for (const q of Object.values(s.stalls)) {
    const h = STALLS[q.type].heat; if (h) {
      if (!strawed(s, q.i)) s.ice[q.i] -= h * frac;
      for (const j of N4[q.i]) if (!s.water[j] && !strawed(s, j)) s.ice[j] -= h * 0.5 * frac;
    }
    load[q.i] += stallWeight(s, q);
  }
  // the river, and the strain
  const late = run.t < run.len;
  for (let i = 0; i < N; i++) {
    if (s.water[i]) continue;
    if (w.melt && !strawed(s, i)) s.ice[i] -= w.melt * (1 + s.deep[i] * 0.4) * frac;
    if (s.ice[i] < 0) s.ice[i] = 0;
    const over = load[i] - holds(s, i);
    if (over > 0 && late) {
      s.strain[i] += dt * (0.32 + Math.min(over, 4) * 0.1);
      if (s.strain[i] >= 1) {
        s.strain[i] = 0; s.crack[i]++;
        ev?.push({ e: 'crack', i, n: s.crack[i] });
      }
    } else s.strain[i] = Math.max(0, s.strain[i] - dt * 0.4);
    if (s.crack[i] >= 3) { breakTile(s, run, i, ev); if (s.over) return; }
  }
  return;
}
export const dayDone = run => run.t >= run.len && (run.t >= run.len + 5 || !run.guests.some(g => !g.gone));

// ---------- dusk ----------
export function endDay(s) { // evening work, the freeze, and the next morning. Returns a list for the dusk report
  const rep = { fish: 0, blocks: 0, burnt: [], melted: [], night: 0, floe: null, day: s.day }, w = WEATHER[s.weather[s.day - 1]];
  if (s.over) return rep;
  for (const q of Object.values(s.stalls)) {
    if (q.type === 'hut') { const n = N8[q.i].filter(j => s.water[j]).length * 3; s.gold += n; q.earned += n; rep.fish += n; }
    if (q.type === 'carver' && !fires(s, q.i)) { s.blocks++; rep.blocks++; }
  }
  const melts = Object.values(s.stalls).filter(q => q.type === 'tower').map(q => [q, duskMelt(s, q)]);
  for (const [q, n] of melts) if (n) {
    q.level -= n; q.rime = -RIME; rep.melted.push(q.i); if (!q.level) { s.at[q.i] = 0; delete s.stalls[q.id]; }
  }
  for (const q of Object.values(s.stalls)) if (q.type === 'straw' && fires(s, q.i) >= 2) {
    rep.burnt.push(q.i); s.at[q.i] = 0; delete s.stalls[q.id]; for (const j of [q.i, ...N4[q.i]]) if (!s.water[j]) s.ice[j] = Math.max(0.5, s.ice[j] - 2);
  }
  rep.floe = floe(s);
  if (s.day >= DAYS) {
    if (palace(s).grand >= grandGoal(s)) finish(s, 'winter');
    else if (rep.floe && rep.floe.stalls >= FLOE_STALLS) finish(s, 'floe');
    else finish(s, 'thaw');
    s.over.floe = rep.floe; return rep;
  }
  const add = Math.max(0, w.night + WINTERS[s.winter].night) + (s.favours.includes('frost') ? 1 : 0) + (s.offered ? 1 : 0); rep.night = add;
  for (let i = 0; i < N; i++) {
    s.strain[i] = 0; if (s.water[i]) continue;
    s.ice[i] = Math.max(s.ice[i], Math.min(FROST_MAX, s.ice[i] + add * (s.deep[i] ? 0.6 : 1) * (edge(s, i) ? 0.6 : 1))); // frost alone stops at 10; packing goes further
    if (stallAt(s, i)?.type === 'elephant') s.ice[i] = Math.min(MAX_ICE, s.ice[i] + 2);
    if (add >= 0.6 && s.crack[i]) s.crack[i]--;
  }
  for (const q of Object.values(s.stalls)) if (q.type === 'tower') q.rime = (q.rime || 0) + RIME * (s.demands.includes('crown') ? 2 : 1); // hoar frost builds up on anything that stands still
  s.fright = Math.max(0, s.fright - 1);
  s.chill = s.offered || 0; s.offered = 0; s.day++; s.phase = 'morning'; s.laid = {}; s.hires = 0;
  s.hands = 3 + (s.news[s.day] === 'quarry' ? 2 : 0); s.freeSledge = s.favours.includes('sledge');
  deal(s);
  return rep;
}

// ---------- the forecast: play today out in secret, a few times ----------
export function clone(s) {
  const c = { ...s }; for (const k of ['ice', 'crack', 'strain', 'water', 'at', 'offer', 'favours', 'demands']) c[k] = s[k].slice();
  c.stalls = {}; for (const k in s.stalls) c.stalls[k] = { ...s.stalls[k] };
  c.stats = { ...s.stats }; c.laid = { ...s.laid }; c.favourTaken = { ...s.favourTaken }; if (s.over) c.over = { ...s.over }; return c;
}
export function forecast(s, runs = 3) {
  const f = { crack: Array(N).fill(0), sink: Array(N).fill(0), ice: Array(N).fill(0), peak: Array(N).fill(0), gold: 0, lost: 0 };
  for (let k = 0; k < runs; k++) {
    const c = clone(s); c.escaped = true; const run = startDay(c, (s.seed * 7 + s.day * 977 + k * 7919) | 0), ev = [];
    let guard = 0; while (!dayDone(run) && !c.over && guard++ < 500) { step(c, run, DT, ev); for (let i = 0; i < N; i++) if (run.load[i] > f.peak[i]) f.peak[i] = run.load[i]; }
    const hit = new Set(), sunk = new Set(); for (const e of ev) { if (e.e === 'crack') hit.add(e.i); if (e.e === 'break') { sunk.add(e.i); e.path.forEach(p => hit.add(p)); } }
    hit.forEach(i => f.crack[i] += 1 / runs); sunk.forEach(i => f.sink[i] += 1 / runs);
    if (c.over) f.lost += 1 / runs;
    f.gold += run.taken / runs; for (let i = 0; i < N; i++) f.ice[i] += c.ice[i] / runs;
  }
  return f;
}
