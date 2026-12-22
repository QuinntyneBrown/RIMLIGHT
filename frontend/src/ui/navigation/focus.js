// Input focus management, UI context and navigation hooks. See issues 017.

import { createContext } from 'preact'
import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { jsx } from 'preact/jsx-runtime'

const focusHelper1 = value => value === "up" || value === "down" || value === "left" || value === "right";
const focusObject1 = new WeakMap();
function focusHelper2(first, second) {
  if (first) {
    if (second) {
      focusObject1.set(first, second);
    } else {
      focusObject1.delete(first);
    }
  }
}
const focusHelper3 = event => event instanceof HTMLTextAreaElement || event instanceof HTMLInputElement && event.type === "text";
const focusHelper4 = value => value === "left" || value === "right";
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
const focusHelper5 = (x, y, z) => Math.max(0, x === "left" ? y.left - z.right : x === "right" ? z.left - y.right : x === "up" ? y.top - z.bottom : z.top - y.bottom);
const focusHelper6 = (x, y, z) => Math.max(1, x === "left" ? y.left - z.left : x === "right" ? z.right - y.right : x === "up" ? y.top - z.top : z.bottom - y.bottom);
const focusHelper7 = (x, y, z) => focusHelper4(x) ? Math.abs(y.top + y.height / 2 - z.top - z.height / 2) : Math.abs(y.left + y.width / 2 - z.left - z.width / 2);
const focusHelper8 = (x, y, z) => focusHelper4(x) ? z.bottom > y.top + 2 && z.top < y.bottom - 2 : z.right > y.left + 2 && z.left < y.right - 2;
// Reject an unaligned candidate whose perpendicular center offset exceeds 2.5 times the forward edge advance, counting at least one pixel of advance.
const isTooFarOffAxis = (direction, originRect, candidateRect) => !focusHelper8(direction, originRect, candidateRect) && focusHelper7(direction, originRect, candidateRect) > 2.5 * focusHelper6(direction, originRect, candidateRect);
// Prefer an aligned target on horizontal moves or when its vertical gap is shorter than the other target's advance, otherwise ranking by 13 times the squared gap plus the squared perpendicular offset.
function preferFocusCandidate(direction, originRect, candidateRect, bestRect) {
  const candidateAligned = focusHelper8(direction, originRect, candidateRect);
  const bestAligned = focusHelper8(direction, originRect, bestRect);
  if (candidateAligned !== bestAligned) {
    const [value, value2] = candidateAligned ? [candidateRect, bestRect] : [bestRect, candidateRect];
    if (focusHelper4(direction) || focusHelper5(direction, originRect, value) < focusHelper6(direction, originRect, value2)) {
      return candidateAligned;
    }
  }
  const scoreRect = value3 => {
    const value4 = focusHelper5(direction, originRect, value3);
    const value5 = focusHelper7(direction, originRect, value3);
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
      if (!(!this.top || focusHelper3(document.activeElement))) {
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
      if (this.top && !focusHelper3(event.target)) {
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
    return focusHelper3(document.activeElement);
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
          for (const item29 of new Set(layer.cur.values())) {
            item29.removeAttribute("data-on");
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
    if (!(focusedElement && focusObject1.get(focusedElement)?.(uiEvent.action, uiEvent))) {
      if (focusHelper1(uiEvent.action)) {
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
    return [...layer.root.querySelectorAll("[data-f]")].filter(item29 => this.valid(layer, item29));
  }
  focusId(layer, focusId, cursorId, silent) {
    const element = this.all(layer).find(item29 => item29.dataset.f === focusId);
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
    const cursorIds = [...layer.cur].filter(([, item29]) => item29 === element).map(([item29]) => item29);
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
      const value7 = value6 && items.reduce((first, second) => focusHelper9(value6, first) <= focusHelper9(value6, second) ? first : second);
      const value8 = items.find(item29 => item29.dataset.f === layer.o.initial) ?? items.find(geometry => geometry.getAttribute("aria-disabled") !== "true") ?? items[0];
      this.set(layer, cursorId, items.find(item29 => item29.dataset.f === value5) ?? value7 ?? value8, true);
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
    let targetElement = explicitTargetId && elements.find(item30 => item30.dataset.f === explicitTargetId) || null;
    let bestRect = null;
    for (const item29 of targetElement ? [] : elements) {
      if (item29 === currentElement) {
        continue;
      }
      const boundingClientRect = item29.getBoundingClientRect();
      if (!(!extendsInFocusDirection(direction, originRect, boundingClientRect) || isTooFarOffAxis(direction, originRect, boundingClientRect))) {
        if (!bestRect || preferFocusCandidate(direction, originRect, boundingClientRect, bestRect)) {
          targetElement = item29;
          bestRect = boundingClientRect;
        }
      }
    }
    if (!targetElement && !isRepeat) {
      const value4 = currentElement.parentElement?.closest(`[data-${direction}]`)?.dataset[direction];
      targetElement = value4 && elements.find(item30 => item30.dataset.f === value4) || null;
    }
    const wrapGroup = currentElement.closest("[data-wrap]");
    if (!targetElement && wrapGroup && !isRepeat && (wrapGroup.dataset.wrap || "xy").includes(focusHelper4(direction) ? "x" : "y")) {
      const apply3 = value6 => direction === "down" ? value6.top : direction === "up" ? -value6.bottom : direction === "right" ? value6.left : -value6.right;
      targetElement = elements.filter(item30 => item30 !== currentElement && wrapGroup.contains(item30)).map(item30 => ({
        e: item30,
        r: item30.getBoundingClientRect()
      })).filter(({
        r: item30
      }) => focusHelper8(direction, originRect, item30)).sort((left, right) => apply3(left.r) - apply3(right.r))[0]?.e ?? null;
    }
    if (!targetElement) {
      return;
    }
    const keepGroup = targetElement.closest("[data-keep]");
    if (keepGroup && !keepGroup.contains(currentElement) && keepGroup.dataset.keep) {
      const value5 = elements.find(item30 => keepGroup.contains(item30) && item30.dataset.f === keepGroup.dataset.keep);
      if (value5) {
        targetElement = value5;
      }
    }
    this.set(layer, cursorId, targetElement, true);
    this.sound("move");
  }
}
const focusHelper9 = (first, second) => {
  const boundingClientRect = second.getBoundingClientRect();
  return Math.hypot(first.left + first.width / 2 - boundingClientRect.left - boundingClientRect.width / 2, first.top + first.height / 2 - boundingClientRect.top - boundingClientRect.height / 2);
};
// Share one focus manager across menu and overlay layers so screen remounts retain selection memory and reuse the same document and window handlers.
const menuFocus = new MenuFocusManager();
// Create the shared Preact context with a null default so menu roots can supply app, nav and flow while match overlays supply only app.
const GameUiContext = createContext(null);
// Read the nearest game UI provider through Preact's context hook and return its value unchanged.
const useGameUiContext = () => useContext(GameUiContext);
// Subscribe once in a layout effect, request a rerender immediately to catch missed changes and return the unsubscribe callback to Preact for cleanup.
function useRerenderOnChange(subscribe) {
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
  useRerenderOnChange(value => app.onChange(value));
  return app;
}
function focusHelper10() {
  const {
    app
  } = useGameUiContext();
  useRerenderOnChange(value => app.input.onChange(value));
}
function focusHelper11() {
  const {
    app
  } = useGameUiContext();
  useRerenderOnChange(value => app.net.onChange(value));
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
const focusTable1 = [];
function focusHelper12(first, second = {}) {
  const {
    app
  } = useGameUiContext();
  const value = useMenuViewport();
  const {
    padL: second2 = 0,
    padR: second3 = 0,
    padB: second4 = 0,
    ...second5
  } = second;
  const ref = useRef({
    apply: () => {}
  });
  const value2 = JSON.stringify([first, second5.lit, second5.court, second5.focus?.id, second5.at, second5.hot?.map(record => record?.id), second5.cold?.map(record => record?.id), second5.clip, second5.winners?.map(record => record.id), second5.soon?.map(record => record.id), second5.cast?.map(record => record.id), second2, second3, second4, value.w, value.h]);
  useEffect(() => {
    const current = ref.current;
    focusTable1.push(current);
    return () => {
      focusTable1.splice(focusTable1.indexOf(current), 1);
      focusTable1.at(-1)?.apply();
    };
  }, []);
  useEffect(() => {
    const current = ref.current;
    current.apply = () => app.stage.show(first, {
      ...second5,
      insetL: Math.min(.7, second2 * value.u / value.w),
      insetR: Math.min(.7, second3 * value.u / value.w),
      insetB: Math.min(.36, second4 * value.u / value.h)
    });
    if (focusTable1.at(-1) === current) {
      current.apply();
    }
  }, [value2, second5.focus]);
}
const focusTable2 = [];
const focusObject2 = new Set();
const focusSettings1 = {
  top: () => focusTable2[focusTable2.length - 1]?.acts ?? [],
  on: value => {
    focusObject2.add(value);
    return () => {
      focusObject2.delete(value);
    };
  }
};
const focusHelper13 = () => {
  for (const item of [...focusObject2]) {
    item();
  }
};
let focusLimit1 = 1;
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
    actionListIdRef.current = focusLimit1++;
    focusTable2.push({
      acts: latestPropsRef.current.acts ?? [],
      id: actionListIdRef.current
    });
    focusHelper13();
    return () => {
      value.pop();
      const index = focusTable2.findIndex(record => record.id === actionListIdRef.current);
      if (index >= 0) {
        focusTable2.splice(index, 1);
      }
      focusHelper13();
    };
  }, []);
  const actionHintSignature = (props.acts ?? []).map(item => `${item.a}:${item.b}:${item.label}:${item.quiet}:${item.dev?.id}`).join("|");
  useLayoutEffect(() => {
    const value = focusTable2.find(record => record.id === actionListIdRef.current);
    if (value) {
      value.acts = (props.acts ?? []).map(item => ({
        ...item,
        run: item.run && (value2 => latestPropsRef.current.acts?.find(value3 => value3.a === item.a)?.run?.(value2))
      }));
      focusHelper13();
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
const focusSettings2 = {
  level: 0,
  run: 0
};
const focusLimit2 = .3;
const focusLimit3 = 8;

export { GameUiContext, MenuFocusLayer, focusHelper10, focusHelper11, focusHelper12, focusHelper2, focusLimit2, focusLimit3, focusSettings1, focusSettings2, menuFocus, useGameApp, useGameUiContext, useMenuViewport, useRerenderOnChange }
