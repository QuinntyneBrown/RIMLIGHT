// Takeoff, finish and release pose recipes. See issues 068.

import { motionLerp, motionUnit } from '../../motion/decoder.js'
import signatureShots from '../../data/animation/shots/style/signatureShots.json' with {type:'json'}

function shotStyle(persona) {
  const {
    def: athlete,
    style
  } = persona;
  const {
    shoot,
    deep
  } = athlete.stats;
  const skill = motionUnit((shoot - 50) / 45);
  const big = athlete.pos === "BIG";
  return {
    load: skill > .7 ? "chest" : big ? "belly" : "pocket",
    set: big ? "crown" : "brow",
    let: "straight",
    follow: skill < .3 ? "done" : "goose",
    legs: big ? "dangle" : persona.quirk("legs") < .5 ? "hang" : "quiet",
    down: big ? "flat" : "soft",
    low: motionLerp(9, 15, 1 - skill) * motionLerp(1, .7, style.heavy) + (deep - 60) * .02,
    top: .34,
    way: skill < .25 ? "hitch" : "flow",
    lean: 0,
    turn: 8 + 8 * persona.quirk("turn"),
    roll: 0,
    arch: 5,
    wide: 7.5 * style.width,
    ahead: 3,
    feet: "two",
    kick: 1,
    head: [0, 0, 0],
    off: 0,
    keep: motionLerp(9, 4, skill),
    loose: motionLerp(1.1, .4, skill),
    cheek: motionUnit(style.flair - .7),
    ...signatureShots[athlete.id]
  };
}

export { shotStyle }
