// Settings options, input maps and labels. See issues 019, 013.

import { inputButtons } from '../catalog/rules.js'
import keyLabels from '../data/input/bindings/keyLabels.json' with {type:'json'}

// Keep the five camera IDs, labels and hints in the same order used to cycle cameras during a match, including the saved ID high for Rooftop.
const cameraChoices = [{
  v: "playmaker",
  label: "Playmaker",
  text: "Everybody you could pass to, at a glance."
}, {
  v: "street",
  label: "Street",
  text: "Low at the fence, close to the ball."
}, {
  v: "broadcast",
  label: "Broadcast",
  text: "Higher and wider, like on TV."
}, {
  v: "baseline",
  label: "Baseline",
  text: "Behind whoever attacks. Turns with the ball."
}, {
  v: "high",
  label: "Rooftop",
  text: "The whole court, from the fourth floor."
}];
// List Near, Normal and Far in order for the nonwrapping distance selector shared across camera views.
const distanceChoices = [{
  v: "near",
  label: "Near",
  text: "As close as the play allows, in every camera."
}, {
  v: "normal",
  label: "Normal",
  text: "How large everybody is, in every camera."
}, {
  v: "far",
  label: "Far",
  text: "More court, smaller people, in every camera."
}];
const cameraStep = .1;
// Visit the primary keyboard and mouse, second keyboard and shared gamepad layout in this order when comparing bindings and breaking equal-priority conflicts.
const deviceKinds = ["kbm", "kb2", "pad"];
const directionActions = ["up", "down", "left", "right"];
const systemActions = ["pause", "camera", "stats"];
// Keep directions, gameplay buttons and system actions in a consistent order when building binding maps and allocating one input latch per action.
const bindingActions = [...directionActions, "turbo", "shoot", "pass", "trick", "lob", "stance", "lights", "next", "mate1", "mate2", "fake", "emote", ...systemActions];
// Pair the twelve gameplay actions with the bits ORed into each sampled frame, leaving movement on separate axes and pause, camera and stats in the system queue.
const buttonActions = [["turbo", inputButtons.TURBO], ["shoot", inputButtons.SHOOT], ["pass", inputButtons.PASS], ["trick", inputButtons.TRICK], ["lob", inputButtons.LOB], ["stance", inputButtons.STANCE], ["lights", inputButtons.LIGHTS], ["next", inputButtons.NEXT], ["mate1", inputButtons.MATE1], ["mate2", inputButtons.MATE2], ["fake", inputButtons.FAKE], ["emote", inputButtons.EMOTE]];
const flickBinding = "PadFlick";
const stickDirections = ["PadLX-", "PadLX+", "PadLY-", "PadLY+", "PadRX-", "PadRX+", "PadRY-", "PadRY+"];
const maxBindings = 4;
const padStartBinding = "Pad9";
const padCaptureOrder = [9, 8, 13, 12, 14, 15, 11, 10, 4, 5, 6, 7, 3, 2, 1, 0].map(item => `Pad${item}`);
// Supply ordered input codes for fresh layouts and conflict recovery, with mouse buttons on the primary layout and empty pause, camera and stats lists on the second keyboard.
const defaultBindings = {
  kbm: {
    up: ["KeyW"],
    down: ["KeyS"],
    left: ["KeyA"],
    right: ["KeyD"],
    turbo: ["ShiftLeft"],
    shoot: ["Mouse0", "KeyJ"],
    pass: ["KeyF", "Mouse2", "KeyK"],
    trick: ["Space", "KeyL"],
    lob: ["KeyE", "KeyI"],
    stance: ["KeyQ", "ControlLeft"],
    lights: ["KeyV", "Mouse1"],
    next: ["KeyX"],
    mate1: ["Digit1"],
    mate2: ["Digit2"],
    fake: ["KeyR"],
    emote: ["KeyT"],
    pause: ["Escape"],
    camera: ["KeyC"],
    stats: ["Tab"]
  },
  kb2: {
    up: ["ArrowUp"],
    down: ["ArrowDown"],
    left: ["ArrowLeft"],
    right: ["ArrowRight"],
    turbo: ["ShiftRight"],
    shoot: ["Numpad1", "Period"],
    pass: ["Numpad2", "Comma"],
    trick: ["Numpad3", "Slash"],
    lob: ["Numpad5", "Semicolon"],
    stance: ["Numpad0", "ControlRight"],
    lights: ["Numpad6", "Enter"],
    next: ["NumpadAdd", "BracketRight"],
    mate1: ["Numpad7"],
    mate2: ["Numpad8"],
    fake: ["Numpad4", "Quote"],
    emote: ["Numpad9"],
    pause: [],
    camera: [],
    stats: []
  },
  pad: {
    up: ["PadLY-"],
    down: ["PadLY+"],
    left: ["PadLX-"],
    right: ["PadLX+"],
    turbo: ["Pad7"],
    shoot: ["Pad2"],
    pass: ["Pad0"],
    trick: ["Pad1", flickBinding],
    lob: ["Pad3"],
    stance: ["Pad6"],
    lights: ["Pad5"],
    next: ["Pad4"],
    mate1: ["Pad14"],
    mate2: ["Pad15"],
    fake: ["Pad11"],
    emote: ["Pad12"],
    pause: ["Pad9"],
    camera: ["Pad13"],
    stats: ["Pad8"]
  }
};
const mapActions = project => Object.fromEntries(bindingActions.map(item => [item, project(item)]));
const mapDevices = project => ({
  kbm: project("kbm"),
  kb2: project("kb2"),
  pad: project("pad")
});
const createBindings = () => copyBindings(defaultBindings);
const copyBindings = bindings => mapDevices(value => mapActions(value2 => [...bindings[value][value2]]));
const sameBindings = (left, right) => deviceKinds.every(item => bindingActions.every(item2 => left[item][item2].join() === right[item][item2].join()));
const reservedCodes = new Set(["F5", "F11", "F12", "MetaLeft", "MetaRight"]);
const pointerPattern = /^(Mouse[0-4]|Wheel(Up|Down))$/;
const padPattern = /^Pad(\d|1\d|[LR][XY][+-])$/;
const keyPattern = /^[A-Z][A-Za-z0-9]{1,23}$/;
const unsupportedPattern = /^(Mouse|Wheel|Pad|Unidentified)/;
const isPointerBinding = code => pointerPattern.test(code);
const chordParts = chord => chord.includes("+Pad") ? chord.split("+Pad").map((item, index) => index ? `Pad${item}` : item) : [chord];
function stickRoles(pad) {
  const usesStick = value => directionActions.some(item => pad[item]?.some(value2 => value2.startsWith(`Pad${value}`)));
  const left = usesStick("L");
  const right = usesStick("R");
  return {
    move: left ? "L" : right ? "R" : null,
    aim: right ? left ? null : "L" : "R"
  };
}
// Allow mouse and wheel codes only on the primary layout, filter reserved keyboard codes and accept a pad flick or a chord of up to three distinct pad controls.
function validBinding(kind, code) {
  if (typeof code != "string") {
    return false;
  }
  if (kind === "pad") {
    const values = chordParts(code);
    return code === flickBinding || values.length <= 3 && new Set(values).size === values.length && values.every(item => padPattern.test(item));
  }
  if (pointerPattern.test(code)) {
    return kind === "kbm";
  }
  return keyPattern.test(code) && !unsupportedPattern.test(code) && !reservedCodes.has(code);
}
// Reserve the last primary pause slot for Escape and rerun conflict resolution when the inferred aim stick changes, stopping after at most four passes.
function normalizeBindings(proposed, current) {
  const bindings = mapDevices(value => mapActions(value2 => readActionBindings(proposed, value, value2)));
  bindings.kbm.pause = [...(bindings.kbm.pause ?? []).slice(0, maxBindings - 1), "Escape"];
  let {
    aim
  } = stickRoles(mapActions(value => bindings.pad[value] ?? defaultBindings.pad[value]));
  for (let index = 0;; index++) {
    const conflicts = resolveConflicts(bindings, current, aim);
    const aim2 = stickRoles(conflicts.pad).aim;
    if (aim2 === aim || index === 3) {
      return conflicts;
    }
    aim = aim2;
  }
}
// Resolve shared controls in priority order (new, retained custom, retained default, implicit default), then try the winning actions’ previous inputs for displaced bindings and keep pad pause bound.
function resolveConflicts(bindings, current, aim) {
  const candidates = [];
  for (const kind of deviceKinds) {
    for (const action of bindingActions) {
      const value = bindings[kind][action];
      for (const item of value ?? defaultBindings[kind][action]) {
        const rank = value ? current[kind][action].includes(item) ? defaultBindings[kind][action].includes(item) ? 1 : 2 : 3 : 0;
        candidates.push({
          kind,
          action,
          b: item,
          rank
        });
      }
    }
  }
  const parts = value5 => value5 === flickBinding ? [flickBinding, ...stickDirections.filter(item3 => item3[3] === aim)] : chordParts(value5);
  const occupied = new Map();
  const claim = value5 => {
    for (const item3 of parts(value5.b)) {
      occupied.set(item3, value5);
    }
  };
  const available = (first, second) => validBinding(first, second) && parts(second).every(item3 => !occupied.has(item3));
  const availablePreviousBindings = (first, second) => parts(first.b).map(item3 => occupied.get(item3)).flatMap(value5 => value5 && (second || value5.kind === first.kind) ? current[value5.kind][value5.action] : []).filter(item3 => available(first.kind, item3));
  const displacedCandidates = [];
  for (const item2 of [...candidates].sort((left, right) => right.rank - left.rank)) {
    if (available(item2.kind, item2.b)) {
      claim(item2);
    } else {
      displacedCandidates.push(item2);
    }
  }
  const resolvedBindings = mapDevices(() => mapActions(() => []));
  for (const candidate of candidates) {
    const value2 = displacedCandidates.includes(candidate) ? availablePreviousBindings(candidate, false)[0] : candidate.b;
    if (value2) {
      if (value2 !== candidate.b) {
        claim({
          ...candidate,
          b: value2
        });
      }
      resolvedBindings[candidate.kind][candidate.action].push(value2);
    }
  }
  for (const kind2 of deviceKinds) {
    for (const action2 of bindingActions) {
      const value3 = kind2 === "pad" && action2 === "pause";
      const values = resolvedBindings[kind2][action2];
      const values2 = displacedCandidates.filter(item3 => item3.kind === kind2 && item3.action === action2);
      if (values.length || !value3 && !values2.length && bindings[kind2][action2]) {
        continue;
      }
      let result = [...values2.flatMap(value5 => availablePreviousBindings(value5, true)), ...defaultBindings[kind2][action2], ...(value3 ? padCaptureOrder : [])].find(item3 => available(kind2, item3));
      if (!result && value3) {
        result = padStartBinding;
        const value4 = occupied.get(padStartBinding);
        resolvedBindings.pad[value4.action] = resolvedBindings.pad[value4.action].filter(item3 => item3 !== value4.b);
      }
      if (result) {
        claim({
          kind: kind2,
          action: action2,
          b: result,
          rank: 0
        });
        values.push(result);
      }
    }
  }
  return resolvedBindings;
}
// Read a string or list, keep up to four distinct valid codes excluding Escape, and preserve an explicit empty list while returning null for missing or wholly rejected input.
function readActionBindings(proposed, kind, action) {
  const device = proposed?.[kind];
  const raw = typeof device == "object" && device !== null ? device[action] : undefined;
  const codes = typeof raw == "string" ? [raw] : Array.isArray(raw) ? raw : null;
  if (!codes) {
    return null;
  }
  const valid = [...new Set(codes.filter(item => validBinding(kind, item) && item !== "Escape"))].slice(0, maxBindings);
  if (valid.length || !codes.length) {
    return valid;
  }
  return null;
}
// Identify punctuation codes to query and learn, and supply their printed characters when neither typing nor the browser layout provides a label.
const punctuationKeys = {
  Backquote: "`",
  Minus: "-",
  Equal: "=",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  Comma: ",",
  Period: ".",
  Slash: "/",
  IntlBackslash: "<",
  IntlRo: "_",
  IntlYen: "¥"
};
const letterCodePattern = /^Key[A-Z]$/;
const printablePattern = /^[\p{Script=Latin}\p{P}\p{S}]$/u;
// Prefer learned characters over the browser layout and code defaults, reporting a change only when the visible label changes so cached prompts can be refreshed.
class KeyboardLayout {
  loaded = new Map();
  typed = new Map();
  async load(keyboard) {
    try {
      const value4 = await keyboard?.getLayoutMap?.();
      if (!value4) {
        return false;
      }
      let enabled2 = false;
      for (const item28 of [...letterCodes, ...Object.keys(punctuationKeys)]) {
        enabled2 = this.put(this.loaded, item28, value4.get(item28)) || enabled2;
      }
      return enabled2;
    } catch {
      return false;
    }
  }
  learn(code, key, shiftOrCapsLock) {
    return (letterCodePattern.test(code) || code in punctuationKeys) && (!shiftOrCapsLock || /\p{L}/u.test(key)) && this.put(this.typed, code, key);
  }
  printed(code) {
    const character = this.typed.get(code) ?? this.loaded.get(code) ?? (letterCodePattern.test(code) ? code[3] : punctuationKeys[code]);
    if (character === undefined) {
      return;
    }
    const uppercase = character.toUpperCase();
    if (uppercase.length === 1) {
      return uppercase;
    }
    return character;
  }
  put(labelsByCode, code, character) {
    if (!character || !printablePattern.test(character)) {
      return false;
    }
    const previousLabel = this.printed(code);
    labelsByCode.set(code, character.toLowerCase());
    return this.printed(code) !== previousLabel;
  }
}
const letterCodes = Array.from({
  length: 26
}, (first, second) => `Key${String.fromCharCode(65 + second)}`);

export { KeyboardLayout, bindingActions, buttonActions, cameraChoices, cameraStep, chordParts, copyBindings, createBindings, deviceKinds, directionActions, distanceChoices, flickBinding, isPointerBinding, keyLabels, normalizeBindings, reservedCodes, sameBindings, stickDirections, stickRoles, systemActions, validBinding }
