// Compatibility checks, errors, timing and message validation. See issues 110.

import { isBoolean, isIntegerBetween, isMessageRecord } from './fields.js'
import { minimumDifficulty } from '../../catalog/rules.js'

// Require a target of 11, 15 or 21, boolean switches, numeric difficulty from -0.5 through 3 and an integer shot clock of 0 or 8 through 60 seconds, then force practice off.
function parseRoomRules(input) {
  if (!isMessageRecord(input)) {
    return null;
  }
  const {
    target: targetScore,
    winByTwo,
    shotClock: shotClockSeconds,
    makeItTakeIt,
    lightsOut,
    houseRule: houseRule2,
    difficulty
  } = input;
  if (targetScore !== 11 && targetScore !== 15 && targetScore !== 21 || !isBoolean(winByTwo) || !isBoolean(makeItTakeIt) || !isBoolean(lightsOut) || !isBoolean(houseRule2) || typeof difficulty != "number" || !(difficulty >= minimumDifficulty && difficulty <= 3) || !isIntegerBetween(shotClockSeconds, 0, 60) || shotClockSeconds > 0 && shotClockSeconds < 8) {
    return null;
  }
  return {
    target: targetScore,
    winByTwo,
    shotClock: shotClockSeconds,
    makeItTakeIt,
    lightsOut,
    houseRule: houseRule2,
    difficulty,
    practice: false
  };
}

export { parseRoomRules }
