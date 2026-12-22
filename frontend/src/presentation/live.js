// Shader rehearsal and live presentation controller. See issues 091, 094.

import { AthleteModelPool } from '../athletes/pool.js'
import { createMatchCamera } from './camera.js'
import { athleteActions, athleteCount, attackSign, ballModes, ballRadius, courtDimensions, gravityMetersPerSecondSquared, matchPhases, neutralCommand, teamOf } from '../catalog/rules.js'
import { FocusTracker, copyOpponent, createOpponent, createProximity, updateProximity } from './focus.js'
import { Color, Quaternion, Vector3 } from 'three'
import { teamLabels, teamPalette } from './teams.js'
import { HighlightDirector, replayPace } from './replay.js'
import { AnimationBeatBuffer } from '../animation/beats.js'
import { prepareSceneShaders, resetPostEffects, retainPrograms, warmUpScene } from './warmup.js'
import { loadMotion } from '../motion/load.js'
import { createBasketball } from './ball.js'
import { createMatchEffects } from './effects.js'
import { updateCrowdSigns } from '../render/geometry.js'
import { createLocalSession } from '../match/session.js'
import { copyState } from '../match/state.js'
import { getCrew, specialKinds } from '../catalog/lookups.js'
import { clamp, damp, lengthXZ, saturate, smoothstep } from '../match/math.js'
import { specialActive } from '../match/context.js'
import { alleyOops, dunks, jumpShots, layups } from '../catalog/moves.js'
import { cameraStep } from '../input/bindings.js'
import { sharedSceneUniforms } from '../render/graphics.js'

