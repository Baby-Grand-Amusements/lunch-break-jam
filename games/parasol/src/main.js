import '@fontsource/young-serif/400.css'
import '@fontsource/alegreya-sans/400.css'
import '@fontsource/alegreya-sans/700.css'
import '@fontsource/alegreya-sans/800.css'
import './style.css'
import { View, posOn } from './view.js'
import { PIECES } from './pieces.js'
import { T, TPH, LAST, RULE, MID, S, G, CELLS, hourOf, tickOf, canBuild, at, dist, sheetRect, beamPath, inSquare, income, sunAt } from './sim.js'
import * as sim from './sim.js'
import * as R from './run.js'
import { ic, pieceArt } from './icons.js'
import { sfx, wake, setSound, soundOn } from './audio.js'

const $ = q => document.querySelector(q)
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('parasol.' + k)); v === null ? localStorage.removeItem('parasol.' + k) : localStorage.setItem('parasol.' + k, JSON.stringify(v)) } catch { return null } }
const meta = Object.assign({ runs: 0, wins: {}, best: {}, hints: 0 }, store('meta'))
const COL = ['#6a6fd0', '#d8528a', '#2f8f8a', '#e07b2e', '#8a4fc0', '#3f7fc4', '#b5473a', '#5c8f2e', '#a8577a', '#5a5a9a']
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
const clock = k => { const h = hourOf(k), H = Math.floor(h + 1e-6), m = Math.floor((h - H) * 60 / 10 + .01) * 10; return `${(H + 11) % 12 + 1}:${String(m).padStart(2, '0')}${H < 12 ? 'am' : 'pm'}` }
// always rounded down, so the number never promises more than the rules give
const hrs = n => { const r = Math.floor(n * 2 + .02) / 2; return r % 1 ? `${Math.floor(r) || ''}½` : String(r) }

document.body.innerHTML = `<canvas id="c"></canvas><div id="ui">
<div id="badges"></div>
<div id="arc"><svg viewBox="0 0 620 96"></svg><div id="clock"></div></div>
<div id="left" class="panel"></div><div id="folk" class="panel"></div><div id="right" class="panel"></div>
<div id="log" class="panel"></div><div id="toast"></div><div id="price" class="hide"></div><div id="hint" class="hide"></div>
<div id="hand"></div><div id="play" class="hide"></div>
<div class="corner"><button id="bcam" title="Look straight down (V)" aria-label="Look straight down">${ic.cam}</button><button id="bsnd" title="Sound (S)" aria-label="Sound"></button><button id="bmenu" title="Pause (Esc)" aria-label="Pause">${ic.menu}</button></div>
<div id="tip" class="hide"></div><div id="top"></div></div>`

const view = new View($('#c'))
let st, scene = 'title', sel = null, rot = 0, hover = null, hoverB = null, ghost = null, base = null, fc = null, k = tickOf(9), seeMid = false, focus = null
let undo = [], speed = 1, paused = false, day = null, sweep = 0, top = false, mouse = [0, 0], tut = 0

// ---- forecasts ----------------------------------------------------------
const both = town => { const s = { ...st, town }, d = R.today(s); return { day: d, mid: st.day === LAST ? null : R.midsummer(s, d) } }
const mid = f => f.mid || f.day
let roads = null, roadTimer = 0
function rebase() {
  base = both(st.town); fc = base; ghost = null; roads = null; view.fit(st.town, 160); show()
  clearTimeout(roadTimer); roadTimer = setTimeout(() => { if (scene === 'plan' && st.day < LAST) { roads = R.roadsAhead(st); drawFolk() } }, 60)
}
let timer = 0
function tryGhost() {
  clearTimeout(timer)
  const ok = typeof sel === 'number' && hover && canBuild(st.town, ...hover) && st.offers[sel]
  if (!ok) { if (ghost) { ghost = null; fc = base; show() } hoverMark(); return }
  const key = [sel, rot, ...hover].join()
  if (ghost?.key === key) return
  const g = R.withPiece(st, st.offers[sel], hover[0], hover[1], rot), id = g.town.b[g.town.b.length - 1].id
  ghost = { key, st: g, id }
  view.setTown({ ...g.town, ponds: st.town.ponds }, id); hoverMark()
  timer = setTimeout(() => { if (ghost?.key === key) { fc = both(g.town); show() } }, 25)
}
const town = () => ghost ? { ...ghost.st.town, ponds: st.town.ponds } : st.town
function hoverMark() {
  const h = view.mat.v.hover
  if (scene !== 'plan' || !hover) return void h.set(-1, -1, 0, 0)
  if (sel === 'raise' || sel === 'clear' || sel === null) return void h.set(-1, -1, 0, 0)
  h.set(hover[0], hover[1], canBuild(st.town, ...hover) ? 1 : 2, 0)
}
const shown = () => seeMid ? mid(fc) : fc.day

