// Application wiring and lifecycle across modes. See issues 018, 091, 095, 096, 119, 006.

import { crews, roster } from '../catalog/roster.js'
import { courts } from '../catalog/courts.js'
import { createInputRouter } from '../input/router.js'
import { createAudioService } from '../audio/service.js'
import { createRoomClient } from '../online/transports/client.js'
import { loadPlayerProfile, savePlayerProfile } from '../profile/storage.js'
import { Plane, Raycaster, Vector2, Vector3 } from 'three'
import { FramePacer, RefreshEstimator, createQualityGovernor, frameDivisor, initialQuality, readQualityCache } from '../render/quality.js'
import { portraitKey, readPortraits, savePortraits } from '../athletes/portraits.js'
import { Graphics, sharedSceneUniforms } from '../render/graphics.js'
import { CourtScene } from '../courts/scene.js'
import { MenuStage } from '../presentation/stage.js'
import { FrameRateCounter } from './frame.js'
import { mountUiWithLoadingScreen } from '../ui/routes.js'
import { repaintAthleteAtlases } from '../athletes/atlas.js'
import { courtPreviewPath, rosterPortraitPath } from '../presentation/images.js'
import { loadMotion } from '../motion/load.js'
import { matchPhases, neutralCommand } from '../catalog/rules.js'
import { closeMatch, configureLineup, openMatch, restoreStage, startLocalMatch } from './open-match.js'
import { leaveMatch, pauseMatch, pauseOnDisconnect, restartMatch, restoreDisplay } from './interruptions.js'
import { aimAtPlayer, passTargets, projectToCourt } from './aiming.js'
import { rumbleOnContact, rumbleOnEvent } from './feedback.js'
import { advanceMatch, anySeatPressed, pollReplaySkip, showReplayLabel } from './match-frame.js'
import { recordResult } from './settlement.js'

