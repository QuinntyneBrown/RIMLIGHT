// HUD elements, team score and marker positions. See issues 092.

class TextSlot {
  constructor(node) {
    this.node = node;
  }
  last = null;
  set(text) {
    if (text === this.last) {
      return false;
    }
    this.last = text;
    this.node.textContent = text;
    return true;
  }
}
class ClassFlag {
  constructor(node, className) {
    this.node = node;
    this.cls = className;
  }
  last = null;
  set(enabled2) {
    if (enabled2 === this.last) {
      return false;
    }
    this.last = enabled2;
    this.node.classList.toggle(this.cls, enabled2);
    return true;
  }
  get on() {
    return this.last === true;
  }
}
class StyleProperty {
  constructor(node, property) {
    this.node = node;
    this.prop = property;
  }
  last = null;
  set(value4) {
    if (value4 === this.last) {
      return false;
    }
    this.last = value4;
    this.node.style.setProperty(this.prop, value4);
    return true;
  }
}
class ScreenTransform {
  constructor(node) {
    this.node = node;
  }
  lx = NaN;
  ly = NaN;
  lk = NaN;
  lr = NaN;
  set(lx, ly, lk = 1, lr = 0) {
    lx = Math.round(lx * 10) / 10;
    ly = Math.round(ly * 10) / 10;
    lk = Math.round(lk * 200) / 200;
    if (!(lx === this.lx && ly === this.ly && lk === this.lk && lr === this.lr)) {
      this.lx = lx;
      this.ly = ly;
      this.lk = lk;
      this.lr = lr;
      this.node.style.transform = `translate3d(${lx}px,${ly}px,0)${lk !== 1 ? ` scale(${lk})` : ""}${lr ? ` rotate(${lr}deg)` : ""}`;
    }
  }
}
class Visibility {
  constructor(node) {
    this.node = node;
  }
  last = -1;
  set(value4) {
    const last = Math.round(value4 * 50) / 50;
    if (last !== this.last) {
      if (last === 0 || this.last <= 0) {
        this.node.style.visibility = last === 0 ? "hidden" : "visible";
      }
      this.last = last;
      this.node.style.opacity = String(last);
    }
  }
  get value() {
    if (this.last < 0) {
      return 0;
    }
    return this.last;
  }
}

export { ClassFlag, ScreenTransform, StyleProperty, TextSlot, Visibility }
