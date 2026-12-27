const KEY = 'frostfair.v1';
let d; try { d = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { d = {}; }
export const save = { runs: 0, wins: 0, unlocked: 0, winter: 0, endings: {}, best: {}, hints: {}, mute: false, run: null, ...d };
if (save.run) save.run = { demands: [], demandOffer: null, escaped: true, ...save.run }; // fairs saved before Old Winter made demands
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private window: play on without saves */ } }
