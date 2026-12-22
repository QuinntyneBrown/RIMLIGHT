// HUD elements, team score and marker positions. See issues 092.

import { escapeText } from './palette.js'

const mouseAliases = {
  lmb: "l",
  rmb: "r",
  mmb: "m",
  mouse0: "l",
  mouse2: "r",
  mouse1: "m",
  "left mouse": "l",
  "right mouse": "r",
  "middle mouse": "m",
  "left click": "l",
  "right click": "r"
};
const buttonShapes = {
  cross: "M5 5 15 15M15 5 5 15",
  "✕": "M5 5 15 15M15 5 5 15",
  "×": "M5 5 15 15M15 5 5 15",
  circle: "M10 4.4A5.6 5.6 0 1 1 9.99 4.4Z",
  "○": "M10 4.4A5.6 5.6 0 1 1 9.99 4.4Z",
  "◯": "M10 4.4A5.6 5.6 0 1 1 9.99 4.4Z",
  square: "M5.2 5.2H14.8V14.8H5.2Z",
  "□": "M5.2 5.2H14.8V14.8H5.2Z",
  triangle: "M10 4.2 16 14.4H4Z",
  "△": "M10 4.2 16 14.4H4Z"
};
const directionAngles = {
  up: 0,
  right: 90,
  down: 180,
  left: 270,
  "↑": 0,
  "→": 90,
  "↓": 180,
  "←": 270
};
const mouseGlyph = button => `<svg viewBox="0 0 18 24" aria-hidden="true"><path class="gl-body" d="M9 1.2C4.6 1.2 1.6 4.4 1.6 9v6c0 4.6 3 7.8 7.4 7.8s7.4-3.2 7.4-7.8V9c0-4.6-3-7.8-7.4-7.8Z"/>${button === "l" ? '<path class="gl-hot" d="M8.2 2C4.8 2.3 2.4 5 2.4 9v1.6h5.8Z"/>' : button === "r" ? '<path class="gl-hot" d="M9.8 2c3.4.3 5.8 3 5.8 7v1.6H9.8Z"/>' : '<path class="gl-hot" d="M7.1 4.6h3.8v6H7.1Z"/>'}<path class="gl-line" d="M1.8 11.4h14.4M9 1.4v10"/></svg>`;
const directionGlyph = angle => `<svg viewBox="0 0 22 22" aria-hidden="true"><path class="gl-body" d="M7.6 1.4h6.8v6.2h6.2v6.8h-6.2v6.2H7.6v-6.2H1.4V7.6h6.2Z"/><path class="gl-hot" transform="rotate(${angle} 11 11)" d="M8.6 2.4h4.8v5.4L11 10.2 8.6 7.8Z"/></svg>`;
function glyphMarkup(label, device) {
  const values = label.trim();
  const value = values.toLowerCase();
  if (device.kind !== "pad") {
    if (mouseAliases[value]) {
      return `<span class="gl gl-mouse" role="img" aria-label="${escapeText(values)}">${mouseGlyph(mouseAliases[value])}</span>`;
    }
    if (values in directionAngles || directionAngles[value] !== undefined) {
      return `<span class="gl gl-key" role="img" aria-label="${escapeText(values)}"><svg viewBox="0 0 12 12" style="transform:rotate(${directionAngles[value] ?? directionAngles[values]}deg)"><path class="gl-hot" d="M6 1.6 10.4 6.6H7.5V10.4H4.5V6.6H1.6Z"/></svg></span>`;
    }
    return `<span class="gl gl-key${values.length > 1 ? " gl-wide" : ""}">${escapeText(values)}</span>`;
  }
  const value2 = buttonShapes[value] ?? buttonShapes[values];
  if (value2) {
    return `<span class="gl gl-face" role="img" aria-label="${escapeText(values)}"><svg viewBox="0 0 20 20"><path class="gl-sym" d="${value2}"/></svg></span>`;
  }
  const value3 = value.replace(/^d-?pad[ -]?|^d-/, "");
  if (directionAngles[value3] !== undefined) {
    return `<span class="gl gl-dpad" role="img" aria-label="${escapeText(values)}">${directionGlyph(directionAngles[value3])}</span>`;
  }
  if (/^(lt|rt|l2|r2|zl|zr)$/.test(value)) {
    return `<span class="gl gl-trig">${escapeText(values.toUpperCase())}</span>`;
  }
  if (/^(lb|rb|l1|r1|l|r)$/.test(value)) {
    return `<span class="gl gl-bump">${escapeText(values.toUpperCase())}</span>`;
  }
  if (/^(ls|rs|l3|r3|left stick|right stick|stick)$/.test(value)) {
    return `<span class="gl gl-stick" role="img" aria-label="${escapeText(values)}"><i></i><b>${value.startsWith("r") ? "R" : "L"}</b></span>`;
  }
  if (values.length === 1) {
    return `<span class="gl gl-face">${escapeText(values.toUpperCase())}</span>`;
  }
  return `<span class="gl gl-key gl-wide">${escapeText(values)}</span>`;
}
const glyphCache = new Map();
// Read the current binding before checking the HTML cache keyed by device kind, glyph family and label so rebinding changes prompts even on the same device.
function actionGlyph(app, action, device = app.input.active) {
  const label = app.input.glyph(action, device);
  const cacheKey = `${device.kind}|${device.glyphs}|${label}`;
  let html = glyphCache.get(cacheKey);
  if (html === undefined) {
    html = label ? glyphMarkup(label, device) : "";
    glyphCache.set(cacheKey, html);
  }
  return html;
}
function moveGlyph(app, device = app.input.active) {
  if (device.kind === "pad") {
    return glyphMarkup("Left stick", device);
  }
  const items = ["up", "left", "down", "right"].map(item => app.input.glyph(item, device));
  return `<span class="gl gl-cluster" role="img" aria-label="${escapeText(items.join(" "))}">${items.map(item => glyphMarkup(item, device)).join("")}</span>`;
}

export { actionGlyph, glyphMarkup, moveGlyph }
