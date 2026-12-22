// Draft order, duplicate guards, auto-fill and team comparison. See issues 099.

import { ratingKeys } from '../../../catalog/rules.js'

// Add the mean of the five highest ratings to 20% of the mean of the five lowest.
function draftRating(athlete) {
  const ratingsDescending = ratingKeys.map(item => athlete.stats[item]).sort((left, right) => right - left);
  return ratingsDescending.slice(0, 5).reduce((first, second) => first + second, 0) / 5 + ratingsDescending.slice(5).reduce((first, second) => first + second, 0) / 25;
}
// Score candidates in pool order and take the highest total of weighted ratings, +7 for the first BIG or −7 for another, positive gains over team highs in handle (×0.16), deep (×0.12), glass (×0.08) and swat (×0.06), +3 for a crew match and 11 times one random draw per candidate.
function pickComputerAthlete(pool, teammates, rng = Math.random) {
  const hasPosition = value => teammates.some(item => item.pos === value);
  const bestTeamRating = value => Math.max(0, ...teammates.map(item => item.stats[value]));
  const scoreCandidate = value => draftRating(value) + (value.pos !== "BIG" ? 0 : hasPosition("BIG") ? -7 : 7) + Math.max(0, value.stats.handle - bestTeamRating("handle")) * .16 + Math.max(0, value.stats.deep - bestTeamRating("deep")) * .12 + Math.max(0, value.stats.glass - bestTeamRating("glass")) * .08 + Math.max(0, value.stats.swat - bestTeamRating("swat")) * .06 + (teammates.some(item => item.crew === value.crew) ? 3 : 0) + rng() * 11;
  return pool.map(item => [item, scoreCandidate(item)]).sort((left, right) => right[1] - left[1])[0][0];
}
// Copy the existing picks and rescore the pool after each addition until three athletes are present, excluding objects already in the lineup.
function fillComputerTeam(pool, partial = []) {
  const lineup = [...partial];
  for (; lineup.length < 3;) {
    lineup.push(pickComputerAthlete(pool.filter(item => !lineup.includes(item)), lineup));
  }
  return lineup;
}

export { fillComputerTeam, pickComputerAthlete }