// ---- drawing the plan ----------------------------------------------------
function show() {
  const f = shown()
  view.light = f.light; view.setTown(town(), ghost?.id); view.setLight(f.light); view.setTime(k, f.day)
  drawRoutes(); drawLeft(); drawFolk(); drawRight(); drawArc(); drawHand(); drawBadges(); tip()
}
const colOf = id => COL[Math.max(0, town().pale.findIndex(p => p.id === id)) % COL.length]
function drawRoutes() {
  if (scene !== 'plan') return view.routes([])
  view.routes(shown().walkers.flatMap((w, i) => focus && focus !== w.id ? [] : w.legs.map(l => ({ pts: l.pts, col: colOf(w.id), off: ((i % 3) - 1) * .07 }))))
}
function drawPeople() {
  if (!st || !fc) return view.showPeople([])
  const f = scene === 'plan' ? shown() : day?.r, out = []
  if (!f) return view.showPeople([])
  for (const w of f.walkers) {
    const p = posOn(w.legs, k)
    if (p) out.push({ key: 'p' + w.id, kind: 'pale', seed: w.id, ...p, up: w.parasolAtStart && sunny(f.light, p, k) })
  }
  if (day) for (const w of day.strolls) { const p = w.at(k); if (p) out.push(p) }
  view.showPeople(out)
}
const sunny = (L, p, k) => !L.shade[Math.min(T, Math.round(k)) * CELLS + Math.min(G - 1, Math.floor(p.y * S)) * G + Math.min(G - 1, Math.floor(p.x * S))]
function drawLeft() {
  const e = R.EVENTS[R.event(st)], tw = R.TOWNS[st.townId]
  $('#left').innerHTML = `<h2>${tw.name}</h2><div class="coins">${ic.coin}${st.coins}</div><div class="sub">${st.day === LAST ? 'Midsummer’s day' : `Day ${st.day} of ${LAST}`}</div>
  <div class="days">${st.events.map((v, i) => `<div class="${i + 1 < st.day ? 'past' : i + 1 === st.day ? 'now' : ''}" title="Day ${i + 1}: ${R.EVENTS[v].name}. ${R.EVENTS[v].text}">${v === 'clear' ? (i === 7 ? ic.sun : ic.clearEv) : ic[v]}</div>`).join('')}</div>
  <div class="evt"><b>${st.day === LAST ? 'Supper at sunset' : e.name}.</b> ${st.day === LAST ? 'Everyone heads for the square.' : e.text}</div>`
}
const nameB = id => { const l = town().larks.find(l => l.home === id), b = town().b.find(b => b.id === id); return l ? l.name : { teahouse: 'tea', theatre: 'the theatre', parasol: 'the parasol maker' }[b.type] || 'the ' + PIECES[b.type].name }
// What to worry about for one Pale, soonest first: [urgency, text]
function worry(p, w) {
  const L = st.town.larks, nm = id => L.find(l => l.id === id)?.name
  if (st.day === LAST || !w) return null
  if (w.lonely) return [3, w.lonely > 1 ? 'Stuck again, and will leave' : 'Stuck at home']
  const lost = w.lost.filter(nm); if (lost.length) return [2, `${nm(lost[0])} forgets them tonight`]
  if (!roads || ghost) return null
  if (p.invited) { const d = roads.get(p.id + ':square'); return d === LAST ? null : [d ? 1.5 : 2, d ? d === st.day ? 'Tonight the road to supper closes' : `No road to supper after day ${d}` : 'No road to the square'] }
  const next = p.friends.filter(nm).map(f => [roads.get(p.id + ':' + f) || st.day - 1, f]).filter(q => q[0] < Math.min(LAST - 1, st.day + 3)).sort((a, b) => a[0] - b[0])[0]
  return next ? [1, next[0] < st.day ? `No road to ${nm(next[1])} any more` : next[0] === st.day ? `Road to ${nm(next[1])} closes tonight` : `Road to ${nm(next[1])} closes after day ${next[0]}`] : null
}
function drawFolk() {
  const t = town(), f = shown(), sup = f.day === LAST, cost = R.inviteCost(st), can = scene === 'plan' && !ghost && st.town.pale.some(p => p.friends.some(x => R.canInvite(st, p, x)))
  const rows = f.walkers.map(w => {
    const p = t.pale.find(p => p.id === w.id), c = w.calls[0], dw = fc.day.walkers.find(q => q.id === w.id), nm = id => t.larks.find(l => l.id === id)?.name, wr = worry(p, dw)
    const s = sup ? (w.table ? (p.invited ? `brings ${nm(p.invited)}` : '<span class="dimt">comes alone</span>') : `<span class="bad">${fell(w.short)}</span>`)
      : c ? `to ${nameB(c.b)}, ${clock(c.k)}${c.made.length ? ' ' + ic.heart : ''}${c.gift ? ' ' + ic.parasol : ''}` : w.lonely ? '' : '<span class="dimt">home with the moonflowers</span>'
    const chips = p.friends.filter(nm).map(id => p.invited === id ? `<span class="fr inv" title="${nm(id)}’s family is invited to supper">${ic.card}${nm(id)}</span>`
      : R.canInvite(st, p, id) && !ghost ? `<button class="fr" data-inv="${p.id},${id}" ${st.coins < cost ? 'disabled' : ''} title="Invite ${nm(id)}’s family to supper with ${p.name}: ${cost} coins">${nm(id)}</button>` : `<span class="fr off">${nm(id)}</span>`).join('')
    return [wr ? wr[0] : 0, `<div class="p" data-p="${w.id}"><i style="background:${colOf(w.id)}"></i><div><b>${p.name}</b> ${s}${wr ? `<div class="${wr[0] >= 2 ? 'bad' : 'warnt'}">${wr[1]}</div>` : ''}${chips ? `<div class="frs">${chips}</div>` : ''}</div></div>`]
  })
  if (!ghost) rows.sort((a, b) => b[0] - a[0])
  $('#folk').innerHTML = (can ? `<div class="ask">${ic.card} Click a friend’s name to invite them to supper. <b>${cost} coins</b></div>` : '') + (rows.map(q => q[1]).join('') || '<div class="p">No Pale live here. A Dim House would bring two.</div>')
}
// Why somebody never made it to the square
const fell = q => !q || q.d > 8 ? 'never found shade at the door' : q.d === 0 ? `reached the square, but couldn’t stay: its shade ended at ${clock(q.k)}` : `got stuck ${q.d} tile${q.d > 1 ? 's' : ''} short when the shade ran out at ${clock(q.k)}`
function drawRight() {
  const m = mid(fc), bm = mid(base), pips = L => { const a = []; for (let i = 0; i < 24; i++) { let d = 1; for (let j = i * T / 24; j < (i + 1) * T / 24; j++) if (!L.dial[Math.floor(j)]) d = 0; a.push(d) } return a }
  const a = pips(m.light), b = pips(bm.light), Q = R.pairsFor(st), n = Math.min(Q, m.pairs.length), n0 = Math.min(Q, bm.pairs.length), broke = Math.min(Q - n, town().pale.filter(p => p.invited && !m.pairs.some(q => q[0] === p.id)).length), my = Math.min(Q - n - broke, m.maybe.length), my0 = bm.maybe.length + n0
  const col = i => { const cls = i < n ? `on ${i >= n0 ? 'gain' : ''}` : i < n + broke ? 'broke' : i < n + broke + my ? `may ${i >= my0 ? 'gain' : ''}` : ''; return `<div class="pair" title="${i < n ? 'Invited, and they can get there' : i < n + broke ? 'Invited, but the Pale can’t reach the square' : i < n + broke + my ? 'Friends who could come if you invite them' : 'An empty pair of chairs'}"><div class="seat m ${cls}">${ic.moon}</div><div class="seat ${cls}">${ic.sun}</div></div>` }
  const np = town().pale.length
  $('#right').innerHTML = `<div class="when">${st.day === LAST ? 'Today decides it' : 'If midsummer were tomorrow'}</div>
  <div class="goal"><h3>The Long Table</h3><div class="seats" style="grid-template-columns:repeat(${Q},1fr)">${Array.from({ length: Q }, (_, i) => col(i)).join('')}</div>
  <p><b>${n} of ${Q} pairs</b> coming.${broke ? ` <span class="bad">${broke} invited, with no road.</span>` : ''}${my ? ` ${my} more if you invite them.` : ''} A pair is a Pale who can be in the square at sunset, and a Lark family they’ve invited.</p></div>
  <div class="goal"><h3>or the Long Night</h3><div class="nightbar">${a.map((d, i) => `<s class="${d ? 'd' : ''} ${d && !b[i] ? 'new' : !d && b[i] ? 'lost' : ''}"></s>`).join('')}</div>
  <p><b>${hrs(m.dark)} of 12 hours</b> dark. It takes 11½, with the whole sundial in shade. ${np < RULE.nightPale ? `Needs ${RULE.nightPale} Pale to keep it, you have ${np}.` : 'Enough Pale to keep it.'}</p></div>
  ${st.day === LAST || scene !== 'plan' ? '' : `<div class="tog"><button data-a="today" class="${seeMid ? '' : 'on'}">Today’s sun</button><button data-a="mid" class="${seeMid ? 'on' : ''}">Midsummer sun</button></div>`}`
}
// The sun's path. It really does get taller every day.
const arcXY = (t, d) => { const top = 58 + (d - 1) * 3.2; return [20 + 580 * t, 88 - top * Math.sin(Math.PI * t)] }
function drawArc() {
  const f = scene === 'plan' ? shown() : day ? day.r : null, d = f ? f.day : 1
  let p = '', dk = ''
  for (let i = 0; i <= 60; i++) p += (i ? 'L' : 'M') + arcXY(i / 60, d).map(v => v.toFixed(1)).join(' ')
  if (f) for (let i = 0; i < 90; i++) if (f.light.dial[i * 2]) dk += `M${arcXY(i / 90, d).join(' ')}L${arcXY((i + 1.05) / 90, d).join(' ')}`
  let ticks = ''
  for (let h = 0; h <= 12; h++) { const [x, y] = arcXY(h / 12, d); ticks += `<circle cx="${x}" cy="${y}" r="2.6" fill="#2b2752"/>` + (h % 3 === 0 && h !== 6 ? `<text x="${x}" y="${y + (h % 12 ? 21 : -9)}">${(h + 5) % 12 + 1}</text>` : '') }
  $('#arc svg').innerHTML = `<path d="${p}" fill="none" stroke="#fff8ea" stroke-width="9" stroke-linecap="round"/><path d="${dk}" fill="none" stroke="#4a4590" stroke-width="9"/>${ticks}<g id="knob"><circle r="19" fill="#f0a91c" stroke="#fff8ea" stroke-width="4"/><path d="M-4-5l-5 5 5 5M4-5l5 5-5 5" fill="none" stroke="#7a4f00" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></g>`
  knob()
}
function knob() {
  const f = scene === 'plan' && fc ? shown() : day?.r, [x, y] = arcXY(k / T, f ? f.day : 1)
  $('#knob')?.setAttribute('transform', `translate(${x} ${y})`); $('#clock').textContent = clock(k)
}
function drawHand() {
  if (scene !== 'plan') return
  const cost = R.buildCost(st), f = fc.day, calls = f.walkers.filter(w => w.calls.length).length, made = f.walkers.reduce((n, w) => n + w.calls.reduce((m, c) => m + c.made.length, 0), 0)
  const inc = income(f), lon = f.leaving, last = st.day === LAST
  $('#hand').innerHTML = `<div class="tools">
    <button data-a="raise" class="${sel === 'raise' ? 'sel' : ''}" title="Add a storey. A Lark family within 2 tiles has to do the lifting." ${st.coins < R.RAISE ? 'disabled' : ''}>${ic.up}Add storey<span>${R.RAISE}${ic.coin}</span></button>
    <button data-a="clear" class="${sel === 'clear' ? 'sel' : ''}" title="Clear a building. Anyone living there leaves." ${st.coins < R.DEMOLISH ? 'disabled' : ''}>${ic.clear}Clear<span>${R.DEMOLISH}${ic.coin}</span></button>
    <button data-a="reroll" title="Three new cards" ${st.coins < R.REROLL ? 'disabled' : ''}>${ic.cards}New cards<span>${R.REROLL}${ic.coin}</span></button>
    <button data-a="undo" ${undo.length ? '' : 'disabled'}>${ic.undo}Undo</button></div>`
    + st.offers.map((o, i) => { const p = PIECES[o]; return o ? `<button class="card ${sel === i ? 'sel' : ''} ${cost > st.coins ? 'poor' : ''}" data-c="${i}"><span class="who">${p.lark ? ic.sun : ''}${p.pale ? ic.moon : ''}${p.pale > 1 ? ic.moon : ''}</span>${pieceArt(o)}<div><h3>${p.name}</h3><p>${p.text}</p></div><span class="key">${i + 1}</span></button>` : '<div class="card gone"></div>' }).join('')
    + `<button class="go" data-a="go"><h3>${last ? 'Begin midsummer' : 'Start the day'}</h3>${last ? '<div>Sunset decides everything.</div>' : `<div>${calls} of ${f.walkers.length} go calling${made ? `, <span class="good">${made} new friend${made > 1 ? 's' : ''}</span>` : ''}</div><div>+${inc} coin${inc === 1 ? '' : 's'}</div>${lon.length ? `<div class="warn">${lon.map(l => (l.lark ? town().larks : town().pale).find(q => q.id === (l.lark || l.pale))?.name).filter(Boolean).join(', ')} will leave</div>` : ''}`}</button>`
  const pr = $('#price'); hint()
  pr.textContent = typeof sel === 'number' && PIECES[st.offers[sel]]?.dir ? `Press R or right-click to turn it. ${cost ? `Costs ${cost}.` : 'This one is free.'}` : sel === 'raise' ? 'Pick a building to raise. A Lark family must live within 2 tiles.' : sel === 'clear' ? 'Pick a building to clear. Its people leave for good.' : cost === 0 ? 'Today’s first building is free' : cost > st.coins ? `The next building costs ${cost} coins` : `Another building costs ${cost} coins`
}
function drawBadges() {
  const box = $('#badges')
  if (scene !== 'plan') { box.innerHTML = ''; return }
  const t = town(), f = shown(), bf = seeMid ? mid(base) : base.day
  let h = ''
  for (const b of t.b) {
    const p = PIECES[b.type], l = t.larks.find(l => l.home === b.id), sun = f.light.sun.get(b.id), was = bf.light.sun.get(b.id)
    let s = '', bad = false, chg = was !== undefined && Math.abs(sun - was) >= .5
    if (p.lark) { if (!l) s = 'empty'; else { bad = sun < RULE.larkSun && !f.larks.find(q => q.id === l.id)?.show; s = `${ic.sun}${hrs(sun)}h` } }
    else if (b.type === 'garden') s = sun >= RULE.gardenSun ? `${ic.sun}${hrs(sun)}h ${ic.coin}2` : sun <= RULE.moonSun ? `${ic.moon}${ic.coin}2` : `${ic.sun}${hrs(sun)}h`
    const ps = t.pale.filter(q => q.home === b.id)
    if (p.pale) {
      const ws = ps.map(q => f.walkers.find(w => w.id === q.id)).filter(Boolean), ok = w => f.day === LAST ? w.table : !w.lonely
      if (!ps.length && !l) s = 'empty'; else if (ws.length) { s += ws.map(w => ok(w) ? ic.moon : ic.moon.replace('class="ic', 'class="ic no')).join(''); if (ws.every(w => !ok(w)) && !p.lark) bad = true }
    }
    if (s) h += `<div class="badge ${bad ? 'bad' : ''} ${chg ? 'chg' : ''}" data-xy="${b.x + .5},${b.y + .5},${b.h + .55}">${s}</div>`
  }
  box.innerHTML = h; placeBadges()
}
function placeBadges() { for (const e of document.querySelectorAll('#badges [data-xy]')) { const [x, y] = view.screen(...e.dataset.xy.split(',').map(Number)); e.style.left = x + 'px'; e.style.top = y + 'px' } }

