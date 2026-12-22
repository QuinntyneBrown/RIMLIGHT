// Controller identification, sampling, repeat and motors. See issues 014.

import { bindingActions, chordParts, directionActions, keyLabels, stickDirections, stickRoles } from './bindings.js'

function keyCaption(code, layout) {
  const keyLabel = keyLabels[code];
  if (keyLabel) {
    return keyLabel[0];
  }
  if (code.startsWith("Digit")) {
    return code.slice(5);
  }
  if (code.startsWith("Numpad")) {
    return `Num ${code.slice(6)}`;
  }
  return layout.printed(code) ?? splitCode(code);
}
function spokenKeyName(code, layout) {
  const keyLabel = keyLabels[code];
  if (keyLabel) {
    return keyLabel[1];
  }
  if (code.startsWith("Numpad")) {
    return `Numpad ${code.slice(6)}`;
  }
  return `${keyCaption(code, layout)} key`;
}
const splitCode = code => code.replace(/([a-z])([A-Z0-9])/g, "$1 $2");
// Prefer the physical key code and fall back to the key value and location to distinguish number pad digits and right-hand modifiers when the code is missing or unidentified.
function eventCode(event) {
  if (event.code && event.code !== "Unidentified") {
    return event.code;
  }
  const keyValue = event.key ?? "";
  if (/^[a-z]$/i.test(keyValue)) {
    return `Key${keyValue.toUpperCase()}`;
  }
  if (/^[0-9]$/.test(keyValue)) {
    return `${event.location === 3 ? "Numpad" : "Digit"}${keyValue}`;
  }
  if (keyValue === " ") {
    return "Space";
  }
  if (keyValue === "Shift" || keyValue === "Control" || keyValue === "Alt" || keyValue === "Meta") {
    return `${keyValue}${event.location === 2 ? "Right" : "Left"}`;
  }
  if (keyValue in keyLabels) {
    return keyValue;
  }
  return "";
}
const padButtonCount = 20;
const blankPadState = () => ({
  buttons: new Array(padButtonCount).fill(0),
  lx: 0,
  ly: 0,
  rx: 0,
  ry: 0
});
const controllerNames = {
  "054c:0268": "DualShock 3",
  "054c:05c4": "DualShock 4",
  "054c:09cc": "DualShock 4",
  "054c:0ba0": "DualShock 4",
  "054c:0ce6": "DualSense",
  "054c:0df2": "DualSense Edge",
  "057e:2009": "Switch Pro Controller",
  "057e:200e": "Joy-Con Pair",
  "057e:2006": "Joy-Con (L)",
  "057e:2007": "Joy-Con (R)"
};
// Parse either browser ID format into a lowercase USB key, choose a glyph family from the vendor and name, and prefer known model labels for connection notices.
function identifyController(id) {
  const usbMatch = /vendor:\s*([0-9a-f]{4})\s*product:\s*([0-9a-f]{4})/i.exec(id) ?? /^([0-9a-f]{4})-([0-9a-f]{4})-/i.exec(id);
  const vendorId = usbMatch?.[1].toLowerCase() ?? "";
  const usbKey = usbMatch ? `${vendorId}:${usbMatch[2].toLowerCase()}` : "";
  const cleanName = id.replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, "").replace(/\s*\((xinput|standard|vendor)[^)]*\)?/gi, "").replace(/\s*extended gamepad$/i, "").trim();
  const glyphFamily = vendorId === "054c" || /dualshock|dualsense|playstation|sixaxis|^ps[345]\b|^wireless controller$/i.test(cleanName) ? "playstation" : vendorId === "057e" || /joy-?con|nintendo|switch|^pro controller/i.test(cleanName) ? "switch" : vendorId === "045e" || /xbox|x-box|xinput/i.test(id) ? "xbox" : "generic";
  const displayLabel = controllerNames[usbKey] ?? (glyphFamily === "xbox" && /xinput/i.test(id) ? "Xbox Controller" : cleanName.slice(0, 28) || "Controller");
  return {
    glyphs: glyphFamily,
    label: displayLabel,
    usb: usbKey
  };
}
const buttonIndices = Array.from({
  length: padButtonCount
}, (first, second) => second);
// Map all 20 button slots directly and use axes 0–3 for the two sticks, including on unmapped pads with at least 16 buttons and at most six axes.
const standardPadMap = {
  buttons: buttonIndices,
  sticks: [0, 1, 2, 3]
};
const genericButtons = [1, 2, 0, 3, 4, 5, 6, 7, 8, 9, 10, 11, -1, -1, -1, -1, 12, 13];
const twinUsbButtons = [2, 1, 3, 0, 4, 5, 6, 7, 8, 9, 10, 11];
const usbAdapterButtons = [2, 1, 3, 0, 6, 7, 4, 5, 8, 9, 10, 11];
const nintendoButtons = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, -1, -1, -1, -1, 12, 13];
const compactButtons = [0, 1, 2, 3, 4, 5, -1, -1, 6, 7, 9, 10, -1, -1, -1, -1, 8];
// Infer the button map, stick axes, triggers and D-pad encoding from control counts, USB identity and whether candidate trigger axes start below −0.9.
function fallbackLayout(pad) {
  const buttonCount = pad.buttons.length;
  const axisCount = pad.axes.length;
  const pressed = value2 => (pad.axes[value2] ?? 0) < -.9;
  if (buttonCount >= 16 && axisCount <= 6) {
    return standardPadMap;
  }
  const usb = identifyController(pad.id).usb;
  const buttons = usb === "0079:0006" ? twinUsbButtons : usb === "0810:0001" ? usbAdapterButtons : usb.startsWith("057e") ? nintendoButtons : genericButtons;
  if (axisCount >= 10) {
    const value = pressed(2) && pressed(5);
    return {
      buttons,
      hat: 9,
      sticks: value ? [0, 1, 3, 4] : [0, 1, 2, 5],
      triggers: value ? [2, 5] : pressed(3) && pressed(4) ? [3, 4] : undefined
    };
  }
  if (axisCount === 8) {
    return {
      buttons: buttonCount === 11 ? compactButtons : buttons,
      sticks: [0, 1, 3, 4],
      triggers: [2, 5],
      hatXY: [6, 7]
    };
  }
  if (axisCount === 6) {
    if (pressed(2) && pressed(5)) {
      return {
        buttons,
        sticks: [0, 1, 3, 4],
        triggers: [2, 5]
      };
    }
    return {
      buttons,
      sticks: [0, 1, 2, 3],
      hatXY: [4, 5]
    };
  }
  return {
    buttons,
    sticks: [0, 1, 2, 3]
  };
}
// Select a layout once, then read clamped stick axes and remapped buttons into reusable state, merging D-pad hats and enabling each trigger axis only after it reads below −0.5.
function createPadReader(pad) {
  const standard = pad.mapping === "standard";
  const mapping = standard ? standardPadMap : fallbackLayout(pad);
  const triggers = [false, false];
  const axis = (first, second) => {
    const value = second < 0 ? 0 : first.axes[second];
    if (Number.isFinite(value)) {
      return Math.max(-1, Math.min(1, value));
    }
    return 0;
  };
  return {
    read: (input, input2) => {
      const buttons = input2.buttons;
      for (let index = 0; index < padButtonCount; index++) {
        buttons[index] = pressureValue(input.buttons[mapping.buttons[index] ?? -1]);
      }
      input2.lx = axis(input, mapping.sticks[0]);
      input2.ly = axis(input, mapping.sticks[1]);
      input2.rx = axis(input, mapping.sticks[2]);
      input2.ry = axis(input, mapping.sticks[3]);
      if (mapping.triggers) {
        for (let index2 = 0; index2 < 2; index2++) {
          const value = axis(input, mapping.triggers[index2]);
          if (value < -.5) {
            triggers[index2] = true;
          }
          if (triggers[index2]) {
            buttons[6 + index2] = Math.max(buttons[6 + index2], (value + 1) / 2);
          }
        }
      }
      if (mapping.hat !== undefined) {
        const value2 = input.axes[mapping.hat] ?? 0;
        const value3 = value2 !== 0 && Math.abs(value2) < 1.05 ? Math.round((value2 + 1) * 3.5) : -1;
        if (value3 === 7 || value3 === 0 || value3 === 1) {
          buttons[12] = 1;
        }
        if (value3 >= 1 && value3 <= 3) {
          buttons[15] = 1;
        }
        if (value3 >= 3 && value3 <= 5) {
          buttons[13] = 1;
        }
        if (value3 >= 5) {
          buttons[14] = 1;
        }
      }
      if (mapping.hatXY) {
        const value4 = axis(input, mapping.hatXY[0]);
        const value5 = axis(input, mapping.hatXY[1]);
        buttons[12] = Math.max(buttons[12], -value5);
        buttons[13] = Math.max(buttons[13], value5);
        buttons[14] = Math.max(buttons[14], -value4);
        buttons[15] = Math.max(buttons[15], value4);
      }
      return input2;
    },
    numbers: standard || mapping === standardPadMap || mapping.buttons === compactButtons ? null : mapping.buttons
  };
}
// Return zero for a missing button, pass numeric samples through and prefer a positive analog value over the pressed flag.
function pressureValue(button) {
  if (button === undefined) {
    return 0;
  }
  if (typeof button == "number") {
    return button;
  }
  if (button.value > 0) {
    return button.value;
  }
  if (button.pressed) {
    return 1;
  }
  return 0;
}
const dpadLabels = ["D-pad ↑", "D-pad ↓", "D-pad ←", "D-pad →"];
const padLabels = {
  xbox: ["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "View", "Menu", "L3", "R3", ...dpadLabels, "Xbox", "Share"],
  playstation: ["✕", "○", "□", "△", "L1", "R1", "L2", "R2", "Share", "Options", "L3", "R3", ...dpadLabels, "PS", "Touchpad"],
  switch: ["B", "A", "Y", "X", "L", "R", "ZL", "ZR", "−", "+", "L3", "R3", ...dpadLabels, "Home", "Capture"],
  generic: ["A", "B", "X", "Y", "L1", "R1", "L2", "R2", "Select", "Start", "L3", "R3", ...dpadLabels, "Home", "Extra"]
};
const accessiblePadNames = {
  "✕": "Cross",
  "○": "Circle",
  "□": "Square",
  "△": "Triangle",
  "−": "Minus",
  "+": "Plus",
  LB: "Left bumper",
  RB: "Right bumper",
  LT: "Left trigger",
  RT: "Right trigger",
  L3: "Left stick click",
  R3: "Right stick click",
  "D-pad ↑": "D-pad up",
  "D-pad ↓": "D-pad down",
  "D-pad ←": "D-pad left",
  "D-pad →": "D-pad right"
};
const dpadDirections = ["up", "down", "left", "right"];
const faceDirections = ["down", "right", "left", "up"];
// Build prompt text, an accessible name and shape for a button, stick direction or flick, showing one-based physical button numbers on remapped generic pads where available.
function padCaption(code, glyphs, stick) {
  if (code === "PadFlick") {
    return {
      text: `${stick}S flick`,
      name: `Flick the ${stick === "L" ? "left" : "right"} stick`,
      shape: "stick"
    };
  }
  const stickMatch = /^Pad([LR])([XY])([+-])$/.exec(code);
  if (stickMatch) {
    const side = dpadDirections[(stickMatch[2] === "X" ? 2 : 0) + (stickMatch[3] === "+" ? 1 : 0)];
    return {
      text: `${stickMatch[1]}S ${"↑↓←→"[dpadDirections.indexOf(side)]}`,
      name: `${stickMatch[1] === "L" ? "Left" : "Right"} stick ${side}`,
      shape: "stick",
      side
    };
  }
  const buttonIndex = Number(code.slice(3));
  const shape = buttonIndex < 4 ? "face" : buttonIndex < 6 ? "bumper" : buttonIndex < 8 ? "trigger" : buttonIndex < 10 ? "system" : buttonIndex < 12 ? "stick" : buttonIndex < 16 ? "dpad" : "system";
  const side2 = buttonIndex < 4 ? faceDirections[buttonIndex] : buttonIndex >= 12 && buttonIndex < 16 ? dpadDirections[buttonIndex - 12] : undefined;
  const physicalButtonIndex = glyphs.glyphs === "generic" && glyphs.numbers && buttonIndex < 12 ? glyphs.numbers[buttonIndex] ?? -1 : -1;
  if (physicalButtonIndex >= 0) {
    return {
      text: String(physicalButtonIndex + 1),
      name: `Button ${physicalButtonIndex + 1}`,
      shape,
      side: side2
    };
  }
  const buttonLabel = buttonIndex === 8 && /^DualSense/.test(glyphs.label) ? "Create" : padLabels[glyphs.glyphs][buttonIndex] ?? `B${buttonIndex + 1}`;
  return {
    text: buttonLabel,
    name: accessiblePadNames[buttonLabel] ?? `${buttonLabel} button`,
    shape,
    side: side2
  };
}
const maxBufferedPresses = 4;
const pressLifetimeMs = 1e3;
let lastPressOrder = 0;
// Queue press and release times in milliseconds and consume at most one due transition per read so a quick tap between ticks can appear as a press followed by a release.
class ActionLatch {
  down = false;
  order = 0;
  unseen = 0;
  seen = false;
  times = [];
  set(isDown, atMs) {
    if (isDown !== this.down) {
      this.down = isDown;
      this.times.push(Math.max(atMs, this.times[this.unseen - 1] ?? -1 / 0));
      if (isDown) {
        this.order = ++lastPressOrder;
      }
      if (++this.unseen > maxBufferedPresses) {
        this.forget(2);
      }
    }
  }
  tap(atMs) {
    if (!this.down) {
      this.set(true, atMs);
      this.set(false, atMs);
    }
  }
  undo(atMs) {
    if (this.unseen > 0) {
      this.unseen--;
      this.times.pop();
      this.down = !this.down;
    } else {
      this.set(!this.down, atMs);
    }
  }
  read(nowMs, sampleAgeMs = 0) {
    this.expire(nowMs);
    if (this.unseen > 0 && (sampleAgeMs <= 0 || this.times[0] <= nowMs - sampleAgeMs)) {
      this.forget(1);
      this.seen = !this.seen;
    }
    return this.seen;
  }
  peek(nowMs) {
    this.expire(nowMs);
    if (this.unseen > 0) {
      return !this.seen;
    }
    return this.seen;
  }
  reset(isDown, atMs) {
    this.down = isDown;
    this.seen = false;
    this.unseen = isDown ? 1 : 0;
    this.times.length = 0;
    if (isDown) {
      this.times.push(atMs);
    }
  }
  expire(nowMs) {
    if (this.unseen > 1 && nowMs - this.times[this.unseen - 1] > pressLifetimeMs) {
      this.forget(this.unseen & -2);
    }
  }
  forget(transitionCount) {
    this.unseen -= transitionCount;
    this.times.splice(0, transitionCount);
  }
}
const vibrationSettings = {
  enabled: true
};
const maxRumbleMs = 5e3;
const intensity = strength => strength > 0 ? Math.min(1, strength) : 0;
const ignoreMotorFailure = pending => {
  pending?.catch?.(() => {});
};
// Cap requests at 5000 ms, mix the strongest value per channel over effects with more than 4 ms left and resend only when magnitudes change or the end time extends.
class RumbleMixer {
  effects = [];
  sent = {
    strong: 0,
    weak: 0,
    until: 0
  };
  play(gamepad, strongMagnitude, weakMagnitude, durationMs, nowMs) {
    const effect = {
      strong: intensity(strongMagnitude),
      weak: intensity(weakMagnitude),
      until: nowMs + Math.min(durationMs, maxRumbleMs)
    };
    if (!(!vibrationSettings.enabled || !(durationMs > 0) || !(effect.strong + effect.weak > 0))) {
      this.effects.push(effect);
      this.update(gamepad, nowMs);
    }
  }
  update(gamepad, nowMs) {
    if (!this.effects.length) {
      return;
    }
    if (!vibrationSettings.enabled) {
      return this.stop(gamepad);
    }
    this.effects = this.effects.filter(item26 => item26.until > nowMs + 4);
    const mix = {
      strong: 0,
      weak: 0,
      until: 0
    };
    for (const effect of this.effects) {
      mix.strong = Math.max(mix.strong, effect.strong);
      mix.weak = Math.max(mix.weak, effect.weak);
      mix.until = Math.max(mix.until, effect.until);
    }
    const lastSent = this.sent;
    if (!(!mix.until || mix.strong === lastSent.strong && mix.weak === lastSent.weak && mix.until <= lastSent.until)) {
      this.sent = mix;
      this.send(gamepad, mix, mix.until - nowMs);
    }
  }
  stop(gamepad) {
    if (this.effects.length) {
      this.effects = [];
      this.sent = {
        strong: 0,
        weak: 0,
        until: 0
      };
      try {
        const value4 = motorFor(gamepad);
        if (value4?.reset) {
          ignoreMotorFailure(value4.reset());
        } else {
          ignoreMotorFailure(value4?.pulse?.(0, 1));
        }
      } catch {}
    }
  }
  send(gamepad, mix, remainingMs) {
    const actuator = motorFor(gamepad);
    if (!actuator) {
      return;
    }
    const durationMs = Math.round(remainingMs);
    try {
      if (actuator.playEffect && (!actuator.effects || actuator.effects.includes("dual-rumble"))) {
        ignoreMotorFailure(actuator.playEffect("dual-rumble", {
          startDelay: 0,
          duration: durationMs,
          strongMagnitude: mix.strong,
          weakMagnitude: mix.weak
        }));
      } else {
        ignoreMotorFailure(actuator.pulse?.(Math.max(mix.strong, mix.weak * .6), durationMs));
      }
    } catch {}
  }
}
// Prefer the gamepad vibration actuator, fall back to the first haptic actuator and return null when neither API is available.
const motorFor = pad => pad?.vibrationActuator ?? pad?.hapticActuators?.[0] ?? null;
const stickDeadZone = .12;
const stickFullAt = .85;
// Zero the movement vector through radius 0.12, then scale its magnitude linearly to full speed at 0.85 while preserving direction.
function readStick(x, y, out) {
  const magnitude = Math.hypot(x, y);
  if (!(magnitude > stickDeadZone)) {
    out.x = out.y = 0;
    return out;
  }
  const scale = Math.min(1, (magnitude - stickDeadZone) / (stickFullAt - stickDeadZone)) / magnitude;
  out.x = x * scale;
  out.y = y * scale;
  return out;
}
// Rotate right and forward movement or aim into court X and Z using input yaw in radians, snapping components below 1e-9 in magnitude to zero.
function rotateMovement(x, y, yaw, out) {
  const sinYaw = Math.sin(yaw);
  const cosYaw = Math.cos(yaw);
  out.x = removeDrift(y * sinYaw - x * cosYaw);
  out.z = removeDrift(y * cosYaw + x * sinYaw);
}
const removeDrift = value => Math.abs(value) < 1e-9 ? 0 : value;
const flickReset = .3;
const flickThreshold = .58;
const flickWindowMs = 110;
// Track the closest point to center between samples so a fast reversal can count as a flick when the stick reaches radius 0.58 within 110 ms of a centered or aligned sample.
class StickFlick {
  armed = true;
  left = 0;
  to = {
    x: 0,
    y: 0
  };
  was = {
    x: 0,
    y: 0
  };
  near = 0;
  update(stickX, stickY, nowMs) {
    const radius = Math.hypot(stickX, stickY);
    const projectionOnLastDirection = stickX * this.to.x + stickY * this.to.y;
    const previousPoint = this.was;
    const deltaX = stickX - previousPoint.x;
    const deltaY = stickY - previousPoint.y;
    const closestPointFraction = Math.min(1, Math.max(0, -(previousPoint.x * deltaX + previousPoint.y * deltaY) / (deltaX * deltaX + deltaY * deltaY || 1)));
    this.near = Math.min(this.near, Math.hypot(previousPoint.x + closestPointFraction * deltaX, previousPoint.y + closestPointFraction * deltaY));
    previousPoint.x = stickX;
    previousPoint.y = stickY;
    if (radius < flickReset || !this.armed && projectionOnLastDirection > .5 * radius) {
      this.left = nowMs;
    }
    if (radius < flickReset) {
      this.armed = true;
      return null;
    }
    if (radius < flickThreshold || !this.armed && (projectionOnLastDirection > -.2 * radius || this.near > flickThreshold)) {
      return null;
    }
    this.armed = false;
    this.near = radius;
    this.to.x = stickX / radius;
    this.to.y = stickY / radius;
    if (nowMs - this.left <= flickWindowMs) {
      return {
        x: this.to.x,
        y: this.to.y
      };
    }
    return null;
  }
  disarm() {
    this.armed = false;
    this.to.x = this.to.y = 0;
  }
}
const aimEngage = .35;
const aimRelease = .25;
// Output a unit aim vector above radius 0.35 and keep aiming until the radius falls to 0.25 or below, then output zero.
class StickAim {
  on = false;
  update(stickX, stickY, out) {
    const radius = Math.hypot(stickX, stickY);
    this.on = radius > (this.on ? aimRelease : aimEngage);
    out.x = this.on ? stickX / radius : 0;
    out.y = this.on ? stickY / radius : 0;
    return out;
  }
}
const navEngage = .6;
const navRelease = .35;
// Latch the dominant menu direction above 0.6 for the router to repeat, releasing below 0.35 or when the other axis exceeds both 0.6 and 1.4 times the held component.
class StickDirection {
  dir = null;
  update(stickX, stickY) {
    const absX = Math.abs(stickX);
    const absY = Math.abs(stickY);
    if (this.dir) {
      const value4 = this.dir === "left" || this.dir === "right";
      const value5 = this.dir === "right" || this.dir === "down" ? 1 : -1;
      const value6 = (value4 ? stickX : stickY) * value5;
      const value7 = value4 ? absY : absX;
      if (value6 < navRelease || value7 > navEngage && value7 > value6 * 1.4) {
        this.dir = null;
      }
    }
    if (!this.dir && Math.max(absX, absY) > navEngage) {
      this.dir = absX > absY ? stickX > 0 ? "right" : "left" : stickY > 0 ? "down" : "up";
    }
    return this.dir;
  }
}
const createActionState = project => Object.fromEntries(bindingActions.map(item => [item, project(item)]));
const continuousActions = new Set([...directionActions, "turbo", "stance"]);
const noBindings = [];
const isDirectional = action => directionActions.includes(action);
// Track held codes and chords per device so muting input preserves directions, turbo and stance while suppressing held action buttons until a fresh press.
let DeviceState = class {
  constructor(device) {
    this.dev = device;
  }
  latch = createActionState(() => new ActionLatch());
  nav = [];
  navT = 0;
  buttons = 0;
  sampledAt = -1 / 0;
  held = new Map();
  combos = createActionState(() => []);
  users = new Map();
  bind(bindings, atMs) {
    this.users.clear();
    this.combos = createActionState(value4 => bindings[value4].filter(item27 => !(isDirectional(value4) && stickDirections.includes(item27))).map(chordParts));
    for (const bindingAction of bindingActions) {
      for (const item26 of new Set(this.combos[bindingAction].flat())) {
        this.users.set(item26, [...(this.users.get(item26) ?? noBindings), bindingAction]);
      }
      this.latch[bindingAction].set(this.level(bindingAction), atMs);
    }
  }
  uses(code) {
    return this.users.has(code);
  }
  press(code, atMs) {
    this.held.set(code, false);
    return this.refresh(code, atMs);
  }
  release(code, atMs) {
    if (this.held.delete(code)) {
      this.refresh(code, atMs);
    }
  }
  tap(code, atMs) {
    const boundActions = this.users.get(code) ?? noBindings;
    for (const boundAction of boundActions) {
      this.latch[boundAction].tap(atMs);
    }
    return boundActions;
  }
  unrelease(code, atMs) {
    this.held.set(code, false);
    for (const item26 of this.users.get(code) ?? noBindings) {
      if (this.level(item26) && !this.latch[item26].down) {
        this.latch[item26].undo(atMs);
      }
    }
  }
  mute(atMs) {
    for (const item26 of this.held.keys()) {
      this.held.set(item26, true);
    }
    this.restart(value4 => continuousActions.has(value4) && this.level(value4), atMs);
  }
  clear(atMs) {
    this.held.clear();
    this.restart(() => false, atMs);
  }
  restart(isActionDown, atMs) {
    for (const bindingAction of bindingActions) {
      this.latch[bindingAction].reset(isActionDown(bindingAction), atMs);
    }
    this.nav = [];
    this.buttons = 0;
  }
  refresh(code, atMs) {
    const affectedActions = this.users.get(code);
    if (affectedActions) {
      return affectedActions.filter(item26 => {
        const down = this.latch[item26].down;
        this.latch[item26].set(this.level(item26), atMs);
        return !down && this.latch[item26].down;
      });
    }
    return noBindings;
  }
  level(action) {
    return this.combos[action].some(item26 => item26.every(item27 => this.held.has(item27) && (continuousActions.has(action) || !this.held.get(item27))));
  }
};
const padCodes = [...Array.from({
  length: padButtonCount
}, (first, second) => `Pad${second}`), ...stickDirections];
// Press a logical button above 0.20 and keep it down until its value reaches 0.12 or less.
const triggerThresholds = [.2, .12];
// Press a signed stick binding above 0.55 and release at 0.35 or below, independently of menu navigation and analog movement.
const buttonThresholds = [.55, .35];
const chordThreshold = .28;
// Keep the device when replacing its reader, report transitions against stored button and axis levels and ignore each cleared stick until its radius falls below 0.28.
class GamepadState extends DeviceState {
  raw = null;
  down = padCodes.map(() => false);
  motor = new RumbleMixer();
  stickNav = new StickDirection();
  aim = {
    x: 0,
    y: 0
  };
  flick = null;
  face;
  sticks = {
    move: "L",
    aim: "R"
  };
  state = blankPadState();
  shaped = {
    L: {
      x: 0,
      y: 0
    },
    R: {
      x: 0,
      y: 0
    }
  };
  frozen = {
    L: false,
    R: false
  };
  flicker = new StickFlick();
  aimer = new StickAim();
  read;
  ways = {
    up: [],
    down: [],
    left: [],
    right: []
  };
  constructor(device, gamepad) {
    super(device);
    [this.face, this.read] = this.meet(gamepad);
  }
  adopt(gamepad) {
    if (this.disconnectedId !== gamepad.id) {
      this.down.fill(false);
    }
    this.disconnectedId = null;
    [this.face, this.read] = this.meet(gamepad);
  }
  meet(gamepad) {
    const {
      read: readState,
      numbers: buttonNumbers
    } = createPadReader(gamepad);
    const gamepadFace = {
      ...identifyController(gamepad.id),
      numbers: buttonNumbers
    };
    this.dev.label = gamepadFace.label;
    this.dev.glyphs = gamepadFace.glyphs;
    return [gamepadFace, readState];
  }
  bind(bindings, nowMs) {
    super.bind(bindings, nowMs);
    this.sticks = stickRoles(bindings);
    for (const directionAction of directionActions) {
      this.ways[directionAction] = bindings[directionAction].filter(item26 => stickDirections.includes(item26));
    }
  }
  mute(nowMs) {
    super.mute(nowMs);
    this.still();
  }
  clear(nowMs) {
    super.clear(nowMs);
    this.still();
    this.frozen.L = this.frozen.R = true;
    for (const item26 of [this.shaped.L, this.shaped.R, this.aim]) {
      item26.x = item26.y = 0;
    }
  }
  still() {
    this.flick = null;
    this.flicker.disarm();
  }
  poll(gamepad, unusedNowMs, onControlChange) {
    this.raw = gamepad;
    const state = this.read(gamepad, this.state);
    const leftReady = this.thaw("L", state.lx, state.ly);
    const rightReady = this.thaw("R", state.rx, state.ry);
    readStick(leftReady ? state.lx : 0, leftReady ? state.ly : 0, this.shaped.L);
    readStick(rightReady ? state.rx : 0, rightReady ? state.ry : 0, this.shaped.R);
    const axes = [leftReady ? state.lx : 0, leftReady ? state.ly : 0, rightReady ? state.rx : 0, rightReady ? state.ry : 0];
    let anyDown = false;
    for (let index16 = 0; index16 < padCodes.length; index16++) {
      const value4 = index16 - padButtonCount;
      const matches = (value4 < 0 ? state.buttons[index16] : axes[value4 >> 1] * (value4 & 1 ? 1 : -1)) > (value4 < 0 ? triggerThresholds : buttonThresholds)[this.down[index16] ? 1 : 0];
      anyDown ||= matches;
      if (matches !== this.down[index16]) {
        this.down[index16] = matches;
        onControlChange(padCodes[index16], matches);
      }
    }
    return anyDown;
  }
  pollAim(nowMs) {
    const [stickX, stickY] = this.stick(this.sticks.aim);
    this.aimer.update(stickX, stickY, this.aim);
    return this.flicker.update(stickX, stickY, nowMs);
  }
  pollNav() {
    const [stickX, stickY] = this.stick(this.sticks.move ?? "L");
    return this.stickNav.update(stickX, stickY);
  }
  move(out) {
    const maxAlongDirection = value4 => this.ways[value4].reduce((first, second) => Math.max(first, this.along(second)), 0);
    out.x = maxAlongDirection("right") - maxAlongDirection("left");
    out.y = maxAlongDirection("up") - maxAlongDirection("down");
    const magnitude = Math.hypot(out.x, out.y);
    if (magnitude > 1) {
      out.x /= magnitude;
      out.y /= magnitude;
    }
    return out;
  }
  along(axisCode) {
    const shapedStick = this.shaped[axisCode[3]];
    return (axisCode[4] === "X" ? shapedStick.x : shapedStick.y) * (axisCode[5] === "+" ? 1 : -1);
  }
  stick(stickSide) {
    if (!stickSide || this.frozen[stickSide]) {
      return [0, 0];
    }
    if (stickSide === "L") {
      return [this.state.lx, this.state.ly];
    }
    return [this.state.rx, this.state.ry];
  }
  thaw(stickSide, stickX, stickY) {
    if (this.frozen[stickSide] && Math.hypot(stickX, stickY) < chordThreshold) {
      this.frozen[stickSide] = false;
    }
    return !this.frozen[stickSide];
  }
}

export { DeviceState, GamepadState, eventCode, keyCaption, padCaption, rotateMovement, spokenKeyName, vibrationSettings }
