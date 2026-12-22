// Loading pages and progress store. See issues 095, 091.

import { smoothstep } from '../../match/math.js'
import { jsx } from 'preact/jsx-runtime'
import logoGlyphs from '../../data/ui/shared/wordmark/logoGlyphs.json' with {type:'json'}

const logoLampWidth = 15;
const logoMargin = 12;
const logoLetterGap = 9;
const logoSkew = -.14;
const slantLogoPoint = ([value, value2]) => [value + (value2 - 100) * logoSkew, value2];
function buildLogoGeometry() {
  const items = ["R", "1", "M", "L", "2", "G", "H", "T"];
  const items2 = [];
  const lampX = [];
  let result = 14;
  for (const item of items) {
    if (item === "1" || item === "2") {
      lampX.push(result + logoLampWidth / 2);
      result += logoLampWidth + logoLetterGap;
      continue;
    }
    const logoGlyph = logoGlyphs[item];
    const result2 = result;
    items2.push(logoGlyph.rings.map(items4 => items4.map(([item4, item5]) => slantLogoPoint([item4 + result2, item5]))));
    result += logoGlyph.w + logoLetterGap;
  }
  const apply = value => value.toFixed(1);
  const apply2 = items4 => `M${items4.map(([item4, item5]) => `${apply(item4)} ${apply(item5)}`).join("L")}Z`;
  const items3 = lampX.map(item4 => Array.from({
    length: 15
  }, (first, second) => slantLogoPoint([item4, -logoMargin + second * (100 + 2 * logoMargin) / 14])));
  const apply3 = (value, value2, value3, values, value4, value5) => {
    let result3 = 0;
    for (const value6 of values) {
      const value7 = value6[0] - value[0];
      const value8 = value6[1] - value[1];
      const value9 = Math.hypot(value7, value8) || 1;
      const ratio = (value7 * value2 + value8 * value3) / value9;
      if (ratio <= .02) {
        continue;
      }
      let enabled = false;
      for (const item4 of value4) {
        for (let index = 0; index < item4.length && !enabled; index++) {
          if (item4[index] !== value5) {
            enabled = segmentIntersection(value, value6, item4[index], item4[(index + 1) % item4.length]);
          }
        }
        if (enabled) {
          break;
        }
      }
      if (!enabled) {
        result3 += Math.pow(ratio, .55) / (1 + value9 * .0075);
      }
    }
    return result3 / values.length;
  };
  const options2 = {
    hot: "",
    cold: "",
    hotCore: "",
    coldCore: "",
    moon: ""
  };
  for (const item2 of items2) {
    for (const item3 of item2) {
      item3.forEach((item4, index) => {
        const value = item3[(index + 1) % item3.length];
        const distance = Math.hypot(value[0] - item4[0], value[1] - item4[1]);
        const ratio = (value[1] - item4[1]) / distance;
        const ratio2 = -(value[0] - item4[0]) / distance;
        const maxValue = Math.max(2, Math.round(distance / 4));
        const apply5 = value2 => [item4[0] + (value[0] - item4[0]) * value2, item4[1] + (value[1] - item4[1]) * value2];
        const apply6 = callback => {
          const items5 = [];
          const items6 = [];
          let enabled = false;
          for (let index2 = 0; index2 <= maxValue; index2++) {
            const value2 = apply5(index2 / maxValue);
            const value3 = callback(index2 / maxValue);
            if (value3 > .12) {
              enabled = true;
            }
            items5.push(value2);
            items6.unshift([value2[0] - ratio * value3, value2[1] - ratio2 * value3]);
          }
          if (enabled) {
            return apply2([...items5, ...items6]);
          }
          return "";
        };
        const items4 = items3.map(item5 => Array.from({
          length: maxValue + 1
        }, (first, second) => {
          const value2 = apply5(Math.min(.985, Math.max(.015, second / maxValue)));
          return apply3([value2[0] + ratio * .05, value2[1] + ratio2 * .05], ratio, ratio2, item5, item2, item4);
        }));
        ["hot", "cold"].forEach((item5, index2) => {
          const apply7 = value2 => {
            const rounded = Math.round(value2 * maxValue);
            const value3 = items4[index2][rounded];
            const value4 = items4[1 - index2][rounded];
            return value3 * smoothstep(.42, .62, value3 / (value3 + value4 + 1e-6));
          };
          options2[item5] += apply6(value2 => Math.min(6, 9 * apply7(value2)));
          options2[`${item5}Core`] += apply6(value2 => Math.max(0, Math.min(2, 6 * (apply7(value2) - .34))));
        });
        options2.moon += apply6(() => ratio2 < -.5 ? 1.5 : .75);
      });
    }
  }
  const apply4 = value => {
    const value2 = value - logoLampWidth / 2;
    const value3 = value + logoLampWidth / 2;
    const [items4, items5] = [-logoMargin, 100 + logoMargin];
    return apply2([[value2 + 3.5, items4], [value3 - 3.5, items4], [value3, items4 + 5], [value3, items5 - 5], [value3 - 3.5, items5], [value2 + 3.5, items5], [value2, items5 - 5], [value2, items4 + 5]].map(slantLogoPoint));
  };
  return {
    ...options2,
    body: items2.flat().map(apply2).join(""),
    tubes: [apply4(lampX[0]), apply4(lampX[1])],
    lampX,
    w: result - logoLetterGap + 2
  };
}
function segmentIntersection(a, b, c, d) {
  const value = b[0] - a[0];
  const value2 = b[1] - a[1];
  const value3 = d[0] - c[0];
  const value4 = d[1] - c[1];
  const value5 = value * value4 - value2 * value3;
  if (Math.abs(value5) < 1e-9) {
    return false;
  }
  const ratio = ((c[0] - a[0]) * value4 - (c[1] - a[1]) * value3) / value5;
  const ratio2 = ((c[0] - a[0]) * value2 - (c[1] - a[1]) * value) / value5;
  return ratio > 1e-4 && ratio < 1 && ratio2 > 0 && ratio2 < 1;
}
let cachedLogoGeometry = null;
// Reuse the cached logo paths to render an SVG labelled RIMLIGHT with independently adjustable hot and cold lighting.
function RimlightWordmark(props) {
  const logoGeometry = cachedLogoGeometry ??= buildLogoGeometry();
  const style = {};
  if (props.hot !== undefined) {
    style["--hot-on"] = String(props.hot);
  }
  if (props.cold !== undefined) {
    style["--cold-on"] = String(props.cold);
  }
  return jsx("svg", {
    class: `m-word ${props.class ?? ""}`,
    viewBox: `-6 -16 ${logoGeometry.w + 12} 132`,
    style,
    role: "img",
    "aria-label": "RIMLIGHT",
    children: [jsx("defs", {
      children: ["hot", "cold"].map(item => jsx("radialGradient", {
        id: `m-haze-${item}`,
        children: [jsx("stop", {
          offset: "0",
          "stop-color": `var(--${item})`,
          "stop-opacity": "0.62"
        }), jsx("stop", {
          offset: "0.3",
          "stop-color": `var(--${item})`,
          "stop-opacity": "0.26"
        }), jsx("stop", {
          offset: "0.68",
          "stop-color": `var(--${item})`,
          "stop-opacity": "0.07"
        }), jsx("stop", {
          offset: "1",
          "stop-color": `var(--${item})`,
          "stop-opacity": "0"
        })]
      }, item))
    }), ["hot", "cold"].map((item, index) => jsx("ellipse", {
      class: `m-word-haze ${item}`,
      cx: logoGeometry.lampX[index] + 7,
      cy: "50",
      rx: "250",
      ry: "150",
      fill: `url(#m-haze-${item})`
    }, item)), jsx("path", {
      class: "m-word-body",
      d: logoGeometry.body
    }), jsx("path", {
      class: "m-word-moon",
      d: logoGeometry.moon
    }), ["hot", "cold"].map((item, index) => jsx("g", {
      class: `m-word-${item}`,
      children: [jsx("path", {
        class: "glow",
        d: logoGeometry[item]
      }), jsx("path", {
        class: "rim",
        d: logoGeometry[item]
      }), jsx("path", {
        class: "core",
        d: logoGeometry[`${item}Core`]
      }), jsx("path", {
        class: "halo",
        d: logoGeometry.tubes[index]
      })]
    }, item)), logoGeometry.tubes.map((item, index) => jsx("path", {
      class: `m-word-tube ${index ? "cold" : "hot"}`,
      d: item
    }, index))]
  });
}

export { RimlightWordmark }
