// Motion asset requests, retry and data access. See issues 062, 063.

import { captureHz, contactTicksPerFrame, decodeChannels, featureCount, generateRunClips, motionPace, recordedChannels, rootVelocity, writeMotionMatchDescriptor } from './decoder.js'

// Keep the library null until the decoder finishes all movement reels, action sets and motion matching descriptors.
let decodedMotion = null;
// Cache the promise across concurrent calls and after success so later matches reuse the same preparation.
let motionPromise = null;
// Read the completed library or null synchronously without starting a download.
const getMotion = () => decodedMotion;
// Return the same promise using the first caller’s time budget per slice (6 ms by default) and clear it before rethrowing a load or decode failure so the next call can retry.
const loadMotion = (budgetMs = 6) => motionPromise ??= decodeMotionAssets(budgetMs).catch(value => {
  motionPromise = null;
  throw value;
});
// Load movement and actions concurrently, pass the movement namespace and ordered action sets to the decoder and publish the library only after the final time slice.
async function decodeMotionAssets(budgetMs) {
  const [movementSet, actionModule] = await Promise.all([import("./data/movement.js"), import("./data/actions.js")]);
  const decoder = unpackMotion(movementSet, actionModule.SETS);
  for (;;) {
    const value = performance.now() + budgetMs;
    do {
      const iterator = decoder.next();
      if (iterator.done) {
        decodedMotion = iterator.value;
        return;
      }
    } while (performance.now() < value);
    await new Promise(callback => {
      requestAnimationFrame(() => callback());
    });
  }
}
const filterBands = [[0, 3, 6], [3, 12, 5], [12, 26, 7]];
const filterRadius = 5;
function filterRecording(samples, frames) {
  const kernel = new Float64Array(filterRadius + 1);
  const signal = new Float64Array(frames);
  for (const [filterBand, filterBand2, filterBand3] of filterBands) {
    if (!filterBand3 || frames < filterRadius + 2) {
      continue;
    }
    let result = 0;
    for (let index = 0; index <= filterRadius; index++) {
      const ratio = 2 * Math.PI * filterBand3 * index / captureHz;
      kernel[index] = (index ? Math.sin(ratio) / ratio : 1) * (.5 + .5 * Math.cos(Math.PI * index / (filterRadius + 1)));
      result += index ? 2 * kernel[index] : kernel[index];
    }
    for (let index2 = filterBand; index2 < filterBand2; index2++) {
      for (let index3 = 0; index3 < frames; index3++) {
        signal[index3] = samples[index3 * recordedChannels + index2];
      }
      const apply = value => value < 0 ? 2 * signal[0] - signal[-value] : value >= frames ? 2 * signal[frames - 1] - signal[2 * frames - 2 - value] : signal[value];
      for (let index4 = 0; index4 < frames; index4++) {
        let result2 = kernel[0] * signal[index4];
        for (let index5 = 1; index5 <= filterRadius; index5++) {
          result2 += kernel[index5] * (apply(index4 - index5) + apply(index4 + index5));
        }
        samples[index4 * recordedChannels + index2] = result2 / result;
      }
    }
  }
}
// Read even offsets from the high nibble and odd offsets from the low nibble, appending filtered clips in card order with frame rows starting at zero per store.
function* decodeMotionSet({
  CARDS: cards,
  STORE: storeBase64
}, outputClips) {
  const storeBinaryString = atob(storeBase64);
  const readNibble = value => {
    const value2 = storeBinaryString.charCodeAt(value >> 1);
    if (value & 1) {
      return value2 & 15;
    }
    return value2 >> 4;
  };
  let nextFrameRow = 0;
  yield;
  for (const card of cards) {
    const float32Array = new Float32Array(card.n * recordedChannels);
    decodeChannels(readNibble, card.at, card.n, float32Array);
    filterRecording(float32Array, card.n);
    outputClips.push(buildMotionClip(card, float32Array, nextFrameRow));
    nextFrameRow += card.n;
    yield;
  }
  return nextFrameRow;
}
// Append generated runs to movement before computing its descriptors and index actions separately by ID, warning and keeping the last recording on duplicates.
function* unpackMotion(movementSet, actionSets) {
  const movementClips = [];
  const actionClips = [];
  let movementFrameCount = yield* decodeMotionSet(movementSet, movementClips);
  for (const {
    card,
    x: item,
    loop
  } of generateRunClips(value => movementClips.find(record => record.id === value))) {
    movementClips.push({
      ...buildMotionClip(card, item, movementFrameCount),
      loop
    });
    movementFrameCount += card.n;
    yield;
  }
  for (const actionSet of actionSets) {
    yield* decodeMotionSet(actionSet, actionClips);
  }
  const descriptors = new Float32Array(movementFrameCount * featureCount);
  const paceByFrame = new Float32Array(movementFrameCount);
  const secondsUntilRest = new Float32Array(movementFrameCount);
  for (const movementClip of movementClips) {
    for (let index = 0; index < movementClip.n; index++) {
      writeMotionMatchDescriptor(movementClip, index, descriptors, (movementClip.row + index) * featureCount);
      paceByFrame[movementClip.row + index] = motionPace(movementClip, index);
    }
    for (let index2 = movementClip.n - 1, index3 = 9; index2 >= 0; index2--) {
      const apply = value => {
        const value2 = movementClip.next[index2 * 2 + value];
        return value2 >= 0 && index2 * contactTicksPerFrame >= movementClip.falls[value2 + 1];
      };
      secondsUntilRest[movementClip.row + index2] = index3 = apply(0) && apply(1) && paceByFrame[movementClip.row + index2] < .33 && paceByFrame[movementClip.row + Math.min(movementClip.n - 1, index2 + 7)] < .33 ? 0 : index3 + 1 / captureHz;
    }
    yield;
  }
  const actionsById = new Map();
  for (const actionClip of actionClips) {
    if (actionsById.has(actionClip.id)) {
      console.warn(`recording "${actionClip.id}" exists twice in capture/acts`);
    }
    actionsById.set(actionClip.id, actionClip);
  }
  return {
    reels: movementClips,
    desc: descriptors,
    pace: paceByFrame,
    rest: secondsUntilRest,
    rows: movementFrameCount,
    acts: actionsById
  };
}
// Derive phase and contact indexes from the foot, start and end triples in falls (four time units per frame) and retain each card’s on, from and unit values when present.
function buildMotionClip(card, samples, firstFrameRow) {
  const {
    n: frameCount,
    falls: footContacts
  } = card;
  const nextContactOffsets = new Int16Array(frameCount * 2).fill(-1);
  const yawRadians = new Float32Array(frameCount);
  const channelMeans = new Float32Array(recordedChannels);
  const phaseByFrame = new Float32Array(frameCount);
  for (let index = 1; index < frameCount; index++) {
    yawRadians[index] = yawRadians[index - 1] + (samples[(index - 1) * recordedChannels + rootVelocity + 2] + samples[index * recordedChannels + rootVelocity + 2]) * .5 * Math.PI / 180 / captureHz;
  }
  for (let index2 = 0; index2 < frameCount; index2++) {
    for (let index3 = 0; index3 < recordedChannels; index3++) {
      channelMeans[index3] += samples[index2 * recordedChannels + index3] / frameCount;
    }
  }
  for (let index4 = footContacts.length - 3; index4 >= 0; index4 -= 3) {
    for (let index5 = Math.min(frameCount - 1, Math.floor((footContacts[index4 + 2] - 1) / contactTicksPerFrame)); index5 >= 0; index5--) {
      nextContactOffsets[index5 * 2 + footContacts[index4]] = index4;
    }
  }
  const contactStartFrames = [];
  const contactPhases = [];
  for (let index6 = 0; index6 < footContacts.length; index6 += 3) {
    if (footContacts[index6 + 1] <= 0) {
      continue;
    }
    const value = footContacts[index6] ? .5 : 0;
    const contactPhase = contactPhases[contactPhases.length - 1];
    let value2 = value;
    if (contactPhases.length) {
      for (value2 = Math.floor(contactPhase) + value; value2 <= contactPhase + .01;) {
        value2 += 1;
      }
    }
    contactStartFrames.push(footContacts[index6 + 1] / contactTicksPerFrame);
    contactPhases.push(value2);
  }
  for (let index7 = 0; index7 < frameCount; index7++) {
    if (contactStartFrames.length < 2) {
      phaseByFrame[index7] = contactStartFrames.length ? contactPhases[0] + (index7 - contactStartFrames[0]) / 24 : index7 / 24;
      continue;
    }
    let result = 0;
    for (; result < contactStartFrames.length - 2 && index7 >= contactStartFrames[result + 1];) {
      result++;
    }
    const maxValue = Math.max(2, contactStartFrames[result + 1] - contactStartFrames[result]);
    const ratio = (index7 - contactStartFrames[result]) / maxValue;
    phaseByFrame[index7] = contactPhases[result] + (contactPhases[result + 1] - contactPhases[result]) * (ratio > 1 ? 1 + Math.min(ratio - 1, .6) : Math.max(ratio, -.8));
  }
  return {
    id: card.id,
    kind: card.kind,
    who: card.id.split("_")[0],
    ball: card.ball,
    n: frameCount,
    x: samples,
    phase: phaseByFrame,
    falls: footContacts,
    next: nextContactOffsets,
    yaw: yawRadians,
    mean: channelMeans,
    row: firstFrameRow,
    on: card.on ?? [],
    from: card.from ?? 0,
    unit: card.unit ?? .0178
  };
}

export { getMotion, loadMotion }
