// Trick tracks, dribble variants and stage poses. See issues 069.

import { buildCrossoverPose, carefulCross, flowCross, shoveCross, skateCross, snapCross, splitCross, strideCross, swayCross } from './crossover.js'
import { betweenLegs, buildBetweenLegsHopPose, kneeLegs, pullLegs, strideLegs, weaveLegs } from './between-legs.js'
import { behindBack, dipBack, slingBack, strideBack, tuckBack } from './behind-back.js'

const crossTricks = [buildCrossoverPose, snapCross, skateCross, splitCross, flowCross, strideCross, carefulCross, shoveCross, swayCross];
const legTricks = [betweenLegs, buildBetweenLegsHopPose, kneeLegs, pullLegs, weaveLegs, value => strideLegs(value, true), value => strideLegs(value, false)];
const behindBackTricks = [behindBack, slingBack, tuckBack, dipBack, strideBack];

export { behindBackTricks, crossTricks, legTricks }
