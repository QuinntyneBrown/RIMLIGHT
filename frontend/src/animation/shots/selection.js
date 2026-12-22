// Takeoff, finish and release pose recipes. See issues 068.

import { shotDropMarkers, shotHandMarkers, shotRiseMarkers } from './recordings.js'
import { motionSmoothstep } from '../../motion/decoder.js'

const mirroredShot = (marker, mirror = false) => mirror ? {
  ...marker,
  mirror: true
} : marker;
const shotRecordings = ([rise, hands, drop, mirror], {
  drop: alternative = drop === "jumper" ? hands === "rhythm" ? "square" : "rhythm" : undefined,
  ...options2
}) => ({
  up: mirroredShot(shotRiseMarkers[rise], mirror),
  hands: shotHandMarkers[hands],
  down: mirroredShot(shotDropMarkers[drop], mirror),
  ...(alternative ? {
    drop: shotDropMarkers[alternative]
  } : {}),
  ...options2
});
const shotShowmanship = context => Math.max(context.lights, motionSmoothstep(.5, .9, context.big), .25 * motionSmoothstep(.55, .85, context.fire));

export { shotRecordings, shotShowmanship }
