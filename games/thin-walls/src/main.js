import { engineInit, setCanvasFixedSize, setCanvasPixelRatio, setTilesPixelated, setShowSplashScreen, setFontDefault, setCameraPos, setCameraScale, vec2, timeDelta, mousePosScreen, mouseWasPressed, mouseWasReleased, mouseIsDown, keyWasPressed, setCursor, readSaveData, writeSaveData, setInputWASDEmulateDirection } from 'littlejsengine'
import '@fontsource/caprasimo/latin-400.css'
import '@fontsource/cabin/latin-500.css'
import '@fontsource/cabin/latin-700.css'
import * as S from './sim.js'
import * as A from './art.js'
import * as View from './view.js'
import * as UI from './ui.js'
import * as Au from './audio.js'
import { LODGERS, SECRETS, ROOMS, COLS, ROWS } from './data.js'

const SAVE = 'thin-walls-1', RUN = 'thin-walls-run-1', FIRST = 5933
let s = null
const app = { screen: 'title', modal: null, paused: true, speed: 1, muted: false, focus: null, carry: null, dragging: false, over: null, preview: null, kb: null, valve: null, tip: null, endT: 0, fresh: { unlocked: [], secrets: [] }, coach: {}, sel: null }
app.profile = readSaveData(SAVE, { nights: 0, hush: 0, chorus: 0, secrets: [], unlocked: [], muted: false, stars: 0, seeds: 0 })
app.muted = !!app.profile.muted
const saveProfile = () => writeSaveData(SAVE, app.profile)
const strip = q => ({ ...q, sources: undefined, best: undefined, lodgers: q.lodgers.map(({ hears, worst, ...l }) => l) })
const saveRun = () => { if (app.screen == 'night' && s) writeSaveData(RUN, { s: s.over ? null : strip(s) }) }   // the title screen's house is only for show
const loadRun = () => { const r = readSaveData(RUN, { s: null }); return r.s && r.s.v == 1 && !r.s.over ? r.s : null }

function open(seed, unl = app.profile.unlocked) { // a new night in a new or known house
  s = S.newNight(seed, [...unl]); enter(); app.paused = true
}
function enter() {
  View.clearWeather(); View.newHouse(s); S.refresh(s); Au.newSong(s.seed); for (const l of s.lodgers) Au.prepare(l.id); s.door?.ids.forEach(Au.prepare); s.fixtures.forEach(f => Au.prepare('fx_' + f.type)); s.events.forEach(e => Au.prepare(e.id))
  Object.assign(app, { screen: 'night', modal: null, focus: null, sel: null, carry: null, dragging: false, over: null, preview: null, kb: null, endT: 0, seen: s.logN || 0, coach: {}, fresh: { unlocked: [], secrets: [] } })
}
function freshSeed() { return app.profile.nights == 0 && !app.profile.seeds ? (app.profile.seeds = 1, FIRST) : 100 + Math.floor(Math.random() * 899999) }
function toTitle() { saveRun(); const r = loadRun(); app.canContinue = !!r; app.savedT = r?.t || 0; app.screen = 'title'; app.modal = null; app.paused = true; if (!s || s.over) demo() }
function demo() { s = S.newNight(41, []); const ids = ['oakes', 'cogg', 'brill', 'quill', 'lull', 'biscuit', 'vesper', 'odile'], rs = [9, 0, 11, 6, 4, 3, 8, 2]; s.door = null; s.lodgers = ids.map((id, i) => ({ id, room: rs[i], asleep: ['oakes', 'lull', 'biscuit'].includes(id), drowsy: 30, rest: 70, temper: 0, coffee: 0, since: 0 })); View.clearWeather(); View.newHouse(s); S.refresh(s); Au.newSong(41) }

