// Campaign tiers, rivals, substitutions and map text. See issues 107, 108.

import { hashText } from '../../match/math.js'
import { isLit } from './map/tiers.js'

const residentCrew = (app, court) => app.crews.find(item => item.court === court);
const availableResidents = (app, circuit, court) => residentCrew(app, court).members.filter(item => !circuit.squad.includes(item));
function opposingLineup(app, circuit, court) {
  const record = residentCrew(app, court);
  const items = availableResidents(app, circuit, court);
  for (const item of record.members.filter(item2 => circuit.squad.includes(item2))) {
    const value = app.character(item);
    const items2 = app.roster.filter(record2 => record2.crew !== record.id && record2.crew !== "kilowatt" && !circuit.squad.includes(record2.id) && !items.includes(record2.id));
    const apply = record2 => (record2.pos === value.pos ? 0 : 40) + Math.abs(record2.body.height - value.body.height) * 60 + hashText(`${court}:${record2.id}`) % 24;
    items.push([...items2].sort((left, right) => apply(left) - apply(right))[0].id);
  }
  return items;
}
function mayRecruit(app, circuit, court) {
  if (!isLit(circuit, court)) {
    return false;
  }
  const members = residentCrew(app, court).members;
  const length = circuit.squad.slice(0, 3).filter(item => members.includes(item)).length;
  return circuit.squad.filter(item => members.includes(item)).length === length && availableResidents(app, circuit, court).length > 0;
}
const recruitAthlete = (circuit, athleteId) => circuit.squad.includes(athleteId) ? circuit : {
  ...circuit,
  squad: [...circuit.squad, athleteId]
};
const markBlockWon = (circuit, court) => ({
  ...circuit,
  beaten: isLit(circuit, court) ? circuit.beaten : [...circuit.beaten, court],
  finished: circuit.finished || court === "crown"
});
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
