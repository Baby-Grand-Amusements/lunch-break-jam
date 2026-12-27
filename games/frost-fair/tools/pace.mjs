// When is each plan settled? node tools/pace.mjs plan river games winter
import { play, PLANS } from './bots.mjs';
import { WINTERS } from '../src/data.js';
const [, , plan, river, G = 10, w = 0, gold, grand] = process.argv; if (gold) WINTERS[w].gold = +gold; if (grand) WINTERS[w].grand = +grand; // try other goals
const end = {}, days = {}, first = {}; let slip = 0, wins = 0, shore = [], by = {}, esc = 0;
for (let g = 0; g < +G; g++) { const s = play(1000 + g * 37, river, PLANS[plan], +w), h = s.over.how; end[h] = (end[h] || 0) + 1; days[s.over.day] = (days[s.over.day] || 0) + 1; if (s.escaped && !+w) esc++;
  if (h === plan) { wins++; let f = s.trace.length; while (f > 0 && s.trace[f - 1].after >= s.trace.at(-1).goal) f--; // the day it got there for good
    if (f >= 0) { first[f + 1] = (first[f + 1] || 0) + 1; if (s.trace.slice(f + 1).some(d => d.after < s.trace.at(-1).goal)) slip++; } } shore.push(s.over.shore); for (const d of s.trace) (by[d.day] ||= []).push(plan === 'winter' ? d.after : d.shore); }
console.log(plan.padEnd(8), river.padEnd(6), 'w' + w, JSON.stringify(end), 'ended on day', JSON.stringify(days), 'median ashore', shore.sort((a, b) => a - b)[shore.length >> 1], plan === 'winter' ? `final goal in hand for good from day ${JSON.stringify(first)}, slipped back in ${slip} of ${wins} wins` : '', 'escapes', esc, '\n   median by day', Object.values(by).map(a => a.sort((x, y) => x - y)[a.length >> 1]).join(' '));
