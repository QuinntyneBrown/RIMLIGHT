// Preview studio, menu stage, roster layout and portraits. See issues 080.

import { PortraitStudio, studioLook } from './studio.js'
import { CourtPreviewBackdrop } from './backdrop.js'
import { crews, roster } from '../catalog/roster.js'
import { focusedBudgetMs, fullModelLimit, modelFadeSeconds, nearbyBudgetMs, quickModelLimit, stageLimitsBackgroundBudgetMs, strikeSeconds, titleHeroes, visibleBudgetMs } from './stage-limits.js'
import { MathUtils, PerspectiveCamera, PointLight, Vector3 } from 'three'
import { AthleteModelPool } from '../athletes/pool.js'
import { createBasketball } from './ball.js'
import { teamPalette } from './teams.js'
import { titleStageOrigin, waitForStageFrame } from '../app/frame.js'
import { StageAthlete, adjacentModels, stageModelKey } from './stage-athlete.js'
import { resetPostEffects, warmUpScene } from './warmup.js'
import { buildAthleteModel } from '../athletes/model.js'
import { renderPortrait } from '../athletes/portrait-renderer.js'
import { portraitSize } from './images.js'
import { clamp, damp, lerp } from '../match/math.js'
import { sharedSceneUniforms } from '../render/graphics.js'

