import { LAND, id, rc } from './sim.js'
export const LANDINFO = {
  plain:    ['Contested: needs a quiet year to mend.', 'In the Crease: settled only if there are houses next door.'],
  woods:    ['Contested: patrols never meet. A lie that keeps for ever.', 'In the Crease: surveyors can’t see in. Room for 1 house.'],
  mountain: ['Contested: nobody cares.', 'In the Crease: nobody lives here, and there’s nothing to see.'],
  mill:     ['Worth fighting over, but a quarrel here can mend.', 'In the Crease: it and its neighbours grow twice as fast, up to 3 houses.'],
  chapel:   ['Contested: quarrels here and next door always mend.', 'Hides the Crease here and next door from surveyors.'],
  mine:     ['Contested: always a brawl. Whoever has it wants 1 more land every year.', 'In the Crease: +2 ink a year.'],
  market:   ['Contested: +1 mood for both crowns.', 'In the Crease: +1 ink, but smugglers talk: +1 suspicion a year.'],
  fort:     ['A claimed fort turns quarrels next door into brawls. A shared one keeps the peace.', 'In the Crease: deserters fill it with 3 houses at once.'],
  inn:      ['If contested, shared or in the Crease, surveyors in this row get drunk and see nothing.', 'In the Crease: people settle here.'],
  stones:   ['A crown gains 1 mood a year when its thread runs along either side of the stones.', 'In the Crease: settled only if there are houses next door.'],
}
const A = ['Oster', 'Wen', 'Quill', 'Marrow', 'Tarn', 'Pell', 'Hob', 'Sedge', 'Finch', 'Gull', 'Morrow', 'Thistle', 'Ember', 'Low', 'Bram', 'Candle', 'Nettle', 'Rook', 'Salt', 'Widow', 'Otter', 'Lark', 'Copper', 'Mist']
const B = ['by', 'wick', 'ham', 'ford', 'combe', 'stead', 'mere', 'holt', 'ley', 'den', 'worth', 'fell']
const named = {}
export const place = (s, i) => (named.seed === s.seed ? named : Object.assign(named, { seed: s.seed, list: nameAll(s) })).list[i]
// No two places on a map share a name.
function nameAll(s) { const used = new Set(); return s.hex.map((_, i) => { let k = 0, n; do n = coin(s, i + 997 * k++); while (used.has(n)); used.add(n); return n }) }
const coin = (s, i) => { let n = Math.imul(s.seed + i * 131 + 7, 2654435761) >>> 0; n = (n ^ (n >>> 13)) >>> 0; return A[n % A.length] + B[(n >>> 8) % B.length] }
export const title = (s, i) => { const l = s.hex[i].land, p = place(s, i); return ['plain'].includes(l) ? p : l === 'woods' ? p + ' Woods' : l === 'mountain' ? p + ' Peak' : p + ' ' + { mill: 'Mill', chapel: 'Chapel', mine: 'Mine', market: 'Market', fort: 'Fort', inn: 'Inn', stones: 'Stones' }[l] }
export const ENDINGS = {
  open:    { name: 'The Open Border', win: true, text: 'So much of the border is shared that nobody can say where it is. The two crowns abolish it over supper. They abolish your job, too. You have never been so pleased to be out of work.', hint: 'Win by crossing the threads.' },
  crease:  { name: 'The Crease', win: true, text: 'A year on, the flag is still up, in a place that’s on nobody’s map. Two armies unroll their charts, find nothing there to invade, and go home. The new country needs a cartographer.', hint: 'Win by parting the threads.' },
  free:    { name: 'The Free City', win: true, text: 'Half shared ground, half secret country, and the two have grown into each other. The crowns write to ask whether they might visit. You draw it a border of its own, and leave it open.', hint: 'Win a third way. Some maps are both.' },
  war:     { name: 'War', text: 'One crown has had enough of your maps and marches. By spring the border is wherever the mud stops.', hint: 'Let a crown’s mood run out.' },
  found:   { name: 'Found out', text: 'The two surveyors meet, compare maps, and start to laugh. Then they stop. It’s the first thing both crowns have agreed on in years, and it’s about you.', hint: 'Let suspicion fill up.' },
  pension: { name: 'The Pension', text: 'Twelve years. A small clock, a smaller pension. The border is still there and so are the crowns. Nobody died, much. You think about the maps you didn’t draw.', hint: 'Reach the end of year 12.' },
}
