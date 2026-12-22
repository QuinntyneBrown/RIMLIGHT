// HUD elements, team score and marker positions. See issues 092.

import { teamLights, teamOf, teamSize } from '../../catalog/rules.js'
import { teamLabels } from '../../presentation/teams.js'
import { mixHex, shadeTeam } from './palette.js'

function teamCaption(app, config, team) {
  const value = config.athletes.slice(team * teamSize, team * teamSize + teamSize);
  const crew = value[0]?.crew;
  if (crew && value.every(item => item.crew === crew)) {
    const entry = app.crews.find(record => record.id === crew);
    if (entry) {
      return entry.name.toUpperCase();
    }
  }
  return teamLabels(app.profile.settings.colorblind)[team];
}
// Use the active device for solo play and resolve multiplayer prompts by setup slot or local athlete order, using device order if no online assignment exists and the active device if lookup fails.
function playerDevice(app, scene, athleteId) {
  if (scene.localAthletes.length < 2) {
    return app.input.active;
  }
  const devices = app.input.devices();
  const setup = app.match?.setup;
  const localIndex = scene.localAthletes.indexOf(scene.view.slots[athleteId]?.athlete ?? -1);
  const deviceId = setup ? setup.humans[athleteId]?.device : app.onlineDevices?.[localIndex] ?? devices[localIndex]?.id;
  return devices.find(record => record.id === deviceId) ?? app.input.active;
}
function localSeatIds(scene) {
  const items = [];
  scene.view.slots.forEach((item, index) => {
    if (scene.localAthletes.includes(item.athlete)) {
      items.push(index);
    }
  });
  return items;
}
function seatColor(environment, config, seat) {
  const value = config.slots[seat]?.team ?? 0;
  let result = 0;
  for (let index = 0; index < seat; index++) {
    if (config.slots[index].team === value) {
      result++;
    }
  }
  const value2 = environment.team[value];
  if (result === 0) {
    return value2;
  }
  if (result === 1) {
    if (value === 0) {
      return shadeTeam(value2, 19, .12);
    }
    return shadeTeam(value2, -36, .08);
  }
  if (value === 0) {
    return shadeTeam(value2, -26, .06);
  }
  return shadeTeam(value2, 32, .09);
}
const athleteCaption = (config, index) => config.athletes[index]?.nick.toUpperCase() ?? "";
const localPlayer = (scene, athleteId) => scene.localAthletes.includes(athleteId);
const localTeam = (scene, team) => scene.localAthletes.some(item => teamOf(item) === team);
function applyTeamPalette(element, palette) {
  palette.forEach((item, index) => {
    element.style.setProperty(`--t${index}`, item);
    element.style.setProperty(`--t${index}-soft`, mixHex(item, "#ffffff", .55));
    element.style.setProperty(`--t${index}-deep`, mixHex(item, "#0b0a12", .45));
  });
}
const defaultPalette = () => [teamLights.hot, teamLights.cold];

export { applyTeamPalette, athleteCaption, defaultPalette, localPlayer, localSeatIds, localTeam, playerDevice, seatColor, teamCaption }
