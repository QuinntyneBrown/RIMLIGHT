// Move tables, action windows, signatures and powers. See issues 023, 026.

import alleyOops from '../data/catalog/moves/alleyOops.json' with {type:'json'}
import passes from '../data/catalog/moves/passes.json' with {type:'json'}
import emotes from '../data/catalog/moves/emotes.json' with {type:'json'}

const defineTrick = (id, name, dir, turbo, dur, chainAt, evade, breakAt, fwd, lat, swap, swapAt, spin, volt, ankle, need, cost) => ({
  id,
  name,
  dir,
  turbo,
  dur,
  chainAt,
  evade,
  breakAt,
  fwd,
  lat,
  swap,
  swapAt,
  spin,
  volt,
  ankle,
  need,
  cost
});
// Pair each of 17 dribble variants with displacement, turbo cost and timing in seconds for evasion, breaking ankles, changing hands and chaining (the crossover swaps hands at 0.17 s and allows chaining at 0.22 s).
const tricks = [defineTrick("cross", "Crossover", "side", false, .42, .22, [.05, .3], .19, .25, .95, true, .17, 0, .018, .45, 35, .03), defineTrick("legs", "Between the Legs", "side", false, .45, .24, [.05, .31], .2, .15, .8, true, .19, 0, .022, .42, 48, .03), defineTrick("back", "Behind the Back", "side", false, .47, .25, [.05, .35], .22, .3, .9, true, .21, 0, .026, .5, 55, .04), defineTrick("hesi", "Hesitation", "neutral", false, .42, .22, [.05, .27], .21, .1, 0, false, 0, 0, .016, .4, 30, .02), defineTrick("inout", "In and Out", "forward", false, .42, .22, [.05, .29], .19, .8, .35, false, 0, 0, .02, .42, 42, .03), defineTrick("stepback", "Step Back", "back", false, .5, .3, [.06, .35], .2, -1.35, 0, false, 0, 0, .024, .48, 45, .05), defineTrick("spin", "Spin Cycle", "side", true, .7, .48, [.08, .57], .33, .7, 1.25, true, .38, 1, .036, .62, 60, .1), defineTrick("double", "Double Cross", "side", true, .7, .48, [.06, .55], .43, .35, .9, false, 0, 0, .042, .74, 70, .1), defineTrick("keyhole", "Keyhole", "forward", true, .73, .54, [.08, .61], .31, 2.2, .5, false, 0, 0, .06, .85, 76, .12), defineTrick("orbit", "Orbit", "forward", true, .68, .47, [.06, .53], .31, 1.4, 0, false, 0, 0, .038, .45, 58, .08), defineTrick("snatch", "Snatch Back", "back", true, .64, .42, [.06, .48], .27, -1.9, .45, true, .23, 0, .044, .72, 68, .1), defineTrick("leash", "The Leash", "signature", true, .75, .53, [.08, .61], .38, .2, .3, true, .46, 0, .05, .7, 66, .1), defineTrick("rainbow", "Rainbow", "signature", true, .92, .72, [.1, .76], .43, 2.4, 0, false, 0, 0, .08, .8, 80, .14), defineTrick("halo", "Halo", "signature", true, .87, .63, [.08, .71], .45, .6, .6, true, .58, 1, .07, .72, 74, .12), defineTrick("roulette", "Roulette", "signature", true, .92, .68, [.08, .75], .43, 1.2, .9, true, .57, 1, .072, .78, 76, .12), defineTrick("pendulum", "Pendulum", "signature", true, .92, .62, [.06, .74], .51, .5, .4, false, 0, 0, .074, .8, 78, .12), defineTrick("shoulders", "Shoulder Roll", "signature", true, .86, .64, [.08, .71], .42, .8, .4, true, .6, 0, .072, .68, 74, .12)];
// Store hop and scoring modifiers for five jump shots with base liftoff, ideal release, automatic release and duration values in seconds that scale inversely with the shooter’s pace.
const jumpShots = [{
  id: "jumper",
  name: "Jumper",
  liftoff: .2,
  ideal: .5,
  auto: .7,
  dur: .98,
  hop: .62,
  acc: 0,
  contest: 1
}, {
  id: "fade",
  name: "Fadeaway",
  liftoff: .18,
  ideal: .5,
  auto: .7,
  dur: 1.02,
  hop: .58,
  acc: -.06,
  contest: .55
}, {
  id: "floater",
  name: "Floater",
  liftoff: .16,
  ideal: .42,
  auto: .62,
  dur: .92,
  hop: .66,
  acc: -.02,
  contest: .6
}, {
  id: "hook",
  name: "Sky Hook",
  liftoff: .2,
  ideal: .48,
  auto: .68,
  dur: .96,
  hop: .5,
  acc: -.01,
  contest: .45
}, {
  id: "sky",
  name: "Moonshot",
  liftoff: .2,
  ideal: .5,
  auto: .7,
  dur: 1.26,
  hop: 1.08,
  acc: 0,
  contest: .9
}];
// Pair each layup’s lateral offset and scoring modifiers with liftoff, automatic release and end times in seconds, from the finger roll at index 0 to the two-step at index 3.
const layups = [{
  id: "finger",
  name: "Finger Roll",
  liftoff: .14,
  release: .45,
  dur: .84,
  lat: 0,
  acc: .02,
  contest: .9
}, {
  id: "scoop",
  name: "Scoop",
  liftoff: .14,
  release: .43,
  dur: .82,
  lat: .2,
  acc: 0,
  contest: .7
}, {
  id: "reverse",
  name: "Reverse Layup",
  liftoff: .15,
  release: .53,
  dur: .97,
  lat: .3,
  acc: -.02,
  contest: .55
}, {
  id: "euro",
  name: "Two-Step",
  liftoff: .36,
  release: .68,
  dur: 1.06,
  lat: 1,
  acc: -.01,
  contest: .6
}];
const defineDunk = (id, name, tier, liftoff, contact, hang, dur, hands, spin, over, rise, volt, need, risk, range) => ({
  id,
  name,
  tier,
  liftoff,
  contact,
  hang,
  dur,
  hands,
  spin,
  over,
  rise,
  loft: 1 + (over + rise) / .9,
  volt,
  need,
  risk,
  range
});
// Keep 18 dunk variants in action index order with tier, hand count, spin, rise and scoring data alongside liftoff time, rim contact time, hang length and total duration in seconds.
const dunks = [defineDunk("slam", "One-Hand Slam", 1, .11, .53, .26, 1.17, 1, 0, 0, .03, .045, 35, .02, 0), defineDunk("hammer", "Two-Hand Hammer", 1, .11, .55, .4, 1.33, 2, 0, 0, .03, .045, 40, .01, 0), defineDunk("tomahawk", "Tomahawk", 2, .11, .63, .24, 1.27, 1, 0, .04, .12, .07, 58, .05, .4), defineDunk("reverse", "Reverse", 2, .11, .67, .34, 1.41, 2, .5, .02, .1, .072, 60, .06, .2), defineDunk("pump", "Double Pump", 2, .11, .71, .34, 1.45, 2, 0, .04, .16, .075, 62, .06, .3), defineDunk("windmill", "Windmill", 3, .11, .95, .26, 1.69, 1, 0, .16, .46, .105, 74, .09, .6), defineDunk("turn", "Full Turn", 3, .11, .97, .28, 1.73, 1, 1, .16, .46, .11, 76, .1, .5), defineDunk("cradle", "Rock-a-Bye", 3, .11, .97, .28, 1.73, 1, 0, .18, .48, .108, 75, .09, .6), defineDunk("sidedoor", "Side Door", 3, .11, .91, .24, 1.63, 1, .25, .14, .42, .1, 72, .08, .7), defineDunk("underpass", "Underpass", 4, .11, 1.21, .26, 1.97, 1, 0, .3, .86, .145, 86, .14, .7), defineDunk("glass", "Off the Glass", 4, .3, 1.38, .32, 2.2, 1, 0, .28, .8, .15, 84, .13, .6), defineDunk("cyclone", "Cyclone", 4, .11, 1.25, .26, 2.01, 1, 2, .3, .9, .15, 88, .15, .6), defineDunk("scorpion", "Scorpion", 4, .11, 1.19, .34, 2.03, 2, .5, .26, .84, .142, 85, .13, .5), defineDunk("comet", "Comet", 5, .13, 1.53, .24, 2.29, 1, 0, .42, 1.2, .2, 60, .04, 3.4), defineDunk("breaker", "Circuit Breaker", 5, .13, 1.49, .4, 2.41, 2, 0, .42, 1.3, .2, 60, .04, 2.4), defineDunk("stairwell", "Stairwell", 5, .13, 1.57, .26, 2.35, 1, 0, .42, 1.26, .2, 60, .04, 3), defineDunk("eclipse", "Eclipse", 5, .13, 1.55, .3, 2.37, 1, 1.5, .42, 1.26, .2, 60, .04, 2.6), defineDunk("meteor", "Meteor", 5, .15, 1.59, .56, 2.67, 2, 0, .5, 1.6, .2, 60, .04, 2.2)];
const dunkDecisionTime = .24;
const dunkRiseByTier = [1, 1, 2, 3, 4, 5].map(item => {
  const values = dunks.filter(record => record.tier === item && record.id !== "glass");
  const apply = value => values.reduce((first, second) => first + second[value], 0) / values.length;
  return {
    contact: apply("contact"),
    over: apply("over"),
    rise: apply("rise")
  };
});
const bigStepTime = .2;
const stealWindow = {
  dur: .35,
  active: [.095, .225],
  lunge: .55,
  cooldown: .4
};
const shoveWindow = {
  dur: .46,
  active: [.095, .225],
  lunge: .9,
  cooldown: 1.4
};
const standingBlock = {
  dur: .79,
  liftoff: .066,
  apex: .352,
  land: .638,
  active: [.1, .5]
};
const skyBlock = {
  dur: 1.24,
  liftoff: .1,
  apex: .52,
  land: .96,
  active: [.22, .74]
};
// Index the regular and sky blocks at 0 and 1 respectively, with inclusive swat windows of 0.10–0.50 and 0.22–0.74 seconds on their action clocks and separate liftoff, apex and landing times.
const blocks = [standingBlock, skyBlock];
const pumpFake = {
  dur: .42,
  chainAt: .26
};
const catchWindow = {
  dur: .18
};
const pickupWindow = {
  dur: .33,
  grabAt: .14
};
const landingWindow = {
  dur: .12
};
const stumbleWindow = {
  dur: .8
};
const brokenAnkles = {
  dur: 2.1,
  downAt: .4,
  getUpAt: 1.05
};
const knockedDown = {
  dur: 2.6,
  downAt: .4,
  getUpAt: 1.35
};
const fumbleWindow = {
  dur: .42
};
const stuffedWindow = {
  dur: 1.15
};
const diveWindow = {
  dur: 1.11,
  grabAt: .28,
  getUpAt: .56
};
const indexById = items => {
  const lookup = new Map(items.map((record, index) => [record.id, index]));
  return value => {
    const value2 = lookup.get(value);
    if (value2 === undefined) {
      throw new Error(`Unknown move id "${value}"`);
    }
    return value2;
  };
};
const trickIndex = indexById(tricks);
const shotIndex = indexById(jumpShots);
const layupIndex = indexById(layups);
const dunkIndex = indexById(dunks);
const oopIndex = indexById(alleyOops);
const passIndex = indexById(passes);
const emoteIndex = indexById(emotes);
const actionTables = Object.freeze(Object.defineProperty({
  __proto__: null,
  ANKLES: brokenAnkles,
  BIG_STEP: bigStepTime,
  BLOCK: standingBlock,
  BLOCKS: blocks,
  CATCH: catchWindow,
  DIVE: diveWindow,
  DUNKS: dunks,
  DUNK_DECIDE_AT: dunkDecisionTime,
  DUNK_RISE: dunkRiseByTier,
  EMOTES: emotes,
  FUMBLE: fumbleWindow,
  KNOCKED: knockedDown,
  LAND: landingWindow,
  LAYUPS: layups,
  OOPS: alleyOops,
  PASSES: passes,
  PICKUP: pickupWindow,
  PUMP: pumpFake,
  SHOTS: jumpShots,
  SHOVE: shoveWindow,
  SKY_BLOCK: skyBlock,
  STEAL: stealWindow,
  STUFFED: stuffedWindow,
  STUMBLE: stumbleWindow,
  TRICKS: tricks,
  dunkIndex,
  emoteIndex,
  layupIndex,
  oopIndex,
  passIndex,
  shotIndex,
  trickIndex
}, Symbol.toStringTag, {
  value: "Module"
}));

export { actionTables, alleyOops, bigStepTime, blocks, brokenAnkles, catchWindow, diveWindow, dunkDecisionTime, dunkIndex, dunkRiseByTier, dunks, emoteIndex, emotes, fumbleWindow, jumpShots, knockedDown, landingWindow, layupIndex, layups, passIndex, passes, pickupWindow, pumpFake, shotIndex, shoveWindow, skyBlock, standingBlock, stealWindow, stuffedWindow, stumbleWindow, trickIndex, tricks }
