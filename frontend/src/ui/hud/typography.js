// HUD elements, team score and marker positions. See issues 092.

import { htmlElement } from '../shared/elements.js'

const scriptFace = "400 100px 'Sedgwick Ave Display'";
const labelFace = "700 100px 'Archivo Variable'";
const labelStretch = .875;
let metricsContext = null;
let measuredFace = "";
const wordMetrics = new Map();
const measuredGlyphs = new Set();
function measureWord(font, text) {
  const value = font[0] + text;
  let result = wordMetrics.get(value);
  if (result !== undefined) {
    return result;
  }
  metricsContext ??= document.createElement("canvas").getContext("2d");
  const value2 = measuredGlyphs.has(font) || document.fonts.check(font);
  if (measuredFace !== font || !value2) {
    metricsContext.font = measuredFace = font;
  }
  result = metricsContext.measureText(text).width / 100;
  if (value2) {
    measuredGlyphs.add(font);
    if (wordMetrics.size > 9e3) {
      wordMetrics.clear();
    }
    wordMetrics.set(value, result);
  }
  return result;
}
function measurePhrase(font, text) {
  let result = 0;
  let result2 = 0;
  for (let index = text.indexOf(" "); index >= 0; index = text.indexOf(" ", result2)) {
    result += measureWord(font, text.slice(result2, index)) + measureWord(font, " ");
    result2 = index + 1;
  }
  return result + measureWord(font, text.slice(result2));
}
function premeasureText(scriptLines, labels) {
  for (const scriptLine of scriptLines) {
    scriptWidth(liftDescenders(scriptLine));
  }
  for (const label of labels) {
    labelWidth(label);
  }
}
const scriptWidth = text => measurePhrase(scriptFace, text);
const labelWidth = text => measurePhrase(labelFace, text) * labelStretch;
const liftDescenders = text => text.replace(/[pqyj]/g, value => value.toUpperCase());
function balanceScript(text) {
  let items = [text];
  let ratio = 1 / 0;
  for (let index = text.indexOf(" "); index > 0; index = text.indexOf(" ", index + 1)) {
    const value = text.slice(0, index);
    const value2 = text.slice(index + 1);
    const value3 = Math.max(scriptWidth(value), scriptWidth(value2)) * (/[.?!]$/.test(value) ? .76 : 1);
    if (value3 < ratio) {
      ratio = value3;
      items = [value, value2];
    }
  }
  return items;
}
const wrapLabels = (words, width) => {
  const items = [];
  let text = "";
  for (const word of words) {
    const value = text ? `${text} ${word}` : word;
    if (text && labelWidth(value) > width) {
      items.push(text);
      text = word;
    } else {
      text = value;
    }
  }
  if (text) {
    items.push(text);
  }
  return items;
};
function balanceLabel(text, width) {
  const value = text.split(" ");
  const values = wrapLabels(value, width);
  if (values.length === 1) {
    return values;
  }
  let ratio = labelWidth(text) / values.length;
  let width2 = width;
  for (let index = 0; index < 6; index++) {
    const ratio2 = (ratio + width2) / 2;
    if (wrapLabels(value, ratio2).length > values.length) {
      ratio = ratio2;
    } else {
      width2 = ratio2;
    }
  }
  return wrapLabels(value, width2);
}
let measureHost = null;
const labelCache = new Map();
let measureBatch = null;
const labelSpacing = size => size < 80 ? "0.09em" : "0";
const styleProbe = (probe, [textContent, value, value2]) => {
  probe.style.cssText = "position:absolute;left:0;top:0;white-space:pre;font-size:100px;line-height:1;font-family:'Archivo Variable'";
  probe.style.fontStretch = `${value}%`;
  probe.style.wordSpacing = labelSpacing(value);
  probe.style.fontWeight = String(value2);
  probe.textContent = textContent;
};
const makeProbe = () => {
  const value = htmlElement("co-probe", document.body);
  value.style.cssText = "position:fixed;left:-9999px;top:0;visibility:hidden;pointer-events:none";
  return value;
};
function measuredWidth(text, size, weight = 900, script = false) {
  if (script) {
    return scriptWidth(text);
  }
  const text2 = `${size}|${weight}|${text}`;
  let result = labelCache.get(text2);
  if (result === undefined) {
    const items = [text, size, weight];
    if (measureBatch) {
      measureBatch.set(text2, items);
      return 1;
    }
    measureHost ??= htmlElement("", makeProbe());
    styleProbe(measureHost, items);
    result = measureHost.offsetWidth / 100;
    labelCache.set(text2, result);
  }
  return result;
}
function removeProbe() {
  measureHost?.parentElement?.remove();
  measureHost = null;
}
function measureTogether(measure) {
  const lookup = new Map();
  measureBatch = lookup;
  try {
    measure();
  } finally {
    measureBatch = null;
  }
  if (!lookup.size) {
    return;
  }
  const probe = makeProbe();
  const items = [...lookup].map(([item3, item4]) => {
    const value = htmlElement("", probe);
    styleProbe(value, item4);
    return [item3, value];
  });
  for (const [item, item2] of items) {
    labelCache.set(item, item2.offsetWidth / 100);
  }
  probe.remove();
}
const fitLabel = (text, width, height, weight = 900, limit = 1e9) => Math.min(limit, width / Math.max(.2, measuredWidth(text, height, weight)));

export { balanceLabel, balanceScript, fitLabel, labelSpacing, labelWidth, liftDescenders, measureTogether, measuredWidth, premeasureText, removeProbe, scriptFace, scriptWidth }
