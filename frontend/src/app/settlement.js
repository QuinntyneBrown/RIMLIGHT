// Match integration — settlement. See issues 089, 091, 094, 095, 096.

import { teamOf } from '../catalog/rules.js'

function recordResult(app, liveMatch) {
  if (liveMatch.mode === "practice" || liveMatch.mode === "tutorial" || !liveMatch.session.localSlots.length) {
    return;
  }
  const finalState = liveMatch.session.view;
  const localTeams = new Set(liveMatch.session.localSlots.map(item26 => liveMatch.session.cfg.slots[item26].team));
  const updatedRecords = {
    ...app.profile.records
  };
  updatedRecords.games++;
  if (localTeams.has(finalState.winner) && localTeams.size === 1) {
    updatedRecords.wins++;
  }
  finalState.stats.forEach((item26, index16) => {
    if (localTeams.has(teamOf(index16))) {
      updatedRecords.points += item26.pts;
      updatedRecords.dunks += item26.dunks;
      updatedRecords.ankles += item26.ankles;
    }
  });
  for (const localTeam2 of localTeams) {
    updatedRecords.lightsOut += liveMatch.view.tally.lightsOut[localTeam2];
    updatedRecords.bestRun = Math.max(updatedRecords.bestRun, liveMatch.view.tally.bestRun[localTeam2]);
  }
  app.updateProfile({
    records: updatedRecords
  });
}

export { recordResult }
