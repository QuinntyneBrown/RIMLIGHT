// Compatibility checks, errors, timing and message validation. See issues 110.

import { hashText } from '../../match/math.js'
import { perks, roster } from '../../catalog/roster.js'
import { courts } from '../../catalog/courts.js'
import { aiMemoryLength, athleteCount, matchConstants } from '../../catalog/rules.js'
import { actionTables, alleyOops, blocks, dunks, emotes, jumpShots, layups, passes, tricks } from '../../catalog/moves.js'
import { matchTuning } from '../../match/attributes.js'
import { validateMatchConfig } from '../../match/config.js'

const stableRoomValue = (key, value) => typeof value == "number" ? Number(value.toPrecision(10)) : value && typeof value == "object" && !Array.isArray(value) ? Object.fromEntries(Object.entries(value).sort(([right], [right2]) => right < right2 ? -1 : 1)) : value;
// Compute the 32-bit hello data value for protocol version 4 by hashing selected athlete fields, court modifiers, sorted perk values and simulation tables with object keys sorted and numbers rounded to ten significant digits.
const roomGameDataHash = hashText(JSON.stringify([roster.map(record => [record.id, record.stats, record.perk, record.hand, record.release, record.sigTrick, record.sigDunk, record.taunt, record.body]), courts.map(record => [record.id, record.mods]), Object.entries(perks).map(([item, item2]) => [item, item2.v, item2.v2, item2.v3]).sort(), {
  ...matchConstants
}, {
  ...actionTables
}, {
  ...matchTuning
}], stableRoomValue));
const builtInById = new Map(roster.map(record => [record.id, record]));
// Look up built-ins first, then check only own properties of the room's custom roster and return null for an unknown ID.
function resolveRoomAthlete(athleteId, customsById) {
  return builtInById.get(athleteId) ?? (Object.hasOwn(customsById, athleteId) ? customsById[athleteId] : null);
}
// Resolve athlete IDs in start order and return null on the first missing definition before passing the lineup and slots to the shared match builder.
function buildRoomMatchConfig(matchStart, customsById) {
  const athletes = [];
  for (const athlete of matchStart.athletes) {
    const roomAthlete = resolveRoomAthlete(athlete, customsById);
    if (!roomAthlete) {
      return null;
    }
    athletes.push(roomAthlete);
  }
  return validateMatchConfig({
    seed: matchStart.seed,
    court: matchStart.court,
    rules: matchStart.rules,
    athletes,
    slots: matchStart.slots
  });
}
// Check athlete, stat, slot and AI dimensions, finite sums, position bounds of ±60, action and variant ranges, slot assignments, phase, ball mode and owner before accepting decoded state.
function isValidSnapshotState(state, config) {
  if (state.athletes.length !== athleteCount || state.slots.length !== config.slots.length || state.stats.length !== athleteCount) {
    return false;
  }
  const variantCountsByAction = [1, tricks.length, jumpShots.length, layups.length, dunks.length, alleyOops.length, passes.length];
  for (const athlete of state.athletes) {
    const value = athlete.x + athlete.y + athlete.z + athlete.vx + athlete.vy + athlete.vz + athlete.yaw + athlete.actT + athlete.dribble + athlete.turbo;
    if (!Number.isFinite(value) || Math.abs(athlete.x) > 60 || Math.abs(athlete.z) > 60 || Math.abs(athlete.y) > 60 || athlete.act < 0 || athlete.act > 20 || athlete.actVar < 0) {
      return false;
    }
    const value2 = athlete.act < variantCountsByAction.length ? variantCountsByAction[athlete.act] : athlete.act === 11 ? blocks.length : athlete.act === 20 ? emotes.length : 1 / 0;
    if (athlete.act > 0 && athlete.actVar >= value2 || athlete.ai.length !== aiMemoryLength || athlete.slot >= state.slots.length) {
      return false;
    }
  }
  const ball = state.ball;
  if (!Number.isFinite(ball.x + ball.y + ball.z + ball.vx + ball.vy + ball.vz + ball.t) || Math.abs(ball.x) > 60 || Math.abs(ball.y) > 60 || Math.abs(ball.z) > 60 || ball.owner < -1 || ball.owner >= athleteCount || ball.mode < 0 || ball.mode > 5 || state.phase < 0 || state.phase > 5) {
    return false;
  }
  for (const slot of state.slots) {
    if (slot.athlete < 0 || slot.athlete >= athleteCount) {
      return false;
    }
  }
  return Number.isFinite(state.time + state.score[0] + state.score[1] + state.volt[0] + state.volt[1] + state.charge[0] + state.charge[1] + state.slow);
}

export { buildRoomMatchConfig, isValidSnapshotState, resolveRoomAthlete, roomGameDataHash }
