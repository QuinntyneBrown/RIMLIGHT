// Individual style, gestures, samples and blending. See issues 065.

import { buildAthleteGesturePools } from './style.js'
import { hashText } from '../match/math.js'
import { SeededActionVariation } from './variation.js'
import { athleteActions, courtDimensions, matchPhases } from '../catalog/rules.js'
import { addChannel, armChannels, blendYaw, claviclePitch, clavicleRoll, elbowBend, fingerCurl, headPitch, hipY, hipZ, leftArm, lookWeight, motionClamp, motionLerp, motionSmoothstep, pelvisPitch, pelvisYaw, rightArm, shoulderPitch, shoulderSpread, shoulderTwist, spinePitch, spineYaw, thumbCurl, toDegrees, wristPitch, wristRoll, wristYaw } from '../motion/decoder.js'
import { getMotion } from '../motion/load.js'
import { highFiveTime, teammatePairs } from './poses.js'

const habitPeriodSeconds = 2.7;
const habitSpeedLimit = .55;
const habitBallDistance = 2.3;
const bigGestureThreshold = .75;
function gestureRandom(seed, turn) {
  let result = Math.imul(seed, 2654435761) ^ Math.imul(turn + 20979, 2246822507) | 0;
  result = Math.imul(result ^ result >>> 15, result | 1);
  result ^= result + Math.imul(result ^ result >>> 7, result | 61);
  return ((result ^ result >>> 14) >>> 0) / 4294967296;
}
const gestureConflict = motion => Math.max(motion.contest, motion.receive, motion.call, motion.box, motion.stance) > .25;
// Schedule idle habits, reactions and greetings while excluding the last two gestures from weighted picks and resolving mirroring from the ball hand or gesture side.
class AthleteGestureController {
  constructor(persona) {
    this.p = persona;
    this.cast = buildAthleteGesturePools(persona);
    this.id = hashText(persona.def.id) | 0;
    this.vary = new SeededActionVariation(`${persona.def.id}/life`);
  }
  move = null;
  t = 0;
  mirror = false;
  vary;
  meet = {
    x: 0,
    y: 0,
    z: 0
  };
  clap = 0;
  eyes = {
    on: false,
    x: 0,
    y: 0,
    z: 0
  };
  only = null;
  cast;
  id;
  bit = null;
  at = 0;
  rate = 1;
  done = null;
  before = null;
  turn = NaN;
  heard = -1;
  due = null;
  start = 0;
  met = -1e9;
  rest = 9;
  pace = 0;
  way = 0;
  point = 0;
  spot = {
    x: 0,
    y: 0,
    z: 0
  };
  close = {
    mine: true,
    big: 0,
    pace: 0,
    d: 0,
    diff: 0
  };
  stub = {
    act: athleteActions.None,
    actSeq: 0
  };
  reset() {
    this.drop();
    this.t = 0;
    this.due = null;
    this.turn = NaN;
    this.done = this.before = null;
    this.rest = 9;
    this.met = -1e9;
    this.pace = 0;
  }
  step(deltaSeconds, motion, player, context, actionFree) {
    const buzz = context.buzz;
    const participant = buzz?.who?.[player.id];
    const freeWithoutBall = actionFree && !motion.ball && !motion.prop;
    if (participant) {
      participant.x = player.x;
      participant.z = player.z;
      participant.yaw = player.yaw;
      participant.vx = player.vx;
      participant.vz = player.vz;
      participant.tall = this.p.def.body.height;
      if (!freeWithoutBall || participant.free > context.time) {
        participant.free = context.time;
      }
    }
    const eyeTarget = this.eyes;
    eyeTarget.on = motion.prop && !actionFree;
    eyeTarget.x = context.opp.x;
    eyeTarget.y = 1.5;
    eyeTarget.z = context.opp.z;
    this.point = 0;
    this.rest += deltaSeconds;
    this.clap = 0;
    if (!freeWithoutBall) {
      this.due = null;
    }
    if (actionFree && motion.ball && !motion.prop && context.phase === matchPhases.Inbound) {
      this.wait(deltaSeconds, motion, player, context);
      return;
    }
    this.pace = 0;
    if (!freeWithoutBall) {
      this.drop();
      return;
    }
    if (this.only) {
      this.rehearse(deltaSeconds, motion, player, context);
      return;
    }
    if (buzz && buzz.n !== this.heard) {
      this.heard = buzz.n;
      if (buzz.age < (buzz.by === player.id ? 2.6 : buzz.on === player.id ? 3.4 : .6)) {
        this.hear(buzz, motion, player, context);
      }
    }
    if (this.due && context.time >= this.start && !(participant && participant.pal >= 0)) {
      const due = this.due;
      this.due = null;
      if (context.time < this.start + 1.1 && this.may(due, motion, context, player)) {
        this.begin(due, buzz.n * 8 + 5, motion, player, context);
      }
    }
    if (participant && (this.due?.loud ?? 0) >= 1) {
      participant.free = context.time;
    }
    const greeting = participant && context.phase !== matchPhases.Live ? this.greet(buzz, participant, motion, player, context) : null;
    if (greeting) {
      this.begin(greeting, Math.round(participant.met * 10), motion, player, context);
    }
    if (this.bit) {
      this.at += deltaSeconds * this.rate;
      if (this.at < this.bit.move.clip.dur && this.may(this.bit, motion, context, player)) {
        this.act(motion, player, context);
      } else {
        this.drop();
      }
      if (participant && this.bit && (this.bit.loud ?? 0) >= 1) {
        participant.free = context.time;
      }
    }
    if (this.bit) {
      return;
    }
    if (context.phase === matchPhases.Live && motion.speed < habitSpeedLimit && motion.ballDist > habitBallDistance) {
      const rounded = Math.floor(context.time * 2);
      if (gestureConflict(motion) || motion.calm < .3 + .6 * gestureRandom(this.id ^ 21, rounded) || this.rest < .3 + 1.1 * gestureRandom(this.id ^ 22, rounded >> 1)) {
        return;
      }
      const value4 = this.pick(this.cast.waits, rounded, -1, motion, player, context);
      if (value4) {
        this.begin(value4, rounded, motion, player, context);
      }
      return;
    }
    const habitTurn = Math.floor(context.time / habitPeriodSeconds + (player.id % 3 * 2 + (player.id > 2 ? 1 : 0)) / 6);
    if (habitTurn === this.turn || gestureConflict(motion) || motion.speed < habitSpeedLimit && motion.calm < .25 || context.phase === matchPhases.Intro && this.rest > 9 && this.rest < 9.1 + 1.9 * gestureRandom(this.id, 5)) {
      return;
    }
    this.turn = habitTurn;
    const habit = this.habit(habitTurn, motion, player, context);
    if (habit) {
      this.begin(habit, habitTurn, motion, player, context);
    }
  }
  wait(deltaSeconds, motion, player, context) {
    if (this.bit) {
      this.at += deltaSeconds * this.rate;
      if (this.bit.move.track && this.at < this.bit.move.clip.dur && motion.speed < 1.8) {
        this.act(motion, player, context);
      } else {
        this.drop();
      }
    } else if (this.pace >= 0) {
      this.pace = Math.max(this.pace, motion.speed);
      if (this.pace < 2.4 || motion.speed > 1.5 || motion.hold < .9) {
        return;
      }
      this.pace = -1;
      const value4 = player.actSeq * 16 + Math.floor(context.time * 2);
      const value5 = gestureRandom(this.id, value4) < .85 ? this.pick(this.cast.throwIns, value4, -1, motion, player, context) : null;
      if (value5) {
        this.begin(value5, value4, motion, player, context);
      }
    }
  }
  habit(turnIndex, motion, player, context) {
    const {
      style
    } = this.p;
    const live = context.phase === matchPhases.Live;
    const moving = motion.speed > habitSpeedLimit;
    const idleFrequency = style.idle === "stoic" ? .65 : style.idle === "cool" ? .8 : 1;
    if (context.phase === matchPhases.TipOff || live && (motion.ballDist < 6 || motion.sprint > .4)) {
      return null;
    }
    const emotional = Math.max(motion.hype, motion.down) > .35;
    const baseChance = emotional ? 1 : context.phase === matchPhases.Intro ? .7 : moving ? live ? .24 : .4 : live ? .42 : .62;
    if (gestureRandom(this.id, turnIndex) > (context.phase === matchPhases.Intro ? motionSmoothstep(.4, 1.4, this.rest) : baseChance * idleFrequency * (emotional ? 1 : motionSmoothstep(.6, 5, this.rest)))) {
      return null;
    }
    const targetIntensity = emotional ? (.2 + .5 * gestureRandom(this.id ^ 77, turnIndex)) * this.cast.heat : -1;
    return this.pick(emotional ? motion.hype > motion.down ? context.phase === matchPhases.GameOver && gestureRandom(this.id ^ 31, turnIndex) < .55 ? this.cast.great : this.cast.joy : this.cast.grief : this.cast.habits, turnIndex, targetIntensity, motion, player, context);
  }
  hear(point, y, point2, w) {
    const {
      heat
    } = this.cast;
    const distance = Math.hypot(point.x - point2.x, point.z - point2.z);
    const value4 = gestureRandom(this.id ^ 1234, point.n);
    const matches = point.mine !== (point.kind === "dunkMiss");
    const matches2 = point2.id === point.by;
    const matches3 = point2.id === point.on;
    const matches4 = w.phase === matchPhases.Live;
    if (matches4 && (y.ballDist < 4 || point.kind === "steal" || point.kind === "intercept") && !matches2 && !matches3) {
      return;
    }
    const value5 = motionClamp(point.big * heat * motionLerp(.75, 1.25, value4) * (matches2 || matches3 ? 1.15 : 1), 0, 1.1);
    if (value5 < .16) {
      return;
    }
    if (matches2 && matches && point.big >= bigGestureThreshold && !matches4) {
      this.due = this.pick(this.cast.great, point.n * 8 + 3, -1, y, point2, w);
      this.start = w.time + .1;
      return;
    }
    const value6 = matches ? matches2 || point.big < .75 ? this.cast.joy : this.cast.awe : matches3 ? this.cast.shame : this.cast.grief;
    this.due = this.pick(value6, point.n * 8 + 3, value5, y, point2, w);
    this.start = w.time + (matches2 ? .02 : .1 + distance * .022) + motionLerp(.3, .05, motionClamp(heat - .4, 0, 1)) * (.4 + 1.2 * gestureRandom(this.id ^ 99, point.n)) + (matches3 ? .25 : 0);
  }
  pick(pool, drawKey, targetIntensity, motion, player, context) {
    const moving = motion.speed > habitSpeedLimit;
    let totalWeight = 0;
    let remainingWeight = 0;
    for (let index16 = 0; index16 < 2; index16++) {
      if (index16) {
        if (totalWeight <= 0) {
          return null;
        }
        remainingWeight = gestureRandom(this.id ^ 4321, drawKey) * totalWeight;
      }
      for (const {
        bit,
        w: item28
      } of pool) {
        if (bit === this.done || bit === this.before || moving && !bit.run && !bit.move.track || bit.needs && !getMotion()?.acts.has(bit.needs)) {
          continue;
        }
        const value4 = targetIntensity < 0 ? 0 : (bit.loud ?? .4) - targetIntensity;
        const value5 = item28 * Math.max(0, bit.when(motion, context, player)) * Math.exp(-value4 * value4 * 9);
        if (!index16) {
          totalWeight += value5;
        } else if (value5 > 0 && (remainingWeight -= value5) <= 0) {
          return bit;
        }
      }
    }
    return null;
  }
  may(gesture, motion, context, player) {
    if (gestureConflict(motion) || context.phase === matchPhases.TipOff || context.phase === matchPhases.Live && motion.ballDist < (gesture.play ? habitBallDistance : gesture.loud === undefined ? 5 : 2.6) || !gesture.run && (motion.speed > habitSpeedLimit || motion.gait > .4)) {
      return false;
    }
    return !gesture.holds || gesture.holds(motion, context, player);
  }
  begin(gesture, sequence, motion, player, context) {
    const variation = this.vary;
    const actionStub = this.stub;
    const leftHanded = this.p.def.hand === "L";
    this.bit = gesture;
    this.before = this.done;
    this.done = gesture;
    this.at = 0;
    this.rest = 0;
    actionStub.actSeq = sequence;
    variation.begin(actionStub, this.p.style.flair, this.p.style.habit[0]);
    this.rate = gesture.move.vary === 0 ? 1 : this.p.style.habit[1] * (1 + .24 * (gestureRandom(this.id ^ 55, sequence) - .5));
    const targetKind = gesture.aim?.at ?? gesture.eyes ?? "ball";
    const sideRule = gesture.side ?? "own";
    const targetOnLeft = this.find(targetKind, motion, player, context) && (this.spot.x - player.x) * Math.cos(player.yaw) - (this.spot.z - player.z) * Math.sin(player.yaw) > 0;
    this.mirror = gesture.move.track ? player.hand > 0 : sideRule === "own" ? leftHanded : sideRule === "any" ? gestureRandom(this.id ^ 7, sequence) < .5 : sideRule === "toward" ? targetOnLeft : sideRule === "away" ? !targetOnLeft : sideRule === "L";
    this.move = motion.speed > habitSpeedLimit && gesture.run ? gesture.run : gesture.move;
    this.act(motion, player, context);
  }
  drop() {
    this.bit = this.move = null;
  }
  act(motion, player, context) {
    const gesture = this.bit;
    const eyeTarget = this.eyes;
    const spot = this.spot;
    if (this.move === gesture.move && gesture.run && (motion.speed > habitSpeedLimit || motion.gait > .3)) {
      this.move = gesture.run;
    }
    this.t = this.vary.warp(this.at, this.move);
    if (gesture.eyes && gesture.eyes !== "ball" && this.find(gesture.eyes, motion, player, context)) {
      eyeTarget.on = true;
      eyeTarget.x = spot.x;
      eyeTarget.y = spot.y;
      eyeTarget.z = spot.z;
    }
    const aim = gesture.aim;
    if (!aim || (this.point = motionSmoothstep(aim.from - .16, aim.from + .03, this.t) * (1 - motionSmoothstep(aim.to, aim.to + .26, this.t)), this.point <= 0 || !this.find(aim.at, motion, player, context))) {
      return;
    }
    const lateral = (spot.x - player.x) * Math.cos(player.yaw) - (spot.z - player.z) * Math.sin(player.yaw);
    const forward = (spot.x - player.x) * Math.sin(player.yaw) + (spot.z - player.z) * Math.cos(player.yaw);
    this.way = Math.atan2(this.p.def.hand === "L" ? -lateral : lateral, forward) * toDegrees;
  }
  find(x, y, point, w) {
    const point2 = this.spot;
    const buzz = w.buzz;
    const apply3 = (x2, y2, z) => {
      point2.x = x2;
      point2.y = y2;
      point2.z = z;
      return true;
    };
    switch (x) {
      case "mate":
        return !!w.mate && apply3(w.mate.x, 1.6, w.mate.z);
      case "man":
        return w.opp.id >= 0 && apply3(w.opp.x, 1.4, w.opp.z);
      case "hoop":
        return apply3(w.hoopX, courtDimensions.rimY, 0);
      case "crowd":
        return apply3(point.x * .6, 2.6, point.z >= 0 ? 14 : -14);
      case "sky":
        return apply3(point.x + Math.sin(point.yaw) * 2, 6, point.z + Math.cos(point.yaw) * 2);
      case "ball":
        return apply3(w.ball.x, Math.max(.5, w.ball.y), w.ball.z);
      default:
        {
          const value4 = buzz ? buzz[x] : -1;
          const point3 = value4 >= 0 && value4 !== point.id ? buzz.who?.[value4] : undefined;
          return !!point3 && apply3(point3.x, 1.6, point3.z);
        }
    }
  }
  greet(value4, athlete, value5, record, value6) {
    const point = this.meet;
    const time = value6.time;
    if (athlete.pal >= 0) {
      const point2 = value4.who[athlete.pal];
      const teammatePair = teammatePairs[athlete.how];
      const value7 = time - athlete.met;
      if (value7 > teammatePair.bit.move.clip.dur || value7 < 0 || point2.pal !== record.id || point2.free > athlete.met) {
        athlete.pal = -1;
        return null;
      }
      const dx = point2.x - athlete.x;
      const dz = point2.z - athlete.z;
      const value8 = Math.hypot(dx, dz) || 1;
      if (teammatePair.on) {
        point.x = point2.x - dx / value8 * teammatePair.on[1];
        point.z = point2.z - dz / value8 * teammatePair.on[1];
        point.y = point2.tall * teammatePair.on[0];
      } else {
        const value9 = teammatePair.past * athlete.tall;
        const value10 = .17;
        point.x = (athlete.x + point2.x) / 2 + (Math.sin(athlete.yaw) + Math.sin(point2.yaw)) * value10 + dx / value8 * value9;
        point.z = (athlete.z + point2.z) / 2 + (Math.cos(athlete.yaw) + Math.cos(point2.yaw)) * value10 + dz / value8 * value9;
        point.y = teammatePair.height(Math.min(athlete.tall, point2.tall));
      }
      if (record.id < athlete.pal && value7 >= highFiveTime && value7 - value6.dt < highFiveTime) {
        this.clap = teammatePair.loud ?? .8;
      }
      if (athlete.met === this.met) {
        return null;
      }
      this.met = athlete.met;
      if (teammatePair.small && (athlete.tall < point2.tall || athlete.tall === point2.tall && record.id > athlete.pal)) {
        return teammatePair.small;
      }
      return teammatePair.bit;
    }
    const near = athlete.near;
    const athlete2 = near >= 0 && near !== record.id ? value4.who[near] : null;
    if (!athlete2 || athlete2.near !== record.id || athlete2.pal >= 0 || value4.age < .35 || time - athlete.met < 2.4 || time - athlete2.met < 2.4 || time - athlete.free < .1 || time - athlete2.free < .1 || gestureConflict(value5)) {
      return null;
    }
    const dx2 = athlete2.x - athlete.x;
    const dz2 = athlete2.z - athlete.z;
    const value11 = athlete2.vx - athlete.vx;
    const value12 = athlete2.vz - athlete.vz;
    const value13 = dx2 + value11 * .36;
    const value14 = dz2 + value12 * .36;
    const value15 = Math.hypot(value13, value14) || 1;
    const distance = Math.hypot(value11, value12);
    if (value15 < .5 || value15 > 1.32 || value15 > .95 && distance > .8 && (value13 * value11 + value14 * value12) / distance < -.3 || Math.min(Math.sin(athlete.yaw) * value13 + Math.cos(athlete.yaw) * value14, -(Math.sin(athlete2.yaw) * value13 + Math.cos(athlete2.yaw) * value14)) / value15 < -.35) {
      return null;
    }
    const close = this.close;
    const value16 = gestureRandom(value4.n * 31 + Math.min(record.id, near), Math.floor(time / 2));
    close.mine = value4.mine;
    close.big = value4.big;
    close.pace = Math.max(Math.hypot(athlete.vx, athlete.vz), Math.hypot(athlete2.vx, athlete2.vz));
    close.d = value15;
    close.diff = Math.abs(athlete.tall - athlete2.tall);
    let result2 = 0;
    let result3 = -1;
    for (const teammatePair2 of teammatePairs) {
      result2 += teammatePair2.fits(close);
    }
    for (let index16 = value16 * result2, index17 = 0; index17 < teammatePairs.length && result3 < 0; index17++) {
      if ((index16 -= teammatePairs[index17].fits(close)) <= 0) {
        result3 = index17;
      }
    }
    if (result3 < 0) {
      return null;
    }
    athlete.pal = near;
    athlete2.pal = record.id;
    athlete.met = athlete2.met = time;
    athlete.how = athlete2.how = result3;
    return this.greet(value4, athlete, value5, record, value6);
  }
  rehearse(deltaSeconds, motion, player, context) {
    const gesture = this.bit;
    if (gesture) {
      this.at += deltaSeconds * this.rate;
      if (this.at < gesture.move.clip.dur && (gesture.run || motion.speed < habitSpeedLimit)) {
        this.act(motion, player, context);
        return;
      }
      this.drop();
      this.rest = 0;
    } else if (this.rest > .4) {
      const value4 = this.cast.all.find(entry => entry.name === this.only);
      if (value4) {
        this.begin(value4, player.actSeq * 16 + Math.floor(context.time * 2), motion, player, context);
      }
    }
    const greeting = this.bit && teammatePairs.find(item28 => item28.bit === this.bit);
    const meetingPoint = this.meet;
    const height = this.p.def.body.height;
    if (greeting) {
      meetingPoint.x = player.x + Math.sin(player.yaw) * (.52 + greeting.past * height);
      meetingPoint.z = player.z + Math.cos(player.yaw) * (.52 + greeting.past * height);
      meetingPoint.y = greeting.on ? greeting.on[0] * height : greeting.height(height);
    }
  }
  mood(pose, motion) {
    if (motion.ball) {
      return;
    }
    const {
      style
    } = this.p;
    const stanceFactor = 1 - motion.stance * .7;
    const idleWeight = 1 - motionSmoothstep(.4, 2.2, motion.pace);
    const movingWeight = 1 - idleWeight;
    const excitement = motion.hype * stanceFactor;
    const disappointment = motion.down * stanceFactor;
    const fatigue = motion.tired * stanceFactor * (1 - .65 * motion.alert * idleWeight);
    if (excitement > .01) {
      const value4 = Math.abs(Math.sin(motion.phase * Math.PI * 2));
      const value5 = idleWeight * Math.abs(Math.sin(motion.time * 5.4 + style.seed * 9)) * style.bounce;
      addChannel(pose, spinePitch, -8 * excitement);
      addChannel(pose, headPitch, -7 * excitement);
      addChannel(pose, hipY, (1.1 * value5 + 1.5 * value4 * movingWeight) * excitement);
      addChannel(pose, hipZ, .8 * excitement);
      for (const armStart of armStarts) {
        addChannel(pose, armStart + claviclePitch, 3.5 * excitement);
        addChannel(pose, armStart + clavicleRoll, -5 * excitement);
        addChannel(pose, armStart + shoulderSpread, 7 * excitement);
        addChannel(pose, armStart + elbowBend, (12 * movingWeight + 9 * idleWeight) * excitement);
      }
    }
    if (disappointment > .01) {
      addChannel(pose, spinePitch, 9 * disappointment);
      addChannel(pose, headPitch, (15 + 5 * idleWeight) * disappointment);
      addChannel(pose, hipY, -1.2 * disappointment);
      pose[lookWeight] *= 1 - .6 * disappointment;
      for (const armStart2 of armStarts) {
        addChannel(pose, armStart2 + claviclePitch, -4 * disappointment);
        addChannel(pose, armStart2 + clavicleRoll, 9 * disappointment);
        addChannel(pose, armStart2 + shoulderSpread, -3 * disappointment);
        pose[armStart2 + elbowBend] *= 1 - .42 * disappointment;
        pose[armStart2 + shoulderPitch] *= 1 - .3 * disappointment;
      }
    }
    if (fatigue > .01) {
      addChannel(pose, spinePitch, 9 * fatigue);
      addChannel(pose, pelvisPitch, 6 * fatigue);
      addChannel(pose, headPitch, 5 * fatigue);
      addChannel(pose, hipY, -1.8 * fatigue);
      for (const armStart3 of armStarts) {
        addChannel(pose, armStart3 + clavicleRoll, 6 * fatigue);
        addChannel(pose, armStart3 + shoulderSpread, 3 * fatigue);
        pose[armStart3 + elbowBend] *= 1 - .3 * fatigue * movingWeight;
      }
    }
    if (this.point > .001) {
      this.show(pose);
    }
  }
  show(value4) {
    const {
      k: aim,
      raise,
      beat,
      from
    } = this.bit.aim;
    const point = this.point;
    const value5 = aim === 0 != (this.mirror !== (this.p.def.hand === "L"));
    const value6 = value5 ? leftArm : rightArm;
    const ratio = motionClamp((value5 ? 1 : -1) * (this.way - (blendYaw(value4[pelvisYaw], 1) + value4[spineYaw]) * .6), -50, 138) / toDegrees;
    const value7 = beat ? Math.max(0, Math.sin((this.t - from) / beat * Math.PI * 2)) : 0;
    const apply3 = (first, second) => {
      value4[value6 + first] = motionLerp(value4[value6 + first], second, point);
    };
    for (let index16 = 0; index16 < armChannels; index16++) {
      apply3(index16, 0);
    }
    apply3(shoulderPitch, raise * Math.cos(ratio));
    apply3(shoulderSpread, raise * Math.sin(ratio) + 4);
    apply3(elbowBend, 7 + 26 * value7);
    apply3(shoulderTwist, -6);
    apply3(wristPitch, 40);
    apply3(wristYaw, -4 + 14 * value7);
    apply3(wristRoll, 0);
    apply3(fingerCurl, 60);
    apply3(thumbCurl, 26);
    apply3(claviclePitch, 5);
    apply3(clavicleRoll, 7 - 5 * value7);
  }
}
const armStarts = [leftArm, rightArm];

export { AthleteGestureController, armStarts, gestureRandom }
