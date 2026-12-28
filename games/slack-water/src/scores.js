import { createScores } from 'scorecade'
import { save } from './save.js'

export const scores = createScores({
  game: 'dills122-slack-water',
  boards: {
    town: { name: 'Townsfolk', format: 'count', best: save.best.town },
    sea: { name: 'Seafolk', format: 'count', best: save.best.sea },
  },
  text: { askName: 'Want this town on the board?', kept: 'Not on the board this time.' },
})
