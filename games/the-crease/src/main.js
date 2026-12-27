import '@fontsource/im-fell-english/400.css'
import '@fontsource/im-fell-english/400-italic.css'
import '@fontsource/alegreya-sans/500.css'
import '@fontsource/alegreya-sans/700.css'
import '@fontsource/alegreya-sans/800.css'
import './style.css'
import * as S from './sim.js'
import { createScene, hexX, hexZ } from './scene.js'
import { iconURL } from './icons.js'
import { portrait } from './portraits.js'
import { LANDINFO, ENDINGS, place, title } from './text.js'
import { sfx, wake, setMuted, setTense } from './audio.js'

const TEST = location.hash.startsWith('#test'), pace = location.hash === '#test-fast' ? .1 : 1
const $ = q => document.querySelector(q), wait = ms => new Promise(r => setTimeout(r, ms * pace))
const KEY = 'the-crease.v1'
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }
const meta = { atlas: {}, level: 0, top: 0, muted: false, taught: false, runs: 0, run: null, ...load() }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(meta)) } catch { /* private window: play on without saving */ } }

$('#ui').innerHTML = `
<div id="float"></div><div id="year"></div><div id="top"></div><div id="menu"></div><div id="cW" class="card W" data-tip="W"></div><div id="cE" class="card E" data-tip="E"></div>
<div id="tools"></div><div id="hint" role="status"></div><div id="bottom"></div><div id="tip"></div><div id="title"></div><div id="modal" role="dialog"></div>`
const view = createScene($('#c'))
let s = null, fc = null, st = null, busy = false, playing = false, hover = -1, drag = null, sel = null, lesson = 0

const SVG = { pause: '<path d="M6 4v14M15 4v14" stroke-width="4"/>', help: '<path d="M6 7c0-6 10-6 10 0 0 4-5 3-5 8M11 18v2" stroke-width="3" fill="none"/>', on: '<path d="M3 8h4l6-5v16l-6-5H3zM16 7c2 2 2 6 0 8M18 4c4 4 4 10 0 14" stroke-width="2" fill="none"/>', off: '<path d="M3 8h4l6-5v16l-6-5H3zM16 8l5 6M21 8l-5 6" stroke-width="2" fill="none"/>' }
const svg = k => `<svg viewBox="0 0 22 22" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${SVG[k]}</svg>`
function drawMenu() {
  $('#menu').innerHTML = `<button data-do="help" title="Field notes (H)" aria-label="Field notes">${svg('help')}</button><button data-do="mute" title="Sound (M)" aria-label="${meta.muted ? 'Turn sound on' : 'Turn sound off'}">${svg(meta.muted ? 'off' : 'on')}</button><button data-do="pause" title="Pause (P)" aria-label="Pause">${svg('pause')}</button>`
}

