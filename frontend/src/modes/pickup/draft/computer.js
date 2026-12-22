// Draft order, duplicate guards, auto-fill and team comparison. See issues 099.

import { ratingKeys } from '../../../catalog/rules.js'

function draftRating(athlete) {
  const values = ratingKeys.map(item => athlete.stats[item]).sort((left, right) => right - left);
  return values.slice(0, 5).reduce((first, second) => first + second, 0) / 5 + values.slice(5).reduce((first, second) => first + second, 0) / 25;
}
function pickComputerAthlete(pool, teammates, rng = Math.random) {
  const apply = value => teammates.some(item => item.pos === value);
  const apply2 = value => Math.max(0, ...teammates.map(item => item.stats[value]));
  const apply3 = value => draftRating(value) + (value.pos !== "BIG" ? 0 : apply("BIG") ? -7 : 7) + Math.max(0, value.stats.handle - apply2("handle")) * .16 + Math.max(0, value.stats.deep - apply2("deep")) * .12 + Math.max(0, value.stats.glass - apply2("glass")) * .08 + Math.max(0, value.stats.swat - apply2("swat")) * .06 + (teammates.some(item => item.crew === value.crew) ? 3 : 0) + rng() * 11;
  return pool.map(item => [item, apply3(item)]).sort((left, right) => right[1] - left[1])[0][0];
}
function fillComputerTeam(pool, partial = []) {
  const values = [...partial];
  for (; values.length < 3;) {
    values.push(pickComputerAthlete(pool.filter(item => !values.includes(item)), values));
  }
  return values;
}

export { fillComputerTeam, pickComputerAthlete }
