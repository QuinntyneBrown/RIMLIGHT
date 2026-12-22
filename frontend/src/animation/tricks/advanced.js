// Trick tracks, dribble variants and stage poses. See issues 069.

import { kiteSpin, spinDribble, sweepSpin, tallSpin } from './spin.js'
import { buildDoubleCrossPose, loopDouble, sewDouble } from './double.js'
import { doorKeyhole, keyhole, raceKeyhole, strollKeyhole, waiterKeyhole } from './keyhole.js'
import { hemOrbit, highOrbit, orbit } from './orbit.js'
import { bullSnatch, catSnatch, drawerSnatch, snatch } from './snatch.js'

const spinTricks = [spinDribble, tallSpin, kiteSpin, sweepSpin];
const doubleTricks = [buildDoubleCrossPose, sewDouble, loopDouble];
const keyholeTricks = [keyhole, strollKeyhole, raceKeyhole, waiterKeyhole, doorKeyhole];
const orbitTricks = [orbit, hemOrbit, highOrbit];
const snatchTricks = [snatch, drawerSnatch, bullSnatch, catSnatch];

export { doubleTricks, keyholeTricks, orbitTricks, snatchTricks, spinTricks }
