// Setup, saved choices, difficulty and local mode helpers. See issues 098, 099, 100, 101, 105.

// Set a 21-point target with win by two, a 20-second clock, a change of possession after scores, specials and house rules on, and CPU index 1.
const streetRules = {
  target: 21,
  winByTwo: true,
  shotClock: 20,
  makeItTakeIt: false,
  lightsOut: true,
  houseRule: true,
  difficulty: 1,
  practice: false
};
// Accept targets of 11, 15 or 21, clocks of 0, 12, 20 or 30 seconds, boolean switches and CPU indices 0–3, defaulting invalid fields individually and clearing practice mode.
function restoreStreetRules(saved) {
  const defaults = streetRules;
  const booleanOrDefault = (first, second) => typeof first == "boolean" ? first : second;
  return {
    target: saved.target === 11 || saved.target === 15 || saved.target === 21 ? saved.target : defaults.target,
    winByTwo: booleanOrDefault(saved.winByTwo, defaults.winByTwo),
    shotClock: [0, 12, 20, 30].includes(saved.shotClock) ? saved.shotClock : defaults.shotClock,
    makeItTakeIt: booleanOrDefault(saved.makeItTakeIt, defaults.makeItTakeIt),
    lightsOut: booleanOrDefault(saved.lightsOut, defaults.lightsOut),
    houseRule: booleanOrDefault(saved.houseRule, defaults.houseRule),
    difficulty: [0, 1, 2, 3].find(item => item === saved.difficulty) ?? defaults.difficulty,
    practice: false
  };
}

export { restoreStreetRules, streetRules }