// ---------- drawing the state ----------
function refresh(animate) {
  st = S.statuses(s); fc = S.resolve(s)
  if (s.ending) fc = { ...fc, next: s, mood: { W: [], E: [] }, commons: S.commons(s), citizens: S.citizens(s), looks: [], events: [] }
  view.setLines(s); view.sync(s, st, animate); view.setFlag(s.flag ? s.capital : -1, false); paint(); hud()
}
function paint() {
  view.paintMap(s, st, { looks: fc.looks })
  const L = [], used = new Map()
  const at = (kind, i, o = {}) => { const n = used.get(i) || 0; used.set(i, n + 1); L.push({ kind, i, dx: n * .62, ...o }) }
  for (const side of S.SIDES) if (s.intent[side].kind === 'covet') at('covet' + side, s.intent[side].hex, { y: 1.75 })
  for (const e of fc.events) {
    if (['mend', 'brawl', 'wait', 'gossip'].includes(e.t)) at(e.t, e.i)
    if (e.t === 'seen') at('seen', e.i, { size: .84 })
    if (e.t === 'grow' || e.t === 'soon') at(e.t, e.i, { size: .5, y: 1.2 })
  }
  for (const l of fc.looks) L.push({ kind: l.drunk ? 'drunk' : l.seen.length ? 'seen' : 'hidden', x: view.markX(l.side), y: 1.55, z: hexZ(l.row) + .1, size: .72 })
  for (const side of S.SIDES) if (s.intent[side].kind === 'garrison') L.push({ kind: 'garrison', x: view.markX(side) + (side === 'W' ? .7 : -.7), y: 1.2, z: hexZ(s.intent[side].row), size: .6 })
  view.setIcons(busy ? [] : L)
}
const sign = n => n > 0 ? '+' + n : String(n).replace('-', '−')
function pips(now, next) { let h = ''; for (let i = 0; i < 10; i++) h += `<i class="${i < now ? 'on' : ''} ${i >= next && i < now ? 'lose' : ''} ${i >= now && i < next ? 'gain' : ''}"></i>`; return `<div class="pips">${h}</div>` }
function intentText(side) {
  const it = s.intent[side]
  if (it.kind === 'covet') return ['covet' + side, `<b>Covets ${title(s, it.hex)}.</b> On this crown’s map: +2 mood. If not: −1.`]
  if (it.kind === 'garrison') return ['garrison', `<b>Garrison on the march.</b> Quarrels in the marked row will brawl.`]
  if (it.kind === 'census') return ['seen', it.claimed ? '<b>Has claimed your fullest row,</b> and is watching to see if you take it back.' : it.flag ? '<b>Looking for the flag.</b> Someone is inspecting your next fullest row.' : `<b>Census.</b> A second row gets inspected.`]
  return ['parade', `<b>Victory parade.</b> Wants 3 more land, this year only.`]
}
function hud() {
  const nx = fc.next
  for (const side of S.SIDES) {
    const R = S.RULERS[s.rulers[side]], want = s.want[side] + (s.intent[side].kind === 'parade' ? 3 : 0), m = {}
    for (const w of fc.mood[side]) m[w.why] = (m[w.why] || 0) + w.n
    const d = nx.mood[side] - s.mood[side], [ic, tx] = intentText(side)
    $('#c' + side).innerHTML = `<div class="who">${portrait(s.rulers[side], side)}<div><h2>${R.name}</h2><small>${R.title}</small></div></div>
      <div class="trait">${R.trait}</div>
      <div class="row"><b>Mood ${s.mood[side]}</b><span class="d ${d < 0 ? 'dn' : 'up'}">${d ? sign(d) + ' this year' : 'no change'}</span></div>${pips(s.mood[side], nx.mood[side])}
      <div class="row" style="margin-top:6px"><span>Wants land worth <b>${want}</b></span></div><div class="row"><span>Its map shows <b class="${fc.show[side] >= want ? 'up' : 'dn'}">${fc.show[side]}</b></span></div>
      <ul class="why">${Object.entries(m).map(([w, n]) => `<li><b class="${n > 0 ? 'up' : 'dn'}">${sign(n)}</b>${w}</li>`).join('')}</ul>
      <div class="intent"><img src="${iconURL(ic)}" alt=""><span>${tx}</span></div>${s.ending ? '' : '<div class="ask">What would cheer this crown up?</div>'}`
  }
  const cz = S.citizens(s), pc = (a, b) => Math.min(100, a / b * 100) + '%', cm = S.commons(s)
  const n2 = nx.suspicion
  $('#top').innerHTML = `
    <div class="goal" style="--c:#4d8a58" data-tip="open"><div class="row"><span class="fell">The Open Border</span><b>${cm}${fc.commons > cm ? ` <span class="up">+${fc.commons - cm}</span>` : ''} / ${s.need.commons}</b></div><div class="how">Cross the threads</div><div class="bar"><i class="next" style="width:${pc(fc.commons, s.need.commons)}"></i><i class="now" style="width:${pc(cm, s.need.commons)}"></i></div></div>
    <div class="susp ${n2 >= 8 ? 'hot' : ''}" data-tip="susp"><div class="row"><span class="fell">Suspicion</span><b>${s.suspicion}${n2 !== s.suspicion ? ` <span class="${n2 > s.suspicion ? 'dn' : 'up'}">${sign(n2 - s.suspicion)}</span>` : ''} / 10</b></div><div class="how">Full means found out</div><div class="bar" style="--c:#c2352b"><i class="next" style="width:${n2 * 10}%"></i><i class="now" style="width:${Math.min(n2, s.suspicion) * 10}%"></i></div></div>
    <div class="goal ${s.flag ? 'flag' : ''}" style="--c:#d9981f" data-tip="crease"><div class="row"><span class="fell">The Crease</span><b>${cz}${fc.citizens !== cz ? ` <span class="${fc.citizens > cz ? 'up' : 'dn'}">${sign(fc.citizens - cz)}</span>` : ''} / ${s.need.citizens}</b></div><div class="how">${s.flag ? '<b>Flag up: hold it this year</b>' : 'Part the threads'}</div><div class="bar"><i class="next" style="width:${pc(fc.citizens, s.need.citizens)}"></i><i class="now" style="width:${pc(Math.min(cz, fc.citizens), s.need.citizens)}"></i></div></div>`
  $('#year').innerHTML = `<div><span class="fell">${s.year > S.YEARS ? "One last year" : `Year ${s.year} of ${S.YEARS}`}</span><div>${S.LEVELS[s.level].name}</div></div>`
  const left = S.inkLeft(s), doom = nx.ending && !ENDINGS[nx.ending].win && nx.ending !== 'pension'
  $('#bottom').innerHTML = `<div><div>Ink: ${left} of ${s.ink}</div><div class="drops">${Array.from({ length: s.ink }, (_, i) => `<i class="${i < left ? '' : 'off'}"></i>`).join('')}</div></div>
    <button class="btn alt" data-do="undo" ${left === s.ink || busy ? 'disabled' : ''} title="Z">Put back</button>
    <button class="btn" data-do="seal" ${busy ? 'disabled' : ''} title="Space">${doom ? (nx.ending === 'war' ? 'Seal it (this means war)' : 'Seal it (you’ll be found out)') : nx.ending && ENDINGS[nx.ending].win ? 'Seal it, and win' : fc.raised ? 'Seal it, and raise the flag' : fc.lowered ? 'Seal it (the flag comes down)' : 'Seal the year'}</button>`
  $('#tools').innerHTML = s.tools.map(t => `<div class="tool"><b>${S.TOOLS[t].name}</b>${t === 'wax' && s.waxUsed ? 'Broken.' : S.TOOLS[t].text}</div>`).join('')
  setTense(Math.max(s.suspicion / 10, 1 - Math.min(s.mood.W, s.mood.E) / 5))
}

