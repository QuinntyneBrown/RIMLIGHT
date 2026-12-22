// Attribute and action tuning, perk effects. See issues 023, 026.

import { perks } from '../catalog/roster.js'
import tuningMove from '../data/match/attributes/tuningMove.json' with {type:'json'}
import tuningShoot from '../data/match/attributes/tuningShoot.json' with {type:'json'}
import tuningPass from '../data/match/attributes/tuningPass.json' with {type:'json'}

const basePerkEffects = Object.freeze({
  duelPower: 0,
  worstFall: 2,
  worstPoster: 2,
  shoveOnMe: 1,
  pushed: 1,
  stun: 1,
  turboDrain: 1,
  openLane: 1,
  openLaneW: 0,
  setShoot: 0,
  setSpeed: 0,
  deepContest: 1,
  hookAcc: 0,
  perfectWindow: 1,
  stopDeep: 0,
  stopDeepT: 0,
  afterMake: 0,
  streak: 0,
  streakMax: 0,
  boardAcc: 0,
  boardAccT: 0,
  late: 0,
  lateWithin: 0,
  dunkRange: 0,
  dunkTiers: 0,
  dunkRunSpeed: 99,
  dunkShock: 0,
  freshTrick: 1,
  freshT: 0,
  hesiTrick: 1,
  hesiT: 0,
  trickRefill: -1,
  chainStep: 0,
  passSpeed: 1,
  assistVolt: 1,
  guardDrain: 0,
  guardDrainR: 0,
  blindSteal: 1,
  blindAngle: 9,
  shoveChance: 1,
  shoveStun: 1,
  contestRange: 1,
  blockKeep: 0,
  bumpFumble: 0,
  bumpSpeed: 99,
  bumpPause: 0,
  stopVolt: 1,
  crewVolt: 1,
  ownLights: 1,
  rivalLights: 1
});
const perkEffectsById = {
  belly_flop: duelPower => ({
    duelPower,
    worstPoster: 1
  }),
  fast_lanes: turboDrain => ({
    turboDrain
  }),
  old_school: (setShoot, setSpeed) => ({
    setShoot,
    setSpeed
  }),
  fare_evader: (freshTrick, freshT) => ({
    freshTrick,
    freshT
  }),
  end_of_line: blockKeep => ({
    blockKeep
  }),
  no_stops: (openLane2, openLaneW) => ({
    openLane: openLane2,
    openLaneW
  }),
  high_signal: deepContest => ({
    deepContest
  }),
  leap_of_faith: (dunkRange2, dunkTiers, dunkRunSpeed) => ({
    dunkRange: dunkRange2,
    dunkTiers,
    dunkRunSpeed
  }),
  clear_signal: (assistVolt, passSpeed) => ({
    assistVolt,
    passSpeed
  }),
  undertow: (stopDeep, stopDeepT) => ({
    stopDeep,
    stopDeepT
  }),
  step_right_up: (shoveChance2, shoveStun) => ({
    shoveChance: shoveChance2,
    shoveStun
  }),
  extra_ball: chainStep => ({
    chainStep
  }),
  tailwind: trickRefill => ({
    trickRefill
  }),
  uphill_battle: (guardDrain, guardDrainR) => ({
    guardDrain,
    guardDrainR
  }),
  thunderclap: dunkShock => ({
    dunkShock
  }),
  double_feature: afterMake => ({
    afterMake
  }),
  late_show: (late, lateWithin) => ({
    late,
    lateWithin
  }),
  road_worn: (stun, hookAcc) => ({
    stun,
    hookAcc
  }),
  heavy_load: pushed => ({
    pushed
  }),
  black_ice: (blindSteal, blindAngle) => ({
    blindSteal,
    blindAngle
  }),
  cold_blooded: perfectWindow2 => ({
    perfectWindow: perfectWindow2
  }),
  extra_spicy: (streak, streakMax) => ({
    streak,
    streakMax
  }),
  family_size: (boardAcc, boardAccT) => ({
    boardAcc,
    boardAccT
  }),
  smoke_screen: (hesiTrick, hesiT) => ({
    hesiTrick,
    hesiT
  }),
  barbed: (bumpFumble, bumpSpeed, bumpPause) => ({
    bumpFumble,
    bumpSpeed,
    bumpPause
  }),
  full_bloom: crewVolt => ({
    crewVolt
  }),
  canopy: contestRange => ({
    contestRange
  }),
  short_circuit: (rivalLights, stopVolt) => ({
    rivalLights,
    stopVolt
  }),
  incandescent: ownLights => ({
    ownLights
  }),
  grounded: (first, shoveOnMe) => ({
    worstFall: first,
    worstPoster: first,
    shoveOnMe
  })
};
// Overlay a known perk's effects on a fresh copy of the defaults, passing zero for missing secondary and tertiary values and returning the defaults alone for an absent perk.
function getPerkEffects(perkId) {
  const perk = perks[perkId];
  if (perk) {
    return {
      ...basePerkEffects,
      ...perkEffectsById[perkId](perk.v, perk.v2 ?? 0, perk.v3 ?? 0)
    };
  }
  return {
    ...basePerkEffects
  };
}
const tuningBy = (first, second) => first[0] + (first[1] - first[0]) * second;
const tuningInput = {
  buffer: .28,
  unled: .13,
  held: .1,
  late: .066,
  same: .86,
  dead: .28,
  still: .12,
  sprint: .5,
  walkOff: .4,
  standUp: .05,
  follow: .03,
  gotUp: .22,
  won: .18,
  wonFar: .5,
  far: 12,
  again: .09,
  encore: .4,
  forwardCone: .8,
  backCone: 2.3
};
const tuningSwitch = {
  front: 1.6,
  behind: 1.5,
  down: 4
};
const tuningGrip = {
  catch: 1,
  land: 1,
  pickup: .5,
  pass: .75,
  steal: .4,
  shove: .3,
  crouch: .6,
  landed: .7,
  stumble: .3,
  fumble: .5,
  least: .35,
  turnPickup: .5,
  turnStumble: .4,
  turnFumble: .8
};
// Set base drain and refill to 0.16 and 0.34 of a full meter per second, the refill delay to 0.3 s and the fresh press, held restart and dunk thresholds to 0.08, 0.45 and 0.03 respectively.
const tuningTurbo = {
  drain: .16,
  refill: .34,
  rest: .3,
  start: .08,
  again: .45,
  dunk: .03
};
const tuningBody = {
  radius: [.28, .4],
  mass: [.8, 1.45],
  power: .35,
  solve: 22,
  pushMax: 4.2,
  set: .3,
  setSpeed: 1.4,
  stanceWide: .1,
  ahead: [.08, .27],
  aheadAt: 9,
  sits: -.36,
  glass: .42,
  glassBrake: 9,
  glassPush: 1.6,
  stops: 72,
  gives: .07,
  lean: .62,
  leanGap: .05,
  leanEven: .7,
  leanPower: .6,
  mates: .85,
  slippery: .3,
  fallen: .75,
  passed: .4,
  over: 1.05
};
const tuningArm = {
  y: 3.66,
  r: .09
};
const tuningBounce = {
  floor: .76,
  floorMax: .88,
  floorSlow: .6,
  floorFull: 3,
  floorGrip: .9,
  settle: .42,
  roll: 1.25,
  rim: .56,
  rimGrip: .95,
  board: .66,
  boardGrip: .97,
  steel: .5,
  up: 9.5,
  fence: .55,
  fenceGrip: .9,
  dead: .28,
  netBelow: .35,
  audible: .55
};
const tuningNet = {
  depth: .42,
  grip: 14,
  exit: 3.1,
  brake: 60
};
const tuningCarry = {
  speed: 15,
  rate: [1.9, 2.75],
  low: 2.3,
  side: .36,
  front: .34,
  hand: .5,
  chest: .66,
  belt: .52,
  reachOut: .15
};
const tuningSpill = {
  keep: .6,
  scatter: .8,
  up: 1.4,
  fumbleKeep: .5,
  fumble: 1.2,
  fumbleMore: 1.4,
  fumbleWide: 3.4,
  fumbleUp: 1.2,
  poke: [2.4, 4.6],
  pokeWide: .6,
  pokeUp: 1.1,
  shove: .6,
  shoveUp: 1.3
};
const tuningWatchdog = {
  still: .14,
  height: .5,
  nudge: .7,
  loose: 5,
  homeSpeed: 3.2
};
const tuningContest = {
  range: 2.2,
  full: .9,
  worst: .18,
  deep: .9,
  close: [1.65, .35],
  standing: .5,
  stance: .68,
  jumping: 1,
  swat: [.93, 1],
  behind: .55,
  side: [-.3, .5],
  busy: .3,
  fooled: [.04, .2],
  tall: .06,
  tallMin: -.05,
  tallMax: .06,
  second: .35
};
const tuningArc = {
  base: .12,
  perM: .215,
  min: .66,
  max: 3.1,
  floater: .45,
  hook: .25,
  sky: 1.3,
  layup: .42,
  swish: .035,
  rattle: .4,
  rattleOff: [.08, .19],
  rattleTime: 1.4,
  missNear: [.15, .24],
  missFar: [.24, .42],
  missWide: .4,
  airQuality: .2,
  airChance: .3,
  airShort: [.55, .95],
  airWide: .12,
  bankFrom: .42,
  bankTo: 1.2,
  bankTime: .3
};
const tuningLayup = {
  range: 3.5,
  close: 1.35,
  moving: 1.1,
  chance: [.73, .91],
  stand: .72,
  leap: [.38, .95],
  carry: 2.4,
  beside: .24,
  straight: .3,
  through: .95,
  worst: .4,
  seek: 2.3,
  reverseFrom: 1.12,
  reverseWithin: 2.8,
  euroFrom: 1.7,
  euroStick: .45,
  euro: .45
};
const tuningRunIn = {
  from: 6.8,
  early: 5.2,
  to: 1.2,
  speed: 2.6,
  lean: .7,
  tap: .17,
  least: .02
};
const tuningAir = {
  stand: .62,
  standMin: .36,
  standMax: .52,
  standOver: .32,
  extend: .96,
  above: .1,
  sideMax: 1.2,
  dive: 1.25,
  diveMost: .42,
  leap: [1.6, 3],
  gather: 46,
  speed: 9.2,
  cover: 8.4,
  arrive: .6,
  arriveMost: 1.5,
  grip: 13,
  sag: .1,
  leave: 1.1,
  swing: 9,
  slip: 14,
  least: .24,
  settle: .07,
  stray: .5,
  swerve: 10,
  oopLift: .1,
  glassGap: .3,
  jumpPeak: .3,
  jumpRange: .5
};
const tuningDunk = {
  range: [1.45, 3.25],
  turbo: .35,
  lights: .9,
  close: 1.7,
  moving: .8,
  away: 1,
  earned: 54,
  crowd: 80,
  stood: 12,
  runUp: [3, 7],
  fedFor: .9,
  fed: .8,
  chance: .97,
  contest: .21,
  brace: 1.3,
  bracePower: .6,
  above: .6,
  aboveAt: .3,
  crowded: .3,
  forced: .34,
  forcedRisk: 1.6,
  signature: .42,
  dare: 4,
  glass: .07,
  glassFrom: 1.6,
  glassAngle: .5,
  shock: 2.8,
  flat: 1.3,
  named: .5,
  proud: .7,
  pose: .44,
  slam: 6.4,
  clank: 6.5,
  power: .12,
  powerTier: .15,
  powerSkill: .35
};
const tuningHype = {
  charge: 5,
  charged: .5,
  road: [1.4, 4],
  open: .35,
  run: [4, 7.5],
  fast: .2,
  late: 3,
  close: 4,
  finish: .3,
  streak: .06,
  streaks: .2,
  dare: [[.6, 1.2], [.25, 1.15]],
  bold: 8
};
const tuningStyle = {
  back: .35,
  half: 4,
  notHalf: .6,
  side: .6,
  spin: 3,
  notSpin: .7,
  on: .5,
  straight: 1.6,
  notStraight: .8,
  big: 1.5
};
const tuningDuel = {
  lead: .05,
  reach: .62,
  arm: .32,
  high: .15,
  dunk: .5,
  power: .32,
  tier: .05,
  forced: .12,
  swat: .45,
  sky: .16,
  body: .2,
  timing: .15,
  apex: [1.8, 3],
  edge: -.17,
  luck: .17,
  poster: .2,
  clean: .06,
  lost: 0
};
const tuningLane = {
  reach: [.57, .72],
  rate: [1.7, 3],
  lunge: 3.4,
  dish: [1.7, .35],
  react: .09,
  clean: [.35, .7],
  tipKeep: .22,
  tipScatter: 1.1,
  tipUp: 1.6,
  tipUpMore: 1.6,
  inbound: 0
};
const tuningLob = {
  time: [.92, 1.6],
  range: 7.5,
  takeoff: [.9, 2.3],
  takeoffAt: .6,
  ready: .14,
  grace: .2,
  start: .14,
  pickSpace: .22,
  pickTime: .5,
  pickCall: 2,
  chance: [.58, .88],
  contest: .3,
  catchR: 1,
  catchY: .8,
  power: .35,
  powerStyle: .12,
  powerSkill: .3,
  above: .7,
  out: .46
};
const tuningTrick = {
  steer: .72,
  accel: 26,
  backBrake: 40,
  keyholeR: 1.9,
  keyholeCone: .95,
  wrapSpeed: 2.4,
  wrapR: 2.4,
  wrapSide: .1,
  fumble: .006,
  fumbleMax: .3,
  link: .25,
  linkMax: 2.5,
  repeat: .5,
  signatureAt: 2
};
const tuningAnkle = {
  range: 2.2,
  base: -.05,
  power: .38,
  skill: .32,
  lunging: .26,
  sprinting: .08,
  wrongWay: .12,
  wrongSpeed: 1,
  wrongCos: -.2,
  stance: .13,
  link: .035,
  linkMax: 5,
  far: .35,
  near: 1,
  daze: .27,
  hurt: .7,
  hurtLink: .08,
  fall: .3,
  max: .8
};
const tuningLunge = {
  time: .34,
  turn: .7
};
const tuningStrip = {
  reach: [1.06, 1.22],
  cone: 1.15,
  base: .25,
  skill: .25,
  sprinting: .07,
  exposed: .1,
  across: .15,
  exposedFrom: .1,
  acrossFrom: .25,
  high: .82,
  shield: .18,
  evade: 0,
  still: .06,
  rushed: .1,
  rush: 2,
  min: .02,
  max: .7,
  clean: [.45, .6],
  lean: .5,
  slowed: .3,
  tired: 2,
  spent: .5,
  lead: .1,
  stop: .55
};
const tuningThrow = {
  stumble: 1.3,
  ankles: 2.3,
  poster: 3,
  posterBig: 1.4,
  quake: 3.2,
  sky: 3,
  accel: 26,
  time: .2,
  span: .3,
  away: .5,
  slide: 4.4,
  stop: 13,
  slideTime: .52,
  stuffed: 16,
  dive: 11,
  air: 1.5,
  turn: 8
};
const tuningSwat = {
  jump: [.52, 1],
  least: .34,
  hop: .55,
  weight: 14.7,
  sky: [1.15, 1.7],
  skyRun: 3.8,
  skyTime: [.2, .72],
  skyMost: 8,
  skyDrift: 9,
  skyChance: [.05, .75],
  skyLights: .25,
  skySure: .9,
  skySpeed: 1.4,
  skyLow: .78,
  hand: [.19, .31],
  front: .3,
  chance: [.41, .63],
  rising: -.6,
  overRing: .55,
  underRing: .1,
  speed: [4.5, 8.5],
  wide: .75,
  up: [2.6, .6],
  upMore: 1,
  power: .35,
  powerSkill: .5,
  powerLuck: .15,
  powerMin: .3,
  tapSpeed: 6,
  tapTime: [.4, .8],
  tapLead: .7,
  drift: 3,
  driftSpeed: 2,
  inHand: .31,
  exposed: .1,
  inHandSkill: .25,
  inHandBase: .88,
  layup: .1
};
const tuningShoveT = {
  reach: 1.15,
  cone: .95,
  base: .22,
  skill: .75,
  braced: .72,
  behind: 1.2,
  behindFrom: 1.9,
  high: .4,
  seek: 2.4,
  seekTurn: .4,
  seekBall: .5,
  lead: .12,
  stop: .7,
  lean: .8,
  wall: .35,
  tired: 1,
  spent: .4,
  power: .45,
  powerLead: .6,
  flat: .25,
  flatSkill: .6,
  hard: .75,
  hardPush: 1.35,
  loose: .14,
  push: [3, 5.2]
};
const tuningBoards = {
  high: [0, .3],
  highest: 3.05,
  wide: [.38, .78],
  goesUp: .45,
  second: .1,
  waits: .3,
  seals: .75,
  standing: .3,
  pickup: .82,
  pickupSlack: .3,
  low: .75,
  hot: 9,
  hotHold: .12,
  watch: [.72, .3],
  watchFrom: 3,
  again: .28,
  swatted: .12,
  onRing: .44,
  fightHigh: .3,
  fightWide: .18,
  anybody: .4,
  glass: 3.8,
  power: 1.2,
  near: 1.4,
  stop: 2.7,
  dive: [1.1, 3],
  diveSpeed: 6.2,
  diveAccel: 60,
  diveLow: .9,
  diveReach: .8,
  diveFrom: .6,
  diveLate: .18
};
// Define action rewards in fractions of a full meter, the 0.78 gain scale, trick distance and timing thresholds, the charge cap, turnover share, Lights Out settings and comeback bonus.
const tuningVolt = {
  scale: .78,
  steal: .075,
  block: .085,
  poster: .09,
  ankles: .1,
  stumble: .022,
  assist: .055,
  deep: .05,
  craft: .1,
  outOf: .85,
  slid: .3,
  clean: .4,
  fed: .45,
  spoils: .4,
  stop: .25,
  near: 2.8,
  alone: .3,
  chargeMax: .3,
  lights: 12,
  bonus: 2,
  behind: .2,
  behindMost: 8
};
// Define base durations, CPU selection weight and effect settings including Heat Wave’s doubled release window, Big Air’s 1.5 jump factor and Deep Freeze’s rival speed and jump factors of 0.46 and 0.4.
const tuningPower = {
  time: [0, 15, 15, 15, 0],
  fancy: .8,
  fire: {
    hand: .4,
    window: 2,
    guarded: .4,
    bonus: 1
  },
  air: {
    leap: 1.5,
    range: 1.5,
    strong: .13,
    bonus: 2
  },
  cold: {
    speed: .46,
    leap: .4,
    hands: .25,
    robbed: 1.7,
    shot: .16
  },
  quake: {
    flat: 30,
    down: 1.15,
    trips: 1.9,
    keeps: .58,
    throws: 1.6,
    open: 3.2,
    bonus: 1
  }
};
const tuningFlow = {
  intro: 4,
  introSkipFrom: .4,
  scored: [.35, .7],
  named: [.6, 1],
  savoured: [.8, 1.4],
  tossAt: .55,
  toss: 8.35,
  tipSpeed: [5.2, 7],
  tipUp: .8,
  tipJump: 1.6,
  tipReach: 1,
  tipGlass: .6,
  tipLuck: .08,
  tipLow: 1.7,
  tipLimit: 3.4,
  collect: .5,
  outlet: [.28, .9],
  ownInbound: .7,
  inboundLimit: 7,
  behind: .62,
  beside: 1.3,
  besideMax: 2.4,
  checkSpot: .6,
  checkWide: 2,
  dropped: 2,
  secondChance: 12,
  rush: 3.8,
  assist: 3.4,
  hardCap: 9,
  call: 1.4
};
const tuningEnd = {
  from: .35,
  light: 2,
  show: 1.9,
  later: .2,
  quiet: 4,
  clear: 2.6,
  beside: 1.35,
  behind: .35,
  step: .42,
  run: .85,
  trudge: .34,
  turned: .7,
  hide: ["swim", "bow", "crown"]
};
const tuningGuide = {
  there: .07,
  ease: 1.7,
  least: .16,
  fetchLead: .25,
  fetchSprint: 1.2,
  hurry: 1.7,
  fetchShort: .4,
  spotSprint: 5,
  spotNear: .3,
  spotLine: .22,
  spotSpeed: 4.6,
  spotSees: 1.1,
  late: 2.5,
  getsUp: .8,
  meet: [.35, 1.3],
  meetSpeed: 6,
  meetLast: .12,
  lobFar: 1.2,
  lobLate: .12,
  shadow: 2.2,
  shadowShare: .6,
  shadowPace: .45,
  shadowHalt: .9
};
const tuningSlow = {
  scale: .35,
  time: .5,
  top: .26,
  before: .1,
  release: .16,
  brake: 10,
  breath: .2,
  hang: .62,
  flight: .7,
  hurt: .6,
  slip: .36,
  link: 7,
  chain: .3
};
const tuningTempo = {
  up: [.93, 1.07],
  sprint: 4,
  road: 2,
  looks: [8.8, 10.4],
  look: .8,
  under: 1.25,
  off: .6,
  back: .9,
  face: [.9, 1],
  faceCaught: [.4, .8],
  faceAgain: [.2, .5],
  helper: .5,
  meet: 1.9,
  stops: .21,
  from: 4.6,
  to: [7, 8.5],
  lost: 3.2,
  clock: 6.5,
  stand: [1.9, 2.9],
  first: [.3, .75],
  next: [.3, .8],
  shows: [.35, .8],
  rock: [.3, .6],
  sees: .08,
  goes: .34,
  respect: .5,
  dawdle: [3, 6],
  here: .25,
  stay: [1.2, 2.5],
  across: 4.5,
  turn: [.12, .45],
  wrong: [.6, .8],
  along: .9,
  rest: .9,
  far: 1.7,
  down: .65,
  run: [.55, .42]
};
const matchTuning = Object.freeze(Object.defineProperty({
  __proto__: null,
  AIR: tuningAir,
  ANKLE: tuningAnkle,
  ARC: tuningArc,
  ARM: tuningArm,
  BOARDS: tuningBoards,
  BODY: tuningBody,
  BOUNCE: tuningBounce,
  CARRY: tuningCarry,
  CONTEST: tuningContest,
  DUEL: tuningDuel,
  DUNK: tuningDunk,
  END: tuningEnd,
  FLOW: tuningFlow,
  GRIP: tuningGrip,
  GUIDE: tuningGuide,
  HYPE: tuningHype,
  INPUT: tuningInput,
  LANE: tuningLane,
  LAYUP: tuningLayup,
  LOB: tuningLob,
  LUNGE: tuningLunge,
  MOVE: tuningMove,
  NET: tuningNet,
  PASS: tuningPass,
  POWER: tuningPower,
  RUN_IN: tuningRunIn,
  SHOOT: tuningShoot,
  SHOVE_T: tuningShoveT,
  SLOW: tuningSlow,
  SPILL: tuningSpill,
  STRIP: tuningStrip,
  STYLE: tuningStyle,
  SWAT: tuningSwat,
  SWITCH: tuningSwitch,
  TEMPO: tuningTempo,
  THROW: tuningThrow,
  TRICK: tuningTrick,
  TURBO: tuningTurbo,
  VOLT: tuningVolt,
  WATCHDOG: tuningWatchdog,
  by: tuningBy
}, Symbol.toStringTag, {
  value: "Module"
}));

export { getPerkEffects, matchTuning, tuningAir, tuningAnkle, tuningArc, tuningArm, tuningBoards, tuningBody, tuningBounce, tuningBy, tuningCarry, tuningContest, tuningDuel, tuningDunk, tuningEnd, tuningFlow, tuningGrip, tuningGuide, tuningHype, tuningInput, tuningLane, tuningLayup, tuningLob, tuningLunge, tuningMove, tuningNet, tuningPass, tuningPower, tuningRunIn, tuningShoot, tuningShoveT, tuningSlow, tuningSpill, tuningStrip, tuningStyle, tuningSwat, tuningSwitch, tuningTempo, tuningThrow, tuningTrick, tuningTurbo, tuningVolt, tuningWatchdog }
