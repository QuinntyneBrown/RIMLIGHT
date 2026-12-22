// Shader rehearsal and live presentation controller. See issues 091, 094.

import { AthleteModelPool } from '../athletes/pool.js'
import { createMatchCamera } from './camera.js'
import { athleteActions, athleteCount, attackSign, ballModes, ballRadius, courtDimensions, gravityMetersPerSecondSquared, matchPhases, neutralCommand, teamOf } from '../catalog/rules.js'
import { FocusTracker, copyOpponent, createOpponent, createProximity, updateProximity } from './focus.js'
import { Color, Quaternion, Vector3 } from 'three'
import { teamLabels, teamPalette } from './teams.js'
import { HighlightDirector, replayPace } from './replay.js'
import { AnimationBeatBuffer } from '../animation/contacts.js'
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

const rehearsalBudget = {
  seconds: 5,
  slice: 24,
  most: 2500
};
let rehearsed = false;
const previewFramesPerSecond = 26;
const noEvents = [];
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
  light = teamPalette(false).map(item29 => new Color(item29));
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
      next,
      tape
    } = this.desk;
    if (next) {
      return Math.max(0, next.at - tape.now);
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
    const localSession = createLocalSession({
      ...this.cfg,
      seed: 11,
      slots: [],
      rules: {
        ...this.cfg.rules,
        practice: false
      }
    }, []);
    const options2 = {
      ...this.gfx.fx
    };
    const ratio = 1 / 60;
    const apply3 = () => neutralCommand;
    const {
      cam
    } = this;
    for (let index16 = 0; index16 < 200 && localSession.view.phase === matchPhases.Intro; index16++) {
      localSession.advance(1, apply3);
    }
    this.view = localSession.view;
    this.cam = createMatchCamera(this.gfx.aspect);
    this.cam.mode = this.settings.camera;
    let result2 = performance.now() + rehearsalBudget.slice;
    const value4 = performance.now() + rehearsalBudget.most;
    for (let index17 = 0; index17 < duration && performance.now() < value4; index17 += ratio) {
      const value5 = localSession.advance(ratio, apply3);
      this.desk.push(ratio, localSession.view, value5, true);
      this.pose(ratio, localSession.view);
      this.act(ratio, value5, options2);
      if (!(performance.now() < result2)) {
        await nextSceneFrame();
        result2 = performance.now() + rehearsalBudget.slice;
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
    this.cam = cam;
    cam.resize(this.gfx.aspect);
    this.applySettings(this.settings);
  }
  begin(view, localAthletes) {
    this.view = view;
    this.tapeView = copyState(view);
    this.setLocal(localAthletes);
    const facts = this.world.facts;
    facts.names = [0, 1].map(item29 => this.crewName(item29));
    facts.colors = [`#${this.light[0].getHexString()}`, `#${this.light[1].getHexString()}`];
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
    const crew = this.cfg.athletes[team * 3].crew;
    return this.cfg.athletes.slice(team * 3, team * 3 + 3).every(item29 => item29.crew === crew) && getCrew(crew)?.name || teamLabels(this.settings.colorblind)[team];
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
    teamPalette(settings.colorblind).forEach((item29, index16) => this.light[index16].set(item29));
    if (this.cam.mode !== settings.camera || this.cam.distance !== settings.cameraDistance) {
      this.show = 1.6;
    }
    this.cam.mode = settings.camera;
    this.cam.distance = settings.cameraDistance;
    if (this.vfx) {
      this.vfx.opts = this.vfxOptions();
    }
    this.athletes.forEach((item29, index16) => item29.model.setTeamLight(this.light[teamOf(index16)], this.lit[teamOf(index16)]));
  }
  resize(aspect) {
    this.cam.resize(aspect);
  }
  teamLight(team) {
    return this.light[team === 1 ? 1 : 0];
  }
  bone(athleteId, name, target) {
    const object = this.athletes[athleteId]?.model.rig.bones[name];
    if (object) {
      return target.setFromMatrixPosition(object.matrixWorld);
    }
    return target.set(0, 0, 0);
  }
  project(world, screen) {
    const camera = this.camera;
    this.v.copy(world).applyMatrix4(camera.matrixWorldInverse);
    const matches = this.v.z < -camera.near;
    this.v.applyMatrix4(camera.projectionMatrix);
    screen.x = (this.v.x * .5 + .5) * window.innerWidth;
    screen.y = (.5 - this.v.y * .5) * window.innerHeight;
    return matches;
  }
  frame(dt, time, liveState, events, allowHighlights) {
    let view = liveState;
    let events2 = events;
    if (this.play) {
      const play = this.play;
      const value4 = play.t;
      play.pace = replayPace(play.t - play.story.moment);
      play.t += dt * play.pace;
      if (play.t >= play.end) {
        this.stopReplay();
      } else {
        play.tape.sample(play.t, this.tapeView);
        events2 = play.tape.between(value4, play.t, this.tapeEvents);
        view = this.tapeView;
      }
    } else if (dt > 0) {
      if (this.desk.push(dt, liveState, this.replays ? events : noEvents, allowHighlights && !this.cfg.rules.practice), !events.length && this.startReplay()) {
        view = this.tapeView;
      } else {
        const soon = this.desk.soon;
        this.owed = Math.min(1.2, this.owed + dt * previewFramesPerSecond);
        if (soon) {
          this.prepare(soon, this.desk.tapeOf(soon), false);
        }
      }
    }
    this.view = view;
    this.direct(view);
    const value5 = this.play?.pace ?? (view.slow || 1);
    this.pose(dt * value5, view);
    const fx = this.gfx.fx;
    for (const item29 of events2) {
      this.world.onEvent(item29);
      this.excite(item29, view);
    }
    const value6 = clamp(time - this.then, 0, .1);
    this.then = time;
    this.show = Math.max(0, this.show - value6);
    this.act(dt, events2, fx, dt > 0 || this.show === 0 || this.cine ? dt : value6);
    this.cut = Math.max(0, this.cut - dt * 5);
    fx.fade = Math.max(fx.fade, this.cut * this.cut);
    if (this.play) {
      fx.bars = Math.max(fx.bars, .075);
    }
    const facts = this.world.facts;
    facts.ball.x = this.ballPos.x;
    facts.ball.y = this.ballPos.y;
    facts.ball.z = this.ballPos.z;
    facts.score[0] = view.score[0];
    facts.score[1] = view.score[1];
    facts.shotClock = view.shotClock;
    facts.pace = value5;
    this.world.setDark(view.lightsTeam >= 0, view.lightsTeam >= 0 ? this.light[view.lightsTeam] : undefined);
    this.world.update(dt, time, this.camera, this.tension(view));
    this.world.render(this.camera);
    return events2;
  }
  act(dt, events, effects, cameraDt = dt) {
    resetPostEffects(effects);
    for (const event of events) {
      this.vfx.onEvent(event, this);
      this.cam.onEvent(event, this);
      this.buzz.note(event, this.ctx.time);
    }
    for (const item29 of this.beats.list) {
      this.vfx.onBeat(item29, this);
    }
    this.vfx.update(dt, this, effects);
    this.cam.update(cameraDt, this, this.vfx.kick);
  }
  tension(state) {
    const value4 = saturate(Math.max(state.score[0], state.score[1]) / this.cfg.rules.target);
    const value5 = saturate(1 - Math.abs(state.score[0] - state.score[1]) / 6);
    let result2 = .16 + value4 * .14 + value4 * value5 * .2;
    const owner = state.ball.owner;
    if (owner >= 0) {
      const point = state.athletes[owner];
      result2 += .16 * saturate(1 - lengthXZ(attackSign(teamOf(owner)) * courtDimensions.hoopX - point.x, point.z) / 7) + .05 * Math.min(4, point.chain) + .07 * clamp(point.chain - 4, 0, 3);
    }
    if (specialActive(state)) {
      result2 += .22;
    }
    if (state.phase === matchPhases.GameOver) {
      return .85;
    }
    return result2;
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
      for (const item29 of [0, 1]) {
        this.tally.bestRun[item29] = Math.max(this.tally.bestRun[item29], state.run[item29]);
      }
    }
  }
  startReplay() {
    const value4 = this.desk.start();
    if (!value4) {
      return false;
    }
    const {
      story,
      tape
    } = value4;
    const {
      from,
      script
    } = this.prepare(story, tape, true);
    this.preview = null;
    this.play = {
      t: from,
      end: Math.min(tape.now, story.moment + story.after),
      pace: 1,
      story,
      tape,
      script
    };
    tape.sample(from, this.tapeView);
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
      star,
      moment,
      other
    } = story;
    const {
      rig,
      anim
    } = this.athletes[star].double;
    const {
      head,
      chest
    } = rig.bones;
    const {
      ctx
    } = this;
    let preview = this.preview;
    if (!preview || preview.star !== star || preview.moment !== moment || immediate && preview.from < tape.start - cameraStep) {
      const maxValue = Math.max(tape.start, moment - story.before);
      preview = this.preview = {
        star,
        moment,
        from: maxValue,
        t: maxValue,
        was: maxValue,
        time: ctx.time,
        buzz: new FocusTracker(),
        script: {
          states: [],
          head: [],
          face: [],
          moment: 0,
          other,
          pair: story.what === "ankles"
        }
      };
      anim.reset();
    }
    const {
      script
    } = preview;
    const minValue = Math.min(tape.now, moment + story.after);
    const rounded = Math.round(cameraStep * 60);
    const {
      time
    } = ctx;
    for (; preview.t < minValue;) {
      const matches = preview.t < moment - .9;
      const owed = matches ? .25 : 1;
      const length = script.states.length;
      if (!immediate && this.owed < owed) {
        break;
      }
      this.owed -= owed;
      const state = this.reel[length] = copyState(this.tapeView, this.reel[length]);
      const point = state.athletes[star];
      const value4 = preview.t - preview.was;
      tape.sample(preview.t, state);
      preview.time += value4;
      for (const item29 of tape.between(preview.was, preview.t, this.tapeEvents)) {
        preview.buzz.note(item29, preview.time);
      }
      if (!matches) {
        this.around(state, star, value4);
        ctx.time = preview.time;
        preview.buzz.tell(ctx, star, preview.time);
        anim.update(point, ctx);
        rig.root.updateMatrixWorld(true);
      }
      if (preview.t < moment) {
        script.moment++;
      }
      script.states.push(state);
      script.head.push(matches ? new Vector3(point.x, point.y + .88 * this.cfg.athletes[star].body.height, point.z) : new Vector3().setFromMatrixPosition(head.matrixWorld));
      script.face.push(matches ? new Vector3(Math.sin(point.yaw), 0, Math.cos(point.yaw)) : new Vector3().setFromMatrixColumn(head.matrixWorld, 2).multiplyScalar(.6).addScaledVector(this.v.setFromMatrixColumn(chest.matrixWorld, 2), .4));
      preview.was = preview.t;
      for (let index16 = 0; index16 < rounded; index16++) {
        preview.t += replayPace(preview.t - moment) / 60;
      }
    }
    ctx.time = time;
    return preview;
  }
  direct(state) {
    const cine = this.play ? "replay" : state.phase === matchPhases.Intro ? "intro" : state.phase === matchPhases.GameOver && !this.desk.next && state.phaseT > 1.2 ? "win" : null;
    if (cine === this.cine) {
      return;
    }
    const cine2 = this.cine;
    this.cine = cine;
    this.cam.setCinematic(cine, cine === "replay" ? this.play.story.star : cine === "win" ? state.scorer : undefined, cine === "replay" ? this.play.script : undefined);
    if (cine2 === "replay" && cine === null) {
      this.cam.snap(this);
    }
  }
  around(state, athleteIndex, dt) {
    const ctx = this.ctx;
    const point = state.ball;
    const point2 = state.athletes[athleteIndex];
    const value4 = teamOf(athleteIndex);
    ctx.dt = dt;
    ctx.phase = state.phase;
    ctx.ball.x = point.x;
    ctx.ball.y = point.y;
    ctx.ball.z = point.z;
    ctx.ball.mode = point.mode;
    ctx.ball.owner = point.owner;
    ctx.ball.to = point.to;
    ctx.ball.from = point.from;
    ctx.hoopX = attackSign(value4) * courtDimensions.hoopX;
    ctx.teamHasBall = point.owner >= 0 ? teamOf(point.owner) === value4 : state.poss === value4;
    ctx.lights = state.lightsTeam < 0 ? 0 : state.lightsTeam === value4 ? 1 : -1;
    const value5 = state.phase === matchPhases.Scored || state.phase === matchPhases.GameOver;
    const value6 = state.phase === matchPhases.GameOver ? state.winner === value4 : state.scorer >= 0 && teamOf(state.scorer) === value4;
    ctx.mood = value5 ? value6 ? "hype" : "down" : "neutral";
    ctx.opp.dist = 1 / 0;
    ctx.contest = 0;
    for (let index16 = value4 ? 0 : 3, index17 = 0; index17 < 3; index17++, index16++) {
      const point3 = state.athletes[index16];
      const value7 = lengthXZ(point3.x - point2.x, point3.z - point2.z);
      if (value7 < ctx.opp.dist) {
        copyOpponent(ctx.opp, point3, value7, point.mode === ballModes.Held && point.owner === index16);
      }
      if (value7 < 2.6 && hasBallNotReleased(point3.act, point3.actVar, point3.actT)) {
        ctx.contest = Math.max(ctx.contest, saturate(1.35 - value7 / 2));
      }
    }
    const point4 = this.mate;
    point4.dist = 1 / 0;
    for (let index18 = value4 ? 3 : 0, index19 = 0; index19 < 3; index19++, index18++) {
      const point5 = state.athletes[index18];
      const value8 = index18 === athleteIndex ? 1 / 0 : lengthXZ(point5.x - point2.x, point5.z - point2.z);
      if (value8 < point4.dist) {
        point4.id = index18;
        point4.x = point5.x;
        point4.z = point5.z;
        point4.dist = value8;
      }
    }
    ctx.mate = point4.dist < 1 / 0 ? point4 : undefined;
    updateProximity(ctx.crowd, state.athletes, athleteIndex);
  }
  pose(dt, state) {
    const ctx = this.ctx;
    const point = state.ball;
    ctx.time += dt;
    let enabled2 = false;
    for (let index16 = 0; index16 < 2; index16++) {
      const value4 = damp(this.lit[index16], state.lightsTeam >= 0 ? 2.1 : state.powTeam === index16 && state.powKind !== specialKinds.Freeze ? 2.8 : 1.25, 6, dt);
      enabled2 ||= Math.abs(value4 - this.lit[index16]) > .002;
      this.lit[index16] = value4;
    }
    this.beats.clear();
    for (let index17 = 0; index17 < athleteCount; index17++) {
      const point2 = state.athletes[index17];
      const value5 = teamOf(index17);
      const {
        model,
        anim
      } = this.athletes[index17];
      this.around(state, index17, dt);
      this.buzz.tell(ctx, index17, ctx.time);
      const value6 = this.cine === "win" && value5 === state.winner;
      const point3 = this.camera.position;
      if (value6) {
        ctx.ball.x = point3.x;
        ctx.ball.y = point3.y;
        ctx.ball.z = point3.z;
        ctx.ball.mode = ballModes.Loose;
      }
      anim.update(point2, ctx);
      model.root.updateMatrixWorld(true);
      if (dt > 0) {
        this.beats.note(point2, anim.contacts, this.v.setFromMatrixPosition(model.rig.bones.hips.matrixWorld), state.time);
      }
      model.setExpression(anim.expression);
      if (value6) {
        this.cam.faces[index17].setFromMatrixColumn(model.rig.bones.head.matrixWorld, 2).normalize();
      }
      const value7 = lengthXZ(point.x - point2.x, point.z - point2.z) > .7 || point.y - point2.y > 2.4;
      model.setGaze(value6 ? point3 : point.mode !== ballModes.Dead && value7 ? this.ballPos : null);
      if (enabled2) {
        model.setTeamLight(this.light[value5], this.lit[value5]);
      }
      model.update(dt);
    }
    this.placeBall(dt, state);
  }
  placeBall(dt, state) {
    const ball = state.ball;
    const held = ball.mode === ballModes.Held && ball.owner >= 0;
    const value4 = held ? this.athletes[ball.owner].anim : null;
    const target = this.v;
    if (value4) {
      target.copy(value4.ballPos);
    } else {
      target.set(ball.x, ball.y, ball.z);
    }
    const ballKey2 = held ? `h${ball.owner}` : `f${ball.mode === ballModes.Dead ? 1 : 0}`;
    if (ballKey2 !== this.ballKey) {
      this.ballErr.subVectors(this.ballPos, target).addScaledVector(held ? this.ballVel : this.flight.set(ball.vx, ball.vy, ball.vz), dt);
      if (!this.ballKey || this.ballErr.length() > 3.2) {
        this.ballErr.set(0, 0, 0);
      }
      this.errT = 0;
      this.errFor = held ? .13 : this.timeOn(state);
      this.ballKey = ballKey2;
    } else {
      this.errT += dt;
    }
    if (this.errT < this.errFor) {
      target.addScaledVector(this.ballErr, 1 - smoothstep(0, this.errFor, this.errT));
    }
    target.y = Math.max(target.y, ballRadius);
    if (dt > 0) {
      this.ballVel.subVectors(target, this.ballPos).divideScalar(dt);
    }
    if (this.ballVel.lengthSq() > 1600) {
      this.ballVel.set(ball.vx, ball.vy, ball.vz);
    }
    this.ballPos.copy(target);
    if (value4) {
      this.ballQuat.slerp(value4.ballQuat, 1 - Math.exp(-dt * 30));
    } else {
      const value5 = lengthXZ(ball.vx, ball.vz);
      if (value5 > .05) {
        this.axis.set(ball.vz / value5, 0, -ball.vx / value5);
        const value6 = ball.mode === ballModes.Shot ? -11 : ball.mode === ballModes.Pass ? -7 : clamp(value5 / ballRadius, 0, 26);
        this.ballQuat.premultiply(this.dq.setFromAxisAngle(this.axis, value6 * dt)).normalize();
      }
    }
    const matches = state.lightsTeam >= 0;
    const value7 = !matches && state.powTeam >= 0 && state.powKind === specialKinds.Fire && this.burning(state);
    this.fire = damp(this.fire, value7 ? .85 : 0, value7 ? 6 : 9, dt);
    this.ball.update(dt, {
      pos: this.ballPos,
      quat: this.ballQuat,
      vel: this.ballVel,
      held,
      lights: matches ? this.world.dark : Math.max(this.world.dark, this.fire),
      color: matches ? this.light[state.lightsTeam] : this.fire > .01 && state.powTeam >= 0 ? this.light[state.powTeam] : this.fire > .01 ? this.light[teamOf(Math.max(0, state.ball.last))] : undefined
    });
  }
  flight = new Vector3();
  fire = 0;
  burning(state) {
    const ball = state.ball;
    const value4 = ball.mode === ballModes.Held ? ball.owner : ball.mode === ballModes.Pass || ball.mode === ballModes.Shot || ball.mode === ballModes.Scored ? ball.from : -1;
    return value4 >= 0 && teamOf(value4) === state.powTeam;
  }
  timeOn(state) {
    const ball = state.ball;
    if (ball.mode === ballModes.Pass && ball.to >= 0) {
      const point = state.athletes[ball.to];
      return clamp(.75 * lengthXZ(point.x - ball.x, point.z - ball.z) / Math.max(4, lengthXZ(ball.vx, ball.vz)), .08, .32);
    }
    const value4 = ball.vy * ball.vy + 2 * gravityMetersPerSecondSquared * (ball.y - courtDimensions.rimY);
    if (ball.mode === ballModes.Shot) {
      return clamp(.75 * ((ball.vy + Math.sqrt(Math.max(0, value4))) / gravityMetersPerSecondSquared), .08, .5);
    }
    if (ball.mode === ballModes.Loose) {
      return .2;
    }
    return .1;
  }
  dispose() {
    this.cam.setCinematic(null);
    for (const item29 of this.athletes.splice(0)) {
      this.green.give(item29);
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
const nextSceneFrame = () => new Promise(callback => requestAnimationFrame(() => callback()));

export { LiveScene }
