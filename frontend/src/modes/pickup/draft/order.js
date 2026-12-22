// Draft order, duplicate guards, auto-fill and team comparison. See issues 099.

// Give starting team A the first, fourth and fifth picks and team B the second, third and sixth.
const draftOrder = firstTeam => {
  const otherTeam = 1 - firstTeam;
  return [firstTeam, otherTeam, otherTeam, firstTeam, firstTeam, otherTeam];
};
// List one team's athlete IDs in pick order, including picks with no device attribution.
const picksForTeam = (draft, team) => draft.picks.filter(item => item.team === team).map(record => record.id);
// Use the total pick count to index the turn order, skip any side that already has three athletes and return null at six picks.
function nextDraftTeam(draft) {
  const pickCounts = [picksForTeam(draft, 0).length, picksForTeam(draft, 1).length];
  if (pickCounts[0] + pickCounts[1] >= 6) {
    return null;
  }
  if (pickCounts[0] >= 3) {
    return 1;
  }
  if (pickCounts[1] >= 3) {
    return 0;
  }
  return draftOrder(draft.first)[pickCounts[0] + pickCounts[1]];
}
// Rotate through the next team's humans in device order by that team's pick count, returning null for a computer turn or a finished draft.
function nextDrafter(draft, humans) {
  const nextTeam = nextDraftTeam(draft);
  if (nextTeam === null) {
    return null;
  }
  const teamHumans = humans.filter(item => item.team === nextTeam);
  if (teamHumans.length) {
    return teamHumans[picksForTeam(draft, nextTeam).length % teamHumans.length];
  }
  return null;
}
// Return the team that picked this athlete or null when available so a pick by team zero also blocks duplicates.
const pickedBy = (draft, athleteId) => draft.picks.find(record => record.id === athleteId)?.team ?? null;
// Take the first pick attributed to each human on this team in slot order, then append all remaining IDs in their original pick order.
function lineupForTeam(draft, team, humans) {
  const remainingPicks = draft.picks.filter(item2 => item2.team === team);
  const firstPickIds = [];
  for (const item of humans.filter(item2 => item2.team === team)) {
    const index = remainingPicks.findIndex(item2 => item2.by === item.device);
    if (index >= 0) {
      firstPickIds.push(remainingPicks.splice(index, 1)[0].id);
    }
  }
  return [...firstPickIds, ...remainingPicks.map(record => record.id)];
}
// Count earlier slots for the same team to place its picks in the turn strip even when a whole trio was added at once.
function pickAtTurn(draft, turn) {
  const turnOrder = draftOrder(draft.first);
  const teamPickIndex = turnOrder.slice(0, turn).filter(item => item === turnOrder[turn]).length;
  return draft.picks.filter(item => item.team === turnOrder[turn])[teamPickIndex];
}

export { draftOrder, lineupForTeam, nextDraftTeam, nextDrafter, pickAtTurn, pickedBy, picksForTeam }