// ---------- tooltips ----------
const STATUS = { W: 'On the Carmine map', E: 'On the Cobalt map', X: 'Contested: on both maps', C: 'Common ground: counts for both crowns, for good', O: 'In the Crease: on neither map' }
function tipHex(i) {
  const h = s.hex[i], L = S.LAND[h.land], v = st[i], inf = LANDINFO[h.land]
  let f = ''
  if (v === 'X') f = S.quarrel(s, i, st).why
  else if (v === 'O') {
    const seen = fc.looks.find(l => l.seen.includes(i)), g = S.growth(s, i, st), soon = !g && S.room(s, i, st), look = fc.looks.find(l => l.row === S.rc(i)[0])
    f = (seen ? `Will be seen this year: +${Math.max(1, h.houses)} suspicion. ` : look && !look.drunk && h.land !== 'mountain' ? 'Hidden from this year’s inspection. ' : '') + (soon ? 'Word is getting round. People arrive next year.' : g ? `${g} more ${g > 1 ? 'houses' : 'house'} this year.` : h.land === 'mountain' ? '' : h.houses ? 'As full as it gets for now. More open neighbours make more room.' : 'Nobody settles here yet: it needs a landmark or houses next door.')
  } else if (h.houses && v !== 'C') f = 'One house a year packs up under a crown.'
  return `<h3>${title(s, i)}</h3><p>${STATUS[v]}</p><p>Worth ${S.worth(s, i, 'W')}${S.worth(s, i, 'W') !== S.worth(s, i, 'E') ? ` to Carmine, ${S.worth(s, i, 'E')} to Cobalt` : ''}${h.houses ? `, with ${h.houses} ${h.houses > 1 ? 'houses' : 'house'}` : ''}${h.graves ? ', and graves neither crown forgets' : ''}</p><p>${inf[0]}</p><p>${inf[1]}</p>${f ? `<p class="f">${f}</p>` : ''}`
}
const TIPS = {
  open: () => `<h3>The Open Border</h3><p>Cross the threads so land is on both maps. A small quarrel mends after two years if both crowns are at mood 5 or more.</p><p>More than 2 quarrels at once costs both crowns 1 mood for each extra.</p>`,
  crease: () => `<h3>The Crease</h3><p>Part the threads so land is on neither map. It takes a year for word to get round. Then people settle at landmarks, and after that beside each other. Each house is a citizen.</p><p>${s.need.citizens} citizens raise a flag. One crown claims your fullest row, and the other inspects the next. End that year with ${s.need.citizens} citizens in the Crease and you win. You get 3 extra ink for it.</p>`,
  W: () => cheer('W'), E: () => cheer('E'),
  susp: () => `<h3>Suspicion</h3><p>Surveyors walk one row a year, marked with dashed lines. Each open Crease hex they see adds 1, or 1 per house.</p><p>Every 5 citizens add 1 a year in chimney smoke. A clean year takes 1 off. At 10 you’re found out.</p>`,
}
// "How do I raise a mood on purpose?" The answer, for this crown, this year.
function cheer(side) {
  const T = {
    covet: w => ['+2', `Put ${title(s, w.hex)} on this map, instead of −1 for refusing.`],
    land: w => ['+1', `Show ${w.n} more worth of land. Every 6 closer saves 1 mood.`],
    stones: w => ['+1', `Run this thread along either side of ${title(s, w.hex)}.`],
    market: w => ['+1', `Put ${title(s, w.hex)} on both maps. Both crowns gain.`],
    brawl: () => ['+1', 'Stop a brawl: point at the crossed swords to see why.'],
    alarm: () => ['+1', 'Fewer quarrels at once. Two is plenty.'],
  }, L = S.wishes(s, side, fc, st).slice(0, 5).map(w => T[w.t](w))
  return `<h3>To cheer up ${S.RULERS[s.rulers[side]].name}</h3>${L.map(([n, t]) => `<p><b>${n}</b> ${t}</p>`).join('') || '<p>Nothing more this year. Happy is happy.</p>'}<p class="f">Crossing the threads shows the same land to both crowns at once. Woods are the safest place to do it.</p>`
}
function showTip(html, x, y) { const t = $('#tip'); t.innerHTML = html; t.style.display = 'block'; t.classList.toggle('dock', x === undefined); if (x === undefined) { t.style.left = t.style.top = ''; return } const w = t.offsetWidth, h = t.offsetHeight; t.style.left = Math.min(innerWidth - w - 8, x + 22) + 'px'; t.style.top = Math.max(8, Math.min(innerHeight - h - 8, y + 18)) + 'px' }
const hideTip = () => { $('#tip').style.display = 'none' }