function act(id) { // every button and key ends up here
  const no = () => Au.play('no')
  const [k, who] = id.split(':')
  if (k == 'sound') { app.muted = !app.muted; Au.setMuted(app.muted); app.profile.muted = app.muted; saveProfile(); return }
  if (k == 'new') { app.profile.seeds = app.profile.seeds || 0; open(freshSeed()); saveProfile(); return Au.play('bell', .5) }
  if (k == 'continue') { const r = loadRun(); if (r) { s = r; enter(); app.paused = true } return }
  if (k == 'restart') { open(s.seed, s.unl); return Au.play('bell', .5) }
  if (k == 'help' || k == 'book') { app.back = app.modal; app.modal = k; return Au.play('pick') }
  if (k == 'menu') { app.modal = 'menu'; app.wasPaused = app.paused; app.paused = true; return Au.play('pick') }
  if (k == 'close') { app.modal = app.back && app.modal != app.back ? app.back : null; app.back = null; return Au.play('drop') }
  if (k == 'title') return toTitle()
  if (app.screen != 'night' || s.over) return
  if (k == 'pause') { app.paused = !app.paused; app.coach.ran = 1; return Au.play(app.paused ? 'drop' : 'pick') }
  if (k.startsWith('speed')) { app.speed = +k[5]; app.paused = false; app.coach.ran = 1; return Au.play('pick') }
  if (k.startsWith('valve')) { const i = +k[5]; if (S.valve(s, i)) { Au.play('valve'); app.coach.valve = 1 } return }
  if (k == 'refuse') return S.refuse(s) ? Au.play('drop') : no()
  if (k == 'count') { if (!S.countIn(s)) return no(); Au.play(s.singing ? 'count' : 'drop'); if (s.singing) for (const id of s.groove) View.burst(S.get(s, id).room, '#ffd451', 14); app.coach.sang = 1; return }
  if (k == 'cocoa' || k == 'coffee') { if (!S.serve(s, who, k)) return no(); Au.play('pour'); View.pop(S.get(s, who).room, k == 'cocoa' ? 'z' : 'i_thump', k == 'cocoa' ? '#a9c4ff' : '#ffcf8a', 1.4); app.coach.cup = 1; return }
}
function put(id, room) {
  const isNew = s.door?.ids.includes(id)
  if (!S.place(s, id, room)) { if (room != S.get(s, id)?.room) { Au.play('no'); app.nope = { room, t: 1.6 } } return false }
  Au.play('drop'); Au.prepare(id); app.coach[isNew ? 'placed' : 'moved'] = 1; app.sel = null; return true
}
const roomAt = m => { const c = Math.floor((m.x - A.HX) / A.RW), r = Math.floor((m.y - A.HY) / A.RH); return c >= 0 && c < COLS && r >= 0 && r < ROWS ? (ROWS - 1 - r) * COLS + c : null }
const doorAt = m => { if (!s.door || m.y < A.LOBBY.y + 4 || m.y > A.LOBBY.y + A.LOBBY.h) return null; const i = [0, 1].find(i => Math.abs(m.x - View.doorSpot(i).x) < 42); return i == null ? null : s.door.ids[i] }

