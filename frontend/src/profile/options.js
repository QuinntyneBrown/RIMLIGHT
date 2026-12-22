// Setup, saved choices, difficulty and local mode helpers. See issues 098, 099, 100, 101, 105.

import { restoreStreetRules, streetRules } from '../modes/pickup/rules.js'
import { initialDifficulty, readDifficulty } from '../modes/pickup/difficulty.js'

// Keep the last lineups, court choice, rules and CPU preferences in a separate storage entry from the career profile.
const uiStorageKey = "rimlight.ui.v1";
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
      ...streetRules
    },
    eases: true,
    climb: initialDifficulty,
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
        localStorage.setItem(uiStorageKey, JSON.stringify({
          last: menuFlow.last,
          court: menuFlow.court,
          rules: menuFlow.rules,
          eases: menuFlow.eases,
          climb: menuFlow.climb
        }));
      } catch {}
    }
  };
  menuFlow.climb = readDifficulty(null, app.profile.records.wins);
  try {
    const value = JSON.parse(localStorage.getItem(uiStorageKey) ?? "null");
    if (value && typeof value == "object") {
      const config = value;
      if (Array.isArray(config.last) && config.last.length === 2 && config.last.every(isValidLineup)) {
        menuFlow.last = config.last;
      }
      if (config.court === "random" || app.courts.some(record => record.id === config.court)) {
        menuFlow.court = config.court;
      }
      if (config.rules && typeof config.rules == "object") {
        menuFlow.rules = restoreStreetRules(config.rules);
      }
      menuFlow.eases = typeof config.eases == "boolean" ? config.eases : menuFlow.rules.difficulty === streetRules.difficulty;
      menuFlow.climb = readDifficulty(config.climb, app.profile.records.wins);
    }
  } catch {}
  return menuFlow;
}

export { createMenuFlow }
