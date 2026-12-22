// Trick tracks, dribble variants and stage poses. See issues 069.

import { buildTrickPool } from './tricks/catalog.js'
import { buildLayupPool, buildPumpPool, buildShotPool } from './shots/catalog.js'
import { buildPassPool } from './passes/catalog.js'
import { buildEmotePool } from './emotes/catalog.js'
import { dunkMissMoves, dunkMoves, lobMissMoves, lobMoves } from './dunks/catalog.js'
import { alleyOops, brokenAnkles, diveWindow, dunkDecisionTime, dunks, jumpShots, knockedDown, layups, pickupWindow, shoveWindow, skyBlock, standingBlock, stealWindow } from '../catalog/moves.js'
import { buildContactMovePools } from './reactions/pools.js'
import { athleteActions } from '../catalog/rules.js'

const addBeats = (moves, ...beats) => moves.map(item => ({
  ...item,
  beats: [...(item.beats ?? []), ...beats]
}));
const movementFactories = {
  tricks: buildTrickPool,
  pump: buildPumpPool,
  passes: buildPassPool,
  emotes: buildEmotePool,
  dunkMisses: dunkMissMoves,
  oopMisses: lobMissMoves,
  shots: value => buildShotPool(value).map((item, index) => addBeats(item, jumpShots[index].liftoff, jumpShots[index].dur - .07)),
  layups: value => buildLayupPool(value).map(([item, item2], index) => [addBeats(item, layups[index].liftoff), addBeats(item2, layups[index].liftoff)]),
  dunks: value => dunkMoves(value).map((item, index) => addBeats(item, dunks[index].liftoff)),
  oops: value => lobMoves(value).map((item, index) => addBeats(item, .1, alleyOops[index].catchAt)),
  body: value => {
    const contactMovePools = buildContactMovePools(value);
    return {
      ...contactMovePools,
      steal: addBeats(contactMovePools.steal, ...stealWindow.active),
      shove: addBeats(contactMovePools.shove, ...shoveWindow.active),
      block: addBeats(contactMovePools.block, standingBlock.liftoff, standingBlock.apex, standingBlock.land),
      skyblock: addBeats(contactMovePools.skyblock, skyBlock.liftoff, skyBlock.apex, skyBlock.land),
      pickup: addBeats(contactMovePools.pickup, pickupWindow.grabAt),
      ankles: addBeats(contactMovePools.ankles, brokenAnkles.downAt, brokenAnkles.getUpAt),
      knocked: addBeats(contactMovePools.knocked, knockedDown.downAt, knockedDown.getUpAt),
      dive: addBeats(contactMovePools.dive, diveWindow.grabAt, diveWindow.getUpAt)
    };
  }
};
const movementGroups = Object.keys(movementFactories);
let lastMoveLearnTick = -1;
// Cache groups on demand for each athlete and use a shared timestamp to limit warmup to one group across athletes on successive calls at the same time.
class AthleteMoveCache {
  constructor(persona) {
    this.p = persona;
  }
  made = {};
  known = 0;
  get(groupName) {
    return this.made[groupName] ??= movementFactories[groupName](this.p);
  }
  learn(timeSeconds) {
    if (!(this.known === movementGroups.length || timeSeconds === lastMoveLearnTick)) {
      lastMoveLearnTick = timeSeconds;
      this.get(movementGroups[this.known++]);
    }
  }
}
const receptionByAction = {
  [athleteActions.Catch]: "catch",
  [athleteActions.Steal]: "steal",
  [athleteActions.Shove]: "shove",
  [athleteActions.Block]: "block",
  [athleteActions.Pickup]: "pickup",
  [athleteActions.Land]: "land",
  [athleteActions.Stumble]: "stumble",
  [athleteActions.Ankles]: "ankles",
  [athleteActions.Knocked]: "knocked",
  [athleteActions.Fumble]: "fumble",
  [athleteActions.Stuffed]: "stuffed",
  [athleteActions.Dive]: "dive"
};
const highTierDunkIndex = dunks.findIndex(item => item.tier === 3);
// Look up candidates by action and variant, using the hand at action start for directional lists and the first trick list when no direction was supplied.
function getActionPoseVariants(moveCache, athleteState, startHand) {
  const variantIndex = athleteState.actVar;
  const directionIndex = athleteState.actDir === startHand ? 1 : 0;
  switch (athleteState.act) {
    case athleteActions.Trick:
      return moveCache.get("tricks")[variantIndex][athleteState.actDir !== 0 ? directionIndex : 0];
    case athleteActions.Shot:
      return moveCache.get("shots")[variantIndex];
    case athleteActions.Pump:
      return moveCache.get("pump");
    case athleteActions.Layup:
      return moveCache.get("layups")[variantIndex][directionIndex];
    case athleteActions.Dunk:
      if (variantIndex === 0 && (athleteState.big ?? 0) > .5 && athleteState.actT < dunkDecisionTime) {
        return moveCache.get("dunks")[highTierDunkIndex];
      }
      return (athleteState.actK < 0 && athleteState.actT >= dunks[variantIndex].contact ? moveCache.get("dunkMisses") : moveCache.get("dunks"))[variantIndex];
    case athleteActions.Oop:
      return (athleteState.actK <= 0 && athleteState.actT > alleyOops[variantIndex].contact + .02 ? moveCache.get("oopMisses") : moveCache.get("oops"))[variantIndex];
    case athleteActions.Pass:
      return moveCache.get("passes")[variantIndex][directionIndex];
    case athleteActions.Emote:
      return moveCache.get("emotes")[variantIndex];
  }
  if (athleteState.act === athleteActions.Block && variantIndex === 1) {
    return moveCache.get("body").skyblock;
  }
  const bodyMoveKey = receptionByAction[athleteState.act];
  if (bodyMoveKey) {
    return moveCache.get("body")[bodyMoveKey];
  }
  return null;
}

export { AthleteMoveCache, getActionPoseVariants }
