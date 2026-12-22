// Match integration — match-frame. See issues 089, 091, 094, 095, 096.

import { cameraChoices } from '../input/bindings.js'
import { emptyEvents, resultDelaySeconds, resultSkipSeconds } from './timing.js'
import { inputButtons, matchPhases } from '../catalog/rules.js'
import { scoreHelper21 } from '../ui/hud/score.js'

function advanceMatch(app, match, dt) {
  for (const item29 of app.input.takeSystemEvents()) {
    if (item29.action === "pause" && !match.paused && !match.reported) {
      app.pause(true);
    } else if (item29.action === "camera" && !match.paused) {
      const cameraChoice = cameraChoices[(cameraChoices.findIndex(item32 => item32.v === app.profile.settings.camera) + 1) % cameraChoices.length];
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
  const value4 = match.view.replaying && !match.session.online ? emptyEvents : match.session.advance(dt, app.sample);
  const value5 = match.view.replaying ? emptyEvents : value4;
  match.view.setLocal(app.localAthletes(match.session));
  const value6 = match.view.frame(match.paused && !match.session.online ? 0 : dt, app.time, match.session.view, value5, !match.session.online);
  for (const item30 of value6) {
    app.audio.onEvent(item30);
    if (!match.view.replaying) {
      app.ui.onEvent(item30, match.view);
      app.rumble(match, item30);
    }
  }
  for (const item31 of match.view.beats.list) {
    app.audio.onBeat?.(item31, match.view.localAthletes.includes(item31.a));
    if (!match.view.replaying) {
      if (item31.type === "down") {
        app.thud(match, item31.a, 1, .4, 170);
      } else {
        if (item31.type === "dash") {
          app.thud(match, item31.a, .1, .4 * item31.v, 70);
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
  const element = document.documentElement;
  if (element.classList.contains("replaying") !== visible) {
    element.classList.toggle("replaying", visible);
    app.skipArmed = false;
    if (!visible) {
      app.input.settle?.();
    }
    if (visible) {
      app.mark.lastChild.innerHTML = `${scoreHelper21(app, "shoot")} to skip`;
    }
  }
}
function anySeatPressed(app, match, buttons) {
  const value4 = match.session.localSlots.some((item29, index16) => {
    app.ctx.cursor = null;
    app.ctx.ago = 0;
    return (app.input.sample(app.deviceFor(match, index16), app.ctx).buttons & buttons) !== 0;
  });
  const value5 = value4 && app.skipArmed;
  app.skipArmed = !value4;
  return value5;
}

export { advanceMatch, anySeatPressed, pollReplaySkip, showReplayLabel }
