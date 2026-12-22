// Callout templates, labels and scheduling. See issues 093.

import { iconsHelper5, iconsHelper6 } from '../icons.js'
import { measuredWidth } from './typography.js'

const cloudWidth = 440;
const cloudHeight = 200;
const cloudsByColor = new Map();
function cloudCanvas(fillStyle) {
  let canvas = cloudsByColor.get(fillStyle);
  if (canvas) {
    return canvas;
  }
  canvas = document.createElement("canvas");
  canvas.width = cloudWidth;
  canvas.height = cloudHeight;
  const drawing = canvas.getContext("2d");
  let result = 7;
  const apply = () => {
    result = result * 1103515245 + 12345 & 2147483647;
    return result / 2147483647;
  };
  for (let index = 0; index < 40; index++) {
    const value = cloudWidth * (.13 + .74 * (index * .381 % 1));
    const value2 = cloudHeight * (.5 + (apply() - .5) * .36);
    const value3 = 30 + apply() * 26;
    const radialGradient = drawing.createRadialGradient(value, value2, 0, value, value2, value3);
    radialGradient.addColorStop(0, `${fillStyle}30`);
    radialGradient.addColorStop(.55, `${fillStyle}16`);
    radialGradient.addColorStop(1, `${fillStyle}00`);
    drawing.fillStyle = radialGradient;
    drawing.fillRect(value - value3, value2 - value3, value3 * 2, value3 * 2);
  }
  drawing.fillStyle = fillStyle;
  for (let index2 = 0; index2 < 2300; index2++) {
    const value4 = apply() * 6.283;
    const value5 = Math.pow(apply(), .7);
    drawing.globalAlpha = (.2 + apply() * .55) * (1.15 - value5 * .7);
    const value6 = .35 + Math.pow(apply(), 12) * 2.3;
    drawing.beginPath();
    drawing.arc(cloudWidth / 2 + Math.cos(value4) * value5 * cloudWidth * .49, cloudHeight / 2 + Math.sin(value4) * value5 * cloudHeight * .48, value6, 0, 6.283);
    drawing.fill();
  }
  cloudsByColor.set(fillStyle, canvas);
  return canvas;
}
class PaintCloud {
  node;
  color = "";
  constructor(value4) {
    this.node = iconsHelper5("pt-cloud", value4, "canvas");
    this.node.width = cloudWidth;
    this.node.height = cloudHeight;
  }
  paint(color) {
    if (color === this.color) {
      return;
    }
    this.color = color;
    const context = this.node.getContext("2d");
    context.clearRect(0, 0, cloudWidth, cloudHeight);
    context.drawImage(cloudCanvas(color), 0, 0);
  }
  hiss(callback) {
    callback(this.node, [{
      opacity: 0,
      transform: "scale(.7,.82)"
    }, {
      opacity: 1,
      transform: "none"
    }], .16, .02, "ease-out");
  }
}
const dripOffsets = {
  A: [.14, .86],
  B: [.34],
  C: [.55],
  D: [.36],
  E: [.36, .7],
  F: [.27],
  G: [.55],
  H: [.24, .78],
  I: [.5],
  J: [.42],
  K: [.24, .84],
  L: [.34, .72],
  M: [.17, .83],
  N: [.22, .8],
  O: [.5],
  P: [.27],
  Q: [.5],
  R: [.24, .82],
  S: [.5],
  T: [.5],
  U: [.5],
  V: [.5],
  W: [.3, .7],
  X: [.17, .83],
  Y: [.5],
  Z: [.36, .74]
};
class PaintDrips {
  all = [];
  count = 0;
  constructor(first, second = 5) {
    for (let index16 = 0; index16 < second; index16++) {
      const node = iconsHelper5("pt-drip", first, "i");
      this.all.push({
        node,
        bar: iconsHelper5("", node, "b")
      });
    }
  }
  set(values2, value4, value5, value6, value7 = 0, value8 = 0) {
    const items = [];
    let result2 = 0;
    for (const item29 of values2) {
      const value9 = measuredWidth(item29 === " " ? " " : item29, value4);
      for (const item30 of dripOffsets[item29] ?? []) {
        items.push(result2 + value9 * item30);
      }
      result2 += value9;
    }
    let result3 = values2.length * 31 + values2.charCodeAt(0);
    const apply3 = () => {
      result3 = result3 * 1103515245 + 12345 & 2147483647;
      return result3 / 2147483647;
    };
    let result4 = -9;
    this.count = 0;
    const maxValue = Math.max(.24, result2 / (this.all.length + 1.5));
    for (const item31 of items) {
      if (this.count === this.all.length) {
        break;
      }
      if (item31 - result4 < maxValue || item31 * value5 > value7 && item31 * value5 < value8 || apply3() < .2) {
        continue;
      }
      result4 = item31;
      const {
        node
      } = this.all[this.count++];
      node.style.cssText = `left:${item31.toFixed(3)}em;--l:${(value6 * (.35 + apply3() * .65)).toFixed(1)};--b:${((.042 + apply3() * .03) * value5).toFixed(1)}`;
    }
    this.all.forEach((item32, index16) => {
      if (index16 >= this.count) {
        item32.node.style.cssText = "display:none";
      }
    });
  }
  fall(callback, y, z = 1) {
    for (let index16 = 0; index16 < this.count; index16++) {
      callback(this.all[index16].bar, [{
        transform: "translateY(-101%)"
      }, {
        transform: "none"
      }], (.42 + index16 * 5 % 4 * .13) * z, y + index16 * 3 % 4 * .05, "cubic-bezier(.3,.1,.5,1)");
    }
  }
}
const brushStrokes = {
  under: {
    w: 300,
    h: 34,
    d: ["M3 14C58 5 160 2 296 9", "M34 29C96 19 196 17 262 23"]
  },
  strike: {
    w: 300,
    h: 40,
    d: ["M2 20C70 8 190 6 298 14", "M22 32C100 22 200 20 276 27"]
  },
  swoosh: {
    w: 300,
    h: 40,
    d: ["M4 12C96 1 226 0 296 9C214 8 116 14 62 26C120 20 176 21 214 33"]
  },
  arrow: {
    w: 120,
    h: 92,
    d: ["M6 9C44 2 94 18 100 76", "M76 56L101 81L117 48"]
  },
  rays: {
    w: 104,
    h: 58,
    d: ["M12 54L3 24", "M35 40L31 4", "M59 38L72 7", "M76 50L100 31"]
  },
  star: {
    w: 100,
    h: 94,
    d: ["M17 88L49 5L77 89L5 36L95 33L15 86"]
  }
};
class BrushStroke {
  constructor(x, mark, z) {
    this.mark = mark;
    const brushStroke = brushStrokes[mark];
    this.node = iconsHelper6("svg", {
      viewBox: `0 0 ${brushStroke.w} ${brushStroke.h}`,
      class: `pt-mark ${z}`,
      ...(mark === "under" || mark === "strike" || mark === "swoosh" ? {
        preserveAspectRatio: "none"
      } : {})
    }, x);
    for (const item29 of ["pt-ink", "pt-ln"]) {
      for (const item30 of brushStroke.d) {
        this.lines.push(iconsHelper6("path", {
          d: item30,
          pathLength: 1,
          class: item29
        }, this.node));
      }
    }
  }
  node;
  lines = [];
  draw(callback, y, z = .12) {
    const ratio = this.lines.length / 2;
    this.lines.forEach((item29, index16) => callback(item29, [{
      strokeDashoffset: 1.02
    }, {
      strokeDashoffset: 0
    }], z, y + index16 % ratio * z * .55, "cubic-bezier(.4,0,.5,1)"));
  }
}
function paintText(element, second) {
  if (element.dataset.t !== second) {
    element.dataset.t = second;
    if (!second.includes("~")) {
      element.textContent = second;
      return;
    }
    element.textContent = "";
    second.split("~").forEach((item, index) => {
      if (item) {
        element.append(index % 2 ? iconsHelper5("pt-no", null, "s", item) : item);
      }
    });
  }
}
const stripAccent = text => text.replace(/~/g, "");
const cardEnter = "cubic-bezier(.12,.86,.24,1)";
const cardExit = "cubic-bezier(.5,0,.9,.6)";

export { BrushStroke, PaintCloud, PaintDrips, cardEnter, cardExit, cloudCanvas, paintText, stripAccent }
