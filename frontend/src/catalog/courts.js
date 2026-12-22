// Shared identifiers, court dimensions, crews, perks and roster. See issues 011.

// Provide the frozen baseline for every venue and for matches with house rules off, with deepAcc, chain and startVolt at zero and all multipliers at one.
const neutralHouseRule = Object.freeze({
  bounce: 1,
  jump: 1,
  deepAcc: 0,
  turboDrain: 1,
  turboRegen: 1,
  traction: 1,
  voltGain: 1,
  ankle: 1,
  slipBall: 1,
  chain: 0,
  startVolt: 0,
  lightsDur: 1,
  breakSpeed: 1
});
const formatRulePercent = multiplier => `${Math.round(Math.abs(multiplier - 1) * 100)}%`;
// Apply venue overrides to a fresh copy of the defaults and generate the rule text from the same modifiers returned for play.
const houseRule = (name, modifiers, describe) => {
  const mods = {
    ...neutralHouseRule,
    ...modifiers
  };
  return {
    rule: {
      name,
      text: describe(mods)
    },
    mods
  };
};
// Keep all ten venues in selection order from deepend to crown, pairing each home crew ID with its court description, house rule, modifiers, palette and music key.
const courts = [{
  id: "deepend",
  name: "The Deep End",
  place: "Eastmoor Baths",
  time: "Noon",
  crew: "lifeguards",
  blurb: "They drained the pool in spring and forgot to fill it again. Now the whole neighborhood hangs its feet over the edge and tells you what you did wrong.",
  ...houseRule("Off the Tiles", {
    bounce: 1.15,
    deepAcc: .05
  }, value => `Loose balls bounce ${formatRulePercent(value.bounce ** 2)} higher. No wind: deep shots +${Math.round(value.deepAcc * 100)}%.`),
  palette: {
    a: "#1fc4cf",
    b: "#ffd23f",
    ink: "#07394a"
  },
  music: "deepend"
}, {
  id: "underline",
  name: "The Underline",
  place: "Gantry Street, below the tracks",
  time: "1:10 AM",
  crew: "third-rail",
  blurb: "Forty steps under the elevated line, lit by whatever the sodium lamps feel like. A train goes over all the time. Use it to cover what you just said.",
  ...houseRule("Live Rail", {
    turboRegen: 1.3
  }, value => `Something down here is still live. Turbo refills ${formatRulePercent(value.turboRegen)} faster.`),
  palette: {
    a: "#ff9a2e",
    b: "#3fa59a",
    ink: "#17120f"
  },
  music: "underline"
}, {
  id: "nineclouds",
  name: "Nine Clouds",
  place: "Halloran Towers, the roof",
  time: "Dusk",
  crew: "roof-rats",
  blurb: "Forty floors up, between the water tanks and somebody's laundry. A lost ball takes seven seconds to land. A reputation takes four.",
  ...houseRule("Thin Air", {
    jump: 1.18
  }, value => `Less sky to push against. Everyone jumps ${formatRulePercent(value.jump)} higher.`),
  palette: {
    a: "#ff4fa0",
    b: "#2fd3c6",
    ink: "#1e1145"
  },
  music: "nineclouds"
}, {
  id: "pier",
  name: "Saltwater Pier",
  place: "The far end, past the big wheel",
  time: "Golden hour",
  crew: "high-tide",
  blurb: "Last planks before the sea. The gulls eat anything that hits the floor, so stay up, and the wind has opinions about your jumper.",
  ...houseRule("Sea Breeze", {
    deepAcc: -.07
  }, value => `Deep shots drift and lose ${Math.round(-value.deepAcc * 100)}% accuracy. Take it to the rim.`),
  palette: {
    a: "#ffb233",
    b: "#ff5f4f",
    ink: "#2e1635"
  },
  music: "pier"
}, {
  id: "morro",
  name: "Morro Alto",
  place: "Step 212 of 400",
  time: "Mid-morning",
  crew: "kite-club",
  blurb: "The only flat ground on the hill, and people argue about that. Miss, and somebody's grandmother will tell you why from a window.",
  ...houseRule("Downhill", {
    breakSpeed: 1.12
  }, value => `Everything rolls here. Fast breaks run ${formatRulePercent(value.breakSpeed)} faster.`),
  palette: {
    a: "#ffd02c",
    b: "#1fa0e2",
    ink: "#0f3049"
  },
  music: "morro"
}, {
  id: "mirage",
  name: "Mirage Drive-In",
  place: "Old Route 44, Mile 118",
  time: "Just after sunset",
  crew: "dust-devils",
  blurb: "The score goes up on the big screen and a good dunk gets you sixty car horns. So does an airball, but they lean on it longer.",
  ...houseRule("Heat Wave", {
    turboDrain: 1.15,
    voltGain: 1.2
  }, value => `Turbo burns ${formatRulePercent(value.turboDrain)} faster. So does everything else: +${formatRulePercent(value.voltGain)} Voltage.`),
  palette: {
    a: "#ff6c3c",
    b: "#25c9be",
    ink: "#2c133c"
  },
  music: "mirage"
}, {
  id: "icebox",
  name: "The Icebox",
  place: "Port Varrow, Dock 9",
  time: "Polar night",
  crew: "cold-storage",
  blurb: "Containers nine high on every side, and the sun is due back in February. Nobody came out in this cold to watch you pass.",
  ...houseRule("Slick", {
    traction: .65,
    ankle: 1.2
  }, value => `Shoes get ${formatRulePercent(value.traction)} less grip, and tricks break ankles ${formatRulePercent(value.ankle)} more often.`),
  palette: {
    a: "#ff7b1f",
    b: "#86d8ea",
    ink: "#0d1d2b"
  },
  music: "icebox"
}, {
  id: "lantern",
  name: "Lantern Row",
  place: "The square behind the stalls",
  time: "11:40 PM, just rained",
  crew: "midnight-snack",
  blurb: "Six hundred lanterns and forty kitchens around one wet square. Eat first, dry your hands, and trust nobody, least of all the ball.",
  ...houseRule("Rain Check", {
    slipBall: 1.2
  }, value => `The ball is wet. Steals and fumbles happen ${formatRulePercent(value.slipBall)} more often.`),
  palette: {
    a: "#ff4133",
    b: "#ffc44a",
    ink: "#1d0e14"
  },
  music: "lantern"
}, {
  id: "glasshouse",
  name: "Glasshouse",
  place: "Wrenfield Gardens, Palm House",
  time: "6:05 AM",
  crew: "nightshade",
  blurb: "A cathedral built for ferns and kept at twenty-eight degrees. Everything grows fast in here, including arguments.",
  ...houseRule("Hothouse", {
    chain: .15
  }, value => `Trick chains grow faster: every link adds x${.25 + value.chain} instead of x0.25.`),
  palette: {
    a: "#35b56c",
    b: "#f0a3c8",
    ink: "#0f2d1f"
  },
  music: "glasshouse"
}, {
  id: "crown",
  name: "The Crown",
  place: "Municipal Power, the helipad",
  time: "Midnight",
  crew: "kilowatt",
  blurb: "The roof of the power company, higher than the weather. The only court lights in the city that never go off at ten. Guess who pays for them.",
  ...houseRule("Main Line", {
    startVolt: .5,
    lightsDur: 1.2
  }, value => `Both crews start ${value.startVolt * 100}% charged, and specials last ${formatRulePercent(value.lightsDur)} longer.`),
  palette: {
    a: "#ffc62b",
    b: "#93b9ff",
    ink: "#090a13"
  },
  music: "crown"
}];
// Project court IDs in catalog order so the audio system can use each ID's zero-based index to select the venue sound bed.
const courtIds = courts.map(record => record.id);

export { courtIds, courts, neutralHouseRule }
