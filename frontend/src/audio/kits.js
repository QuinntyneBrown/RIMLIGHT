// Court and athlete sound recipes, cues and mixer events. See issues 082, 086.

import { courtSoundProfiles, defaultCourtAcoustics } from './soundscapes.js'
import { courtIds } from '../catalog/courts.js'
import { borderMaterials, floorMaterials } from './impacts.js'
import { oneShotIds } from './shots.js'
import { midiFrequency } from './synthesis.js'

const serializeEffectParams = parameters => Object.keys(parameters).sort().map(item => `${item}${parameters[item]}`).join(",");
// Combine the effect name, parameters sorted by key and take index into both the buffer cache key and the synthesis seed.
const createEffectJob = (effect, parameters = {}, take = 0) => {
  const key = `fx:${effect}|${serializeEffectParams(parameters)}|${take}`;
  return {
    key,
    kind: "fx",
    use: effect,
    p: parameters,
    seed: key
  };
};
// Index take keys by cue and intensity band, apply playback defaults and queue each distinct synthesis key once per kit.
class CueKit {
  sounds = new Map();
  jobs = [];
  seen = new Set();
  add(cueId, [effectName, parameterSets, takesPerBand, gainDb, overrides]) {
    this.sounds.set(cueId, {
      takes: parameterSets.map(item26 => Array.from({
        length: takesPerBand
      }, (first, second) => this.need(createEffectJob(effectName, item26, second)))),
      db: gainDb,
      soft: 12,
      cents: 45,
      vary: 1.2,
      prio: 1,
      gap: .04,
      ...overrides
    });
  }
  need(job) {
    if (!this.seen.has(job.key)) {
      this.seen.add(job.key);
      this.jobs.push(job);
    }
    return job.key;
  }
}
const velocityLayers = (...velocities) => velocities.map(item => ({
  v: item
}));
const menuLevelsDb = {
  breaker: 2,
  move: -9,
  confirm: -4,
  back: -5,
  error: -5,
  toggle: -6,
  pick: -3,
  lock: -1,
  ready: -2,
  start: 1,
  countdown: -3,
  whoosh: -8,
  type: -12,
  unlock: 0
};
// Give move, type and toggle four takes and a 25 ms gap, give other UI cues one take and a 60 ms gap, and request the default room impulse.
function buildUiCueKit() {
  const cueKit = new CueKit();
  for (const item of Object.keys(menuLevelsDb)) {
    const value = item === "move" || item === "type" || item === "toggle";
    cueKit.add(item, [`ui.${item}`, [{}], value ? 4 : 1, menuLevelsDb[item], {
      cents: value ? 35 : 0,
      vary: value ? 1 : 0,
      prio: 3,
      gap: value ? .025 : .06
    }]);
  }
  cueKit.need(createEffectJob("impulse", defaultCourtAcoustics.ir));
  return cueKit;
}
// Register shared rim and board impacts, ball handling, movement, clock sounds and three kinds of athlete effort with a 100 ms gap per effort cue.
function buildCommonCourtCueKit() {
  const cueKit = new CueKit();
  cueKit.add("rim", ["rim", velocityLayers(.15, .45, .75, 1), 3, 3, {
    soft: 14,
    prio: 2,
    gap: .05
  }]);
  cueKit.add("board", ["board", velocityLayers(.3, .6, .95), 3, 2, {
    soft: 12,
    prio: 2,
    gap: .05
  }]);
  cueKit.add("palms", ["palms", velocityLayers(.35, .8), 4, -3, {
    soft: 9
  }]);
  cueKit.add("tap", ["palms", [{
    v: .4,
    hands: 1
  }], 3, -6]);
  cueKit.add("slap", ["slap", velocityLayers(.35, .9), 3, -4, {
    soft: 12,
    cents: 60,
    prio: 2
  }]);
  cueKit.add("whip", ["whoosh", [{
    dur: .17,
    f0: 700,
    f1: 3400,
    f2: 1500,
    at: .35,
    q: 1.5
  }, {
    dur: .15,
    f0: 1100,
    f1: 5200,
    f2: 2300,
    at: .3,
    q: 1.6
  }], 3, -6, {
    soft: 6,
    cents: 90
  }]);
  cueKit.add("float", ["whoosh", [{
    dur: .42,
    f0: 420,
    f1: 1500,
    f2: 800,
    at: .4,
    q: 1.2,
    sharp: 1.5
  }], 2, -10, {
    cents: 90
  }]);
  cueKit.add("swipe", ["whoosh", [{
    dur: .2,
    f0: 500,
    f1: 2700,
    f2: 900,
    at: .42,
    q: 1.4
  }], 4, -6, {
    soft: 6,
    cents: 60,
    gap: .05
  }]);
  cueKit.add("swing", ["whoosh", [{
    dur: .36,
    f0: 320,
    f1: 2100,
    f2: 620,
    at: .5,
    q: 1.5
  }], 3, -5, {
    soft: 6,
    cents: 60
  }]);
  cueKit.add("dash", ["whoosh", [{
    dur: .34,
    f0: 240,
    f1: 1500,
    f2: 420,
    at: .2,
    q: 1.1,
    sharp: 1.6
  }, {
    dur: .4,
    f0: 200,
    f1: 1900,
    f2: 480,
    at: .22,
    q: 1.1,
    sharp: 1.6
  }], 3, -7, {
    soft: 5,
    cents: 80
  }]);
  cueKit.add("rise", ["whoosh", [{
    dur: .32,
    f0: 260,
    f1: 2300,
    f2: 3e3,
    at: .96,
    q: 1.1,
    sharp: 2.2
  }, {
    dur: .6,
    f0: 200,
    f1: 2700,
    f2: 3400,
    at: .97,
    q: 1.1,
    sharp: 2.6
  }, {
    dur: .98,
    f0: 150,
    f1: 3200,
    f2: 3900,
    at: .98,
    q: 1.2,
    sharp: 3
  }, {
    dur: 1.5,
    f0: 120,
    f1: 3700,
    f2: 4400,
    at: .985,
    q: 1.2,
    sharp: 3.6
  }], 1, -5, {
    cents: 0,
    prio: 2
  }]);
  cueKit.add("cloth", ["cloth", velocityLayers(.35, .8), 3, -11, {
    soft: 6,
    prio: 0
  }]);
  cueKit.add("snatch", ["snatch", [{}], 3, 0, {
    prio: 2
  }]);
  cueKit.add("swat", ["swat", velocityLayers(.55, 1), 2, 5, {
    soft: 5,
    prio: 3,
    cents: 25
  }]);
  cueKit.add("shove", ["shove", velocityLayers(.45, .9), 2, 1, {
    soft: 6,
    prio: 2
  }]);
  cueKit.add("slam", ["slam", velocityLayers(.4, .62, .82, 1), 2, 7, {
    soft: 7,
    prio: 3,
    cents: 20,
    vary: .5
  }]);
  cueKit.add("clang", ["clang", [{}], 2, 4, {
    prio: 3
  }]);
  cueKit.add("tick", ["tick", velocityLayers(.3, .7, 1), 1, -5, {
    soft: 7,
    cents: 0,
    vary: 0,
    prio: 2
  }]);
  cueKit.add("buzzer", ["buzzer", [{}], 1, 0, {
    cents: 0,
    vary: 0,
    prio: 3
  }]);
  cueKit.add("up", ["effort", [{
    kind: 0,
    v: .5
  }, {
    kind: 0,
    v: .9
  }], 3, -14, {
    soft: 6,
    cents: 70,
    prio: 0,
    gap: .1
  }]);
  cueKit.add("hit", ["effort", [{
    kind: 1,
    v: .6
  }], 4, -11, {
    cents: 70,
    prio: 1,
    gap: .1
  }]);
  cueKit.add("hurt", ["effort", [{
    kind: 2,
    v: .8
  }], 4, -10, {
    cents: 70,
    prio: 1,
    gap: .1
  }]);
  return cueKit;
}
// Request the murmur and two cheer loops alongside reaction takes, claps and whistles, with a 400 ms gap between roar triggers.
function buildCrowdCueKit() {
  const cueKit = new CueKit();
  cueKit.need(createEffectJob("murmur"));
  cueKit.need(createEffectJob("cheer", {
    wild: .3
  }));
  cueKit.add("ooh", ["react", [{
    kind: 0,
    v: .4
  }, {
    kind: 0,
    v: .85
  }], 2, -3, {
    soft: 8,
    prio: 2,
    cents: 30,
    gap: .5
  }]);
  cueKit.add("roar", ["react", [{
    kind: 4,
    v: .6
  }, {
    kind: 3,
    v: 1
  }], 2, 3, {
    soft: 7,
    prio: 3,
    cents: 30,
    gap: .4
  }]);
  cueKit.add("ohh", ["react", [{
    kind: 5,
    v: 1
  }], 3, 5, {
    prio: 3,
    cents: 30,
    gap: 2
  }]);
  cueKit.add("aww", ["react", [{
    kind: 1,
    v: .6
  }], 3, -4, {
    soft: 8,
    prio: 2,
    cents: 30,
    gap: .8
  }]);
  cueKit.add("gasp", ["react", [{
    kind: 2,
    v: .6
  }], 2, -4, {
    prio: 3,
    cents: 30,
    gap: .8
  }]);
  cueKit.add("claps", ["claps", [{}], 4, -10, {
    prio: 1,
    cents: 25,
    vary: .8
  }]);
  cueKit.add("fingers", ["fingers", [{}], 5, -14, {
    prio: 1,
    cents: 60,
    gap: .3
  }]);
  cueKit.need(createEffectJob("cheer", {
    wild: .9,
    n: 46
  }));
  return cueKit;
}
const crowdBedKeys = {
  murmur: createEffectJob("murmur").key,
  low: createEffectJob("cheer", {
    wild: .3
  }).key,
  high: createEffectJob("cheer", {
    wild: .9,
    n: 46
  }).key
};
const ambienceKey = courtId => createEffectJob("bed", {
  court: courtIds.indexOf(courtId)
}).key;
const impulseKey = courtId => createEffectJob("impulse", (courtId ? courtSoundProfiles[courtId] : {
  space: defaultCourtAcoustics
}).space.ir).key;
const courtsUsingWood = new Set(["deepend", "underline", "pier", "morro", "mirage", "lantern"]);
// Map floor and boundary names to recipe indices, select chain or swish and wood or glass sounds, and include the bed and room impulse in the court jobs.
function buildCourtMaterialCueKit(courtId) {
  const cueKit = new CueKit();
  const profile = courtSoundProfiles[courtId];
  const floorIndex = floorMaterials.indexOf(profile.floor);
  const borderIndex = borderMaterials.indexOf(profile.border);
  const floorVariants = (...items) => items.map(item => ({
    floor: floorIndex,
    v: item
  }));
  cueKit.need(createEffectJob("impulse", profile.space.ir));
  cueKit.add("bounce", ["bounce", floorVariants(.25, .6, .95), 4, 1, {
    soft: 14,
    cents: 35,
    prio: 2,
    gap: .05
  }]);
  const woodFlag = courtsUsingWood.has(courtId) ? 1 : 0;
  cueKit.add("crack", ["crack", [{
    wood: woodFlag
  }], 2, 2, {
    prio: 3,
    cents: 30
  }]);
  cueKit.add("shatter", ["shatter", [{
    wood: woodFlag
  }], 1, 6, {
    prio: 3,
    cents: 0,
    vary: 0
  }]);
  cueKit.add("net", [profile.chains ? "chains" : "swish", velocityLayers(.3, .8), 3, profile.chains ? -1 : 0, {
    soft: 6,
    prio: 2,
    gap: .1
  }]);
  cueKit.add("squeak", ["squeak", floorVariants(.4, .9), 4, -10, {
    soft: 7,
    cents: 90,
    prio: 0,
    gap: .09
  }]);
  cueKit.add("step", ["step", floorVariants(.3, .8), 6, -10, {
    soft: 13,
    cents: 80,
    vary: 2.5,
    prio: 0,
    gap: .012
  }]);
  cueKit.add("fence", ["border", [{
    kind: borderIndex,
    v: .35
  }, {
    kind: borderIndex,
    v: .9
  }], 3, 0, {
    soft: 12,
    prio: 2,
    gap: .08
  }]);
  cueKit.add("fall", ["fall", floorVariants(.5, 1), 2, 0, {
    soft: 6,
    prio: 2
  }]);
  cueKit.add("slide", ["slide", [{
    floor: floorIndex
  }], 2, -8, {
    prio: 1
  }]);
  cueKit.need(createEffectJob("bed", {
    court: courtIds.indexOf(courtId)
  }));
  return cueKit;
}
const shotTunings = {
  shiphorn: [48, 1],
  striker: [880, 1.5],
  buoy: [440, 1],
  reverse: [900, 1.5]
};
const tempoSyncedShots = new Set(["drums", "reverse"]);
// Build one-shot takes for scheduled sounds and event responses, tuning selected recipes to the tonic or step duration and skipping drums for recorded music.
function buildAmbienceCueKit(courtId, tuning) {
  const cueKit = new CueKit();
  const profile = courtSoundProfiles[courtId];
  for (const item of [...profile.shots, ...profile.answers]) {
    if (item.id === "drums" && tuning?.real) {
      continue;
    }
    const shotTuning = shotTunings[item.id];
    const record = {
      id: oneShotIds.indexOf(item.use ?? item.id),
      ...item.p,
      ...(shotTuning && tuning ? {
        f: foldFrequency(midiFrequency(tuning.tonic) * shotTuning[1], shotTuning[0], shotTuning[0] * 2)
      } : null),
      ...(tempoSyncedShots.has(item.id) && tuning ? {
        step: tuning.step
      } : null)
    };
    cueKit.add(item.id, ["shot", [record], item.takes, item.db, {
      cents: shotTuning || tempoSyncedShots.has(item.id) ? 0 : 40,
      vary: 2,
      prio: 0,
      gap: 1
    }]);
  }
  return cueKit;
}
function foldFrequency(frequency, low, high) {
  for (; frequency < low;) {
    frequency *= 2;
  }
  for (; frequency >= high;) {
    frequency /= 2;
  }
  return Math.round(frequency * 100) / 100;
}
// Derive voltage, lights, special and finish cues from the track tonic, raise scale notes for load and spark cues and round the three-second hum to the nearest sixth of a hertz.
function buildTunedCueKit(tuning) {
  const cueKit = new CueKit();
  const tonicHz = midiFrequency(tuning.tonic);
  const lowTonicHz = foldFrequency(tonicHz, 41, 82);
  cueKit.add("charged", ["charged", [{
    tonic: lowTonicHz
  }], 1, 0, {
    cents: 0,
    vary: 0,
    prio: 3
  }]);
  cueKit.add("lightsOff", ["lightsOff", [{
    tonic: lowTonicHz
  }], 1, 5, {
    cents: 0,
    vary: 0,
    prio: 3
  }]);
  cueKit.add("lightsBack", ["lightsBack", [{
    tonic: lowTonicHz
  }], 1, 5, {
    cents: 0,
    vary: 0,
    prio: 3
  }]);
  ["fireUp", "airUp", "iceUp", "quake"].forEach((item, index2) => cueKit.add(`special${index2 + 1}`, [item, [{
    tonic: lowTonicHz
  }], 1, 5, {
    cents: 0,
    vary: 0,
    prio: 3
  }]));
  cueKit.add("spent", ["spent", [{
    tonic: lowTonicHz
  }, {
    tonic: lowTonicHz,
    stop: 1
  }], 1, 3, {
    soft: 5,
    cents: 0,
    vary: 0,
    prio: 3
  }]);
  cueKit.add("thaw", ["spent", [{
    tonic: lowTonicHz,
    ice: 1
  }, {
    tonic: lowTonicHz,
    ice: 1,
    stop: 1
  }], 1, 3, {
    soft: 5,
    cents: 0,
    vary: 0,
    prio: 3
  }]);
  const loadTransposeSemitones = 12 * Math.ceil((60 - tuning.scale[0]) / 12);
  for (let index = 0; index < 5; index++) {
    cueKit.add(`load${index}`, ["loaded", [{
      f: Math.round(midiFrequency(tuning.scale[index % tuning.scale.length] + loadTransposeSemitones + (index >= tuning.scale.length ? 12 : 0)) * 100) / 100
    }], 1, -7, {
      cents: 0,
      vary: 0,
      prio: 2
    }]);
  }
  cueKit.add("scratch", ["scratch", [{
    tonic: lowTonicHz,
    v: .6
  }, {
    tonic: lowTonicHz,
    v: 1
  }], 1, 3, {
    soft: 4,
    cents: 30,
    vary: 0,
    prio: 3
  }]);
  cueKit.add("perfect", ["perfect", [{
    f: foldFrequency(tonicHz, 620, 1240)
  }], 1, -3, {
    cents: 0,
    vary: 0,
    prio: 2
  }]);
  cueKit.add("bank", ["bank", [{
    tonic: lowTonicHz,
    v: .3
  }, {
    tonic: lowTonicHz,
    v: .9
  }], 1, -9, {
    cents: 0,
    vary: 0,
    prio: 1
  }]);
  const sparkTransposeSemitones = 12 * Math.max(0, Math.ceil((69 - tuning.scale[0]) / 12));
  tuning.scale.forEach((item, index2) => cueKit.add(`spark${index2}`, ["spark", [{
    f: Math.round(midiFrequency(item + sparkTransposeSemitones) * 100) / 100,
    v: Math.round(Math.min(1, .3 + index2 * .08) * 100) / 100
  }], 1, -8, {
    cents: 0,
    vary: 0,
    prio: 1
  }]));
  cueKit.need(createEffectJob("hum", {
    f: Math.round(lowTonicHz * 6) / 6,
    dur: 3
  }));
  cueKit.add("gamePoint", ["gamePoint", [{
    tonic: lowTonicHz
  }], 1, 3, {
    cents: 0,
    vary: 0,
    prio: 3
  }]);
  cueKit.add("finale", ["finale", [{
    tonic: lowTonicHz
  }], 1, 7, {
    cents: 0,
    vary: 0,
    prio: 3
  }]);
  return cueKit;
}
const humKey = value => createEffectJob("hum", {
  f: Math.round(foldFrequency(midiFrequency(value.tonic), 41, 82) * 6) / 6,
  dur: 3
}).key;

export { ambienceKey, buildAmbienceCueKit, buildCommonCourtCueKit, buildCourtMaterialCueKit, buildCrowdCueKit, buildTunedCueKit, buildUiCueKit, crowdBedKeys, humKey, impulseKey }
