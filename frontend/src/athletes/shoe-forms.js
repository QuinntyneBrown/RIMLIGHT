// Shoe forms and recipes by style and variant. See issues 075.

import { goldTrim, hasShoeContrast, instepInset, ivoryTrim, midnightTrim, mirrorHeelPanel, mirrorToePanel, paintCollarBand, paintEyeletPairs, paintSoleRidges, paintSoleTread, paintToeCap, paintUpperCreases, perforatePanel, pinPanelCorner, pinSoleCorner, ribbedToeMaterial, sampleXYZ, shoeDarkColor, shoePanelRise, shoeThreadColor, shoeTone, sidewallArch, silverTrim, toeFlare } from './shoe-style.js'
import { mixBodyValue, smoothBodyFalloff, smoothBodyStep } from './fields.js'
import { colorBrightness, fillAtlasPatch, shadeColor } from './atlas.js'
import { paintShoeCrest } from './shoe-paint.js'
import { fabricIndex } from './weave.js'
import { paintClothStitches, polylinePath, reliefColor } from './seams.js'
import highTopForm from '../data/athletes/shoe-forms/highTopForm.json' with {type:'json'}
import lowCutForm from '../data/athletes/shoe-forms/lowCutForm.json' with {type:'json'}
import runningForm from '../data/athletes/shoe-forms/runningForm.json' with {type:'json'}
import bootForm from '../data/athletes/shoe-forms/bootForm.json' with {type:'json'}

