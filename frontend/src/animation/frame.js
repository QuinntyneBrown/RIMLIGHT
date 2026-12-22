// Per-frame animation and reset. See issues 071.

import { AthleteMoveCache, AthleteShowcase, dribbleHelper83, getActionPoseVariants } from './dribble.js'
import { PoseSolver, newLimbTarget } from './constraints.js'
import { SeededActionVariation } from './variation.js'
import { SecondaryPoseMotion } from './secondary.js'
import { LandingResponse } from './landing.js'
import { BodyContactResponse } from './contact-response.js'
import { GazeController } from './gaze.js'
import { captureHz, dampingFactor, decaySpring, freeWeight, lookWeight, mirrorPose, motionClamp, motionLerp, motionSmoothstep, motionUnit, pelvisYaw, poseSize, signedAngle, spineYaw, toDegrees } from '../motion/decoder.js'
import { BlockContactClock, channelLatency, footworkSpeedThreshold, handFree, handReaching, hipTiltResponse, hipYawResponse, motionResponse, plantedTurnScale, releaseSprings } from './parameters.js'
import { OffBallPoseController } from './off-ball.js'
import { AthleteDribbleMixer } from './dribbling/mixer.js'
import { AthleteGestureController } from './gestures.js'
import { AthleteMotionMatcher, createMotionQuery } from './matcher.js'
import { Quaternion, Vector3 } from 'three'
import { FootPlacementController } from './contacts.js'
import { ActionChooser } from './selection.js'
import { createFootPlacementInput } from './steps.js'
import { PoseInertia } from './inertia.js'
import { BodyController1 } from './body.js'
import { createAnimationState, createMotionState } from './state.js'
import { athleteActions, ballModes, courtDimensions, matchPhases } from '../catalog/rules.js'
import { newBallSample } from './poses.js'
import { dunkDecisionTime, tricks } from '../catalog/moves.js'
import { approachWeight, estimateVelocity, mirrorAction, requestStride, updateLean, updateLocomotion } from './locomotion.js'
import { mirrorCatchKey } from './receptions.js'
import { getMotion } from '../motion/load.js'
import { composeAthleteBasePose, gaitPitch } from './locomotion-pose.js'
import { applyLanding, blendAction, limitVelocity, settlePose, unwindTurns } from './blending.js'
import { applyRimSwing, reachRim, stretchBody } from './rim.js'
import { aimAtBoard, aimBall, publishBall } from './ball.js'
import { poseLegs } from './footwork.js'
import { poseHands } from './hands.js'