// ---------- first run: teach by doing ----------
function teach() {
  const h = $('#hint'); if (playing && !busy && s.flag) { h.innerHTML = `<b>The flag of ${place(s, s.capital)} is up, and everyone has seen it.</b> ${S.RULERS[s.rulers[s.claims[0].side]].name} sent your map back with your fullest row claimed. Take some of it back, or do without. End this year with ${s.need.citizens} citizens in the Crease and it’s a country.`; return }
  if (playing && !busy && fc.raised) { h.innerHTML = '<b>This raises a flag.</b> One crown will claim your fullest row, and the other will inspect the next. Then you have one year to prove it’s a country.'; return }
  if (meta.taught || !playing || busy) { h.textContent = ''; return }
  const X = st.includes('X'), O = st.includes('O'), T = t => { h.innerHTML = t + '<button data-do="skip">Skip hints</button>' }
  if (s.year === 1) {
    if (lesson === 0) { if (X || O || S.inkLeft(s) < s.ink) lesson = 1; else return T(`Both crowns want <b>${title(s, s.intent.W.hex)}</b>. The red thread is the border Carmine sees. The blue is the one Cobalt sees. <b>Drag a pin sideways</b> and decide who gets it.`) }
    if (X) return T(`Both maps show it, so both crowns think it’s theirs. <b>Cross the threads</b> like this and small quarrels turn into common ground. ${s.need.commons} of those and there’s no border left: <b>that’s one way to win.</b>`)
    if (O) return T(`Now it’s on neither map. <b>Part the threads</b> like this and people move in from next year. ${s.need.citizens} of them make a secret country: <b>that’s one way to win.</b>`)
    return T('That’s the honest way, and it never wins. <b>Cross the threads</b> so both maps show some land, or <b>part them</b> so neither does. Each is a way to win.')
  }
  if (s.year === 2) return T('A crown at mood 0 means war. <b>Point at a crown’s card to see what would cheer it up.</b> Land it covets is worth 2, and crossing the threads pleases both at once.')
  if (s.year === 3) return T(O ? 'Surveyors inspect the dashed rows. An eye over the Crease means you’ll be seen. Close the gap in that row this year, or use woods and chapels to hide it.' : 'Keep quarrels small: a hex with two quarrelling neighbours ends in a brawl. Point at any hex to see why.')
  meta.taught = true; save(); h.textContent = ''
}