function tip() {
  const el = $('#tip'); let h = ''
  if (scene === 'plan' && ghost) {
    const b = ghost.st.town.b.find(b => b.id === ghost.id), p = PIECES[b.type], g = ghost.st, sun = fc.day.light.sun.get(b.id), ms = mid(fc).light.sun.get(b.id)
    if (sun !== undefined) {
      if (p.lark || b.type === 'garden') h += `<div>${hrs(sun)} hours of sun today, <b>${hrs(ms)}</b> at midsummer.${p.lark && Math.min(sun, ms) < RULE.larkSun ? ` <span class="r">Larks need ${RULE.larkSun}.</span>` : ''}</div>`
      if (b.type === 'laundry') { const r = sheetRect(g.town, b); h += r ? '<div class="g">Sheets reach the next building.</div>' : '<div class="r">Nothing to tie to. Face a building 1 or 2 empty tiles away.</div>' }
      if (b.type === 'mirror') { const q = beamPath(g.town, b); h += `<div>Shines for ${hrs(sun)} hours${q?.hits.length ? `, lighting ${q.hits.map(o => PIECES[o.type].name).join(', ')}` : ''}.</div>` }
      if (b.type === 'teahouse') { const n = g.town.larks.filter(l => dist(g.town.b.find(o => o.id === l.home), b) <= 2).length; h += `<div class="${n ? 'g' : 'r'}">${n} Lark famil${n === 1 ? 'y' : 'ies'} within 2 tiles. Open ${hrs(12 - sun)} hours.</div>` }
      if (b.type === 'mason') { const o = g.town.b.find(o => Math.abs(o.x - b.x) + Math.abs(o.y - b.y) === 1 && o === at(g.town, b.x + [0, 1, 0, -1][b.rot], b.y + [1, 0, -1, 0][b.rot])); h += o ? `<div class="g">Will raise the ${PIECES[o.type].name}.</div>` : '<div class="r">Faces nothing. Turn it towards a neighbour.</div>' }
      if (b.type === 'theatre') { const n = g.town.larks.filter(l => dist(g.town.b.find(o => o.id === l.home), b) <= 2).length; h += `<div>${n} Lark famil${n === 1 ? 'y' : 'ies'} within 2 tiles.</div>` }
      if (b.type === 'bakery') h += `<div>Smoke drifts ${['away from you', 'right', 'towards you', 'left'][g.town.wind]}.</div>`
    }
    if (p.dir) h += '<div>R or right-click turns it.</div>'
    if (p.h >= 2 && !h) h = `<div>${p.h} storeys. Dial dark ${hrs(mid(fc).dark)}h at midsummer.</div>`
  } else if (scene === 'plan' && hoverB) {
    const b = st.town.b.find(b => b.id === hoverB)
    if (b) {
      const p = PIECES[b.type], l = st.town.larks.find(l => l.home === b.id), ps = st.town.pale.filter(q => q.home === b.id), f = shown()
      h = `<h3>${p.name}</h3><div>${p.text}</div><div>${b.h < 1 ? 'Low' : `${b.h} storey${b.h > 1 ? 's' : ''}`}, ${hrs(f.light.sun.get(b.id))} hours of sun${b.id && seeMid ? ' at midsummer' : ''}.</div>`
      if (l) { const fr = st.town.pale.filter(q => q.friends.includes(l.id)); h += `<div><b>${l.name}</b>’s family${fr.length ? `, friends with ${fr.map(q => q.name).join(', ')}` : ' knows no Pale yet'}.${l.dim ? ' <span class="r">Packing. One more dim day and they go.</span>' : ''}</div>` }
      for (const q of ps) h += `<div><b>${q.name}</b>${q.parasol ? ' ' + ic.parasol : ''} knows ${q.friends.length ? q.friends.map(i => st.town.larks.find(l => l.id === i)?.name).filter(Boolean).join(', ') : 'nobody yet'}.${q.lonely ? ' <span class="r">Lonely.</span>' : ''}</div>`
      if (sel === 'raise') { const can = R.canRaise(st, b), who = R.liftersFor(st, b)[0]; h = `<h3>${p.name}</h3><div class="${can ? 'g' : 'r'}">${b.h >= R.MAXH ? 'Already 6 storeys.' : can ? `${who.name}’s family will lift it to ${Math.min(6, Math.floor(b.h + 1))}.` : 'No Lark family within 2 tiles to lift it.'}</div>` }
      if (sel === 'clear') h = `<h3>${p.name}</h3><div class="r">Clear it${l || ps.length ? ` and send ${[l && l.name + '’s family', ...ps.map(q => q.name)].filter(Boolean).join(' and ')} away` : ''}.</div>`
    }
  }
  el.classList.toggle('hide', !h); if (!h) return
  el.innerHTML = h; const w = el.offsetWidth, q = el.offsetHeight
  el.style.left = Math.min(innerWidth - w - 8, mouse[0] + 26) + 'px'; el.style.top = Math.max(8, Math.min(innerHeight - q - 150, mouse[1] - q - 18)) + 'px'
}

