// The twelve pieces. h = storeys. lark = a Lark household lives here (needs sun).
// pale = how many Pale live here. dir = the piece faces a way the player picks.
export const PIECES = {
  cottage: { name: 'Cottage', h: 1, lark: 1, tint: '#f2b632',
    text: 'A Lark family. Pays 1 coin on any day a Pale comes calling.' },
  dim: { name: 'Dim House', h: 2, pale: 2, tint: '#7c83d8',
    text: 'Two Pale live here. They go calling, but only through shade.' },
  garden: { name: 'Garden', h: 0.2, tint: '#6fae5a',
    text: '2 coins with 8 hours of sun or more, or 3 or less. In the dark it’s moonflowers: Pale within 2 tiles are never lonely.' },
  tower: { name: 'Bell Tower', h: 5, tint: '#d8694a',
    text: 'The longest shadow in town. Its noon bell makes every Pale walk twice as fast until two.' },
  mirror: { name: 'Mirror', h: 2, dir: 1, tint: '#63c3cf',
    text: 'While its top is in the sun, throws light 4 tiles ahead. Light can feed another mirror.' },
  laundry: { name: 'Laundry', h: 1, lark: 1, dir: 1, tint: '#ef8fa0',
    text: 'While its roof is in the sun, hangs sheets ahead to the next building, up to 2 tiles away. Always shade beneath.' },
  bakery: { name: 'Bakery', h: 2, lark: 1, tint: '#c98a4b',
    text: 'Until ten o’clock its smoke drifts downwind and shades 3 tiles.' },
  parasol: { name: 'Parasol Maker', h: 1, pale: 1, tint: '#b86fc4',
    text: 'Gives each Pale caller a parasol for good: enough to cross 2 tiles of sun a day.' },
  teahouse: { name: 'Teahouse', h: 1, tint: '#4f9f86',
    text: 'Opens while its roof is in the shade, with room for all. Callers befriend every Lark family within 2 tiles.' },
  mason: { name: 'Mason', h: 1, lark: 1, dir: 1, tint: '#a8a29a',
    text: 'Each dawn, adds a storey to the building it faces, up to 6. Houses, gardens and mirrors too.' },
  theatre: { name: 'Shadow Theatre', h: 3, pale: 1, tint: '#4a3f8f',
    text: 'Lark families within 2 tiles stop minding the dark. Each Pale caller pays 1 coin.' },
  halfway: { name: 'Halfway House', h: 3, lark: 1, pale: 1, tint: '#e39a5c',
    text: 'A Lark upstairs and a Pale in the cellar, already friends.' },
  ruin: { name: 'Old Keep', h: 4, tint: '#9b9284', text: 'It was here first. A good, tall, useless shadow.' },
}
export const CARDS = Object.keys(PIECES).filter(k => k !== 'ruin')
export const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]] // south(up-screen), west, north, east
export const LARK_NAMES = 'Bram Tansy Odo Marigold Pim Clover Hob Saffron Wick Juno Barley Posy Rufus Dilly Fenn Poppy Gus Linnet Teasel Maud'.split(' ')
export const PALE_NAMES = 'Odile Corvin Isolde Mott Vesper Grim Lenore Ash Sable Umber Nyx Silas Wren Morrow Ivo Thistle Dusk Orla Hush Quill'.split(' ')