// Prepare the title preview by building the featured athlete, loading The Underline during studio warmup and reporting progress up to 97 percent before the last frame wait.
class MenuStage {
  constructor(graphics, courtScene) {
    this.gfx = graphics;
    this.world = courtScene;
    this.studio = new PortraitStudio(graphics.spec.shadow);
    this.backdrop = new CourtPreviewBackdrop(graphics);
    this.hero = roster.find(record => record.id === titleHeroes[Math.floor(Math.random() * titleHeroes.length)]) ?? roster[0];
    window.addEventListener("pointermove", pointer => {
      this.pointer.x = pointer.clientX / window.innerWidth * 2 - 1;
      this.pointer.y = pointer.clientY / window.innerHeight * 2 - 1;
    });
  }
  studio;
  backdrop;
  cam = new PerspectiveCamera(30, 16 / 9, .1, 400);
  pool = new Map();
  quick = new Map();
  green = new AthleteModelPool();
  scene = "none";
  p = {};
  clock = 0;
  aspect = 16 / 9;
  hero;
  focus = null;
  spin = 0;
  pointer = {
    x: 0,
    y: 0,
    sx: 0,
    sy: 0
  };
  view = {
    shift: 0,
    up: 0,
    dist: 7,
    x: 0,
    y: 1.05,
    h: 1.25,
    fov: 30,
    fresh: true
  };
  fade = 0;
  seen = [];
  near = [];
  later = [];
  making = true;
  lead = 0;
  ringOf;
  struck = strikeSeconds;
  spare = createBasketball();
  crew = teamPalette(false);
  look = new Vector3();
  gaze = new Vector3();
  async prepare(reportProgress) {
    reportProgress(.08, "Waking up the crews");
    await waitForStageFrame();
    await this.build({
      def: this.hero,
      quick: false,
      slice: 30
    });
    reportProgress(.24, "Rewiring the lamps");
    await waitForStageFrame();
    const {
      scene: studioScene
    } = this.studio;
    const heroRoot = this.pool.get(stageModelKey(this.hero)).model.root;
    studioScene.add(heroRoot, this.spare.root);
    await warmUpScene(this.gfx, studioScene, this.cam, () => {
      studioScene.add(heroRoot);
      this.gfx.render(studioScene, this.cam);
      this.spare.root.removeFromParent();
    }, async () => {
      await this.world.load("underline");
      this.world.setDark(!this.p.lit, this.crew[0], true);
      reportProgress(.84, "Chalking the lines");
      await waitForStageFrame();
      if (this.scene === "none") {
        this.show("title", {
          lit: false
        });
      }
      this.frameTitle(0);
      this.cam.updateMatrixWorld(true);
      await warmUpScene(this.gfx, this.world.scene, this.cam, () => this.world.render(this.cam, true));
      reportProgress(.97, "Chalking the lines");
    });
    await waitForStageFrame();
  }
  show(sceneName, options2 = {}) {
    const sceneChanged = sceneName !== this.scene;
    const previousOptions = this.p;
    if (sceneChanged) {
      if (!(options2.focus && options2.focus.id === previousOptions.focus?.id && this.focus)) {
        this.clear();
        this.view.fresh = true;
        this.fade = sceneName === "none" ? 0 : 1;
      }
      this.scene = sceneName;
      this.clock = 0;
    }
    this.p = options2;
    if (sceneName !== "none") {
      if (sceneName === "title") {
        this.seen = [this.hero];
        this.later = options2.soon ?? [];
        if (sceneChanged) {
          this.world.apply();
          this.world.setDark(!options2.lit, this.crew[0], true);
        } else {
          if (options2.lit !== previousOptions.lit) {
            this.world.setDark(!options2.lit, this.crew[0]);
          }
        }
        return;
      }
      if (sceneName === "court") {
        if (options2.court) {
          this.backdrop.show(options2.court);
        }
        return;
      }
      if (sceneChanged) {
        this.gfx.setLook(studioLook);
        this.studio.lights.setLook(studioLook);
      }
      this.sync(previousOptions);
    }
  }
  relook() {
    if (this.scene === "court") {
      if (this.p.court) {
        this.backdrop.show(this.p.court);
      }
    } else {
      if (this.scene !== "none" && this.scene !== "title") {
        this.gfx.setLook(studioLook);
        this.studio.lights.setLook(studioLook);
      }
    }
  }
  resize(aspectRatio) {
    this.aspect = aspectRatio;
    this.view.fresh = true;
  }
  setLights(colorblind) {
    const teamColors = teamPalette(colorblind);
    if (teamColors[0] !== this.crew[0]) {
      this.crew = teamColors;
      this.studio.setLights(teamColors[0], teamColors[1]);
      if (this.scene === "title") {
        this.world.setDark(!this.p.lit, teamColors[0], true);
      }
    }
  }
  trim() {
    for (const item26 of [this.pool, this.quick]) {
      for (const [item27, item28] of item26) {
        if (item28.def !== this.hero) {
          if (item28 === this.focus) {
            this.focus = null;
          }
          item28.dispose();
          item26.delete(item27);
        }
      }
    }
  }
  actor(athlete) {
    const key = stageModelKey(athlete);
    const fullActor = this.pool.get(key);
    const quickActor = this.quick.get(key);
    const actor = fullActor ?? quickActor ?? null;
    if (fullActor && quickActor) {
      if (quickActor.model.root.parent) {
        fullActor.follow(quickActor);
      }
      if (this.focus === quickActor) {
        this.focus = fullActor;
      }
      this.quick.delete(key);
      quickActor.dispose();
    }
    if (actor) {
      actor.used = performance.now();
    }
    return actor;
  }
  get detail() {
    return Math.min(3, this.gfx.spec.detail + 1);
  }
  next() {
    const {
      seen: visible,
      near: neighbors,
      later: upcoming
    } = this;
    const canBuildQuick = this.detail > 1;
    const needsFullModel = value4 => !this.pool.has(stageModelKey(value4));
    const needsFirstPreview = value4 => needsFullModel(value4) && !this.quick.has(stageModelKey(value4));
    let candidate = visible.find(needsFirstPreview);
    if (candidate) {
      return {
        def: candidate,
        quick: canBuildQuick,
        slice: this.focus ? focusedBudgetMs : visibleBudgetMs
      };
    }
    if (neighbors.length && needsFirstPreview(neighbors[0])) {
      return {
        def: neighbors[0],
        quick: canBuildQuick,
        slice: nearbyBudgetMs
      };
    }
    if (candidate = visible.find(needsFullModel)) {
      return {
        def: candidate,
        quick: false,
        slice: visible.length > 1 ? focusedBudgetMs : nearbyBudgetMs
      };
    }
    if (candidate = neighbors.find(needsFirstPreview) ?? upcoming.find(needsFirstPreview)) {
      return {
        def: candidate,
        quick: canBuildQuick,
        slice: stageLimitsBackgroundBudgetMs
      };
    }
    if (candidate = upcoming.find(needsFullModel)) {
      return {
        def: candidate,
        quick: false,
        slice: stageLimitsBackgroundBudgetMs
      };
    }
    return null;
  }
  asked(request) {
    if (request.def === this.hero) {
      return true;
    }
    const nextRequest = this.next();
    return !!nextRequest && nextRequest.quick === request.quick && (stageModelKey(nextRequest.def) === stageModelKey(request.def) || request.quick && nextRequest.def.id === request.def.id);
  }
  work() {
    const request = this.making ? null : this.next();
    if (request) {
      this.build(request);
    } else {
      if (!this.making && this.p.cast) {
        this.green.expect(this.p.cast, this.gfx.spec.detail);
      }
    }
  }
  async build(request) {
    this.making = true;
    try {
      const detail = request.quick ? this.detail - 2 : this.detail;
      const value4 = stageModelKey(request.def);
      const target = request.quick ? this.quick : this.pool;
      const value5 = await buildAthleteModel(request.def, {
        detail
      }, request.slice, () => this.asked(request));
      if (!value5) {
        return;
      }
      const stageAthlete = new StageAthlete(value4, request.def, value5, request.quick);
      stageAthlete.used = performance.now();
      target.set(value4, stageAthlete);
      this.tidy(this.pool, fullModelLimit);
      this.tidy(this.quick, quickModelLimit);
    } finally {
      this.making = false;
    }
  }
  async photo(athlete) {
    let photoModel = null;
    for (; !photoModel;) {
      for (; this.making || this.next();) {
        await waitForStageFrame();
      }
      this.making = true;
      try {
        photoModel = await buildAthleteModel(athlete, {
          detail: 3
        }, stageLimitsBackgroundBudgetMs, () => !this.next());
      } finally {
        this.making = false;
      }
    }
    const {
      root: photoRoot
    } = photoModel;
    this.studio.scene.traverse(value4 => {
      if (value4.isPointLight) {
        photoRoot.add(new PointLight(0, 0));
      }
    });
    return renderPortrait(athlete, photoModel, this.gfx.renderer, portraitSize.w, portraitSize.h);
  }
  tidy(pool, capacity) {
    const protectedKeys = new Set([...this.seen, ...this.near, ...this.later].map(stageModelKey));
    const evictionCandidates = [...pool.values()].filter(item26 => !item26.model.root.parent && !protectedKeys.has(item26.key)).sort((left, right) => left.used - right.used);
    for (; pool.size > capacity && evictionCandidates.length;) {
      const value4 = evictionCandidates.shift();
      pool.delete(value4.key);
      value4.dispose();
    }
  }
  clear() {
    for (const item26 of [this.pool, this.quick]) {
      for (const item27 of item26.values()) {
        item27.leave();
      }
    }
    this.focus = null;
    this.ringOf = undefined;
    this.seen = this.near = this.later = [];
  }
  get duel() {
    return this.p.hot?.length === 1 && this.p.cold?.length === 1;
  }
  lineup() {
    if (this.scene !== "select") {
      return [];
    }
    const placements = [];
    const {
      duel: isDuel
    } = this;
    const addTeam = (x, y, team) => x?.forEach((def, second) => {
      if (def) {
        placements.push(isDuel ? {
          def,
          x: y * .64,
          z: 0,
          yaw: -y,
          team
        } : {
          def,
          x: y * (1.75 + second * .92),
          z: -.5 - second * .34,
          yaw: -y * .42,
          team
        });
      }
    });
    addTeam(this.p.hot, -1, 0);
    addTeam(this.p.cold, 1, 1);
    return placements;
  }
  sync(previousOptions) {
    const focus = this.p.focus ?? null;
    const winners = this.p.winners ?? [];
    const ringColorSource = focus ?? winners[0];
    const lineupByDistance = this.lineup().sort((left, right) => Math.abs(left.x) - Math.abs(right.x)).map(item28 => item28.def);
    this.seen = [...(focus ? [focus] : []), ...lineupByDistance, ...winners];
    this.later = this.p.soon ?? [];
    if (focus?.id !== previousOptions.focus?.id || !this.near.length) {
      this.near = focus && !lineupByDistance.length ? adjacentModels(focus, previousOptions.focus ?? null) : [];
    }
    if (ringColorSource && ringColorSource.id !== this.ringOf) {
      this.strike(ringColorSource, lineupByDistance);
    }
    this.ringOf = ringColorSource?.id;
    if (this.focus?.def.id !== focus?.id) {
      this.focus = null;
    }
    const visibleKeys = new Set(this.seen.map(stageModelKey));
    for (const item26 of [this.pool, this.quick]) {
      for (const item27 of item26.values()) {
        if (item27 !== this.focus && !visibleKeys.has(item27.key)) {
          item27.leave();
        }
      }
    }
  }
  strike(athlete, lineup) {
    const canFlicker = this.struck >= strikeSeconds;
    if (canFlicker) {
      this.struck = 0;
    }
    this.studio.setRing((this.duel ? this.crew[lineup.indexOf(athlete)] : crews.find(record => record.id === athlete.crew)?.colors.primary) ?? this.crew[0], canFlicker);
  }
  setFocus(athlete) {
    const nextActor = this.actor(athlete);
    const previousActor = this.focus;
    if (!(!nextActor || nextActor === previousActor)) {
      if (previousActor) {
        nextActor.follow(previousActor);
      } else {
        this.spin = 0;
      }
      this.focus = nextActor;
    }
  }
  compose(deltaSeconds, targetView) {
    const leftInset = this.p.insetL ?? 0;
    const rightInset = this.p.insetR ?? 0;
    const view = this.view;
    const blend = view.fresh ? 1 : 1 - Math.exp(-6.5 * deltaSeconds);
    view.fresh = false;
    view.shift = lerp(view.shift, (leftInset - rightInset) / 2, blend);
    view.up = lerp(view.up, targetView.up ?? 0, blend);
    view.dist = lerp(view.dist, targetView.dist, blend);
    view.x = lerp(view.x, targetView.x, blend);
    view.y = lerp(view.y, targetView.y, blend);
    view.h = lerp(view.h, targetView.h, blend);
    view.fov = lerp(view.fov, targetView.fov, blend);
    const camera = this.cam;
    camera.fov = view.fov;
    camera.aspect = this.aspect;
    camera.setViewOffset(1e3 * this.aspect, 1e3, -view.shift * 1e3 * this.aspect, view.up * 1e3, 1e3 * this.aspect, 1e3);
  }
  fit(width, height, verticalFovDegrees) {
    const usableWidthFraction = Math.max(.25, 1 - (this.p.insetL ?? 0) - (this.p.insetR ?? 0));
    const tanHalfFov = Math.tan(MathUtils.degToRad(verticalFovDegrees) / 2);
    return Math.max(height / 2 / tanHalfFov, width / 2 / (tanHalfFov * this.aspect * usableWidthFraction));
  }
  frameTitle(deltaSeconds) {
    const isLit2 = !!this.p.lit;
    const elapsedSeconds = this.clock;
    this.compose(deltaSeconds, isLit2 ? {
      x: 0,
      y: 1.22,
      h: 1.45,
      dist: Math.max(5.6, this.fit(2.2, 0, 34)),
      fov: 34
    } : {
      x: 0,
      y: 1.3,
      h: 1.05,
      dist: 4.5,
      fov: 32
    });
    const view = this.view;
    const orbitRadians = .34 + Math.sin(elapsedSeconds * .11) * .05 + this.pointer.sx * .045;
    this.look.set(titleStageOrigin.x, view.y, titleStageOrigin.z);
    this.cam.position.set(titleStageOrigin.x + Math.sin(orbitRadians) * view.dist * -1, view.h + Math.sin(elapsedSeconds * .17) * .03 - this.pointer.sy * .05, titleStageOrigin.z + Math.cos(orbitRadians) * view.dist);
    this.cam.lookAt(this.look);
  }
  aside(courtId, cast) {
    const {
      scene: previousScene,
      p: previousOptions
    } = this;
    const courtOptions = {
      court: courtId,
      cast
    };
    this.show("court", courtOptions);
    return () => {
      if (this.p === courtOptions) {
        this.show(previousScene, previousOptions);
      }
    };
  }
  update(deltaSeconds, timeSeconds) {
    if (this.scene === "none") {
      return;
    }
    this.work();
    this.clock += deltaSeconds;
    const pointer = this.pointer;
    pointer.sx = damp(pointer.sx, pointer.x, 4, deltaSeconds);
    pointer.sy = damp(pointer.sy, pointer.y, 4, deltaSeconds);
    this.fade = Math.max(0, this.fade - deltaSeconds * 4.5);
    const effects = this.gfx.fx;
    resetPostEffects(effects);
    effects.fade = this.fade * this.fade;
    if (this.scene === "title") {
      const value4 = this.world.court ? this.actor(this.hero) : null;
      this.frameTitle(deltaSeconds);
      if (value4) {
        value4.clip = this.p.lit ? "dribble_show" : "idle_spin";
        value4.place(this.world.scene, titleStageOrigin.x, titleStageOrigin.z, .16);
        value4.model.setTeamLight(this.crew[0], this.p.lit ? 1.1 : 1.9);
        value4.update(deltaSeconds, null);
      }
      this.world.facts.names = ["RIMLIGHT", "RIMLIGHT"];
      this.world.update(deltaSeconds, timeSeconds, this.cam, this.p.lit ? .34 : .1);
      this.world.render(this.cam);
      return;
    }
    if (this.scene === "court") {
      this.backdrop.update(deltaSeconds, this.p.insetL ?? 0, this.p.insetR ?? 0, pointer.sx, pointer.sy);
      this.backdrop.render();
      return;
    }
    if (this.p.focus && !this.duel) {
      this.setFocus(this.p.focus);
    }
    this.struck += deltaSeconds;
    sharedSceneUniforms.uLightsOut.value = 0;
    sharedSceneUniforms.uTime.value = timeSeconds;
    if (this.scene === "podium") {
      this.podium(deltaSeconds);
    } else {
      if (this.duel) {
        this.faceOff(deltaSeconds);
      } else {
        this.select(deltaSeconds);
      }
    }
    this.studio.update(deltaSeconds, this.world.gentle);
    this.studio.lights.update(0);
    this.gfx.render(this.studio.scene, this.cam);
  }
  faceOff(deltaSeconds) {
    const placements = this.lineup();
    const focusIndex = placements.findIndex(item26 => item26.def === this.p.focus);
    const actors = placements.map(item26 => this.actor(item26.def));
    this.lead = damp(this.lead, focusIndex < 0 ? 0 : focusIndex * 2 - 1, 7, deltaSeconds);
    const topY = Math.max(...placements.map(item26 => item26.def.body.height)) + .12;
    const targetY = 1.5;
    const fovDegrees = 29;
    let frameHeight = 2.05;
    for (const actor of actors) {
      if (actor?.model.root.parent) {
        frameHeight = Math.max(frameHeight, (topY - actor.model.rig.bones.head.getWorldPosition(this.look).y) / .4);
      }
    }
    this.compose(deltaSeconds, {
      x: this.lead * .1,
      y: targetY,
      h: 1.4,
      dist: this.fit(1.9, frameHeight, fovDegrees),
      fov: fovDegrees,
      up: .08 - (topY - targetY) / frameHeight
    });
    const view = this.view;
    this.cam.position.set(view.x + this.pointer.sx * .3, view.h - this.pointer.sy * .08, view.dist);
    this.cam.lookAt(this.look.set(view.x, view.y, 0));
    actors.forEach((item26, index16) => {
      if (!item26) {
        return;
      }
      const point = placements[index16];
      const actor2 = actors[1 - index16];
      item26.clip = index16 === focusIndex ? "idle_ready" : "idle_cool";
      item26.place(this.studio.scene, point.x, point.z, point.yaw);
      item26.model.setTeamLight(this.crew[point.team], 1.6 + this.lead * (index16 ? 1.1 : -1.1) + this.lamp(item26));
      item26.update(deltaSeconds, actor2 && actor2.model.root.parent ? actor2.model.rig.bones.head.getWorldPosition(this.gaze) : null);
    });
  }
  select(deltaSeconds) {
    const inLocker = this.scene === "locker";
    const {
      at: inspectionTarget
    } = this.p;
    const placements = this.lineup();
    const hasLineup = placements.length > 0;
    const athleteHeight = this.p.focus?.body.height ?? 1.95;
    const heightFactor = (athleteHeight - 1.65) / .5;
    const fovDegrees = inLocker || inspectionTarget ? 25 : 29;
    const focusedActor = this.focus;
    let targetX = 0;
    let headY = athleteHeight * .85;
    let footSeparation = 0;
    if (focusedActor && !hasLineup) {
      const {
        head,
        hips,
        footL,
        footR
      } = focusedActor.model.rig.bones;
      headY = head.getWorldPosition(this.look).y;
      if (inspectionTarget !== "face") {
        hips.getWorldPosition(this.look);
      }
      targetX = this.look.x + (inspectionTarget === "face" ? head.getWorldDirection(this.gaze).x * .1 : 0);
      if (inspectionTarget === "feet") {
        const value4 = footL.getWorldPosition(this.look).x;
        const value5 = footR.getWorldPosition(this.look).x;
        targetX = (value4 + value5) / 2;
        footSeparation = Math.abs(value4 - value5);
      }
    }
    const frameWidth = hasLineup ? 6.6 : inspectionTarget === "face" ? inLocker ? .37 : .64 : inspectionTarget ? inLocker ? clamp(footSeparation + .34, .62, .92) : .95 : inLocker ? lerp(.8, .96, heightFactor) : 1.7;
    const frameHeight = inspectionTarget === "face" ? .66 : inspectionTarget ? .78 : inLocker ? athleteHeight * .76 : 2.62;
    let distance = this.fit(frameWidth, frameHeight, fovDegrees);
    if (hasLineup) {
      distance = Math.min(distance, 13);
    }
    const bottomInset = this.p.insetB ?? 0;
    const showFullBody = bottomInset > 0 && !hasLineup && !inspectionTarget;
    const usableHeightFraction = 1 - bottomInset - .055;
    if (showFullBody) {
      distance = this.fit(lerp(1.2, 1.42, heightFactor), (athleteHeight + .2) / usableHeightFraction, fovDegrees);
    }
    const visibleHeight2 = 2 * distance * Math.tan(MathUtils.degToRad(fovDegrees) / 2);
    const hairHeight = focusedActor?.hair ?? .32;
    const targetY = inspectionTarget === "face" ? headY + hairHeight / 2 - visibleHeight2 * .1 : inspectionTarget ? .26 : showFullBody ? athleteHeight * .5 + .07 : inLocker ? headY + hairHeight - visibleHeight2 * .455 : 1.12;
    this.compose(deltaSeconds, {
      x: targetX,
      y: targetY,
      h: inspectionTarget === "feet" ? .66 : showFullBody ? 1.1 : inLocker || inspectionTarget ? targetY + .05 : 1.28,
      dist: distance,
      fov: fovDegrees,
      up: showFullBody ? (bottomInset - .055) / 2 : 0
    });
    const parallaxScale = inspectionTarget ? .25 : 1;
    const view = this.view;
    this.cam.position.set(view.x + this.pointer.sx * .22 * parallaxScale, view.h - this.pointer.sy * .08 * parallaxScale, view.dist);
    this.cam.lookAt(this.look.set(view.x, view.y, 0));
    for (const placement of placements) {
      const value6 = this.actor(placement.def);
      if (!(!value6 || value6 === this.focus)) {
        value6.clip = "idle_cool";
        value6.place(this.studio.scene, placement.x, placement.z, placement.yaw);
        value6.model.setTeamLight(this.crew[placement.team], 1.5 + this.lamp(value6));
        value6.update(deltaSeconds, null);
      }
    }
    if (!focusedActor) {
      return;
    }
    this.spin += deltaSeconds * (inLocker || inspectionTarget ? .28 : 0);
    const turnRadians = inLocker || inspectionTarget ? Math.sin(this.spin) * (inspectionTarget === "face" ? .3 : .55) - this.pointer.sx * (inspectionTarget ? .6 : .9) : -.12 + this.pointer.sx * .2;
    const baseYawRadians = (this.p.insetR ?? 0) > (this.p.insetL ?? 0) ? .22 : -.22;
    focusedActor.clip = this.p.clip ?? "idle_ready";
    focusedActor.place(this.studio.scene, 0, 0, baseYawRadians + turnRadians);
    focusedActor.model.setTeamLight(this.studio.ringColor, 1.35 + this.lamp(focusedActor));
    focusedActor.update(deltaSeconds, this.gaze.copy(this.cam.position));
  }
  lamp(actor) {
    const remainingFlash = this.world.gentle ? 0 : Math.max(0, 1 - actor.on / modelFadeSeconds);
    return 5 * remainingFlash * remainingFlash;
  }
  podium(deltaSeconds) {
    this.compose(deltaSeconds, {
      x: 0,
      y: 1.15,
      h: .95,
      dist: this.fit(3.2, 4, 30),
      fov: 30,
      up: .055
    });
    const view = this.view;
    this.cam.position.set(Math.sin(this.clock * .2) * .4 + this.pointer.sx * .2, view.h, view.dist);
    this.cam.lookAt(this.look.set(0, view.y, 0));
    this.p.winners?.forEach((first, second) => {
      const value4 = this.actor(first);
      if (!value4) {
        return;
      }
      const value5 = (second === 0 ? 0 : second === 1 ? -1 : 1) * .95;
      value4.clip = this.p.clip ?? "win";
      value4.place(this.studio.scene, value5, second === 0 ? .25 : -.25, -value5 * .24);
      value4.model.setTeamLight(this.studio.ringColor, 1.4 + this.lamp(value4));
      value4.update(deltaSeconds, null);
    });
  }
}

export { MenuStage }
