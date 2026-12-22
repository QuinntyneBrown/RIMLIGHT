// Setup, saved choices, difficulty and local mode helpers. See issues 098, 099, 100, 101, 105.

import { difficultyNames, minimumDifficulty } from '../catalog/rules.js'
import { focusLimit2, focusLimit3, focusSettings2 } from '../ui/navigation/focus.js'
import { clamp } from '../match/math.js'

const optionsLimit1 = 2;
const optionsValue1 = difficultyNames.length - 1;
function optionsHelper1(first, second) {
  if (!second) {
    return first;
  }
  const run = second > 0 ? Math.max(first.run, 0) + 1 : Math.min(first.run, 0) - 1;
  if (Math.abs(second) < focusLimit3 && Math.abs(run) < optionsLimit1) {
    return {
      level: first.level,
      run
    };
  }
  return {
    level: clamp(Math.round((first.level + (second > 0 ? focusLimit2 : -.4)) * 10) / 10, minimumDifficulty, optionsValue1),
    run: 0
  };
}
function optionsHelper2(first, second) {
  const value = first && typeof first == "object" ? first : {};
  return {
    level: typeof value.level == "number" && value.level >= minimumDifficulty && value.level <= optionsValue1 ? Math.round(value.level * 10) / 10 : second > 0 ? 1 : focusSettings2.level,
    run: Number.isInteger(value.run) ? clamp(value.run, 1 - optionsLimit1, optionsLimit1 - 1) : 0
  };
}
function optionsHelper3(first, second) {
  if (second.level === first.level) {
    return null;
  }
  if (second.level > first.level) {
    return {
      big: "Up",
      text: second.level >= optionsValue1 ? "Nobody left to call but the worst of them." : "Word gets around. The next crew is better."
    };
  }
  return {
    big: "Easy",
    text: "The next crew owes you a favor."
  };
}
const optionsSettings1 = {
  target: 21,
  winByTwo: true,
  shotClock: 20,
  makeItTakeIt: false,
  lightsOut: true,
  houseRule: true,
  difficulty: 1,
  practice: false
};
const optionsText1 = "rimlight.ui.v1";
// Start each visit with no human assignments, teams or draft, restoring only saved setup choices and accepting the last two lineups only if each contains three distinct known athlete IDs.
function createMenuFlow(app) {
  const isKnownAthleteId = value2 => typeof value2 == "string" && (app.roster.some(record => record.id === value2) || app.profile.customs.some(record => record.id === value2));
  const isValidLineup = values => Array.isArray(values) && values.length === 3 && new Set(values).size === 3 && values.every(isKnownAthleteId);
  const menuFlow = {
    humans: [],
    teams: null,
    draft: null,
    court: app.courts[1]?.id ?? app.courts[0].id,
    rules: {
      ...optionsSettings1
    },
    eases: true,
    climb: focusSettings2,
    last: null,
    up: null,
    circuitCourt: null,
    lit: null,
    say: null,
    graduated: false,
    locals: [],
    invite: null,
    save() {
      try {
        localStorage.setItem(optionsText1, JSON.stringify({
          last: menuFlow.last,
          court: menuFlow.court,
          rules: menuFlow.rules,
          eases: menuFlow.eases,
          climb: menuFlow.climb
        }));
      } catch {}
    }
  };
  menuFlow.climb = optionsHelper2(null, app.profile.records.wins);
  try {
    const value = JSON.parse(localStorage.getItem(optionsText1) ?? "null");
    if (value && typeof value == "object") {
      const config = value;
      if (Array.isArray(config.last) && config.last.length === 2 && config.last.every(isValidLineup)) {
        menuFlow.last = config.last;
      }
      if (config.court === "random" || app.courts.some(record => record.id === config.court)) {
        menuFlow.court = config.court;
      }
      if (config.rules && typeof config.rules == "object") {
        menuFlow.rules = optionsHelper6(config.rules);
      }
      menuFlow.eases = typeof config.eases == "boolean" ? config.eases : menuFlow.rules.difficulty === optionsSettings1.difficulty;
      menuFlow.climb = optionsHelper2(config.climb, app.profile.records.wins);
    }
  } catch {}
  return menuFlow;
}
function optionsHelper4(config) {
  if (config.eases) {
    config.rules = {
      ...config.rules,
      difficulty: config.climb.level
    };
  }
  return config.rules;
}
function optionsHelper5(x, y, z) {
  const config = x.match?.setup;
  const team = config?.humans[0]?.team;
  if (!y.eases || config?.mode !== "quick" || team === undefined || config.humans.some(item => item.team !== team)) {
    return null;
  }
  const climb = y.climb;
  y.climb = optionsHelper1(climb, z[team] - z[optionsHelper11(team)]);
  config.rules = optionsHelper4(y);
  y.save();
  return optionsHelper3(climb, y.climb);
}
function optionsHelper6(rules) {
  const rules2 = optionsSettings1;
  const apply = (first, second) => typeof first == "boolean" ? first : second;
  return {
    target: rules.target === 11 || rules.target === 15 || rules.target === 21 ? rules.target : rules2.target,
    winByTwo: apply(rules.winByTwo, rules2.winByTwo),
    shotClock: [0, 12, 20, 30].includes(rules.shotClock) ? rules.shotClock : rules2.shotClock,
    makeItTakeIt: apply(rules.makeItTakeIt, rules2.makeItTakeIt),
    lightsOut: apply(rules.lightsOut, rules2.lightsOut),
    houseRule: apply(rules.houseRule, rules2.houseRule),
    difficulty: [0, 1, 2, 3].find(item => item === rules.difficulty) ?? rules2.difficulty,
    practice: false
  };
}
function optionsHelper7(x, y, config) {
  const practice = config.rules.practice;
  y.up = {
    hot: config.home,
    cold: practice ? null : config.away,
    plain: practice || !config.rules.houseRule
  };
  x.startLocal(config);
}
function optionsHelper8(app, y, z) {
  const value = app.crews.find(record => record.id === app.character(y).crew) ?? app.crews[0];
  const [items, items2] = value.members.filter(item => item !== y);
  const value2 = app.crews.find(item => item !== value && item.court === z) ?? app.crews.find(item => item !== value);
  return [[y, items, items2], value2.members];
}
function optionsHelper9(app, y, z, court) {
  const [home, away] = optionsHelper8(app, z, court);
  optionsHelper7(app, y, {
    mode: "practice",
    court,
    home,
    away,
    rules: {
      ...optionsSettings1,
      practice: true
    },
    humans: [{
      device: app.input.active.id,
      team: 0,
      name: app.profile.name
    }]
  });
}
const optionsHelper10 = (first, second) => second === "random" ? first.courts[Math.floor(Math.random() * first.courts.length)].id : second;
const optionsHelper11 = value => value === 0 ? 1 : 0;

export { createMenuFlow, optionsHelper10, optionsHelper4, optionsHelper5, optionsHelper7, optionsHelper8, optionsHelper9, optionsSettings1 }
