// Every piece in the game. Rules live in sim.js; this file is numbers and words.
export const W = 12, H = 7, N = W * H;
export const DAYS = 10;

export const STALLS = {
  bandstand: { name: 'Bandstand', cost: 0, w: 3, draw: 2, price: 1, cap: 4,
    text: 'The heart of the fair, and your strongbox: every 25 gold in it weighs 1. If it sinks, the fair is over.' },
  brazier: { name: 'Brazier', cost: 4, w: 1, heat: 2, fire: 1, draw: 1, price: 0, cap: 3, tag: 'hot',
    text: 'Stalls beside it earn +1 from every guest. Melts its own ice, and the ice around it.' },
  oven: { name: 'Gingerbread Oven', cost: 10, w: 3, heat: 1, fire: 1, draw: 3, price: 2, cap: 4, tag: 'hot',
    text: 'A fed guest stays for two more visits. +2 price beside a Fishing Hut.' },
  ale: { name: 'Ale Tent', cost: 12, w: 3, heat: 1, fire: 1, draw: 3, price: 3, cap: 4, tag: 'hot',
    text: 'Merry guests pay double at every stall after this one. They also weigh double.' },
  fiddler: { name: 'Fiddler', cost: 6, w: 1, draw: 4, price: 0, cap: 5, tag: 'show',
    text: 'Pulls a crowd. Stalls beside him serve twice as fast and pack in 3 more guests.' },
  rink: { name: 'Skating Rink', cost: 7, w: 0, draw: 3, price: 2, cap: 5, tag: 'cold',
    text: 'Skaters weigh nothing. +1 price for each rink beside it. Shuts on cracked ice, or under 5 inches.' },
  carver: { name: 'Ice Carver', cost: 9, w: 2, draw: 2, price: 1, cap: 3, tag: 'cold',
    text: 'Makes 1 ice block a day, unless a fire is beside him. Towers beside him weigh 40% less and are sheltered from warm days.' },
  hut: { name: 'Fishing Hut', cost: 7, w: 1, draw: 0, price: 0, cap: 0, tag: 'cold',
    text: 'Needs no guests. Each evening it lands 3 gold of fish for every open water tile around it.' },
  bridge: { name: 'Plank Bridge', cost: 4, w: 0, draw: 0, price: 1, cap: 0, tag: 'water',
    text: 'Goes on open water. Guests cross it and pay a 1 gold toll. No crack can touch it.' },
  press: { name: 'Printing Press', cost: 18, w: 5, draw: 3, price: 2, cap: 4, tag: 'show',
    text: 'Sells keepsakes. +2 price for every other kind of stall the guest has already been to.' },
  elephant: { name: 'The Elephant', cost: 20, w: 6, draw: 8, price: 2, cap: 6, tag: 'show',
    text: 'Everyone comes to see her. Moving her is free. She packs the ice: +2 inches overnight where she stands. Sledges carry double.' },
  straw: { name: 'Straw Bales', cost: 3, w: 1, draw: 0, price: 0, cap: 0, tag: 'cold',
    text: 'Ice under and beside it ignores fires and warm days. Shelters towers beside it from warm days. Burns if two fires are beside it.' },
  seer: { name: 'Soothsayer', cost: 8, w: 1, draw: 3, price: 1, cap: 4, tag: 'show',
    text: 'Fear is good for trade: +2 price for every crack under or around her tent.' },
  tower: { name: 'Palace Tower', cost: 0, w: 0, draw: 0, price: 0, cap: 3, tag: 'cold',
    text: 'Tall towers are far grander, and heavier. Rime adds weight every night. Warm days melt a course unless the tower is sheltered. The Thaw melts two, or one if sheltered. Only towers that touch count together.' },
};
export const POOL = ['brazier', 'oven', 'ale', 'fiddler', 'rink', 'carver', 'hut', 'bridge', 'press', 'elephant', 'straw', 'seer'];
export const GRAND = [0, 1, 3, 6, 10, 15];
export const TOWER_W = 1.5;

