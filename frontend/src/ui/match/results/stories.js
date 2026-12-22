// Result story, statistics and rematch controls. See issues 096, 120.

import { lowerLimbTerms } from '../../hud/lines.js'
import { spokenNumber } from '../../hud/scripts.js'
import { performanceRating, standoutStats } from '../../hud/statistics.js'
import { athleteCount, teamOf } from '../../../catalog/rules.js'
import { randomUnit } from '../../../match/math.js'
import headlinePatterns from '../../../data/ui/match/results/stories/headlinePatterns.json' with {type:'json'}

const masthead = {
  name: "The Outage",
  when: "Printed when the power allows",
  price: "Price: one bucket",
  weather: "Weather: dark"
};
const postgameLines = {
  won: ["Your court tonight.", "Tell your mama.", "Lock the gate behind you.", "Act like you do this daily.", "Frame this one."],
  lost: ["Their court now.", "Blame the shoes.", "Walk home the long way.", "Put your name on the list.", "Don’t show this to anybody."],
  even: ["Court is taken.", "That settles that.", "Somebody owes somebody lunch."]
};
const awardLabels = {
  pts: "Tonight’s problem",
  blk: "Head of security",
  stl: "Lost and found",
  ankles: "Ankle collector",
  ast: "Room service",
  reb: "Night janitor",
  twom: "Parking lot legend",
  dunks: "Air traffic",
  fgm: "Did not miss. Rude.",
  style: "Mostly decoration"
};
const alternateAwardLabel = "Detour of the night";
const awardLabel = (stat, hasProsthesis) => hasProsthesis && stat === "ankles" ? alternateAwardLabel : awardLabels[stat] ?? awardLabels.pts;
const fillHeadline = (pattern, replacements) => pattern.replace(/\{(\w)\}/g, (first, second) => replacements[second] ?? "");
const filterHeadlines = (lines, hasProsthesis) => hasProsthesis ? lines.filter(item => !lowerLimbTerms.test(item)) : lines;
const scoreAward = (value, threshold, scale) => value >= threshold ? value / scale : 0;
const awardCategories = {
  ankles: {
    title: "Ankle collector",
    other: alternateAwardLabel,
    of: value => scoreAward(value.ankles, 2, 2.2),
    n: value => value.ankles,
    lines: ["{n} pairs. The shelf is full.", "{n} pairs, all sizes.", "{n} people still turning around."]
  },
  stl: {
    title: "Pickpocket of the night",
    of: value => scoreAward(value.stl, 2, 2.8),
    n: value => value.stl,
    lines: ["{n} steals. Check your keys.", "Took {n}. Never asked once.", "{n} steals. Walked, never ran."]
  },
  blk: {
    title: "Head of security",
    of: value => scoreAward(value.blk, 2, 2.4),
    n: value => value.blk,
    lines: ["{n} sent home. Not on the list.", "{n} turned away at the door.", "{n} blocks. Wrong shoes, all of them."]
  },
  deep: {
    title: "Parking lot legend",
    of: value => scoreAward(value.twom, 2, 2.6),
    n: value => value.twom,
    lines: ["{n} from deep. The net sent a postcard.", "{n} from outside. Never once came in.", "{n} from the parking lot, roughly."]
  },
  dunks: {
    title: "Air traffic",
    of: value => scoreAward(value.dunks, 3, 3.8),
    n: value => value.dunks,
    lines: ["{n} dunks. The rim took Monday off.", "{n} dunks. The neighbors called.", "{n} dunks. Somebody tighten those bolts."]
  },
  ast: {
    title: "Table service",
    of: value => scoreAward(value.ast, 3, 4),
    n: value => value.ast,
    lines: ["{n} served hot. No tips.", "{n} plates out, nothing spilled.", "{n} assists. Somebody say thank you."]
  },
  reb: {
    title: "Night janitor",
    of: value => scoreAward(value.reb, 5, 6.5),
    n: value => value.reb,
    lines: ["{n} misses swept up. Union rates.", "{n} rebounds. Somebody has to clean.", "{n} rebounds. None left for the birds."]
  },
  sure: {
    title: "Nothing to confess",
    of: value => value.fga >= 4 && value.fgm === value.fga ? 1.6 : 0,
    n: value => value.fgm,
    lines: ["{d} for {a}. Somebody check that ball.", "{d} for {a}. The rim felt nothing."]
  },
  style: {
    title: "Mostly decoration",
    of: value => scoreAward(value.style, 900, 1900),
    n: value => value.style,
    lines: ["Style: {d}. Half of it was necessary.", "Style: {d}. The ball got dizzy.", "Style: {d}. Points came second."]
  },
  brick: {
    title: "Bricklayer of the night",
    bad: true,
    of: value => value.fga >= 5 && value.fgm / value.fga < .42 ? (value.fga - value.fgm) / 4.4 * (1.15 - value.fgm / value.fga) : 0,
    n: value => value.fgm,
    lines: ["{d} for {a}. The wall is nearly done.", "{d} for {a}. Bring a level next time.", "{d} for {a}. Building permit pending.", "{d} for {a}. The rim wants an apology."]
  },
  floor: {
    title: "Most time on the floor",
    bad: true,
    of: (first, second) => scoreAward(second.fell, 2, 1.9),
    n: (first, second) => second.fell,
    lines: ["{n} visits. The floor says hi.", "{n} trips down. No luggage.", "{n} times. Knows every crack by name.", "Down {t}. Gets mail there now."]
  },
  under: {
    title: "Poster model",
    bad: true,
    of: (first, second) => second.under ? .6 + second.under * .55 : 0,
    n: (first, second) => second.under,
    lines: ["Great pictures. All from below.", "Now on a wall near you, lower half.", "Famous by morning. For the wrong half."]
  },
  lost: {
    title: "Charity of the night",
    bad: true,
    of: value => scoreAward(value.tov, 3, 3),
    n: value => value.tov,
    lines: ["{n} giveaways. Tax deductible.", "{n} gifts. Not one thank-you card.", "{n} balls, free to a good home."]
  },
  air: {
    title: "Weather balloon",
    bad: true,
    of: (first, second) => second.airs ? .75 + second.airs * .45 : 0,
    n: (first, second) => second.airs,
    lines: ["Air {t}. The rim is fine.", "Air {t}. The rim read about it.", "Air {t}. Pigeons rerouted."]
  },
  mouth: {
    title: "Loudest mouth, fewest buckets",
    bad: true,
    of: (first, second) => second.said >= 7 && first.pts <= 2 ? second.said / 7.5 : 0,
    n: (first, second) => second.said,
    lines: ["Said {n} things. Scored {p}.", "{n} speeches. The basket heard {p}."]
  },
  none: {
    title: "Thanks for coming",
    bad: true,
    of: value => value.pts === 0 ? 1.05 : 0,
    n: () => 0,
    lines: ["Zero points. Great view, though.", "Zero points and a lot of pointing.", "Zero points. Hair stayed perfect."]
  },
  quiet: {
    title: "Was also there",
    bad: true,
    of: () => .05,
    n: value => value.pts,
    lines: ["Points: {n}. We had to look it up.", "Points: {n}. Witnesses are not sure.", "Points: {n}. Mistaken for the fence."]
  }
};
const occurrences = count => count === 1 ? "once" : count === 2 ? "twice" : `${spokenNumber(count)} times`;
const capitalizeStory = text => text[0].toUpperCase() + text.slice(1);
// Try a positive award and a negative award before choosing the best remaining candidate, using seeded rankings and distinct athletes and categories.
function giveAwards(stats, nights, winner, star, seed, hasProsthesis = false) {
  const randomState = {
    rng: seed >>> 0
  };
  const candidates = [];
  const featuredTitle = awardLabel(standoutStats(stats[star], hasProsthesis).head.of, hasProsthesis);
  const losersFirstByRating = [...stats.keys()].sort((left, right) => +(teamOf(left) === winner) - +(teamOf(right) === winner) || performanceRating(stats[left]) - performanceRating(stats[right]));
  for (const [id, item] of Object.entries(awardCategories)) {
    const values = filterHeadlines(item.lines, hasProsthesis);
    const title = hasProsthesis && item.other || item.title;
    for (let who = 0; who < athleteCount; who++) {
      const value = item.of(stats[who], nights[who]);
      const value2 = randomUnit(randomState);
      const value3 = values[Math.floor(randomUnit(randomState) * values.length)];
      if (value <= 0) {
        continue;
      }
      const value4 = item.n(stats[who], nights[who]);
      candidates.push({
        id,
        who,
        w: id === "quiet" ? .05 - losersFirstByRating.indexOf(who) * .005 : title === featuredTitle ? .02 : value * (who === star ? .45 : 1) * (item.bad ? 1.2 : 1) + value2 * .12,
        bad: !!item.bad,
        title,
        text: capitalizeStory(fillHeadline(value3, {
          n: spokenNumber(value4),
          d: Math.round(value4).toLocaleString("en"),
          a: String(stats[who].fga),
          t: occurrences(value4),
          p: spokenNumber(stats[who].pts)
        }))
      });
    }
  }
  candidates.sort((left, right) => right.w - left.w);
  const selectedAwards = [];
  const addBestEligibleAward = value5 => {
    const value6 = candidates.find(record => record.bad === value5 && !selectedAwards.some(record2 => record2.who === record.who || record2.id === record.id));
    if (value6) {
      selectedAwards.push(value6);
    }
  };
  addBestEligibleAward(false);
  addBestEligibleAward(true);
  const remainingCandidate = candidates.find(record => !selectedAwards.some(record2 => record2.who === record.who || record2.id === record.id));
  if (remainingCandidate) {
    selectedAwards.push(remainingCandidate);
  }
  return selectedAwards.sort((left, right) => Number(left.bad) - Number(right.bad)).map(({
    id: id2,
    who: who2,
    title: title2,
    text,
    bad
  }) => ({
    id: id2,
    who: who2,
    title: title2,
    text,
    bad
  }));
}
const nightFromStats = stats => ({
  makes: 0,
  misses: 0,
  bricks: stats.fga - stats.fgm,
  airs: 0,
  fell: 0,
  under: 0,
  over: 0,
  deep: stats.twom,
  dunks: stats.dunks,
  blocks: stats.blk,
  steals: stats.stl,
  lost: stats.tov,
  pts: stats.pts,
  broke: stats.ankles,
  said: 0
});
const chooseLine = (lines, stream) => lines[Math.floor(randomUnit(stream) * lines.length)];
// Pick a seeded headline in order of precedence from wins by at least eight, comebacks from at least five down, finishes within two and ordinary wins.
function writeHeadline(score, winner, comeback, teams, court, seed, hasProsthesis = false) {
  const randomState = {
    rng: (seed ^ 20973) >>> 0
  };
  const margin = Math.abs(score[0] - score[1]);
  const headlineCategory = margin >= 8 ? "blow" : comeback >= 5 ? "back" : margin <= 2 ? "close" : "plain";
  return fillHeadline(chooseLine(filterHeadlines(headlinePatterns[headlineCategory], hasProsthesis), randomState), {
    c: teams[winner],
    o: teams[1 - winner],
    k: court,
    n: String(headlineCategory === "back" ? comeback : margin)
  });
}
const closingLine = (outcome, seed, hasProsthesis = false) => chooseLine(filterHeadlines(postgameLines[outcome], hasProsthesis), {
  rng: (seed ^ 2766) >>> 0
});

export { awardLabel, chooseLine, closingLine, giveAwards, masthead, nightFromStats, writeHeadline }
