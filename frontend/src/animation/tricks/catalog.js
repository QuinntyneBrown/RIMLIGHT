// Trick tracks, dribble variants and stage poses. See issues 069.

import { grandTricks } from './grand.js'
import { buildDoubleCrossFromTake, buildHandSwapTrickFromTake, buildTrickWithAuthoredArms, sameHandTrick } from './recordings.js'
import { doubleTakeTricks, keepTricks, swapTricks } from './takes.js'
import { armTricks } from './arms.js'
import { behindBackTricks, crossTricks, legTricks } from './exchanges.js'
import { hesitationTricks, inOutTricks, stepBackTricks } from './step-back.js'
import { doubleTricks, keyholeTricks, orbitTricks, snatchTricks, spinTricks } from './advanced.js'
import { haloTricks, leashTricks, pendulumTricks, rainbowTricks, rouletteTricks, shoulderTricks } from './shoulders.js'
import { tricks } from '../../catalog/moves.js'

const recordingGroups = [...Object.entries(grandTricks.swap).map(([item, items]) => [item, items.map(item2 => value => buildHandSwapTrickFromTake(item, value, item2))]), ...Object.entries(grandTricks.keep).map(([item, items]) => [item, items.map(item2 => value => sameHandTrick(item, value, item2))]), ...Object.entries(doubleTakeTricks).map(([item, items]) => [item, items.map(item2 => value => buildDoubleCrossFromTake(item, value, item2))]), ...Object.entries(swapTricks).map(([item, items]) => [item, items.map(item2 => value => buildHandSwapTrickFromTake(item, value, item2))]), ...Object.entries(keepTricks).map(([item, items]) => [item, items.map(item2 => value => sameHandTrick(item, value, item2))]), ...Object.entries(armTricks).map(([item, items]) => [item, items.map(item2 => value => buildTrickWithAuthoredArms(item, value, item2))])];
const recordedTricks = {};
for (const [recordingGroup, recordingGroup2] of recordingGroups) {
  recordedTricks[recordingGroup] = [...(recordedTricks[recordingGroup] ?? []), ...recordingGroup2];
}
const directionalTricks = {
  cross: crossTricks,
  legs: legTricks,
  back: behindBackTricks,
  inout: inOutTricks,
  spin: spinTricks,
  double: doubleTricks,
  keyhole: keyholeTricks,
  snatch: snatchTricks,
  leash: leashTricks,
  halo: haloTricks,
  roulette: rouletteTricks,
  pendulum: pendulumTricks,
  shoulders: shoulderTricks
};
const fixedTricks = {
  hesi: hesitationTricks,
  stepback: stepBackTricks,
  orbit: orbitTricks,
  rainbow: rainbowTricks
};
const reduceAuthoredWeight = move => ({
  ...move,
  suits: (first, second) => .4 * (move.suits ? move.suits(first, second) : 1)
});
// Build exit lists in sign order (+1, -1) with recordings first, scale authored weights to 40% when a recorded variant exists and share the list for tricks with no directional split.
const trickVariantsByIndexAndDirection = tricks.map(({
  id: item
}) => {
  const items = directionalTricks[item];
  const values = recordedTricks[item] ?? [];
  const callback = values.length ? reduceAuthoredWeight : value => value;
  if (items) {
    return [[...values.map(callback2 => callback2(1)), ...items.map(callback2 => callback(callback2(1)))], [...values.map(callback2 => callback2(-1)), ...items.map(callback2 => callback(callback2(-1)))]];
  }
  const items2 = [...values.map(callback2 => callback2(1)), ...fixedTricks[item].map(callback)];
  return [items2, items2];
});
const buildTrickPool = persona => trickVariantsByIndexAndDirection;

export { buildTrickPool }