// Preload the countdown court, compare session references to avoid reopening the same match and close live online play when the session clears.
class GameApplication {
  roster = roster;
  crews = crews;
  courts = courts;
  input = createInputRouter();
  audio = createAudioService();
  net = createRoomClient();
  gfx;
  world;
  stage;
  profile = loadPlayerProfile();
  onlineDevices = [];
  ui;
  live = null;
  spot = new Vector3();
  side = (first, second) => {
    const camera = this.live?.view.camera;
    if (!camera) {
      return 0;
    }
    const point = this.spot.set(first, 1, second).applyMatrix4(camera.matrixWorldInverse);
    return point.x / (Math.max(2, -point.z) * Math.tan(camera.fov * Math.PI / 360) * camera.aspect);
  };
  listeners = new Set();
  governor;
  refresh = new RefreshEstimator();
  pace = new FramePacer(this.refresh);
  meter;
  asked = 0;
  last = 0;
  time = 0;
  token = 0;
  opening = -1;
  back = null;
  saveTimer = 0;
  onlineSession = null;
  raising = null;
  portraits = readPortraits(this.profile.customs);
  sitters = [];
  posing = false;
  mark = document.createElement("div");
  faces = [];
  slip = document.createElement("p");
  slipTimer = 0;
  told = false;
  padsOn = new Set();
  skipArmed = false;
  ray = new Raycaster();
  ndc = new Vector2();
  floor = new Plane(new Vector3(0, 1, 0), 0);
  hit = new Vector3();
  cursorHit = {
    x: 0,
    z: 0
  };
  ctx = {
    camYaw: 0,
    cursor: null,
    athlete: {
      x: 0,
      z: 0
    },
    mates: null
  };
  mates = [{
    x: 0,
    z: 0
  }, {
    x: 0,
    z: 0
  }];
  constructor(canvas, uiRoot) {
    const settings = this.profile.settings;
    const initialEstimate = readQualityCache() ?? initialQuality();
    this.gfx = new Graphics(canvas, settings.quality === "auto" ? initialEstimate.quality : settings.quality);
    if (settings.quality === "auto") {
      this.gfx.dynamicScale = initialEstimate.scale;
    }
    this.world = new CourtScene(this.gfx);
    this.stage = new MenuStage(this.gfx, this.world);
    this.governor = createQualityGovernor(this.gfx, () => this.profile.settings.quality === "auto", {
      refresh: this.refresh,
      every: () => this.every,
      mirrored: () => this.world.court?.mirrored ?? false
    });
    this.governor.hold();
    this.meter = new FrameRateCounter(uiRoot);
    if (new URLSearchParams(location.search).has("perf")) {
      this.governor.overlay(true);
    }
    this.applySettings();
    this.resize();
    window.addEventListener("resize", () => this.resize());
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        this.pause(true);
      }
    });
    window.addEventListener("blur", () => this.pause(true));
    window.addEventListener("pagehide", () => this.flush());
    this.input.onChange(() => {
      this.greetPads();
      this.guardDevices();
      this.emit();
    });
    this.net.onChange(() => {
      this.followRoom();
      this.emit();
    });
    this.ui = mountUiWithLoadingScreen(uiRoot, this);
    this.mark.className = "replay-mark";
    this.mark.append(document.createElement("b"), document.createElement("span"));
    this.mark.firstChild.textContent = "Replay";
    uiRoot.append(this.mark);
    this.slip.className = "app-note";
    this.slip.setAttribute("role", "status");
    uiRoot.append(this.slip);
    canvas.addEventListener("webglcontextlost", () => this.pause(true));
    this.gfx.onRestored = () => restoreDisplay(this, repaintAthleteAtlases);
  }
  awake = Promise.resolve();
  async boot() {
    this.asked = this.last = performance.now();
    requestAnimationFrame(this.frame);
    await (this.awake = this.stage.prepare((first, second) => this.ui.loading(first, second)));
    this.ui.loading(1, "");
    this.governor.reset();
    for (const item26 of roster) {
      const image = new Image();
      image.src = rosterPortraitPath(item26.id);
      this.faces.push(image);
    }
    loadMotion().catch(() => {});
    this.photograph();
  }
  character(id) {
    return roster.find(record => record.id === id) ?? this.profile.customs.find(record => record.id === id) ?? this.net.lobby?.customs[id] ?? roster[0];
  }
  portrait(id) {
    const athlete = this.character(id);
    if (roster.includes(athlete)) {
      return rosterPortraitPath(athlete.id);
    }
    const portraitKey2 = portraitKey(athlete);
    const cachedImage = this.portraits.get(portraitKey2);
    if (cachedImage) {
      return cachedImage;
    }
    const queueIndex = this.sitters.indexOf(athlete);
    if (queueIndex >= 0) {
      this.sitters.splice(queueIndex, 1);
    }
    if (queueIndex >= 0 || cachedImage === undefined) {
      this.sitters.unshift(athlete);
    }
    this.portraits.set(portraitKey2, "");
    this.pose();
    return "";
  }
  photograph() {
    for (const custom of this.profile.customs) {
      this.portrait(custom.id);
    }
  }
  sitter() {
    const session = this.live?.session;
    const eligibleIndex = session ? session.view.phase === matchPhases.Intro ? this.sitters.findIndex(record => session.cfg.athletes.some(record2 => record2.id === record.id)) : -1 : 0;
    if (eligibleIndex < 0) {
      return undefined;
    }
    return this.sitters.splice(eligibleIndex, 1)[0];
  }
  async pose() {
    if (!this.posing) {
      this.posing = true;
      for (let index16 = this.sitter(); index16; index16 = this.sitter()) {
        const value4 = await this.stage.photo(index16).catch(() => "");
        if (value4) {
          this.portraits.set(portraitKey(index16), value4);
          savePortraits(this.portraits, this.profile.customs);
          this.emit();
        }
      }
      this.posing = false;
    }
  }
  courtImage(court) {
    return courtPreviewPath(court);
  }
  updateProfile(changes) {
    this.profile = {
      ...this.profile,
      ...changes
    };
    if (changes.customs) {
      this.photograph();
    }
    this.queueSave();
    this.emit();
  }
  updateSettings(changes) {
    this.profile = {
      ...this.profile,
      settings: {
        ...this.profile.settings,
        ...changes
      }
    };
    this.applySettings();
    this.queueSave();
    this.emit();
  }
  queueSave() {
    window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => this.flush(), 250);
  }
  flush() {
    window.clearTimeout(this.saveTimer);
    if (!(savePlayerProfile(this.profile) || this.told)) {
      this.told = true;
      this.note("Your browser does not let me save. Everything lasts for this visit only.");
    }
  }
  applySettings() {
    const settings = this.profile.settings;
    this.audio.setVolumes(settings.volumes);
    if (settings.bindings) {
      this.input.setBindings(settings.bindings);
    }
    const resolvedQuality = settings.quality === "auto" ? this.governor?.quality ?? this.gfx.quality : settings.quality;
    if (resolvedQuality !== this.gfx.quality) {
      this.gfx.setQuality(resolvedQuality);
    }
    this.world.gentle = settings.reduceFlashing;
    document.documentElement.style.setProperty("--hud-scale", String(settings.hudScale));
    document.documentElement.classList.toggle("alt-lights", settings.colorblind);
    this.meter.show(settings.showFps);
    this.stage.setLights(settings.colorblind);
    this.live?.view.applySettings(settings);
  }
  note(message, seconds = 5.2) {
    this.slip.textContent = message;
    this.slip.classList.add("on");
    window.clearTimeout(this.slipTimer);
    this.slipTimer = window.setTimeout(() => this.slip.classList.remove("on"), seconds * 1e3);
  }
  onChange(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  emit() {
    for (const item26 of [...this.listeners]) {
      item26();
    }
  }
  get match() {
    const liveMatch = this.live;
    return liveMatch && {
      mode: liveMatch.mode,
      cfg: liveMatch.session.cfg,
      setup: liveMatch.setup,
      visual: liveMatch.view,
      paused: liveMatch.paused
    };
  }
  configFor(setup) {
    return configureLineup(this, setup);
  }
  startLocal(setup) {
    return startLocalMatch(this, setup);
  }
  open(mode, setup, devices, startSession, config) {
    return openMatch(this, mode, setup, devices, startSession, config);
  }
  unwind() {
    return restoreStage(this);
  }
  close() {
    return closeMatch(this);
  }
  pause(paused) {
    return pauseMatch(this, paused);
  }
  restart() {
    return restartMatch(this);
  }
  quit() {
    return leaveMatch(this);
  }
  followRoom() {
    const session = this.net.session;
    const nextCourtId = this.net.lobby?.phase === "starting" ? this.net.lobby.nextCourt : null;
    if (nextCourtId && !this.live && nextCourtId !== this.raising) {
      this.raising = nextCourtId;
      this.audio.prepare?.(nextCourtId);
      this.world.load(nextCourtId).catch(() => {});
    }
    if (!nextCourtId) {
      this.raising = null;
    }
    if (session !== this.onlineSession) {
      if (this.onlineSession = session, session) {
        const items = session.localSlots.map((item26, index16) => session.localSlots.length === 1 ? null : this.onlineDevices[index16] ?? this.input.devices()[index16]?.id ?? null);
        this.open("online", null, items, () => session, session.cfg);
      } else {
        if (this.live?.mode === "online") {
          this.token++;
          this.close();
          this.unwind();
          this.audio.playMusic("menu", 1.2);
        }
      }
    }
  }
  localAthletes(session) {
    return session.localSlots.map(item26 => session.view.slots[item26]?.athlete ?? session.cfg.slots[item26].athlete);
  }
  greetPads() {
    for (const item26 of this.input.devices()) {
      if (!(item26.kind !== "pad" || item26.connected === this.padsOn.has(item26.id))) {
        if (item26.connected) {
          this.padsOn.add(item26.id);
        } else {
          this.padsOn.delete(item26.id);
        }
        this.note(item26.connected ? `${item26.label} is ready.` : `${item26.label} is gone.`);
      }
    }
  }
  guardDevices() {
    return pauseOnDisconnect(this);
  }
  deviceFor(match, seatIndex) {
    return match.devices[seatIndex] ?? this.input.active.id;
  }
  sample = (first, ago) => {
    const match = this.live;
    if (!match || match.paused) {
      return neutralCommand;
    }
    const value4 = match.session.localSlots.indexOf(first);
    const point = match.session.view.athletes[match.session.view.slots[first].athlete];
    this.ctx.ago = ago;
    this.ctx.camYaw = match.view.cam.stickYaw;
    this.ctx.cursor = this.cursorOnFloor(match.view.camera);
    this.ctx.athlete.x = point.x;
    this.ctx.athlete.z = point.z;
    this.ctx.mates = this.matesOf(match.session.view, point.id);
    if (this.ctx.cursor) {
      this.ctx.cursor = this.onMate(match.view.camera, this.ctx.cursor);
    }
    return this.input.sample(this.deviceFor(match, value4), this.ctx);
  };
  matesOf(state, athleteId) {
    return passTargets(this, state, athleteId);
  }
  onMate(camera, cursor) {
    return aimAtPlayer(this, camera, cursor);
  }
  cursorOnFloor(camera) {
    return projectToCourt(this, camera);
  }
  rumble(liveMatch, event) {
    return rumbleOnEvent(this, liveMatch, event);
  }
  thud(match, athleteId, strong, weak, duration) {
    return rumbleOnContact(this, match, athleteId, strong, weak, duration);
  }
  resize() {
    this.gfx.resize(window.innerWidth, window.innerHeight);
    this.live?.view.resize(this.gfx.aspect);
    this.stage.resize(this.gfx.aspect);
  }
  get every() {
    const frameRate = this.profile.settings.frameRate;
    if (frameRate === "max") {
      return 1;
    }
    return frameDivisor(this.refresh.display, Number(frameRate));
  }
  frame = value4 => {
    requestAnimationFrame(this.frame);
    this.refresh.observe(value4 - this.asked, this.governor.idle);
    this.asked = value4;
    const value5 = value4 - this.last;
    const every = this.every;
    if (every > 1 && value5 < (every - .5) * this.refresh.display) {
      return;
    }
    this.last = value4;
    const time = this.pace.next(value5);
    this.time += time;
    const matches = this.opening === this.token;
    if (!matches) {
      this.governor.begin(value5 / 1e3);
    }
    this.input.update(time);
    sharedSceneUniforms.uBeat.value = this.audio.beat.phase;
    if (this.live) {
      this.matchFrame(this.live, time);
    } else {
      this.audio.update(time, {
        hype: .2,
        lightsOut: this.world.dark,
        slow: 1,
        paused: false,
        x: 0,
        z: 0,
        state: null
      });
      if (!matches) {
        this.stage.update(time, this.time);
      }
      this.ui.update(time, null);
    }
    if (!matches) {
      this.governor.end();
    }
    this.meter.tick(value4, this.gfx, this.refresh);
  };
  matchFrame(match, dt) {
    return advanceMatch(this, match, dt);
  }
  pressed(match, buttons) {
    return anySeatPressed(this, match, buttons);
  }
  watchSkip(match) {
    return pollReplaySkip(this, match);
  }
  showReplayMark(visible) {
    return showReplayLabel(this, visible);
  }
  record(liveMatch) {
    return recordResult(this, liveMatch);
  }
  // Resolve to whether the browser accepted the change. Requests can be refused without a recent click or key press.
  async toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen({
          navigationUI: "hide"
        });
      }
      return true;
    } catch {
      return false;
    }
  }
}

export { GameApplication }
