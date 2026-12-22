// Catalog lookups and match configuration. See issues 011, 021, 007.

import { athleteCount, maximumSlots, teamOf, teamSize } from '../catalog/rules.js'
import { courts, neutralHouseRule } from '../catalog/courts.js'

// Define 21-point win-by-two rules with a 20-second clock, possession changes after makes, specials and house rules enabled, difficulty 1 and practice disabled.
const defaultRules = {
  target: 21,
  winByTwo: true,
  shotClock: 20,
  makeItTakeIt: false,
  lightsOut: true,
  houseRule: true,
  difficulty: 1,
  practice: false
};
// Copy six ordered athletes and the supplied rules, coerce the seed to unsigned 32 bits, retain the court ID even without active modifiers and resolve up to six slots in order by cycling within each team.
function validateMatchConfig(config) {
  if (config.athletes.length !== athleteCount) {
    throw new Error(`A match needs ${athleteCount} athletes, got ${config.athletes.length}`);
  }
  if (config.slots.length > maximumSlots) {
    throw new Error(`At most ${maximumSlots} people can play, got ${config.slots.length}`);
  }
  const venue = courts.find(record => record.id === config.court);
  const assigned = new Set();
  return {
    seed: config.seed >>> 0,
    court: config.court,
    rules: {
      ...config.rules
    },
    mods: {
      ...neutralHouseRule,
      ...(config.rules.houseRule ? venue?.mods : undefined)
    },
    athletes: config.athletes.slice(),
    slots: config.slots.map(item => {
      const value = item.team * teamSize;
      let athlete = teamOf(item.athlete) === item.team && item.athlete >= 0 && item.athlete < athleteCount ? item.athlete : value;
      for (let index = 0; assigned.has(athlete) && index < teamSize; index++) {
        athlete = value + (athlete - value + 1) % teamSize;
      }
      assigned.add(athlete);
      return {
        ...item,
        athlete
      };
    })
  };
}

export { defaultRules, validateMatchConfig }
