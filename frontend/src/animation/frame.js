// Per-frame animation and reset. See issues 071.

import { createAnimatorPersona } from './persona.js'
import { PoseSolver, newLimbTarget } from './constraints.js'
import { AthleteShowcase } from './preview/showcase.js'
import { AthleteMoveCache, getActionPoseVariants } from './move-cache.js'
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
import { HardStopResponse } from './hard-stop.js'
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

// Latch changes in action or sequence, blend and solve the rig, and expose contacts and held ball transforms, resetting motion on preview exit or horizontal travel over 1.1 m + 14 m/s × the frame interval clamped to [0, 0.1] s.
class AthleteAnimator {
  constructor(rig, definition) {
    this.rig = rig;
    this.def = definition;
    const persona = this.persona = createAnimatorPersona(definition);
    this.style = persona.style;
    this.solver = new PoseSolver(rig, definition.body, definition.look.top.type);
    this.feet.tread = this.tread;
    this.show = new AthleteShowcase(persona);
    this.rep = new AthleteMoveCache(persona);
    this.vary = new SeededActionVariation(definition.id);
    this.flow = new SecondaryPoseMotion(persona);
    this.impact = new LandingResponse(persona);
    this.jostle = new BodyContactResponse(this.solver, definition);
    this.eyes = new GazeController(persona);
    for (let index16 = 0; index16 < poseSize; index16++) {
      this.answer[index16] = 1 + (channelLatency[index16] - 1) * persona.late;
    }
    this.guard = new OffBallPoseController(persona);
    this.dribble = new AthleteDribbleMixer(persona);
    const reactions = this.life = new AthleteGestureController(persona);
    const feet = this.feet;
    this.contacts = {
      down: feet.struck,
      slid: feet.swept,
      at: feet.f,
      hands: reactions.meet,
      get clap() {
        return reactions.clap;
      }
    };
    this.tape = new AthleteMotionMatcher(Math.floor(persona.style.seed * 65521), persona.style.actor, persona.style.turnover);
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
  halt = new HardStopResponse();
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
    const move = this.forced && athlete.act !== athleteActions.None ? this.forced : this.cast.choose(getActionPoseVariants(this.rep, athlete, this.startHand), athlete, this.now, this.persona);
    const clipOffset = move?.from ?? 0;
    const clipTime = move && athlete.actDur > 0 ? this.vary.warp(athlete.act === athleteActions.Dunk && athlete.actVar === 0 && !clipOffset && athlete.actT < dunkDecisionTime ? athlete.actT : athlete.actT * (move.clip.dur + clipOffset) / athlete.actDur - clipOffset, move) : 0;
    const root = this.rig.root;
    root.position.set(athlete.x, athlete.y, athlete.z);
    root.rotation.set(0, athlete.yaw, 0);
    this.perform(athlete, context, move, clipTime, context.ball.owner === athlete.id && context.ball.mode === ballModes.Held);
    this.showsBall = false;
  }
  latch(athlete, context) {
    const last = this.last;
    if (!this.fresh && athlete.act === last.act && athlete.actSeq === last.seq) {
      return;
    }
    if (athlete.act === athleteActions.None) {
      this.flown &&= !!last.move?.tail;
      return;
    }
    const trick = athlete.act === athleteActions.Trick ? tricks[athlete.actVar] : null;
    this.startHand = trick?.swap && athlete.actT >= trick.swapAt ? -athlete.hand : athlete.hand;
    this.released = -1;
    this.footwork = Math.hypot(athlete.vx, athlete.vz) < footworkSpeedThreshold;
    this.flown = false;
    this.rimRight = Math.sign(athlete.x) * (athlete.actT < .3 ? athlete.z : -athlete.vz) >= 0;
    const actionContext = this.now;
    const mirrored = mirrorAction(this, athlete);
    const side = mirrored ? -1 : 1;
    const sinYaw = Math.sin(athlete.yaw);
    const cosYaw = Math.cos(athlete.yaw);
    actionContext.speed = Math.hypot(athlete.vx, athlete.vz);
    actionContext.fwd = athlete.vx * sinYaw + athlete.vz * cosYaw;
    actionContext.lat = (athlete.vx * cosYaw - athlete.vz * sinYaw) * side;
    const footPhase = this.feet.phase + (side < 0 ? .5 : 0);
    actionContext.foot = this.gaiting && !this.fresh ? footPhase - Math.floor(footPhase) : -1;
    const oppDX = context.opp.x - athlete.x;
    const oppDZ = context.opp.z - athlete.z;
    const oppDist = Math.min(context.opp.dist, 9);
    actionContext.oppDist = oppDist;
    actionContext.oppNear = motionSmoothstep(2.6, 1.1, oppDist);
    actionContext.oppSide = oppDist < 9 ? motionClamp((oppDX * cosYaw - oppDZ * sinYaw) * side / Math.max(.4, oppDist), -1, 1) : 0;
    actionContext.oppBack = oppDist < 3.2 ? motionSmoothstep(0, -.6, (oppDX * sinYaw + oppDZ * cosYaw) / Math.max(.4, oppDist)) : 0;
    const hoopDX = context.hoopX - athlete.x;
    const hoopDZ = -athlete.z;
    actionContext.hoop = Math.hypot(hoopDX, hoopDZ);
    actionContext.hoopSide = (hoopDX * cosYaw - hoopDZ * sinYaw) * side / Math.max(.5, actionContext.hoop);
    const ballDX = context.ball.x - athlete.x;
    const ballDZ = context.ball.z - athlete.z;
    actionContext.ballX = (ballDX * cosYaw - ballDZ * sinYaw) * side;
    actionContext.ballY = context.ball.y - athlete.y;
    actionContext.ballZ = ballDX * sinYaw + ballDZ * cosYaw;
    actionContext.across = this.startHand > 0 === mirrored ? 0 : 1;
    actionContext.caught = athlete.sinceCatch;
    actionContext.held = this.m.hold;
    actionContext.to = athlete.act === athleteActions.Pass && context.mate && context.mate.dist < 99 ? context.ball.to === context.mate.id ? context.mate.dist : Math.max(context.mate.dist, 9) : 0;
    actionContext.met = athlete.act === athleteActions.Catch ? this.def.hand === "L" !== mirrored ? mirrorCatchKey(this.guard.met) : this.guard.met : "";
    actionContext.after = !this.fresh && last.act !== athleteActions.None && last.move ? last.move.clip.name : "";
    actionContext.chain = athlete.chain;
    actionContext.tired = motionSmoothstep(.3, .05, athlete.turbo);
    actionContext.fire = motionUnit(Math.max(context.lights > 0 ? 1 : 0, athlete.heat / 12, athlete.chain / 7));
    actionContext.lights = context.lights > 0 ? 1 : 0;
    actionContext.over = context.phase === matchPhases.GameOver ? 1 : 0;
    actionContext.big = athlete.big ?? 0;
    actionContext.high = athlete.y;
    this.vary.begin(athlete, this.style.flair * (1 + .25 * actionContext.fire) * (1 - .3 * actionContext.tired));
    actionContext.u = this.vary.u;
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
    const last = this.last;
    const motion = this.m;
    const clampedDt = motionClamp(context.dt, 0, .1);
    const travel = Math.hypot(athlete.x - last.x, athlete.z - last.z);
    if (!this.fresh && travel > 1.1 + 14 * clampedDt) {
      this.reset();
    }
    const fresh = this.fresh;
    const sameAction = !fresh && athlete.act === last.act && athlete.actSeq === last.seq;
    const deltaSeconds = clampedDt;
    estimateVelocity(this, athlete, fresh, deltaSeconds);
    const yawDelta = fresh ? 0 : signedAngle(athlete.yaw - last.yaw);
    const yawLag = this.behind;
    this.turned = deltaSeconds > 1e-4 ? yawDelta / deltaSeconds : 0;
    this.spun = yawDelta;
    this.hipsTurned = yawDelta - yawLag[0];
    for (let index16 = 0; index16 < 2; index16++) {
      const value4 = index16 ? .55 : .95;
      yawLag[index16] = motionClamp(yawLag[index16] - yawDelta, -value4, value4);
      decaySpring(yawLag, this.behindV, index16, (index16 ? hipTiltResponse : hipYawResponse) * (move?.sets ? plantedTurnScale : 1), deltaSeconds);
    }
    this.hipsTurned += yawLag[0];
    const mirrorBase = hasBall ? athlete.hand > 0 : this.def.hand === "L";
    const reactions = this.life;
    updateLocomotion(this, athlete, context, deltaSeconds, hasBall, mirrorBase);
    if (!move && !sameAction && last.act !== athleteActions.None) {
      this.tail = last.move?.tail ? last.move : null;
    }
    const tailTime = last.clipT + deltaSeconds * (this.tail?.trails && last.clipT < (this.tail.out ?? 0) ? 1 + 4 * motionSmoothstep(4, 7, Math.hypot(athlete.vx, athlete.vz)) : 1);
    if (this.tail?.trail && this.gaiting) {
      this.tail = this.tail.trail;
    }
    const keepLanding = !!this.tail?.lands?.stays && tailTime < this.tail.clip.dur + .12 && Math.hypot(athlete.vx, athlete.vz) < 1.3;
    if (move || this.tail && (tailTime > this.tail.clip.dur + this.tail.tail || this.gaiting && !this.tail.trails && !keepLanding || athlete.stance || (hasBall ? !(this.tail.keeps && athlete.dribble === 0) : motion.receive + motion.contest + motion.box > .2))) {
      this.tail = null;
    }
    const tail = this.tail;
    const actionOrTail = move ?? tail;
    motion.calm = actionOrTail || motion.gait > .5 ? 0 : motion.calm + deltaSeconds;
    this.guard.step(deltaSeconds, motion, athlete, context);
    this.dribble.step(deltaSeconds, motion, athlete, context);
    reactions.step(deltaSeconds, motion, athlete, context, !actionOrTail);
    const value5 = actionOrTail ?? reactions.move;
    const value6 = move ? clipTime : tail ? tailTime : reactions.t;
    const variation = actionOrTail ? this.vary : reactions.vary;
    const mirrorMove = move ? mirrorAction(this, athlete) : tail ? last.amir : value5 ? reactions.mirror : mirrorBase;
    if (value5 && (!sameAction || value5 !== last.move)) {
      if (!sameAction || value5.steps !== this.authored) {
        this.steps = variation.steps(value5);
      }
      this.authored = value5.steps ?? null;
      this.path = variation.track(value5);
    }
    const airWeight = motionSmoothstep(.02, .12, athlete.y);
    const airborne = airWeight >= 1 || airWeight > 0 && athlete.y > last.y;
    const tape = this.tape;
    const wasOnTape = motion.tape;
    this.coming = athlete.y < last.y;
    this.falls = this.coming && deltaSeconds > 1e-4 && !fresh ? (last.y - athlete.y) / deltaSeconds : 0;
    const useSteps = !!value5?.steps && !((this.flown || airborne) && this.gaiting && motion.speed > footworkSpeedThreshold) && (!!value5.planted || this.footwork || !this.gaiting);
    const take = value5?.lands && value6 >= value5.lands.at ? value5.lands.take : value5?.take;
    const recording = take && getMotion()?.acts.get(take.id);
    if (recording) {
      const value7 = !tape.acts || value5 !== last.move || value6 < last.clipT - 1e-6 || !!value5.lands && value6 >= value5.lands.at != last.clipT >= value5.lands.at;
      const value8 = take.at(value6);
      tape.act(recording, (value8 - recording.from) * captureHz, value7 ? take.rate(value6) : deltaSeconds > 1e-4 ? (value8 - take.at(last.clipT)) / deltaSeconds : tape.rate, mirrorMove !== take.mirror, motion.pace / this.solver.d.hipsY, value7, take.wide);
      tape.stops = take === value5.lands?.take && !!value5.lands.stays;
      tape.leaps = value5.leaves !== undefined && !this.flown ? Math.max(0, value5.leaves - value6) : 1 / 0;
    } else {
      if (airborne || useSteps || this.freed > .02) {
        if (tape.on) {
          tape.reset();
        }
      } else {
        requestStride(this, athlete, deltaSeconds);
        tape.step(deltaSeconds, this.ask);
      }
    }
    motion.tape = tape.on ? 1 : 0;
    if (tape.on) {
      updateLean(this, mirrorBase ? -1 : 1);
    }
    const liftTarget = tape.on && !tape.acts ? Math.max(0, gaitPitch(motion.pace, this.style) - tape.bows) * motion.gait * motionLerp(.35, 1, motionSmoothstep(.3, .7, motion.alert)) * (1 - .55 * motion.back) * (1 - motion.stance) * (1 - .5 * motion.hype) * (1 - .3 * motion.down) : 0;
    motion.lift = approachWeight(this, motion.lift, liftTarget, 8, deltaSeconds);
    motion.own = approachWeight(this, motion.own, tape.on && !tape.acts ? motionSmoothstep(3.2, 5.6, motion.pace) * (1 - motion.stance) * (1 - motion.back) : 0, 7, deltaSeconds);
    composeAthleteBasePose(this.raw, motion, this.style, this);
    if (mirrorBase) {
      mirrorPose(this.goal, this.raw);
    } else {
      this.goal.set(this.raw);
    }
    for (let index17 = 0; index17 < 9; index17++) {
      this.nominal[index17] = this.goal[index17];
    }
    let poseTime = value6;
    if (value5?.release !== undefined) {
      if (hasBall) {
        poseTime = Math.min(value6, value5.release);
      } else {
        if (this.released < 0) {
          this.released = sameAction && last.ball ? value6 : Math.min(value6, value5.release);
        }
        const value9 = value6 - this.released;
        poseTime = value5.release + value9 - Math.max(0, value5.release - this.released) * Math.exp(-value9 / .045);
      }
    } else {
      if (value5?.strike) {
        poseTime = this.striking.step(value5.strike, value6, Math.max(0, value6 - last.clipT), athlete, context.opp, value5 !== last.move || value6 < last.clipT - 1e-6);
      }
    }
    this.poses = !this.gaiting && (this.show.active ? !this.show.playing : athlete.act === athleteActions.Emote) ? mirrorBase ? -1 : 1 : 0;
    if (value5) {
      blendAction(this, value5, value6, poseTime, mirrorMove, variation, !sameAction || value5 !== last.move, deltaSeconds);
    }
    if (value5?.along) {
      const value10 = signedAngle(Math.atan2(this.vx, this.vz) - athlete.yaw);
      const value11 = sameAction ? this.course - signedAngle(athlete.yaw - last.yaw) : 0;
      this.course = fresh ? value10 * motionSmoothstep(.3, 1.8, motion.speed) : value11 + motionClamp(signedAngle(value10 - value11), -.9, .9) * dampingFactor(18 * motionSmoothstep(.3, 1.8, motion.speed), deltaSeconds);
      this.goal[pelvisYaw] += this.course * toDegrees * (1 - motionSmoothstep(value5.along[0], value5.along[1], value6));
    }
    if (motion.tape && !move && tape.reel) {
      limitVelocity(this, deltaSeconds, wasOnTape === 0 || fresh);
    } else {
      this.tamed = false;
    }
    const tuning = releaseSprings[athlete.act];
    const transition = !sameAction || athlete.actVar !== last.actVar || value5 !== last.move || hasBall !== last.ball || mirrorMove !== last.amir || !value5 && mirrorBase !== last.mir;
    const tapeChanged = motion.tape !== wasOnTape && !fresh;
    if (tapeChanged && !transition) {
      this.omega = motion.tape ? 15 : 8.5;
    }
    if (transition) {
      this.omega = sameAction ? move || last.act !== athleteActions.None ? 24 : 11 : athlete.act !== athleteActions.None ? move?.sets && !move.rim ? motionResponse : tuning?.[0] ?? 22 : motionLerp(last.move?.rise ?? 15, 15, motionSmoothstep(.5, 3, motion.speed));
      this.bulk = move?.sets ? move.sets / this.omega : tuning && !sameAction ? tuning[1] / this.omega : 1;
    }
    if (!transition && !fresh && mirrorBase !== last.mir) {
      unwindTurns(this, deltaSeconds);
    }
    settlePose(this, fresh, (transition || tapeChanged || this.feet.began) && !fresh, !move && !motion.tape, deltaSeconds);
    applyLanding(this, athlete, deltaSeconds, fresh, value5, value6);
    this.fin[pelvisYaw] += yawLag[0] * toDegrees;
    this.fin[spineYaw] += (yawLag[1] - yawLag[0]) * toDegrees;
    if (value5?.rim) {
      applyRimSwing(this, value5.rim, value6, athlete);
    }
    const sinYaw = Math.sin(athlete.yaw);
    const cosYaw = Math.cos(athlete.yaw);
    const armWork = this.work;
    for (let index18 = 0; index18 < 2; index18++) {
      armWork[index18] += ((this.job[index18] === handFree ? move ? .2 : 0 : this.job[index18] === handReaching ? .9 * this.aim[index18 * 4 + 3] : 1) - armWork[index18]) * dampingFactor(13, deltaSeconds);
    }
    this.flow.apply(this.fin, deltaSeconds, fresh, yawDelta * toDegrees, this.ax * sinYaw + this.az * cosYaw, this.ax * cosYaw - this.az * sinYaw, athlete.y, armWork, context.time, motion.tape);
    const pose = this.fin;
    const solver = this.solver;
    const floorY = -athlete.y;
    solver.begin(deltaSeconds, fresh, yawDelta, athlete.yaw);
    this.eyes.step(clampedDt, fresh, athlete, context, motion, hasBall, this.rig.dims.H * .93, this.turned, (!hasBall || motion.prop) && reactions.eyes.on ? reactions.eyes : null);
    this.gaze.copy(this.eyes.at);
    solver.hurry = this.eyes.hurry;
    const headDelta = signedAngle(this.eyes.head[0] - athlete.yaw);
    const headYaw2 = motionClamp(headDelta, -2, 2) * (1 - .8 * motionSmoothstep(2.1, 3.05, Math.abs(headDelta)));
    this.follows = approachWeight(this, this.follows, motionClamp(headYaw2 * toDegrees * .2, -11, 11) * pose[lookWeight] * (move ? .3 : 1 - .5 * motion.stance), 6.5, deltaSeconds);
    pose[spineYaw] += this.follows;
    this.floored = athlete.act === athleteActions.Knocked || athlete.act === athleteActions.Ankles || athlete.act === athleteActions.Dive ? .4 : Math.max(0, this.floored - deltaSeconds);
    this.weight.apply(pose, deltaSeconds, fresh, athlete.y / solver.rise, athlete.yaw * toDegrees, this.floored > 0 ? 2 : 1, move ? 1.6 : 1, this.floored > 0, this.leaps > 0 ? 1 : this.lands > 0 ? this.stops : 0);
    this.jostle.step(pose, athlete, context, deltaSeconds, fresh, armWork);
    solver.torso(pose, headYaw2, this.eyes.head[1]);
    solver.floor = floorY;
    const glass = solver.glass;
    const courtSide = athlete.x < 0 ? -1 : 1;
    const boardGap = courtDimensions.boardX - athlete.x * courtSide;
    glass.on = boardGap < 1.3 && athlete.y > 0 ? motionSmoothstep(0, .1, boardGap) : 0;
    if (glass.on > 0) {
      glass.nx = courtSide * Math.cos(athlete.yaw);
      glass.nz = courtSide * Math.sin(athlete.yaw);
      glass.at = boardGap;
      glass.side = courtSide * athlete.z;
      glass.half = courtDimensions.boardHalfW;
      glass.low = courtDimensions.boardY0 - athlete.y;
      glass.high = courtDimensions.boardY1 - athlete.y;
    }
    solver.rest(floorY, deltaSeconds, fresh);
    this.jostle.settle();
    const ball = this.ball;
    ball.held = ball.help = ball.tip = false;
    ball.palm = ball.roll = -1;
    ball.w.fill(0);
    if (hasBall) {
      aimAtBoard(this, athlete, context, mirrorMove);
      aimBall(this, athlete, value5, poseTime, mirrorMove, mirrorBase);
    }
    this.ring.pull = this.ring.hang = this.ring.on[0] = this.ring.on[1] = 0;
    if (value5?.rim) {
      reachRim(this, athlete, context, value6, value5.rim, mirrorMove, hasBall);
    } else {
      this.dangles = 0;
      this.top.fill(0);
      stretchBody(this, 0, 0, 0, deltaSeconds, 60, 13);
    }
    let footMode = "stand";
    const feetFree = pose[freeWeight] > .5 || pose[freeWeight] > .02 && pose[freeWeight] > this.freed;
    this.freed = pose[freeWeight];
    if (airborne || feetFree) {
      footMode = "air";
      this.flown = true;
    } else {
      if (useSteps) {
        footMode = "script";
      } else {
        if (tape.on) {
          footMode = "tape";
        } else {
          if (this.gaiting) {
            footMode = "gait";
          }
        }
      }
    }
    poseLegs(this, athlete, deltaSeconds, footMode, value5, value6, mirrorMove, airWeight, floorY);
    for (let index19 = 0; index19 < 2; index19++) {
      solver.armPose(index19, pose);
    }
    poseHands(this, athlete, context, deltaSeconds, value5, value5?.strike ? poseTime : value6, mirrorMove, hasBall, floorY, fresh || !sameAction);
    solver.apply();
    this.rig.root.updateMatrixWorld(true);
    publishBall(this, athlete, deltaSeconds, hasBall);
    this.expression = this.faceFor(athlete, context, value5, value6, hasBall);
    this.track(athlete, context, deltaSeconds, hasBall);
    last.clipT = value6;
    last.act = athlete.act;
    last.seq = athlete.actSeq;
    last.actVar = athlete.actVar;
    last.actT = athlete.actT;
    last.ball = hasBall;
    last.mir = mirrorBase;
    last.amir = mirrorMove;
    last.move = value5;
    last.x = athlete.x;
    last.y = athlete.y;
    last.z = athlete.z;
    last.yaw = athlete.yaw;
    last.dribble = athlete.dribble;
    this.fresh = false;
  }
  track(athlete, context, dt, hasBall) {
    const relativeVelocity = this.flyV;
    const lastBall = this.flew;
    const ball = context.ball;
    if (dt > 1e-4) {
      if (hasBall || this.fresh) {
        relativeVelocity.fill(0);
      } else {
        const value4 = (ball.x - lastBall[0]) / dt - this.vx;
        const value5 = (ball.z - lastBall[2]) / dt - this.vz;
        const sine = Math.sin(athlete.yaw);
        const cosine = Math.cos(athlete.yaw);
        relativeVelocity[0] = value4 * cosine - value5 * sine;
        relativeVelocity[1] = (ball.y - lastBall[1]) / dt;
        relativeVelocity[2] = value4 * sine + value5 * cosine;
      }
      lastBall[0] = ball.x;
      lastBall[1] = ball.y;
      lastBall[2] = ball.z;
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
      for (const item26 of move.face) {
        if (time >= item26[0]) {
          result2 = item26[1];
        }
      }
      return result2;
    }
    const motion = this.m;
    if (motion.hype > .5) {
      return "grin";
    }
    if (motion.down > .5) {
      return "pain";
    }
    if (context.phase !== matchPhases.Live) {
      if (motion.menace > .5) {
        return "smug";
      }
      return "neutral";
    }
    if (motion.contest > .4 || motion.box > .5) {
      return "grit";
    }
    if (motion.tired > .7) {
      return "pain";
    }
    if (athlete.sprinting) {
      return "grit";
    }
    if (hasBall) {
      if (motion.menace > .5) {
        return "smug";
      }
      return "focus";
    }
    if (motion.defend > .5) {
      return "focus";
    }
    return "neutral";
  }
}
// Give each live, replay or preview rig its own pose and contact history.
const createAthleteAnimator = (rig, definition) => new AthleteAnimator(rig, definition);

export { createAthleteAnimator }
