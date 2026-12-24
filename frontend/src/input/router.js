// Menu actions, pointer and device routing. See issues 013, 015.

import { KeyboardLayout, bindingActions, buttonActions, chordParts, copyBindings, createBindings, deviceKinds, directionActions, flickBinding, isPointerBinding, normalizeBindings, reservedCodes, sameBindings, stickRoles, systemActions, validBinding } from './bindings.js'
import { DeviceState, GamepadState, eventCode, keyCaption, padCaption, rotateMovement, spokenKeyName, vibrationSettings } from './gamepads.js'
import { inputButtons } from '../catalog/rules.js'
import menuBindings from '../data/input/router/menuBindings.json' with {type:'json'}

const maxPads = 8;
// Invert a keyboard layout so every alternative key code looks up its menu action directly.
const menuActionMap = bindings => new Map(Object.entries(bindings).flatMap(([value, items]) => items.map(item => [item, value])));
// Resolve primary menu keys, including the arrow keys while the second layout is inactive.
const primaryMenuKeys = menuActionMap(menuBindings.kbm);
// Look up second-player menu actions first so a non-directional key such as Period can activate that layout and confirm.
const secondaryMenuKeys = menuActionMap(menuBindings.kb2);
// Map menu actions to standard gamepad button indices before applying controller-specific confirmation order.
const padMenuButtons = {
  up: 12,
  down: 13,
  left: 14,
  right: 15,
  confirm: 0,
  back: 1,
  start: 9,
  tabL: 4,
  tabR: 5,
  alt: 2,
  alt2: 3,
  info: 8
};
// Swap only confirm and back for Switch glyphs so the menu reads the same buttons it displays.
const menuButton = (action, device) => device.glyphs === "switch" && (action === "confirm" || action === "back") ? 1 - padMenuButtons[action] : padMenuButtons[action];
const repeatDelay = .38;
const repeatInterval = .095;
const capturedMenuCodes = new Set(["Space", "Tab", "Enter", "Backspace", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "Home", "End", "ContextMenu", "AltLeft", "AltRight", "F1", "F2", "F3", "F4", "F6", "F7", "F8", "F9", "F10"]);
const modifierGraceMs = 200;
const targetRadius = .9;
const targetDepth = 2.4;
// When teammates are supplied, accept the cursor only within a strict radius of 0.9 court units around a segment extending 2.4 units from a teammate along (sin yaw, cos yaw).
const pointsAtTeammate = (context, pointer) => {
  if (!context.mates) {
    return true;
  }
  const sinYaw = Math.sin(context.camYaw);
  const cosYaw = Math.cos(context.camYaw);
  for (const mate of context.mates) {
    const dx = pointer.x - mate.x;
    const dz = pointer.z - mate.z;
    const minValue = Math.min(targetDepth, Math.max(0, dx * sinYaw + dz * cosYaw));
    if (Math.hypot(dx - sinYaw * minValue, dz - cosYaw * minValue) < targetRadius) {
      return true;
    }
  }
  return false;
};
const mouseLifetimeMs = 3e3;
// Suppress game clicks for 350 ms after window focus or for the same interval after entering play if a menu press occurred less than 350 ms before entry.
const focusGuardMs = 350;
const rightHandKeys = /^(Key[YUIOPHJKLNM]|Semicolon|Quote|Comma|Period|Slash|Bracket(Left|Right)|Backslash|Enter|Numpad.+)$/;
// Let the primary keyboard borrow the second layout's direction and turbo bindings until the second player activates that layout.
const sharedKeys = [...directionActions, "turbo"];
const isControlKey = code => code === "ControlLeft" || code === "ControlRight";
const isShiftKey = code => code === "ShiftLeft" || code === "ShiftRight";
// Identify the four directions eligible for held navigation repeat and shared arrow-key routing.
const isMenuDirection = action => directionActions.includes(action);
// Check the first entry of the composed path before falling back to the event target so a shadow host does not hide the originating control.
const eventElement = event => {
  const target = event.composedPath?.()[0] ?? event.target;
  if (target && typeof target.tagName == "string") {
    return target;
  }
  return null;
};
// Default an input with no type to text and return an empty string for other elements.
const inputType = element => element?.tagName === "INPUT" ? element.type || "text" : "";
const buttonInputPattern = /^(button|checkbox|color|file|image|radio|range|reset|submit)$/;
// Exclude text areas, editable content and text-entry inputs from ordinary key routing after the capture check.
const isEditable = element => !!element && (element.tagName === "TEXTAREA" || element.isContentEditable === true || element.tagName === "INPUT" && !buttonInputPattern.test(inputType(element)));
// Mark directions and confirmations with a native control action before the router checks defaultPrevented as it drains the menu queue.
function consumesNativeKey(element, code, action) {
  if (element) {
    if (isMenuDirection(action)) {
      return element.tagName === "SELECT" || /^(range|radio)$/.test(inputType(element));
    }
    if (action !== "confirm") {
      return false;
    }
    if (element.tagName === "BUTTON" || element.tagName === "SUMMARY" || element.tagName === "INPUT" && inputType(element) !== "range") {
      return true;
    }
    if (code === "Space") {
      return element.tagName === "SELECT";
    }
    return element.tagName === "A" && element.hasAttribute("href");
  }
  return false;
}
function gamepadPolicyDenied(documentRef) {
  try {
    const documentRef2 = documentRef;
    const value = documentRef2?.permissionsPolicy ?? documentRef2?.featurePolicy;
    return value?.features?.().includes("gamepad") === true && value.allowsFeature?.("gamepad") === false;
  } catch {
    return false;
  }
}
// Route inputs to capture, menu and system queues or per-device match commands, advancing buffered button transitions only when sampling a game frame.
class InputRouter {
  cursor = {
    x: 0,
    y: 0,
    inside: false
  };
  env;
  kbm = new DeviceState({
    id: "kbm",
    kind: "kbm",
    label: "Keyboard + mouse",
    glyphs: "keyboard",
    connected: true,
    lastUsed: 0
  });
  kb2 = new DeviceState({
    id: "kb2",
    kind: "kb2",
    label: "Arrows + numpad",
    glyphs: "keyboard",
    connected: false,
    lastUsed: 0
  });
  pads = [];
  current = this.kbm.dev;
  how = "ui";
  bindings = createBindings();
  layout = new KeyboardLayout();
  glyphs = new Map();
  uiQueue = [];
  systemQueue = [];
  listeners = new Set();
  unlisten = [];
  changed = false;
  keys = new Map();
  second = false;
  hand = "free";
  clicks = false;
  mousedAt = -1 / 0;
  path = {
    sum: 0,
    at: 0
  };
  focusAt = -1 / 0;
  asked = false;
  clickAt = -1 / 0;
  gameAt = -1 / 0;
  shiftUp = {
    codes: [],
    at: -1 / 0
  };
  masked = null;
  wheel = {
    sum: 0,
    at: 0,
    notch: 0
  };
  travel = {
    sum: 0,
    at: 0
  };
  menuOnce = false;
  pending = null;
  swallow = new Set();
  padsRefusedUntil = 0;
  padsRefused = false;
  tmp = {
    x: 0,
    z: 0
  };
  vec = {
    x: 0,
    y: 0
  };
  constructor(environment = {}) {
    this.env = {
      window: environment.window ?? (typeof window === "undefined" ? null : window),
      document: environment.document ?? (typeof document === "undefined" ? null : document),
      navigator: environment.navigator ?? (typeof navigator === "undefined" ? null : navigator),
      now: environment.now ?? (() => performance.now()),
      stamped: environment.stamped ?? !environment.now
    };
    this.padsRefused = gamepadPolicyDenied(this.env.document);
    this.rebind();
    this.listen();
    this.layout.load(this.keyboard).then(value4 => {
      if (value4) {
        this.stale();
      }
    });
  }
  devices() {
    return [this.kbm.dev, ...this.pads.flatMap(value4 => value4 ? [value4.dev] : []), this.kb2.dev];
  }
  get active() {
    return this.current;
  }
  get padAccess() {
    if (typeof this.env.navigator?.getGamepads != "function") {
      return "missing";
    }
    if (this.padsRefused && !this.pads.some(item26 => item26)) {
      return "blocked";
    }
    return "ok";
  }
  padState(deviceId) {
    const deviceInput = this.find(deviceId);
    if (deviceInput instanceof GamepadState && deviceInput.dev.connected) {
      return deviceInput.state;
    }
    return null;
  }
  get mode() {
    return this.how;
  }
  onChange(listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
  stale() {
    this.changed = true;
    this.glyphs.clear();
  }
  flush() {
    if (this.changed) {
      this.changed = false;
      for (const item26 of [...this.listeners]) {
        item26();
      }
    }
  }
  touch(deviceInput, nowMs) {
    deviceInput.dev.lastUsed = nowMs;
    if (this.current !== deviceInput.dev) {
      this.current = deviceInput.dev;
      this.stale();
    }
  }
  update(elapsedSeconds) {
    const nowMs = this.env.now();
    if (!this.env.document?.hidden) {
      this.pollPads(nowMs);
    }
    if (this.masked && nowMs > this.masked.until) {
      this.dropShift(nowMs);
    }
    for (const item26 of this.players()) {
      const value4 = item26.nav[item26.nav.length - 1];
      if (value4) {
        item26.navT -= elapsedSeconds;
        if (!(item26.navT > 0)) {
          item26.navT = repeatInterval;
          this.pushUi(item26, value4.dir, true, value4.dom);
        }
      }
    }
    this.flush();
  }
  players() {
    return [this.kbm, this.kb2, ...this.pads.filter(item26 => item26 !== undefined)];
  }
  find(deviceId) {
    if (deviceId === "kbm") {
      return this.kbm;
    }
    if (deviceId === "kb2") {
      return this.kb2;
    }
    return this.pads.find(item26 => item26?.dev.id === deviceId);
  }
  sample(deviceId, frameContext) {
    return this.frame(deviceId, frameContext, true);
  }
  peek(deviceId, frameContext) {
    return this.frame(deviceId, frameContext, false);
  }
  isDown(action, deviceId) {
    if (this.how !== "game") {
      return false;
    }
    return (deviceId === undefined ? this.players() : [this.find(deviceId)]).some(item26 => item26?.latch[action].down === true && (item26 !== this.kb2 || this.second));
  }
  frame(deviceId, frameContext, consumeTransitions) {
    const command = {
      mx: 0,
      mz: 0,
      ax: 0,
      az: 0,
      buttons: 0
    };
    const deviceInput = this.find(deviceId);
    if (!deviceInput || this.how !== "game") {
      return command;
    }
    const nowMs = this.env.now();
    if (consumeTransitions) {
      deviceInput.sampledAt = nowMs;
      if (deviceInput === this.kb2) {
        this.wakeSecond(nowMs);
      }
    }
    const readAction = value4 => consumeTransitions ? deviceInput.latch[value4].read(nowMs, frameContext.ago) : deviceInput.latch[value4].peek(nowMs);
    const cameraYawRad = Number.isFinite(frameContext.camYaw) ? frameContext.camYaw : 0;
    const resolveAxisByPressOrder = (x, y, z, w) => x && y ? deviceInput.latch[z].order > deviceInput.latch[w].order ? 1 : -1 : x ? 1 : y ? -1 : 0;
    let moveRight = resolveAxisByPressOrder(readAction("right"), readAction("left"), "right", "left");
    let moveForward = resolveAxisByPressOrder(readAction("up"), readAction("down"), "up", "down");
    if (moveRight && moveForward) {
      moveRight *= Math.SQRT1_2;
      moveForward *= Math.SQRT1_2;
    } else {
      if (!moveRight && !moveForward && deviceInput instanceof GamepadState) {
        ({
          x: moveRight,
          y: moveForward
        } = deviceInput.move(this.vec));
      }
    }
    rotateMovement(moveRight, moveForward, cameraYawRad, this.tmp);
    command.mx = this.tmp.x;
    command.mz = this.tmp.z;
    for (const [buttonAction, buttonAction2] of buttonActions) {
      if (readAction(buttonAction)) {
        command.buttons |= buttonAction2;
      }
    }
    const newlyPressedButtons = command.buttons & ~deviceInput.buttons;
    if (consumeTransitions) {
      deviceInput.buttons = command.buttons;
    }
    if (deviceInput instanceof GamepadState) {
      const point = (newlyPressedButtons & inputButtons.TRICK && deviceInput.flick && nowMs - deviceInput.flick.at < 1e3 ? deviceInput.flick : null) ?? deviceInput.aim;
      if (consumeTransitions && newlyPressedButtons & inputButtons.TRICK) {
        deviceInput.flick = null;
      }
      rotateMovement(point.x, -point.y, cameraYawRad, this.tmp);
      command.ax = this.tmp.x;
      command.az = this.tmp.z;
    } else if (deviceInput === this.kbm && frameContext.cursor && this.points(nowMs) && (!(command.buttons & inputButtons.TRICK) || newlyPressedButtons & (inputButtons.PASS | inputButtons.LOB))) {
      const dx = frameContext.cursor.x - frameContext.athlete.x;
      const dz = frameContext.cursor.z - frameContext.athlete.z;
      const distance = Math.hypot(dx, dz);
      if (distance > .25 && pointsAtTeammate(frameContext, frameContext.cursor)) {
        command.ax = dx / distance;
        command.az = dz / distance;
      }
    }
    return command;
  }
  takeUiEvents() {
    const events = this.uiQueue.map(({
      ev: item26,
      dom: item27
    }) => item27 ? {
      ...item26,
      native: item26.native === true && !item27.defaultPrevented
    } : item26);
    this.uiQueue.length = 0;
    return events;
  }
  takeSystemEvents() {
    return this.systemQueue.splice(0);
  }
  pushUi(deviceInput, action, repeat, keyEvent) {
    if (this.how !== "ui" || this.pending) {
      return;
    }
    if (this.uiQueue.length >= 32) {
      this.uiQueue.shift();
    }
    const menuEvent = {
      device: deviceInput.dev.id,
      action,
      repeat
    };
    if (keyEvent) {
      menuEvent.native = consumesNativeKey(eventElement(keyEvent), eventCode(keyEvent), action);
      menuEvent.at = keyEvent.timeStamp;
    }
    this.uiQueue.push({
      ev: menuEvent,
      dom: keyEvent
    });
  }
  pressUi(deviceInput, sourceCode, action, keyEvent) {
    if (isMenuDirection(action)) {
      deviceInput.nav = [...deviceInput.nav.filter(item26 => item26.from !== sourceCode), {
        from: sourceCode,
        dir: action,
        dom: keyEvent
      }];
      deviceInput.navT = repeatDelay;
    }
    this.pushUi(deviceInput, action, false, keyEvent);
  }
  releaseUi(deviceInput, sourceCode) {
    if (deviceInput.nav.length) {
      if (deviceInput.nav[deviceInput.nav.length - 1].from === sourceCode) {
        deviceInput.navT = repeatDelay;
      }
      deviceInput.nav = deviceInput.nav.filter(item26 => item26.from !== sourceCode);
    }
  }
  pushSystem(deviceInput, pressedActions) {
    for (const action of systemActions) {
      if (pressedActions.includes(action) && this.systemQueue.length < 32) {
        this.systemQueue.push({
          device: deviceInput.dev.id,
          action
        });
      }
    }
  }
  setMode(mode) {
    if (mode === this.how) {
      return;
    }
    this.how = mode;
    const nowMs = this.env.now();
    this.uiQueue.length = 0;
    this.systemQueue.length = 0;
    if (mode === "game") {
      this.gameAt = nowMs;
      this.mousedAt = -1 / 0;
      this.setSecond(false, nowMs);
      try {
        const activeElement = this.env.document?.activeElement;
        if (activeElement && activeElement !== this.env.document?.body) {
          activeElement.blur?.();
        }
      } catch {}
    } else {
      for (const item26 of [...this.keys.keys()]) {
        if (item26.startsWith("Mouse")) {
          this.keyUp(item26, nowMs);
        }
      }
      if (!this.second && this.kb2.dev.connected) {
        this.drop(this.kb2);
      }
    }
    this.settle(nowMs);
    this.lockKeys();
    this.flush();
  }
  settle(nowMs = this.env.now()) {
    for (const item26 of this.players()) {
      item26.mute(nowMs);
    }
  }
  letGo = () => {
    const now = this.env.now();
    this.keys.clear();
    this.swallow.clear();
    this.masked = null;
    for (const item26 of this.players()) {
      item26.clear(now);
    }
    for (const pad of this.pads) {
      pad?.motor.stop(pad.raw);
    }
    this.uiQueue.length = 0;
  };
  timeOf(event) {
    const nowMs = this.env.now();
    const eventTimeMs = this.env.stamped ? event.timeStamp : nowMs;
    if (eventTimeMs > nowMs - 500 && eventTimeMs < nowMs) {
      return eventTimeMs;
    }
    return nowMs;
  }
  onKeyDown = event => {
    const value4 = eventCode(event);
    if (!value4 || event.isComposing) {
      return;
    }
    const value5 = this.timeOf(event);
    if (this.captureKey(event, value4)) {
      return;
    }
    const value6 = event.shiftKey || event.getModifierState?.("CapsLock") === true;
    if (!event.ctrlKey && !event.altKey && !event.metaKey && this.layout.learn(value4, event.key, value6)) {
      this.stale();
    }
    if (!isEditable(eventElement(event)) && !reservedCodes.has(value4)) {
      this.keyDown(event, value4, value5);
    }
  };
  keyDown(event, code, atMs) {
    if (!this.isShortcut(event, code, atMs) && (this.how === "game" && this.claims(event, code) && event.preventDefault(), !(this.mendShift(event, code, atMs) || event.repeat))) {
      if (this.keys.has(code)) {
        this.keyUp(code, atMs);
      }
      this.keys.set(code, atMs);
      if (this.how === "ui") {
        this.kbm.press(code, atMs);
        this.kb2.press(code, atMs);
        if (!event.ctrlKey && !event.altKey) {
          this.menuKey(event, code, atMs);
        }
        return;
      }
      if (this.kb2.uses(code) && /^Numpad/.test(code)) {
        this.wakeSecond(atMs);
      }
      this.gameKey(this.kbm, code, atMs, true);
      this.gameKey(this.kb2, code, atMs, this.second);
    }
  }
  menuKey(event, code, atMs) {
    const secondAction = secondaryMenuKeys.get(code);
    if (secondAction && (this.second || !isMenuDirection(secondAction))) {
      this.wakeSecond(atMs);
      this.touch(this.kb2, atMs);
      this.pressUi(this.kb2, code, secondAction, event);
      return;
    }
    this.touch(this.kbm, atMs);
    const primaryAction = primaryMenuKeys.get(code);
    if (primaryAction) {
      this.pressUi(this.kbm, code, primaryAction, event);
    }
  }
  gameKey(deviceInput, code, atMs, isActiveLayout) {
    const pressedActions = deviceInput.press(code, atMs);
    if (!(!isActiveLayout || !deviceInput.uses(code))) {
      this.touch(deviceInput, atMs);
      this.pushSystem(deviceInput, pressedActions);
      if (deviceInput === this.kbm) {
        this.noteHand(pressedActions, code);
      }
    }
  }
  points(nowMs) {
    return this.hand === "mouse" || this.hand === "free" && nowMs - this.mousedAt < mouseLifetimeMs;
  }
  noteHand(pressedActions, code) {
    const isPass = pressedActions.includes("pass");
    if (!isPass && !pressedActions.includes("shoot")) {
      return;
    }
    const isPointerInput = isPointerBinding(code);
    const previousPromptState = `${this.hand}${this.clicks}`;
    if (isPointerInput) {
      this.hand = isPass ? "mouse" : this.hand === "keys" ? "free" : this.hand;
    } else {
      if (rightHandKeys.test(code)) {
        this.hand = "keys";
      } else {
        if (isPass && this.hand === "mouse") {
          this.hand = "free";
        }
      }
    }
    if (isPointerInput) {
      this.clicks = true;
    } else {
      if (this.hand === "keys") {
        this.clicks = false;
      }
    }
    if (previousPromptState !== `${this.hand}${this.clicks}`) {
      this.stale();
    }
  }
  onKeyUp = event => {
    const value4 = eventCode(event);
    if (!value4) {
      return;
    }
    const at = this.timeOf(event);
    if (this.swallow.delete(value4)) {
      stopInputEvent(event);
      return;
    }
    if (this.how === "game" && this.keys.has(value4) && !isEditable(eventElement(event)) && this.claims(event, value4)) {
      event.preventDefault();
    }
    if (isShiftKey(value4)) {
      const codes = [...this.keys.keys()].filter(item27 => isShiftKey(item27) && (item27 === value4 || !event.shiftKey));
      this.masked = null;
      for (const code of codes) {
        this.keyUp(code, at);
      }
      this.shiftUp = {
        codes,
        at
      };
    } else {
      this.keyUp(value4, at);
    }
    if (this.masked?.by === value4) {
      this.masked.until = at + 60;
    }
    if (value4.startsWith("Meta")) {
      for (const item26 of [...this.keys.keys()]) {
        if (!isShiftKey(item26) && !isControlKey(item26) && !item26.startsWith("Mouse")) {
          this.keyUp(item26, at);
        }
      }
    }
  };
  keyUp(code, atMs) {
    this.keys.delete(code);
    for (const item26 of [this.kbm, this.kb2]) {
      item26.release(code, atMs);
      this.releaseUi(item26, code);
    }
  }
  mendShift(event, code, atMs) {
    if (isShiftKey(code) && this.masked) {
      this.masked = null;
      return true;
    }
    if (/^Numpad(\d|Decimal)$/.test(code) && !event.repeat && !event.shiftKey && event.key.length > 1 && atMs - this.shiftUp.at < 15 && this.shiftUp.codes.length && event.getModifierState?.("NumLock")) {
      for (const code2 of this.shiftUp.codes) {
        this.keys.set(code2, atMs);
        this.kbm.unrelease(code2, atMs);
        this.kb2.unrelease(code2, atMs);
      }
      this.masked = {
        codes: this.shiftUp.codes,
        by: code,
        until: 1 / 0
      };
    }
    return false;
  }
  dropShift(nowMs) {
    for (const item26 of this.masked?.codes ?? []) {
      this.keyUp(item26, nowMs);
    }
    this.masked = null;
  }
  wakeSecond(nowMs) {
    this.setSecond(true, nowMs);
  }
  setSecond(enabled2, nowMs) {
    if (this.second !== enabled2) {
      this.second = enabled2;
      if (enabled2) {
        this.kb2.mute(nowMs);
        if (!this.kb2.dev.connected) {
          this.kb2.dev.connected = true;
          this.stale();
        }
      }
      this.bindFirst(nowMs);
    }
  }
  isShortcut(event, code, atMs) {
    if (event.metaKey) {
      return true;
    }
    if (!event.ctrlKey || event.altKey || isControlKey(code) || code.startsWith("Alt")) {
      return false;
    }
    if (this.how !== "game") {
      return true;
    }
    const boundCtrlDownAtMs = [...this.keys].find(([item26]) => isControlKey(item26) && (this.kbm.uses(item26) || this.kb2.uses(item26)))?.[1];
    if (boundCtrlDownAtMs === undefined) {
      return true;
    }
    if (isShiftKey(code) || code === "Space" || directionActions.some(item26 => this.bindings.kbm[item26].includes(code)) || this.second && this.kb2.uses(code)) {
      return false;
    }
    return event.shiftKey || atMs - boundCtrlDownAtMs < modifierGraceMs || !this.kbm.uses(code);
  }
  claims(event, code) {
    if (reservedCodes.has(code) || event.altKey && code === "F4") {
      return false;
    }
    return capturedMenuCodes.has(code) || code.startsWith("Numpad") || event.key?.length === 1 || this.kbm.uses(code) || this.kb2.uses(code);
  }
  onMouseDown = event => {
    const text = `Mouse${event.button}`;
    if (this.pending?.kind === "kbm") {
      stopInputEvent(event);
      if (validBinding("kbm", text)) {
        this.swallow.add(text);
        this.endCapture(text);
      }
      return;
    }
    this.swallow.delete(text);
    const clickAt = this.env.now();
    this.point(event);
    if (this.how === "ui") {
      this.clickAt = clickAt;
    }
    if (this.how === "game" && !isEditable(eventElement(event))) {
      event.preventDefault();
      let enabled2 = false;
      try {
        const asked = this.env.document?.hasFocus?.() === false;
        enabled2 = asked && !this.asked;
        this.asked = asked;
        if (asked) {
          this.env.window?.focus();
        }
      } catch {}
      if (enabled2 || clickAt - this.focusAt < focusGuardMs || clickAt - this.gameAt < focusGuardMs && this.gameAt - this.clickAt < focusGuardMs) {
        this.swallow.add(text);
        if (event.button === 2) {
          this.menuOnce = true;
        }
        return;
      }
      this.keys.set(text, clickAt);
      if (event.button === 2) {
        this.menuOnce = true;
      }
      this.gameKey(this.kbm, text, this.timeOf(event), true);
    }
    this.touch(this.kbm, clickAt);
  };
  onMouseUp = event => {
    const text = `Mouse${event.button}`;
    if (this.swallow.has(text)) {
      stopInputEvent(event);
      return;
    }
    if (this.how === "game" && !isEditable(eventElement(event))) {
      event.preventDefault();
    }
    this.keyUp(text, this.timeOf(event));
  };
  onClick = event => {
    const text = `Mouse${event.type === "contextmenu" ? 2 : event.button}`;
    if (this.swallow.has(text)) {
      stopInputEvent(event);
      if (text !== "Mouse2") {
        this.swallow.delete(text);
      }
      return;
    }
    if (event.type !== "click") {
      if (this.how === "game" || event.type === "contextmenu" && this.menuOnce) {
        event.preventDefault();
      }
      if (event.type === "contextmenu") {
        this.menuOnce = false;
      }
    }
  };
  onMouseMove = input => {
    const mousedAt = this.env.now();
    const {
      x: cursor,
      y: cursor2
    } = this.cursor;
    this.point(input);
    if (input.isTrusted) {
      for (const [item26, item27] of [[0, 1], [1, 4], [2, 2]]) {
        if (!(input.buttons & item27) && this.keys.has(`Mouse${item26}`)) {
          this.keyUp(`Mouse${item26}`, mousedAt);
        }
      }
    }
    const value4 = Math.abs(this.cursor.x - cursor) + Math.abs(this.cursor.y - cursor2);
    if (!value4) {
      return;
    }
    this.path.sum = mousedAt - this.path.at > 400 ? value4 : this.path.sum + value4;
    this.path.at = mousedAt;
    if (this.path.sum > 24) {
      this.mousedAt = mousedAt;
    }
    if (this.current === this.kbm.dev) {
      this.kbm.dev.lastUsed = mousedAt;
      return;
    }
    const travel = this.travel;
    travel.sum = mousedAt - travel.at > 400 ? value4 : travel.sum + value4;
    travel.at = mousedAt;
    if (travel.sum > 40 && mousedAt - this.current.lastUsed > 1500) {
      this.touch(this.kbm, mousedAt);
    }
  };
  onMouseOut = value4 => {
    if (!value4.relatedTarget) {
      this.cursor.inside = false;
    }
  };
  point(event) {
    const windowTarget = this.env.window;
    this.cursor.x = event.clientX;
    this.cursor.y = event.clientY;
    this.cursor.inside = event.clientX >= 0 && event.clientY >= 0 && event.clientX < (windowTarget?.innerWidth ?? 1 / 0) && event.clientY < (windowTarget?.innerHeight ?? 1 / 0);
  }
  onWheel = event => {
    if (!(this.how === "game") && this.pending?.kind !== "kbm" || event.ctrlKey && !this.pending) {
      return;
    }
    event.preventDefault();
    const now = this.env.now();
    const wheel = this.wheel;
    if (now - wheel.at > 200) {
      wheel.sum = 0;
    }
    wheel.at = now;
    wheel.sum += event.deltaY * (event.deltaMode === 1 ? 33 : event.deltaMode === 2 ? 400 : 1);
    if (Math.abs(wheel.sum) < 50 || now - wheel.notch < 60) {
      return;
    }
    const value4 = wheel.sum < 0 ? "WheelUp" : "WheelDown";
    wheel.sum = 0;
    wheel.notch = now;
    if (this.pending) {
      this.endCapture(value4);
    } else if (this.kbm.uses(value4)) {
      this.touch(this.kbm, now);
      const value5 = this.kbm.tap(value4, now);
      this.pushSystem(this.kbm, value5);
      this.noteHand(value5, value4);
    }
  };
  inGame = event => {
    if (this.how === "game") {
      event.preventDefault();
    }
  };
  pollPads(nowMs) {
    const rawGamepads = this.readPads(nowMs);
    if (rawGamepads) {
      for (let index16 = 0; index16 < maxPads; index16++) {
        const record = rawGamepads[index16];
        let pad = this.pads[index16];
        if (!record || record.connected === false) {
          if (pad?.dev.connected) {
            this.unplug(pad, nowMs);
          }
          continue;
        }
        if (pad) {
          if (!pad.dev.connected || pad.raw?.id !== record.id) {
            pad.adopt(record);
            pad.dev.connected = true;
            this.stale();
          }
        } else {
          pad = new GamepadState({
            id: `pad${index16}`,
            kind: "pad",
            label: "",
            glyphs: "generic",
            connected: true,
            lastUsed: nowMs
          }, record);
          pad.bind(this.bindings.pad, nowMs);
          this.pads[index16] = pad;
          this.stale();
        }
        this.pollPad(pad, record, nowMs);
      }
    }
  }
  readPads(nowMs) {
    if (nowMs < this.padsRefusedUntil) {
      return null;
    }
    try {
      return this.env.navigator?.getGamepads?.() ?? null;
    } catch {
      this.padsRefusedUntil = nowMs + 3e3;
      if (!this.padsRefused) {
        this.padsRefused = true;
        this.stale();
      }
      return null;
    }
  }
  pollPad(padInput, rawGamepad, nowMs) {
    let sawPress = false;
    if (padInput.poll(rawGamepad, nowMs, (first, second) => {
      if (!second) {
        padInput.release(first, nowMs);
        this.releaseUi(padInput, first);
        return;
      }
      sawPress = true;
      if (this.pending) {
        if (this.pending.kind === "pad") {
          this.endCapture(first);
        } else {
          if (first === `Pad${menuButton("back", padInput.face)}`) {
            this.endCapture(null);
          }
        }
        return;
      }
      const value4 = padInput.press(first, nowMs);
      if (this.how === "game") {
        this.pushSystem(padInput, value4);
      } else {
        const value5 = Object.keys(padMenuButtons).find(item26 => first === `Pad${menuButton(item26, padInput.face)}`);
        if (value5) {
          this.pressUi(padInput, first, value5, null);
        }
      }
    })) {
      padInput.dev.lastUsed = nowMs;
    }
    if (sawPress) {
      this.touch(padInput, nowMs);
    }
    const flick = padInput.pollAim(nowMs);
    if (flick && this.how === "game" && !this.pending && padInput.uses(flickBinding) && !padInput.latch.trick.down) {
      padInput.flick = {
        ...flick,
        at: nowMs
      };
      padInput.tap(flickBinding, nowMs);
    }
    const previousDirection = padInput.stickNav.dir;
    const direction = padInput.pollNav();
    if (direction !== previousDirection) {
      if (direction && this.how === "ui") {
        this.pressUi(padInput, "stick", direction, null);
      } else {
        this.releaseUi(padInput, "stick");
      }
    }
    padInput.motor.update(rawGamepad, nowMs);
  }
  unplug(padInput, nowMs) {
    const shouldPause = this.how === "game" && nowMs - padInput.sampledAt < 1e3;
    padInput.clear(nowMs);
    // Keep button levels so holding Start through a disconnect cannot join twice.
    padInput.disconnectedId = padInput.raw?.id;
    padInput.raw = null;
    if (shouldPause) {
      this.pushSystem(padInput, ["pause"]);
    }
    this.drop(padInput);
  }
  drop(deviceInput) {
    deviceInput.dev.connected = false;
    if (this.current === deviceInput.dev) {
      this.current = this.devices().filter(item26 => item26.connected).reduce((first, second) => second.lastUsed > first.lastUsed ? second : first);
    }
    this.stale();
  }
  rumble(deviceId, strongMagnitude, weakMagnitude, durationMs) {
    const deviceInput = this.find(deviceId);
    if (deviceInput instanceof GamepadState && deviceInput.dev.connected) {
      deviceInput.motor.play(deviceInput.raw, strongMagnitude, weakMagnitude, durationMs, this.env.now());
    }
  }
  get vibration() {
    return vibrationSettings.enabled;
  }
  set vibration(enabled2) {
    vibrationSettings.enabled = enabled2;
    if (!enabled2) {
      for (const pad of this.pads) {
        pad?.motor.stop(pad.raw);
      }
    }
  }
  getBindings() {
    return copyBindings(this.bindings);
  }
  defaultBindings() {
    return createBindings();
  }
  setBindings(requestedBindings) {
    const validatedBindings = normalizeBindings(requestedBindings, this.bindings);
    if (!sameBindings(validatedBindings, this.bindings)) {
      this.bindings = validatedBindings;
      this.rebind();
      this.lockKeys();
      this.stale();
      this.flush();
    }
  }
  rebind() {
    const nowMs = this.env.now();
    this.bindFirst(nowMs);
    this.kb2.bind(this.bindings.kb2, nowMs);
    for (const pad of this.pads) {
      pad?.bind(this.bindings.pad, nowMs);
    }
  }
  bindFirst(nowMs) {
    const {
      kbm: primaryBindings,
      kb2: secondBindings
    } = this.bindings;
    this.kbm.bind(this.second ? primaryBindings : {
      ...primaryBindings,
      ...Object.fromEntries(sharedKeys.map(item26 => [item26, [...primaryBindings[item26], ...secondBindings[item26]]]))
    }, nowMs);
  }
  capture(deviceKind) {
    this.cancelCapture();
    return new Promise(done => {
      this.pending = {
        kind: deviceKind,
        done
      };
    });
  }
  cancelCapture() {
    this.endCapture(null);
  }
  endCapture(codeOrNull) {
    const pendingCapture = this.pending;
    this.pending = null;
    pendingCapture?.done(codeOrNull);
  }
  captureKey(event, code) {
    if (this.swallow.has(code)) {
      stopInputEvent(event);
      return true;
    }
    if (!this.pending || reservedCodes.has(code)) {
      return false;
    }
    stopInputEvent(event);
    if (!event.repeat) {
      this.swallow.add(code);
      if (code === "Escape") {
        this.endCapture(null);
      } else {
        if (this.pending.kind !== "pad" && validBinding(this.pending.kind, code)) {
          this.endCapture(code);
        }
      }
    }
    return true;
  }
  glyph(action, device = this.current) {
    return this.glyphInfo(action, device).text;
  }
  glyphInfo(action, device = this.current) {
    const cacheKey = `${device.id} ${action}`;
    let glyph = this.glyphs.get(cacheKey);
    if (!glyph) {
      this.glyphs.set(cacheKey, glyph = this.drawGlyph(this.shown(action, device), device));
    }
    return glyph;
  }
  bindingName(code, device) {
    return this.drawGlyph(code, device ?? this.current).text;
  }
  controlName(code, device) {
    return this.drawGlyph(code, device ?? this.current).name;
  }
  moveGlyph(device = this.current) {
    const directionCodes = ["up", "left", "down", "right"].map(item26 => this.bindings[device.kind][item26][0]);
    if (device.kind === "pad") {
      const value4 = /^Pad([LR])[XY]/.exec(directionCodes[0] ?? "");
      if (value4) {
        return `${value4[1]}S`;
      }
      if (directionCodes[0] === "Pad12") {
        return "D-pad";
      }
      return directionCodes.map(item26 => item26 ? this.bindingName(item26, device) : "").join(" ");
    }
    if (directionCodes.every(item26 => item26?.startsWith("Arrow"))) {
      return "Arrows";
    }
    const keyLabels2 = directionCodes.map(item26 => item26 ? this.bindingName(item26, device) : "");
    return keyLabels2.join(keyLabels2.every(values2 => values2.length === 1) ? "" : " ");
  }
  shown(action, device) {
    if (bindingActions.includes(action)) {
      const items = this.bindings[device.kind][action];
      if (device.kind !== "kbm") {
        return items[0];
      }
      const values2 = items.filter(item26 => !isPointerBinding(item26));
      if (this.hand !== "keys") {
        return (this.clicks && action === "shoot" ? items.find(isPointerBinding) : values2[0]) ?? items[0];
      }
      return values2[action === "shoot" || action === "pass" || action === "trick" || action === "lob" ? values2.length - 1 : 0] ?? items[0];
    }
    const menuAction = action;
    if (device.kind === "pad") {
      return `Pad${menuButton(menuAction, this.faceOf(device))}`;
    }
    return menuBindings[device.kind][menuAction][0];
  }
  faceOf(device) {
    const knownPads = this.pads.filter(item26 => item26 !== undefined);
    return (knownPads.find(item26 => item26.dev === device || item26.dev.id === device.id) ?? knownPads.find(item26 => item26.dev.connected))?.face ?? {
      glyphs: "xbox",
      label: "",
      usb: "",
      numbers: null
    };
  }
  drawGlyph(code, device) {
    if (!code) {
      return {
        text: "",
        name: "Not set",
        shape: "none"
      };
    }
    if (!code.startsWith("Pad")) {
      return {
        text: keyCaption(code, this.layout),
        name: spokenKeyName(code, this.layout),
        shape: isPointerBinding(code) ? "mouse" : "key"
      };
    }
    const padFace = this.faceOf(device);
    const aimStick = stickRoles(this.bindings.pad).aim ?? "R";
    const parts = chordParts(code).map(item26 => padCaption(item26, padFace, aimStick));
    if (parts.length === 1) {
      return parts[0];
    }
    return {
      text: parts.map(item26 => item26.text).join("+"),
      name: parts.map(entry => entry.name).join(" and "),
      shape: "combo"
    };
  }
  get keyboard() {
    try {
      return this.env.navigator?.keyboard;
    } catch {
      return;
    }
  }
  lockKeys = () => {
    try {
      const keyboard = this.keyboard;
      if (!keyboard?.lock) {
        return;
      }
      if (!this.env.document?.fullscreenElement) {
        keyboard.unlock?.();
        return;
      }
      const value4 = this.how === "game" ? deviceKinds.flatMap(value5 => value5 === "pad" ? [] : bindingActions.flatMap(value6 => this.bindings[value5][value6])) : [];
      keyboard.lock([...new Set(["Escape", ...value4.filter(item26 => !isPointerBinding(item26))])]).catch(() => {});
    } catch {}
  };
  onBeforeUnload = event => {
    const value4 = [...this.keys.keys()].some(item26 => isControlKey(item26) && (this.kbm.uses(item26) || this.kb2.uses(item26)));
    if (this.how === "game" && value4) {
      event.preventDefault();
    }
  };
  listen() {
    const {
      window: windowTarget,
      document: documentTarget
    } = this.env;
    const addListener = (x, y, z) => {
      if (!x) {
        return;
      }
      const options2 = {
        capture: true,
        passive: false
      };
      x.addEventListener(y, z, options2);
      this.unlisten.push(() => x.removeEventListener(y, z, options2));
    };
    addListener(windowTarget, "keydown", this.onKeyDown);
    addListener(windowTarget, "keyup", this.onKeyUp);
    addListener(windowTarget, "mousedown", this.onMouseDown);
    addListener(windowTarget, "mouseup", this.onMouseUp);
    addListener(windowTarget, "mousemove", this.onMouseMove);
    addListener(windowTarget, "mouseout", this.onMouseOut);
    addListener(windowTarget, "wheel", this.onWheel);
    for (const item26 of ["click", "auxclick", "contextmenu"]) {
      addListener(windowTarget, item26, this.onClick);
    }
    for (const item27 of ["selectstart", "dragstart"]) {
      addListener(windowTarget, item27, this.inGame);
    }
    for (const item28 of ["pointerdown", "pointerup"]) {
      addListener(windowTarget, item28, this.onPointer);
    }
    addListener(windowTarget, "blur", this.onBlur);
    addListener(windowTarget, "focus", this.onFocus);
    addListener(windowTarget, "pagehide", this.letGo);
    addListener(windowTarget, "beforeunload", this.onBeforeUnload);
    addListener(documentTarget, "visibilitychange", this.onVisibility);
    addListener(documentTarget, "fullscreenchange", this.lockKeys);
  }
  onPointer = event => {
    if (this.pending?.kind === "kbm" || event.type === "pointerup" && this.swallow.has(`Mouse${event.button}`)) {
      event.stopImmediatePropagation();
    }
  };
  onBlur = value4 => {
    if (value4.target === this.env.window) {
      this.asked = false;
      this.letGo();
    }
  };
  onFocus = value4 => {
    if (value4.target === this.env.window) {
      this.focusAt = this.env.now();
    }
  };
  onVisibility = () => {
    if (this.env.document?.hidden) {
      this.letGo();
    }
  };
  dispose() {
    this.cancelCapture();
    this.letGo();
    for (const item26 of this.unlisten.splice(0)) {
      item26();
    }
    this.listeners.clear();
  }
}
// Cancel the browser default and stop subsequent listeners for captured input and suppressed follow-up events.
function stopInputEvent(event) {
  event.preventDefault();
  event.stopImmediatePropagation();
}
// Create a router with optional window, document, navigator and clock overrides for replaying input.
const createInputRouter = environment => new InputRouter(environment);

export { createInputRouter }
