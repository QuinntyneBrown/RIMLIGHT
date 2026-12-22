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
  setLights(value4) {
    const crew = teamPalette(value4);
    if (crew[0] !== this.crew[0]) {
      this.crew = crew;
      this.studio.setLights(crew[0], crew[1]);
      if (this.scene === "title") {
        this.world.setDark(!this.p.lit, crew[0], true);
      }
    }
  }
  trim() {
    for (const item28 of [this.pool, this.quick]) {
      for (const [item29, item30] of item28) {
        if (item30.def !== this.hero) {
          if (item30 === this.focus) {
            this.focus = null;
          }
          item30.dispose();
          item28.delete(item29);
        }
      }
    }
  }
  actor(value4) {
    const value5 = stageModelKey(value4);
    const focus = this.pool.get(value5);
    const value6 = this.quick.get(value5);
    const value7 = focus ?? value6 ?? null;
    if (focus && value6) {
      if (value6.model.root.parent) {
        focus.follow(value6);
      }
      if (this.focus === value6) {
        this.focus = focus;
      }
      this.quick.delete(value5);
      value6.dispose();
    }
    if (value7) {
      value7.used = performance.now();
    }
    return value7;
  }
  get detail() {
    return Math.min(3, this.gfx.spec.detail + 1);
  }
  next() {
    const {
      seen,
      near,
      later
    } = this;
    const quick = this.detail > 1;
    const apply3 = value4 => !this.pool.has(stageModelKey(value4));
    const apply4 = value4 => apply3(value4) && !this.quick.has(stageModelKey(value4));
    let def = seen.find(apply4);
    if (def) {
      return {
        def,
        quick,
        slice: this.focus ? focusedBudgetMs : visibleBudgetMs
      };
    }
    if (near.length && apply4(near[0])) {
      return {
        def: near[0],
        quick,
        slice: nearbyBudgetMs
      };
    }
    if (def = seen.find(apply3)) {
      return {
        def,
        quick: false,
        slice: seen.length > 1 ? focusedBudgetMs : nearbyBudgetMs
      };
    }
    if (def = near.find(apply4) ?? later.find(apply4)) {
      return {
        def,
        quick,
        slice: stageLimitsBackgroundBudgetMs
      };
    }
    if (def = later.find(apply3)) {
      return {
        def,
        quick: false,
        slice: stageLimitsBackgroundBudgetMs
      };
    }
    return null;
  }
  asked(value4) {
    if (value4.def === this.hero) {
      return true;
    }
    const value5 = this.next();
    return !!value5 && value5.quick === value4.quick && (stageModelKey(value5.def) === stageModelKey(value4.def) || value4.quick && value5.def.id === value4.def.id);
  }
  work() {
    const value4 = this.making ? null : this.next();
    if (value4) {
      this.build(value4);
    } else {
      if (!this.making && this.p.cast) {
        this.green.expect(this.p.cast, this.gfx.spec.detail);
      }
    }
  }
  async build(values2) {
    this.making = true;
    try {
      const detail = values2.quick ? this.detail - 2 : this.detail;
      const value4 = stageModelKey(values2.def);
      const target = values2.quick ? this.quick : this.pool;
      const value5 = await buildAthleteModel(values2.def, {
        detail
      }, values2.slice, () => this.asked(values2));
      if (!value5) {
        return;
      }
      const stageAthlete = new StageAthlete(value4, values2.def, value5, values2.quick);
      stageAthlete.used = performance.now();
      target.set(value4, stageAthlete);
      this.tidy(this.pool, fullModelLimit);
      this.tidy(this.quick, quickModelLimit);
    } finally {
      this.making = false;
    }
  }
  async photo(value4) {
    let result2 = null;
    for (; !result2;) {
      for (; this.making || this.next();) {
        await waitForStageFrame();
      }
      this.making = true;
      try {
        result2 = await buildAthleteModel(value4, {
          detail: 3
        }, stageLimitsBackgroundBudgetMs, () => !this.next());
      } finally {
        this.making = false;
      }
    }
    const {
      root
    } = result2;
    this.studio.scene.traverse(value5 => {
      if (value5.isPointLight) {
        root.add(new PointLight(0, 0));
      }
    });
    return renderPortrait(value4, result2, this.gfx.renderer, portraitSize.w, portraitSize.h);
  }
  tidy(lookup2, second) {
    const seen = new Set([...this.seen, ...this.near, ...this.later].map(stageModelKey));
    const values2 = [...lookup2.values()].filter(item28 => !item28.model.root.parent && !seen.has(item28.key)).sort((left, right) => left.used - right.used);
    for (; lookup2.size > second && values2.length;) {
      const value4 = values2.shift();
      lookup2.delete(value4.key);
      value4.dispose();
    }
  }
  clear() {
    for (const item28 of [this.pool, this.quick]) {
      for (const item29 of item28.values()) {
        item29.leave();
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
    const items = [];
    const {
      duel
    } = this;
    const apply3 = (x, y, team) => x?.forEach((def, second) => {
      if (def) {
        items.push(duel ? {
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
    apply3(this.p.hot, -1, 0);
    apply3(this.p.cold, 1, 1);
    return items;
  }
  sync(value4) {
    const record = this.p.focus ?? null;
    const value5 = this.p.winners ?? [];
    const record2 = record ?? value5[0];
    const values2 = this.lineup().sort((left, right) => Math.abs(left.x) - Math.abs(right.x)).map(item30 => item30.def);
    this.seen = [...(record ? [record] : []), ...values2, ...value5];
    this.later = this.p.soon ?? [];
    if (record?.id !== value4.focus?.id || !this.near.length) {
      this.near = record && !values2.length ? adjacentModels(record, value4.focus ?? null) : [];
    }
    if (record2 && record2.id !== this.ringOf) {
      this.strike(record2, values2);
    }
    this.ringOf = record2?.id;
    if (this.focus?.def.id !== record?.id) {
      this.focus = null;
    }
    const seen = new Set(this.seen.map(stageModelKey));
    for (const item28 of [this.pool, this.quick]) {
      for (const item29 of item28.values()) {
        if (item29 !== this.focus && !seen.has(item29.key)) {
          item29.leave();
        }
      }
    }
  }
  strike(first, second) {
    const matches = this.struck >= strikeSeconds;
    if (matches) {
      this.struck = 0;
    }
    this.studio.setRing((this.duel ? this.crew[second.indexOf(first)] : crews.find(record => record.id === first.crew)?.colors.primary) ?? this.crew[0], matches);
  }
  setFocus(value4) {
    const focus = this.actor(value4);
    const focus2 = this.focus;
    if (!(!focus || focus === focus2)) {
      if (focus2) {
        focus.follow(focus2);
      } else {
        this.spin = 0;
      }
      this.focus = focus;
    }
  }
  compose(first, point) {
    const value4 = this.p.insetL ?? 0;
    const value5 = this.p.insetR ?? 0;
    const point2 = this.view;
    const value6 = point2.fresh ? 1 : 1 - Math.exp(-6.5 * first);
    point2.fresh = false;
    point2.shift = lerp(point2.shift, (value4 - value5) / 2, value6);
    point2.up = lerp(point2.up, point.up ?? 0, value6);
    point2.dist = lerp(point2.dist, point.dist, value6);
    point2.x = lerp(point2.x, point.x, value6);
    point2.y = lerp(point2.y, point.y, value6);
    point2.h = lerp(point2.h, point.h, value6);
    point2.fov = lerp(point2.fov, point.fov, value6);
    const cam = this.cam;
    cam.fov = point2.fov;
    cam.aspect = this.aspect;
    cam.setViewOffset(1e3 * this.aspect, 1e3, -point2.shift * 1e3 * this.aspect, point2.up * 1e3, 1e3 * this.aspect, 1e3);
  }
  fit(x, y, z) {
    const maxValue = Math.max(.25, 1 - (this.p.insetL ?? 0) - (this.p.insetR ?? 0));
    const value4 = Math.tan(MathUtils.degToRad(z) / 2);
    return Math.max(y / 2 / value4, x / 2 / (value4 * this.aspect * maxValue));
  }
  frameTitle(value4) {
    const enabled2 = !!this.p.lit;
    const clock = this.clock;
    this.compose(value4, enabled2 ? {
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
    const value5 = .34 + Math.sin(clock * .11) * .05 + this.pointer.sx * .045;
    this.look.set(titleStageOrigin.x, view.y, titleStageOrigin.z);
    this.cam.position.set(titleStageOrigin.x + Math.sin(value5) * view.dist * -1, view.h + Math.sin(clock * .17) * .03 - this.pointer.sy * .05, titleStageOrigin.z + Math.cos(value5) * view.dist);
    this.cam.lookAt(this.look);
  }
  aside(court, cast) {
    const {
      scene,
      p: value4
    } = this;
    const options2 = {
      court,
      cast
    };
    this.show("court", options2);
    return () => {
      if (this.p === options2) {
        this.show(scene, value4);
      }
    };
  }
  update(first, value4) {
    if (this.scene === "none") {
      return;
    }
    this.work();
    this.clock += first;
    const point = this.pointer;
    point.sx = damp(point.sx, point.x, 4, first);
    point.sy = damp(point.sy, point.y, 4, first);
    this.fade = Math.max(0, this.fade - first * 4.5);
    const fx = this.gfx.fx;
    resetPostEffects(fx);
    fx.fade = this.fade * this.fade;
    if (this.scene === "title") {
      const value5 = this.world.court ? this.actor(this.hero) : null;
      this.frameTitle(first);
      if (value5) {
        value5.clip = this.p.lit ? "dribble_show" : "idle_spin";
        value5.place(this.world.scene, titleStageOrigin.x, titleStageOrigin.z, .16);
        value5.model.setTeamLight(this.crew[0], this.p.lit ? 1.1 : 1.9);
        value5.update(first, null);
      }
      this.world.facts.names = ["RIMLIGHT", "RIMLIGHT"];
      this.world.update(first, value4, this.cam, this.p.lit ? .34 : .1);
      this.world.render(this.cam);
      return;
    }
    if (this.scene === "court") {
      this.backdrop.update(first, this.p.insetL ?? 0, this.p.insetR ?? 0, point.sx, point.sy);
      this.backdrop.render();
      return;
    }
    if (this.p.focus && !this.duel) {
      this.setFocus(this.p.focus);
    }
    this.struck += first;
    sharedSceneUniforms.uLightsOut.value = 0;
    sharedSceneUniforms.uTime.value = value4;
    if (this.scene === "podium") {
      this.podium(first);
    } else {
      if (this.duel) {
        this.faceOff(first);
      } else {
        this.select(first);
      }
    }
    this.studio.update(first, this.world.gentle);
    this.studio.lights.update(0);
    this.gfx.render(this.studio.scene, this.cam);
  }
  faceOff(value4) {
    const items = this.lineup();
    const index16 = items.findIndex(item29 => item29.def === this.p.focus);
    const items2 = items.map(item29 => this.actor(item29.def));
    this.lead = damp(this.lead, index16 < 0 ? 0 : index16 * 2 - 1, 7, value4);
    const value5 = Math.max(...items.map(item29 => item29.def.body.height)) + .12;
    const value6 = 1.5;
    const fov = 29;
    let result2 = 2.05;
    for (const item28 of items2) {
      if (item28?.model.root.parent) {
        result2 = Math.max(result2, (value5 - item28.model.rig.bones.head.getWorldPosition(this.look).y) / .4);
      }
    }
    this.compose(value4, {
      x: this.lead * .1,
      y: value6,
      h: 1.4,
      dist: this.fit(1.9, result2, fov),
      fov,
      up: .08 - (value5 - value6) / result2
    });
    const point = this.view;
    this.cam.position.set(point.x + this.pointer.sx * .3, point.h - this.pointer.sy * .08, point.dist);
    this.cam.lookAt(this.look.set(point.x, point.y, 0));
    items2.forEach((item29, index17) => {
      if (!item29) {
        return;
      }
      const point2 = items[index17];
      const value7 = items2[1 - index17];
      item29.clip = index17 === index16 ? "idle_ready" : "idle_cool";
      item29.place(this.studio.scene, point2.x, point2.z, point2.yaw);
      item29.model.setTeamLight(this.crew[point2.team], 1.6 + this.lead * (index17 ? 1.1 : -1.1) + this.lamp(item29));
      item29.update(value4, value7 && value7.model.root.parent ? value7.model.rig.bones.head.getWorldPosition(this.gaze) : null);
    });
  }
  select(value4) {
    const matches = this.scene === "locker";
    const {
      at
    } = this.p;
    const values2 = this.lineup();
    const matches2 = values2.length > 0;
    const value5 = this.p.focus?.body.height ?? 1.95;
    const ratio = (value5 - 1.65) / .5;
    const fov = matches || at ? 25 : 29;
    const focus = this.focus;
    let result2 = 0;
    let result3 = value5 * .85;
    let result4 = 0;
    if (focus && !matches2) {
      const {
        head,
        hips,
        footL,
        footR
      } = focus.model.rig.bones;
      result3 = head.getWorldPosition(this.look).y;
      if (at !== "face") {
        hips.getWorldPosition(this.look);
      }
      result2 = this.look.x + (at === "face" ? head.getWorldDirection(this.gaze).x * .1 : 0);
      if (at === "feet") {
        const value6 = footL.getWorldPosition(this.look).x;
        const value7 = footR.getWorldPosition(this.look).x;
        result2 = (value6 + value7) / 2;
        result4 = Math.abs(value6 - value7);
      }
    }
    const value8 = matches2 ? 6.6 : at === "face" ? matches ? .37 : .64 : at ? matches ? clamp(result4 + .34, .62, .92) : .95 : matches ? lerp(.8, .96, ratio) : 1.7;
    const value9 = at === "face" ? .66 : at ? .78 : matches ? value5 * .76 : 2.62;
    let dist = this.fit(value8, value9, fov);
    if (matches2) {
      dist = Math.min(dist, 13);
    }
    const value10 = this.p.insetB ?? 0;
    const value11 = value10 > 0 && !matches2 && !at;
    const value12 = 1 - value10 - .055;
    if (value11) {
      dist = this.fit(lerp(1.2, 1.42, ratio), (value5 + .2) / value12, fov);
    }
    const value13 = 2 * dist * Math.tan(MathUtils.degToRad(fov) / 2);
    const value14 = focus?.hair ?? .32;
    const value15 = at === "face" ? result3 + value14 / 2 - value13 * .1 : at ? .26 : value11 ? value5 * .5 + .07 : matches ? result3 + value14 - value13 * .455 : 1.12;
    this.compose(value4, {
      x: result2,
      y: value15,
      h: at === "feet" ? .66 : value11 ? 1.1 : matches || at ? value15 + .05 : 1.28,
      dist,
      fov,
      up: value11 ? (value10 - .055) / 2 : 0
    });
    const value16 = at ? .25 : 1;
    const point = this.view;
    this.cam.position.set(point.x + this.pointer.sx * .22 * value16, point.h - this.pointer.sy * .08 * value16, point.dist);
    this.cam.lookAt(this.look.set(point.x, point.y, 0));
    for (const item28 of values2) {
      const value17 = this.actor(item28.def);
      if (!(!value17 || value17 === this.focus)) {
        value17.clip = "idle_cool";
        value17.place(this.studio.scene, item28.x, item28.z, item28.yaw);
        value17.model.setTeamLight(this.crew[item28.team], 1.5 + this.lamp(value17));
        value17.update(value4, null);
      }
    }
    if (!focus) {
      return;
    }
    this.spin += value4 * (matches || at ? .28 : 0);
    const value18 = matches || at ? Math.sin(this.spin) * (at === "face" ? .3 : .55) - this.pointer.sx * (at ? .6 : .9) : -.12 + this.pointer.sx * .2;
    const value19 = (this.p.insetR ?? 0) > (this.p.insetL ?? 0) ? .22 : -.22;
    focus.clip = this.p.clip ?? "idle_ready";
    focus.place(this.studio.scene, 0, 0, value19 + value18);
    focus.model.setTeamLight(this.studio.ringColor, 1.35 + this.lamp(focus));
    focus.update(value4, this.gaze.copy(this.cam.position));
  }
  lamp(value4) {
    const value5 = this.world.gentle ? 0 : Math.max(0, 1 - value4.on / modelFadeSeconds);
    return 5 * value5 * value5;
  }
  podium(value4) {
    this.compose(value4, {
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
      const value5 = this.actor(first);
      if (!value5) {
        return;
      }
      const value6 = (second === 0 ? 0 : second === 1 ? -1 : 1) * .95;
      value5.clip = this.p.clip ?? "win";
      value5.place(this.studio.scene, value6, second === 0 ? .25 : -.25, -value6 * .24);
      value5.model.setTeamLight(this.studio.ringColor, 1.4 + this.lamp(value5));
      value5.update(value4, null);
    });
  }
}

export { MenuStage }