let press = null
const sceneLen = () => UI.SCENE[s.over] || 0        // the ending plays before the card
function input() {
  const m = mousePosScreen, hit = [...UI.btns()].reverse().find(b => m.x >= b.x && m.x < b.x + b.w && m.y >= b.y && m.y < b.y + b.h), moved = press && Math.hypot(m.x - press.x, m.y - press.y) > 7
  const live = app.screen == 'night' && !app.modal && !s.over
  if (lastMouse.x != m.x || lastMouse.y != m.y) { if (Math.hypot(lastMouse.x - m.x, lastMouse.y - m.y) > 1) { app.kb = null; if (!app.dragging && app.carryKb) app.carry = null, app.carryKb = false } lastMouse = { x: m.x, y: m.y } }
  // keys
  if (keyWasPressed('KeyM')) act('sound')
  if (keyWasPressed('Escape')) { if (app.modal) act('close'); else if (app.carry || app.sel) { app.carry = app.sel = null; app.dragging = false } else if (app.screen == 'night' && !s.over) act('menu') }
  if (live) {
    if (keyWasPressed('Space')) act('pause')
    for (const n of [1, 2, 3]) if (keyWasPressed('Digit' + n)) act('speed' + n)
    if (keyWasPressed('KeyC')) act('count')
    ;['KeyZ', 'KeyX', 'KeyV'].forEach((k, i) => keyWasPressed(k) && act('valve' + i))
    if (app.focus && S.get(s, app.focus)) { if (keyWasPressed('KeyQ')) act('cocoa:' + app.focus); if (keyWasPressed('KeyE')) act('coffee:' + app.focus) }
    const dx = (keyWasPressed('ArrowRight') ? 1 : 0) - (keyWasPressed('ArrowLeft') ? 1 : 0), dy = (keyWasPressed('ArrowUp') ? 1 : 0) - (keyWasPressed('ArrowDown') ? 1 : 0)
    if (dx || dy) { if (app.kb == null) app.kb = s.door ? -1 : 0; else if (app.kb < 0) { if (dy > 0) app.kb = 0; else app.kb = dx > 0 ? -2 : -1 } else if (dy < 0 && app.kb < COLS) app.kb = s.door ? -1 : app.kb; else { const c = Math.max(0, Math.min(COLS - 1, S.colOf(app.kb) + dx)), r = Math.max(0, Math.min(ROWS - 1, S.rowOf(app.kb) + dy)); app.kb = r * COLS + c } }
    if (app.kb < 0 && !s.door) app.kb = 0
    if (app.kb != null && (keyWasPressed('Enter') || keyWasPressed('NumpadEnter'))) {
      const at = app.kb < 0 ? s.door?.ids[-1 - app.kb] : S.at(s, app.kb)?.id
      if (app.carry) { const c = app.carry; app.carry = null; app.carryKb = false; if (app.kb >= 0) put(c, app.kb) } else if (at) { app.carry = at; app.carryKb = true; Au.play('pick') }
    }
  }
  if ((app.screen == 'night') && !app.modal && keyWasPressed('KeyR')) act(s.over ? 'restart' : 'menu')
  if (app.screen == 'title' && !app.modal && (keyWasPressed('Enter') || keyWasPressed('Space'))) { act(app.canContinue ? 'continue' : 'new'); return }
  if (s.over && app.screen == 'night' && !app.modal) {
    if (app.endT < sceneLen()) { if (app.endT > .8 && (mouseWasPressed(0) || keyWasPressed('Enter') || keyWasPressed('Space'))) { app.endT = sceneLen(); return } }
    else if (app.endT > sceneLen() + 1.5 && keyWasPressed('Enter')) { act('new'); return }
  }
  // mouse
  const room = live ? roomAt(m) : null, person = live ? hit?.person || doorAt(m) || (room != null && !hit ? S.at(s, room)?.id : null) : null
  app.valve = live && hit?.valve != null ? hit.valve : null
  if (mouseWasPressed(0)) { press = { x: m.x, y: m.y, hit, person, room } }
  if (press && live && press.person && moved && !app.dragging && mouseIsDown(0)) { app.dragging = true; app.carry = press.person; Au.play('pick') }
  if (press && mouseWasReleased(0)) {
    const p = press; press = null
    if (app.dragging) { const c = app.carry; app.dragging = false; app.carry = null; if (room != null) put(c, room); else if (roomAt(m) == null) Au.play('drop', .5) }
    else if (p.hit && hit?.id == p.hit.id && !p.hit.person) act(hit.id)
    else if (live && p.person) { app.sel = app.sel == p.person ? null : p.person; Au.play('pick', .7) }
    else if (live && room != null && app.sel && !S.at(s, room)) put(app.sel, room)
    else if (live && m.x < 868) app.sel = null
  } else if (press && !mouseIsDown(0) && !mouseWasPressed(0)) { press = null; app.dragging = false; app.carry = null }
  if (app.sel && !S.get(s, app.sel) && !s.door?.ids.includes(app.sel)) app.sel = null
  if (app.carry && !S.get(s, app.carry) && !s.door?.ids.includes(app.carry)) { app.carry = null; app.dragging = false }
  // what is being looked at
  const kbWho = app.kb != null && live ? app.kb < 0 ? s.door?.ids[-1 - app.kb] : S.at(s, app.kb)?.id : null
  app.focus = live ? app.carry || app.logFocus && (S.get(s, app.logFocus) ? app.logFocus : null) || person || kbWho || app.sel : null
  app.logFocus = null
  app.over = app.carry ? app.carryKb ? app.kb >= 0 ? app.kb : null : room : app.sel && room != null && !S.at(s, room) ? room : null
  const mover = app.carry || (app.over != null ? app.sel : null)
  if (mover && app.over != null && S.canPlace(s, mover, app.over)) { const k = mover + app.over + (s.t * 2 | 0); if (app.pk != k) { app.pk = k; app.preview = S.preview(s, mover, app.over) } } else app.preview = app.pk = null
  app.mover = mover
  setCursor(hit && !hit.person ? 'pointer' : app.dragging ? 'grabbing' : person ? 'grab' : 'default')
}
let lastMouse = { x: 0, y: 0 }

