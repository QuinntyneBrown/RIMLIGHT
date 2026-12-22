// Setup, saved choices, difficulty and local mode helpers. See issues 098, 099, 100, 101, 105.

import { launchSetup } from '../pickup/setup.js'
import { streetRules } from '../pickup/rules.js'

// Fill the two places after the selected athlete from their crew (defaulting to the first crew) and prefer the court’s residents over the first eligible opposing crew.
function practiceTeams(app, athleteId, courtId) {
  const homeCrew = app.crews.find(record => record.id === app.character(athleteId).crew) ?? app.crews[0];
  const [firstTeammateId, secondTeammateId] = homeCrew.members.filter(item => item !== athleteId);
  const opposingCrew = app.crews.find(item => item !== homeCrew && item.court === courtId) ?? app.crews.find(item => item !== homeCrew);
  return [[athleteId, firstTeammateId, secondTeammateId], opposingCrew.members];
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
