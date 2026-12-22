// Takeoff, finish and release pose recipes. See issues 068.

import { hammerRecipes, slamRecipes, tomahawkRecipes } from './power.js'
import { pumpRecipes, reverseRecipes } from './reverse-pump.js'
import { turnRecipes, windmillRecipes } from './windmill-turn.js'
import { cradleRecipes, sideDoorRecipes } from './cradle-side-door.js'
import { underpassRecipes } from './underpass.js'
import { glassRecipes } from './glass.js'
import { cycloneRecipes, scorpionRecipes } from './cyclone-scorpion.js'
import { breakerRecipes, cometRecipes, stairwellRecipes } from './comet-breaker-stairwell.js'
import { eclipseRecipes, meteorRecipes } from './eclipse-meteor.js'
import { oneHandLobRecipes, twoHandLobRecipes } from './lobs.js'
import { millLobRecipes, reverseLobRecipes } from './reverse-mill-lobs.js'
import { backHangs, descents, finishStyle, frontHangs, rotateFinishes, sideHangs, signatureLandings } from './style.js'
import { dropsByStyle } from './footwork.js'
import { noKeyframes } from './keys.js'
import { buildFinishMove, finishVariantId } from './compose.js'
import { alleyOops, dunks } from '../../catalog/moves.js'
import { createMissFactory } from './misses.js'

// Look up the pose factory for each of the 18 simulation dunk IDs so a quick slam and an extended finish retain their own gather and flight variants.
const dunkRecipes = {
  slam: slamRecipes,
  hammer: hammerRecipes,
  tomahawk: tomahawkRecipes,
  reverse: reverseRecipes,
  pump: pumpRecipes,
  windmill: windmillRecipes,
  turn: turnRecipes,
  cradle: cradleRecipes,
  sidedoor: sideDoorRecipes,
  underpass: underpassRecipes,
  glass: glassRecipes,
  cyclone: cycloneRecipes,
  scorpion: scorpionRecipes,
  comet: cometRecipes,
  breaker: breakerRecipes,
  stairwell: stairwellRecipes,
  eclipse: eclipseRecipes,
  meteor: meteorRecipes
};
// Dispatch each lob finish to the factory that uses the receiver’s catch time to align the reach with the incoming ball.
const lobRecipes = {
  oop_one: oneHandLobRecipes,
  oop_two: twoHandLobRecipes,
  oop_rev: reverseLobRecipes,
  oop_mill: millLobRecipes
};
// Cycle through compatible hangs and descents by athlete style, preserving explicit landings and adding special landings on tier five and the athlete’s chosen subset of tier four.
const createFinishSelector = persona => {
  const styleGroup = finishStyle(persona);
  const nextFrontHang = rotateFinishes(persona, "hang", frontHangs[styleGroup]);
  const nextSideHang = rotateFinishes(persona, "side", sideHangs[styleGroup]);
  const nextBackHang = rotateFinishes(persona, "back", backHangs[styleGroup]);
  const nextDescent = rotateFinishes(persona, "down", descents[styleGroup]);
  const nextLandingRecording = rotateFinishes(persona, "land", dropsByStyle[styleGroup]);
  const nextSpecialLanding = rotateFinishes(persona, "great", signatureLandings[styleGroup]);
  const specialLandingIndexMod3 = Math.floor(persona.quirk("odd") * 3);
  return (x, y, z) => {
    const hands = y.hands;
    const value = y.tier ?? 0;
    const land = x.land ?? (value === 5 || value === 4 && z % 3 === specialLandingIndexMod3 ? nextSpecialLanding(value3 => !(x.wind && value3.shoots)) : undefined);
    const value2 = x.turn ?? 0;
    return {
      hang: (value2 === -90 ? nextSideHang : Math.abs(value2) % 360 > 90 ? nextBackHang : nextFrontHang)(value3 => (!value3.hands || value3.hands === hands) && !(value3.free && x.arm === noKeyframes)),
      down: nextDescent(),
      drop: land ? null : nextLandingRecording(),
      ...x,
      ...(land ? {
        land
      } : {})
    };
  };
};
const buildFinishPool = (persona, finishes, recipes) => {
  const finishSelector = createFinishSelector(persona);
  return finishes.map(item => recipes(item).map((item2, index) => buildFinishMove(item, finishSelector(item2, item, index), index, persona)));
};
const groupByRotation = (name, recipes) => {
  const lookup = new Map();
  for (const recipe of recipes) {
    const value = ((recipe.turn ?? 0) % 360 + 360) % 360;
    lookup.set(value, [...(lookup.get(value) ?? []), finishVariantId(name, recipe)]);
  }
  return [...lookup];
};
const dunkMoves = persona => buildFinishPool(persona, dunks, record => dunkRecipes[record.id](persona));
const lobMoves = persona => buildFinishPool(persona, alleyOops.map(item => ({
  ...item,
  tier: undefined
})), record => lobRecipes[record.id](persona, record.catchAt));
const dunkMissMoves = persona => {
  const missFactory = createMissFactory(persona);
  return dunks.map(record => missFactory(record, groupByRotation(record.id, dunkRecipes[record.id](persona))));
};
const lobMissMoves = persona => {
  const missFactory = createMissFactory(persona);
  return alleyOops.map(record => missFactory(record, groupByRotation(record.id, lobRecipes[record.id](persona, record.catchAt))));
};

export { dunkMissMoves, dunkMoves, lobMissMoves, lobMoves }
