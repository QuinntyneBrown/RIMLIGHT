// Setup, saved choices, difficulty and local mode helpers. See issues 098, 099, 100, 101, 105.

import { launchSetup } from '../pickup/setup.js'
import { streetRules } from '../pickup/rules.js'

function practiceTeams(app, athleteId, courtId) {
  const value = app.crews.find(record => record.id === app.character(athleteId).crew) ?? app.crews[0];
  const [items, items2] = value.members.filter(item => item !== athleteId);
  const value2 = app.crews.find(item => item !== value && item.court === courtId) ?? app.crews.find(item => item !== value);
  return [[athleteId, items, items2], value2.members];
}
// Start practice on the requested court with the selected athlete leading the home lineup and the active device controlling the only human slot.
function launchPractice(app, flow, athleteId, court) {
  const [homeLineup, awayLineup] = practiceTeams(app, athleteId, court);
  launchSetup(app, flow, {
    mode: "practice",
    court,
    home: homeLineup,
    away: awayLineup,
    rules: {
      ...streetRules,
      practice: true
    },
    humans: [{
      device: app.input.active.id,
      team: 0,
      name: app.profile.name
    }]
  });
}

export { launchPractice, practiceTeams }
