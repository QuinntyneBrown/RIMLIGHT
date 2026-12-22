// Draft order, duplicate guards, auto-fill and team comparison. See issues 099.

const draftOrder = firstTeam => {
  const value = 1 - firstTeam;
  return [firstTeam, value, value, firstTeam, firstTeam, value];
};
const picksForTeam = (draft, team) => draft.picks.filter(item => item.team === team).map(record => record.id);
function nextDraftTeam(draft) {
  const items = [picksForTeam(draft, 0).length, picksForTeam(draft, 1).length];
  if (items[0] + items[1] >= 6) {
    return null;
  }
  if (items[0] >= 3) {
    return 1;
  }
  if (items[1] >= 3) {
    return 0;
  }
  return draftOrder(draft.first)[items[0] + items[1]];
}
function nextDrafter(draft, humans) {
  const value = nextDraftTeam(draft);
  if (value === null) {
    return null;
  }
  const values = humans.filter(item => item.team === value);
  if (values.length) {
    return values[picksForTeam(draft, value).length % values.length];
  }
  return null;
}
const pickedBy = (draft, athleteId) => draft.picks.find(record => record.id === athleteId)?.team ?? null;
function lineupForTeam(draft, team, humans) {
  const items = draft.picks.filter(item2 => item2.team === team);
  const items2 = [];
  for (const item of humans.filter(item2 => item2.team === team)) {
    const index = items.findIndex(item2 => item2.by === item.device);
    if (index >= 0) {
      items2.push(items.splice(index, 1)[0].id);
    }
  }
  return [...items2, ...items.map(record => record.id)];
}
function pickAtTurn(draft, turn) {
  const values = draftOrder(draft.first);
  const length = values.slice(0, turn).filter(item => item === values[turn]).length;
  return draft.picks.filter(item => item.team === values[turn])[length];
}

export { draftOrder, lineupForTeam, nextDraftTeam, nextDrafter, pickAtTurn, pickedBy, picksForTeam }
