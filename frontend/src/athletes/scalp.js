// Face atlas coordinates and layered hair strokes. See issues 077.

import { reliefColor } from './seams.js'
import { beardDistance, distanceToHairline, faceTextureU, faceTextureV, hairDataForHead, hairFadeProfiles, hairRadiansPerDegree, hairlineAngleStep, hairlineHeight, paintScalpPixels, parseHairColor, scalpCoverage, tintLightHair } from './hairline.js'
import { AppearanceRandom, mixBodyValue, smoothBodyFalloff, smoothBodyStep } from './fields.js'
import { colorBrightness, shadeColor } from './atlas.js'
import { faceTextureMaxY, faceTextureMinY, faceTextureWidth } from './head.js'

class HairStrokeBatch {
  q = [];
  add(value4, value5, value6, value7, value8, value9 = 0) {
    this.q.push(value4, value5, value6, value7, value8, value9);
  }
  paint(value4, value5, value6, globalAlpha, value7 = .4) {
    for (const [item26, item27] of [[value4, value6], [value5, reliefColor(value7)]]) {
      if (!item26) {
        continue;
      }
      item26.fillStyle = item27;
      item26.globalAlpha = globalAlpha;
      const values2 = this.q;
      for (let index16 = 0; index16 < values2.length;) {
        item26.beginPath();
        for (const index17 = Math.min(values2.length, index16 + 6 * 300); index16 < index17; index16 += 6) {
          const value8 = values2[index16];
          const value9 = values2[index16 + 1];
          const value10 = values2[index16 + 2];
          const value11 = values2[index16 + 3];
          const ratio = 1 / (Math.hypot(value10, value11) || 1);
          const value12 = -value11 * ratio;
          const value13 = value10 * ratio;
          const ratio2 = values2[index16 + 4] / 2;
          const value14 = values2[index16 + 5];
          const value15 = value8 + value10 * .5 + value12 * value14;
          const value16 = value9 + value11 * .5 + value13 * value14;
          item26.moveTo(value8 + value12 * ratio2, value9 + value13 * ratio2);
          item26.quadraticCurveTo(value15 + value12 * ratio2 * .7, value16 + value13 * ratio2 * .7, value8 + value10, value9 + value11);
          item26.quadraticCurveTo(value15 - value12 * ratio2 * .7, value16 - value13 * ratio2 * .7, value8 - value12 * ratio2, value9 - value13 * ratio2);
        }
        item26.fill();
      }
      item26.globalAlpha = 1;
    }
  }
}
const pulledBackStyles = new Set(["ponytail", "high_pony", "bun", "topknot", "space_buns", "puffs", "braids_long", "locs_up", "cornrows"]);
const looseHairStyles = new Set(["afro", "curly", "long", "bob", "shag", "spikes", "locs_long", "braids_long", "twists", "mullet"]);
function* paintScalpAndBeard(colorCtx, patch, athlete, head, reliefCtx) {
  const {
    hair,
    facialHair,
    skin
  } = athlete.look;
  const toU = faceTextureU;
  const toV = faceTextureV;
  const data = hairDataForHead(head);
  const random = new AppearanceRandom(athlete.id.length * 7 + athlete.id.charCodeAt(0));
  const highDetail = patch.k > 17;
  if (facialHair !== "none") {
    paintFacialHair(colorCtx, patch, reliefCtx, highDetail, athlete, head, random);
    yield;
  }
  if (hair.style === "bald") {
    const hairColor = parseHairColor(shadeColor(hair.color, .96));
    paintScalpPixels(colorCtx, patch, (x, y, z) => {
      z[0] = hairColor[0];
      z[1] = hairColor[1];
      z[2] = hairColor[2];
      z[3] = scalpCoverage("bald", x, y, y - hairlineHeight(head, x));
    });
    return;
  }
  const hairColor2 = parseHairColor(shadeColor(hair.color, .96));
  const value = data.y;
  const apply = value29 => [toU(value29 * hairlineAngleStep), toV(value[value29])];
  const value2 = hair.tips && (hair.style === "fade" || hair.style === "buzz") ? hair.tips : hair.color;
  const hairColor3 = parseHairColor(shadeColor(value2, .96));
  const apply2 = (first, second) => smoothBodyStep(-1.1, -.3, second - hairFadeProfiles.fade.top.at(Math.abs(first)));
  if (looseHairStyles.has(hair.style)) {
    const hairColor4 = parseHairColor(shadeColor(skin, .55, "#3a1230"));
    paintScalpPixels(colorCtx, patch, (x, y, z) => {
      z[0] = hairColor4[0];
      z[1] = hairColor4[1];
      z[2] = hairColor4[2];
      z[3] = Math.abs(x) < 1.25 ? .42 * smoothBodyStep(-1.7, -.1, y - hairlineHeight(head, x)) : 0;
    });
  }
  colorCtx.save();
  if (data.sharp) {
    const apply3 = (first, second) => {
      colorCtx.beginPath();
      for (let index5 = first; index5 <= second; index5++) {
        colorCtx.lineTo(toU(Math.abs(index5) * hairlineAngleStep * Math.sign(index5 || 1)), toV(value[Math.abs(index5)]));
      }
    };
    apply3(-56, 56);
    colorCtx.strokeStyle = shadeColor(skin, 1.18);
    colorCtx.globalAlpha = .3;
    colorCtx.lineWidth = .3;
    colorCtx.lineJoin = colorCtx.lineCap = "round";
    colorCtx.stroke();
    colorCtx.globalAlpha = 1;
    apply3(-112, 112);
    const value3 = faceTextureMaxY - faceTextureMinY + 1;
    const value4 = toU(112 * hairlineAngleStep);
    for (const [item, item2] of [[value4, value3], [faceTextureWidth + 1, value3], [faceTextureWidth + 1, -2], [-1, -2], [-1, value3], [faceTextureWidth - value4, value3]]) {
      colorCtx.lineTo(item, item2);
    }
    colorCtx.closePath();
    colorCtx.clip();
  }
  paintScalpPixels(colorCtx, patch, (x, y, z) => {
    const value29 = value2 === hair.color ? 0 : apply2(x, y);
    for (let index5 = 0; index5 < 3; index5++) {
      z[index5] = mixBodyValue(hairColor2[index5], hairColor3[index5], value29);
    }
    const value30 = y - hairlineHeight(head, x);
    const value31 = Math.abs(value30) > 5 ? value30 : distanceToHairline(head, x, y);
    z[3] = scalpCoverage(hair.style, x, y, data.sharp && Math.abs(x) < 1.5 ? value31 + .5 : value31);
  });
  colorCtx.restore();
  if (!highDetail) {
    return;
  }
  yield;
  const hairStrokeBatch = new HairStrokeBatch();
  const hairStrokeBatch2 = new HairStrokeBatch();
  const value5 = pulledBackStyles.has(hair.style);
  const value6 = hairFadeProfiles[hair.style] ? .55 : 1;
  for (const item3 of [1, -1]) {
    let result = 0;
    let result2 = .1;
    for (let index = 0; index < 240; index++) {
      const [value7, value8] = apply(index);
      const [value9, value10] = apply(index + 1);
      const distance = Math.hypot(value9 - value7, value10 - value8);
      const ratio = index * hairlineAngleStep / hairRadiansPerDegree;
      const ratio2 = (value9 - value7) / distance;
      const ratio3 = (value10 - value8) / distance;
      result += distance;
      if (result < result2) {
        continue;
      }
      const value11 = data.sharp && ratio < 84;
      const value12 = smoothBodyStep(116, 140, ratio);
      const value13 = smoothBodyFalloff(ratio, 97, 18);
      const value14 = smoothBodyStep(38, 50, ratio) * (1 - value12);
      result2 = result + random.range(.13, .3);
      if (value11) {
        continue;
      }
      const ratio32 = ratio3;
      const value15 = -ratio2;
      const value16 = Math.pow(random.next(), 1.6) * mixBodyValue(.62, 1.05, value12) * (1 - .75 * value13) * value6 + .06;
      const value17 = random.range(-.3, .3) * (1 - value14);
      const value18 = random.range(.25, .6);
      const value19 = value7 + ratio32 * value18;
      const value20 = value8 + value15 * value18;
      const hairFadeProfile = hairFadeProfiles[hair.style];
      if (!((hairFadeProfile ? scalpCoverage(hair.style, index * hairlineAngleStep, faceTextureMaxY - value20, 1) : 1) < .2 || hairFadeProfile && value13 > .15)) {
        hairStrokeBatch.add(toU(0) + item3 * (value19 - toU(0)), value20, item3 * (-ratio32 * (value18 + value16) + value17 * .5), -value15 * (value18 + value16) + value14 * .34, random.range(.12, .24) * (hairFadeProfile ? .6 : 1));
        if (value5 && random.next() < .34 * (smoothBodyFalloff(ratio, 50, 16) + .9 * value12)) {
          hairStrokeBatch2.add(toU(0) + item3 * value7, value8, item3 * random.range(-.7, .35), random.range(.9, 1.9), .075, random.range(-.35, .35));
        }
      }
    }
    if (hair.laid) {
      for (const [item4, item5, item6] of [[22, 2, .75], [37, 2, 1], [48, 1.4, 1.5]]) {
        for (let index2 = 0; index2 < 5; index2++) {
          const value21 = item4 * hairRadiansPerDegree * 8.28;
          const value22 = toV(hairlineHeight(head, item4 * hairRadiansPerDegree)) - .35 + index2 * .05;
          hairStrokeBatch2.add(toU(0) + item3 * (value21 - index2 * .1), value22, item3 * (item5 - index2 * .12), item6 * .55 - index2 * .1, .13, item3 * (item6 - index2 * .12));
        }
      }
    }
  }
  hairStrokeBatch.paint(colorCtx, reliefCtx, shadeColor(hair.color, .93), .95, .35);
  hairStrokeBatch2.paint(colorCtx, reliefCtx, shadeColor(hair.color, .93), .9, .4);
  if (hairFadeProfiles[hair.style] && hair.style !== "cornrows") {
    const items = [hair.color, value2].map(item14 => ({
      q: item14,
      nap: new HairStrokeBatch(),
      glint: new HairStrokeBatch()
    }));
    const value23 = hair.style === "buzz" || hair.style === "mohawk" || hair.style === "frohawk";
    for (let index3 = 6.2; index3 < (value23 ? 23 : 17.4); index3 += .34) {
      for (let index4 = -25.9 + random.next() * .4; index4 < 26; index4 += .42) {
        const value24 = index3 + random.range(-.16, .16);
        const value25 = index4 + random.range(-.18, .18);
        const ratio4 = value25 / 8.28;
        if (value24 - hairlineHeight(head, ratio4) < .12 || Math.abs(ratio4) > .8 && Math.abs(ratio4) < 1.62 && distanceToHairline(head, ratio4, value24) < .14) {
          continue;
        }
        const value26 = scalpCoverage(hair.style, ratio4, value24, 2);
        if (value26 < .06 || random.next() > .35 + value26) {
          continue;
        }
        const value27 = mixBodyValue(.16, .46, value26);
        const value28 = .32 * Math.sin(ratio4) + random.range(-.18, .18);
        items[apply2(ratio4, value24) > .5 ? 1 : 0][random.next() < .7 ? "nap" : "glint"].add(value25 + faceTextureWidth / 2, toV(value24), -value28 * value27, value27, mixBodyValue(.05, .085, value26));
      }
    }
    for (const {
      q: item7,
      nap,
      glint
    } of items) {
      nap.paint(colorCtx, reliefCtx, shadeColor(item7, .8), .62, .32);
      glint.paint(colorCtx, reliefCtx, shadeColor(item7, colorBrightness(item7) < .25 ? 1.2 : 1.12), .4, .42);
    }
  }
  for (const item8 of data.shave) {
    for (const [item9, item10, item11] of [[colorCtx, shadeColor(skin, 1.05), .36], [reliefCtx, reliefColor(-.7), .34]]) {
      item9.strokeStyle = item10;
      item9.lineWidth = item11;
      item9.lineCap = "round";
      item9.lineJoin = "miter";
      item9.beginPath();
      for (const [item12, item13] of item8) {
        item9.lineTo(toU(item12 * hairRadiansPerDegree), toV(item13));
      }
      item9.stroke();
    }
  }
}
function paintFacialHair(colorCtx, patch, reliefCtx, highDetail, athlete, head, random) {
  const {
    hair,
    facialHair,
    skin
  } = athlete.look;
  const stubble = facialHair === "stubble";
  const chinstrap = facialHair === "chinstrap";
  const hairColor = parseHairColor(stubble ? shadeColor(shadeColor(hair.color, .72, "#2b2a44"), .9, skin) : shadeColor(shadeColor(tintLightHair(hair.color), .93), mixBodyValue(1, .7, smoothBodyStep(.25, .5, colorBrightness(hair.color))), skin));
  const faceTextureU2 = faceTextureU;
  const faceTextureV2 = faceTextureV;
  paintScalpPixels(colorCtx, patch, (x, y, z) => {
    const value12 = Math.abs(x);
    const value13 = beardDistance(facialHair, head, Math.sin(value12) * 9, y, value12);
    z[0] = hairColor[0];
    z[1] = hairColor[1];
    z[2] = hairColor[2];
    z[3] = stubble ? .4 * smoothBodyStep(.6, -.9, value13) : chinstrap ? .95 * smoothBodyStep(.12, -.2, value13) : .9 * smoothBodyStep(.3, -.45, value13);
  });
  if (!highDetail) {
    return;
  }
  const hairStrokeBatch = new HairStrokeBatch();
  const value = head.mouth.y;
  const value2 = chinstrap ? .1 : stubble ? .5 : .85;
  for (let index = -2.6; index < 12.4; index += stubble ? .3 : .26) {
    for (let index2 = .12; index2 < 13.4; index2 += stubble ? .33 : .27) {
      for (const item of [1, -1]) {
        const value3 = index + random.range(-.13, .13);
        const value4 = index2 + random.range(-.13, .13);
        const ratio = value4 / 8.28;
        const value5 = Math.sin(ratio) * 9;
        const value6 = beardDistance(facialHair, head, value5, value3, ratio);
        const value7 = random.next();
        if (value6 > value2 * value7 * value7 || !stubble && value6 < -.75 || Math.hypot(value5 / (head.mouth.w + .45), (value3 - value) / .95) < 1) {
          continue;
        }
        const value8 = smoothBodyStep(value + .4, value + .9, value3) * smoothBodyStep(head.mouth.w + 1.2, head.mouth.w, value5);
        const value9 = stubble ? random.range(.16, .3) : random.range(.3, .62) * smoothBodyStep(value2 + .2, -.3, value6) + .1;
        const value10 = mixBodyValue(.3, .75, value8) * value9;
        const value11 = mixBodyValue(1, .7, value8) * value9;
        hairStrokeBatch.add(faceTextureU2(item * ratio), faceTextureV2(value3), item * value10, value11, stubble ? .085 : .1);
      }
    }
  }
  hairStrokeBatch.paint(colorCtx, reliefCtx, shadeColor(hair.color, stubble ? .55 : .86), stubble ? .62 : .9, stubble ? .3 : .4);
}

export { paintScalpAndBeard }
