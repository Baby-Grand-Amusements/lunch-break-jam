// All the content. Nothing in here knows about the engine.
export const TYPES = ['thump', 'rumble', 'hum', 'tune']
export const TYPE = {
  thump:  { name: 'Thump',  part: 'Beat',   color: '#ff7d52' },
  rumble: { name: 'Rumble', part: 'Bass',   color: '#6f9bff' },
  hum:    { name: 'Hum',    part: 'Chords', color: '#4fd69a' },
  tune:   { name: 'Tune',   part: 'Melody', color: '#ffd451' },
}
export const HOUR = 60, NIGHT = 480
export const COLS = 4, ROWS = 3, ROOMS = COLS * ROWS   // row 0 is the lowest bedroom floor

// awake / asleep: [type, loudness]
export const LODGERS = {
  brill:   { name: 'Bastian Brill', short: 'Brill', job: 'trombonist', awake: ['tune', 3], likes: ['rumble'], hates: ['thump'], adult: 1,
             habit: 'Too keyed up to drift off alone. Only gets sleepy when something he likes is in earshot.' , needsLike: 1 },
  oakes:   { name: 'Captain Oakes', short: 'Oakes', job: 'retired sea captain', asleep: ['rumble', 3], likes: ['thump'], hates: ['tune'], adult: 1,
             habit: 'Silent awake. Falls asleep twice as fast as anyone, then snores through two walls.', fast: 2 },
  biscuit: { name: 'Biscuit', short: 'Biscuit', job: 'a good dog', awake: ['thump', 2], likes: ['rumble'], hates: ['tune'],
             habit: 'Wakes up and barks every time somebody new comes through the front door.' },
  dot:     { name: 'Little Dot', short: 'Dot', job: 'six months old', awake: ['tune', 2], likes: ['hum'], hates: ['thump'],
             habit: 'Cries when awake. Can never storm out, because she cannot walk.', stays: 1 },
  vesper:  { name: 'Mrs. Vesper', short: 'Vesper', job: 'widow, knits', awake: ['hum', 1], likes: ['thump', 'rumble', 'hum', 'tune'], hates: [], adult: 1,
             habit: 'Cannot sleep in silence. She needs to hear something, anything.', needsLike: 1 },
  quill:   { name: 'Ines Quill', short: 'Quill', job: 'novelist', awake: ['thump', 2], likes: ['hum'], hates: ['tune'], adult: 1,
             habit: 'Types when awake. While she hears two kinds of noise she is too inspired to sleep.' },
  cogg:    { name: 'Professor Cogg', short: 'Cogg', job: 'inventor', awake: ['hum', 2], asleep: ['hum', 2], likes: ['thump'], hates: ['rumble'], adult: 1,
             habit: 'The machine hums whether the Professor is awake or not.' },
  anselm:  { name: 'Brother Anselm', short: 'Anselm', job: 'monk', awake: ['hum', 2], likes: ['rumble'], hates: [],
             habit: 'Calms every temper next door, but will not sleep while a neighbor is cross.' },
  odile:   { name: 'Odile Marr', short: 'Odile', job: 'cellist', awake: ['rumble', 2], likes: ['tune'], hates: ['hum'], adult: 1,
             habit: 'Plays one louder whenever she can hear a Tune.' },
  tomas:   { name: 'Tomas Rye', short: 'Tomas', job: 'baker', awake: ['thump', 2], asleep: ['rumble', 1], likes: ['hum'], hates: ['rumble'], adult: 1,
             habit: 'Gets up at three to knead dough. Nothing puts him back to bed before five.' },
  lull:    { name: 'Wren Lull', short: 'Wren', job: 'sleepwalker', asleep: ['tune', 1], likes: ['hum'], hates: ['thump'], adult: 1,
             habit: 'Silent awake. Asleep, sings softly and wanders next door on the hour if the room is empty.' },
  penny:   { name: 'Gus Penny', short: 'Penny', job: 'skittles champion', awake: ['rumble', 2], likes: ['thump'], hates: ['hum'], adult: 1,
             habit: 'Rolls one down the floorboards. Heard two floors below, and never upstairs.', down: 1 },
  pallet:  { name: 'Mr. Pallet', short: 'Pallet', job: 'clockmaker', awake: ['thump', 1], asleep: ['thump', 1], likes: ['rumble'], hates: ['tune'], adult: 1,
             habit: 'His clocks tick all night. While he is in the Song, bangs cannot knock it back.', unlock: 'Finish a night' },
  ames:    { name: 'Sister Ames', short: 'Ames', job: 'nurse', likes: ['tune'], hates: ['rumble'], adult: 1,
             habit: 'Next door to her, people get sleepy twice as fast. She will not sleep until they do.', unlock: 'Win by Hush' },
  echo:    { name: 'The Echo', short: 'Echo', job: 'was here before you', likes: [], hates: [], stays: 1,
             habit: 'Repeats the loudest noise it hears, two loud. Rests when there is nothing to repeat.', unlock: 'Win by Chorus' },
  corvina: { name: 'Madame Corvina', short: 'Corvina', job: 'soprano', awake: ['tune', 3], likes: ['thump'], hates: ['tune'], adult: 1,
             habit: 'The Song fills twice as fast with her in it. Awake, she wakes everyone in earshot on the hour.', needsLike: 1, unlock: 'Find 4 secrets' },
}
export const BASE = Object.keys(LODGERS).filter(k => !LODGERS[k].unlock)

