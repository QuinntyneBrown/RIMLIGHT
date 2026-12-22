// Campaign tiers, rivals, substitutions and map text. See issues 107, 108.

import { optionsSettings1 } from '../profile/options.js'
import { hashText } from '../match/math.js'
import seasonSettings1 from '../data/campaign/season/seasonSettings1.json' with {type:'json'}

const seasonTable1 = [["deepend", "underline", "nineclouds"], ["pier", "morro", "mirage"], ["icebox", "lantern", "glasshouse"], ["crown"]];
const seasonHelper1 = value => seasonTable1.findIndex(item => item.includes(value));
const seasonTable2 = [[0, 0, 0, 1], [0, 1, 1, 2], [1, 2, 2, 3], [2, 3, 3, 3]];
const seasonTable3 = [11, 15, 21, 21];
const seasonHelper2 = (first, second) => first.beaten.includes(second);
const seasonHelper3 = value => seasonTable1.slice(0, 3).flat().every(item => seasonHelper2(value, item));
function seasonHelper4(first, second) {
  const value = seasonHelper1(second);
  if (value === 0 || first.finished || seasonHelper2(first, second)) {
    return true;
  }
  if (value === 3) {
    return seasonHelper3(first);
  }
  return seasonTable1[value - 1].filter(item => seasonHelper2(first, item)).length >= 2;
}
const seasonHelper5 = value => seasonTable1.flat().find(item => !seasonHelper2(value, item) && seasonHelper4(value, item)) ?? "crown";
function seasonHelper6(first, second) {
  const value = seasonHelper1(second);
  return {
    ...optionsSettings1,
    target: seasonTable3[value],
    difficulty: seasonTable2[first.difficulty][value]
  };
}
const seasonHelper7 = (first, second) => first.crews.find(item => item.court === second);
const seasonHelper8 = (x, y, z) => seasonHelper7(x, z).members.filter(item => !y.squad.includes(item));
function seasonHelper9(app, y, z) {
  const record = seasonHelper7(app, z);
  const items = seasonHelper8(app, y, z);
  for (const item of record.members.filter(item2 => y.squad.includes(item2))) {
    const value = app.character(item);
    const items2 = app.roster.filter(record2 => record2.crew !== record.id && record2.crew !== "kilowatt" && !y.squad.includes(record2.id) && !items.includes(record2.id));
    const apply = record2 => (record2.pos === value.pos ? 0 : 40) + Math.abs(record2.body.height - value.body.height) * 60 + hashText(`${z}:${record2.id}`) % 24;
    items.push([...items2].sort((left, right) => apply(left) - apply(right))[0].id);
  }
  return items;
}
const seasonTable4 = ["lifeguards", "third-rail", "roof-rats"];
function seasonHelper10(app, values, record) {
  if (values.includes(record.id) || values.length >= 3) {
    return false;
  }
  if (record.id.startsWith("custom-")) {
    return true;
  }
  return seasonTable4.includes(record.crew) && !values.some(item => !item.startsWith("custom-") && app.character(item).crew === record.crew);
}
const seasonHelper11 = (active, difficulty) => ({
  squad: [...active],
  active,
  beaten: [],
  difficulty,
  finished: false
});
function seasonHelper12(x, y, z) {
  if (!seasonHelper2(y, z)) {
    return false;
  }
  const members = seasonHelper7(x, z).members;
  const length = y.squad.slice(0, 3).filter(item => members.includes(item)).length;
  return y.squad.filter(item => members.includes(item)).length === length && seasonHelper8(x, y, z).length > 0;
}
const seasonHelper13 = (first, second) => first.squad.includes(second) ? first : {
  ...first,
  squad: [...first.squad, second]
};
const seasonHelper14 = (first, second) => ({
  ...first,
  beaten: seasonHelper2(first, second) ? first.beaten : [...first.beaten, second],
  finished: first.finished || second === "crown"
});
function seasonHelper15(x, y, z) {
  if (!x.active.includes(y) || x.active.includes(z) || !x.squad.includes(z)) {
    return x;
  }
  return {
    ...x,
    active: x.active.map(item => item === y ? z : item)
  };
}
const seasonTable5 = ["Learning. They only laugh a little.", "Fair fights. Most of them.", "They've heard about you.", "They've been waiting for you."];

export { seasonHelper1, seasonHelper10, seasonHelper11, seasonHelper12, seasonHelper13, seasonHelper14, seasonHelper15, seasonHelper2, seasonHelper4, seasonHelper5, seasonHelper6, seasonHelper8, seasonHelper9, seasonSettings1, seasonTable1, seasonTable4, seasonTable5 }