const alternateHighForm = {
  net: highTopForm.net.map((item, index) => index === 0 ? [0, .6, 1.6, .5, 3.7, -2.3, 8.4, 0, 20.2, -6.5] : index === 1 ? [.1, .55, 1.6, .45, 3.7, -1.2, 8.3, 3.2, 20, -4.7] : index === 2 ? [.2, .5, 1.6, .4, 3.9, -.1, 7.8, 4.7, 19.2, -.9] : index === 3 ? [.3, .45, 1.5, .2, 3.8, -.6, 7.9, 3.5, 19.4, 3.1] : item),
  lip: [[0, 6.6], [.12, 6.2], [.28, 4.7], [.45, 4.1], [.6, 4.7], [.72, 5.2], [.86, 5], [1, 6]],
  pad: [[0, .42], [.2, .42], [.3, .36], [.38, .2], [1, .18]]
};
const midCutForm = {
  net: [[0, .6, 1.6, .45, 3.5, -2.4, 7.4, 0, 17, -6.7], [.1, .55, 1.6, .4, 3.5, -1.2, 7, 3.1, 15.9, -4.8], [.2, .5, 1.6, .4, 3.4, .15, 5.9, 4.85, 13, -1.1], [.3, .45, 1.5, .2, 3.5, -.5, 6.2, 3.7, 14.2, 3.2], [.43, .4, 1.5, 0, 3.4, -1.2, 6.1, 2.6, 12.6, 5], [.56, .4, 1.4, -.2, 3.1, -1.65, 5.2, 2.3, 10.9, 7.2], [.7, .35, 1.35, -.45, 2.85, -2.1, 4.4, 1.85, 9.4, 9.8], [.84, .35, 1.4, -.6, 2.9, -3, 3.95, 1.15, 8.7, 11.6], [1, .4, 1.4, -.8, 3, -5, 3.7, 0, 8.55, 12.2]],
  lip: highTopForm.lip,
  pad: [[0, .68], [.2, .68], [.3, .52], [.38, .2], [1, .18]]
};
const raisedMidForm = {
  ...midCutForm,
  lip: [[0, 8.4], [.09, 7.9], [.2, 5.4], [.3, 4.5], [.45, 4.2], [.6, 4.1], [.75, 4.4], [.9, 5.3], [1, 6]]
};
const alternateLowForm = {
  ...lowCutForm,
  lip: [[0, 5.9], [.12, 5.4], [.28, 3.9], [.42, 4], [.56, 5], [.68, 4.7], [.8, 4.3], [.92, 5.4], [1, 6.2]]
};
const alternateRunnerForm = {
  ...runningForm,
  lip: [[0, 6.4], [.15, 6], [.3, 5], [.45, 4.6], [.6, 4.5], [.75, 4.7], [.9, 5.6], [1, 6.6]]
};
const highTopPrimary = {
  form: highTopForm,
  lean: .4,
  make(value) {
    const {
      k: value2,
      t: value3,
      u: value4,
      main,
      trim,
      s: value5
    } = value;
    const value6 = shoeDarkColor(main);
    const value7 = value2.holes(5, 1, 4.4);
    const value8 = value.rows(value7);
    const value9 = hasShoeContrast(value5.sole, trim) ? trim : midnightTrim;
    value.sole({
      out: (x, y, z) => .42 + .3 * sidewallArch(y) + toeFlare(x, y, .9) - instepInset(x, z) * sidewallArch(y) - .5 * smoothBodyFalloff(x, .15, .09) * smoothBodyFalloff(y, .5, .26) + .35 * smoothBodyFalloff(x, .66, .1) * sidewallArch(y)
    }, value5.sole, value9, "chevron", value11 => {
      paintSoleTread(value11, () => 1.5, value9, 30);
      value11.shape(mirrorHeelPanel([.7, 1.5], [.7, 1.5], [.8, 3.1], [.9, 4.2], [1, 4.5]), shoeTone(value5.sole), 1.2, {
        on: "in",
        edge: shadeColor(value5.sole, .5)
      });
      paintSoleRidges(value11, .86, 1.14, 9, () => 2, () => 3.3, 0, shadeColor(value5.sole, .7), -1.1, .4);
      value11.window([[.05, 2], [.05, 2], [.07, 3.9], [.16, 4], [.25, 3.4], [.25, 3.4], [.21, 2], [.21, 2]], value9, 2);
      paintSoleRidges(value11, .075, .225, 4, () => 2.1, value12 => mixBodyValue(3.8, 3.3, value12 * 4), .012, value5.sole, .8, .34);
      paintSoleRidges(value11, .52, .66, 4, () => 1.9, () => 3, .012, shadeColor(value5.sole, .62), -1.3, .42);
      value11.round(value12 => mixBodyValue(4.7, 3.6, smoothBodyStep(.1, .4, value12)) + .7 * smoothBodyStep(.6, .95, value12), shadeColor(value5.sole, .55), .0018, -1);
    });
    value.upper(value11 => {
      const sewn = value.thread;
      fillAtlasPatch(value11.c, value11.r, value6);
      value11.layer(value11.across(14.9, 2.2), main, {
        on: "in",
        high: 1.2,
        sewn
      });
      paintUpperCreases(value11, main, .9, [16.4]);
      value11.layer(mirrorHeelPanel(...pinPanelCorner(.68, -.3), [.71, .1], [.82, .24], [1, .29]).concat([...pinPanelCorner(1.32, -.3)]), value.tone, {
        on: "in",
        high: 1.9,
        sewn
      });
      value11.layer([...pinPanelCorner(.255, -.3), ...pinPanelCorner(.275, .42), ...pinPanelCorner(.345, .62), [.47, .72], ...pinPanelCorner(.62, .72), [.665, .4], ...pinPanelCorner(.655, -.3)], main, {
        high: 1.3,
        sewn
      });
      for (let index = 0; index < 4; index++) {
        const value12 = .36 + index * .062;
        value11.window([...pinPanelCorner(value12, .18), ...pinPanelCorner(value12 + .024, .18), ...pinPanelCorner(value12 + .05, .5), ...pinPanelCorner(value12 + .026, .5)], trim, {
          deep: 1
        });
      }
      value11.layer(mirrorToePanel([0, .64], [.1, .62], ...pinPanelCorner(.215, .52), ...pinPanelCorner(.235, -.3), [0, -.3]), trim, {
        on: "in",
        high: 1.9,
        sewn: shoeThreadColor(trim)
      });
      value11.mark(-1, .03, .34, 0, (first, second) => paintShoeCrest(first, second, value.crew, .01, trim, 2));
      paintToeCap(value11, .7, value.tone, {
        sewn,
        high: 1.2
      });
      value11.layer(mirrorToePanel(...pinPanelCorner(.055, .64), ...pinPanelCorner(.06, 1, shoePanelRise), [0, 1, shoePanelRise]).concat([[0, .64]]), main, {
        on: "in",
        high: 1.8,
        sewn
      });
      paintCollarBand(value11, value.tone, 1.75, {
        sewn,
        high: 1.7
      });
      paintEyeletPairs(value11, value7, colorBrightness(value5.sole) > .5 ? value5.sole : silverTrim, 1.7);
    });
    value.tongue(value8, shoeTone(main, 2.2), {
      out: 3,
      thick: 1.15
    });
    value.laces(value8, hasShoeContrast(ivoryTrim, main) ? ivoryTrim : value5.sole, {
      bow: false
    });
    value3.dye(trim, .05, .4, 1, fabricIndex.nylon);
    const value10 = value2.open - 1.9 * value4;
    if (value2.above(0, value10, 1).p[1] < value.over - 1.5 * value4) {
      value2.strap([value2.knot(.105, .6, .3), value2.knot(.14, .72, .5), value2.above(-.95, value10 - .2 * value4, .75), value2.above(0, value10, .72), value2.above(.95, value10 - .2 * value4, .75), value2.knot(.865, .72, .5), value2.knot(.9, .6, .42), value2.knot(.945, .52, .36)], value3.n(11, 9), value11 => 2.7 - .5 * smoothBodyStep(.8, 1, value11), .42, {
        cols: 8,
        sq: .5,
        paint: (drawing, y, drawing2) => {
          fillAtlasPatch(drawing, y, trim);
          for (const item of [.16, .84]) {
            paintClothStitches(drawing, drawing2, polylinePath([[.004, y.h * item], [y.w - .004, y.h * item]]), shoeThreadColor(trim), {
              long: .004
            });
          }
          for (const [item2, item3] of [[drawing, value.dark], [drawing2, reliefColor(1.2)]]) {
            item2.fillStyle = item3;
            item2.fillRect(y.w * .8, y.h * .12, y.w * .2, y.h * .76);
          }
          drawing.save();
          drawing2.save();
          drawing.translate(y.w * .67, y.h * .5);
          drawing2.translate(y.w * .67, y.h * .5);
          paintShoeCrest(drawing, drawing2, value.crew, y.h * .26, colorBrightness(trim) > .45 ? midnightTrim : ivoryTrim, 1.3);
          drawing.restore();
          drawing2.restore();
        }
      });
    }
    value.loop(value.dark);
  }
};
const highTopAlternate = {
  form: highTopForm,
  lean: .42,
  make(value) {
    const {
      k: value2,
      main,
      trim,
      s: value3
    } = value;
    const value4 = value2.holes(7, 1, .9);
    const value5 = value.rows(value4);
    const sewn = value.thread;
    const value6 = hasShoeContrast(value3.sole, trim) ? trim : shoeDarkColor(trim);
    value.sole({
      out: (x, y, z) => .45 + .16 * sidewallArch(y) + toeFlare(x, y, .5) - instepInset(x, z) * sidewallArch(y) * .8
    }, value3.sole, value6, "dot", value7 => {
      paintSoleTread(value7, () => 1.2, value6, 44, .3, .6);
      value7.round(value10 => mixBodyValue(3.9, 3, smoothBodyStep(.05, .4, value10)) + 1 * smoothBodyStep(.65, 1, value10), trim, .0052, .6);
      value7.round(value10 => mixBodyValue(4.75, 3.7, smoothBodyStep(.05, .4, value10)) + .9 * smoothBodyStep(.65, 1, value10), shadeColor(value3.sole, .5), .0014, -.9);
      value7.shape(mirrorToePanel([0, 1.25], ...pinPanelCorner(.118, 1.25), ...pinPanelCorner(.118, 2.3), ...pinPanelCorner(.079, 2.3), ...pinPanelCorner(.079, 3.35), ...pinPanelCorner(.04, 3.35), ...pinPanelCorner(.04, 4.45), [0, 4.45]).map(([item3, item4]) => [item3, item4]), trim, 1.3, {
        on: "in",
        edge: shadeColor(trim, .4)
      });
      for (const [item, item2] of [[.079, 2.3], [.04, 3.35]]) {
        value7.shape([...pinSoleCorner(-item, item2 - .09), ...pinSoleCorner(item, item2 - .09), ...pinSoleCorner(item, item2 + .09), ...pinSoleCorner(-item, item2 + .09)], shadeColor(trim, .5), -.8, {
          on: "in"
        });
      }
      value7.shape(mirrorHeelPanel([.74, 1.2], [.74, 1.2], [.82, 3], [.91, 4.2], [1, 4.5]), shoeTone(value3.sole, .7), 1, {
        on: "in",
        edge: shadeColor(value3.sole, .5)
      });
      for (let index = 0; index < 13; index++) {
        for (let index2 = 0; index2 < 4 - Math.abs(index - 6) / 3; index2++) {
          const value8 = .85 + index * .025;
          const value9 = 1.75 + index2 * .62;
          value7.shape([[value8 - .009, value9], [value8, value9 + .24], [value8 + .009, value9], [value8, value9 - .24]].flatMap(([value10, value11]) => pinSoleCorner(value10, value11)), shadeColor(value3.sole, .66), 1.7, {
            on: "in"
          });
        }
      }
    });
    value.upper(value7 => {
      perforatePanel(value7, .8, .97, 5, .52, .8, 4, shadeColor(main, .35));
      paintUpperCreases(value7, main, 1.1);
      value7.layer(value7.across(17.6, 2.4), value.tone, {
        on: "in",
        high: 1.3,
        sewn,
        rows: 2
      });
      value7.layer(mirrorToePanel([0, .5], ...pinPanelCorner(.17, .5), ...pinPanelCorner(.2, .38), ...pinPanelCorner(.34, .38), ...pinPanelCorner(.375, .24), ...pinPanelCorner(.56, .24), ...pinPanelCorner(.6, .1), [.72, .08], ...pinPanelCorner(.78, -.3)), value.tone, {
        on: "in",
        high: 1.2,
        sewn
      });
      value7.layer([...pinPanelCorner(.21, .44), ...pinPanelCorner(.27, .44), ...pinPanelCorner(.42, .86), ...pinPanelCorner(.355, .88)], trim, {
        high: 1.5,
        sewn: shoeThreadColor(trim)
      });
      value7.layer([...pinPanelCorner(.395, .32), ...pinPanelCorner(.45, .32), ...pinPanelCorner(.55, .62), ...pinPanelCorner(.495, .68)], trim, {
        high: 1.5,
        sewn: shoeThreadColor(trim)
      });
      paintToeCap(value7, .72, trim, {
        sewn: shoeThreadColor(trim),
        high: 1.3
      });
      value7.seam([[.02, .86], [.1, .84], [.2, .82], [.29, .86]], trim, {
        deep: 1.4
      });
      value7.layer(mirrorToePanel(...pinPanelCorner(.05, .42), ...pinPanelCorner(.065, 1, shoePanelRise), [0, 1, shoePanelRise]).concat([[0, .42]]), main, {
        on: "in",
        high: 2,
        sewn
      });
      value7.mark(-1, 0, .86, 0, (first, second) => paintShoeCrest(first, second, value.crew, .95, trim, 2.3));
      value7.mark(1, 0, .86, 0, (first, second) => paintShoeCrest(first, second, value.crew, .95, trim, 2.3));
      paintCollarBand(value7, main, 1.8, {
        sewn,
        high: 1.8,
        from: .305
      });
      paintEyeletPairs(value7, value4, hasShoeContrast(value3.sole, main) ? value3.sole : shoeTone(main, 2), 1.8);
    });
    value.tongue(value5, hasShoeContrast(trim, main) ? shoeTone(main, 1.2) : shoeTone(main, 2), {
      out: 3.2,
      thick: 1.1
    });
    value.laces(value5, hasShoeContrast(value3.sole, main) ? value3.sole : ivoryTrim);
  }
};
const highTopThird = {
  form: alternateHighForm,
  lean: .35,
  make(value) {
    const {
      k: value2,
      u: value3,
      main,
      trim,
      s: value4,
      last
    } = value;
    const value5 = value2.holes(5, 1.1, 2.6);
    const value6 = value.rows(value5);
    const value7 = hasShoeContrast(value4.sole, trim) ? trim : midnightTrim;
    value.sole({
      out: (x, y, z) => .36 + .34 * sidewallArch(y) + toeFlare(x, y, .7) - instepInset(x, z) * sidewallArch(y) + .5 * smoothBodyFalloff(x, .68, .09) * smoothBodyFalloff(y, .45, .4) * (z > 0 ? 1.3 : .6)
    }, value4.sole, value7, "chevron", value8 => {
      paintSoleTread(value8, value11 => 1.3 + .7 * smoothBodyFalloff(value11, .7, .12), value7, 34);
      for (let index = 0; index < 6; index++) {
        const value9 = .03 + index * .052;
        const value10 = mixBodyValue(5.6, 3.9, index / 5);
        value8.shape([...pinSoleCorner(value9, 1.7), ...pinSoleCorner(value9 + .044, 1.7), ...pinSoleCorner(value9 + .03, value10)], index % 2 ? shoeTone(value4.sole, 1.4) : shoeTone(value4.sole, .7), index % 2 ? -.9 : 1.2);
      }
      value8.window([[.36, 1.9], [.36, 1.9], [.42, 2.9], [.54, 3.1], [.58, 2], [.58, 2]], value7, 1.6);
      value8.round(value11 => last.lip(value11) - .75, shadeColor(value4.sole, .55), .0016, -.9);
    });
    const mat = fabricIndex.knit;
    value.upper(value8 => {
      for (const item of [-1, 1]) {
        for (let index = 0; index < 15; index++) {
          const value9 = .3 + index * .05;
          const value10 = smoothBodyStep(.3, .95, value9);
          if (!(value10 < .05)) {
            value8.tone([...pinPanelCorner(value9, 0), ...pinPanelCorner(value9 + .02 * value10 + .004, 0), ...pinPanelCorner(value9 + .02 * value10 + .05, .5), ...pinPanelCorner(value9 + .02 * value10 + .004, 1), ...pinPanelCorner(value9, 1), ...pinPanelCorner(value9 + .046, .5)], shoeTone(main, 1.3), item < 0 ? "in" : "out");
          }
        }
      }
      paintToeCap(value8, .66, shoeTone(main, 2.4), {
        high: .5,
        puff: 0,
        dip: 0
      });
      for (const item2 of [.74, .8]) {
        value8.tone(mirrorToePanel([0, item2], [.15, item2], ...pinPanelCorner(.31, item2), ...pinPanelCorner(.31, item2 + .035), [.15, item2 + .035], [0, item2 + .035]), trim, "in");
      }
      value8.layer(mirrorToePanel([0, .6], [.08, .56], [.15, .4], [.2, .16], ...pinPanelCorner(.24, -.3), [0, -.3]), trim, {
        on: "in",
        high: 2,
        edge: shadeColor(trim, .35)
      });
      for (let index2 = 0; index2 < 4; index2++) {
        value8.stroke([[-.15 + index2 * .012, .12 + index2 * .1], [0, .17 + index2 * .105], [.15 - index2 * .012, .12 + index2 * .1]], .0034, shadeColor(trim, .5), "in");
      }
      value8.layer(mirrorHeelPanel(...pinPanelCorner(.74, -.3), [.78, .12], [.88, .3], [1, .36]).concat(pinPanelCorner(1.26, -.3)), trim, {
        on: "in",
        high: 1.9,
        edge: shadeColor(trim, .35)
      });
      perforatePanel(value8, .88, .98, 4, .12, .24, 2, shadeColor(trim, .4));
      paintUpperCreases(value8, main, .8, [14.4, 16]);
      paintCollarBand(value8, shoeTone(main, 2.4), 1.3, {
        high: .9
      });
      const items = [...pinPanelCorner(.35, -.3), [.352, .1]];
      const items2 = [];
      [value5[4].w, value5[2].w, value5[0].w].forEach((item4, index3) => {
        const value11 = .405 + index3 * .1;
        const apply = (first, second) => [mixBodyValue(value11, item4, second) + first * mixBodyValue(.036, .026, second), second];
        items.push(apply(-1, .34), apply(-1, .7), [item4 - .02, 1, -.42], [item4 + .02, 1, -.42], apply(1, .7), apply(1, .34), index3 < 2 ? [value11 + .05, .13] : [.66, .1]);
        items2.push([apply(0, .16), apply(0, .45), apply(0, .8)]);
      });
      value8.layer([...items, ...pinPanelCorner(.662, -.3)], trim, {
        high: 2.3,
        edge: shadeColor(trim, .35)
      });
      if (value8.fine) {
        for (const item3 of items2) {
          value8.stroke(item3, .0042, shadeColor(trim, colorBrightness(trim) > .2 ? .62 : 1.9));
        }
      }
      paintEyeletPairs(value8, value5, trim, 2);
    }, {
      mat,
      stuff: ribbedToeMaterial(.66),
      lining: shoeTone(main, 2.6)
    });
    value.tongue(value6, shoeTone(main, 2.4), {
      out: 2.6,
      thick: .7,
      mat: fabricIndex.rib,
      wide: 1.1
    });
    value.laces(value6, hasShoeContrast(trim, main) && colorBrightness(trim) > .4 ? ivoryTrim : value4.sole, {
      bow: value2.open - 2.2 * value3
    });
    value.loop(trim, 1.6);
  }
};
const raisedMidShoe = {
  form: raisedMidForm,
  lean: .4,
  make(value) {
    const {
      k: value2,
      main,
      trim,
      s: value3,
      last,
      u: value4
    } = value;
    const value5 = value2.holes(6, 1, .8);
    const value6 = value.rows(value5);
    const sewn = value.thread;
    const value7 = hasShoeContrast(value3.sole, trim) ? trim : midnightTrim;
    const apply = (value8, items, value9, fillStyle, value10) => {
      const {
        c: drawing,
        e: value82
      } = value8;
      const items2 = items.map(item3 => item3[0]);
      const items3 = items.map(item3 => item3[1]);
      const minValue = Math.min(...items2);
      const maxValue = Math.max(...items2);
      const minValue2 = Math.min(...items3);
      const maxValue2 = Math.max(...items3);
      drawing.fillStyle = fillStyle;
      drawing.fillRect(minValue, minValue2, maxValue - minValue, maxValue2 - minValue2);
      for (let index = 0, index2 = minValue2; index2 < maxValue2 + value9; index2 += value9 * .866, index++) {
        for (let index3 = minValue + index % 2 * value9 * .5; index3 < maxValue + value9; index3 += value9) {
          for (const [item, item2] of [[drawing, value10], [value82, reliefColor(.6)]]) {
            item.strokeStyle = item2;
            item.lineWidth = value9 * .2;
            item.beginPath();
            for (let index4 = 0; index4 < 6; index4++) {
              const ratio = (index4 + .5) * Math.PI / 3;
              if (index4) {
                item.lineTo(index3 + Math.cos(ratio) * value9 * .56, index2 + Math.sin(ratio) * value9 * .56);
              } else {
                item.moveTo(index3 + Math.cos(ratio) * value9 * .56, index2 + Math.sin(ratio) * value9 * .56);
              }
            }
            item.closePath();
            item.stroke();
          }
        }
      }
    };
    value.sole({
      out: (x, y, z) => .4 + .3 * sidewallArch(y) + toeFlare(x, y, .7) - instepInset(x, z) * sidewallArch(y) - .45 * smoothBodyFalloff(x, .14, .1) * smoothBodyFalloff(y, .42, .2)
    }, value3.sole, value7, "chevron", value8 => {
      paintSoleTread(value8, () => 1.4, value7, 36);
      const items = [[.04, 2.1], [.04, 2.1], [.055, 4], [.055, 4], [.13, 4.2], [.21, 3.5], [.21, 3.5], [.24, 2.1], [.24, 2.1]];
      value8.window(items, shadeColor(value7, .7), 1.8);
      for (const item of [-1, 1]) {
        const items2 = items.map(([item3, item4]) => value8.pt(item, item3, item4));
        value8.c.save();
        value8.e.save();
        for (const item2 of [value8.c, value8.e]) {
          item2.beginPath();
          polylinePath(items2.filter((item3, index) => !index || items2[index][0] !== items2[index - 1][0]), true)(item2);
          item2.clip();
        }
        apply(value8, items2, .75 * value4, shadeColor(value7, .62), shoeTone(value7, -.4));
        value8.c.restore();
        value8.e.restore();
      }
      value8.window(items, "rgba(0,0,0,0)", 0);
      paintSoleRidges(value8, .5, .72, 6, () => 1.9, () => 3.1, .014, shadeColor(value3.sole, .66), -1.3, .4);
      value8.round(value9 => last.lip(value9) - .8, shadeColor(value3.sole, .55), .0016, -.9);
      value8.shape(mirrorHeelPanel([.78, 1.4], [.78, 1.4], [.86, 3.4], [.93, 4.6], [1, 4.9]), value7, 1.2, {
        on: "in",
        edge: shadeColor(value7, .5)
      });
    });
    value.upper(value8 => {
      value8.layer(value8.across(16.4, 2.6), trim, {
        on: "in",
        high: 1.3,
        sewn: shoeThreadColor(trim)
      });
      perforatePanel(value8, .86, .98, 4, .56, .76, 3, shadeColor(main, .35));
      paintUpperCreases(value8, main, 1, [14.2]);
      value8.layer([...pinPanelCorner(.235, -.3), ...pinPanelCorner(.25, .3), ...pinPanelCorner(.31, .82), [.45, .8], ...pinPanelCorner(.62, .8), ...pinPanelCorner(.7, .3), ...pinPanelCorner(.68, -.3)], value.tone, {
        high: 1.1,
        sewn
      });
      value8.layer([...pinPanelCorner(.275, .4), ...pinPanelCorner(.33, .72), ...pinPanelCorner(.5, .74), ...pinPanelCorner(.6, .42), ...pinPanelCorner(.54, .1), ...pinPanelCorner(.345, .1)], trim, {
        high: 1.7,
        sewn: shoeThreadColor(trim)
      });
      value8.window([...pinPanelCorner(.315, .4), ...pinPanelCorner(.355, .62), ...pinPanelCorner(.485, .64), ...pinPanelCorner(.555, .42), ...pinPanelCorner(.515, .2), ...pinPanelCorner(.365, .2)], value.dark, {
        deep: 1.2,
        inside: value9 => apply(value8, value9, .95 * value4, shoeDarkColor(main), hasShoeContrast(main, shoeDarkColor(main)) ? main : trim)
      });
      paintToeCap(value8, .62, main, {
        sewn,
        high: 1.3,
        puff: 1.1
      });
      value8.seam([[.02, .8], [.12, .78], [.29, .82]], main, {
        deep: 1.4
      });
      value8.layer(mirrorToePanel(...pinPanelCorner(.06, .5), ...pinPanelCorner(.055, 1, shoePanelRise), [0, 1, shoePanelRise]).concat([[0, .48]]), trim, {
        on: "in",
        high: 2,
        sewn: shoeThreadColor(trim)
      });
      paintCollarBand(value8, main, 1.7, {
        sewn,
        high: 1.7
      });
      paintEyeletPairs(value8, value5, trim, 1.7);
    });
    value.tongue(value6, shoeTone(main, 1.8), {
      out: 2.8,
      thick: 1.15
    });
    value.laces(value6, hasShoeContrast(value3.sole, main) ? value3.sole : hasShoeContrast(trim, main) ? trim : midnightTrim);
    value.loop(value.dark, 1.5);
  }
};
const midCutShoe = {
  form: midCutForm,
  lean: .42,
  make(value) {
    const {
      k: value2,
      main,
      trim,
      s: value3
    } = value;
    const value4 = value2.holes(6, 1, .8);
    const value5 = value.rows(value4);
    const sewn = value.thread;
    const value6 = hasShoeContrast(value3.sole, trim) ? trim : hasShoeContrast(value3.sole, main) ? main : midnightTrim;
    value.sole({
      out: (x, y, z) => .44 + .2 * sidewallArch(y) + toeFlare(x, y, .45) - instepInset(x, z) * sidewallArch(y) - .2 * smoothBodyFalloff(y, .46, .1)
    }, value3.sole, value6, "wave", value7 => {
      value7.below(value12 => mixBodyValue(2.5, 2.1, smoothBodyStep(0, .4, value12)) + .5 * smoothBodyStep(.7, 1, value12), value6, .8);
      for (let index = 0; index < 40; index++) {
        const ratio = (index + .5) / 40;
        const value8 = mixBodyValue(2.5, 2.1, smoothBodyStep(0, .4, ratio)) + .5 * smoothBodyStep(.7, 1, ratio);
        value7.shape([...pinSoleCorner(ratio - .0125, value8 - .5), ...pinSoleCorner(ratio, value8 - .05), ...pinSoleCorner(ratio + .0125, value8 - .5)], value3.sole, .4);
      }
      paintSoleTread(value7, () => .9, shadeColor(value6, .7), 40, .4, .8);
      value7.round(value12 => mixBodyValue(4.8, 3.6, smoothBodyStep(.05, .4, value12)) + smoothBodyStep(.65, 1, value12), trim === value6 ? main : trim, .004, .6);
      value7.round(value12 => mixBodyValue(4.3, 3.15, smoothBodyStep(.05, .4, value12)) + smoothBodyStep(.65, 1, value12), shadeColor(value3.sole, .55), .0014, -.9);
      const value9 = hasShoeContrast(value3.sole, main) ? main : trim;
      value7.shape(mirrorToePanel([0, .95], ...pinPanelCorner(.062, .95), ...pinPanelCorner(.09, 4.5), [0, 4.85]).map(([item3, item4]) => [item3, item4]), value9, 1.5, {
        on: "in",
        edge: shadeColor(value9, .4)
      });
      for (const item of [-1, 1]) {
        const [value10, value11] = value7.pt(item, 0, 2.95);
        for (const item2 of [value7.c, value7.e]) {
          item2.save();
          item2.translate(value10, value11);
          item2.scale(value.u, value.u);
        }
        paintShoeCrest(value7.c, value7.e, value.crew, 1.05, hasShoeContrast(value3.sole, value9) ? value3.sole : midnightTrim, 2.4);
        value7.c.restore();
        value7.e.restore();
      }
    });
    value.upper(value7 => {
      paintUpperCreases(value7, main, 1.2);
      value7.layer(value7.across(18.4, 1.8), value.tone, {
        on: "in",
        high: 1.2,
        sewn
      });
      value7.layer(mirrorHeelPanel(...pinPanelCorner(.66, -.3), [.72, .07], [.84, .17], [1, .2]).concat(pinPanelCorner(1.34, -.3)), trim, {
        on: "in",
        high: 1.6,
        sewn: shoeThreadColor(trim)
      });
      value7.layer([...pinPanelCorner(.29, -.3), [.31, .3], ...pinPanelCorner(.36, .9), ...pinPanelCorner(.36, 1, shoePanelRise), ...pinPanelCorner(.66, 1, shoePanelRise), ...pinPanelCorner(.67, .8), [.61, .35], ...pinPanelCorner(.585, -.3)], trim, {
        high: 1.6,
        sewn: shoeThreadColor(trim),
        rows: 2
      });
      for (const item of [-1, 1]) {
        value7.mark(item, .462, .4, 0, (first, second) => paintShoeCrest(first, second, value.crew, 1.45, hasShoeContrast(value3.sole, trim) ? value3.sole : main, 2.4));
      }
      value7.layer(mirrorToePanel([0, .56], [.09, .55], ...pinPanelCorner(.18, .46), ...pinPanelCorner(.2, -.3), [0, -.3]), value.tone, {
        on: "in",
        high: 1.4,
        sewn
      });
      paintToeCap(value7, .66, main, {
        sewn,
        high: 1.2,
        puff: 1.2
      });
      value7.layer(mirrorToePanel(...pinPanelCorner(.07, .62), ...pinPanelCorner(.045, 1, shoePanelRise), [0, 1, shoePanelRise]).concat([[0, .6]]), trim, {
        on: "in",
        high: 2,
        sewn: shoeThreadColor(trim)
      });
      value7.mark(-1, 0, .8, 0, (first, second) => paintShoeCrest(first, second, value.crew, .8, colorBrightness(trim) > .5 ? midnightTrim : ivoryTrim, 2.4));
      value7.mark(1, 0, .8, 0, (first, second) => paintShoeCrest(first, second, value.crew, .8, colorBrightness(trim) > .5 ? midnightTrim : ivoryTrim, 2.4));
      paintEyeletPairs(value7, value4, hasShoeContrast(value3.sole, trim) ? value3.sole : goldTrim, 1.6);
    });
    value.tongue(value5, shoeTone(main, .9), {
      out: 2.8,
      thick: 1.1,
      mat: fabricIndex.terry
    });
    value.laces(value5, hasShoeContrast(value3.sole, trim) ? value3.sole : hasShoeContrast(main, trim) ? main : midnightTrim, {
      wide: 1.15
    });
  }
};
const lowCutPrimary = {
  form: lowCutForm,
  lean: .38,
  make(value) {
    const {
      k: value2,
      main,
      trim: tip,
      s: value3,
      last
    } = value;
    const value4 = value2.holes(6, .9, .7);
    const value5 = value.rows(value4, {
      bars: true
    });
    const sewn = value.thread;
    value.sole({
      out: (x, y, z) => .42 + .08 * sidewallArch(y) + toeFlare(x, y, .3) - instepInset(x, z) * sidewallArch(y) * .7
    }, value3.sole, shoeTone(value3.sole, 1.4), "dot", value6 => {
      const edge = shadeColor(value3.sole, .55);
      paintSoleTread(value6, () => .8, shoeTone(value3.sole, 1.4), 56, .35, .8);
      value6.round(value7 => last.lip(value7) - .62, edge, .0016, -1);
      value6.stitch(value7 => last.lip(value7) - 1, shoeTone(value3.sole, -2.4));
      value6.round(value7 => last.lip(value7) - 1.4, edge, .0016, -1);
      value6.shape(mirrorHeelPanel([.72, .8], [.72, .8], [.76, 2.4], [.88, 3], [1, 3.5]), shoeTone(value3.sole, .6), .8, {
        on: "in",
        edge
      });
      paintSoleRidges(value6, .76, 1.24, 22, () => 1, value7 => mixBodyValue(3.1, 2.3, Math.abs(value7 - 1) * 4), 0, edge, -1, .36);
      paintSoleRidges(value6, -.2, .2, 14, () => 1.1, () => 2.6, 0, edge, -1, .3);
    });
    value.upper(value6 => {
      perforatePanel(value6, .82, .98, 5, .46, .8, 4, shadeColor(main, .35));
      paintUpperCreases(value6, main, 1);
      value6.layer(mirrorHeelPanel(...pinPanelCorner(.6, -.3), [.67, .18], [.79, .34], [.9, .42], [1, .44]).concat(pinPanelCorner(1.4, -.3)), value.tone, {
        on: "in",
        high: 1.3,
        sewn,
        rows: 2
      });
      value6.layer([...pinPanelCorner(.2, .1), ...pinPanelCorner(.225, .48), ...pinPanelCorner(.56, .42), ...pinPanelCorner(.5, .28), ...pinPanelCorner(.58, .16)], tip, {
        high: 1.5,
        sewn: shoeThreadColor(tip)
      });
      value6.mark(1, .285, .29, 0, (first, second) => paintShoeCrest(first, second, value.crew, .62, colorBrightness(tip) > .5 ? midnightTrim : ivoryTrim, 2));
      value6.mark(-1, .285, .29, 0, (first, second) => paintShoeCrest(first, second, value.crew, .62, colorBrightness(tip) > .5 ? midnightTrim : ivoryTrim, 2));
      value6.layer(mirrorToePanel([0, .6], [.08, .58], ...pinPanelCorner(.16, .5), ...pinPanelCorner(.185, -.3), [0, -.3]), value.tone, {
        on: "in",
        high: 1.4,
        sewn
      });
      paintToeCap(value6, .64, main, {
        sewn,
        high: 1.1,
        puff: 1.1
      });
      value6.layer(mirrorToePanel(...pinPanelCorner(.06, .52), ...pinPanelCorner(.055, 1, shoePanelRise), [0, 1, shoePanelRise]).concat([[0, .5]]), tip, {
        on: "in",
        high: 1.9,
        sewn: shoeThreadColor(tip)
      });
      paintCollarBand(value6, main, 1.6, {
        sewn,
        high: 1.6
      });
      paintEyeletPairs(value6, value4, tip, 1.6);
    });
    value.tongue(value5, shoeTone(main, .8), {
      out: 2.6,
      thick: 1.05,
      mat: fabricIndex.terry
    });
    value.laces(value5, hasShoeContrast(ivoryTrim, main) ? tip : hasShoeContrast(main, ivoryTrim) ? main : ivoryTrim, {
      wide: 1.05,
      tip
    });
  }
};
const lowCutAlternate = {
  form: alternateLowForm,
  lean: .36,
  make(value) {
    const {
      k: value2,
      main,
      trim,
      s: value3,
      last
    } = value;
    const value4 = value2.holes(6, .9, .7);
    const values = value.rows(value4);
    const sewn = value.thread;
    const apply = value6 => mixBodyValue(2.5, 2.9, value6) + .95 * Math.sin(value6 * 11.5 + 1.1);
    value.sole({
      out: (x, y, z) => .38 + .34 * sidewallArch(y) + toeFlare(x, y, .6) - instepInset(x, z) * sidewallArch(y) * .7 + .22 * Math.sin(x * 11.5 + 1.1 + y * 2) * sidewallArch(y)
    }, value3.sole, trim, "wave", value6 => {
      value6.below(apply, trim, 1.4);
      value6.round(apply, shadeColor(trim, .45), .002);
      value6.round(value7 => apply(value7) + .5, shadeColor(value3.sole, .7), .0018, -.8);
      value6.round(value7 => apply(value7) - .75, shoeTone(trim, -1.6), .0024, .6);
      value6.round(value7 => apply(value7) - 1.25, shadeColor(trim, .62), .0016, -.8);
      paintSoleTread(value6, () => .6, shadeColor(trim, .7), 40, .4, .8);
      value6.round(value7 => last.lip(value7) - .6, shadeColor(value3.sole, .6), .0014, -.8);
    });
    value.upper(value6 => {
      paintUpperCreases(value6, main, 1.5, [13.4, 14.9, 16.4]);
      const apply2 = value7 => .17 + .1 * Math.sin(value7 * 11.5 + 1.4);
      const items = [];
      for (let index = 0; index <= 12; index++) {
        const ratio = index / 12;
        items.push([ratio, apply2(ratio) + .14 * smoothBodyStep(.8, 1, ratio) + .2 * smoothBodyStep(.22, 0, ratio)]);
      }
      value6.layer(mirrorToePanel(...items, ...pinPanelCorner(1, -.3)), value.tone, {
        on: "both",
        high: 1.2,
        sewn
      });
      for (const item of [-1, 1]) {
        value6.mark(item, .34, .5, 0, (first, second) => paintShoeCrest(first, second, value.crew, 2, trim, 1.5));
      }
      paintToeCap(value6, .62, main, {
        sewn,
        high: 1,
        puff: 1.2
      });
      value6.layer(mirrorToePanel([0, 1, shoePanelRise], [.03, 1, shoePanelRise], ...pinPanelCorner(.075, 1, shoePanelRise), [.07, .72], [.04, .5], [0, .44]), trim, {
        on: "in",
        high: 1.8,
        sewn: shoeThreadColor(trim)
      });
      paintCollarBand(value6, value.tone, 1.6, {
        sewn,
        high: 1.5
      });
      paintEyeletPairs(value6, value4, hasShoeContrast(value3.sole, main) ? value3.sole : goldTrim, 1.5);
    }, {
      mat: fabricIndex.fleece
    });
    value.tongue(values, shoeTone(main, .6), {
      out: 2.5,
      thick: .9,
      mat: fabricIndex.cotton
    });
    const value5 = values[values.length - 1];
    value.laces(values, hasShoeContrast(value3.sole, main) ? value3.sole : trim, {
      bow: value5 ? value5.b.q + .75 * value.u : false,
      size: value.s.loose ? 1.18 : 1
    });
  }
};
const runnerPrimary = {
  form: runningForm,
  lean: .35,
  make(value) {
    const {
      k: value2,
      main,
      trim: mark,
      s: value3,
      last
    } = value;
    const value4 = value2.holes(6, .9, .7);
    const value5 = value.rows(value4);
    const apply = value6 => .5 * last.lip(value6) + .5 * smoothBodyFalloff(value6, 0, .07);
    value.sole({
      out: (x, y, z) => .3 + .42 * sidewallArch(y) - instepInset(x, z) * sidewallArch(y) + 1.5 * smoothBodyFalloff(x, 0, .14) * (.35 + .65 * sidewallArch(.12 + y * .7)) - .95 * smoothBodyStep(.5, .36, x) * smoothBodyFalloff(y, .5, .07)
    }, value3.sole, mark, "chevron", value6 => {
      value6.below(value7 => apply(value7) * smoothBodyStep(.62, .4, value7) + 1.3 * smoothBodyStep(.4, .62, value7), mark, .6);
      paintSoleTread(value6, () => 1, midnightTrim, 34, .4, .8);
      const items = Array.from({
        length: 9
      }, (first, second) => second * .0575);
      value6.shape([...items.map(item => [item, apply(item) + .34 * smoothBodyStep(.47, .3, item)]), ...items.slice().reverse().map(item => [item, apply(item) - .3 * smoothBodyStep(.47, .3, item)])], "#1b1226", -2.2);
      for (let index = 0; index < 5; index++) {
        value6.round(value7 => apply(value7) - .5 - index * .34, shadeColor(mark, .72), .0014 * smoothBodyStep(5, 0, index), -.7);
      }
      paintSoleRidges(value6, .56, .9, 9, () => 1.4, value7 => 2.9 + smoothBodyStep(.7, .95, value7) * .8, .02, shoeTone(value3.sole, 1), -1, .4);
      value6.round(value7 => last.lip(value7) - .7, shadeColor(value3.sole, .6), .0014, -.9);
    });
    value.upper(value6 => {
      for (const item of [-1, 1]) {
        for (let index = 0; index < 17; index++) {
          for (let index2 = 0; index2 < 5; index2++) {
            const value7 = .34 + index * .038 + index2 % 2 * .019;
            const value8 = .12 + index2 * .15;
            if (value7 < .98) {
              value6.dot(item, value7, value8, 0, mixBodyValue(.2, .46, smoothBodyStep(.4, .9, value7)), shadeColor(main, .62), -.7);
            }
          }
        }
      }
      paintUpperCreases(value6, main, .8, [14.6]);
      value6.layer([...pinPanelCorner(.02, .2), ...pinPanelCorner(.03, .56), ...pinPanelCorner(.27, .5), ...pinPanelCorner(.235, .3), ...pinPanelCorner(.42, .24), ...pinPanelCorner(.4, .1), ...pinPanelCorner(.6, .06), ...pinPanelCorner(.57, -.3), ...pinPanelCorner(.1, -.3)], mark, {
        high: 1.1
      });
      for (let index3 = 0; index3 < 5; index3++) {
        const value9 = .305 + index3 * .072;
        const value10 = .05 - index3 * .007;
        const value11 = .36 - index3 * .045;
        const value12 = .3 - index3 * .04;
        value6.layer([...pinPanelCorner(value9, value11), ...pinPanelCorner(value9 + value10, value11), ...pinPanelCorner(value9 + value10 + .03, value11 + value12), ...pinPanelCorner(value9 + .03, value11 + value12)], index3 % 2 ? mark : value3.sole, {
          high: 1.2
        });
      }
      value6.layer(mirrorHeelPanel(...pinPanelCorner(.72, -.3), [.77, .08], [.88, .2], [1, .26]).concat(pinPanelCorner(1.28, -.3)), mark, {
        on: "in",
        high: 1.3
      });
      value6.layer(mirrorToePanel([0, .62], [.06, .6], [.11, .42], ...pinPanelCorner(.15, -.3), [0, -.3]), value3.sole, {
        on: "in",
        high: 1.8,
        edge: shadeColor(value3.sole, .4)
      });
      for (let index4 = 0; index4 < 4; index4++) {
        value6.stroke([[-.1 + index4 * .01, .1 + index4 * .12], [0, .14 + index4 * .12], [.1 - index4 * .01, .1 + index4 * .12]], .0032, mark, "in");
      }
      paintToeCap(value6, .7, main, {
        high: .9,
        puff: 1.1
      });
      paintCollarBand(value6, value3.sole, 1.35, {
        high: 1.3,
        edge: shadeColor(value3.sole, .4)
      });
      paintEyeletPairs(value6, value4, shadeColor(value3.sole, .6), 1.3);
    }, {
      mat: fabricIndex.mesh
    });
    value.tongue(value5, mark, {
      out: 2.5,
      thick: .75,
      label: value3.sole,
      mark,
      mat: fabricIndex.mesh
    });
    value.laces(value5, hasShoeContrast(value3.sole, mark) ? ivoryTrim : midnightTrim, {
      wide: .85
    });
    value.loop(mark, 1.4, 1.6);
  }
};
const runnerAlternate = {
  form: alternateRunnerForm,
  lean: .35,
  make(value) {
    const {
      k: value2,
      t: value3,
      main,
      trim,
      s: value4,
      last
    } = value;
    const value5 = value2.holes(6, .9, .9);
    const value6 = value.rows(value5);
    const sewn = value.thread;
    const value7 = hasShoeContrast(value4.sole, trim) ? trim : midnightTrim;
    value.sole({
      out: (x, y, z) => .45 + .3 * sidewallArch(y) + toeFlare(x, y, .9) - instepInset(x, z) * sidewallArch(y) + .3 * smoothBodyFalloff(x, .68, .12) * (1 - y),
      lugs: .55
    }, value4.sole, value7, "lug", value10 => {
      value10.below(() => 1.9, value7, .8);
      value10.round(() => 1.9, shadeColor(value7, .45), .002);
      value10.slots(value2.gaps(), 1.3, shadeColor(value7, .35));
      for (let index = 0; index < 3; index++) {
        value10.round(value11 => mixBodyValue(3.9, 3, smoothBodyStep(0, .4, value11)) - index * .42 + .35 * Math.sin(value11 * 9 + index * .7) + .6 * smoothBodyStep(.7, 1, value11), shadeColor(value4.sole, .66), .0015, -.8);
      }
      value10.round(value11 => last.lip(value11) - .6, shadeColor(value4.sole, .5), .0014, -.9);
    });
    value.upper(value10 => {
      paintUpperCreases(value10, main, 1, [13.8, 15.4]);
      value10.layer(mirrorHeelPanel(...pinPanelCorner(.62, -.3), [.68, .16], [.78, .36], [.88, .48], ...pinPanelCorner(.94, .4), ...pinPanelCorner(1, .62)).concat(pinPanelCorner(1.38, -.3)), value7, {
        on: "in",
        high: 2,
        edge: shadeColor(value7, .4)
      });
      perforatePanel(value10, .8, .97, 5, .12, .3, 2, shadeColor(value7, .5));
      value10.layer([...pinPanelCorner(.2, -.3), ...pinPanelCorner(.22, .3), ...pinPanelCorner(.31, .44), ...pinPanelCorner(.38, .28), ...pinPanelCorner(.46, .5), ...pinPanelCorner(.54, .28), ...pinPanelCorner(.6, .34), ...pinPanelCorner(.63, -.3)], value.tone, {
        high: 1.3,
        sewn
      });
      value10.layer(mirrorToePanel([0, .6], [.07, .58], [.13, .46], ...pinPanelCorner(.19, -.3), [0, -.3]), value7, {
        on: "in",
        high: 1.8,
        sewn: shoeThreadColor(value7)
      });
      paintToeCap(value10, .66, value.tone, {
        high: 1,
        puff: 1.2,
        sewn
      });
      paintCollarBand(value10, shoeTone(main, 1.7), .8, {
        high: 1.1
      });
    }, {
      mat: fabricIndex.nylon
    });
    value3.dye(value7, 0, .3, .7, fabricIndex.rib);
    for (const item of value5) {
      for (const item2 of [-1, 1]) {
        const value8 = item2 < 0 ? item.w / 2 : 1 - item.w / 2;
        const ratio = last.length(value8) / value.u;
        const value9 = 1 - Math.min(.62, 3.1 / ratio);
        if (!(item.e[0][1] > value.over)) {
          value2.strap([value2.knot(value8, value9, .02), value2.knot(value8, mixBodyValue(value9, 1, .5), .14), value2.knot(value8, 1 - .75 / ratio, .4), value2.knot(value8, 1 - .5 / ratio, .1)], [2, 3, 3, 4][value3.detail], () => .62, .16, {
            cols: 4
          });
        }
      }
    }
    value.tongue(value6, shoeTone(main, 1.7), {
      out: 2.6,
      thick: .85,
      label: value7
    });
    value.laces(value6, hasShoeContrast(value4.sole, main) ? value4.sole : trim, {
      wide: .72,
      tip: value7
    });
    value.loop(value7, 1.5, 1.7);
  }
};
const bootSole = ({
  s: shoes,
  last,
  k: builder
}, color) => [{
  out: (x, y, z) => .5 + .18 * sidewallArch(y * .9) + toeFlare(x, y, .35) - instepInset(x, z) * .7 + .42 * smoothBodyStep(.8, .9, y) - .25 * smoothBodyFalloff(y, .72, .09),
  lugs: .5,
  arch: value => 1.15 * smoothBodyStep(.235, .275, value) * smoothBodyStep(.47, .39, value)
}, value => {
  const value2 = shadeColor(shoes.sole, .5);
  value.below(value3 => last.lip(value3) - 1.35, shadeColor(shoes.sole, .82), 0);
  value.slots(builder.gaps(), 1.75, shadeColor(shoes.sole, .35));
  value.round(() => 2.1, value2, .0016, -.9);
  value.round(value3 => last.lip(value3) - .32, color, .0095, .8);
  value.round(value3 => last.lip(value3) - .92, shadeColor(shoes.sole, .4), .003, -1.2);
  value.stitch(value3 => last.lip(value3) - .3, shadeColor(color, colorBrightness(color) > .4 ? .5 : 1.7), .006);
}];
function paintBootCreases(panel, color) {
  const shade = shadeColor(color, .48);
  for (const [item, item2, item3, item4] of [[.4, .06, .4, .05], [.49, .16, .42, .06], [.57, .1, .36, .04]]) {
    panel.fold([[item2, item + .02], [mixBodyValue(item2, item3, .35), item - item4], [mixBodyValue(item2, item3, .7), item - item4 * .6], [item3, item + .05]], 1.4, shade);
  }
}
const bootPrimary = {
  form: bootForm,
  lean: .3,
  make(value) {
    const {
      k: value2,
      t: value3,
      u: value4,
      main,
      trim,
      s: value5,
      last
    } = value;
    const values = value2.holes(8, 1, 1);
    const value6 = value.rows(values);
    const sewn = hasShoeContrast(trim, main) ? trim : value.thread;
    const [value7, value8] = bootSole(value, hasShoeContrast(value5.sole, main) ? shoeTone(value5.sole, 1.8) : trim);
    value.sole(value7, value5.sole, shadeColor(value5.sole, .8), "lug", value8);
    value.upper(value11 => {
      paintUpperCreases(value11, main, 1.6, [13.2]);
      value11.layer(value11.across(16, 2.6), value.tone, {
        on: "in",
        high: 1.5,
        sewn,
        rows: 2
      });
      value11.layer([...pinPanelCorner(.24, -.3), [.25, .14], [.31, .3], ...pinPanelCorner(.385, .5), ...pinPanelCorner(.385, 1, shoePanelRise), ...pinPanelCorner(.29, 1, shoePanelRise), ...pinPanelCorner(.285, .62), [.2, .4], ...pinPanelCorner(.1, .32), ...pinPanelCorner(.08, -.3)], value.tone, {
        high: 1.2,
        sewn,
        rows: 2
      });
      paintBootCreases(value11, main);
      value11.layer(mirrorToePanel([0, .36], [.08, .34], ...pinPanelCorner(.155, .24), ...pinPanelCorner(.17, -.3), [0, -.3]), value.tone, {
        on: "in",
        high: 1.8,
        sewn
      });
      value11.layer(mirrorToePanel(...pinPanelCorner(.035, .32), ...pinPanelCorner(.045, 1, shoePanelRise), [0, 1, shoePanelRise]).concat([[0, .32]]), shoeTone(main, 1.8), {
        on: "in",
        high: 1.8,
        sewn
      });
      paintToeCap(value11, .86, shoeTone(main, 2.2), {
        sewn,
        high: 1.6,
        puff: .9,
        dip: 0
      });
      paintCollarBand(value11, value.tone, 1.9, {
        sewn,
        high: 1.8,
        rows: 2
      });
      paintEyeletPairs(value11, values.slice(0, 5), goldTrim, 1.8);
      value11.mark(1, .17, .72, 0, (first, second) => paintShoeCrest(first, second, value.crew, 1.15, trim, 1.2));
      value11.mark(-1, .17, .72, 0, (first, second) => paintShoeCrest(first, second, value.crew, 1.15, trim, 1.2));
    }, {
      spec: .06
    });
    value3.dye(goldTrim, .7, .8, .6, fabricIndex.metal);
    if (value3.detail) {
      for (const item of values.slice(5)) {
        for (const item2 of [0, 1]) {
          const value9 = item.e[item2];
          const value10 = item2 ? 1 : -1;
          const apply = (first, second) => [value9[0] + value10 * first * value4 + value9[6] * second * value4, value9[1] + value9[7] * second * value4, value9[2] + value9[8] * second * value4];
          if (value9[1] < value.over - value4) {
            value3.g.sweep([apply(-.42, .05), apply(-.36, .3), apply(-.1, .42), apply(.2, .34), apply(.42, .62)], value11 => [mixBodyValue(.4, .3, value11) * value4, .13 * value4], 4, {
              up: [value9[6], value9[7], value9[8]]
            });
          }
        }
      }
    }
    value.tongue(value6, shoeTone(main, 1.6), {
      out: 2.6,
      thick: .7,
      mat: fabricIndex.leather,
      label: hasShoeContrast(trim, main) ? trim : value5.sole
    });
    value.laces(value6, hasShoeContrast(trim, main) ? trim : ivoryTrim, {
      wide: .72,
      tip: goldTrim
    });
    value.loop(hasShoeContrast(trim, main) ? trim : value5.sole, 1.8, 1.6);
  }
};
const bootAlternate = {
  form: bootForm,
  lean: .3,
  make(value) {
    const {
      k: value2,
      t: value3,
      u: value4,
      main,
      trim: mark,
      s: value5,
      last
    } = value;
    const value6 = value2.holes(5, .9, 7);
    const value7 = value.rows(value6);
    const sewn = hasShoeContrast(mark, main) ? mark : value.thread;
    const value8 = shadeColor(value5.sole, colorBrightness(value5.sole) > .4 ? .8 : 1.7);
    value.sole({
      out: (x, y, z) => .5 + .12 * sidewallArch(y) + toeFlare(x, y, .3) - instepInset(x, z) * .6 * sidewallArch(y) + .3 * smoothBodyStep(.84, .92, y)
    }, value5.sole, shadeColor(value5.sole, .75), "wave", value15 => {
      const apply2 = value17 => 1.75 + .5 * smoothBodyStep(.7, 1, value17);
      const edge = shadeColor(value5.sole, .45);
      value15.below(apply2, shadeColor(value5.sole, .86), 0);
      for (let index = 0; index < 28; index++) {
        const ratio = (index + .5) / 28;
        const value16 = .0155;
        value15.shape([[ratio - value16, .1], [ratio - value16 * .9, apply2(ratio) - .5], [ratio, apply2(ratio)], [ratio + value16 * .9, apply2(ratio) - .5], [ratio + value16, .1], [ratio, -.3]], shoeTone(value5.sole, index % 2 ? .5 : .8), 1.6, {
          edge
        });
      }
      value15.round(value17 => mixBodyValue(apply2(value17), last.lip(value17) - .9, .5), value8, .0085, .5);
      value15.round(value17 => last.lip(value17) - .95, edge, .0026, -1.2);
      value15.round(value17 => last.lip(value17) - .36, value8, .0095, .7);
      value15.stitch(value17 => last.lip(value17) - .34, shadeColor(value8, colorBrightness(value8) > .4 ? .5 : 1.8), .0055);
    });
    value.upper(value15 => {
      const value16 = mirrorHeelPanel([.66, .78], [.72, .5], [.82, .42], [.92, .42], [1, .43]);
      for (let index = 0; index < 25; index++) {
        const value17 = .74 + index / 24 * .52;
        const value18 = .42 + .12 * smoothBodyStep(.12, .26, Math.abs(value17 - 1));
        value15.fold([[value17, value18 - .1], [value17, value18 - .05], [value17, value18 - .005]], .9, shadeColor(main, .6), "in");
      }
      value15.layer(value16.concat([[1.3, 1, -1], [1, 1, -1], [.7, 1, -1]]), value.tone, {
        on: "in",
        high: 1.4,
        sewn,
        rows: 2
      });
      paintUpperCreases(value15, main, 1.4, [13.2]);
      value15.layer(mirrorToePanel([0, .4], [.1, .38], ...pinPanelCorner(.2, .26), ...pinPanelCorner(.23, -.3), [0, -.3]), value.tone, {
        on: "in",
        high: 1.6,
        sewn,
        rows: 2
      });
      value15.layer([...pinPanelCorner(.29, -.3), [.31, .2], ...pinPanelCorner(.36, .5), ...pinPanelCorner(.36, 1, shoePanelRise), ...pinPanelCorner(.7, 1, shoePanelRise), ...pinPanelCorner(.68, .7), [.63, .34], ...pinPanelCorner(.62, -.3)], main, {
        high: 1.3,
        sewn
      });
      paintBootCreases(value15, main);
      paintToeCap(value15, .88, shoeTone(main, 1.7), {
        sewn,
        high: 1.4,
        puff: .8,
        dip: 0
      });
      value15.layer(mirrorToePanel(...pinPanelCorner(.03, .36), ...pinPanelCorner(.036, 1, shoePanelRise), [0, 1, shoePanelRise]).concat([[0, .36]]), value.tone, {
        on: "in",
        high: 1.9,
        sewn
      });
      paintEyeletPairs(value15, value6, goldTrim, 1.3);
    }, {
      spec: .05
    });
    value.tongue(value7, shoeTone(main, 1.3), {
      out: 2.4,
      thick: .8,
      mat: fabricIndex.leather,
      label: value5.sole,
      mark
    });
    value.laces(value7, mark, {
      wide: .7,
      tip: goldTrim,
      bow: false
    });
    if (value2.above(0, value2.open - 4.9 * value4, 1).p[1] <= value.over - 1.4 * value4) {
      value3.dye(main, .08, .5, .95, fabricIndex.leather);
      value2.strap([value2.knot(0, .5, .12), value2.knot(0, .545, .62), value2.knot(0, .63, .5), value2.knot(0, .72, .66), value2.knot(0, .785, .62), value2.knot(0, .82, .12)], value3.n(5, 4), () => 1.5, .3, {
        cols: 6,
        sq: .5
      });
    }
    for (const [item, item2] of [[4.9, .6], [2, .77]]) {
      const value9 = value2.open - item * value4;
      if (value2.above(0, value9, 1).p[1] > value.over - 1.4 * value4) {
        continue;
      }
      value3.dye(mark, .1, .5, .6, fabricIndex.leather);
      value2.strap([value2.knot(0, item2 - .03, .26), value2.knot(.045, item2 - .02, .28), value2.knot(.09, item2, .32), value2.knot(.142, item2 + .04, .4), value2.above(-.9, value9, .6), value2.above(0, value9, .55), value2.above(.9, value9, .6), value2.knot(.858, item2 + .04, .42), value2.knot(.91, item2, .34), value2.knot(.955, item2 - .02, .28), value2.knot(1, item2 - .03, .26)], value3.n(12, 10), () => 1.75, .34, {
        cols: 6,
        sq: .5,
        paint: (x, y, z) => {
          fillAtlasPatch(x, y, mark);
          for (const item3 of [.2, .8]) {
            paintClothStitches(x, z, polylinePath([[0, y.h * item3], [y.w, y.h * item3]]), shoeThreadColor(mark), {
              long: .0042
            });
          }
          for (let index = 0; index < 5; index++) {
            for (const [item4, item5] of [[x, "#120c1c"], [z, reliefColor(-1.4)]]) {
              item4.fillStyle = item5;
              item4.beginPath();
              item4.arc(y.w * (.72 + index * .05), y.h * .5, .0017, 0, 7);
              item4.fill();
            }
          }
        }
      });
      const value10 = value2.knot(.875, item2 + .03, .72);
      const value11 = value2.knot(.86, item2 + .03, .72);
      const value12 = value2.knot(.875, item2 + .08, .72);
      const value13 = sampleXYZ(value15 => value11.p[value15] - value10.p[value15]);
      const value14 = sampleXYZ(value15 => value12.p[value15] - value10.p[value15]);
      const distance = Math.hypot(...value13);
      const distance2 = Math.hypot(...value14);
      const apply = (first, second) => sampleXYZ(value15 => value10.p[value15] + (value13[value15] / distance * first + value14[value15] / distance2 * second) * value4);
      value3.dye(goldTrim, .7, .8, .6, fabricIndex.metal);
      value3.g.sweep([apply(-.8, -1.2), apply(.8, -1.2), apply(.8, 1.2), apply(-.8, 1.2)], () => [.2 * value4, .16 * value4], 5, {
        up: value10.n,
        closed: true
      });
      value3.g.sweep([apply(-.8, 0), apply(.95, 0)], () => [.13 * value4, .13 * value4], 5, {
        up: value10.n,
        round: true
      });
    }
  }
};
const shoesByStyle = {
  high: [highTopPrimary, highTopAlternate, highTopThird],
  mid: [raisedMidShoe, midCutShoe],
  low: [lowCutPrimary, lowCutAlternate],
  runner: [runnerPrimary, runnerAlternate],
  boot: [bootPrimary, bootAlternate]
};

export { shoesByStyle }
