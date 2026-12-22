// Match integration — feedback. See issues 089, 091, 094, 095, 096.

import { specialKinds } from '../catalog/lookups.js'

function rumbleOnEvent(app, liveMatch, event) {
  if (!app.profile.settings.vibration) {
    return;
  }
  const state = liveMatch.session.view;
  liveMatch.session.localSlots.forEach((item26, index16) => {
    const athlete = state.slots[item26].athlete;
    const matches = event.a === athlete;
    const matches2 = event.b === athlete;
    if (!matches && !matches2) {
      return;
    }
    const apply3 = (x, y, z) => app.input.rumble(app.deviceFor(liveMatch, index16), x, y, z);
    switch (event.type) {
      case "dunk":
      case "oop":
        apply3(.9, .7, 260);
        break;
      case "dunkMiss":
        apply3(.7, .2, 160);
        break;
      case "block":
        apply3(.8, .5, 180);
        break;
      case "poster":
        apply3(1, .8, 320);
        break;
      case "steal":
      case "intercept":
        apply3(.4, .7, 120);
        break;
      case "knocked":
      case "ankles":
        apply3(matches2 ? .8 : .3, .5, matches2 ? 260 : 120);
        break;
      case "shove":
        if (matches2) {
          apply3(.6, .3, 140);
        }
        break;
      case "release":
        if (event.k === 0 && matches) {
          apply3(0, .5, 50);
        }
        break;
      case "lightsOut":
        apply3(1, 1, 500);
        break;
      case "special":
        apply3(1, .7, event.v === specialKinds.Quake ? 700 : 320);
        break;
      case "catch":
        if (matches) {
          apply3(0, .25, 40);
        }
        break;
    }
  });
}
function rumbleOnContact(app, match, athleteId, strong, weak, duration) {
  if (app.profile.settings.vibration) {
    match.session.localSlots.forEach((item26, index16) => {
      if (match.session.view.slots[item26].athlete === athleteId) {
        app.input.rumble(app.deviceFor(match, index16), strong, weak, duration);
      }
    });
  }
}

export { rumbleOnContact, rumbleOnEvent }