// ---------- moving threads ----------
function move(side, row, to) {
  if (busy || !playing) return
  const before = (side === 'W' ? s.w : s.e)[row]
  if (S.moveThread(s, side, row, to)) { sfx.thread(side, 14 - row); meta.run = s; save(); refresh(true); teach() }
  else if (to !== before && S.inkLeft(s) === 0 && !drag?.told) { if (drag) drag.told = true; sfx.stuck(); const b = $('#bottom').getBoundingClientRect(); float('Out of ink', b.left + 60, b.top - 16) }
}
function float(text, x, y, c) { const d = document.createElement('div'); d.className = 'fl'; d.textContent = text; d.style.left = x + 'px'; d.style.top = y + 'px'; if (c) d.style.color = c; $('#float').append(d); setTimeout(() => d.remove(), 1400) }
const floatHex = (t, i, c) => { const [r, k] = S.rc(i), [x, y] = view.project({ x: hexX(r, k), y: 1.2, z: hexZ(r), clone() { return this } }); float(t, x, y, c) }

// ---------- the year turns ----------
async function seal() {
  if (busy || !playing || $('#modal').classList.contains('on')) return
  busy = true; drag = null; sel = null; view.setActive(null); view.setHover(hover = -1); hideTip(); teach()
  const run = s, before = { ...s.mood }, out = S.endYear(s)
  // The result is saved before the show starts, so closing the tab here loses nothing.
  s = out.next; meta.run = s.ending ? null : s
  if (s.ending) record(s)
  save()
  const mark = document.createElement('div'); mark.className = 'stamp'; mark.textContent = 'Sealed'; $('#ui').append(mark); setTimeout(() => mark.remove(), 1000); sfx.stamp(); view.shake(1); view.setIcons([]); $('#bottom .btn:last-child').disabled = true
  await wait(650)
  const ev = out.events, old = run, tmp = { ...old, hex: old.hex.map(h => ({ ...h })) }, ost = S.statuses(old)
  const set = i => { tmp.hex[i] = { ...s.hex[i] } }
  const group = async (types, f, gap) => { const g = ev.filter(e => types.includes(e.t)); for (const e of g) { if (e.i !== undefined) set(e.i); f(e); const nst = ost.slice(); tmp.hex.forEach((h, i) => { if (h.common) nst[i] = 'C' }); view.sync(tmp, nst, true); await wait(Math.min(gap, 900 / g.length)) } if (g.length) await wait(160) }
  await group(['wait'], () => sfx.arrive(), 130)
  await group(['mend'], e => { sfx.mend(); view.burstAt(e.i, ['#f4d06a', '#58994f']); floatHex('Shared', e.i, '#d8f5c8') }, 330)
  await group(['brawl'], e => { sfx.brawl(); view.shake(1.6); view.burstAt(e.i, ['#8a2a20', '#6b5040'], 34, 4); floatHex('Brawl!', e.i, '#ffb7a0') }, 380)
  await group(['seen'], e => { sfx.seen(); view.burstAt(e.i, ['#c2352b'], 12); floatHex('Seen +' + e.n, e.i, '#ffb7a0') }, 260)
  if (out.lowered) { view.setFlag(-1); sfx.bad(); const [x, y] = view.project({ x: 0, y: 1, z: 0 }); float('The flag comes down', x, y, '#ffb7a0'); await wait(500) }
  await group(['grow'], e => { sfx.grow(e.i); view.burstAt(e.i, ['#fff0b8'], 8, 2) }, 90)
  for (const side of S.SIDES) { const d = s.mood[side] - before[side], b = $('#c' + side).getBoundingClientRect(); if (d) float(sign(d) + ' mood', b.left + b.width / 2, b.top + 130, d > 0 ? '#d8f5c8' : '#ffb7a0') }
  if (s.mood.W + s.mood.E >= before.W + before.E) sfx.good(); else sfx.bad()
  await wait(420)
  if (out.raised && !s.ending) { const i = s.capital; view.setFlag(i, true); sfx.mend(); await wait(900); sfx.win(); view.burstAt(i, ['#f2b632', '#fff0b8'], 40, 5); floatHex(`The flag of ${place(s, i)}`, i, '#ffe08a'); await wait(1100)
    const c = out.corrected[0], [x, y] = view.project({ x: 0, y: 1, z: hexZ(c.row) }); view.setLines(s); sfx.brawl(); view.shake(1.5); float(`${S.RULERS[s.rulers[c.side]].name} claims this row`, x, y, '#ffb7a0'); await wait(1200) }
  busy = false
  if (s.ending) { playing = false; refresh(false); view.setIcons([]); $('#bottom').style.visibility = 'hidden'; return finish(out, before) }
  if (out.split) { const [x, y] = view.project({ x: 0, y: 1, z: 0 }); float('The crowns no longer touch. Neither grows greedier this year.', x, y) }
  view.syncMargin(s, true); refresh(true); if (s.offer) offer(); teach()
}
let unlocked = false
function record(run) {
  meta.atlas[run.ending] = (meta.atlas[run.ending] || 0) + 1; meta.runs++; unlocked = false
  if (run.ending !== 'pension') meta.taught = meta.taught || run.year > 3
  if (ENDINGS[run.ending].win && run.level === meta.top && meta.top < S.LEVELS.length - 1) { meta.top++; unlocked = true }
}
function modal(html) { $('#modal').innerHTML = `<div class="sheet">${html}</div>`; $('#modal').classList.add('on'); $('#modal button')?.focus({ preventScroll: true }) }
const close = () => { $('#modal').style.display = ''; $('#modal').classList.remove('on') }
// Say what did it, so the next run can go differently.
function because(out, before) {
  if (s.ending === 'war') return S.SIDES.filter(k => s.mood[k] === 0).map(k => { const w = {}; out.mood[k].filter(m => m.n < 0).forEach(m => { w[m.why] = (w[m.why] || 0) + m.n }); return `<b>${S.RULERS[s.rulers[k]].name} marched.</b> Mood was ${before[k]}. ${Object.entries(w).map(([a, n]) => `${sign(n)} ${a}`).join(', ')}.` }).join('<br>')
  if (s.ending === 'found') return `<b>What gave you away this year:</b> ${[out.seen && `surveyors saw the Crease (+${out.seen})`, out.smoke && `chimney smoke (+${out.smoke})`, out.gossip && `smugglers’ gossip (+${out.gossip})`].filter(Boolean).join(', ')}.`
  if (s.ending === 'crease' || s.ending === 'free') { const i = S.capital(s, st); return `<b>The people have named it ${place(s, i)}</b>, after the first street anybody built there.` }
  return ''
}
async function finish(out, before) {
  const e = ENDINGS[s.ending]
  if (e.win) { sfx.win(); await view.celebrate(s.ending, S.capital(s, st), () => view.paintMap(s, st, { looks: [], open: s.ending === 'open' })) } else { sfx.lose(); await wait(700) }
  if (playing) return
  modal(`<h1>${e.name}</h1><p>${e.text}</p><p>${because(out, before)}</p><p>Year ${s.year} · ${S.commons(s)} common ground · ${S.citizens(s)} citizens · suspicion ${s.suspicion}</p>${unlocked ? `<p><b>New posting: ${S.LEVELS[meta.top].name}.</b> ${S.LEVELS[meta.top].text}</p>` : ''}${atlas()}
    <div class="btns"><button class="btn" data-do="${unlocked ? 'promote' : 'new'}">${unlocked ? 'Take the promotion' : 'New commission'}</button><button class="btn alt" data-do="same">Same map again</button><button class="btn alt" data-do="admire">Look at the map</button><button class="btn alt" data-do="title">Title</button></div>`)
}
const atlas = () => `<div class="atlas">${Object.entries(ENDINGS).map(([k, e]) => meta.atlas[k] ? `<div><b>${e.name}</b>${meta.atlas[k] > 1 ? ' ×' + meta.atlas[k] : ''}</div>` : `<div class="no">${e.hint}</div>`).join('')}</div>`
function offer() {
  modal(`<h1>A parcel arrives</h1><p>Your suppliers know what sort of cartographer you are. Keep one.</p><div class="offers">${s.offer.map((t, i) => `<button class="offer" data-tool="${t}"><b>${S.TOOLS[t].name}</b>${S.TOOLS[t].text}</button>`).join('')}</div><div class="btns"><button class="btn alt" data-do="peek">Look at the map first</button></div>`)
  $('#modal .offer').focus({ preventScroll: true })
}
function notes() {
  const I = (k, t) => `<p><img src="${iconURL(k)}" alt="">${t}</p>`
  modal(`<h1>Field notes</h1><div class="notes">
  <div><h3>Two maps</h3><p>Red is the border Carmine sees, blue the one Cobalt sees. Moving a pin one hex costs 1 ink. Everything the map forecasts will happen.</p></div>
  <div><h3>Lose by</h3><p>A crown’s mood reaching 0, or suspicion reaching 10. Point at a crown’s card to see what would cheer it up.</p></div>
  <div><h3>Cross them: quarrels</h3>${I('wait', 'Patrols arrive. Settled next year.')}${I('mend', 'Becomes common ground, for good.')}${I('brawl', 'Graves, and both moods drop.')}<p>Quarrels brawl if either mood is under 5, or if two or more quarrels sit next to them. Common ground next door cancels one out.</p></div>
  <div><h3>Part them: the Crease</h3>${I('soon', 'Newly opened. People come next year.')}${I('grow', 'People move in: landmarks first, then next door.')}${I('seen', 'A surveyor will see this.')}${I('hidden', 'A surveyor will see nothing in this row.')}<p>Each hex holds as many houses as it has Crease neighbours, up to 3. Enough citizens raise a flag. One crown claims your fullest row and the other inspects the next. Hold on through that year and you win.</p></div>
  <div><h3>Keys</h3><p><kbd>↑</kbd> <kbd>↓</kbd> row, <kbd>←</kbd> <kbd>→</kbd> move, <kbd>Tab</kbd> other thread, <kbd>Space</kbd> seal, <kbd>Z</kbd> put back, <kbd>P</kbd> pause, <kbd>M</kbd> sound</p></div>
  <div><h3>Landmarks</h3><p>Point at anything on the map to see what it does on both maps, and on neither.</p></div></div>
  <div class="btns"><button class="btn" data-do="close">Back to the map</button></div>`)
}
function pause() { modal(`<h1>Paused</h1><p>Your run is saved. You can close the tab.</p><div class="btns"><button class="btn" data-do="close">Carry on</button><button class="btn alt" data-do="help">Field notes</button><button class="btn alt" data-do="mute">Sound: ${meta.muted ? 'off' : 'on'}</button><button class="btn alt" data-do="new">Restart, new map</button><button class="btn alt" data-do="title">Title</button></div>`) }