const row = r => [0, 1, 2, 3].map(c => r * COLS + c)
const col = c => [0, 1, 2].map(r => r * COLS + c)
// Noises from outside. level is what each listed room hears.
export const EVENTS = {
  rain:    { name: 'Rain on the roof',   type: 'hum',    dur: 80, rooms: row(2), where: 'top floor' },
  hail:    { name: 'Hail',               type: 'thump',  level: 2, dur: 45, rooms: row(2), where: 'top floor' },
  cats:    { name: 'Cats on the roof',   type: 'tune',   dur: 45, rooms: row(2), where: 'top floor' },
  train:   { name: 'Goods train',        type: 'rumble', level: 2, dur: 50, rooms: row(0), where: 'first floor' },
  coal:    { name: 'Coal delivery',      type: 'thump',  level: 2, dur: 40, rooms: row(0), where: 'first floor' },
  wedding: { name: 'Wedding party',      type: 'tune',   level: 2, dur: 55, rooms: col(0), where: 'street side' },
  wires:   { name: 'Singing wires',      type: 'hum',    dur: 60, rooms: col(0), where: 'street side' },
  wind:    { name: 'Wind in the chimney', type: 'rumble', dur: 60, rooms: col(2), where: 'chimney side' },
}
export const DAWN_EVENTS = {
  milk:    { name: 'Milk cart',          type: 'thump',  level: 2, dur: 24, rooms: row(0), where: 'first floor' },
  birds:   { name: 'Birds',              type: 'tune',   level: 2, dur: 24, rooms: row(2), where: 'top floor' },
  sweeper: { name: 'Street sweeper',     type: 'rumble', level: 2, dur: 24, rooms: col(0), where: 'street side' },
}
export const FIXTURES = {
  thump:  'Dripping tap',
  rumble: 'Grumbling boiler pipe',
  hum:    'Humming lamp',
  tune:   'Music box in the wall',
}
export const SECRETS = {
  love:   { name: 'Sweethearts',      text: 'Two grown-ups awake, each liking the other\'s noise, fall in love. They hear each other anywhere.', hint: 'Something about mutual admiration.' },
  guard:  { name: 'The Good Dog',     text: 'Biscuit slept beside Dot, and now guards her. No more barking at the door.', hint: 'Biscuit wants a job.' },
  sea:    { name: 'Dreams of the Sea', text: 'Rain on a sleeping Captain. Nobody minds his snoring now.', hint: 'What does a captain dream about?' },
  novel:  { name: 'The End',          text: 'Ines heard all four noises at once and finished her book. Nothing will wake her.', hint: 'Ines needs one more idea. She has three.' },
  lullaby:{ name: 'Lullaby',          text: 'Dot heard Wren singing in their sleep, and went out like a lamp.', hint: 'Not every Tune is loud.' },
  bread:  { name: 'Fresh Bread',      text: 'At five Tomas took the loaves out. Everyone who heard him forgave everything.', hint: 'Somebody is up at three for a reason.' },
  rest:   { name: 'Laid to Rest',     text: 'Brother Anselm chanted next to the Echo for an hour. It has found some peace.', hint: 'The Echo has unfinished business.' },
  encore: { name: 'Full House',       text: 'Nine parts in one Song.', hint: 'Four parts make a Song. More make a scandal.' },
}
