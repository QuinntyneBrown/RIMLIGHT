// Campaign tiers, rivals, substitutions and map text. See issues 107, 108.

import { hashText } from '../../match/math.js'
import { isLit } from './map/tiers.js'

// Find the crew assigned to the court so substitutions and recruitment use its original membership.
const residentCrew = (app, court) => app.crews.find(item => item.court === court);
// Keep residents in crew order and exclude the entire squad, including reserves, from both the rival lineup and the recruit list.
const availableResidents = (app, circuit, court) => residentCrew(app, court).members.filter(item => !circuit.squad.includes(item));
// For each missing resident in crew order, skip the defending crew, Kilowatt, the squad and prior picks and take the lowest penalty (40 for a position mismatch plus 60 per metre of height difference plus the court and player ID hash modulo 24).
function opposingLineup(app, circuit, court) {
  const defendingCrew = residentCrew(app, court);
  const opponentIds = availableResidents(app, circuit, court);
  for (const item of defendingCrew.members.filter(item2 => circuit.squad.includes(item2))) {
    const value = app.character(item);
    const items = app.roster.filter(record => record.crew !== defendingCrew.id && record.crew !== "kilowatt" && !circuit.squad.includes(record.id) && !opponentIds.includes(record.id));
    const apply = record => (record.pos === value.pos ? 0 : 40) + Math.abs(record.body.height - value.body.height) * 60 + hashText(`${court}:${record.id}`) % 24;
    opponentIds.push([...items].sort((left, right) => apply(left) - apply(right))[0].id);
  }
  return opponentIds;
}
// Offer an available resident from a lit court only if the squad has gained no members of that crew since the original three were picked.
function mayRecruit(app, circuit, court) {
  if (!isLit(circuit, court)) {
    return false;
  }
  const residentIds = residentCrew(app, court).members;
  const startingResidentCount = circuit.squad.slice(0, 3).filter(item => residentIds.includes(item)).length;
  return circuit.squad.filter(item => residentIds.includes(item)).length === startingResidentCount && availableResidents(app, circuit, court).length > 0;
}
// Append a new recruit to the squad as a reserve without changing the active three, returning the same circuit for a duplicate ID.
const recruitAthlete = (circuit, athleteId) => circuit.squad.includes(athleteId) ? circuit : {
  ...circuit,
  squad: [...circuit.squad, athleteId]
};
// Record each court once in victory order for team zero, reusing the list on repeat wins and keeping the run finished after The Crown.
const markBlockWon = (circuit, court) => ({
  ...circuit,
  beaten: isLit(circuit, court) ? circuit.beaten : [...circuit.beaten, court],
  finished: circuit.finished || court === "crown"
});
// Replace an active player in the same slot only when the incoming player is on the bench, preserving squad order for the recruitment check.
function swapStarter(circuit, outgoing, incoming) {
  if (!circuit.active.includes(outgoing) || circuit.active.includes(incoming) || !circuit.squad.includes(incoming)) {
    return circuit;
  }
  return {
    ...circuit,
    active: circuit.active.map(item => item === outgoing ? incoming : item)
  };
}

export { availableResidents, markBlockWon, mayRecruit, opposingLineup, recruitAthlete, swapStarter }
