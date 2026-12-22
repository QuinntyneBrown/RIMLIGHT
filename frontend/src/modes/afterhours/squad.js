// Campaign tiers, rivals, substitutions and map text. See issues 107, 108.

// Limit built-in starters to Lifeguards, Third Rail and Roof Rats and use the first member of the second crew for initial focus.
const startingCrews = ["lifeguards", "third-rail", "roof-rats"];
// Reject duplicate IDs and a fourth pick, then allow IDs starting with custom- without counting them toward the limit of one built-in starter per eligible crew.
function canStartWith(app, selected, athlete) {
  if (selected.includes(athlete.id) || selected.length >= 3) {
    return false;
  }
  if (athlete.id.startsWith("custom-")) {
    return true;
  }
  return startingCrews.includes(athlete.crew) && !selected.some(item => !item.startsWith("custom-") && app.character(item).crew === athlete.crew);
}
// Copy the starter IDs into the squad, retain the original list as the active three and start the chosen city difficulty with no wins and finished set to false.
const newCircuit = (active, difficulty) => ({
  squad: [...active],
  active,
  beaten: [],
  difficulty,
  finished: false
});

export { canStartWith, newCircuit, startingCrews }
