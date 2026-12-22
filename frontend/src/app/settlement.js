// Match integration — settlement. See issues 089, 091, 094, 095, 096.

import { teamOf } from '../catalog/rules.js'

function recordResult(app, match) {
  if (match.mode === "practice" || match.mode === "tutorial" || !match.session.localSlots.length) {
    return;
  }
  const view = match.session.view;
  const seen = new Set(match.session.localSlots.map(item30 => match.session.cfg.slots[item30].team));
  const records = {
    ...app.profile.records
  };
  records.games++;
  if (seen.has(view.winner) && seen.size === 1) {
    records.wins++;
  }
  view.stats.forEach((item30, index16) => {
    if (seen.has(teamOf(index16))) {
      records.points += item30.pts;
      records.dunks += item30.dunks;
      records.ankles += item30.ankles;
    }
  });
  for (const item29 of seen) {
    records.lightsOut += match.view.tally.lightsOut[item29];
    records.bestRun = Math.max(records.bestRun, match.view.tally.bestRun[item29]);
  }
  app.updateProfile({
    records
  });
}

export { recordResult }
