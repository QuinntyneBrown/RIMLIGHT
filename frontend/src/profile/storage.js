// Profile schema, filtering, migration and save retry. See issues 016.

import { defaultPlayerName } from '../online/protocol/fields.js'
import { cameraChoices, distanceChoices } from '../input/bindings.js'
import { courts } from '../catalog/courts.js'
import { validateAthlete } from '../catalog/validation.js'
import { roster } from '../catalog/roster.js'

// Keep the same localStorage key for profile reads and writes even when the keyboard layout version changes.
const profileKey = "rimlight.profile.v1";
// Check only the first 12 saved slots so rejected entries still count toward the limit.
const maxCustomPlayers = 12;
// Store portraits separately so a failed profile write can evict them and retry once with the same serialized profile.
const portraitCacheKey = "rimlight.faces.v1";
const portraitCacheLimit = 3e5;
// Create fresh settings for startup and reset with five volume levels, reduced flashing based on the motion preference and no saved binding overrides.
const defaultSettings = () => ({
  volumes: {
    master: 1,
    music: .6,
    sfx: .9,
    crowd: .7,
    voice: .8
  },
  quality: "auto",
  frameRate: "max",
  showFps: false,
  camera: "playmaker",
  cameraDistance: "normal",
  shake: 1,
  reduceFlashing: typeof matchMedia == "function" && matchMedia("(prefers-reduced-motion: reduce)").matches,
  vibration: true,
  shotMeter: true,
  nameTags: true,
  hints: true,
  trash: "plenty",
  hudScale: 1,
  colorblind: false,
  bindings: null,
  keys: bindingVersion
});
const emptyRecords = () => ({
  games: 0,
  wins: 0,
  points: 0,
  dunks: 0,
  ankles: 0,
  lightsOut: 0,
  bestRun: 0
});
// Start PLAYER 1 with fresh settings, zeroed records, no campaign or custom players and the tutorial still pending.
const createDefaultProfile = () => ({
  name: defaultPlayerName,
  settings: defaultSettings(),
  circuit: null,
  customs: [],
  records: emptyRecords(),
  tutorialDone: false
});
// Exclude null, arrays and primitive values before reading fields from parsed profile or portrait data.
const isRecord = value => typeof value == "object" && value !== null && !Array.isArray(value);
// Clamp finite numbers to the inclusive bounds and return the fallback unchanged for all other values.
const boundedNumber = (value, fallback, min, max) => typeof value == "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
// Accept only boolean flags so strings and numbers cannot override the supplied default.
const booleanOr = (value, fallback) => typeof value == "boolean" ? value : fallback;
// Keep only supported option values so a numeric frame rate such as 60 falls back to max while the string "60" is valid.
const memberOr = (value, choices, fallback) => choices.includes(value) ? value : fallback;
// Set keys to numeric version 2 on fresh and restored settings so subsequent loads skip migration for that exact version.
const bindingVersion = 2;
// List the old and new key sequences for Pass and Lights Out so the migration moves KeyF to Pass and assigns KeyV to Lights Out.
const oldBindings = [["pass", "Mouse2,KeyK", ["KeyF", "Mouse2", "KeyK"]], ["lights", "KeyF,Mouse1", ["KeyV", "Mouse1"]]];
// Replace Pass and Lights Out in a copy of the primary map only when both legacy sequences match after string conversion and no primary binding array already uses KeyV.
function migrateBindings(bindings) {
  const primary = bindings.kbm;
  if (oldBindings.every(([item, item2]) => String(primary[item]) === item2) && !Object.values(primary).some(item => Array.isArray(item) && item.includes("KeyV"))) {
    return {
      ...bindings,
      kbm: {
        ...primary,
        ...Object.fromEntries(oldBindings.map(([item,, item2]) => [item, [...item2]]))
      }
    };
  }
  return bindings;
}
// Clamp volumes and shake to 0–1 and HUD scale to 0.85–1.5, switch Street to Playmaker when distance is absent and require all three device maps before checking the layout version.
function sanitizeSettings(saved) {
  const defaults = defaultSettings();
  if (!isRecord(saved)) {
    return defaults;
  }
  const volumes = isRecord(saved.volumes) ? saved.volumes : {};
  const cameraCandidate = saved.cameraDistance === undefined && saved.camera === "street" ? defaults.camera : saved.camera;
  return {
    volumes: {
      master: boundedNumber(volumes.master, defaults.volumes.master, 0, 1),
      music: boundedNumber(volumes.music, defaults.volumes.music, 0, 1),
      sfx: boundedNumber(volumes.sfx, defaults.volumes.sfx, 0, 1),
      crowd: boundedNumber(volumes.crowd, defaults.volumes.crowd, 0, 1),
      voice: boundedNumber(volumes.voice, defaults.volumes.voice, 0, 1)
    },
    quality: memberOr(saved.quality, ["auto", "low", "medium", "high", "ultra"], defaults.quality),
    frameRate: memberOr(saved.frameRate, ["max", "60", "30"], defaults.frameRate),
    showFps: booleanOr(saved.showFps, defaults.showFps),
    camera: memberOr(cameraCandidate, cameraChoices.map(item => item.v), defaults.camera),
    cameraDistance: memberOr(saved.cameraDistance, distanceChoices.map(item => item.v), defaults.cameraDistance),
    shake: boundedNumber(saved.shake, defaults.shake, 0, 1),
    reduceFlashing: booleanOr(saved.reduceFlashing, defaults.reduceFlashing),
    vibration: booleanOr(saved.vibration, defaults.vibration),
    shotMeter: booleanOr(saved.shotMeter, defaults.shotMeter),
    nameTags: booleanOr(saved.nameTags, defaults.nameTags),
    hints: booleanOr(saved.hints, defaults.hints),
    trash: memberOr(saved.trash, ["off", "some", "plenty"], defaults.trash),
    hudScale: boundedNumber(saved.hudScale, defaults.hudScale, .85, 1.5),
    colorblind: booleanOr(saved.colorblind, defaults.colorblind),
    bindings: isRecord(saved.bindings) && isRecord(saved.bindings.kbm) && isRecord(saved.bindings.kb2) && isRecord(saved.bindings.pad) ? saved.keys === bindingVersion ? saved.bindings : migrateBindings(saved.bindings) : null,
    keys: bindingVersion
  };
}
// Filter and deduplicate squad and beaten court IDs, preserving active order and repeats but discarding the circuit unless exactly three distinct squad members remain active.
function sanitizeCircuit(saved, knownPlayer) {
  if (!isRecord(saved) || !Array.isArray(saved.squad) || !Array.isArray(saved.active)) {
    return null;
  }
  const squad = [...new Set(saved.squad.filter(item => typeof item == "string" && knownPlayer(item)))];
  const activeIds = saved.active.filter(item => typeof item == "string" && squad.includes(item));
  if (new Set(activeIds).size !== 3) {
    return null;
  }
  const knownCourtIds = new Set(courts.map(record => record.id));
  const beatenCourtIds = Array.isArray(saved.beaten) ? [...new Set(saved.beaten.filter(item => typeof item == "string" && knownCourtIds.has(item)))] : [];
  return {
    squad,
    active: activeIds,
    beaten: beatenCourtIds,
    difficulty: Math.round(boundedNumber(saved.difficulty, 1, 0, 3)),
    finished: booleanOr(saved.finished, false)
  };
}
// Keep the first valid custom for each ID outside the built-in roster before checking the circuit, limit the trimmed name to 14 UTF-16 code units and round records after clamping them between zero and one billion.
function sanitizeProfile(saved) {
  const defaults = createDefaultProfile();
  if (!isRecord(saved)) {
    return defaults;
  }
  const customs = [];
  if (Array.isArray(saved.customs)) {
    for (const item of saved.customs.slice(0, maxCustomPlayers)) {
      const value = validateAthlete(item);
      if (value.ok && !customs.some(record => record.id === value.def.id) && !roster.some(record => record.id === value.def.id)) {
        customs.push(value.def);
      }
    }
  }
  const isKnownAthleteId = value2 => roster.some(record => record.id === value2) || customs.some(record => record.id === value2);
  const savedRecords = isRecord(saved.records) ? saved.records : {};
  const normalizeRecordCount = value2 => Math.round(boundedNumber(value2, 0, 0, 1e9));
  return {
    name: typeof saved.name == "string" && saved.name.trim() ? saved.name.trim().slice(0, 14) : defaults.name,
    settings: sanitizeSettings(saved.settings),
    circuit: sanitizeCircuit(saved.circuit, isKnownAthleteId),
    customs,
    records: {
      games: normalizeRecordCount(savedRecords.games),
      wins: normalizeRecordCount(savedRecords.wins),
      points: normalizeRecordCount(savedRecords.points),
      dunks: normalizeRecordCount(savedRecords.dunks),
      ankles: normalizeRecordCount(savedRecords.ankles),
      lightsOut: normalizeRecordCount(savedRecords.lightsOut),
      bestRun: normalizeRecordCount(savedRecords.bestRun)
    },
    tutorialDone: booleanOr(saved.tutorialDone, false)
  };
}
// Read rimlight.profile.v1 and normalize its parsed contents, falling back to a fresh profile if the entry is absent or loading throws.
function loadPlayerProfile() {
  try {
    const item = localStorage.getItem(profileKey);
    if (item) {
      return sanitizeProfile(JSON.parse(item));
    }
    return createDefaultProfile();
  } catch {
    return createDefaultProfile();
  }
}
// Serialize the profile once and retry a failed write after evicting rimlight.faces.v1, returning false if the recovery attempt fails.
function savePlayerProfile(profile) {
  const serialized = JSON.stringify(profile);
  try {
    localStorage.setItem(profileKey, serialized);
  } catch {
    try {
      localStorage.removeItem(portraitCacheKey);
      localStorage.setItem(profileKey, serialized);
    } catch {
      return false;
    }
  }
  return true;
}

export { defaultSettings, isRecord, loadPlayerProfile, portraitCacheKey, portraitCacheLimit, savePlayerProfile }
