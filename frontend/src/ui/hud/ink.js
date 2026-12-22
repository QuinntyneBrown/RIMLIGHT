// HUD elements, team score and marker positions. See issues 092.

import { htmlElement } from '../shared/elements.js'
import { mixHex } from './palette.js'

class InkLetters {
  node;
  spans = [];
  count = 0;
  constructor(first, second) {
    this.node = htmlElement(second, first);
  }
  set(value4) {
    const values2 = [...value4];
    for (; this.spans.length < values2.length;) {
      this.spans.push(htmlElement("co-l", this.node, "span"));
    }
    this.count = values2.length;
    this.spans.forEach((element, index16) => {
      const value5 = values2[index16];
      element.style.display = value5 === undefined ? "none" : "";
      if (value5 === undefined) {
        return;
      }
      const value6 = value5 === " " ? " " : value5;
      if (element.textContent !== value6) {
        element.textContent = value6;
        element.dataset.t = value6;
        element.classList.toggle("is-gap", value5 === " ");
      }
    });
  }
}
function halftoneTile(fillStyle, second = 9) {
  const rounded = Math.round(second * 14);
  const canvas = document.createElement("canvas");
  canvas.width = 28;
  canvas.height = rounded;
  const context = canvas.getContext("2d");
  context.fillStyle = fillStyle;
  for (let index = 0; index * 14 / 2 <= rounded; index++) {
    const value = rounded - index * 7;
    const value2 = 14 * .62 * Math.pow(1 - value / rounded < 0 ? 0 : value / rounded, 1.25);
    for (let index2 = -1; index2 <= 2; index2++) {
      context.beginPath();
      context.arc(index2 * 14 + (index % 2 ? 14 / 2 : 0), value, value2, 0, 6.283);
      context.fill();
    }
  }
  return `url(${canvas.toDataURL()})`;
}
const paintedTiles = new Map();
function decorateTeams(roots, palette) {
  const apply = (first, second) => {
    let result = paintedTiles.get(second);
    if (!result) {
      paintedTiles.set(second, result = halftoneTile(second));
    }
    for (const root of roots) {
      root.style.setProperty(first, result);
    }
  };
  palette.forEach((item, index) => {
    apply(`--ht${index}`, item);
    apply(`--htd${index}`, mixHex(item, "#0b0a12", .35));
  });
  apply("--ht-ink", "#0b0a12");
}

export { InkLetters, decorateTeams }
