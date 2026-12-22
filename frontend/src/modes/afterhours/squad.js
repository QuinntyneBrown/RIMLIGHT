// Campaign tiers, rivals, substitutions and map text. See issues 107, 108.

const startingCrews = ["lifeguards", "third-rail", "roof-rats"];
function canStartWith(app, selected, athlete) {
  if (selected.includes(athlete.id) || selected.length >= 3) {
    return false;
  }
  if (athlete.id.startsWith("custom-")) {
    return true;
  }
  return startingCrews.includes(athlete.crew) && !selected.some(item => !item.startsWith("custom-") && app.character(item).crew === athlete.crew);
}
const newCircuit = (active, difficulty) => ({
  squad: [...active],
  active,
  beaten: [],
  difficulty,
  finished: false
});

export { canStartWith, newCircuit, startingCrews }
