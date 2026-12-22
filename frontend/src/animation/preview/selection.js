// Trick tracks, dribble variants and stage poses. See issues 069.

import { trickIndex, tricks } from '../../catalog/moves.js'
import previewsByStyle from '../../data/animation/preview/selection/previewsByStyle.json' with {type:'json'}
import signaturePreviews from '../../data/animation/preview/selection/signaturePreviews.json' with {type:'json'}

const lazyPreview = factory => {
  let result;
  return () => result ??= factory();
};
const weightedPreview = (weight, factory) => ({
  w: weight,
  row: lazyPreview(factory)
});
const carriedStances = new Set(["akimbo", "propped", "slack", "shrugs", "muses"]);
// List preferred poses for the selected set (0 with the ball, 1 without), then append idle-style choices missing from that list with stable per-pose weights.
function listWeightedPreviewPoses(persona, setIndex) {
  const preferredNames = signaturePreviews[persona.def.id]?.split("|")[setIndex].split(" ") ?? [];
  const styleNames = previewsByStyle[persona.style.idle][setIndex];
  return [...preferredNames.map((name, index) => ({
    name,
    w: 2.3 - index * .3
  })), ...styleNames.filter(item => !preferredNames.includes(item)).map(name => ({
    name,
    w: .7 + .6 * persona.quirk(`show/${name}`)
  }))];
}
const previewTempo = {
  bounce: 1.08,
  heavy: .92,
  cool: .97,
  stoic: .92,
  loose: .95,
  proud: 1
};
const previewSpeed = {
  bounce: 1.65,
  heavy: 1.35,
  cool: 1.3,
  stoic: 1.4,
  loose: 1.4,
  proud: 1.4
};
const dribbleRate = 1.85;
const previewDribble = beats => ({
  move: null,
  dur: (beats - .4) / dribbleRate,
  ball: true,
  dribble: dribbleRate
});
const previewLowDribble = beats => ({
  move: null,
  dur: (beats - .4) / 2.5,
  ball: true,
  dribble: 2.5,
  low: true
});
const previewTrick = index => ({
  move: null,
  dur: tricks[index].dur,
  ball: true,
  dribble: dribbleRate,
  trick: index
});
// Lead with the athlete's signature index exactly once, then include other tricks in catalog order when their seeded draw falls below the flair threshold.
function listPreviewTrickIndices(persona) {
  const signatureIndex = trickIndex(persona.def.sigTrick);
  return [signatureIndex, ...tricks.map((item, index) => index).filter(item => item !== signatureIndex && persona.quirk(`trick/${tricks[item].id}`) < .3 + .35 * persona.style.flair)];
}

export { carriedStances, dribbleRate, lazyPreview, listPreviewTrickIndices, listWeightedPreviewPoses, previewDribble, previewLowDribble, previewSpeed, previewTempo, previewTrick, weightedPreview }
