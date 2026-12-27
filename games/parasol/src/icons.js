import { PIECES } from './pieces.js'
const S = (b, v = 24, c = '') => `<svg class="ic ${c}" viewBox="0 0 ${v} ${v}" aria-hidden="true">${b}</svg>`
export const ic = {
  sun: S('<circle cx="12" cy="12" r="5.2" fill="#f0a91c"/><g stroke="#f0a91c" stroke-width="2.4" stroke-linecap="round"><path d="M12 1.8v2.6M12 19.6v2.6M1.8 12h2.6M19.6 12h2.6M4.8 4.8l1.8 1.8M17.4 17.4l1.8 1.8M4.8 19.2l1.8-1.8M17.4 6.6l1.8-1.8"/></g>'),
  moon: S('<path d="M15.5 2.5a10 10 0 1 0 6 13.7A8.2 8.2 0 0 1 15.5 2.5z" fill="#6a6fd0"/>'),
  coin: S('<circle cx="12" cy="12" r="9.4" fill="#d99a1e"/><circle cx="12" cy="12" r="6.6" fill="#f6c750"/><path d="M12 7.6v8.8" stroke="#b67a10" stroke-width="2.2" stroke-linecap="round"/>'),
  heart: S('<path d="M12 21C5 15.6 2.4 12.200 2.400 8.500A5.200 5.200 0 0 1 12 6a5.200 5.200 0 0 1 9.600 2.500C21.600 12.200 19 15.600 12 21z" fill="#df5a57"/>'),
  parasol: S('<path d="M2 12a10 9 0 0 1 20 0q-2.500-2-5 0-2.500-2-5 0-2.500-2-5 0-2.500-2-5 0z" fill="#b05cbe"/><path d="M12 11v8.500a2 2 0 0 0 4 0" fill="none" stroke="#5a3a63" stroke-width="1.900" stroke-linecap="round"/>'),
  up: S('<path d="M12 3l7 8h-4.200v5H9.200v-5H5z" fill="currentColor"/><path d="M5 20h14" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>'),
  clear: S('<path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="3.200" stroke-linecap="round"/>'),
  cards: S('<rect x="3" y="6" width="11" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="2.200"/><path d="M8 3h10a3 3 0 0 1 3 3v11" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>'),
  card: S('<rect x="2.5" y="5" width="19" height="14" rx="2" fill="#fff8ea" stroke="#2b2752" stroke-width="2"/><path d="M3 6.500l9 7 9-7" fill="none" stroke="#2b2752" stroke-width="2"/><circle cx="12" cy="13" r="2.600" fill="#df5a57"/>'),
  undo: S('<path d="M8 5L4 9l4 4M4.500 9H14a5.500 5.500 0 0 1 0 11H9" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>'),
  snd: S('<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z" fill="currentColor"/><path d="M15.500 8.500a5 5 0 0 1 0 7M18 5.500a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
  mute: S('<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z" fill="currentColor"/><path d="M16 9.500l5 5M21 9.500l-5 5" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>'),
  menu: S('<path d="M7 5v14M17 5v14" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>'),
  cam: S('<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z M4 7.500l8 4.500 8-4.500M12 12v9" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'),
  clearEv: S('<circle cx="12" cy="12" r="5" fill="#f0a91c"/>'),
  cloud: S('<path d="M6.500 18a4.500 4.500 0 0 1 .3-9 6 6 0 0 1 11.400 1.600A3.800 3.800 0 0 1 17.800 18z" fill="#8b90b8"/>'),
  market: S('<path d="M12 20C6 15.500 4 12.700 4 9.600A4.300 4.300 0 0 1 12 7.500a4.300 4.300 0 0 1 8 2.100C20 12.700 18 15.500 12 20z" fill="#df5a57"/>'),
  guild: S('<path d="M5 20l8-8M10 5l9 9 1.500-3.500L13.500 3.500z" fill="#8a5a3c" stroke="#8a5a3c" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"/>'),
  wind: S('<path d="M3 9h11a3 3 0 1 0-3-3M3 13.500h15a3 3 0 1 1-3 3M3 18h6" fill="none" stroke="#5a97a8" stroke-width="2.300" stroke-linecap="round"/>'),
}
ic.clear_ = ic.clearEv
const shade = (h, f) => '#' + [1, 3, 5].map(i => Math.round(Math.min(255, parseInt(h.slice(i, i + 2), 16) * f)).toString(16).padStart(2, '0')).join('')
// a little drawing of the piece at its real height, throwing a shadow
export function pieceArt(type) {
  const p = PIECES[type], u = 9.500, h = Math.max(.35, p.h) * u, x = 33, y = 64, a = 15, b = 7.500
  const pale = p.pale && !p.lark, wall = type === 'theatre' ? '#6a5fb0' : pale ? '#dcddf2' : '#fbf4e8'
  const top = y - h, dia = (cy, r = 1) => `${x},${cy - b * r} ${x + a * r},${cy} ${x},${cy + b * r} ${x - a * r},${cy}`
  let s = `<polygon points="${x},${y - b} ${x + a},${y} ${x + a + h * .75},${y + h * .16} ${x + h * .75},${y + b + h * .16} ${x},${y + b}" fill="#3b3568" opacity=".28"/>`
  s += `<polygon points="${x - a},${top} ${x},${top + b} ${x},${y + b} ${x - a},${y}" fill="${wall}"/><polygon points="${x + a},${top} ${x},${top + b} ${x},${y + b} ${x + a},${y}" fill="${shade(wall, .78)}"/>`
  for (let f = 0; f < Math.round(p.h); f++) { const fy = y - f * u; s += `<path d="M${x - 10.500} ${fy - 3.500}v-3.600M${x - 5} ${fy - .8}v-3.600M${x + 10.500} ${fy - 3.500}v-3.600M${x + 5} ${fy - .8}v-3.600" stroke="#e8a93c" stroke-width="2.600"/>` }
  s += `<polygon points="${dia(top)}" fill="${wall}"/><polygon points="${dia(top, .82)}" fill="${p.tint}"/>`
  const c = `<g transform="translate(${x} ${top})">`, m = '<path d="M1.500-4.500a5 4 0 1 0 3.600 6.200A4.600 3.600 0 0 1 1.500-4.500z" fill="#fff"/>', su = '<ellipse rx="4.600" ry="2.700" fill="#fff6d6"/>'
  const g = {
    cottage: su, dim: m, halfway: `<path d="M0-6.150L12.300 0 0 6.150z" fill="#4a4590"/><ellipse cx="-4.500" rx="3" ry="1.900" fill="#fff6d6"/><circle cx="4.800" r="1.800" fill="#fff"/>`, theatre: '<path d="M1.500-4.500a5 4 0 1 0 3.600 6.200A4.600 3.600 0 0 1 1.500-4.500z" fill="#f2b632"/>',
    garden: '<g fill="#3f7d3a"><circle cx="-6" r="2.400"/><circle cx="0" cy="-3" r="2.400"/><circle cx="6" r="2.400"/><circle cy="3" r="2.400"/></g><g fill="#ffd34f"><circle cx="-6" cy="-1" r="1.100"/><circle cy="-4" r="1.100"/><circle cx="6" cy="-1" r="1.100"/><circle cy="2" r="1.100"/></g>',
    tower: '<path d="M-6-4v-5M6-4v-5" stroke="#fbf4e8" stroke-width="2"/><path d="M-9-8L0-15 9-8z" fill="#d8694a"/><circle cy="-4.500" r="2.500" fill="#f2b632"/>',
    mirror: '<path d="M-7-1L6-4 7-13-6-10z" fill="#fffbe6" stroke="#3c8b96" stroke-width="1.200"/>', laundry: '<path d="M-10-7L10-9M-7-7v6M-1-7.700v6M5-8.400v6" stroke="#fff" stroke-width="1"/><path d="M-9-7l5-.500v6l-5 .5zM-2-7.700l5-.500v6l-5 .5z" fill="#fff"/>',
    bakery: '<path d="M2-10h6v10H2z" fill="#d8694a"/><g fill="#cfcbd8"><circle cx="6" cy="-14" r="3"/><circle cx="11" cy="-18" r="4"/></g>', parasol: '<path d="M0 0v-10" stroke="#8a5a3c" stroke-width="1.600"/><path d="M-11-6a11 8 0 0 1 22 0z" fill="#fff2f8"/><path d="M-4-6a4 8 0 0 1 8 0z" fill="#b86fc4"/>',
    teahouse: '<ellipse rx="6" ry="3" fill="#8a5a3c"/><path d="M-3-6h6v5h-6z" fill="#fff"/><circle cx="4" cy="-3.500" r="1.600" fill="none" stroke="#fff"/>', mason: '<path d="M-7 0v-13h15M7-13v5" stroke="#8a5a3c" stroke-width="2" fill="none"/><path d="M4-8h6v4H4z" fill="#d8d0c2"/>',
  }[type] || ''
  return `<svg class="art" viewBox="12 2 60 76" aria-hidden="true">${s}${c}${g}</g></svg>`
}
