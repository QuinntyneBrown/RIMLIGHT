// Input focus management, UI context and navigation hooks. See issues 017.

import { createContext } from 'preact'
import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { jsx } from 'preact/jsx-runtime'

const isFocusDirection = action => action === "up" || action === "down" || action === "left" || action === "right";
const focusHandlers = new WeakMap();
function setFocusHandler(element, handler) {
  if (element) {
    if (handler) {
      focusHandlers.set(element, handler);
    } else {
      focusHandlers.delete(element);
    }
  }
}
const isTextControl = element => element instanceof HTMLTextAreaElement || element instanceof HTMLInputElement && element.type === "text";
const isHorizontalDirection = direction => direction === "left" || direction === "right";
// Require a candidate's leading edge to advance by more than one CSS pixel and its trailing edge to advance or clear the starting rectangle.
function extendsInFocusDirection(direction, originRect, candidateRect) {
  switch (direction) {
    case "left":
      return (originRect.right > candidateRect.right || originRect.left >= candidateRect.right) && originRect.left > candidateRect.left + 1;
    case "right":
      return (originRect.left < candidateRect.left || originRect.right <= candidateRect.left) && originRect.right < candidateRect.right - 1;
    case "up":
      return (originRect.bottom > candidateRect.bottom || originRect.top >= candidateRect.bottom) && originRect.top > candidateRect.top + 1;
    case "down":
      return (originRect.top < candidateRect.top || originRect.bottom <= candidateRect.top) && originRect.bottom < candidateRect.bottom - 1;
  }
}
const focusGap = (direction, source, target) => Math.max(0, direction === "left" ? source.left - target.right : direction === "right" ? target.left - source.right : direction === "up" ? source.top - target.bottom : target.top - source.bottom);
const focusStep = (direction, source, target) => Math.max(1, direction === "left" ? source.left - target.left : direction === "right" ? target.right - source.right : direction === "up" ? source.top - target.top : target.bottom - source.bottom);
const focusCrossDistance = (direction, source, target) => isHorizontalDirection(direction) ? Math.abs(source.top + source.height / 2 - target.top - target.height / 2) : Math.abs(source.left + source.width / 2 - target.left - target.width / 2);
const overlapsFocusBand = (direction, source, target) => isHorizontalDirection(direction) ? target.bottom > source.top + 2 && target.top < source.bottom - 2 : target.right > source.left + 2 && target.left < source.right - 2;
// Reject an unaligned candidate whose perpendicular center offset exceeds 2.5 times the forward edge advance, counting at least one pixel of advance.
const isTooFarOffAxis = (direction, originRect, candidateRect) => !overlapsFocusBand(direction, originRect, candidateRect) && focusCrossDistance(direction, originRect, candidateRect) > 2.5 * focusStep(direction, originRect, candidateRect);
// Prefer an aligned target on horizontal moves or when its vertical gap is shorter than the other target's advance, otherwise ranking by 13 times the squared gap plus the squared perpendicular offset.
function preferFocusCandidate(direction, originRect, candidateRect, bestRect) {
  const candidateAligned = overlapsFocusBand(direction, originRect, candidateRect);
  const bestAligned = overlapsFocusBand(direction, originRect, bestRect);
  if (candidateAligned !== bestAligned) {
    const [value, value2] = candidateAligned ? [candidateRect, bestRect] : [bestRect, candidateRect];
    if (isHorizontalDirection(direction) || focusGap(direction, originRect, value) < focusStep(direction, originRect, value2)) {
      return candidateAligned;
    }
  }
  const scoreRect = value3 => {
    const value4 = focusGap(direction, originRect, value3);
    const value5 = focusCrossDistance(direction, originRect, value3);
    return 13 * value4 * value4 + value5 * value5;
  };
  return scoreRect(candidateRect) < scoreRect(bestRect);
}
// Route input to the top layer, remember the default cursor's selection by layer name and restore lost focus by previous ID, then nearest center, then layer defaults.
class MenuFocusManager {
  source = "kbm";
  sound = () => {};
  redraw = () => {};
  layers = [];
  memory = new Map();
  px = -1;
  py = -1;
  skip = false;
  since = 0;
  hovering = false;
  finger = false;
  looking = false;
  constructor() {
    if (typeof document === "undefined") {
      return;
    }
    const preventMenuKeyDefaults = event => {
      if (!(!this.top || isTextControl(document.activeElement))) {
        if (["Enter", "Space", "Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Backspace"].includes(event.code)) {
          event.preventDefault();
        }
      }
    };
    window.addEventListener("keydown", preventMenuKeyDefaults, {
      capture: true
    });
    window.addEventListener("keyup", preventMenuKeyDefaults, {
      capture: true
    });
    document.addEventListener("pointermove", value4 => this.pointer(value4, false), {
      passive: true
    });
    document.addEventListener("pointerdown", value4 => this.pointer(value4, true), {
      capture: true,
      passive: true
    });
    document.addEventListener("click", event => {
      if (!event.isTrusted || !this.finger || !this.top) {
        return;
      }
      if (this.looking) {
        this.looking = false;
        event.stopPropagation();
        event.preventDefault();
        return;
      }
      const value4 = event.target.closest("[data-f]");
      if (value4 && this.top.root.contains(value4)) {
        this.click(value4);
      }
    }, {
      capture: true
    });
    document.addEventListener("mousedown", event => {
      if (this.top && !isTextControl(event.target)) {
        event.preventDefault();
      }
    });
  }
  get top() {
    return this.layers[this.layers.length - 1];
  }
  get active() {
    return this.layers.length > 0;
  }
  get typing() {
    return isTextControl(document.activeElement);
  }
  get byPointer() {
    return this.hovering;
  }
  get byTouch() {
    return this.finger;
  }
  push(root, options2 = {}) {
    const layer = {
      root,
      o: options2,
      cur: new Map(),
      rect: new Map()
    };
    this.layers.push(layer);
    this.changed();
    const rememberedOrInitialId = options2.memory && this.memory.get(options2.memory) || options2.initial;
    if (rememberedOrInitialId) {
      this.focusId(layer, rememberedOrInitialId, "0", true);
    }
    this.settle(layer);
    return {
      pop: () => {
        const value4 = this.layers.indexOf(layer);
        if (!(value4 < 0)) {
          for (const item26 of new Set(layer.cur.values())) {
            item26.removeAttribute("data-on");
          }
          this.layers.splice(value4, 1);
          this.changed();
          if (this.top) {
            this.settle(this.top);
          }
        }
      },
      focus: (first, second = "0") => this.focusId(layer, first, second, true),
      current: (value4 = "0") => layer.cur.get(value4)?.dataset.f ?? null,
      update: value4 => {
        layer.o = value4;
      }
    };
  }
  changed() {
    this.skip = true;
    this.since = performance.now();
  }
  forget(memoryKey) {
    this.memory.delete(memoryKey);
  }
  drain(input) {
    const uiEvents = input.takeUiEvents();
    const {
      skip: filterStaleEvents,
      since: layerChangedAtMs
    } = this;
    for (const uiEvent of uiEvents) {
      if (!(filterStaleEvents && !((uiEvent.at ?? 0) > layerChangedAtMs))) {
        this.handle(uiEvent);
        this.redraw();
        if (this.top) {
          this.settle(this.top);
        }
      }
    }
    this.skip = false;
    if (this.top) {
      this.settle(this.top);
    }
  }
  handle(uiEvent) {
    const layer = this.top;
    if (!layer || this.typing && (uiEvent.device === "kbm" || uiEvent.device === "kb2") || (this.source = uiEvent.device, layer.o.raw?.(uiEvent))) {
      return;
    }
    const cursorId = this.cursorOf(layer, uiEvent.device);
    if (cursorId === null) {
      return;
    }
    this.hovering = false;
    const focusedElement = this.valid(layer, layer.cur.get(cursorId)) ? layer.cur.get(cursorId) : null;
    if (!(focusedElement && focusHandlers.get(focusedElement)?.(uiEvent.action, uiEvent))) {
      if (isFocusDirection(uiEvent.action)) {
        this.move(layer, cursorId, uiEvent.action, uiEvent.repeat);
        return;
      }
      if (!(uiEvent.repeat || layer.o.onAction?.(uiEvent.action, uiEvent))) {
        if (uiEvent.action === "confirm" || uiEvent.action === "start" && focusedElement?.dataset.start !== undefined) {
          if (focusedElement) {
            this.activate(focusedElement);
          }
        } else {
          if (uiEvent.action === "back" && layer.o.onBack) {
            this.sound("back");
            layer.o.onBack(uiEvent);
          }
        }
      }
    }
  }
  activate(element) {
    if (element.getAttribute("aria-disabled") === "true") {
      this.sound("error");
      element.click();
      return;
    }
    const soundName = element.dataset.snd ?? "confirm";
    if (soundName !== "none") {
      this.sound(soundName);
    }
    element.click();
  }
  click(element) {
    if (element.getAttribute("aria-disabled") === "true") {
      return;
    }
    const soundName = element.dataset.snd ?? "confirm";
    if (soundName !== "none") {
      this.sound(soundName);
    }
  }
  cursorOf(layer, deviceId) {
    if (layer.o.cursor) {
      return layer.o.cursor(deviceId);
    }
    return "0";
  }
  pointer(pointerEvent, isPointerDown) {
    const isTouch = pointerEvent.pointerType === "touch";
    if (isPointerDown) {
      this.finger = isTouch;
      this.looking = false;
    }
    if (!isPointerDown && (isTouch || pointerEvent.screenX === this.px && pointerEvent.screenY === this.py)) {
      return;
    }
    this.px = pointerEvent.screenX;
    this.py = pointerEvent.screenY;
    const layer = this.top;
    if (!layer || !(pointerEvent.target instanceof Element)) {
      return;
    }
    const targetElement = pointerEvent.target.closest("[data-f]");
    if (isPointerDown) {
      this.source = "kbm";
      if (targetElement && !isTouch && layer.root.contains(targetElement)) {
        this.click(targetElement);
      }
    }
    if (!targetElement || !layer.root.contains(targetElement) || !this.valid(layer, targetElement)) {
      return;
    }
    const cursorId = this.cursorOf(layer, "kbm");
    if (!(cursorId === null || layer.cur.get(cursorId) === targetElement || this.typing && !isPointerDown)) {
      this.hovering = true;
      this.looking = isTouch && targetElement.closest("[data-look]") !== null;
      this.set(layer, cursorId, targetElement, false);
      if (!isPointerDown || this.looking) {
        this.sound("move");
      }
    }
  }
  valid(layer, element) {
    return !!element && element.isConnected && layer.root.contains(element) && element.dataset.f !== undefined && element.offsetWidth + element.offsetHeight > 0;
  }
  all(layer) {
    return [...layer.root.querySelectorAll("[data-f]")].filter(item26 => this.valid(layer, item26));
  }
  focusId(layer, focusId, cursorId, silent) {
    const element = this.all(layer).find(item26 => item26.dataset.f === focusId);
    if (element) {
      this.set(layer, cursorId, element, true);
      if (!silent) {
        this.sound("move");
      }
      return true;
    }
    return false;
  }
  set(layer, cursorId, element, shouldReveal) {
    const previousElement = layer.cur.get(cursorId);
    if (previousElement !== element) {
      layer.cur.set(cursorId, element);
      if (previousElement) {
        this.mark(layer, previousElement);
      }
      this.mark(layer, element);
      const value4 = element.closest("[data-keep]");
      if (value4) {
        value4.dataset.keep = element.dataset.f;
      }
      if (layer.o.memory && cursorId === "0") {
        this.memory.set(layer.o.memory, element.dataset.f);
      }
      if (!this.typing && element.tabIndex >= -1) {
        element.focus({
          preventScroll: true
        });
      }
      layer.o.onFocus?.(element.dataset.f, element, cursorId);
    }
    if (shouldReveal) {
      this.reveal(element);
    }
    layer.rect.set(cursorId, element.getBoundingClientRect());
  }
  mark(layer, element) {
    const cursorIds = [...layer.cur].filter(([, item26]) => item26 === element).map(([item26]) => item26);
    if (cursorIds.length) {
      element.dataset.on = cursorIds.join(" ");
    } else {
      delete element.dataset.on;
    }
  }
  reveal(element) {
    const scrollContainer = element.closest("[data-scroll]");
    if (!scrollContainer) {
      return;
    }
    const elementRect = element.getBoundingClientRect();
    const containerRect = scrollContainer.getBoundingClientRect();
    const verticalMarginPx = Math.min(containerRect.height * .22, 120);
    const horizontalMarginPx = Math.min(containerRect.width * .22, 160);
    let scrollByYPx = 0;
    let scrollByXPx = 0;
    if (elementRect.top < containerRect.top + verticalMarginPx) {
      scrollByYPx = elementRect.top - containerRect.top - verticalMarginPx;
    } else {
      if (elementRect.bottom > containerRect.bottom - verticalMarginPx) {
        scrollByYPx = elementRect.bottom - containerRect.bottom + verticalMarginPx;
      }
    }
    if (elementRect.left < containerRect.left + horizontalMarginPx) {
      scrollByXPx = elementRect.left - containerRect.left - horizontalMarginPx;
    } else {
      if (elementRect.right > containerRect.right - horizontalMarginPx) {
        scrollByXPx = elementRect.right - containerRect.right + horizontalMarginPx;
      }
    }
    if (scrollByYPx || scrollByXPx) {
      scrollContainer.scrollBy({
        top: scrollByYPx,
        left: scrollByXPx,
        behavior: "smooth"
      });
    }
  }
  settle(layer) {
    const cursorIds = layer.o.cursor ? [...layer.cur.keys()] : ["0"];
    for (const cursorId of cursorIds) {
      const value4 = layer.cur.get(cursorId);
      if (this.valid(layer, value4)) {
        layer.rect.set(cursorId, value4.getBoundingClientRect());
        if (!value4.dataset.on) {
          this.mark(layer, value4);
        }
        continue;
      }
      const items = this.all(layer);
      if (!items.length) {
        continue;
      }
      const value5 = value4?.dataset.f;
      const value6 = layer.rect.get(cursorId);
      const value7 = value6 && items.reduce((first, second) => distanceToCenter(value6, first) <= distanceToCenter(value6, second) ? first : second);
      const value8 = items.find(item26 => item26.dataset.f === layer.o.initial) ?? items.find(geometry => geometry.getAttribute("aria-disabled") !== "true") ?? items[0];
      this.set(layer, cursorId, items.find(item26 => item26.dataset.f === value5) ?? value7 ?? value8, true);
    }
  }
  move(layer, cursorId, direction, isRepeat) {
    const elements = this.all(layer);
    const currentElement = layer.cur.get(cursorId);
    if (!this.valid(layer, currentElement)) {
      this.settle(layer);
      return;
    }
    const originRect = currentElement.getBoundingClientRect();
    const explicitTargetId = currentElement.dataset[direction];
    let targetElement = explicitTargetId && elements.find(item27 => item27.dataset.f === explicitTargetId) || null;
    let bestRect = null;
    for (const item26 of targetElement ? [] : elements) {
      if (item26 === currentElement) {
        continue;
      }
      const boundingClientRect = item26.getBoundingClientRect();
      if (!(!extendsInFocusDirection(direction, originRect, boundingClientRect) || isTooFarOffAxis(direction, originRect, boundingClientRect))) {
        if (!bestRect || preferFocusCandidate(direction, originRect, boundingClientRect, bestRect)) {
          targetElement = item26;
          bestRect = boundingClientRect;
        }
      }
    }
    if (!targetElement && !isRepeat) {
      const value4 = currentElement.parentElement?.closest(`[data-${direction}]`)?.dataset[direction];
      targetElement = value4 && elements.find(item27 => item27.dataset.f === value4) || null;
    }
    const wrapGroup = currentElement.closest("[data-wrap]");
    if (!targetElement && wrapGroup && !isRepeat && (wrapGroup.dataset.wrap || "xy").includes(isHorizontalDirection(direction) ? "x" : "y")) {
      const apply3 = value6 => direction === "down" ? value6.top : direction === "up" ? -value6.bottom : direction === "right" ? value6.left : -value6.right;
      targetElement = elements.filter(item27 => item27 !== currentElement && wrapGroup.contains(item27)).map(item27 => ({
        e: item27,
        r: item27.getBoundingClientRect()
      })).filter(({
        r: item27
      }) => overlapsFocusBand(direction, originRect, item27)).sort((left, right) => apply3(left.r) - apply3(right.r))[0]?.e ?? null;
    }
    if (!targetElement) {
      return;
    }
    const keepGroup = targetElement.closest("[data-keep]");
    if (keepGroup && !keepGroup.contains(currentElement) && keepGroup.dataset.keep) {
      const value5 = elements.find(item27 => keepGroup.contains(item27) && item27.dataset.f === keepGroup.dataset.keep);
      if (value5) {
        targetElement = value5;
      }
    }
    this.set(layer, cursorId, targetElement, true);
    this.sound("move");
  }
}
const distanceToCenter = (rect, candidate) => {
  const boundingClientRect = candidate.getBoundingClientRect();
  return Math.hypot(rect.left + rect.width / 2 - boundingClientRect.left - boundingClientRect.width / 2, rect.top + rect.height / 2 - boundingClientRect.top - boundingClientRect.height / 2);
};
// Share one focus manager across menu and overlay layers so screen remounts retain selection memory and reuse the same document and window handlers.
const menuFocus = new MenuFocusManager();
// Create the shared Preact context with a null default so menu roots can supply app, nav and flow while match overlays supply only app.
const GameUiContext = createContext(null);
// Read the nearest game UI provider through Preact's context hook and return its value unchanged.
const useGameUiContext = () => useContext(GameUiContext);
// Subscribe once at mount, request an immediate refresh after registering the listener and return the unsubscribe function for cleanup on unmount.
function useChangeSubscription(subscribe) {
  const [, setRevision] = useState(0);
  const subscribeRef = useRef(subscribe);
  subscribeRef.current = subscribe;
  useLayoutEffect(() => {
    const apply = () => setRevision(value2 => value2 + 1);
    const value = subscribeRef.current(apply);
    apply();
    return value;
  }, []);
}
// Subscribe the component to application changes while returning the same app instance from the current provider.
function useGameApp() {
  const {
    app
  } = useGameUiContext();
  useChangeSubscription(value => app.onChange(value));
  return app;
}
function useInputChanges() {
  const {
    app
  } = useGameUiContext();
  useChangeSubscription(value => app.input.onChange(value));
}
// Subscribe the screen to changes on the menu application's room client and return that same client.
function useRoomClient() {
  const {
    app
  } = useGameUiContext();
  useChangeSubscription(value => app.net.onChange(value));
  return app.net;
}
// Fit the 1840 × 760 layout below 560 CSS pixels in height and otherwise fit the 1560 × 1080 layout with a maximum scale of 2.4.
const getMenuScale = () => innerHeight < 560 ? Math.min(innerHeight / 760, innerWidth / 1840) : Math.min(2.4, innerHeight / 1080, innerWidth / 1560);
// Read viewport dimensions in CSS pixels, scale and compact mode during initialization, remeasure after subscribing to resize and remove the listener on unmount.
function useMenuViewport() {
  const measureViewport = () => ({
    w: innerWidth,
    h: innerHeight,
    u: getMenuScale(),
    compact: innerHeight < 560
  });
  const [viewport, setViewport] = useState(measureViewport);
  useEffect(() => {
    const apply = () => setViewport(measureViewport());
    addEventListener("resize", apply);
    apply();
    return () => removeEventListener("resize", apply);
  }, []);
  return viewport;
}
const stageLayers = [];
function useMenuStage(scene, options2 = {}) {
  const {
    app
  } = useGameUiContext();
  const value = useMenuViewport();
  const {
    padL: options22 = 0,
    padR: options23 = 0,
    padB: options24 = 0,
    ...options25
  } = options2;
  const ref = useRef({
    apply: () => {}
  });
  const value2 = JSON.stringify([scene, options25.lit, options25.court, options25.focus?.id, options25.at, options25.hot?.map(record => record?.id), options25.cold?.map(record => record?.id), options25.clip, options25.winners?.map(record => record.id), options25.soon?.map(record => record.id), options25.cast?.map(record => record.id), options22, options23, options24, value.w, value.h]);
  useEffect(() => {
    const current = ref.current;
    stageLayers.push(current);
    return () => {
      stageLayers.splice(stageLayers.indexOf(current), 1);
      stageLayers.at(-1)?.apply();
    };
  }, []);
  useEffect(() => {
    const current = ref.current;
    current.apply = () => app.stage.show(scene, {
      ...options25,
      insetL: Math.min(.7, options22 * value.u / value.w),
      insetR: Math.min(.7, options23 * value.u / value.w),
      insetB: Math.min(.36, options24 * value.u / value.h)
    });
    if (stageLayers.at(-1) === current) {
      current.apply();
    }
  }, [value2, options25.focus]);
}
const actionLists = [];
const actionListeners = new Set();
const menuActions = {
  top: () => actionLists[actionLists.length - 1]?.acts ?? [],
  on: value => {
    actionListeners.add(value);
    return () => {
      actionListeners.delete(value);
    };
  }
};
const publishMenuActions = () => {
  for (const item of [...actionListeners]) {
    item();
  }
};
let nextActionListId = 1;
// Register one focus layer and action list per mount, forward events through the latest props, center the spotlight on focus and remove both registrations on unmount.
function MenuFocusLayer(props) {
  const rootRef = useRef(null);
  const latestPropsRef = useRef(props);
  latestPropsRef.current = props;
  const actionListIdRef = useRef(0);
  useLayoutEffect(() => {
    const options2 = {
      memory: props.name,
      initial: props.initial,
      onBack: value2 => latestPropsRef.current.onBack?.(value2),
      onAction: (first, second) => {
        const value2 = latestPropsRef.current.acts?.find(value3 => value3.a === first && value3.run);
        if (value2) {
          value2.run(second);
          return true;
        }
        return false;
      },
      onFocus: (x, y, z) => {
        const boundingClientRect = y.getBoundingClientRect();
        rootRef.current?.style.setProperty("--spot", `${Math.round(boundingClientRect.top + boundingClientRect.height / 2)}px`);
        latestPropsRef.current.onFocus?.(x, y, z);
      },
      cursor: props.cursor ? value2 => latestPropsRef.current.cursor?.(value2) ?? null : undefined,
      raw: value2 => latestPropsRef.current.raw?.(value2)
    };
    const value = menuFocus.push(rootRef.current, options2);
    latestPropsRef.current.handle?.(value);
    actionListIdRef.current = nextActionListId++;
    actionLists.push({
      acts: latestPropsRef.current.acts ?? [],
      id: actionListIdRef.current
    });
    publishMenuActions();
    return () => {
      value.pop();
      const index = actionLists.findIndex(record => record.id === actionListIdRef.current);
      if (index >= 0) {
        actionLists.splice(index, 1);
      }
      publishMenuActions();
    };
  }, []);
  const actionHintSignature = (props.acts ?? []).map(item => `${item.a}:${item.b}:${item.label}:${item.quiet}:${item.dev?.id}`).join("|");
  useLayoutEffect(() => {
    const value = actionLists.find(record => record.id === actionListIdRef.current);
    if (value) {
      value.acts = (props.acts ?? []).map(item => ({
        ...item,
        run: item.run && (value2 => latestPropsRef.current.acts?.find(value3 => value3.a === item.a)?.run?.(value2))
      }));
      publishMenuActions();
    }
  }, [actionHintSignature]);
  const dataAttributes = Object.fromEntries(Object.entries(props.data ?? {}).map(([item, item2]) => [`data-${item}`, item2]));
  return jsx("div", {
    ref: rootRef,
    class: `m-layer ${props.class ?? ""}`,
    style: props.style,
    ...dataAttributes,
    children: props.children
  });
}

export { GameUiContext, MenuFocusLayer, menuActions, menuFocus, setFocusHandler, useChangeSubscription, useGameApp, useGameUiContext, useInputChanges, useMenuStage, useMenuViewport, useRoomClient }
