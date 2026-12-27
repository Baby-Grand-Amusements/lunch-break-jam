// Shared by the game and the offline check, so what is measured is what plays.
import { INST } from './synth.js'
export const MIX = { volume: .36, locked: 1, loose: .62 }
const FIXED = { pins: .4, bark: .16, type: .05, ding: .7, dough: .24, tick: .06, tock: .08, drip: .12, box: .9 }
export const bufferSec = (i, l, step) => FIXED[i] || l * step + .06
