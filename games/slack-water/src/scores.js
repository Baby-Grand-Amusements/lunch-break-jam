import { createScores } from 'scorecade'
import { save } from './save.js'

export const scores = createScores({
  game: 'dills122-slack-water',
  url: 'https://scores.shwimp.dev',
  savedAs: 'shwimp-scores:v1', // one name for every game that shares these scoreboards
  boards: {
    town: { name: 'Townsfolk', format: 'count', best: save.best.town },
    sea: { name: 'Seafolk', format: 'count', best: save.best.sea },
  },
  text: { askName: 'Want this town on the board?' },
})