// ---- hints: only on a first run, and only one at a time -------------------
const HINTS = ['Drag the sun, or roll the mouse wheel. The Pale walk only in shade.', 'Pick a card, then point at a tile. Watch where its shadow goes, and click to build.', 'Dotted lines are today’s walks. Start the day when you’re happy.', 'Every day the sun climbs and shadows shrink. Try the midsummer sun, top right.', 'Fill the supper table, or keep the sundial dark all midsummer. You only need one.', 'Supper is by invitation. Click a friend’s name on the left to ask them.']
function hint() {
  const i = meta.hints >= HINTS.length || scene !== 'plan' ? -1 : meta.hints
  const vis = i >= 0 && !(i === 3 && st.day < 2) && !(i === 4 && st.day < 3) && !(i === 5 && !st.town.pale.some(p => p.friends.length))
  $('#hint').classList.toggle('hide', !vis); $('#price').classList.toggle('hide', vis || scene !== 'plan'); if (vis) $('#hint').textContent = HINTS[i]
}
function learnt(i) { if (meta.hints === i) { meta.hints++; store('meta', meta); hint() } }

// ---- plan actions --------------------------------------------------------
const save = () => store('run', st)
function enterPlan(first) {
  scene = 'plan'; view.free = false; day = null; undo = []; sel = null; hoverB = null; ghost = null; view.dusk = 0; seeMid = false; view.camReset();
  view.quiet = first; k = tickOf(9); rebase(); view.quiet = false; save()
  ui(true); hint()
}
function ui(on) { for (const q of ['#left', '#right', '#arc', '#folk', '.corner']) $(q).classList.toggle('hide', !on); $('#folk').classList.toggle('hide', !on || scene !== 'plan'); $('#hand').classList.toggle('away', scene !== 'plan'); $('#price').classList.toggle('hide', scene !== 'plan'); $('#play').classList.toggle('hide', scene !== 'day'); $('#log').classList.toggle('hide', !on || (scene !== 'day' && scene !== 'dusk') || !day?.diary.length) }
function choose(v) { if (typeof v === 'number' && !st.offers[v]) return; sel = sel === v ? null : v; if (typeof v === 'number' && R.buildCost(st) > st.coins) { sel = null; sfx.bad(); toast(`Not enough coins. The next building costs ${R.buildCost(st)}.`) } else sfx.pick(); hoverB = null; tryGhost(); drawHand(); tip() }
function sendInvite(p, l) { if (scene !== 'plan') return; snapshot(); if (!R.invite(st, p, l)) { undo.pop(); return sfx.bad() } sfx.friend(); const a = st.town.pale.find(q => q.id === p).name, b = st.town.larks.find(q => q.id === l).name; toast(`${a} asked ${b}’s family to supper. They’ll be there.`); if (meta.hints === 5) learnt(5); rebase(); save() }
function snapshot() { undo.push(JSON.stringify(st)) }
function click() {
  if (scene !== 'plan') return
  if (typeof sel === 'number') {
    if (!hover) return
    if (!canBuild(st.town, ...hover)) { sfx.bad(); toast(inSquare(...hover) ? 'The square stays open.' : 'Something’s already there.'); return }
    clearTimeout(timer); snapshot()
    const b = R.place(st, sel, hover[0], hover[1], rot); if (!b) { undo.pop(); return sfx.bad() }
    sfx.build(b.h); view.pop(b.x + .5, b.y + .5, .3, [.95, .86, .7], 22); sel = null; ghost = null; learnt(0); learnt(1)
    view.meshes.get(b.id)?.mesh.dispose(); view.meshes.delete(b.id); rebase(); save()
  } else if (sel === 'raise' && hoverB) {
    const b = st.town.b.find(b => b.id === hoverB); if (!R.canRaise(st, b)) { sfx.bad(); return }
    snapshot(); R.raise(st, hoverB); sfx.build(b.h); view.quiet = true; if (st.coins < R.RAISE) sel = null; rebase(); view.quiet = false; view.pop(b.x + .5, b.y + .5, b.h, [.95, .86, .7], 16); save()
  } else if (sel === 'clear' && hoverB) { snapshot(); R.demolish(st, hoverB); hoverB = null; sel = null; sfx.leave(); rebase(); save() }
}
function act(a) {
  if (a === 'today' || a === 'mid') { seeMid = a === 'mid'; if (seeMid) learnt(3); sfx.pick(); show() }
  if (scene === 'plan') {
    if (a === 'raise' || a === 'clear') { if (st.coins >= (a === 'raise' ? R.RAISE : R.DEMOLISH)) choose(a) }
    if (a === 'reroll' && st.coins >= R.REROLL) { R.reroll(st); undo = []; sel = null; sfx.pick(); rebase(); save() }
    if (a === 'undo' && undo.length) { st = JSON.parse(undo.pop()); sel = null; view.ground?.dispose(); view.town = null; view.quiet = true; sfx.pick(); rebase(); view.quiet = false; save() }
    if (a === 'go') startDay()
  } else if (scene === 'day') { if (a === 'x1' || a === 'x3') { speed = a === 'x1' ? 1 : 3; paused = false; drawPlay() } if (a === 'pause') { paused = !paused; drawPlay() } if (a === 'skip') { speed = 24; paused = false } }
}
const toast = t => { const d = document.createElement('div'); d.textContent = t; const l = $('#toast'); l.append(d); while (l.children.length > 2) l.firstChild.remove(); setTimeout(() => d.remove(), 3600) }
// the day's gossip, kept where the Pale's plans were, and read out again in the evening
function diary(html) { day.diary.push(html); const l = $('#log'); l.innerHTML = day.diary.map(d => `<div>${d}</div>`).join(''); l.scrollTop = l.scrollHeight }
function floater(x, y, h, html) { const [a, b] = view.screen(x, y, h), d = document.createElement('div'); d.className = 'float'; d.innerHTML = html; d.style.left = a + 'px'; d.style.top = b + 'px'; $('#badges').append(d); setTimeout(() => d.remove(), 1900) }

