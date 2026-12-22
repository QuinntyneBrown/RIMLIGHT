// Shared icons, colors, style and DOM helpers. See issues 017.

import { jsx } from 'preact/jsx-runtime'
import iconsSettings1 from '../data/ui/icons/iconsSettings1.json' with {type:'json'}

const iconsHelper1 = value => jsx("svg", {
  class: `m-icon ${value.class ?? ""}`,
  viewBox: "0 0 24 24",
  "aria-hidden": "true",
  children: jsx("path", {
    d: iconsSettings1[value.n],
    fill: "currentColor",
    "fill-rule": "evenodd"
  })
});
// Identify the device on each seat strip with a pad, arrows for the second keyboard layout, or the default keyboard icon.
const getDeviceIconName = deviceKind => deviceKind === "pad" ? "pad" : deviceKind === "kb2" ? "arrows" : "keyboard";
const iconsLimit1 = 14;
function iconsHelper2(value) {
  const value2 = value === "r" || value === "l";
  const canvas = document.createElement("canvas");
  canvas.width = value2 ? 640 : 56;
  canvas.height = value2 ? 56 : 640;
  const context = canvas.getContext("2d");
  for (let index = -1; index * (iconsLimit1 / 2) <= canvas.height + iconsLimit1; index++) {
    for (let index2 = -1; index2 * iconsLimit1 <= canvas.width + iconsLimit1; index2++) {
      const value3 = index2 * iconsLimit1 + (index & 1 ? iconsLimit1 / 2 : 0);
      const value4 = index * (iconsLimit1 / 2);
      const value5 = value2 ? value3 / canvas.width : value4 / canvas.height;
      const value6 = value === "r" || value === "d" ? 1 - value5 : value5;
      const value7 = iconsLimit1 * .52 * Math.pow(Math.max(0, value6), .9);
      if (!(value7 < .35)) {
        context.beginPath();
        context.arc(value3, value4, value7, 0, Math.PI * 2);
        context.fill();
      }
    }
  }
  return `url(${canvas.toDataURL("image/png")})`;
}
function iconsHelper3() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = iconsLimit1;
  const context = canvas.getContext("2d");
  for (const [item, item2] of [[0, 0], [iconsLimit1, 0], [0, iconsLimit1], [iconsLimit1, iconsLimit1], [iconsLimit1 / 2, iconsLimit1 / 2]]) {
    context.beginPath();
    context.arc(item, item2, iconsLimit1 * .2, 0, Math.PI * 2);
    context.fill();
  }
  return `url(${canvas.toDataURL("image/png")})`;
}
let iconsLimit2 = false;
function iconsHelper4() {
  if (iconsLimit2) {
    return;
  }
  iconsLimit2 = true;
  const style = document.documentElement.style;
  for (const item of ["r", "l", "d", "u"]) {
    style.setProperty(`--tone-${item}`, iconsHelper2(item));
  }
  style.setProperty("--dots", iconsHelper3());
}
function iconsHelper5(className, y, z, textContent) {
  const element = document.createElement(z ?? "div");
  if (className) {
    element.className = className;
  }
  if (textContent !== undefined) {
    element.textContent = textContent;
  }
  y?.appendChild(element);
  return element;
}
const iconsText1 = "http://www.w3.org/2000/svg";
function iconsHelper6(x, y, z) {
  const elementNS = document.createElementNS(iconsText1, x);
  for (const value in y) {
    elementNS.setAttribute(value, String(y[value]));
  }
  z?.appendChild(elementNS);
  return elementNS;
}

export { getDeviceIconName, iconsHelper1, iconsHelper4, iconsHelper5, iconsHelper6 }
