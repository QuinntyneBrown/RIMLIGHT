// Procedural score tables, instruments and beat scheduling. See issues 085.

import { midiFrequency } from './synthesis.js'
import { chantIndex } from './chants.js'

const semitoneByName = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11
};
// Parse A through G with an optional sharp or flat and a single octave digit with optional minus sign, returning a MIDI note number (C4 = 60) or throwing on invalid notation.
function parseMidiNote(noteText) {
  const match = /^([A-G])(#|b)?(-?\d)$/.exec(noteText);
  if (!match) {
    throw new Error(`bad note "${noteText}"`);
  }
  return semitoneByName[match[1]] + (match[2] === "#" ? 1 : match[2] === "b" ? -1 : 0) + (Number(match[3]) + 1) * 12;
}
const noteFrequency = note => midiFrequency(parseMidiNote(note));
const parseChordNotes = chord => chord.trim().split(/\s+/).map(parseMidiNote);
function chordBassSemitone(symbol) {
  const value = /^([A-G])(#|b)?/.exec(symbol.split("/").pop() ?? "");
  if (!value) {
    throw new Error(`bad chord "${symbol}"`);
  }
  return (semitoneByName[value[1]] + (value[2] === "#" ? 1 : value[2] === "b" ? 11 : 0)) % 12;
}
const hitVelocities = {
  X: 1,
  x: .8,
  o: .55,
  "-": .3
};
const drumSubdivisions = {
  d: [[0, .64], [1 / 2, .46]],
  u: [[0, .42], [1 / 2, .66]],
  t: [[0, .64], [1 / 3, .42], [2 / 3, .52]],
  q: [[0, .62], [1 / 4, .4], [1 / 2, .5], [3 / 4, .44]],
  T: [[0, .68], [2 / 3, .48], [4 / 3, .56]]
};
const expandPatternBars = (pattern, silence) => pattern.replace(/^\^/, "").split("|").flatMap(value => {
  const value2 = /^\s*(\d+)\*\s*$/.exec(value);
  if (value2) {
    return Array.from({
      length: Number(value2[1])
    }, () => silence);
  }
  return [value];
});
function parseDrumBars(pattern, source) {
  return expandPatternBars(pattern, "................").map((item, index) => {
    const values = item.replace(/\s+/g, "");
    if (values.length !== 16) {
      throw new Error(`${source} bar ${index + 1}: ${values.length} steps instead of 16`);
    }
    const items = [];
    const apply = (at, y, z) => items.push({
      at,
      len: 1,
      v: y,
      notes: [],
      n: z
    });
    [...values].forEach((item2, index2) => {
      if (item2 !== ".") {
        if (item2 in hitVelocities) {
          apply(index2, hitVelocities[item2]);
        } else if (item2 in drumSubdivisions) {
          for (const [item3, item4] of drumSubdivisions[item2]) {
            apply(index2 + item3, item4);
          }
        } else if (item2 === "f") {
          if (index2 > 0) {
            apply(index2 - .22, .35);
          }
          apply(index2, .95);
        } else if (item2 >= "0" && item2 <= "9") {
          apply(index2, .9, Number(item2));
        } else {
          throw new Error(`${source} bar ${index + 1}: unknown step "${item2}"`);
        }
      }
    });
    return items;
  });
}
function parseTimedBars(pattern, source, visit) {
  return expandPatternBars(pattern, ".:16").map((item, index) => {
    const items = [];
    let result = 0;
    for (const item2 of item.trim().split(/\s+/)) {
      const value = /^([^:]+):(\d+(?:\.\d+)?)([!?~<%]*)$/.exec(item2);
      if (!value) {
        throw new Error(`${source} bar ${index + 1}: bad token "${item2}"`);
      }
      const value2 = Number(value[2]);
      visit(value[1], result, value2, value[3], items);
      result += value2;
    }
    if (Math.abs(result - 16) > 1e-6) {
      throw new Error(`${source} bar ${index + 1}: ${result} steps instead of 16`);
    }
    return items;
  });
}
const noteVelocity = note => note.includes("!") ? 1 : note.includes("?") ? .45 : .75;
function parseMelodyBars(pattern, source) {
  let result;
  return parseTimedBars(pattern, source, (value, at, len, value2, items) => {
    if (value === ".") {
      return;
    }
    const notes = value.split("+").map(parseMidiNote);
    items.push({
      at,
      len,
      v: noteVelocity(value2),
      notes,
      from: value2.includes("~") ? result : undefined
    });
    result = notes[notes.length - 1];
  });
}
function parseChopBars(pattern, source) {
  return parseTimedBars(pattern, source, (value, at, len, value2, items) => {
    if (value === ".") {
      items.push({
        at,
        len: 0,
        v: 0,
        notes: [],
        only: "stop"
      });
      return;
    }
    if (value === "=") {
      if (at) {
        throw new Error(`${source}: "=" only makes sense at the start of a bar`);
      }
      items.push({
        at,
        len,
        v: 0,
        notes: [],
        only: "hold"
      });
      return;
    }
    const value3 = /^(\d+(?:\.\d+)?)([+-]\d+)?$/.exec(value);
    if (!value3) {
      throw new Error(`${source}: bad piece "${value}"`);
    }
    items.push({
      at,
      len,
      v: noteVelocity(value2),
      notes: [],
      cut: {
        from: Number(value3[1]),
        st: Number(value3[2] ?? 0),
        back: value2.includes("<"),
        brake: value2.includes("%")
      }
    });
  });
}
const splitProgression = progression => progression.split("|").map(item => item.trim().split(/\s+/));
const fixedDurationInstruments = new Set(["glock", "bell", "zither", "cow"]);
const dynamicDrums = new Set(["kick", "snare", "hat"]);
const rewindCueSeconds = .46;
const takeParameterByDrum = {
  scratch: "k",
  gang: "w"
};
const patternForSection = (patterns, section) => patterns[section] ?? patterns[section.replace(/^(\w+\d)[a-z]$/, "$1")] ?? patterns[section.replace(/\d+[a-z]?$/, "")];
const patternForMode = (patterns, mode) => mode === "dark" || mode === "exit" ? patterns[mode] : patternForSection(patterns, mode) ?? (mode === "hard" ? patterns.H : undefined) ?? patterns["*"];
const parameterKey = parameters => parameters ? Object.keys(parameters).sort().map(item => `${item}${parameters[item]}`).join(",") : "";
// Compile the tonic, scale and patterns into MIDI pitches, ordered cues and unique synthesis jobs, using swung time for note lengths and saving each section’s job count before adding parts that require energy level 2 or higher.
function compileProceduralScore(score) {
  const secondsPerStep = 60 / score.bpm / 4;
  const tonicMidi = parseMidiNote(score.tonic);
  const jobs = [];
  const jobKeys = new Set();
  const registerJob = value2 => {
    if (!jobKeys.has(value2.key)) {
      jobKeys.add(value2.key);
      jobs.push(value2);
    }
    return value2.key;
  };
  const parts = Object.entries(score.parts).map(([name, def]) => ({
    name,
    def
  }));
  const panKeySuffix = (value2 = 0) => value2 ? `|@${value2}` : "";
  const swungTimeAtStep = value2 => {
    const rounded = Math.floor(value2 / 2);
    const value3 = value2 - 2 * rounded;
    return secondsPerStep * 2 * (rounded + (value3 <= 1 ? value3 * score.swing : score.swing + (value3 - 1) * (1 - score.swing)));
  };
  const drumDefaults = {
    scratch: {
      step: secondsPerStep,
      tonic: midiFrequency(tonicMidi)
    },
    rewind: {
      tonic: midiFrequency(tonicMidi),
      dur: rewindCueSeconds
    },
    airhorn: {
      step: secondsPerStep
    }
  };
  const registerDrumTakes = (x, y = 1, z) => {
    const value2 = dynamicDrums.has(x.use) && y < .5;
    const options2 = {
      ...drumDefaults[x.use],
      ...x.p,
      ...(dynamicDrums.has(x.use) ? {
        v: value2 ? .45 : 1
      } : null),
      ...(z === undefined ? null : {
        [takeParameterByDrum[x.use] ?? "n"]: z
      })
    };
    return Array.from({
      length: x.takes ?? 1
    }, (first, second) => {
      const seed = `${x.use}|${parameterKey(options2)}|${second}`;
      return registerJob({
        key: seed + panKeySuffix(x.pan),
        kind: "drum",
        use: x.use,
        p: options2,
        seed,
        pan: x.pan
      });
    });
  };
  const registerTone = (value2, value3, value4, value5, value6, from, pan) => {
    const dur = fixedDurationInstruments.has(value2) ? .5 : Math.round(value5 * 1e3) / 1e3;
    const value7 = value6 > .9 ? 1 : value6 > .55 ? .75 : .45;
    const key = `${value2}|${parameterKey(value3)}|${value4.join("+")}|${fixedDurationInstruments.has(value2) ? "" : dur}|${value7}|${from ?? ""}${panKeySuffix(pan)}`;
    return registerJob({
      key,
      kind: "tone",
      use: value2,
      p: value3 ?? {},
      notes: [...value4],
      dur,
      v: value7,
      from,
      seed: value2,
      pan
    });
  };
  const recordTakes = new Map(Object.entries(score.records ?? {}).map(([item5, item6]) => [item5, compileRecordTake(item6, secondsPerStep, swungTimeAtStep, `${score.id}.${item5}`)]));
  const registerRecord = use => registerJob({
    key: `${score.id}.${use}`,
    kind: "record",
    use,
    p: {},
    seed: `${score.id}.${use}`,
    take: recordTakes.get(use)
  });
  const compileCue = (first, part) => {
    const def = parts[part].def;
    const value2 = def.shift ?? 0;
    const options2 = {
      at: first.at,
      len: first.len,
      v: first.v,
      part,
      keys: [],
      notes: []
    };
    if (def.kind === "drum") {
      options2.keys = registerDrumTakes(def, first.v, first.n);
    } else if (def.kind === "mel") {
      options2.notes = first.notes.map(item5 => item5 + value2);
      options2.keys = [registerTone(def.use, def.p, options2.notes, (swungTimeAtStep(first.at + first.len) - swungTimeAtStep(first.at)) * (def.gate ?? .94), first.v, first.from === undefined ? undefined : first.from + value2, def.pan)];
    } else if (first.only) {
      options2.only = first.only;
    } else {
      const value3 = recordTakes.get(def.use);
      if (!value3) {
        throw new Error(`${score.id}: no record "${def.use}"`);
      }
      const {
        from,
        st,
        back,
        brake
      } = first.cut;
      const rate = Math.pow(2, (st + value2) / 12);
      const from2 = swungTimeAtStep(from);
      const value4 = swungTimeAtStep(first.at + first.len) - swungTimeAtStep(first.at);
      const long = value4 * rate;
      if (from2 >= value3.dur) {
        throw new Error(`${score.id}: record "${def.use}" has no step ${from}`);
      }
      options2.keys = [registerRecord(def.use)];
      options2.cut = {
        off: back ? 0 : Math.max(0, from2 - .002),
        rate,
        brake: brake ? value4 : undefined
      };
      if (back) {
        options2.turn = {
          from: from2,
          long
        };
      }
      options2.notes = [...new Set(value3.band.flatMap(value5 => value5.notes.filter(item5 => item5.at < from2 + long - .02 && item5.at + item5.dur > from2 + .02).flatMap(value6 => value6.notes)))].map(item5 => item5 + st + value2);
    }
    return options2;
  };
  const parsePartPattern = (x, y, z) => (x.kind === "drum" ? parseDrumBars : x.kind === "mel" ? parseMelodyBars : parseChopBars)(y, z);
  const sections = new Map();
  const deferredLayers = [];
  const compileSection = (name, second) => {
    const values = splitProgression(patternForMode(score.prog, name) ?? score.prog.A);
    const cues2 = Array.from({
      length: second
    }, () => []);
    parts.forEach(({
      name: item5,
      def: item6
    }, index) => {
      const value2 = patternForMode(item6.pat, name) ?? (item6.of && patternForMode(score.parts[item6.of].pat, name));
      if (!value2) {
        return;
      }
      const value3 = value2.startsWith("^");
      const values2 = parsePartPattern(item6, value2, `${score.id}.${item5}.${name}`);
      const apply = () => {
        for (let index2 = 0; index2 < second && !(value3 && index2 >= values2.length); index2++) {
          for (const item7 of values2[index2 % values2.length]) {
            cues2[index2].push(compileCue(item7, index));
          }
        }
      };
      if ((item6.min ?? 0) < 2) {
        apply();
      } else {
        deferredLayers.push(apply);
      }
    });
    const entry = {
      name,
      bars: second,
      cues: cues2,
      chords: Array.from({
        length: second
      }, (first, second2) => values[second2 % values.length]),
      ready: jobs.length
    };
    sections.set(name, entry);
    return entry;
  };
  const vinylKey = registerDrumTakes({
    use: "vinyl"
  })[0];
  const formEntries = score.form.trim().split(/\s+/).map(item5 => item5.split(":"));
  const ensureFormSection = ([value2, value3]) => {
    if (!sections.has(value2)) {
      compileSection(value2, Number(value3));
    }
  };
  ensureFormSection(formEntries[0]);
  jobs.sort((left, right) => +(right.kind === "record") - +(left.kind === "record"));
  ensureFormSection(formEntries[1]);
  const stabKeysByChord = new Map();
  for (const item of Object.values(score.prog)) {
    for (const item2 of item.split("|").flatMap(value2 => value2.trim().split(/\s+/))) {
      if (stabKeysByChord.has(item2)) {
        continue;
      }
      if (!score.voicings[item2]) {
        throw new Error(`${score.id}: no voicing for "${item2}"`);
      }
      const items = parseChordNotes(score.voicings[item2]).map(item5 => item5 + (score.stab.shift ?? 0));
      const value = 36 + chordBassSemitone(item2);
      stabKeysByChord.set(item2, registerTone(score.stab.use, score.stab.p, [value < 40 ? value + 12 : value, ...items], .26, 1));
    }
  }
  const scratchParams = score.parts.dj?.p;
  const crewParams = score.parts.crew?.p;
  const dropResponses = {
    slam: [...registerDrumTakes({
      use: "cymbal",
      p: {
        dec: 1.7,
        lo: 520
      }
    }), ...registerDrumTakes({
      use: "impact",
      p: {
        f: octaveInRange(midiFrequency(tonicMidi), 36, 72)
      }
    })],
    pick: [{
      key: registerDrumTakes({
        use: "scratch",
        p: scratchParams
      }, 1, 5)[0],
      lead: 2
    }, {
      key: registerDrumTakes({
        use: "scratch",
        p: scratchParams
      }, 1, 6)[0],
      lead: 4
    }],
    back: registerDrumTakes({
      use: "rewind"
    })[0],
    shout: ["hey", "oh", "what"].flatMap(value2 => registerDrumTakes({
      use: "gang",
      p: crewParams,
      takes: 2
    }, 1, chantIndex(value2)))
  };
  const fills = score.fills.map((item5, index) => {
    const parts2 = parts.map(() => {});
    for (const [item6, item7] of Object.entries(item5)) {
      if (item6 === "*") {
        continue;
      }
      const index2 = parts.findIndex(entry => entry.name === item6);
      if (index2 < 0) {
        throw new Error(`${score.id}: fill for unknown part "${item6}"`);
      }
      parts2[index2] = item7 ? parsePartPattern(parts[index2].def, item7, `${score.id}.fill${index}.${item6}`)[0].map(item8 => compileCue(item8, index2)) : [];
    }
    const stop = item5["*"] === undefined ? 16 : Number(item5["*"]);
    if (!(stop >= 0 && stop <= 16)) {
      throw new Error(`${score.id}: fill ${index} stops at "${item5["*"]}"`);
    }
    return {
      parts: parts2,
      stop
    };
  });
  const darkBars = score.bpm > 110 ? 2 : 1;
  for (const [item3, item4] of [["dark", darkBars], ["exit", 1], ["hard", 4 * darkBars]]) {
    compileSection(item3, item4);
  }
  formEntries.slice(2).forEach(ensureFormSection);
  for (const deferredLayer of deferredLayers) {
    deferredLayer();
  }
  for (const {
    cues
  } of sections.values()) {
    for (const cue of cues) {
      cue.sort((left, right) => left.at - right.at);
    }
  }
  if (!sections.has(score.ret)) {
    throw new Error(`${score.id}: return section "${score.ret}" is not in the form`);
  }
  return {
    def: score,
    step: secondsPerStep,
    tonic: tonicMidi,
    scale: parseChordNotes(score.scale),
    parts,
    form: formEntries.map(([item5]) => item5),
    sections,
    fills,
    jobs,
    answers: dropResponses,
    dust: vinylKey,
    stabKey: value2 => stabKeysByChord.get(value2) ?? stabKeysByChord.values().next().value
  };
}
function octaveInRange(frequency, low, high) {
  for (; frequency < low;) {
    frequency *= 2;
  }
  for (; frequency >= high;) {
    frequency /= 2;
  }
  return Math.round(frequency * 100) / 100;
}
function compileRecordTake(record, stepSeconds, timeAtStep, path) {
  return {
    dur: record.bars * 16 * stepSeconds,
    speed: record.speed ?? 0,
    p: record.p ?? {},
    band: Object.entries(record.band).map(([item, item2]) => {
      const values = parseMelodyBars(item2.pat, `${path}.${item}`);
      const notes = [];
      for (let index = 0; index < record.bars; index++) {
        for (const item3 of values[index % values.length]) {
          const at = timeAtStep(index * 16 + item3.at);
          notes.push({
            at,
            dur: Math.max(.03, (timeAtStep(index * 16 + item3.at + item3.len) - at) * (item2.gate ?? 1)),
            notes: item3.notes,
            v: item3.v,
            from: item3.from
          });
        }
      }
      return {
        use: item2.use,
        p: item2.p ?? {},
        db: item2.db ?? 0,
        pan: item2.pan ?? 0,
        notes
      };
    }),
    kit: Object.entries(record.kit ?? {}).map(([item, item2]) => {
      const values = parseDrumBars(item2.pat, `${path}.${item}`);
      const hits = Array.from({
        length: record.bars
      }, (first, second) => values[second % values.length].map(item3 => ({
        at: timeAtStep(second * 16 + Math.max(0, item3.at)),
        v: item3.v
      }))).flat();
      return {
        use: item2.use,
        p: item2.p ?? {},
        db: item2.db ?? 0,
        pan: item2.pan ?? 0,
        hits
      };
    })
  };
}

export { compileProceduralScore, noteFrequency, patternForMode, rewindCueSeconds }
