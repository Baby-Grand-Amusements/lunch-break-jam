// Every building works twice: `dry` when the tide leaves it alone, `wet` when the water covers it.
export const COLS = 9, ROWS = 6
export const RIP = 8          // a stream this strong sweeps seafolk away
export const SPRING_RIP = 5   // the last tide runs harder, and its rips empty a home
export const BELL_AT = 5      // current needed to ring a drowned bell
export const WALL_H = 2
export const HOME_CAP = 4
export const BASE_WOOD = 1
export const TIDES = 12
export const COST = { wall: 2, dig: 1, extra: 3, reroll: 1, move: 3 }

// Icons are read left to right on the card: what goes in, what comes out.
export const B = {
  cottage:    { name: 'Cottage',     dry: 'A fish passing next door brings 1 townsfolk', di: ['fish', 'to', 'town'], wet: 'A pearl passing through brings 1 seafolk', wi: ['pearl', 'to', 'sea'] },
  oyster:     { name: 'Oyster Bed',  dry: '1 fish for a home next door, if the last tide covered it', di: ['wave', 'to', 'fish'], wet: '1 pearl rides the ebb. Eats a passing fish for 1 more', wi: ['fish', 'to', 'pearl'] },
  net:        { name: 'Net Loft',    dry: 'Passes fish on to the homes next door to it', di: ['fish', 'to', 'home'], wet: 'The first fish through becomes two', wi: ['fish', 'to', 'fish', 'fish'] },
  smoke:      { name: 'Smokehouse',  dry: 'Each fish brings 2 to homes next door', di: ['fish', 'to', 'town', 'town'], wet: 'Pearls passing through turn black: worth 2 seafolk', wi: ['pearl', 'to', 'black'] },
  kelp:       { name: 'Kelp Garden', dry: 'Homes next door have room for 2 more townsfolk', di: ['home', 'to', 'town', 'town'], wet: 'Calms rips here and next door', wi: ['rip', 'to', 'calm'] },
  bell:       { name: 'Bell Tower',  dry: '1 wood per lived-in home next door', di: ['home', 'to', 'wood'], wet: 'A current of 5 or more rings it: 1 seafolk comes', wi: ['flow', 'to', 'sea'] },
  mill:       { name: 'Tide Mill',   dry: 'Walls next door stand 1 higher', di: ['wall', 'to', 'up'], wet: '1 wood for every 4 of current, up to 3', wi: ['flow', 'to', 'wood'] },
  boatyard:   { name: 'Boatyard',    dry: 'Homes next door float: a flood can\u2019t empty them', di: ['home', 'to', 'wave'], wet: 'Ferries 1 stray fish to any home with room', wi: ['fish', 'to', 'home'] },
  lighthouse: { name: 'Lighthouse',  dry: 'Guides in 1 more fish, straight ahead of it', di: ['lamp', 'to', 'fish'], wet: 'Pearls lost at sea come back on the next tide', wi: ['lamp', 'to', 'pearl'] },
  chapel:     { name: 'Chapel',      dry: 'Shelters 4 townsfolk who are flooded out', di: ['wave', 'to', 'town'], wet: 'Townsfolk flooded out next door become seafolk', wi: ['town', 'to', 'sea'] },
  pump:       { name: 'Pump House',  dry: 'Ground next door stays dry as if 1 higher', di: ['wave', 'to', 'up'], wet: 'Next tide, seafolk next door can\u2019t be stranded', wi: ['sea', 'to', 'calm'] },
  moon:       { name: 'Moonstone',   dry: 'The next tide comes in 1 lower', di: ['moon', 'to', 'down'], wet: 'The next tide comes in 1 higher', wi: ['moon', 'to', 'up'] },
}
export const STARTERS = ['cottage', 'oyster', 'net', 'smoke', 'kelp', 'bell', 'mill', 'boatyard']
export const UNLOCKS = [['lighthouse', 'chapel'], ['pump', 'moon']]
export const poolFor = runs => STARTERS.concat(...UNLOCKS.slice(0, runs))
export const GOAL = { town: 16, sea: 16, both: 8 }

export const OMENS = {
  calm:    { name: 'Fair weather',    text: 'Nothing unusual.' },
  fat:     { name: 'Fat shoals',      text: '1 more fish every tide, but 1 less wood.' },
  restless:{ name: 'Restless moon',   text: 'Tides swing hard between low and high.' },
  ruins:   { name: 'Old town',        text: 'Three old buildings already stand here.' },
  timber:  { name: 'Shipwreck coast', text: '2 more wood every tide, but fewer fish.' },
  sand:    { name: 'Soft sand',       text: 'Digging is free. Walls cost 1 more.' },
}
