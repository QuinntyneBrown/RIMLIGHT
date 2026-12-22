// Setup, saved choices, difficulty and local mode helpers. See issues 098, 099, 100, 101, 105.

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
function restoreStreetRules(saved) {
  const rules = streetRules;
  const apply = (first, second) => typeof first == "boolean" ? first : second;
  return {
    target: saved.target === 11 || saved.target === 15 || saved.target === 21 ? saved.target : rules.target,
    winByTwo: apply(saved.winByTwo, rules.winByTwo),
    shotClock: [0, 12, 20, 30].includes(saved.shotClock) ? saved.shotClock : rules.shotClock,
    makeItTakeIt: apply(saved.makeItTakeIt, rules.makeItTakeIt),
    lightsOut: apply(saved.lightsOut, rules.lightsOut),
    houseRule: apply(saved.houseRule, rules.houseRule),
    difficulty: [0, 1, 2, 3].find(item => item === saved.difficulty) ?? rules.difficulty,
    practice: false
  };
}

export { restoreStreetRules, streetRules }