// Request five seconds of simulated play on the first rehearsal, yielding after 24 ms slices and checking a 2,500 ms deadline before each step.
const rehearsalBudget = {
  seconds: 5,
  slice: 24,
  most: 2500
};
// Once the first view finishes rehearsal, later builds pass zero seconds so they still initialize and reset the rehearsal state.
let rehearsed = false;
const previewFramesPerSecond = 26;
const noEvents = [];
// Prepare six cached or newly built players, the ball and effects, then pose the selected live or recorded state and publish the visible ball, scores, shot clock and pace before updating and drawing the court.
class LiveScene {
  constructor(graphics, world, config, settings, modelPool = new AthleteModelPool()) {
    this.gfx = graphics;
    this.world = world;
    this.cfg = config;
    this.settings = settings;
    this.green = modelPool;
    this.cam = createMatchCamera(graphics.aspect);
    this.view = undefined;
    this.tapeView = undefined;
    this.ctx = {
      dt: 0,
      time: 0,
      ball: {
        x: 0,
        y: 1,
        z: 0,
        mode: ballModes.Dead,
        owner: -1,
        to: -1,
        from: -1
      },
      hoopX: courtDimensions.hoopX,
      phase: matchPhases.Intro,
      teamHasBall: false,
      opp: createOpponent(),
      contest: 0,
      mood: "neutral",
      lights: 0,
      crowd: createProximity()
    };
  }
  view;
  localAthletes = [];
  cam;
  ballPos = new Vector3(0, 1, 0);
  tally = {
    lightsOut: [0, 0],
    bestRun: [0, 0]
  };
  athletes = [];
  vfx;
  ball;
  ballQuat = new Quaternion();
  ballVel = new Vector3();
  ballErr = new Vector3();
  errT = 1;
  errFor = 1;
  ballKey = "";
  light = teamPalette(false).map(item26 => new Color(item26));
  ctx;
  desk = new HighlightDirector();
  tapeView;
  tapeEvents = [];
  play = null;
  preview = null;
  owed = 0;
  reel = [];
  mate = {
    id: 0,
    x: 0,
    z: 0,
    dist: 1 / 0
  };
  buzz = new FocusTracker();
  beats = new AnimationBeatBuffer();
  cut = 0;
  show = 0;
  then = 0;
  lit = [1.25, 1.25];
  cine = null;
  replays = true;
  v = new Vector3();
  axis = new Vector3();
  dq = new Quaternion();
  get camera() {
    return this.cam.camera;
  }
  get replaying() {
    return this.play !== null;
  }
  get replay() {
    return this.play !== null;
  }
  get replayIn() {
    const {
      next: nextHighlight,
      tape
    } = this.desk;
    if (nextHighlight) {
      return Math.max(0, nextHighlight.at - tape.now);
    }
    return -1;
  }
  async build(progress, duringCompile) {
    const {
      scene
    } = this.world;
    const {
      detail
    } = this.gfx.spec;
    this.world.apply();
    prepareSceneShaders(this.gfx, scene, this.camera);
    this.green.hurry(this.cfg.athletes, detail);
    for (let index16 = 0; index16 < athleteCount; index16++) {
      const value4 = await this.green.take(this.cfg.athletes[index16], detail);
      value4.anim.reset();
      value4.double.anim.reset();
      this.athletes.push(value4);
      scene.add(value4.model.root);
      progress((index16 + 1) / athleteCount * .7);
      await nextSceneFrame();
    }
    await loadMotion(24).catch(() => {});
    this.ball = createBasketball();
    scene.add(this.ball.root);
    this.vfx = createMatchEffects(scene, this.vfxOptions());
    if (!this.vfx.root.parent) {
      scene.add(this.vfx.root);
    }
    this.applySettings(this.settings);
    if (this.world.court) {
      updateCrowdSigns(this.world.court.root, this.cfg.athletes, this.cfg.seed);
    }
    progress(.8);
    await nextSceneFrame();
    await warmUpScene(this.gfx, scene, this.camera, () => this.world.render(this.camera, true), async () => {
      await this.rehearse(rehearsed ? 0 : rehearsalBudget.seconds);
      rehearsed = true;
      progress(.9);
      await duringCompile?.();
    });
    if (detail > 1) {
      retainPrograms(this.gfx);
    }
    progress(1);
  }
  async rehearse(duration) {
    const rehearsalSession = createLocalSession({
      ...this.cfg,
      seed: 11,
      slots: [],
      rules: {
        ...this.cfg.rules,
        practice: false
      }
    }, []);
    const scratchEffects = {
      ...this.gfx.fx
    };
    const stepSeconds = 1 / 60;
    const readNeutralInput = () => neutralCommand;
    const {
      cam: liveCamera
    } = this;
    for (let index16 = 0; index16 < 200 && rehearsalSession.view.phase === matchPhases.Intro; index16++) {
      rehearsalSession.advance(1, readNeutralInput);
    }
    this.view = rehearsalSession.view;
    this.cam = createMatchCamera(this.gfx.aspect);
    this.cam.mode = this.settings.camera;
    let yieldAtMs = performance.now() + rehearsalBudget.slice;
    const deadlineMs = performance.now() + rehearsalBudget.most;
    for (let index17 = 0; index17 < duration && performance.now() < deadlineMs; index17 += stepSeconds) {
      const value4 = rehearsalSession.advance(stepSeconds, readNeutralInput);
      this.desk.push(stepSeconds, rehearsalSession.view, value4, true);
      this.pose(stepSeconds, rehearsalSession.view);
      this.act(stepSeconds, value4, scratchEffects);
      if (!(performance.now() < yieldAtMs)) {
        await nextSceneFrame();
        yieldAtMs = performance.now() + rehearsalBudget.slice;
      }
    }
    this.vfx.reset();
    this.desk.clear();
    this.beats.reset();
    for (const athlete of this.athletes) {
      athlete.anim.reset();
    }
    this.buzz = new FocusTracker();
    this.ballKey = "";
    this.ballPos.set(0, 1, 0);
    this.ballQuat.identity();
    this.ballVel.set(0, 0, 0);
    this.ctx.time = 0;
    this.lit.fill(1.25);
    this.cam = liveCamera;
    liveCamera.resize(this.gfx.aspect);
    this.applySettings(this.settings);
  }
  begin(view, localAthletes) {
    this.view = view;
    this.tapeView = copyState(view);
    this.setLocal(localAthletes);
    const courtFacts = this.world.facts;
    courtFacts.names = [0, 1].map(item26 => this.crewName(item26));
    courtFacts.colors = [`#${this.light[0].getHexString()}`, `#${this.light[1].getHexString()}`];
    this.world.setDark(false, undefined, true);
    this.world.court?.glass?.("whole");
    this.pose(0, view);
    this.ballErr.set(0, 0, 0);
    const landmark = this.world.court?.landmark;
    if (landmark) {
      this.cam.landmark.copy(landmark);
    }
    this.cam.snap(this);
  }
  reset(config, view, localAthletes) {
    this.cfg = config;
    this.play = this.preview = null;
    this.desk.clear();
    this.tally.lightsOut = [0, 0];
    this.tally.bestRun = [0, 0];
    this.cine = null;
    this.cam.setCinematic(null);
    for (const athlete of this.athletes) {
      athlete.anim.reset();
    }
    this.world.court?.onEvent({
      type: "tip",
      tick: view.tick,
      key: "again",
      a: -1,
      b: -1,
      x: 0,
      y: 0,
      z: 0,
      v: 0,
      k: 0
    });
    this.begin(view, localAthletes);
  }
  crewName(team) {
    const firstCrewId = this.cfg.athletes[team * 3].crew;
    return this.cfg.athletes.slice(team * 3, team * 3 + 3).every(item26 => item26.crew === firstCrewId) && getCrew(firstCrewId)?.name || teamLabels(this.settings.colorblind)[team];
  }
  setLocal(athleteIds) {
    this.localAthletes.length = 0;
    for (const athleteId of athleteIds) {
      this.localAthletes.push(athleteId);
    }
  }
  vfxOptions() {
    const settings = this.settings;
    return {
      flash: settings.reduceFlashing ? 0 : 1,
      shake: settings.shake,
      density: this.gfx.spec.density,
      shotMeter: settings.shotMeter
    };
  }
  applySettings(settings) {
    this.settings = settings;
    this.replays = settings.replays !== false;
    teamPalette(settings.colorblind).forEach((item26, index16) => this.light[index16].set(item26));
    if (this.cam.mode !== settings.camera || this.cam.distance !== settings.cameraDistance) {
      this.show = 1.6;
    }
    this.cam.mode = settings.camera;
    this.cam.distance = settings.cameraDistance;
    if (this.vfx) {
      this.vfx.opts = this.vfxOptions();
    }
    this.athletes.forEach((item26, index16) => item26.model.setTeamLight(this.light[teamOf(index16)], this.lit[teamOf(index16)]));
  }
  resize(aspect) {
    this.cam.resize(aspect);
  }
  teamLight(team) {
    return this.light[team === 1 ? 1 : 0];
  }
  bone(athleteId, name, target) {
    const bone = this.athletes[athleteId]?.model.rig.bones[name];
    if (bone) {
      return target.setFromMatrixPosition(bone.matrixWorld);
    }
    return target.set(0, 0, 0);
  }
  project(world, screen) {
    const camera = this.camera;
    this.v.copy(world).applyMatrix4(camera.matrixWorldInverse);
    const beyondNearPlane = this.v.z < -camera.near;
    this.v.applyMatrix4(camera.projectionMatrix);
    screen.x = (this.v.x * .5 + .5) * window.innerWidth;
    screen.y = (.5 - this.v.y * .5) * window.innerHeight;
    return beyondNearPlane;
  }
  frame(dt, time, liveState, events, allowHighlights) {
    let displayState = liveState;
    let displayEvents = events;
    if (this.play) {
      const play = this.play;
      const value4 = play.t;
      play.pace = replayPace(play.t - play.story.moment);
      play.t += dt * play.pace;
      if (play.t >= play.end) {
        this.stopReplay();
      } else {
        play.tape.sample(play.t, this.tapeView);
        displayEvents = play.tape.between(value4, play.t, this.tapeEvents);
        displayState = this.tapeView;
      }
    } else if (dt > 0) {
      if (this.desk.push(dt, liveState, this.replays ? events : noEvents, allowHighlights && !this.cfg.rules.practice), !events.length && this.startReplay()) {
        displayState = this.tapeView;
      } else {
        const soon = this.desk.soon;
        this.owed = Math.min(1.2, this.owed + dt * previewFramesPerSecond);
        if (soon) {
          this.prepare(soon, this.desk.tapeOf(soon), false);
        }
      }
    }
    this.view = displayState;
    this.direct(displayState);
    const playbackRate = this.play?.pace ?? (displayState.slow || 1);
    this.pose(dt * playbackRate, displayState);
    const effects = this.gfx.fx;
    for (const displayEvent of displayEvents) {
      this.world.onEvent(displayEvent);
      this.excite(displayEvent, displayState);
    }
    const previewDeltaSeconds = clamp(time - this.then, 0, .1);
    this.then = time;
    this.show = Math.max(0, this.show - previewDeltaSeconds);
    this.act(dt, displayEvents, effects, dt > 0 || this.show === 0 || this.cine ? dt : previewDeltaSeconds);
    this.cut = Math.max(0, this.cut - dt * 5);
    effects.fade = Math.max(effects.fade, this.cut * this.cut);
    if (this.play) {
      effects.bars = Math.max(effects.bars, .075);
    }
    const courtFacts = this.world.facts;
    courtFacts.ball.x = this.ballPos.x;
    courtFacts.ball.y = this.ballPos.y;
    courtFacts.ball.z = this.ballPos.z;
    courtFacts.score[0] = displayState.score[0];
    courtFacts.score[1] = displayState.score[1];
    courtFacts.shotClock = displayState.shotClock;
    courtFacts.pace = playbackRate;
    this.world.setDark(displayState.lightsTeam >= 0, displayState.lightsTeam >= 0 ? this.light[displayState.lightsTeam] : undefined);
    this.world.update(dt, time, this.camera, this.tension(displayState));
    this.world.render(this.camera);
    return displayEvents;
  }
  act(dt, events, effects, cameraDt = dt) {
    resetPostEffects(effects);
    for (const event of events) {
      this.vfx.onEvent(event, this);
      this.cam.onEvent(event, this);
      this.buzz.note(event, this.ctx.time);
    }
    for (const item26 of this.beats.list) {
      this.vfx.onBeat(item26, this);
    }
    this.vfx.update(dt, this, effects);
    this.cam.update(cameraDt, this, this.vfx.kick);
  }
  tension(state) {
    const scoreProgress = saturate(Math.max(state.score[0], state.score[1]) / this.cfg.rules.target);
    const scoreCloseness = saturate(1 - Math.abs(state.score[0] - state.score[1]) / 6);
    let tension = .16 + scoreProgress * .14 + scoreProgress * scoreCloseness * .2;
    const ownerIndex = state.ball.owner;
    if (ownerIndex >= 0) {
      const point = state.athletes[ownerIndex];
      tension += .16 * saturate(1 - lengthXZ(attackSign(teamOf(ownerIndex)) * courtDimensions.hoopX - point.x, point.z) / 7) + .05 * Math.min(4, point.chain) + .07 * clamp(point.chain - 4, 0, 3);
    }
    if (specialActive(state)) {
      tension += .22;
    }
    if (state.phase === matchPhases.GameOver) {
      return .85;
    }
    return tension;
  }
  excite(event, state) {
    switch (event.type) {
      case "dunk":
        this.world.cheer(.62 + .09 * (dunks[event.k]?.tier ?? 1));
        break;
      case "oop":
      case "poster":
        this.world.cheer(1);
        break;
      case "block":
        this.world.cheer(event.k === 1 ? 1 : .72 + .2 * event.v);
        break;
      case "ankles":
        this.world.cheer(.9);
        break;
      case "trick":
        {
          const {
            chain
          } = state.athletes[event.a];
          if (chain > 4) {
            this.world.cheer(Math.min(1, .12 + .12 * chain));
          }
          break;
        }
      case "steal":
      case "intercept":
        this.world.cheer(.6);
        break;
      case "score":
        this.world.cheer(event.v >= 2 ? .72 : .55);
        break;
      case "lightsOut":
      case "special":
        this.world.cheer(1);
        break;
      case "lightsOn":
        this.world.cheer(event.v > 0 ? .95 : .4);
        break;
      case "specialEnd":
        this.world.cheer(event.a >= 0 ? .95 : .35);
        break;
      case "win":
        this.world.cheer(1);
        break;
    }
    if (!this.play) {
      if (event.type === "lightsOut" || event.type === "special") {
        this.tally.lightsOut[event.k === 1 ? 1 : 0]++;
      }
      for (const item26 of [0, 1]) {
        this.tally.bestRun[item26] = Math.max(this.tally.bestRun[item26], state.run[item26]);
      }
    }
  }
  startReplay() {
    const selection = this.desk.start();
    if (!selection) {
      return false;
    }
    const {
      story: highlight,
      tape: sourceTape
    } = selection;
    const {
      from: startTime,
      script: cameraScript
    } = this.prepare(highlight, sourceTape, true);
    this.preview = null;
    this.play = {
      t: startTime,
      end: Math.min(sourceTape.now, highlight.moment + highlight.after),
      pace: 1,
      story: highlight,
      tape: sourceTape,
      script: cameraScript
    };
    sourceTape.sample(startTime, this.tapeView);
    this.cut = 1;
    this.world.court?.glass?.("before");
    for (const athlete of this.athletes) {
      athlete.anim.reset();
    }
    this.beats.reset();
    this.ballKey = "";
    return true;
  }
  skipReplay() {
    if (this.play) {
      this.stopReplay();
    }
  }
  stopReplay() {
    this.play = null;
    this.world.court?.glass?.("after");
    this.cut = 1;
    for (const athlete of this.athletes) {
      athlete.anim.reset();
    }
    this.beats.reset();
    this.ballKey = "";
  }
  prepare(story, tape, immediate) {
    const {
      star: starId,
      moment: momentTime,
      other: otherId
    } = story;
    const {
      rig: previewRig,
      anim: previewAnimator
    } = this.athletes[starId].double;
    const {
      head: headBone2,
      chest: chestBone2
    } = previewRig.bones;
    const {
      ctx: animationContext
    } = this;
    let preview = this.preview;
    if (!preview || preview.star !== starId || preview.moment !== momentTime || immediate && preview.from < tape.start - cameraStep) {
      const maxValue = Math.max(tape.start, momentTime - story.before);
      preview = this.preview = {
        star: starId,
        moment: momentTime,
        from: maxValue,
        t: maxValue,
        was: maxValue,
        time: animationContext.time,
        buzz: new FocusTracker(),
        script: {
          states: [],
          head: [],
          face: [],
          moment: 0,
          other: otherId,
          pair: story.what === "ankles"
        }
      };
      previewAnimator.reset();
    }
    const {
      script: cameraScript
    } = preview;
    const availableEnd = Math.min(tape.now, momentTime + story.after);
    const stepsPerSample = Math.round(cameraStep * 60);
    const {
      time: savedTime
    } = animationContext;
    for (; preview.t < availableEnd;) {
      const matches = preview.t < momentTime - .9;
      const owed = matches ? .25 : 1;
      const length = cameraScript.states.length;
      if (!immediate && this.owed < owed) {
        break;
      }
      this.owed -= owed;
      const state = this.reel[length] = copyState(this.tapeView, this.reel[length]);
      const point = state.athletes[starId];
      const value4 = preview.t - preview.was;
      tape.sample(preview.t, state);
      preview.time += value4;
      for (const item26 of tape.between(preview.was, preview.t, this.tapeEvents)) {
        preview.buzz.note(item26, preview.time);
      }
      if (!matches) {
        this.around(state, starId, value4);
        animationContext.time = preview.time;
        preview.buzz.tell(animationContext, starId, preview.time);
        previewAnimator.update(point, animationContext);
        previewRig.root.updateMatrixWorld(true);
      }
      if (preview.t < momentTime) {
        cameraScript.moment++;
      }
      cameraScript.states.push(state);
      cameraScript.head.push(matches ? new Vector3(point.x, point.y + .88 * this.cfg.athletes[starId].body.height, point.z) : new Vector3().setFromMatrixPosition(headBone2.matrixWorld));
      cameraScript.face.push(matches ? new Vector3(Math.sin(point.yaw), 0, Math.cos(point.yaw)) : new Vector3().setFromMatrixColumn(headBone2.matrixWorld, 2).multiplyScalar(.6).addScaledVector(this.v.setFromMatrixColumn(chestBone2.matrixWorld, 2), .4));
      preview.was = preview.t;
      for (let index16 = 0; index16 < stepsPerSample; index16++) {
        preview.t += replayPace(preview.t - momentTime) / 60;
      }
    }
    animationContext.time = savedTime;
    return preview;
  }
  direct(state) {
    const cinematicMode = this.play ? "replay" : state.phase === matchPhases.Intro ? "intro" : state.phase === matchPhases.GameOver && !this.desk.next && state.phaseT > 1.2 ? "win" : null;
    if (cinematicMode === this.cine) {
      return;
    }
    const previousMode = this.cine;
    this.cine = cinematicMode;
    this.cam.setCinematic(cinematicMode, cinematicMode === "replay" ? this.play.story.star : cinematicMode === "win" ? state.scorer : undefined, cinematicMode === "replay" ? this.play.script : undefined);
    if (previousMode === "replay" && cinematicMode === null) {
      this.cam.snap(this);
    }
  }
  around(state, athleteIndex, dt) {
    const animationContext = this.ctx;
    const ball = state.ball;
    const athlete = state.athletes[athleteIndex];
    const teamIndex = teamOf(athleteIndex);
    animationContext.dt = dt;
    animationContext.phase = state.phase;
    animationContext.ball.x = ball.x;
    animationContext.ball.y = ball.y;
    animationContext.ball.z = ball.z;
    animationContext.ball.mode = ball.mode;
    animationContext.ball.owner = ball.owner;
    animationContext.ball.to = ball.to;
    animationContext.ball.from = ball.from;
    animationContext.hoopX = attackSign(teamIndex) * courtDimensions.hoopX;
    animationContext.teamHasBall = ball.owner >= 0 ? teamOf(ball.owner) === teamIndex : state.poss === teamIndex;
    animationContext.lights = state.lightsTeam < 0 ? 0 : state.lightsTeam === teamIndex ? 1 : -1;
    const isCelebrationPhase = state.phase === matchPhases.Scored || state.phase === matchPhases.GameOver;
    const teamWonOrScored = state.phase === matchPhases.GameOver ? state.winner === teamIndex : state.scorer >= 0 && teamOf(state.scorer) === teamIndex;
    animationContext.mood = isCelebrationPhase ? teamWonOrScored ? "hype" : "down" : "neutral";
    animationContext.opp.dist = 1 / 0;
    animationContext.contest = 0;
    for (let index16 = teamIndex ? 0 : 3, index17 = 0; index17 < 3; index17++, index16++) {
      const point = state.athletes[index16];
      const value4 = lengthXZ(point.x - athlete.x, point.z - athlete.z);
      if (value4 < animationContext.opp.dist) {
        copyOpponent(animationContext.opp, point, value4, ball.mode === ballModes.Held && ball.owner === index16);
      }
      if (value4 < 2.6 && hasBallNotReleased(point.act, point.actVar, point.actT)) {
        animationContext.contest = Math.max(animationContext.contest, saturate(1.35 - value4 / 2));
      }
    }
    const nearestTeammate = this.mate;
    nearestTeammate.dist = 1 / 0;
    for (let index18 = teamIndex ? 3 : 0, index19 = 0; index19 < 3; index19++, index18++) {
      const point2 = state.athletes[index18];
      const value5 = index18 === athleteIndex ? 1 / 0 : lengthXZ(point2.x - athlete.x, point2.z - athlete.z);
      if (value5 < nearestTeammate.dist) {
        nearestTeammate.id = index18;
        nearestTeammate.x = point2.x;
        nearestTeammate.z = point2.z;
        nearestTeammate.dist = value5;
      }
    }
    animationContext.mate = nearestTeammate.dist < 1 / 0 ? nearestTeammate : undefined;
    updateProximity(animationContext.crowd, state.athletes, athleteIndex);
  }
  pose(dt, state) {
    const animationContext = this.ctx;
    const ball = state.ball;
    animationContext.time += dt;
    let refreshTeamLights = false;
    for (let index16 = 0; index16 < 2; index16++) {
      const value4 = damp(this.lit[index16], state.lightsTeam >= 0 ? 2.1 : state.powTeam === index16 && state.powKind !== specialKinds.Freeze ? 2.8 : 1.25, 6, dt);
      refreshTeamLights ||= Math.abs(value4 - this.lit[index16]) > .002;
      this.lit[index16] = value4;
    }
    this.beats.clear();
    for (let index17 = 0; index17 < athleteCount; index17++) {
      const point = state.athletes[index17];
      const value5 = teamOf(index17);
      const {
        model,
        anim
      } = this.athletes[index17];
      this.around(state, index17, dt);
      this.buzz.tell(animationContext, index17, animationContext.time);
      const value6 = this.cine === "win" && value5 === state.winner;
      const point2 = this.camera.position;
      if (value6) {
        animationContext.ball.x = point2.x;
        animationContext.ball.y = point2.y;
        animationContext.ball.z = point2.z;
        animationContext.ball.mode = ballModes.Loose;
      }
      anim.update(point, animationContext);
      model.root.updateMatrixWorld(true);
      if (dt > 0) {
        this.beats.note(point, anim.contacts, this.v.setFromMatrixPosition(model.rig.bones.hips.matrixWorld), state.time);
      }
      model.setExpression(anim.expression);
      if (value6) {
        this.cam.faces[index17].setFromMatrixColumn(model.rig.bones.head.matrixWorld, 2).normalize();
      }
      const value7 = lengthXZ(ball.x - point.x, ball.z - point.z) > .7 || ball.y - point.y > 2.4;
      model.setGaze(value6 ? point2 : ball.mode !== ballModes.Dead && value7 ? this.ballPos : null);
      if (refreshTeamLights) {
        model.setTeamLight(this.light[value5], this.lit[value5]);
      }
      model.update(dt);
    }
    this.placeBall(dt, state);
  }
  placeBall(dt, state) {
    const ball = state.ball;
    const isHeld = ball.mode === ballModes.Held && ball.owner >= 0;
    const holderAnimation = isHeld ? this.athletes[ball.owner].anim : null;
    const targetPosition = this.v;
    if (holderAnimation) {
      targetPosition.copy(holderAnimation.ballPos);
    } else {
      targetPosition.set(ball.x, ball.y, ball.z);
    }
    const attachmentKey = isHeld ? `h${ball.owner}` : `f${ball.mode === ballModes.Dead ? 1 : 0}`;
    if (attachmentKey !== this.ballKey) {
      this.ballErr.subVectors(this.ballPos, targetPosition).addScaledVector(isHeld ? this.ballVel : this.flight.set(ball.vx, ball.vy, ball.vz), dt);
      if (!this.ballKey || this.ballErr.length() > 3.2) {
        this.ballErr.set(0, 0, 0);
      }
      this.errT = 0;
      this.errFor = isHeld ? .13 : this.timeOn(state);
      this.ballKey = attachmentKey;
    } else {
      this.errT += dt;
    }
    if (this.errT < this.errFor) {
      targetPosition.addScaledVector(this.ballErr, 1 - smoothstep(0, this.errFor, this.errT));
    }
    targetPosition.y = Math.max(targetPosition.y, ballRadius);
    if (dt > 0) {
      this.ballVel.subVectors(targetPosition, this.ballPos).divideScalar(dt);
    }
    if (this.ballVel.lengthSq() > 1600) {
      this.ballVel.set(ball.vx, ball.vy, ball.vz);
    }
    this.ballPos.copy(targetPosition);
    if (holderAnimation) {
      this.ballQuat.slerp(holderAnimation.ballQuat, 1 - Math.exp(-dt * 30));
    } else {
      const value4 = lengthXZ(ball.vx, ball.vz);
      if (value4 > .05) {
        this.axis.set(ball.vz / value4, 0, -ball.vx / value4);
        const value5 = ball.mode === ballModes.Shot ? -11 : ball.mode === ballModes.Pass ? -7 : clamp(value4 / ballRadius, 0, 26);
        this.ballQuat.premultiply(this.dq.setFromAxisAngle(this.axis, value5 * dt)).normalize();
      }
    }
    const lightsOut = state.lightsTeam >= 0;
    const fireActiveOnBall = !lightsOut && state.powTeam >= 0 && state.powKind === specialKinds.Fire && this.burning(state);
    this.fire = damp(this.fire, fireActiveOnBall ? .85 : 0, fireActiveOnBall ? 6 : 9, dt);
    this.ball.update(dt, {
      pos: this.ballPos,
      quat: this.ballQuat,
      vel: this.ballVel,
      held: isHeld,
      lights: lightsOut ? this.world.dark : Math.max(this.world.dark, this.fire),
      color: lightsOut ? this.light[state.lightsTeam] : this.fire > .01 && state.powTeam >= 0 ? this.light[state.powTeam] : this.fire > .01 ? this.light[teamOf(Math.max(0, state.ball.last))] : undefined
    });
  }
  flight = new Vector3();
  fire = 0;
  burning(state) {
    const ball = state.ball;
    const ownerOrSender = ball.mode === ballModes.Held ? ball.owner : ball.mode === ballModes.Pass || ball.mode === ballModes.Shot || ball.mode === ballModes.Scored ? ball.from : -1;
    return ownerOrSender >= 0 && teamOf(ownerOrSender) === state.powTeam;
  }
  timeOn(state) {
    const ball = state.ball;
    if (ball.mode === ballModes.Pass && ball.to >= 0) {
      const point = state.athletes[ball.to];
      return clamp(.75 * lengthXZ(point.x - ball.x, point.z - ball.z) / Math.max(4, lengthXZ(ball.vx, ball.vz)), .08, .32);
    }
    const rimHeightDiscriminant = ball.vy * ball.vy + 2 * gravityMetersPerSecondSquared * (ball.y - courtDimensions.rimY);
    if (ball.mode === ballModes.Shot) {
      return clamp(.75 * ((ball.vy + Math.sqrt(Math.max(0, rimHeightDiscriminant))) / gravityMetersPerSecondSquared), .08, .5);
    }
    if (ball.mode === ballModes.Loose) {
      return .2;
    }
    return .1;
  }
  dispose() {
    this.cam.setCinematic(null);
    for (const item26 of this.athletes.splice(0)) {
      this.green.give(item26);
    }
    if (this.gfx.spec.detail < 2) {
      this.green.clear();
    }
    this.ball?.root.removeFromParent();
    this.ball?.dispose();
    this.vfx?.root.removeFromParent();
    this.vfx?.dispose();
    sharedSceneUniforms.uLightsOut.value = 0;
  }
}
// Let nearby opponents affect the contest pose until 0.1 s after automatic shot or layup release, until dunk or alley-oop contact, or for the first 0.24 s of a pump fake.
function hasBallNotReleased(action, variation, time) {
  switch (action) {
    case athleteActions.Shot:
      return time < (jumpShots[variation]?.auto ?? .7) + .1;
    case athleteActions.Layup:
      return time < (layups[variation]?.release ?? .5) + .1;
    case athleteActions.Dunk:
      return time < (dunks[variation]?.contact ?? .6);
    case athleteActions.Oop:
      return time < (alleyOops[variation]?.contact ?? .5);
    case athleteActions.Pump:
      return time < .24;
    default:
      return false;
  }
}
// Yield to the next animation frame after each player, after setting up the ball and effects, and whenever rehearsal exhausts its time slice.
const nextSceneFrame = () => new Promise(callback => requestAnimationFrame(() => callback()));

export { LiveScene }