// melt: inches lost over the day. night: inches gained after it. crowd: guest multiplier.
export const WEATHER = {
  bitter: { name: 'Bitter', melt: 0, night: 1.4, crowd: 0.75, text: 'Fewer guests. The ice grows fast tonight.' },
  clear: { name: 'Clear', melt: 0, night: 0.7, crowd: 1, text: 'A good day, and a good freeze tonight.' },
  snow: { name: 'Snow', melt: 0, night: 0.4, crowd: 0.9, text: 'A slow freeze tonight.' },
  mild: { name: 'Mild', melt: 0.6, night: 0, crowd: 1.25, text: 'Big crowds. Ice thins. Towers lose a course.' },
  warm: { name: 'Warm', melt: 1, night: 0, crowd: 1.4, text: 'Huge crowds. Ice thins fast. Towers lose a course.' },
  thaw: { name: 'The Thaw', melt: 2.2, night: 0, crowd: 1.2, text: 'The last day. The river takes everything at dusk.' },
};

export const NEWS = {
  school: { name: 'School is out', text: '12 children come to the ice. They weigh almost nothing.' },
  regiment: { name: 'The regiment is in town', text: '10 soldiers. They pay double and weigh triple.' },
  fog: { name: 'Fog on the river', text: 'Nobody can say where the ice will crack today.' },
  quarry: { name: 'Quarrymen for hire', text: 'You get 2 more hands today.' },
  rival: { name: 'A rival fair upriver', text: 'A third fewer guests, and stalls sell at half price.' },
  duchess: { name: 'The Duchess calls', text: 'She visits your grandest sight and pays 25. Her sleigh weighs 4.' },
};

export const FAVOURS = {
  insurance: { side: 'town', name: 'The Underwriter', text: 'Any stall that sinks pays back its full price.' },
  sledge: { side: 'town', name: 'A Second Sledge', text: 'The first sledge each day needs no hands.' },
  night: { side: 'town', name: 'Night Market', text: 'Days last a third longer: more trade, and more wear on the ice.' },
  crier: { side: 'town', name: 'Town Crier', text: '6 more guests every day.' },
  frost: { side: 'winter', name: 'Hard Frost', text: '+1 inch on every tile, every night.' },
  masons: { side: 'winter', name: 'Frost Masons', text: 'Each tower can rise two courses a day.' },
  black: { side: 'winter', name: 'Black Ice', text: 'Cracks no longer run when a tile breaks.' },
  rime: { side: 'winter', name: 'Deep Cold', text: 'All your towers are sheltered from warm days, and saws cut 1 more block.' },
};

// From day 5 a palace brings its landlord. Three times, he offers two demands and you pick the one you can live with.
export const DEMAND_DAYS = [5, 7, 9];
export const DEMANDS = {
  court: { name: 'Room for His Court', text: 'He is bringing friends. He wants 6 more grandeur, on top.' },
  crown: { name: 'A Crown of Rime', text: 'Rime builds up on your towers twice as fast.' },
  quiet: { name: 'Peace and Quiet', text: 'A third fewer guests, for as long as he stays.' },
  moat: { name: 'Water at His Feet', text: 'He opens three tiles of river beside the palace. Now.' },
  tithe: { name: 'A Tithe', text: 'He eats the top course off your two tallest towers. Now.' },
};
// Word gets round that the ice is going, and everyone wants to say they were there.
export const RUSH = { 8: 1.5, 9: 2, 10: 3 };

export const RIVERS = {
  reach: { name: 'The Long Reach', text: 'A fast channel winds down the middle.' },
  piers: { name: 'The Old Piers', text: 'Stone footings hold 3 more. The water runs hard between them.' },
  bend: { name: 'The Bend', text: 'Thick on the near bank, thin on the far one, and already holed.' },
};

export const WINTERS = [
  { name: 'A Hard Winter', text: 'The river is on your side.', gold: 700, grand: 16, night: 0 },
  { name: 'A Fair Winter', text: 'Thinner nights, higher hopes.', gold: 750, grand: 18, night: -0.1 },
  { name: 'A Soft Winter', text: 'They say it will not last.', gold: 800, grand: 21, night: -0.2 },
  { name: 'The Last Winter', text: 'There will not be another.', gold: 850, grand: 24, night: -0.3 },
];
