const KEY = 'slack-water-v1'
const blank = () => ({ runs: 0, endings: {}, best: { town: 0, sea: 0 }, mark: 0, markMax: 0, muted: false, run: null })
let d
try { d = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { d = blank() }
export const save = d
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(d)) } catch { /* private window: play on without saving */ } }
