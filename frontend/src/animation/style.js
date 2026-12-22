// Individual style, gestures, samples and blending. See issues 065.

import { akimboStance, allLiveWaits, baseAweGestures, baseGriefGestures, baseJoyGestures, baseShameGestures, buildCelebrationPool, buildLiveWaitPool, commonCelebrations, commonHabits, gestureWeightsByAthlete, hailStance, idleChoices, idleGestures, inboundPool, proppedStance, recordedGestures, shrugsStance, signatureCelebration, signatureHabits, slackStance, stanceWeights, talksStance, teammatePairs, wavesStance, wellStance } from './poses.js'
import { hashText } from '../match/math.js'
import { motionLerp, motionUnit } from '../motion/decoder.js'
import athleteStylePresets from '../data/animation/style/athleteStylePresets.json' with {type:'json'}
import athleteGaitOverrides from '../data/animation/style/athleteGaitOverrides.json' with {type:'json'}
import performanceProfiles from '../data/animation/style/performanceProfiles.json' with {type:'json'}

const idleActivity = {
  stoic: .5,
  cool: .7,
  proud: .95,
  loose: .95,
  heavy: 1.05,
  bounce: 1.2
};
const readHabit = token => {
  const [value, side] = token.split(":");
  const value2 = idleGestures[value] ?? recordedGestures.find(entry => entry.name === value);
  if (value2 && side) {
    return {
      ...value2,
      side
    };
  }
  return value2;
};
// Weight gestures by idle style and stable quirks, keeping the first habit per name and appending signature habits only for IDs with positive habit weights.
function buildAthleteGesturePools(persona) {
  const {
    idle: idleStyle
  } = persona.style;
  const signatureEntries = gestureWeightsByAthlete[persona.def.id] ?? [];
  const reactionWeight = value2 => {
    const value3 = persona.quirk(`bit/${value2}`);
    if (value3 < .16) {
      return 0;
    }
    return .25 + 2.2 * value3 * value3;
  };
  const habitsByName = new Map();
  const addMissingHabits = (first, second) => {
    for (const item of first) {
      const bit2 = readHabit(item);
      if (bit2 && !habitsByName.has(bit2.name)) {
        habitsByName.set(bit2.name, {
          bit: bit2,
          w: second * (.6 + .8 * persona.quirk(item))
        });
      }
    }
  };
  for (const bit of recordedGestures) {
    const value = stanceWeights[idleStyle][bit.name];
    if (value) {
      habitsByName.set(bit.name, {
        bit,
        w: value * (.5 + persona.quirk(bit.name))
      });
    }
  }
  addMissingHabits(signatureHabits[persona.def.id] ?? [], .7);
  addMissingHabits(idleChoices[idleStyle], .45);
  addMissingHabits(commonHabits, .35);
  const weightReactions = (items, second = 0) => {
    const items2 = items.map(bit3 => ({
      bit: bit3,
      w: bit3.name === "thanks" || bit3.name === "shutter" ? 1 : reactionWeight(bit3.name)
    }));
    for (const [bit2,, signatureEntrie] of signatureEntries) {
      if (second && signatureEntrie) {
        items2.push({
          bit: bit2,
          w: signatureEntrie * second
        });
      }
    }
    return items2.filter(item => item.w > 0);
  };
  const weightExpressions = (...items) => items.map(([bit2, item]) => ({
    bit: bit2,
    w: item * (.6 + .8 * persona.quirk(`says/${bit2.name}`))
  }));
  const joyPool = [...weightReactions(baseJoyGestures, 1), ...weightExpressions([hailStance, 2.4], [wavesStance, 1.2], [talksStance, 1])];
  const awePool = [...weightReactions(baseAweGestures, .4), ...weightExpressions([wellStance, 1], [talksStance, 1.4], [hailStance, 1])];
  const griefPool = [...weightReactions(baseGriefGestures), ...weightExpressions([slackStance, 3.2], [shrugsStance, 3], [wellStance, 3], [talksStance, 2.4], [proppedStance, 1.4], [akimboStance, 1.4])];
  const shamePool = [...weightReactions(baseShameGestures), ...weightExpressions([slackStance, 2.4], [shrugsStance, 2.4], [akimboStance, 1.4], [proppedStance, 1.4])];
  const habitPool = [...habitsByName.values(), ...signatureEntries.filter(item => item[1] > 0).map(([bit2, item]) => ({
    bit: bit2,
    w: item * 1.3
  }))];
  return {
    heat: idleActivity[idleStyle] * (.75 + .35 * persona.style.flair),
    habits: habitPool,
    joy: joyPool,
    awe: awePool,
    grief: griefPool,
    shame: shamePool,
    great: buildCelebrationPool(persona),
    throwIns: inboundPool(persona),
    waits: buildLiveWaitPool(persona),
    all: [...new Map([...recordedGestures, ...teammatePairs.map(item => item.bit), ...Object.values(idleGestures), ...baseJoyGestures, ...baseAweGestures, ...baseGriefGestures, ...baseShameGestures, ...Object.values(gestureWeightsByAthlete).flat().map(item => item[0]), ...Object.values(signatureCelebration), ...commonCelebrations, ...allLiveWaits.filter(entry => !(entry.name in idleGestures) && !recordedGestures.some(entry2 => entry2.name === entry.name))].filter(item => typeof item == "object" && "score" in item).map(entry => [entry.name, entry])).values()]
  };
}
const defaultGait = {
  step: 1,
  ground: 1,
  strict: 0,
  knee: 1,
  heel: 1,
  toe: 0,
  track: 0,
  strike: 0,
  tilt: 0,
  bend: 0,
  hunch: 0,
  neck: 0,
  nod: 0,
  carry: 0,
  wide: 0,
  cross: 1,
  snap: 1,
  flop: 1,
  fist: 0,
  bent: 1,
  swing: 1,
  yaw: 1,
  chest: 1,
  roll: 1,
  shift: 1,
  bob: 1,
  skew: 0,
  heldF: 0,
  heldA: 0,
  heldT: 0,
  heldE: 0,
  low: 0,
  limp: 0,
  beat: 0,
  loose: 1
};
const gaitKeys = Object.keys(defaultGait);
const createGait = () => ({
  ...defaultGait
});
// Interpolate every default gait channel from walk to run into the existing output object using the caller’s blend weight.
function blendGaitStyles(output, walk, run, runWeight) {
  for (let index = 0; index < gaitKeys.length; index++) {
    const gaitKey = gaitKeys[index];
    output[gaitKey] = walk[gaitKey] + (run[gaitKey] - walk[gaitKey]) * runWeight;
  }
}
const fallbackActors = ["102_06", "102_10", "127_07", "127_08", "128_02", "16_45", "16_46"];
const idleHabits = {
  loose: 1.14,
  proud: 1.1,
  bounce: 1.04,
  cool: .98,
  heavy: .94,
  stoic: .8
};
const idleRhythms = {
  bounce: 1.12,
  loose: 1.02,
  proud: .97,
  cool: .93,
  stoic: .92,
  heavy: .88
};
function createAthleteStyle(athlete) {
  const body = athlete.body;
  const value = hashText(athlete.id);
  const apply = value5 => (value >>> value5 & 255) / 255;
  const value2 = motionUnit((body.height - 1.66) / .5);
  const heavy = motionUnit(body.bulk * .65 + value2 * .3 + body.belly * .2);
  const ratio = athlete.stats.speed / 99;
  const options2 = {
    GUARD: ["bounce", "cool", "loose"],
    WING: ["cool", "proud", "loose"],
    BIG: ["heavy", "stoic", "proud"]
  };
  const [nose, turnover, actor] = performanceProfiles[athlete.id] ?? [motionLerp(5, -6, heavy), motionLerp(1.08, .92, heavy), fallbackActors[(value >>> 11) % fallbackActors.length]];
  const [value3, value4] = athleteGaitOverrides[athlete.id] ?? [{}, {}];
  const idle = athleteStylePresets[athlete.id]?.idle ?? options2[athlete.pos][value % 3];
  return {
    idle,
    alt: hashText(athlete.nick) >>> 7 & 1 ? 1 : 0,
    heavy,
    bounce: motionLerp(1.15, .85, heavy) * motionLerp(.85, 1.15, ratio),
    sway: motionLerp(.95, 1.2, heavy),
    lean: motionLerp(.88, 1.12, ratio),
    crouch: motionLerp(1, -.5, value2),
    width: motionLerp(.95, 1.18, body.bulk),
    swing: motionLerp(.9, 1.1, apply(3)),
    elbow: motionLerp(.92, 1.12, body.bulk),
    chin: motionLerp(-3, 4, apply(9)),
    drop: (apply(14) < .5 ? -1 : 1) * motionLerp(1.5, 4.5, apply(17)),
    curl: motionLerp(20, 36, apply(21)),
    tempo: motionLerp(1.03, .97, heavy),
    nose,
    turnover,
    actor,
    flair: motionLerp(.75, 1.3, motionUnit((athlete.stats.handle - 40) / 59)),
    habit: [idleHabits[idle] * motionLerp(.9, 1.12, apply(7)), idleRhythms[idle] * motionLerp(.94, 1.07, apply(13))],
    seed: apply(5),
    stops: ["stride", "jump", "slide", "chop"],
    ...athleteStylePresets[athlete.id],
    run: {
      ...defaultGait,
      limp: motionLerp(-.22, .22, apply(11)),
      ...value3
    },
    walk: {
      ...defaultGait,
      limp: motionLerp(-.25, .25, apply(11)),
      ...value4
    }
  };
}

export { blendGaitStyles, buildAthleteGesturePools, createAthleteStyle, createGait }