// things that happened in the rules, made visible and audible
function react() {
  for (const e of s.log) {
    if (e.n <= app.seen) continue; app.seen = e.n
    const l = e.who && S.get(s, e.who), r = l?.room
    if (e.kind == 'door') { Au.play('bell'); s.door?.ids.forEach(Au.prepare) }
    if (e.kind == 'in' || e.kind == 'move') Au.play('lift', .7)
    if (e.kind == 'settled') Au.play('lift', 1, 1.2)
    if (e.kind == 'bang') { Au.play('bang'); View.shake(.25) }
    if (e.kind == 'storm') { Au.play('slam'); View.shake(.8); app.speed = Math.min(app.speed, 1) }
    if (e.kind == 'hour') Au.play('hour', .8)
    if (e.kind == 'wake' && r != null && e.by != 'stir') View.pop(r, 'i_hate', '#ff7d6b')
    if (e.kind == 'sleep' && r != null) View.pop(r, 'z', '#a9c4ff', 1.5, -60)
    if (e.kind == 'love' && r != null) { Au.play('love'); View.burst(r, '#ff8fb0'); const o = S.get(s, e.by); o?.room != null && View.burst(o.room, '#ff8fb0') }
    if (e.kind == 'secret') { Au.play('find'); if (r != null) View.burst(r, '#ffd451') }
    if (e.kind == 'verse') { Au.play('count'); for (const id of s.groove) { const q = S.get(s, id); q?.room != null && View.burst(q.room, '#ffd451', 12) } }
    if (e.kind == 'broke') Au.play('no')
    if (e.kind == 'end') finishNight()
  }
}
function finishNight() {
  const p = app.profile, had = new Set(p.unlocked)
  p.nights++; if (s.over == 'hush') p.hush++; if (s.over == 'chorus') p.chorus++; p.stars += s.stars
  app.fresh = { secrets: s.found.filter(k => !p.secrets.includes(k)), unlocked: [] }; p.secrets.push(...app.fresh.secrets)
  const add = (id, ok) => { if (ok && !had.has(id)) { p.unlocked.push(id); app.fresh.unlocked.push(id) } }
  add('pallet', true); add('ames', p.hush > 0); add('echo', p.chorus > 0); add('corvina', p.secrets.length >= 4)
  app.toNext = p.unlocked.length < 4 ? 'More lodgers to meet: ' + ['ames', 'echo', 'corvina'].filter(k => !p.unlocked.includes(k)).map(k => LODGERS[k].unlock.toLowerCase()).join(', ') + '.' : `${p.secrets.length} of ${Object.keys(SECRETS).length} secrets found.`
  app.endT = 0; app.carry = null; app.dragging = false; saveProfile(); saveRun()
  if (s.over == 'chorus') { Au.play('find'); for (const id of s.groove) { const q = S.get(s, id); q?.room != null && View.burst(q.room, '#ffd451', 50) } } else if (s.over == 'hush') Au.play('love', .7)
}
function coach() { // one line of help, only while it is news
  const c = app.coach, n = app.profile.nights
  if (n > 1 || s.over || app.modal || app.carry) return null
  if (!c.placed && s.door && s.t < 40) return 'Two people want a room and you can take one. Drag either of them upstairs. Hearts and bolts show who will mind.'
  if (!c.ran && c.placed) return 'You can plan with the clock stopped. Press Space or Resume to let the night run.'
  if (s.ready && !c.sang) return 'You have a Thump, a Rumble, a Hum and a Tune linked. Press "Count them in" to start the Song, or wait: nobody new takes a room while they sing, and the last verse needs two of every part.'
  const sore = s.lodgers.find(l => l.net > 0 && l.temper > 14 && l.room != null)
  if (sore && !c.moved) return `${LODGERS[sore.id].short} hates that ${sore.worst?.type || 'noise'}. Follow the zigzag line to who makes it. Drag one of them elsewhere, or find a noise ${LODGERS[sore.id].short} likes to cover it.`
  if (!c.valve && s.t > 60 && s.t < 100) return 'The pipes carry sound between far rooms. Click a valve wheel to open or shut one.'
  if (s.t > 372 && s.t < 400) return 'Nearly morning. For Hush, everyone must be asleep at six. The signs in the rooms show who will stir before then and who is still up. Cocoa sees them through.'
  if (!c.cup && s.t > 110 && s.t < 150) return 'Click a lodger to pour a cup. Cocoa makes them sleepy, coffee keeps them up and louder.'
  return null
}

