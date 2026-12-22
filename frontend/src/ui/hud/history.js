// Commentary data, rivalries and introductions. See issues 093.

import { refersToLegs } from './lines.js'
import { randomUnit } from '../../match/math.js'
import { rivalryFor } from './rivalries.js'
import { athleteLines } from './scripts.js'

function chooseDuel(left, right, seed, recent = new Set(), value = false) {
  if (!left.length || !right.length) {
    return null;
  }
  const state = {
    rng: seed >>> 0
  };
  const apply = (first, second = "") => {
    const items2 = (first ?? []).filter(record3 => record3.id !== second && !record3.text.includes("{") && !(value && refersToLegs(record3)));
    const values = items2.filter(record3 => !recent.has(record3.id));
    const values2 = values.length ? values : items2;
    if (values2.length) {
      return values2[Math.floor(randomUnit(state) * values2.length)];
    }
    return null;
  };
  const items = [];
  for (const item of left) {
    for (const item2 of right) {
      const value2 = rivalryFor(item, item2);
      if (value2) {
        for (const item3 of ["a", "b"]) {
          for (const item4 of value2.lines()[`${item3}.tip`] ?? []) {
            if (item4.back && !recent.has(item4.id) && !(value && refersToLegs(item4))) {
              items.push({
                a: item3 === "a" ? value2.a : value2.b,
                b: item3 === "a" ? value2.b : value2.a,
                about: value2.about,
                lines: [item4.text, item4.back],
                ids: [item4.id]
              });
            }
          }
        }
      }
    }
  }
  if (items.length) {
    return items[Math.floor(randomUnit(state) * items.length)];
  }
  const apply2 = values => {
    const values2 = values.filter(item5 => athleteLines(item5).tip?.some(record3 => !recent.has(record3.id)));
    return (values2.length ? values2 : values)[Math.floor(randomUnit(state) * (values2.length || values.length))];
  };
  let result = apply2(left);
  let result2 = apply2(right);
  if (randomUnit(state) < .5) {
    [result, result2] = [result2, result];
  }
  const record = apply(athleteLines(result).tip);
  const record2 = apply(athleteLines(result2).back) ?? apply(athleteLines(result2).tip, record?.id);
  if (record && record2) {
    return {
      a: result,
      b: result2,
      about: null,
      lines: [record.text, record2.text],
      ids: [record.id, record2.id]
    };
  }
  return null;
}
const recentLinesKey = "rimlight.hud.said";
const recentLinesLimit = 180;
function readRecentLines() {
  try {
    const value = JSON.parse(localStorage.getItem(recentLinesKey) ?? "[]");
    return new Set(Array.isArray(value) ? value.filter(values => typeof values == "string" && values.length < 12).slice(-recentLinesLimit) : []);
  } catch {
    return new Set();
  }
}
function rememberLines(recent) {
  if (!recent.size) {
    return;
  }
  const items = [...readRecentLines()].filter(item => !recent.has(item));
  try {
    localStorage.setItem(recentLinesKey, JSON.stringify([...items, ...recent].slice(-recentLinesLimit)));
  } catch {}
}

export { chooseDuel, readRecentLines, rememberLines }
