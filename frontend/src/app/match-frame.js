// Match integration — match-frame. See issues 089, 091, 094, 095, 096.

import { cameraChoices } from '../input/bindings.js'
import { emptyEvents, resultDelaySeconds, resultSkipSeconds } from './timing.js'
import { inputButtons, matchPhases } from '../catalog/rules.js'
import { actionGlyph } from '../ui/hud/glyphs.js'

function advanceMatch(app, match, dt) {
  for (const item26 of app.input.takeSystemEvents()) {
    if (item26.action === "pause" && !match.paused && !match.reported) {
      app.pause(true);
    } else if (item26.action === "camera" && !match.paused) {
      const cameraChoice = cameraChoices[(cameraChoices.findIndex(item28 => item28.v === app.profile.settings.camera) + 1) % cameraChoices.length];
      app.updateSettings({
        camera: cameraChoice.v
      });
      app.note(`Camera: ${cameraChoice.label}`, 1.6);
    }
  }
  if (match.view.replaying) {
    app.watchSkip(match);
  } else {
    if (match.over > resultSkipSeconds && !match.reported && app.pressed(match, inputButtons.SHOOT | inputButtons.PASS | inputButtons.TRICK)) {
      match.over = resultDelaySeconds;
    }
  }
  const sessionEvents = match.view.replaying && !match.session.online ? emptyEvents : match.session.advance(dt, app.sample);
  const liveEvents = match.view.replaying ? emptyEvents : sessionEvents;
  match.view.setLocal(app.localAthletes(match.session));
  const presentationEvents = match.view.frame(match.paused && !match.session.online ? 0 : dt, app.time, match.session.view, liveEvents, !match.session.online);
  for (const presentationEvent of presentationEvents) {
    app.audio.onEvent(presentationEvent);
    if (!match.view.replaying) {
      app.ui.onEvent(presentationEvent, match.view);
      app.rumble(match, presentationEvent);
    }
  }
  for (const item27 of match.view.beats.list) {
    app.audio.onBeat?.(item27, match.view.localAthletes.includes(item27.a));
    if (!match.view.replaying) {
      if (item27.type === "down") {
        app.thud(match, item27.a, 1, .4, 170);
      } else {
        if (item27.type === "dash") {
          app.thud(match, item27.a, .1, .4 * item27.v, 70);
        }
      }
    }
  }
  app.showReplayMark(match.view.replaying);
  const state = match.session.view;
  app.audio.update(dt, {
    hype: app.world.hype,
    lightsOut: app.world.dark,
    slow: match.view.replaying ? app.world.facts.pace ?? 1 : state.slow || 1,
    paused: match.paused,
    x: match.view.cam.focus.x,
    z: match.view.cam.focus.z,
    side: app.side,
    state
  });
  app.ui.update(dt, match.view);
  if (state.phase === matchPhases.GameOver && !match.view.replaying) {
    match.over += dt;
    if (match.over > resultDelaySeconds && !match.reported) {
      match.reported = true;
      app.record(match);
      app.input.setMode("ui");
      app.audio.playMusic("results", 1.5);
      app.ui.results(state, match.session.cfg, match.mode);
      app.emit();
    }
  }
}
function pollReplaySkip(app, match) {
  if (app.pressed(match, -34)) {
    match.view.skipReplay();
    app.input.settle?.();
  }
}
function showReplayLabel(app, visible) {
  const documentRoot = document.documentElement;
  if (documentRoot.classList.contains("replaying") !== visible) {
    documentRoot.classList.toggle("replaying", visible);
    app.skipArmed = false;
    if (!visible) {
      app.input.settle?.();
    }
    if (visible) {
      app.mark.lastChild.innerHTML = `${actionGlyph(app, "shoot")} to skip`;
    }
  }
}
function anySeatPressed(app, match, buttons) {
  const anySeatPressed = match.session.localSlots.some((item26, index16) => {
    app.ctx.cursor = null;
    app.ctx.ago = 0;
    return (app.input.sample(app.deviceFor(match, index16), app.ctx).buttons & buttons) !== 0;
  });
  const freshPress = anySeatPressed && app.skipArmed;
  app.skipArmed = !anySeatPressed;
  return freshPress;
}

export { advanceMatch, anySeatPressed, pollReplaySkip, showReplayLabel }