function begin(run) {
  s = run; playing = true; busy = false; lesson = 0; close(); $('#title').classList.remove('on'); show(true)
  view.setLand(s, i => place(s, i)); view.syncMargin(s, false); refresh(false); meta.run = s; save(); if (s.offer) offer(); teach()
}
const seed = () => Math.floor(Math.random() * 1e9)
const show = on => { for (const q of ['#year', '#top', '#cW', '#cE', '#tools', '#bottom', '#hint']) $(q).style.visibility = on ? '' : 'hidden' }
function titleScreen() {
  close(); playing = false; show(false); hideTip()
  const demo = meta.run || S.newGame(20260)
  s = { ...demo, w: demo.w.slice(), e: demo.e.slice() }; if (!meta.run) { s.w = s.w.map((v, r) => r > 4 ? v + 1 : v - (r > 0 && r < 4 ? 1 : 0)); s.e = s.e.map((v, r) => r > 0 && r < 4 ? v + 1 : v) }
  st = S.statuses(s); view.setLand(s, i => place(s, i)); view.setLines(s); view.setFlag(s.flag ? s.capital : -1); view.sync(s, st, false); view.syncMargin(s, false); view.paintMap(s, st, { looks: [] }); view.setIcons([])
  $('#title').innerHTML = `<h1>The<br>Crease</h1><p>You draw the border between two rival crowns. You draw it twice, once for each of them. The maps don’t have to agree.</p><p class="two"><b>Cross the lines</b> until there’s no border left.<br><b>Part them</b>, and grow a secret country in the gap.</p>
  <div class="btns">${meta.run ? `<button class="btn" data-do="resume">Carry on, year ${meta.run.year}</button><button class="btn alt" data-do="new">New commission</button>` : '<button class="btn" data-do="new">Take the commission</button>'}</div>
  <div class="levels">${S.LEVELS.map((l, i) => `<button data-level="${i}" class="${i === meta.level ? 'on' : ''}" ${i > meta.top ? 'disabled title="Win the posting before this one"' : ''}>${l.name}</button>`).join('')}</div><div>${S.LEVELS[meta.level].text}</div>${meta.runs ? atlas() : ''}`
  $('#title').classList.add('on')
}