// ---- the day itself ------------------------------------------------------
const pickOf = (a, n) => a[Math.abs(n) % a.length]
const SAY = {
  cottage: ['and stayed for three slices of cake.', 'to return a spoon borrowed last winter.', 'and was shown every baby picture.', 'who talked about turnips. At length.'],
  laundry: ['to argue about whites.', 'and helped fold the big sheets.'], bakery: ['for a bun, and stayed for the gossip.', 'and left dusted in flour.'],
  mason: ['to ask for something taller.', 'and held the ladder.'], halfway: ['upstairs, for once.', 'and met the whole landing.'],
  teahouse: ['Everyone from next door was there too.'], parasol: ['and came out twirling a new parasol.'], theatre: ['and cried at the puppet of the moon.'],
}
function startDay() {
  clearTimeout(timer); sel = null; ghost = null; undo = []; seeMid = false; learnt(0); learnt(1); learnt(2); if (st.day >= 4) learnt(4); if (st.day >= 3) learnt(3); save()
  fc = base; const r = base.day
  scene = 'day'; day = { r, seen: 0, beat: 0, diary: [], events: [], strolls: strolls(r) }
  for (const w of r.walkers) for (const c of w.calls) day.events.push({ k: c.k, w, c })
  if (st.town.b.some(b => b.type === 'tower')) day.events.push({ k: tickOf(12), bell: 1 })
  if (r.ev === 'cloud') day.events.push({ k: tickOf(12), say: 'Clouds roll in. Hoods down, everybody out.' })
  day.events.sort((a, b) => a.k - b.k)
  k = 0; speed = speed > 3 ? 3 : speed; paused = false; view.light = r.light; view.setTown(st.town); view.setLight(r.light); view.setTime(0, st.day)
  hoverMark(); drawRoutes(); drawRight(); drawBadges(); drawArc(); drawPlay(); tip(); hint(); ui(true); sfx.dawn()
  $('#log').innerHTML = ''; view.fit(st.town, 78)
}
function drawPlay() { $('#play').innerHTML = `<button data-a="pause" class="${paused ? 'on' : ''}">${paused ? 'Play' : 'Pause'}</button><button data-a="x1" class="${speed === 1 && !paused ? 'on' : ''}">1×</button><button data-a="x3" class="${speed === 3 && !paused ? 'on' : ''}">3×</button><button data-a="skip">Skip to dusk</button>` }
// Larks out for a stroll. Just for company: they keep to the sun near home, and head to supper on the last day.
function strolls(r) {
  const busy = new Set(st.town.b.flatMap(b => cellsOf(b.x, b.y)).concat(st.town.ponds.flatMap(p => cellsOf(p[0], p[1])))), out = []
  const guests = new Set(r.pairs.map(q => q[1]))
  st.town.larks.forEach((l, n) => { for (let q = 0; q < 2; q++) {
    let seed = l.id * 977 + q * 311 + st.day * 53; const rnd = () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647
    const b = st.town.b.find(b => b.id === l.home), pts = []
    let c = null, tx = 0, ty = 0
    const free = c => { const x = c % G, y = (c / G) | 0; return x >= 0 && y >= 0 && x < G && y < G && !busy.has(c) }
    const goHome = tickOf(16)
    const path = r.day === LAST && guests.has(l.id) ? toSquare(b, free, rnd) : null
    for (let i = 0; i <= T; i += 3) {
      if (path && i >= T - 3 * path.length - 3 * (n % 5)) { const j = Math.min(path.length - 1, Math.round((i - (T - 3 * path.length - 3 * (n % 5))) / 3)); c = path[j]; pts.push(c); continue }
      const lit = c => !r.light.shade[i * CELLS + c]
      if (c === null) { if (i > 6 + q * 9 + rnd() * 20 && i < goHome && !path) { const d = doorsOf(b).filter(c => free(c) && lit(c)); if (d.length) c = d[Math.floor(rnd() * d.length)] } }
      else {
        const x = c % G, y = (c / G) | 0, opt = []
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy, e = Y * G + X; if (X >= 0 && Y >= 0 && X < G && Y < G && free(e) && lit(e) && Math.abs(X / S - b.x - .5) < 2.6 && Math.abs(Y / S - b.y - .5) < 2.6) opt.push([e, dx, dy]) }
        if (!lit(c) && !opt.length) c = null
        else if (opt.length && (rnd() < .62 || !lit(c))) { const keep = opt.find(o => o[1] === tx && o[2] === ty), o = keep && rnd() < .75 ? keep : opt[Math.floor(rnd() * opt.length)]; c = o[0]; tx = o[1]; ty = o[2] }
      }
      pts.push(c)
    }
    out.push({ at: k => {
      const i = Math.min(pts.length - 2, Math.floor(k / 3)), f = k / 3 - i, a = pts[i], d = pts[i + 1]
      if (a === null || a === undefined || d === null || d === undefined) return null
      const ax = (a % G + .5) / S, ay = (((a / G) | 0) + .5) / S, bx = (d % G + .5) / S, by = (((d / G) | 0) + .5) / S
      return { key: `l${l.id}-${q}`, kind: 'lark', seed: l.id + q, x: ax + (bx - ax) * f, y: ay + (by - ay) * f, dx: bx - ax, dy: by - ay, moving: a !== d, scale: q ? .92 : 1.08 }
    } })
  } })
  return out
}
const cellsOf = (x, y) => { const o = []; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) o.push((y * S + j) * G + x * S + i); return o }
const doorsOf = b => { const o = [], X = b.x * S, Y = b.y * S; for (let i = 0; i < S; i++) for (const [x, y] of [[X + i, Y - 1], [X + i, Y + S], [X - 1, Y + i], [X + S, Y + i]]) if (x >= 0 && y >= 0 && x < G && y < G) o.push(y * G + x); return o }
function toSquare(b, free, rnd) {
  const from = doorsOf(b).filter(free), prev = new Map(from.map(c => [c, -1])), q = [...from], goal = ((MID * S - 2 + Math.floor(rnd() * 7)) * G) + MID * S - 2 + Math.floor(rnd() * 7)
  while (q.length) { const c = q.shift(); if (c === goal) { const p = []; for (let x = c; x !== -1; x = prev.get(x)) p.push(x); return p.reverse() } const x = c % G, y = (c / G) | 0; for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const X = x + i, Y = y + j, e = Y * G + X; if (X >= 0 && Y >= 0 && X < G && Y < G && free(e) && !prev.has(e)) { prev.set(e, c); q.push(e) } } }
  return null
}
function tickDay(dt) {
  if (paused || modal()) return
  const rate = T / (st.day === LAST ? 17 : 13); k = Math.min(T, k + dt * rate * speed); view.setTime(k, st.day); knob()
  while (day.seen < day.events.length && day.events[day.seen].k <= k) {
    const e = day.events[day.seen++]
    if (e.bell) { if (speed < 20) sfx.bell(); continue }
    if (e.say) { diary(e.say); ui(true); continue }
    const b = st.town.b.find(b => b.id === e.c.b), p = st.town.pale.find(p => p.id === e.w.id), pay = day.r.coins.filter(c => c.k === e.k && c.b === b.id)[0]
    const line = b.type === 'teahouse' ? `<b>${p.name}</b> came for tea. ${SAY.teahouse[0]}` : b.type === 'parasol' || b.type === 'theatre' ? `<b>${p.name}</b> dropped in at ${nameB(b.id)} ${SAY[b.type][0]}` : `<b>${p.name}</b> called on <b>${nameB(b.id)}</b> ${pickOf(SAY[b.type] || SAY.cottage, p.id * 3 + b.id + st.day)}`
    diary(`${line}${e.c.made.length ? ' ' + ic.heart : ''}`); $('#log').classList.remove('hide')
    if (speed > 20) continue
    floater(b.x + .5, b.y + .5, b.h + .6, `${e.c.made.length ? ic.heart : ic.moon} ${p.name}${pay ? ` +${pay.n}${ic.coin}` : ''}`)
    e.c.made.length ? sfx.friend() : sfx.call(); if (pay) sfx.coin(); view.pop(b.x + .5, b.y + .5, b.h + .3, e.c.made.length ? [.9, .35, .4] : [.95, .8, .4])
  }
  const beat = Math.floor(k / (T / 32)); if (beat !== day.beat && speed < 20) { day.beat = beat; sfx.music(beat, k / T) }
  if (k >= T) { scene = 'dusk'; day.t = 0; ui(true); sfx.dusk() }
}
function evening() {
  const r = day.r, before = st.day, why = {}, W = { cottage: 'Callers at cottages', garden: 'Gardens in the sun', moon: 'Moonflowers', friend: 'Market day friendships', theatre: 'Theatre tickets', tea: 'Tea and gossip' }
  for (const c of r.coins) why[c.why] = (why[c.why] || 0) + c.n
  const gossip = day.diary
  const dimmed = r.larks.filter(l => l.dim === 1).map(l => st.town.larks.find(q => q.id === l.id).name), sad = r.walkers.filter(w => w.lonely === 1).map(w => st.town.pale.find(p => p.id === w.id).name)
  const news = R.endDay(st, r)
  if (st.phase === 'over') return finish()
  save(); if (news.some(n => n.includes('left'))) sfx.leave()
  scene = 'night'; ui(true)
  modalOpen(`<div class="sheet"><h2>Evening, day ${before}</h2><ul>
  ${Object.entries(why).map(([w, n]) => `<li><span>${W[w]}</span><b>+${n} ${ic.coin}</b></li>`).join('') || '<li><span>No coins today</span></li>'}
  ${news.map(n => `<li class="${/left|drifted/.test(n) ? 'r' : ''}"><span>${n}</span></li>`).join('')}
  ${dimmed.length ? `<li class="r"><span>Too dim at ${dimmed.join(' and ')}’s. One more day like it and they go.</span></li>` : ''}
  ${sad.length ? `<li class="r"><span>${sad.join(' and ')} saw nobody. One more day like it and they go.</span></li>` : ''}</ul>
  ${gossip.length ? `<div class="gossip">${gossip.map(g => `<p>${g}</p>`).join('')}</div>` : ''}
  <button class="btn" data-m="dawn">${st.day === LAST ? 'Midsummer dawns' : `Dawn of day ${st.day}`}</button></div>`)
}
function finish() {
  scene = 'over'; const v = st.result, t = R.TOWNS[st.townId]
  const name = { table: 'The Long Table', night: 'The Long Night', eclipse: 'Supper in the Dark', none: 'Midsummer passed', empty: 'An empty town' }[v.kind]
  const won = ['table', 'night', 'eclipse'].includes(v.kind), wasRuns = meta.runs, cardsBefore = R.unlockedCards(meta.runs).length
  meta.runs++; if (won) meta.wins[v.kind] = (meta.wins[v.kind] || 0) + 1
  const rec = meta.best[st.townId] || {}; if (won) rec[v.kind] = true; rec.pairs = Math.max(rec.pairs || 0, v.pairs.length); rec.dark = Math.max(rec.dark || 0, v.dark); meta.best[st.townId] = rec
  store('meta', meta); store('run', null)
  const nc = R.unlockedCards(meta.runs).slice(cardsBefore).map(c => PIECES[c].name), nt = R.unlockedTowns(meta.runs).slice(R.unlockedTowns(wasRuns).length).map(x => R.TOWNS[x].name)
  const duo = v.pairs.slice(0, 12).map(([p, l]) => [st.town.pale.find(q => q.id === p).name, st.town.larks.find(q => q.id === l).name]), np = v.pairs.length, need = t.pairs
  const nm = i => st.town.pale.find(q => q.id === i)?.name, why = []
  const missed = (rank, inv) => { const by = new Map; for (const q of v.short) { const p = st.town.pale.find(p => p.id === q.id); if (p && !q.table && !!p.invited === inv) { const t = fell(q.short); by.set(t, [...by.get(t) || [], `<b>${p.name}</b>`]) } }
    for (const [t, n] of by) why.push([rank, `${n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` : n[0]} ${t}.`]) }
  missed(0, true)
  for (const [p, l] of v.maybe) why.push([1, `<b>${nm(p)}</b> came alone. <b>${st.town.larks.find(q => q.id === l).name}</b>’s family would have come if asked.`])
  missed(2, false)
  if (np < need && st.town.pale.length < need) why.push([3, `Only ${st.town.pale.length} Pale lived here. A full table needs ${need}.`])
  if (np < need && st.town.larks.length < need) why.push([3, `Only ${st.town.larks.length} Lark families lived here. A full table needs ${need}.`])
  if (v.dark >= 8 && v.dark < RULE.nightHours) why.unshift([0, `The sundial caught the sun ${glints(v.lit)}.`]); else if (v.dark >= RULE.nightHours && st.town.pale.length < RULE.nightPale) why.unshift([0, `The dial was dark, but the night needs ${RULE.nightPale} Pale to keep it.`])
  const text = {
    table: `One long table, as the last light went. ${duo[0]?.[0]} passed the bread to ${duo[0]?.[1]}, and nobody checked the sky.`,
    night: 'The sundial never told a single hour. In the longest day of the year, the Pale walked wherever they liked.',
    eclipse: 'All day the dial was dark, and still they all came to supper. The Larks brought candles. Hardly anyone manages both.',
    none: `${np} of ${need} pairs at supper, and the dial dark for ${hrs(v.dark)} of 12 hours. ${np >= need - 1 ? 'So nearly a full table.' : v.dark >= 8 ? 'So nearly a whole night.' : 'The town will still be here next year.'}`,
    empty: 'The last family shut the gate behind them. The keep still throws a very good shadow.',
  }[v.kind]
  won ? sfx.win() : v.kind === 'empty' ? sfx.leave() : sfx.dusk()
  const card = () => { if (scene !== 'over' || modal()) return; clearTimeout(endTimer); skipEnd = null; tags = []; $('#badges').innerHTML = ''; view.aside(); modalOpen(`<div class="sheet end"><h2>${name}</h2><p>${text}</p>
  ${np ? `<div class="names">${duo.map(d => `<span>${ic.moon} ${d[0]} and ${d[1]} ${ic.sun}</span>`).join('')}</div>` : ''}
  ${v.kind === 'empty' ? '' : `<ul><li><span>Pairs at supper</span><b>${np}${np < need ? ` of ${need}` : ''}</b></li><li><span>Dial dark at midsummer</span><b>${hrs(v.dark)} of 12 hours</b></li><li><span>Neighbours who left</span><b>${st.left.lark + st.left.pale}</b></li></ul>`}
  ${!won && why.length ? `<div class="why"><h3>What went missing</h3>${why.sort((a, b) => a[0] - b[0]).slice(0, 4).map(w => `<p>${w[1]}</p>`).join('')}</div>` : ''}
  ${nc.length || nt.length ? `<div class="unlock">${[nc.length ? `New cards: ${nc.join(' and ')}.` : '', nt.length ? `New town: ${nt.join(' and ')}.` : ''].join(' ')}</div>` : ''}
  <div class="row"><button class="btn" data-m="again">Play ${t.name} again</button><button class="btn alt" data-m="title">Choose a town</button></div></div>`) }
  ui(false); let wait = 1700
  if (v.kind !== 'empty') {
    const night = v.kind === 'night' || v.kind === 'eclipse'
    view.finale({ pairs: v.pairs, seats: need, ring: night ? st.town.pale.map(p => p.id).filter(i => v.kind === 'night' || !v.pairs.some(q => q[0] === i)) : null, alone: v.short.filter(q => q.table && !v.pairs.some(p => p[0] === q.id)).map(q => q.id) })
    $('#badges').innerHTML = `<div class="cap">${night ? 'The dial never told an hour.' : np ? 'Supper is served.' : 'The table was laid.'}</div>`
    tags = view.fin.table ? duo.map((d, i) => ({ i, el: null, text: `${d[0]} and ${d[1]}`, at: 2 + i * .45 })) : []
    wait = 6500 + tags.length * 450; if (night) wait += 1200
  }
  skipEnd = card; endTimer = setTimeout(card, wait)
}

let endTimer = 0, skipEnd = null, tags = []
const glints = l => { const run = []; l.forEach((v, i) => { if (!v) run.length && run[run.length - 1][1] === i - 1 ? run[run.length - 1][1] = i : run.push([i, i]) }); run.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0])); return run.slice(0, 2).sort((a, b) => a[0] - b[0]).map(([a, b]) => `from ${clock(a)} to ${clock(b + 1)}`).join(' and ') }
// names appear over each pair as they sit down
function drawTags() {
  if (!view.fin || !tags.length) return
  for (const t of tags) {
    if (!t.el && view.fin.t > t.at) { t.el = document.createElement('div'); t.el.className = 'tag'; t.el.textContent = t.text; $('#badges').append(t.el); sfx.friend() }
    if (t.el) { const g = view.fin.guests[t.i], p = view.spot(...view.seat(g.x, .5 + (t.i % 2) * .17, -1.02)); t.el.style.left = p[0] + 'px'; t.el.style.top = p[1] + 'px' }
  }
}
// ---- menus ---------------------------------------------------------------
const modal = () => !!$('#top').innerHTML
const modalOpen = h => { $('#top').innerHTML = `<div class="modal">${h}</div>`; $('#top .btn')?.focus({ preventScroll: true }) }
const modalClose = () => { $('#top').innerHTML = '' }
function menu() {
  if (scene === 'title' || scene === 'over' || scene === 'night') return
  if (modal()) return modalClose()
  modalOpen(`<div class="sheet"><h2>Paused</h2><div class="row" style="margin:0 0 16px"><button class="btn" data-m="close">Back to it</button><button class="btn alt" data-m="restart">Restart this town</button><button class="btn alt" data-m="title">Save and quit</button><button class="btn alt" data-m="sound">Sound: ${soundOn() ? 'on' : 'off'}</button></div>
  <p><b>Larks</b> ${ic.sun} need ${RULE.larkSun} hours of sun on the roof, and open the door only while it’s sunny. <b>Pale</b> ${ic.moon} make one call a day and walk only in shade. Two bad days running and either will leave.</p><p>A Lark family has room for two callers a day. The Teahouse has room for everyone. Two days without a call and a friendship fades, unless they’re invited to supper.</p>
  <p>If the sundial is dark for 6 hours or more in a day, the Lark family with the least sun leaves that night.</p>
  <div class="keys"><kbd>wheel</kbd><span>move the sun, also <kbd>←</kbd> <kbd>→</kbd></span><kbd>1 2 3</kbd><span>pick a card</span><kbd>R</kbd><span>turn it, also right-click</span><kbd>M</kbd><span>today’s sun or midsummer’s</span><kbd>Space</kbd><span>run the sun across, or pause the day</span><kbd>Enter</kbd><span>start the day</span><kbd>Z</kbd><span>undo</span><kbd>V</kbd><span>look straight down. Right-drag to tilt</span></div></div>`)
}
function title() {
  clearTimeout(endTimer); skipEnd = null; tags = []; view.endFinale(); view.free = true; scene = 'title'; day = null; sel = null; ghost = null; modalClose(); ui(false); $('#hint').classList.add('hide'); $('#tip').classList.add('hide'); $('#badges').innerHTML = ''
  let saved = store('run'); try { if (saved) R.today(saved), R.midsummer(saved) } catch { saved = null; store('run', null) }
  const open = R.unlockedTowns(meta.runs)
  st = saved?.v === 2 ? saved : R.newRun(4, 'noonstead', R.unlockedCards(9)); fc = null; base = null
  view.town = null; view.quiet = true; view.dusk = 0
  const r = R.today(st); view.light = r.light; view.setTown(st.town); view.setLight(r.light); view.routes([]); view.showPeople([]); view.quiet = false; view.fit(st.town, 160, false); view.want.alpha = view.home.alpha; view.want.beta = view.home.beta; view.zoom(0, -1.9, 21)
  $('#top').innerHTML = `<div id="title"><h1>Parasol</h1><p>Larks live by the sun. The Pale can’t touch it. You have eight days until midsummer, and every shadow you build is somebody’s road.</p>
  <div class="towns">${saved?.v === 2 ? `<button class="town cont" data-m="cont"><h3>Carry on</h3><p>${R.TOWNS[saved.townId].name}, day ${saved.day} of 8</p></button>` : ''}${R.TOWN_ORDER.map((id, i) => { const t = R.TOWNS[id], b = meta.best[id] || {}; return open.includes(id) ? `<button class="town" data-t="${id}"><h3>${t.name}</h3><p>${t.text} ${t.pairs} pairs to a table.</p><div class="rec">${b.table ? ic.sun + 'Table' : ''} ${b.night ? ic.moon + 'Night' : ''} ${b.eclipse ? ic.parasol + 'Both' : ''}${!b.table && !b.night && !b.eclipse ? (b.pairs !== undefined ? `Best: ${b.pairs} pairs, ${hrs(b.dark)}h dark` : 'New') : ''}</div></button>` : `<div class="town locked"><h3>${t.name}</h3><p>Opens after ${i} finished run${i > 1 ? 's' : ''}.</p></div>` }).join('')}</div></div>`
}
function begin(id, seed) { modalClose(); view.endFinale(); st = R.newRun(seed ?? (Math.random() * 1e9) | 0, id, R.unlockedCards(meta.runs)); view.town = null; enterPlan(true); sfx.dawn() }
$('#top').addEventListener('click', e => {
  const m = e.target.closest('[data-m]')?.dataset.m, t = e.target.closest('[data-t]')?.dataset.t; wake()
  if (t) return begin(t)
  if (m === 'cont') { modalClose(); view.town = null; enterPlan(true); sfx.dawn() }
  if (m === 'dawn') { modalClose(); sfx.dawn(); enterPlan(false) }
  if (m === 'close') modalClose()
  if (m === 'restart') begin(st.townId)
  if (m === 'again') begin(st.townId)
  if (m === 'title') title()
  if (m === 'sound') { setSound(!soundOn()); snd(); modalClose(); menu() }
})
const snd = () => { $('#bsnd').innerHTML = soundOn() ? ic.snd : ic.mute }
snd(); $('#bsnd').onclick = () => { wake(); setSound(!soundOn()); snd() }; $('#bmenu').onclick = menu; $('#bcam').onclick = () => { top = !top; view.topDown(top) }
$('#hand').addEventListener('click', e => { wake(); const c = e.target.closest('[data-c]'), a = e.target.closest('[data-a]'); if (c) choose(+c.dataset.c); else if (a && !a.disabled) act(a.dataset.a) })
for (const q of ['#right', '#play']) $(q).addEventListener('click', e => { wake(); const a = e.target.closest('[data-a]'); if (a) act(a.dataset.a) })
$('#folk').addEventListener('click', e => { const b = e.target.closest('[data-inv]'); wake(); if (b && !b.disabled) sendInvite(...b.dataset.inv.split(',').map(Number)) })
$('#folk').addEventListener('mouseover', e => { const p = e.target.closest('[data-p]'); const f = p ? +p.dataset.p : null; if (f !== focus) { focus = f; drawRoutes() } })
$('#folk').addEventListener('mouseleave', () => { if (focus) { focus = null; drawRoutes() } })

// ---- moving the sun ------------------------------------------------------
let lastTick = 0
function setK(v) { if (scene !== 'plan') return; k = Math.max(0, Math.min(T, v)); view.setTime(k, shown().day); knob(); if (Math.abs(k - lastTick) > 9) { lastTick = k; sfx.tick(k); } if (Math.abs(k - tickOf(9)) > 30) learnt(0) }
const arcEl = $('#arc'); let drag = false
const arcAt = e => { const r = arcEl.getBoundingClientRect(); setK(((e.clientX - r.left) / r.width * 620 - 20) / 580 * T) }
arcEl.addEventListener('pointerdown', e => { wake(); drag = true; sweep = 0; arcEl.setPointerCapture(e.pointerId); arcAt(e) })
arcEl.addEventListener('pointermove', e => drag && arcAt(e)); arcEl.addEventListener('pointerup', () => { drag = false }); arcEl.addEventListener('pointercancel', () => { drag = false })
window.addEventListener('wheel', e => { if (scene === 'plan' && !modal() && !e.target.closest?.('#folk')) { sweep = 0; setK(k + Math.sign(e.deltaY) * Math.min(12, Math.max(3, Math.abs(e.deltaY) / 14))) } }, { passive: true })
const cv = $('#c'); let rd = null
function moveTo(e) {
  mouse = [e.clientX, e.clientY]
  if (rd) { const dx = e.clientX - rd[0], dy = e.clientY - rd[1]; if (rd[2] || Math.hypot(dx, dy) > 6) { rd[2] = true; view.turn(dx, dy); rd[0] = e.clientX; rd[1] = e.clientY } return }
  if (scene !== 'plan' || modal()) return
  if (typeof sel === 'number') { hoverB = null; const h = view.tileAt(e.clientX, e.clientY); if (String(h) !== String(hover)) { hover = h; tryGhost() } }
  else { hover = null; const b = view.buildingAt(e.clientX, e.clientY); if (b !== hoverB) hoverB = b }
  tip()
}
cv.addEventListener('pointermove', moveTo)
cv.addEventListener('pointerleave', () => { hover = null; hoverB = null; if (scene === 'plan') { tryGhost(); tip() } })
cv.addEventListener('pointerdown', e => { wake(); if (e.button === 2) { rd = [e.clientX, e.clientY, false]; cv.setPointerCapture(e.pointerId) } else if (e.button === 0) { moveTo(e); if (e.pointerType === 'mouse') click() } })
cv.addEventListener('pointerup', e => { if (e.button === 2 && rd) { const d = rd[2]; rd = null; if (!d) turn() } else if (e.pointerType !== 'mouse') click() })
window.addEventListener('contextmenu', e => e.preventDefault())
function turn() { if (scene === 'plan') { rot = (rot + 1) % 4; sfx.pick(); tryGhost() } }
window.addEventListener('pointerdown', () => skipEnd && view.fin?.t > 1 && skipEnd())
window.addEventListener('keydown', e => {
  wake(); const q = e.key.toLowerCase()
  if (skipEnd && view.fin?.t > 1 && (q === 'enter' || q === ' ' || q === 'escape')) { e.preventDefault(); return skipEnd() }
  if (q === 'escape') { if (scene === 'plan' && sel !== null && !modal()) { sel = null; tryGhost(); drawHand(); tip(); return } return menu() }
  if (q === 's' && !e.ctrlKey && !e.metaKey) { setSound(!soundOn()); snd(); return }
  if (modal()) { if (q === 'enter' && document.activeElement === document.body) $('#top .btn')?.click(); return }
  if (q === 'p') return menu()
  if (q === 'v') { top = !top; view.topDown(top) }
  if (scene === 'plan') {
    if ('123'.includes(q)) choose(+q - 1)
    if (q === 'r') turn(); if (q === 'm') act(seeMid ? 'today' : 'mid'); if (q === 'z') act('undo'); if (q === 'enter' && !e.repeat) { e.preventDefault(); act('go') }
    if (q === 'arrowleft' || q === 'a') { sweep = 0; setK(k - 4) } if (q === 'arrowright' || q === 'd') { sweep = 0; setK(k + 4) }
    if (q === ' ') { e.preventDefault(); sweep = sweep ? 0 : 1; if (sweep && k >= T - 2) k = 0 }
  } else if (scene === 'day') { if (q === ' ') { e.preventDefault(); act('pause') } if (q === '1') act('x1'); if (q === '3') act('x3'); if (q === 'enter' && !e.repeat) act('skip') }
})

// ---- frame ---------------------------------------------------------------
let tt = 0, lastCam = ''
view.engine.runRenderLoop(() => {
  const dt = Math.min(.1, view.engine.getDeltaTime() / 1000); tt += dt
  if (scene === 'title') { view.setTime(T * (.5 - .47 * Math.cos(tt * .16)), 3) }
  if (scene === 'plan' && sweep && !modal()) { setK(k + dt * T / 5); if (k >= T) sweep = 0 }
  if (scene === 'day') tickDay(dt)
  if (scene === 'dusk') { day.t += dt * (speed > 1 ? 1.6 : 1); view.dusk = Math.min(1, day.t / 1.1); if (day.t > (st.day === LAST ? 2.6 : 1.3)) { scene = 'night'; evening() } }
  if (scene === 'over') drawTags(); else if (scene !== 'title') drawPeople()
  view.render(dt)
  const c = view.cam, key = [c.alpha, c.beta, c.radius, c.target.x, c.target.z, innerWidth, innerHeight].map(v => v.toFixed(3)).join()
  if (key !== lastCam) { lastCam = key; placeBadges() }
})
window.addEventListener('resize', () => setTimeout(placeBadges, 60))
if (location.hash === '#test') window.game = { view, sim, meta, get st() { return st }, get scene() { return scene }, get fc() { return fc }, get k() { return k }, setK, begin, act, get day() { return day }, R, place: (i, x, y, r = 0) => { sel = i; hover = [x, y]; rot = r; click() } }
title()
