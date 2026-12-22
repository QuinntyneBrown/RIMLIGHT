// Trick tracks, dribble variants and stage poses. See issues 069.

import { hashText } from '../../match/math.js'
import { athleteActions, ballModes, matchPhases } from '../../catalog/rules.js'
import { createOpponent } from '../../presentation/focus.js'
import { buildAthleteShowcasePlan } from './plan.js'
import { tricks } from '../../catalog/moves.js'
import { gestureRandom } from '../gestures.js'
import { buildTrickPool } from '../tricks/catalog.js'

const blendBallSeconds = .42;
const releaseBallSeconds = .5;
const previewHistoryFraction = .62;
// Advance staged poses and live dribbles on a private athlete state, restoring the strong hand on restart while preserving opening visits and recent draws per mode.
class AthleteShowcase {
  constructor(persona) {
    this.p = persona;
    this.strong = this.hand = this.state.hand = persona.def.hand === "L" ? 1 : -1;
    this.seed = hashText(persona.def.id) & 65535;
  }
  active = false;
  move = null;
  t = 0;
  ball = false;
  playing = false;
  state = {
    id: 0,
    x: 0,
    y: 0,
    z: -12,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    turbo: 1,
    sprinting: false,
    stance: false,
    act: athleteActions.None,
    actT: 0,
    actDur: 0,
    actVar: 0,
    actDir: 0,
    actK: 0,
    actSeq: 0,
    hand: -1,
    dribble: 0,
    sx: 0,
    sy: 0,
    sz: 0,
    tx: 0,
    ty: 0,
    tz: 0,
    stun: 0,
    cdSteal: 0,
    cdShove: 0,
    cdTrick: 0,
    sinceCatch: 9,
    chain: 0,
    lastTrick: -1,
    heat: 0,
    slot: -1,
    ai: []
  };
  ctx = {
    dt: 0,
    time: 0,
    ball: {
      x: 0,
      y: 1.5,
      z: 5,
      mode: ballModes.Dead,
      owner: -1,
      to: -1,
      from: -1
    },
    hoopX: 1.6,
    phase: matchPhases.Intro,
    teamHasBall: false,
    opp: {
      ...createOpponent(),
      z: 4,
      dist: 4
    },
    contest: 0,
    mood: "neutral",
    lights: 0
  };
  clip = null;
  plans = new Map();
  row = [];
  at = 0;
  strong;
  hand;
  since = 9;
  bx = 0;
  by = 0;
  bz = 0;
  seed;
  stop() {
    this.active = false;
    this.clip = null;
    this.since = 9;
  }
  rewind() {
    this.clip = null;
  }
  play(mode, deltaSeconds) {
    let plan = this.plans.get(mode);
    if (!plan) {
      this.plans.set(mode, plan = {
        show: buildAthleteShowcasePlan(mode, this.p, this.state, this.ctx),
        visits: 0,
        n: 0,
        rested: true,
        past: []
      });
    }
    const athleteState = this.state;
    const context = this.ctx;
    const {
      show
    } = plan;
    const wasInactive = !this.active;
    const isRestart = !this.clip;
    const hadBall = this.ball;
    if (this.clip !== mode) {
      this.clip = mode;
      this.active = true;
      if (isRestart) {
        this.hand = this.strong;
        athleteState.dribble = 0;
      }
      const opening = show.openings[plan.visits++ % show.openings.length];
      const index16 = show.bag.findIndex(item26 => item26.row === opening);
      if (index16 >= 0) {
        plan.past.push(index16);
      }
      this.enter(plan, opening(), 1);
      if (show.openings.length === 1) {
        this.t = this.p.style.seed * .7;
      }
    } else {
      this.t += this.playing ? deltaSeconds : deltaSeconds * show.tempo;
    }
    let step = this.row[this.at];
    if (this.t >= step.dur && (!step.dribble || step.trick !== undefined || athleteState.dribble + step.dribble * deltaSeconds >= 1)) {
      const minValue = Math.min(this.t - step.dur, deltaSeconds);
      if (step.swaps || step.trick !== undefined && tricks[step.trick].swap) {
        this.hand = -this.hand;
      }
      if (this.at + 1 < this.row.length) {
        this.cut(this.at + 1);
      } else {
        this.enter(plan, this.draw(plan));
      }
      step = this.row[this.at];
      this.t = minValue;
    }
    this.ball = !!step.ball;
    this.playing = !!step.dribble;
    this.since = wasInactive || hadBall === this.ball ? this.since + deltaSeconds : 0;
    const targetSpeed2 = step.speed ?? 0;
    athleteState.vz = isRestart ? targetSpeed2 : athleteState.vz + (targetSpeed2 - athleteState.vz) * (1 - Math.exp(-9 * deltaSeconds));
    athleteState.z += athleteState.vz * deltaSeconds;
    if (step.trick !== undefined) {
      this.trick(step.trick);
    } else {
      if (step.dribble) {
        athleteState.dribble = (athleteState.dribble + step.dribble * deltaSeconds) % 1;
      } else {
        athleteState.dribble = 0;
      }
    }
    athleteState.stance = !!step.low;
    athleteState.y = 0;
    if (step.hops) {
      for (const [hop, hop2, hop3] of step.hops) {
        if (this.t > hop && this.t < hop2) {
          const ratio = (this.t - hop) / (hop2 - hop);
          athleteState.y = 4 * hop3 * ratio * (1 - ratio);
        }
      }
    }
    context.dt = deltaSeconds;
    context.time += deltaSeconds;
    context.mood = step.move ? "neutral" : show.mood ?? "neutral";
    context.phase = this.playing ? matchPhases.Live : matchPhases.Intro;
    context.ball.z = athleteState.z + 5;
    context.opp.z = athleteState.z + 4;
  }
  draw(plan) {
    const {
      bag,
      rests,
      often: restProbability
    } = plan.show;
    const drawNumber = ++plan.n;
    const restRoll = gestureRandom(this.seed, drawNumber * 2);
    const choiceRoll = gestureRandom(this.seed, drawNumber * 2 + 1);
    if (!plan.rested && restRoll < restProbability) {
      plan.rested = true;
      return rests[Math.floor(choiceRoll * rests.length)]();
    }
    plan.rested = false;
    let availableWeight = 0;
    let chosenIndex = 0;
    for (let index16 = 0; index16 < bag.length; index16++) {
      if (!plan.past.includes(index16)) {
        availableWeight += bag[index16].w;
      }
    }
    let remainingWeight = choiceRoll * availableWeight;
    for (let index17 = 0; index17 < bag.length && !(!plan.past.includes(index17) && (chosenIndex = index17, remainingWeight -= bag[index17].w, remainingWeight <= 0)); index17++) {
      ;
    }
    for (plan.past.push(chosenIndex); plan.past.length > (bag.length - 1) * previewHistoryFraction;) {
      plan.past.shift();
    }
    return bag[chosenIndex].row();
  }
  enter(plan, sequence, sideRoll = gestureRandom(this.seed + 7, plan.n)) {
    this.row = sequence;
    this.t = 0;
    this.cut(0, sideRoll);
  }
  cut(stepIndex, sideRoll = .5) {
    const athleteState = this.state;
    const step = this.row[stepIndex];
    this.at = stepIndex;
    athleteState.actSeq++;
    this.move = step.move;
    const useWeakHand = step.side === "L" ? this.strong < 0 : step.side === "R" ? this.strong > 0 : step.side === "any" && sideRoll < .45;
    athleteState.hand = step.ball ? this.hand : useWeakHand ? -this.strong : this.strong;
    if (!step.ball) {
      this.hand = this.strong;
    }
    if (step.trick === undefined) {
      athleteState.act = athleteActions.None;
      athleteState.actT = athleteState.actDur = athleteState.actVar = athleteState.actDir = 0;
      return;
    }
    const trickIndex2 = step.trick;
    const directionLists = buildTrickPool(this.p)[trickIndex2];
    athleteState.act = athleteActions.Trick;
    athleteState.actVar = trickIndex2;
    athleteState.actDur = tricks[trickIndex2].dur;
    athleteState.actDir = gestureRandom(this.seed, athleteState.actSeq) < .8 ? -athleteState.hand : athleteState.hand;
    athleteState.lastTrick = trickIndex2;
    const variants = directionLists[athleteState.actDir === athleteState.hand ? 1 : 0];
    this.move = variants[Math.floor(gestureRandom(this.seed + 3, athleteState.actSeq) * variants.length)];
  }
  trick(trickIndex2) {
    const trick = tricks[trickIndex2];
    const athleteState = this.state;
    const elapsedSeconds = athleteState.actT = this.t;
    if (trick.swap && elapsedSeconds >= trick.swapAt) {
      athleteState.hand = -this.hand;
    }
    const dribbleMidpointSeconds = trick.swap ? trick.swapAt * .6 : (trick.evade[0] + trick.breakAt) * .5 + .04;
    const dribbleRestartSeconds = trick.swap ? trick.swapAt : dribbleMidpointSeconds + .2;
    athleteState.dribble = elapsedSeconds < dribbleMidpointSeconds ? .5 * elapsedSeconds / dribbleMidpointSeconds : elapsedSeconds < dribbleRestartSeconds ? .5 + .5 * (elapsedSeconds - dribbleMidpointSeconds) / (dribbleRestartSeconds - dribbleMidpointSeconds) : (elapsedSeconds - dribbleRestartSeconds) * 2.3 % 1;
  }
  wings(ballPosition) {
    const strongHand = this.strong;
    const secondsSinceBallChange = this.since;
    if (this.ball) {
      if (secondsSinceBallChange < blendBallSeconds) {
        const ratio = secondsSinceBallChange / blendBallSeconds;
        const value4 = 1 - ratio;
        ballPosition.x += strongHand * 2.7 * value4;
        ballPosition.y += value4 * (.35 + 2.2 * ratio);
        ballPosition.z += .8 * value4;
      }
      this.bx = ballPosition.x;
      this.by = ballPosition.y;
      this.bz = ballPosition.z;
      return true;
    }
    if (secondsSinceBallChange >= releaseBallSeconds) {
      return false;
    }
    ballPosition.set(this.bx + strongHand * 6 * secondsSinceBallChange, this.by + 3.4 * secondsSinceBallChange - 4.9 * secondsSinceBallChange * secondsSinceBallChange, this.bz + 1.6 * secondsSinceBallChange);
    return true;
  }
}

export { AthleteShowcase }
