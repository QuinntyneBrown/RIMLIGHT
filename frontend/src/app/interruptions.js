// Match integration — interruptions. See issues 089, 091, 094, 095, 096.

import { createLocalSession } from '../match/session.js'
import { courts } from '../catalog/courts.js'

function pauseMatch(app, paused) {
  const match = app.live;
  if (!(!match || match.paused === paused || paused && match.reported)) {
    match.session.setPaused(paused);
    match.paused = paused;
    app.input.setMode(paused ? "ui" : "game");
    app.emit();
  }
}
function restartMatch(app) {
  const match = app.live;
  if (!match || !match.setup) {
    return;
  }
  const {
    cfg,
    devices
  } = app.configFor(match.setup);
  match.session.dispose();
  match.session = createLocalSession(cfg, cfg.slots.map((item29, index16) => index16));
  match.devices = devices;
  match.paused = false;
  match.over = 0;
  match.reported = false;
  match.view.reset(cfg, match.session.view, app.localAthletes(match.session));
  app.audio.setCast?.(cfg.athletes.map(item29 => item29.voice));
  app.audio.playMusic(courts.find(record => record.id === cfg.court)?.music ?? null, .8);
  app.input.setMode("game");
  app.emit();
}
function leaveMatch(app) {
  app.token++;
  const matches = app.live?.mode === "online";
  app.close();
  app.unwind();
  if (matches) {
    app.net.leave();
  }
  app.world.setDark(false, undefined, true);
  app.audio.playMusic("menu", 1.2);
  app.emit();
}
function pauseOnDisconnect(app) {
  const live = app.live;
  if (!live || live.paused || live.mode === "online") {
    return;
  }
  const value4 = app.input.devices();
  if (live.devices.some(item29 => item29 !== null && !value4.find(record => record.id === item29)?.connected)) {
    app.pause(true);
  }
}

export { leaveMatch, pauseMatch, pauseOnDisconnect, restartMatch }
