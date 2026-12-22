// Match integration — settlement. See issues 089, 091, 094, 095, 096.

import { teamOf } from '../catalog/rules.js'

function recordResult(app, match) {
  if (match.mode === "practice" || match.mode === "tutorial" || !match.session.localSlots.length) {
    return;
  }
  const view = match.session.view;
  const seen = new Set(match.session.localSlots.map(item29 => match.session.cfg.slots[item29].team));
  const records = {
    ...app.profile.records
  };
  records.games++;
  if (seen.has(view.winner) && seen.size === 1) {
    records.wins++;
  }
  view.stats.forEach((item29, index16) => {
    if (seen.has(teamOf(index16))) {
      records.points += item29.pts;
      records.dunks += item29.dunks;
      records.ankles += item29.ankles;
    }
  });
  for (const item28 of seen) {
    records.lightsOut += match.view.tally.lightsOut[item28];
    records.bestRun = Math.max(records.bestRun, match.view.tally.bestRun[item28]);
  }
  app.updateProfile({
    records
  });
}

export { recordResult }
