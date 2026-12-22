// Commentary data, rivalries and introductions. See issues 093.

import { refersToLegs } from './lines.js'
import { randomUnit } from '../../match/math.js'
import { rivalryFor } from './rivalries.js'
import { athleteLines } from './scripts.js'

// Use a seeded draw to prefer unheard rival exchanges over paired solo lines, filtering leg and footwear references from both paths when a player wears a blade.
function chooseDuel(left, right, seed, recent = new Set(), hasBlade2 = false) {
  if (!left.length || !right.length) {
    return null;
  }
  const randomState = {
    rng: seed >>> 0
  };
  const pickSoloLine = (first, second = "") => {
    const items = (first ?? []).filter(record => record.id !== second && !record.text.includes("{") && !(hasBlade2 && refersToLegs(record)));
    const values = items.filter(record => !recent.has(record.id));
    const values2 = values.length ? values : items;
    if (values2.length) {
      return values2[Math.floor(randomUnit(randomState) * values2.length)];
    }
    return null;
  };
  const rivalExchanges = [];
  for (const item of left) {
    for (const item2 of right) {
      const value = rivalryFor(item, item2);
      if (value) {
        for (const item3 of ["a", "b"]) {
          for (const item4 of value.lines()[`${item3}.tip`] ?? []) {
            if (item4.back && !recent.has(item4.id) && !(hasBlade2 && refersToLegs(item4))) {
              rivalExchanges.push({
                a: item3 === "a" ? value.a : value.b,
                b: item3 === "a" ? value.b : value.a,
                about: value.about,
                lines: [item4.text, item4.back],
                ids: [item4.id]
              });
            }
          }
        }
      }
    }
  }
  if (rivalExchanges.length) {
    return rivalExchanges[Math.floor(randomUnit(randomState) * rivalExchanges.length)];
  }
  const pickSpeaker = values => {
    const values2 = values.filter(item5 => athleteLines(item5).tip?.some(record => !recent.has(record.id)));
    return (values2.length ? values2 : values)[Math.floor(randomUnit(randomState) * (values2.length || values.length))];
  };
  let openerId = pickSpeaker(left);
  let responderId = pickSpeaker(right);
  if (randomUnit(randomState) < .5) {
    [openerId, responderId] = [responderId, openerId];
  }
  const openingLine = pickSoloLine(athleteLines(openerId).tip);
  const responseLine = pickSoloLine(athleteLines(responderId).back) ?? pickSoloLine(athleteLines(responderId).tip, openingLine?.id);
  if (openingLine && responseLine) {
    return {
      a: openerId,
      b: responderId,
      about: null,
      lines: [openingLine.text, responseLine.text],
      ids: [openingLine.id, responseLine.id]
    };
  }
  return null;
}
const recentLinesKey = "rimlight.hud.said";
const recentLinesLimit = 180;
// Read rimlight.hud.said into a set from the last 180 strings shorter than 12 characters, returning an empty set for malformed or unavailable storage.
function readRecentLines() {
  try {
    const value = JSON.parse(localStorage.getItem(recentLinesKey) ?? "[]");
    return new Set(Array.isArray(value) ? value.filter(values => typeof values == "string" && values.length < 12).slice(-recentLinesLimit) : []);
  } catch {
    return new Set();
  }
}
// Move reused IDs to the end in batch order and persist only the newest 180 entries without interrupting play on a failed write.
function rememberLines(recent) {
  if (!recent.size) {
    return;
  }
  const olderIds = [...readRecentLines()].filter(item => !recent.has(item));
  try {
    localStorage.setItem(recentLinesKey, JSON.stringify([...olderIds, ...recent].slice(-recentLinesLimit)));
  } catch {}
}

export { chooseDuel, readRecentLines, rememberLines }
