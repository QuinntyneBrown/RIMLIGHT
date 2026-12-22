// More effect generators and job dispatch. See issues 082.

import { synthesizeBoard, synthesizeBorder, synthesizeBounce, synthesizeChains, synthesizeClang, synthesizeCloth, synthesizeCrack, synthesizeFall, synthesizeFootstep, synthesizePalms, synthesizeRim, synthesizeShatter, synthesizeShove, synthesizeSlam, synthesizeSlap, synthesizeSlide, synthesizeSnatch, synthesizeSqueak, synthesizeSwat, synthesizeSwish, synthesizeWhoosh } from './impacts.js'
import { menuSoundRecipes, synthesizeBank, synthesizeBuzzer, synthesizeCharged, synthesizeFinale, synthesizeGamePoint, synthesizeHum, synthesizeLightsBack, synthesizeLightsOff, synthesizePerfect, synthesizeScratch, synthesizeSpark, synthesizeTick } from './signals.js'
import { synthesizeCheer, synthesizeClaps, synthesizeEffort, synthesizeFingerWhistle, synthesizeMurmur, synthesizeReaction } from './crowd.js'
import { synthesizeAirUp, synthesizeFireUp, synthesizeIceUp, synthesizeLoaded, synthesizeQuake, synthesizeSpent } from './powers.js'
import { synthesizeAmbience, synthesizeImpulse } from './ambience.js'
import { synthesizeCourtShot } from './shots.js'
import { SoundRandom, ensureStereo, fadeEdges, filterBuffer, normalizeLoudness } from './synthesis.js'
import { renderInstrumentNotes } from './instruments.js'
import { renderRecordLoop } from './loop.js'
import { drumRecipes, renderScratchCut, synthesizeRewind } from './turntable.js'

// Register court, crowd, ambience and impulse generators and prefix menu cues so that whoosh and ui.whoosh select distinct recipes.
const effectRecipes = {
  bounce: synthesizeBounce,
  step: synthesizeFootstep,
  squeak: synthesizeSqueak,
  rim: synthesizeRim,
  board: synthesizeBoard,
  swish: synthesizeSwish,
  chains: synthesizeChains,
  border: synthesizeBorder,
  whoosh: synthesizeWhoosh,
  palms: synthesizePalms,
  slap: synthesizeSlap,
  snatch: synthesizeSnatch,
  swat: synthesizeSwat,
  shove: synthesizeShove,
  fall: synthesizeFall,
  slide: synthesizeSlide,
  cloth: synthesizeCloth,
  slam: synthesizeSlam,
  clang: synthesizeClang,
  crack: synthesizeCrack,
  shatter: synthesizeShatter,
  lightsOff: synthesizeLightsOff,
  lightsBack: synthesizeLightsBack,
  hum: synthesizeHum,
  charged: synthesizeCharged,
  bank: synthesizeBank,
  scratch: synthesizeScratch,
  tick: synthesizeTick,
  buzzer: synthesizeBuzzer,
  gamePoint: synthesizeGamePoint,
  finale: synthesizeFinale,
  spark: synthesizeSpark,
  perfect: synthesizePerfect,
  murmur: synthesizeMurmur,
  cheer: synthesizeCheer,
  react: synthesizeReaction,
  claps: synthesizeClaps,
  fingers: synthesizeFingerWhistle,
  effort: synthesizeEffort,
  fireUp: synthesizeFireUp,
  airUp: synthesizeAirUp,
  iceUp: synthesizeIceUp,
  quake: synthesizeQuake,
  spent: synthesizeSpent,
  loaded: synthesizeLoaded,
  bed: synthesizeAmbience,
  shot: synthesizeCourtShot,
  impulse: synthesizeImpulse,
  ...Object.fromEntries(Object.entries(menuSoundRecipes).map(([item, item2]) => [`ui.${item}`, item2]))
};
function panBuffer(buffer, pan = 0) {
  if (!pan) {
    return buffer;
  }
  const matches = buffer.ch.length === 2;
  const value = ensureStereo(buffer);
  const [values, ch] = value.ch;
  const ratio = (matches ? Math.abs(pan) : (pan + 1) / 2) * Math.PI / 2;
  const cosine = Math.cos(ratio);
  const sine = Math.sin(ratio);
  for (let index = 0; index < values.length; index++) {
    if (matches) {
      if (pan > 0) {
        ch[index] += values[index] * sine;
        values[index] *= cosine;
      } else {
        values[index] += ch[index] * sine;
        ch[index] *= cosine;
      }
    } else {
      ch[index] *= sine;
      values[index] *= cosine;
    }
  }
  return value;
}
const sustainedEffects = new Set(["murmur", "cheer", "bed", "hum"]);
// Dispatch seeded tone, record, cut, drum and effect jobs, forwarding generator yields and returning impulses directly while other effects yield once more before normalization over 60 s or 120 ms.
function* synthesizeJob(job) {
  if (job.kind === "tone") {
    return panBuffer(yield* renderInstrumentNotes(job.use, job.notes, job.dur, job.v, job.from, job.p, job.seed), job.pan);
  }
  if (job.kind === "record") {
    return yield* renderRecordLoop(job.take, job.seed);
  }
  if (job.kind === "cut") {
    return (job.use === "rewind" ? synthesizeRewind : renderScratchCut)(job.p, new SoundRandom(job.seed), job.pcm);
  }
  if (job.kind === "drum") {
    const drumRecipe = drumRecipes[job.use];
    if (!drumRecipe) {
      throw new Error(`unknown drum ${job.use}`);
    }
    return panBuffer(fadeEdges(drumRecipe(job.p, new SoundRandom(job.seed)), 2e-4, .004), job.pan);
  }
  const effectRecipe = effectRecipes[job.use];
  if (!effectRecipe) {
    throw new Error(`unknown effect ${job.use}`);
  }
  const bufferOrIterator = effectRecipe(job.p, new SoundRandom(job.seed));
  const effectBuffer = Symbol.iterator in bufferOrIterator ? yield* bufferOrIterator : bufferOrIterator;
  if (job.use === "impulse") {
    return effectBuffer;
  }
  yield;
  if (sustainedEffects.has(job.use)) {
    return normalizeLoudness(effectBuffer, -14, 60, 6);
  }
  return normalizeLoudness(fadeEdges(filterBuffer(effectBuffer, "hp", 22), 2e-4, .004), -14, .12, 6);
}

export { synthesizeJob }