class AthleteAnimator {
  constructor(rig, definition) {
    this.rig = rig;
    this.def = definition;
    const value4 = this.persona = dribbleHelper83(definition);
    this.style = value4.style;
    this.solver = new PoseSolver(rig, definition.body, definition.look.top.type);
    this.feet.tread = this.tread;
    this.show = new AthleteShowcase(value4);
    this.rep = new AthleteMoveCache(value4);
    this.vary = new SeededActionVariation(definition.id);
    this.flow = new SecondaryPoseMotion(value4);
    this.impact = new LandingResponse(value4);
    this.jostle = new BodyContactResponse(this.solver, definition);
    this.eyes = new GazeController(value4);
    for (let index16 = 0; index16 < poseSize; index16++) {
      this.answer[index16] = 1 + (channelLatency[index16] - 1) * value4.late;
    }
    this.guard = new OffBallPoseController(value4);
    this.dribble = new AthleteDribbleMixer(value4);
    const value5 = this.life = new AthleteGestureController(value4);
    const feet = this.feet;
    this.contacts = {
      down: feet.struck,
      slid: feet.swept,
      at: feet.f,
      hands: value5.meet,
      get clap() {
        return value5.clap;
      }
    };
    this.tape = new AthleteMotionMatcher(Math.floor(value4.style.seed * 65521), value4.style.actor, value4.style.turnover);
  }
  ballPos = new Vector3();
  ballQuat = new Quaternion();
  showsBall = false;
  expression = "neutral";
  gaze = new Vector3();
  persona;
  style;
  solver;
  feet = new FootPlacementController();
  cast = new ActionChooser();
  guard;
  dribble;
  places = new Float64Array(8);
  flat = 0;
  life;
  contacts;
  tape;
  forced = null;
  ask = createMotionQuery();
  wish = createFootPlacementInput();
  show;
  rep;
  vary;
  flow;
  impact;
  weight = new PoseInertia();
  halt = new BodyController1();
  jostle;
  loose = [true, true];
  eyes;
  m = createAnimationState();
  now = createMotionState();
  steps = null;
  path = null;
  authored = null;
  last = {
    clipT: 0,
    act: athleteActions.None,
    seq: -1,
    actVar: -1,
    actT: 0,
    ball: false,
    mir: false,
    amir: false,
    move: null,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    dribble: 0
  };
  fresh = true;
  raw = new Float64Array(poseSize);
  goal = new Float64Array(poseSize);
  nominal = new Float64Array(9);
  clipBuf = new Float64Array(poseSize);
  first = new Float64Array(poseSize);
  shown = new Float64Array(poseSize);
  over2 = new Float64Array(poseSize);
  over2V = new Float64Array(poseSize);
  tamed = false;
  shownV = new Float64Array(poseSize);
  off = new Float64Array(poseSize);
  offV = new Float64Array(poseSize);
  fin = new Float64Array(poseSize);
  omega = 20;
  aimed = new Float64Array(poseSize);
  joining = false;
  bulk = 1;
  leg = 0;
  answer = new Float64Array(poseSize);
  vx = 0;
  vz = 0;
  ax = 0;
  az = 0;
  lean = new Float64Array(2);
  leanV = new Float64Array(2);
  fall = 0;
  follows = 0;
  poses = 0;
  backing = false;
  pelvis = 0;
  gaiting = false;
  behind = new Float64Array(2);
  behindV = new Float64Array(2);
  turned = 0;
  spun = 0;
  hipsTurned = 0;
  drop = 0;
  sag = new Float64Array(1);
  sagV = new Float64Array(1);
  stood = [newLimbTarget(), newLimbTarget()];
  trailing = 0;
  coming = false;
  falls = 0;
  floored = 0;
  leaps = 0;
  lands = 0;
  stops = 0;
  kneeAt = new Float64Array(2);
  kneeV = new Float64Array(2);
  tall = 0;
  toes = new Float64Array(2);
  toesV = new Float64Array(2);
  heels = new Float64Array(2);
  still = 0;
  startHand = -1;
  released = -1;
  striking = new BlockContactClock();
  footwork = true;
  flown = false;
  landed = 0;
  tail = null;
  rimRight = true;
  course = 0;
  freed = 0;
  ahead = new Float64Array(9);
  aheadV = new Float64Array(9);
  beat = 0;
  ball = newBallSample();
  leads = [0, 0];
  work = [0, 0];
  idle = [1, 1];
  job = new Int32Array(2);
  handPos = new Float64Array(6);
  handRot = new Float64Array([0, 0, 0, 1, 0, 0, 0, 1]);
  handVel = new Float64Array(6);
  handAge = new Float64Array(2).fill(1);
  handRate = [32, 32];
  ballTag = 0;
  hop = false;
  ballRoot = new Float64Array(3);
  ballOff = new Float64Array(3);
  ballOffV = new Float64Array(3);
  ballV = new Float64Array(3);
  flyV = new Float64Array(3);
  flew = new Float64Array(3);
  ballGoal0 = new Float64Array(3);
  newTrack = false;
  arcOff = new Float64Array(2);
  arcOffV = new Float64Array(2);
  round = false;
  across = 1;
  arch = 0;
  hump = 0;
  gap = new Float64Array(3);
  rest = [{
    spot: null,
    w: 0
  }, {
    spot: null,
    w: 0
  }];
  aside = new Float64Array(9);
  asideV = new Float64Array(9);
  asideWas = new Float64Array(9);
  mid = new Float64Array(3);
  aim = new Float64Array(8);
  aimV = new Float64Array(8);
  spin = new Float64Array([0, 0, 0, 1]);
  palmWorld = new Float64Array([0, 0, 0, 1]);
  pulled = new Float64Array(12);
  ring = {
    face: 1,
    pull: 0,
    hang: 0,
    on: [0, 0],
    lead: 1,
    x: 0,
    y: 0,
    z: 0,
    ux: 0,
    uz: 1,
    bx: 0,
    by: 0,
    bz: 0,
    hands: 1
  };
  rn = new Float64Array(6);
  rf = new Float64Array(6);
  t = new Float64Array(16);
  at = {
    x: 0,
    y: 0,
    z: 0
  };
  reset() {
    this.fresh = true;
    this.feet.reset();
    this.off.fill(0);
    this.offV.fill(0);
    this.shownV.fill(0);
    this.lean.fill(0);
    this.leanV.fill(0);
    this.halt.reset();
    this.pulled.fill(0);
    this.top.fill(0);
    this.dangles = this.floored = this.leaps = this.lands = this.tall = this.leg = this.armTag = 0;
    this.fall = this.drop = this.still = this.sagV[0] = 0;
    this.toes.fill(0);
    this.toesV.fill(0);
    this.heels.fill(0);
    this.ax = this.az = this.vx = this.vz = 0;
    this.pelvis = 0;
    this.gaiting = false;
    this.backing = false;
    this.trailing = 0;
    this.handVel.fill(0);
    this.handAge.fill(1);
    this.job.fill(handFree);
    this.ballOff.fill(0);
    this.ballOffV.fill(0);
    this.ballV.fill(0);
    this.flyV.fill(0);
    this.newTrack = this.round = false;
    this.gap.fill(0);
    this.ballTag = 0;
    this.rest[0].w = this.rest[1].w = 0;
    this.aheadV.fill(0);
    this.behind.fill(0);
    this.behindV.fill(0);
    this.freed = 0;
    this.last.seq = -1;
    this.last.ball = false;
    this.last.move = null;
    this.tail = null;
    this.cast.reset();
    this.flow.reset();
    this.impact.reset();
    this.weight.reset();
    this.jostle.reset();
    this.eyes.reset();
    this.life.reset();
    this.guard.reset();
    this.work.fill(0);
    this.m.calm = 0;
    this.tape.reset();
    this.m.tape = 0;
    this.show.rewind();
  }
  update(athlete, context) {
    if (this.show.active) {
      this.show.stop();
      this.reset();
    }
    this.latch(athlete, context);
    this.rep.learn(context.time);
    const value4 = this.forced && athlete.act !== athleteActions.None ? this.forced : this.cast.choose(getActionPoseVariants(this.rep, athlete, this.startHand), athlete, this.now, this.persona);
    const value5 = value4?.from ?? 0;
    const value6 = value4 && athlete.actDur > 0 ? this.vary.warp(athlete.act === athleteActions.Dunk && athlete.actVar === 0 && !value5 && athlete.actT < dunkDecisionTime ? athlete.actT : athlete.actT * (value4.clip.dur + value5) / athlete.actDur - value5, value4) : 0;
    const mesh = this.rig.root;
    mesh.position.set(athlete.x, athlete.y, athlete.z);
    mesh.rotation.set(0, athlete.yaw, 0);
    this.perform(athlete, context, value4, value6, context.ball.owner === athlete.id && context.ball.mode === ballModes.Held);
    this.showsBall = false;
  }
  latch(athlete, context) {
    const athlete2 = this.last;
    if (!this.fresh && athlete.act === athlete2.act && athlete.actSeq === athlete2.seq) {
      return;
    }
    if (athlete.act === athleteActions.None) {
      this.flown &&= !!athlete2.move?.tail;
      return;
    }
    const value4 = athlete.act === athleteActions.Trick ? tricks[athlete.actVar] : null;
    this.startHand = value4?.swap && athlete.actT >= value4.swapAt ? -athlete.hand : athlete.hand;
    this.released = -1;
    this.footwork = Math.hypot(athlete.vx, athlete.vz) < footworkSpeedThreshold;
    this.flown = false;
    this.rimRight = Math.sign(athlete.x) * (athlete.actT < .3 ? athlete.z : -athlete.vz) >= 0;
    const now = this.now;
    const value5 = mirrorAction(this, athlete);
    const value6 = value5 ? -1 : 1;
    const sine = Math.sin(athlete.yaw);
    const cosine = Math.cos(athlete.yaw);
    now.speed = Math.hypot(athlete.vx, athlete.vz);
    now.fwd = athlete.vx * sine + athlete.vz * cosine;
    now.lat = (athlete.vx * cosine - athlete.vz * sine) * value6;
    const value7 = this.feet.phase + (value6 < 0 ? .5 : 0);
    now.foot = this.gaiting && !this.fresh ? value7 - Math.floor(value7) : -1;
    const dx = context.opp.x - athlete.x;
    const dz = context.opp.z - athlete.z;
    const minValue = Math.min(context.opp.dist, 9);
    now.oppDist = minValue;
    now.oppNear = motionSmoothstep(2.6, 1.1, minValue);
    now.oppSide = minValue < 9 ? motionClamp((dx * cosine - dz * sine) * value6 / Math.max(.4, minValue), -1, 1) : 0;
    now.oppBack = minValue < 3.2 ? motionSmoothstep(0, -.6, (dx * sine + dz * cosine) / Math.max(.4, minValue)) : 0;
    const value8 = context.hoopX - athlete.x;
    const value9 = -athlete.z;
    now.hoop = Math.hypot(value8, value9);
    now.hoopSide = (value8 * cosine - value9 * sine) * value6 / Math.max(.5, now.hoop);
    const dx2 = context.ball.x - athlete.x;
    const dz2 = context.ball.z - athlete.z;
    now.ballX = (dx2 * cosine - dz2 * sine) * value6;
    now.ballY = context.ball.y - athlete.y;
    now.ballZ = dx2 * sine + dz2 * cosine;
    now.across = this.startHand > 0 === value5 ? 0 : 1;
    now.caught = athlete.sinceCatch;
    now.held = this.m.hold;
    now.to = athlete.act === athleteActions.Pass && context.mate && context.mate.dist < 99 ? context.ball.to === context.mate.id ? context.mate.dist : Math.max(context.mate.dist, 9) : 0;
    now.met = athlete.act === athleteActions.Catch ? this.def.hand === "L" !== value5 ? mirrorCatchKey(this.guard.met) : this.guard.met : "";
    now.after = !this.fresh && athlete2.act !== athleteActions.None && athlete2.move ? athlete2.move.clip.name : "";
    now.chain = athlete.chain;
    now.tired = motionSmoothstep(.3, .05, athlete.turbo);
    now.fire = motionUnit(Math.max(context.lights > 0 ? 1 : 0, athlete.heat / 12, athlete.chain / 7));
    now.lights = context.lights > 0 ? 1 : 0;
    now.over = context.phase === matchPhases.GameOver ? 1 : 0;
    now.big = athlete.big ?? 0;
    now.high = athlete.y;
    this.vary.begin(athlete, this.style.flair * (1 + .25 * now.fire) * (1 - .3 * now.tired));
    now.u = this.vary.u;
  }
  showcase(preview, dt) {
    const show = this.show;
    if (!show.active) {
      this.reset();
    }
    show.play(preview, motionClamp(dt, 0, .1));
    this.latch(show.state, show.ctx);
    if (show.state.act === athleteActions.None && show.state.actSeq !== this.last.seq) {
      this.vary.begin(show.state, this.style.flair);
    }
    this.perform(show.state, show.ctx, show.move, show.move ? this.vary.warp(show.t, show.move) : 0, show.ball);
    if (show.state.y > 0) {
      this.rig.list[0].position.y += show.state.y;
      this.rig.root.updateMatrixWorld(true);
    }
    const ballPos = this.ballPos;
    const gaze = this.gaze;
    ballPos.z -= show.state.z;
    gaze.z -= show.state.z;
    this.showsBall = show.wings(ballPos);
    this.rig.root.localToWorld(ballPos);
    this.rig.root.localToWorld(gaze);
  }
  perform(athlete, context, move, clipTime, hasBall) {
    const point = this.last;
    const value4 = this.m;
    const value5 = motionClamp(context.dt, 0, .1);
    const distance = Math.hypot(athlete.x - point.x, athlete.z - point.z);
    if (!this.fresh && distance > 1.1 + 14 * value5) {
      this.reset();
    }
    const fresh = this.fresh;
    const value6 = !fresh && athlete.act === point.act && athlete.actSeq === point.seq;
    const value52 = value5;
    estimateVelocity(this, athlete, fresh, value52);
    const spun = fresh ? 0 : signedAngle(athlete.yaw - point.yaw);
    const behind = this.behind;
    this.turned = value52 > 1e-4 ? spun / value52 : 0;
    this.spun = spun;
    this.hipsTurned = spun - behind[0];
    for (let index16 = 0; index16 < 2; index16++) {
      const value7 = index16 ? .55 : .95;
      behind[index16] = motionClamp(behind[index16] - spun, -value7, value7);
      decaySpring(behind, this.behindV, index16, (index16 ? hipTiltResponse : hipYawResponse) * (move?.sets ? plantedTurnScale : 1), value52);
    }
    this.hipsTurned += behind[0];
    const value8 = hasBall ? athlete.hand > 0 : this.def.hand === "L";
    const life = this.life;
    updateLocomotion(this, athlete, context, value52, hasBall, value8);
    if (!move && !value6 && point.act !== athleteActions.None) {
      this.tail = point.move?.tail ? point.move : null;
    }
    const value9 = point.clipT + value52 * (this.tail?.trails && point.clipT < (this.tail.out ?? 0) ? 1 + 4 * motionSmoothstep(4, 7, Math.hypot(athlete.vx, athlete.vz)) : 1);
    if (this.tail?.trail && this.gaiting) {
      this.tail = this.tail.trail;
    }
    const value10 = !!this.tail?.lands?.stays && value9 < this.tail.clip.dur + .12 && Math.hypot(athlete.vx, athlete.vz) < 1.3;
    if (move || this.tail && (value9 > this.tail.clip.dur + this.tail.tail || this.gaiting && !this.tail.trails && !value10 || athlete.stance || (hasBall ? !(this.tail.keeps && athlete.dribble === 0) : value4.receive + value4.contest + value4.box > .2))) {
      this.tail = null;
    }
    const tail = this.tail;
    const value11 = move ?? tail;
    value4.calm = value11 || value4.gait > .5 ? 0 : value4.calm + value52;
    this.guard.step(value52, value4, athlete, context);
    this.dribble.step(value52, value4, athlete, context);
    life.step(value52, value4, athlete, context, !value11);
    const value12 = value11 ?? life.move;
    const value13 = move ? clipTime : tail ? value9 : life.t;
    const value14 = value11 ? this.vary : life.vary;
    const value15 = move ? mirrorAction(this, athlete) : tail ? point.amir : value12 ? life.mirror : value8;
    if (value12 && (!value6 || value12 !== point.move)) {
      if (!value6 || value12.steps !== this.authored) {
        this.steps = value14.steps(value12);
      }
      this.authored = value12.steps ?? null;
      this.path = value14.track(value12);
    }
    const value16 = motionSmoothstep(.02, .12, athlete.y);
    const value17 = value16 >= 1 || value16 > 0 && athlete.y > point.y;
    const athlete2 = this.tape;
    const tape = value4.tape;
    this.coming = athlete.y < point.y;
    this.falls = this.coming && value52 > 1e-4 && !fresh ? (point.y - athlete.y) / value52 : 0;
    const value18 = !!value12?.steps && !((this.flown || value17) && this.gaiting && value4.speed > footworkSpeedThreshold) && (!!value12.planted || this.footwork || !this.gaiting);
    const record = value12?.lands && value13 >= value12.lands.at ? value12.lands.take : value12?.take;
    const value19 = record && getMotion()?.acts.get(record.id);
    if (value19) {
      const value20 = !athlete2.acts || value12 !== point.move || value13 < point.clipT - 1e-6 || !!value12.lands && value13 >= value12.lands.at != point.clipT >= value12.lands.at;
      const value21 = record.at(value13);
      athlete2.act(value19, (value21 - value19.from) * captureHz, value20 ? record.rate(value13) : value52 > 1e-4 ? (value21 - record.at(point.clipT)) / value52 : athlete2.rate, value15 !== record.mirror, value4.pace / this.solver.d.hipsY, value20, record.wide);
      athlete2.stops = record === value12.lands?.take && !!value12.lands.stays;
      athlete2.leaps = value12.leaves !== undefined && !this.flown ? Math.max(0, value12.leaves - value13) : 1 / 0;
    } else {
      if (value17 || value18 || this.freed > .02) {
        if (athlete2.on) {
          athlete2.reset();
        }
      } else {
        requestStride(this, athlete, value52);
        athlete2.step(value52, this.ask);
      }
    }
    value4.tape = athlete2.on ? 1 : 0;
    if (athlete2.on) {
      updateLean(this, value8 ? -1 : 1);
    }
    const value22 = athlete2.on && !athlete2.acts ? Math.max(0, gaitPitch(value4.pace, this.style) - athlete2.bows) * value4.gait * motionLerp(.35, 1, motionSmoothstep(.3, .7, value4.alert)) * (1 - .55 * value4.back) * (1 - value4.stance) * (1 - .5 * value4.hype) * (1 - .3 * value4.down) : 0;
    value4.lift = approachWeight(this, value4.lift, value22, 8, value52);
    value4.own = approachWeight(this, value4.own, athlete2.on && !athlete2.acts ? motionSmoothstep(3.2, 5.6, value4.pace) * (1 - value4.stance) * (1 - value4.back) : 0, 7, value52);
    composeAthleteBasePose(this.raw, value4, this.style, this);
    if (value8) {
      mirrorPose(this.goal, this.raw);
    } else {
      this.goal.set(this.raw);
    }
    for (let index17 = 0; index17 < 9; index17++) {
      this.nominal[index17] = this.goal[index17];
    }
    let value132 = value13;
    if (value12?.release !== undefined) {
      if (hasBall) {
        value132 = Math.min(value13, value12.release);
      } else {
        if (this.released < 0) {
          this.released = value6 && point.ball ? value13 : Math.min(value13, value12.release);
        }
        const value23 = value13 - this.released;
        value132 = value12.release + value23 - Math.max(0, value12.release - this.released) * Math.exp(-value23 / .045);
      }
    } else {
      if (value12?.strike) {
        value132 = this.striking.step(value12.strike, value13, Math.max(0, value13 - point.clipT), athlete, context.opp, value12 !== point.move || value13 < point.clipT - 1e-6);
      }
    }
    this.poses = !this.gaiting && (this.show.active ? !this.show.playing : athlete.act === athleteActions.Emote) ? value8 ? -1 : 1 : 0;
    if (value12) {
      blendAction(this, value12, value13, value132, value15, value14, !value6 || value12 !== point.move, value52);
    }
    if (value12?.along) {
      const value24 = signedAngle(Math.atan2(this.vx, this.vz) - athlete.yaw);
      const value25 = value6 ? this.course - signedAngle(athlete.yaw - point.yaw) : 0;
      this.course = fresh ? value24 * motionSmoothstep(.3, 1.8, value4.speed) : value25 + motionClamp(signedAngle(value24 - value25), -.9, .9) * dampingFactor(18 * motionSmoothstep(.3, 1.8, value4.speed), value52);
      this.goal[pelvisYaw] += this.course * toDegrees * (1 - motionSmoothstep(value12.along[0], value12.along[1], value13));
    }
    if (value4.tape && !move && athlete2.reel) {
      limitVelocity(this, value52, tape === 0 || fresh);
    } else {
      this.tamed = false;
    }
    const releaseSpring = releaseSprings[athlete.act];
    const value26 = !value6 || athlete.actVar !== point.actVar || value12 !== point.move || hasBall !== point.ball || value15 !== point.amir || !value12 && value8 !== point.mir;
    const value27 = value4.tape !== tape && !fresh;
    if (value27 && !value26) {
      this.omega = value4.tape ? 15 : 8.5;
    }
    if (value26) {
      this.omega = value6 ? move || point.act !== athleteActions.None ? 24 : 11 : athlete.act !== athleteActions.None ? move?.sets && !move.rim ? motionResponse : releaseSpring?.[0] ?? 22 : motionLerp(point.move?.rise ?? 15, 15, motionSmoothstep(.5, 3, value4.speed));
      this.bulk = move?.sets ? move.sets / this.omega : releaseSpring && !value6 ? releaseSpring[1] / this.omega : 1;
    }
    if (!value26 && !fresh && value8 !== point.mir) {
      unwindTurns(this, value52);
    }
    settlePose(this, fresh, (value26 || value27 || this.feet.began) && !fresh, !move && !value4.tape, value52);
    applyLanding(this, athlete, value52, fresh, value12, value13);
    this.fin[pelvisYaw] += behind[0] * toDegrees;
    this.fin[spineYaw] += (behind[1] - behind[0]) * toDegrees;
    if (value12?.rim) {
      applyRimSwing(this, value12.rim, value13, athlete);
    }
    const sine = Math.sin(athlete.yaw);
    const cosine = Math.cos(athlete.yaw);
    const work = this.work;
    for (let index18 = 0; index18 < 2; index18++) {
      work[index18] += ((this.job[index18] === handFree ? move ? .2 : 0 : this.job[index18] === handReaching ? .9 * this.aim[index18 * 4 + 3] : 1) - work[index18]) * dampingFactor(13, value52);
    }
    this.flow.apply(this.fin, value52, fresh, spun * toDegrees, this.ax * sine + this.az * cosine, this.ax * cosine - this.az * sine, athlete.y, work, context.time, value4.tape);
    const fin = this.fin;
    const solver = this.solver;
    const value28 = -athlete.y;
    solver.begin(value52, fresh, spun, athlete.yaw);
    this.eyes.step(value5, fresh, athlete, context, value4, hasBall, this.rig.dims.H * .93, this.turned, (!hasBall || value4.prop) && life.eyes.on ? life.eyes : null);
    this.gaze.copy(this.eyes.at);
    solver.hurry = this.eyes.hurry;
    const value29 = signedAngle(this.eyes.head[0] - athlete.yaw);
    const value30 = motionClamp(value29, -2, 2) * (1 - .8 * motionSmoothstep(2.1, 3.05, Math.abs(value29)));
    this.follows = approachWeight(this, this.follows, motionClamp(value30 * toDegrees * .2, -11, 11) * fin[lookWeight] * (move ? .3 : 1 - .5 * value4.stance), 6.5, value52);
    fin[spineYaw] += this.follows;
    this.floored = athlete.act === athleteActions.Knocked || athlete.act === athleteActions.Ankles || athlete.act === athleteActions.Dive ? .4 : Math.max(0, this.floored - value52);
    this.weight.apply(fin, value52, fresh, athlete.y / solver.rise, athlete.yaw * toDegrees, this.floored > 0 ? 2 : 1, move ? 1.6 : 1, this.floored > 0, this.leaps > 0 ? 1 : this.lands > 0 ? this.stops : 0);
    this.jostle.step(fin, athlete, context, value52, fresh, work);
    solver.torso(fin, value30, this.eyes.head[1]);
    solver.floor = value28;
    const glass = solver.glass;
    const value31 = athlete.x < 0 ? -1 : 1;
    const value32 = courtDimensions.boardX - athlete.x * value31;
    glass.on = value32 < 1.3 && athlete.y > 0 ? motionSmoothstep(0, .1, value32) : 0;
    if (glass.on > 0) {
      glass.nx = value31 * Math.cos(athlete.yaw);
      glass.nz = value31 * Math.sin(athlete.yaw);
      glass.at = value32;
      glass.side = value31 * athlete.z;
      glass.half = courtDimensions.boardHalfW;
      glass.low = courtDimensions.boardY0 - athlete.y;
      glass.high = courtDimensions.boardY1 - athlete.y;
    }
    solver.rest(value28, value52, fresh);
    this.jostle.settle();
    const ball = this.ball;
    ball.held = ball.help = ball.tip = false;
    ball.palm = ball.roll = -1;
    ball.w.fill(0);
    if (hasBall) {
      aimAtBoard(this, athlete, context, value15);
      aimBall(this, athlete, value12, value132, value15, value8);
    }
    this.ring.pull = this.ring.hang = this.ring.on[0] = this.ring.on[1] = 0;
    if (value12?.rim) {
      reachRim(this, athlete, context, value13, value12.rim, value15, hasBall);
    } else {
      this.dangles = 0;
      this.top.fill(0);
      stretchBody(this, 0, 0, 0, value52, 60, 13);
    }
    let text = "stand";
    const value33 = fin[freeWeight] > .5 || fin[freeWeight] > .02 && fin[freeWeight] > this.freed;
    this.freed = fin[freeWeight];
    if (value17 || value33) {
      text = "air";
      this.flown = true;
    } else {
      if (value18) {
        text = "script";
      } else {
        if (athlete2.on) {
          text = "tape";
        } else {
          if (this.gaiting) {
            text = "gait";
          }
        }
      }
    }
    poseLegs(this, athlete, value52, text, value12, value13, value15, value16, value28);
    for (let index19 = 0; index19 < 2; index19++) {
      solver.armPose(index19, fin);
    }
    poseHands(this, athlete, context, value52, value12, value12?.strike ? value132 : value13, value15, hasBall, value28, fresh || !value6);
    solver.apply();
    this.rig.root.updateMatrixWorld(true);
    publishBall(this, athlete, value52, hasBall);
    this.expression = this.faceFor(athlete, context, value12, value13, hasBall);
    this.track(athlete, context, value52, hasBall);
    point.clipT = value13;
    point.act = athlete.act;
    point.seq = athlete.actSeq;
    point.actVar = athlete.actVar;
    point.actT = athlete.actT;
    point.ball = hasBall;
    point.mir = value8;
    point.amir = value15;
    point.move = value12;
    point.x = athlete.x;
    point.y = athlete.y;
    point.z = athlete.z;
    point.yaw = athlete.yaw;
    point.dribble = athlete.dribble;
    this.fresh = false;
  }
  track(athlete, context, dt, hasBall) {
    const flyV = this.flyV;
    const flew = this.flew;
    const point = context.ball;
    if (dt > 1e-4) {
      if (hasBall || this.fresh) {
        flyV.fill(0);
      } else {
        const value4 = (point.x - flew[0]) / dt - this.vx;
        const value5 = (point.z - flew[2]) / dt - this.vz;
        const sine = Math.sin(athlete.yaw);
        const cosine = Math.cos(athlete.yaw);
        flyV[0] = value4 * cosine - value5 * sine;
        flyV[1] = (point.y - flew[1]) / dt;
        flyV[2] = value4 * sine + value5 * cosine;
      }
      flew[0] = point.x;
      flew[1] = point.y;
      flew[2] = point.z;
    }
  }
  rawX = 0;
  rawZ = 0;
  sample = new Float64Array(poseSize);
  rims = new Float64Array(2);
  plan = null;
  top = new Float64Array(2);
  under = new Float64Array(6);
  dangles = 0;
  grips = new Float64Array(3);
  tread = new Float64Array(24);
  treadSeen = [0, 0];
  edged = [0, 0];
  late = new Float64Array(4);
  seatOf = -1;
  seatAge = 0;
  seated = 1;
  arms = new Float64Array(24);
  armsSeen = [0, 0];
  turning = [[this.aim, 4, 2], [this.aimV, 4, 2], [this.handPos, 3, 2], [this.handVel, 3, 2], [this.aside, 3, 3], [this.asideV, 3, 3], [this.asideWas, 3, 3], [this.ballRoot, 3, 1], [this.ballOff, 3, 1], [this.ballOffV, 3, 1], [this.ballV, 3, 1], [this.ballGoal0, 3, 1], [this.gap, 3, 1], [this.arms, 3, 8]];
  armWas = new Float64Array(3);
  armTag = 0;
  floats = 1;
  holds = 1;
  unsettled = [0, 0];
  faceFor(athlete, context, move, time, hasBall) {
    if (move?.face) {
      if (typeof move.face == "string") {
        return move.face;
      }
      let result2 = move.face[0][1];
      for (const item28 of move.face) {
        if (time >= item28[0]) {
          result2 = item28[1];
        }
      }
      return result2;
    }
    const value4 = this.m;
    if (value4.hype > .5) {
      return "grin";
    }
    if (value4.down > .5) {
      return "pain";
    }
    if (context.phase !== matchPhases.Live) {
      if (value4.menace > .5) {
        return "smug";
      }
      return "neutral";
    }
    if (value4.contest > .4 || value4.box > .5) {
      return "grit";
    }
    if (value4.tired > .7) {
      return "pain";
    }
    if (athlete.sprinting) {
      return "grit";
    }
    if (hasBall) {
      if (value4.menace > .5) {
        return "smug";
      }
      return "focus";
    }
    if (value4.defend > .5) {
      return "focus";
    }
    return "neutral";
  }
}
const createAthleteAnimator = (rig, definition) => new AthleteAnimator(rig, definition);

export { createAthleteAnimator }
