// Track queue, catalog, music selection and playback. See issues 084.

import { midiFrequency } from './synthesis.js'
import { chantIndex } from './chants.js'

const rootSemitones = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11
};
const pentatonicIntervals = {
  minor: [0, 3, 5, 7, 10],
  major: [0, 2, 4, 7, 9]
};
const accompanimentLengths = [.95, .85];
const accompanimentsBySong = new Map();
// Cache each song's tonic, two-octave pentatonic scale, sixteenth-note duration in seconds and synthesis jobs for the effects played over the record.
function getSongAccompaniment(song) {
  const cached = accompanimentsBySong.get(song.id);
  if (cached) {
    return cached;
  }
  const [noteLetter, accidental] = song.key.root;
  const pitchClass = (rootSemitones[noteLetter] + (accidental === "#" ? 1 : accidental === "b" ? 11 : 0)) % 12;
  const tonicMidi = 28 + (pitchClass + 8) % 12;
  const scaleIntervals = song.key.minor ? pentatonicIntervals.minor : pentatonicIntervals.major;
  const jobs = [];
  const addDrumJob = (use, y, z = 0) => {
    const text = `rig|${use}|${Object.entries(y).join("|")}|${z}`;
    jobs.push({
      key: text,
      kind: "drum",
      use,
      p: y,
      seed: text
    });
    return text;
  };
  const accompaniment = {
    tonic: tonicMidi,
    scale: [0, 1].flatMap(value => scaleIntervals.map(item => tonicMidi + 24 + 12 * value + item)),
    step: 15 / song.bpm,
    real: true,
    jobs,
    heart: [addDrumJob("heart", {
      a: 0
    }), addDrumJob("heart", {
      a: 1
    })],
    breath: [addDrumJob("breath", {
      a: 0,
      dur: accompanimentLengths[0]
    }), addDrumJob("breath", {
      a: 1,
      dur: accompanimentLengths[1]
    })],
    slam: [addDrumJob("cymbal", {
      dec: 1.7,
      lo: 520
    }), addDrumJob("impact", {
      f: Math.round(midiFrequency(tonicMidi + (tonicMidi < 27 ? 12 : 0)) * 100) / 100,
      low: 150
    })],
    shout: ["hey", "oh", "what"].flatMap(value => [0, 1].map(item => addDrumJob("gang", {
      w: chantIndex(value)
    }, item))),
    siren: addDrumJob("siren", {
      f: Math.round(midiFrequency(tonicMidi + 48 - (tonicMidi > 33 ? 12 : 0))),
      dur: 4.2
    })
  };
  accompanimentsBySong.set(song.id, accompaniment);
  return accompaniment;
}
const cutPatterns = {
  short: [[5, 0], [7, 1]],
  long: [[6, 1], [8, 0], [9, 1]]
};
const rewindDuration = .9;
const rewindExcerptSeconds = 4.5;
const cutPreRollSeconds = .03;
const cutTailSeconds = .5;
const recordEffectKeys = (song, effect) => (effect === "rewind" ? [0] : cutPatterns[effect]).map((item, index) => `move|${song.id}|${effect}${index}`);
// Build scratch jobs from cut points in the newly decoded piece and add a rewind job using 4.5 seconds of audio only for the first listed hook.
function createRecordEffectJobs(song, pieceIndex, {
  buffer,
  first: firstFrame
}) {
  const cutPoints = song.cuts.length ? song.cuts : [{
    piece: song.hooks[0],
    at: 0,
    long: .4
  }];
  const sixteenthSeconds = 15 / song.bpm;
  const makeCutJob = (value, use, value2, value3, value4) => ({
    key: value,
    kind: "cut",
    use,
    p: value2,
    seed: value,
    pcm: extractMonoExcerpt(buffer, firstFrame + value3 * buffer.sampleRate, value4 * buffer.sampleRate)
  });
  return [...["short", "long"].flatMap(value => cutPatterns[value].flatMap(([value2, value3], second) => {
    const value4 = cutPoints[value3] ?? cutPoints[0];
    if (value4.piece === pieceIndex) {
      return [makeCutJob(recordEffectKeys(song, value)[second], "scratch", {
        k: value2,
        step: sixteenthSeconds,
        long: value4.long
      }, value4.at - cutPreRollSeconds, cutPreRollSeconds + cutTailSeconds)];
    }
    return [];
  })), ...(song.hooks[0] === pieceIndex ? [makeCutJob(recordEffectKeys(song, "rewind")[0], "rewind", {
    dur: rewindDuration
  }, 0, rewindExcerptSeconds)] : [])];
}
// Average the first and last channels over the requested frame range and use zero for samples outside the decoded buffer.
function extractMonoExcerpt(buffer, startFrame, frameCount) {
  const firstChannel = buffer.getChannelData(0);
  const lastChannel = buffer.getChannelData(buffer.numberOfChannels - 1);
  const mono = new Float32Array(Math.round(frameCount));
  const roundedStart = Math.round(startFrame);
  for (let index = 0; index < mono.length; index++) {
    mono[index] = ((firstChannel[roundedStart + index] ?? 0) + (lastChannel[roundedStart + index] ?? 0)) / 2;
  }
  return mono;
}

export { accompanimentLengths, createRecordEffectJobs, getSongAccompaniment, recordEffectKeys, rewindDuration }