let saveIn = 3
function update() {
  const dt = timeDelta
  if (app.nope && (app.nope.t -= dt) < 0) app.nope = null
  setCameraPos(vec2(640, -360)); setCameraScale(1)
  input()
  if (app.screen == 'night' && !app.paused && !app.modal && !s.over) S.step(s, dt * app.speed)
  if (app.screen == 'night') { react(); if (s.over) app.endT += dt; if ((saveIn -= dt) < 0) { saveIn = 3; saveRun() } }
  const frozen = app.paused || app.modal
  View.updateView(s, app.screen == 'night' && !frozen ? dt * app.speed : app.screen == 'title' ? dt : 0, app.screen == 'title' || !app.modal)
  Au.band(s, { focus: app.focus && S.get(s, app.focus) ? app.focus : null, dim: (frozen && app.screen == 'night' && !s.over) || app.screen == 'title', silent: s.over == 'lost', panOf: x => x.room == null ? 0 : (S.colOf(x.room) - 1.5) * .3 })
}
function render() { app.hot = app.focus; View.renderHouse(s, app) }
function renderPost() {
  UI.begin(); app.tip = null
  if (app.screen == 'title') UI.titleScreen(app)
  else if (s.over && app.endT < sceneLen()) UI.sceneCaption(s, app)
  else if (!UI.SCENE[s.over]) { const c = app.carry; if (!c && app.preview) app.carry = app.mover; UI.night(s, app); app.carry = c; UI.coachBox(coach()) }
  if (s.over && app.screen == 'night' && app.endT >= sceneLen()) { app.tip = null; UI.btns().length = 0; UI.endScreen(s, app) }
  if (app.modal) { app.tip = null; UI.btns().length = 0; ({ help: UI.helpScreen, book: UI.bookScreen, menu: UI.menuScreen })[app.modal](app) }
  UI.finish(app)
}
const fit = () => setCanvasPixelRatio(Math.max(1, Math.min(3, Math.min(innerWidth / 1280, innerHeight / 720) * (devicePixelRatio || 1))))
async function init() {
  await Promise.all(['400 20px Caprasimo', '500 20px Cabin', '700 20px Cabin'].map(f => document.fonts.load(f)))
  UI.sheetCanvas.c = null; View.initView(); UI.sheetCanvas.c = View.sheetImage()
  Au.setMuted(app.muted); Au.initAudio(); demo(); toTitle()
  addEventListener('pagehide', saveRun); addEventListener('resize', fit)
  document.addEventListener('visibilitychange', () => { if (document.hidden) { saveRun(); if (app.screen == 'night') app.paused = true } })
  if (import.meta.env.DEV || location.hash == '#test') window.game = { app, S, get s() { return s }, set s(v) { s = v; enter() }, open, act, Au, View }
}
document.title = 'Thin Walls'
fit(); setCanvasFixedSize(vec2(1280, 720)); setTilesPixelated(false); setShowSplashScreen(false); setFontDefault('Cabin'); setInputWASDEmulateDirection(false)
engineInit(init, update, () => { }, render, renderPost)