// ---------- input ----------
const DO = {
  admire() { $('#modal').style.display = 'none'; $('#hint').innerHTML = 'Your last map. <button data-do="back">Back</button>'; $('#hint').style.visibility = '' }, back() { $('#modal').style.display = ''; $('#hint').textContent = '' },
  seal, undo() { s.w = s.w0.slice(); s.e = s.e0.slice(); sfx.click(); meta.run = s; save(); refresh(true); teach() },
  help: notes, close, pause, title: titleScreen, resume: () => begin(meta.run), peek() { close(); $('#hint').innerHTML = 'Choosing a parcel <button data-do="offer">Open it</button>' }, offer() { $('#hint').textContent = ''; offer() },
  new: () => begin(S.newGame(seed(), meta.level)), same: () => begin(S.newGame(s.seed, s.level)), promote() { meta.level = meta.top; begin(S.newGame(seed(), meta.level)) },
  mute() { meta.muted = !meta.muted; setMuted(meta.muted); save(); drawMenu(); if ($('#modal').classList.contains('on') && $('#modal h1')?.textContent === 'Paused') pause() },
  skip() { meta.taught = true; save(); teach() },
}
addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; wake(); setMuted(meta.muted)
  if (b.dataset.tool) { S.takeTool(s, b.dataset.tool); sfx.good(); close(); meta.run = s; save(); refresh(true); teach(); return }
  if (b.dataset.level) { meta.level = +b.dataset.level; save(); sfx.click(); titleScreen(); return }
  if (b.dataset.do) { if (b.dataset.do !== 'seal') sfx.click(); if (['pause', 'help'].includes(b.dataset.do) && (busy || (!playing && !$('#title').classList.contains('on')))) return; if (b.dataset.do === 'seal' && s.offer) return offer(); DO[b.dataset.do](); if (document.activeElement === b) b.blur() }
})
const cv = $('#c')
cv.addEventListener('pointerdown', e => { wake(); if (!playing || busy) return; const p = view.pinAt(e.clientX, e.clientY, e.pointerType === 'touch' ? 44 : 32); if (p) { drag = p; sel = p; view.setActive(p); cv.setPointerCapture(e.pointerId); sfx.click(); hideTip() } })
cv.addEventListener('pointermove', e => {
  view.look(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); if (!playing || busy) return
  if (drag) { const to = view.lineAt(e.clientX, e.clientY, drag.row); if (to !== (drag.side === 'W' ? s.w : s.e)[drag.row]) move(drag.side, drag.row, to); return }
  const p = view.pinAt(e.clientX, e.clientY); view.setActive(p || sel); cv.style.cursor = p ? 'ew-resize' : ''
  const h = p ? -1 : view.hexAt(e.clientX, e.clientY); if (h !== hover) { hover = h; view.setHover(h) }
  if (h >= 0) showTip(tipHex(h)); else hideTip()
})
const up = () => { drag = null; cv.style.cursor = '' }
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { if (!drag) hideTip() })
$('#ui').addEventListener('pointermove', e => { const t = e.target.closest('[data-tip]'); if (t) { const card = t.classList.contains('card') && t.getBoundingClientRect(); showTip(TIPS[t.dataset.tip](), card ? (t.id === 'cW' ? card.right - 12 : card.left - 298) : e.clientX, card ? card.top + 90 : e.clientY) } else if (e.target !== cv) hideTip() })
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  const open = $('#modal').classList.contains('on'), k = e.key.toLowerCase()
  if (k === 'm') return DO.mute()
  if ((k === 'p' || k === 'escape') && !busy) { if (open) { if ($('#modal h1').textContent.match(/Paused|Field/)) { close(); if (s?.offer && playing) offer() } } else if (playing) pause(); return }
  if (open || !playing || busy) return
  if (k === 'h') return notes()
  if (k === 'z') return DO.undo()
  if (k === ' ' || k === 'enter') { if (document.activeElement?.tagName === 'BUTTON' && document.activeElement !== document.body) return; e.preventDefault(); wake(); setMuted(meta.muted); return s.offer ? offer() : seal() }
  if (k.startsWith('arrow') || k === 'tab') {
    e.preventDefault(); wake(); setMuted(meta.muted)
    if (!sel) sel = { side: 'W', row: 3 }
    else if (k === 'tab') sel = { side: sel.side === 'W' ? 'E' : 'W', row: sel.row }
    else if (k === 'arrowup') sel = { ...sel, row: Math.max(0, sel.row - 1) }
    else if (k === 'arrowdown') sel = { ...sel, row: Math.min(S.ROWS - 1, sel.row + 1) }
    else move(sel.side, sel.row, (sel.side === 'W' ? s.w : s.e)[sel.row] + (k === 'arrowleft' ? -1 : 1))
    view.setActive(sel)
  }
})
drawMenu(); setMuted(meta.muted)
Promise.race([Promise.all(['24px "IM Fell English"', 'italic 24px "IM Fell English"'].map(f => document.fonts.load(f))), wait(1500)]).finally(titleScreen)
if (TEST) window.game = { get s() { return s }, get busy() { return busy }, view, begin, S, refresh, seal, meta }
