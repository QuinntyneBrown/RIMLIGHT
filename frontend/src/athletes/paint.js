// Appearance textures, model generator and cache. See issues 079, 076.

import { featuresHelper11, featuresHelper12, featuresHelper13, featuresHelper14, featuresHelper91, featuresHelper97 } from './features.js'
import { skeletonHelper14, skeletonLimit10, skeletonLimit8, skeletonTable3 } from './skeleton.js'
import { AppearanceRandom, colorBrightness, findSurfaceDistanceAlongRay, proportionsHelper1, proportionsHelper24, proportionsHelper25, proportionsHelper27, proportionsHelper3, proportionsHelper4, proportionsHelper5, proportionsHelper6, proportionsHelper7, shadeColor } from './proportions.js'
import { facesHelper3 } from './faces.js'
import { Color } from 'three'

function paintFace(ctx, scale, athlete, head, detail) {
  const {
    skin,
    face
  } = athlete.look;
  const fem = head.fem;
  const featuresHelper112 = featuresHelper11;
  const featuresHelper122 = featuresHelper12;
  const apply = (first, second) => [featuresHelper112(skeletonHelper14(first, head.z(first, second))), featuresHelper122(second)];
  const matches = colorBrightness(skin) < .32;
  const ruddy = head.D.ruddy;
  const fresh = head.D.fresh;
  proportionsHelper1(ctx, scale, skin);
  const value = featuresHelper14(skin);
  const value2 = featuresHelper14(shadeColor(skin, matches ? 1.12 : .86, matches ? "#c4552e" : "#c23a22"));
  const value3 = featuresHelper14(shadeColor(skin, .86, "#3b2a55"));
  const value4 = featuresHelper14(shadeColor(skin, 1.08));
  const items = featuresHelper14("#e2412c").map((item8, index7) => proportionsHelper5(value[index7], item8, .52));
  featuresHelper13(ctx, scale, (x, y, z) => {
    const value15 = Math.abs(x);
    const value16 = Math.sin(value15) * 9;
    z[0] = value[0];
    z[1] = value[1];
    z[2] = value[2];
    z[3] = 1;
    const apply6 = (first, second) => {
      for (let index7 = 0; index7 < 3; index7++) {
        z[index7] += (first[index7] - z[index7]) * second;
      }
    };
    if (value15 < 1.5) {
      apply6(value4, .3 * proportionsHelper7(y, 16, 3.5) * (1 - proportionsHelper6(.5, 1, value15)));
      apply6(value2, (.2 + .42 * ruddy) * Math.exp(-(((value16 - 5.4) / 2.6) ** 2 + ((y - 8.3) / 2.1) ** 2)));
      apply6(value2, (.22 + .6 * ruddy) * Math.exp(-((value16 / (head.nose[2] + .2)) ** 2 + ((y - head.nose[0]) / 1.25) ** 2)));
      if (ruddy > 1) {
        for (const item8 of [Math.exp(-((value16 / (head.nose[2] + .1)) ** 2 + ((y - head.nose[0] - .2) / 1.35) ** 2)), .6 * Math.exp(-(((value16 - 5.2) / 1.9) ** 2 + ((y - 8.6) / 1.5) ** 2))]) {
          apply6(items, item8 * Math.min(1, ruddy - .9));
        }
      }
      apply6(value3, .2 * (1 - proportionsHelper6(1.5, 5, y)) * (1 - fem * .6) * (1 - .5 * fresh));
      apply6(value3, .34 * (1 - .7 * fresh) * Math.exp(-(((value16 - head.eye.x + .7) / 2.2) ** 2 + ((y - head.eye.y - 1.2) / 1.15) ** 2)));
      apply6(value3, (.12 * (1 - fresh) + .3 * proportionsHelper4(head.D.bag)) * Math.exp(-(((value16 - head.eye.x + .4) / 1.6) ** 2 + ((y - head.eye.y + 1.25) / .6) ** 2)));
    }
  });
  const appearanceRandom = new AppearanceRandom(athlete.id.length * 7 + athlete.id.charCodeAt(0));
  if (face.freckles) {
    ctx.fillStyle = shadeColor(skin, .62, "#8a3a16");
    for (let index = 0; index < 74; index++) {
      const value5 = appearanceRandom.range(-6.4, 6.4);
      const value6 = 9 + appearanceRandom.range(-1.5, 1.9) - Math.abs(value5) * .12;
      const value7 = proportionsHelper7(Math.abs(value5), 3.4, 3.6) + .35;
      if (appearanceRandom.next() > value7) {
        continue;
      }
      const [value8, value9] = apply(value5, value6);
      const value10 = appearanceRandom.range(.07, .14);
      ctx.globalAlpha = appearanceRandom.range(.35, .7);
      ctx.beginPath();
      ctx.ellipse(value8, value9, value10, value10 * .85, 0, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.lineCap = "round";
  const apply2 = (items5, y, fillStyle, globalAlpha) => {
    ctx.fillStyle = fillStyle;
    ctx.globalAlpha = globalAlpha;
    const values = items5.map(([item9, item10]) => apply(item9, item10));
    const length = values.length;
    const items6 = [];
    const items7 = [];
    for (let index7 = 0; index7 < length; index7++) {
      const value15 = values[Math.max(0, index7 - 1)];
      const value16 = values[Math.min(length - 1, index7 + 1)];
      const value17 = Math.hypot(value16[0] - value15[0], value16[1] - value15[1]) || 1;
      const ratio2 = index7 / (length - 1);
      const value18 = y * .5 * Math.pow(Math.sin(Math.PI * proportionsHelper3(.06 + ratio2 * .9, 0, 1)), .7);
      items6.push([values[index7][0] - (value16[1] - value15[1]) / value17 * value18, values[index7][1] + (value16[0] - value15[0]) / value17 * value18]);
      items7.push([values[index7][0] + (value16[1] - value15[1]) / value17 * value18, values[index7][1] - (value16[0] - value15[0]) / value17 * value18]);
    }
    ctx.beginPath();
    for (const item8 of [...items6, ...items7.reverse()]) {
      ctx.lineTo(item8[0], item8[1]);
    }
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  };
  const apply3 = (value15, value16, value17, value18, value19, value20 = 7) => {
    const items5 = [];
    const distance = Math.hypot(value17 - value15, value18 - value16);
    for (let index7 = 0; index7 <= value20; index7++) {
      const ratio2 = index7 / value20;
      const value21 = 4 * ratio2 * (1 - ratio2) * value19;
      items5.push([proportionsHelper5(value15, value17, ratio2) - (value18 - value16) / distance * value21, proportionsHelper5(value16, value18, ratio2) + (value17 - value15) / distance * value21]);
    }
    return items5;
  };
  for (const [item, item2, item3] of facesHelper3(athlete)) {
    const [value11, value12] = apply(item, item2);
    ctx.fillStyle = shadeColor(skin, .36, "#2a120c");
    ctx.beginPath();
    ctx.ellipse(value11, value12, item3, item3 * .92, 0, 0, 7);
    ctx.fill();
    proportionsHelper27(detail, scale, drawing => {
      drawing.moveTo(value11 - .02, value12);
      drawing.lineTo(value11 + .02, value12);
    }, item3 * 2, .8);
  }
  if (face.scar) {
    const options2 = {
      brow: apply3(4.35, 15.5, 3.75, 12.7, .12),
      cheek: apply3(3.7, 9.3, 5.9, 7, -.3),
      chin: apply3(.6, 2.7, 1.5, .9, .18),
      nose: apply3(-1.4, 10.4, 1.5, 9.7, .1)
    };
    apply2(options2[face.scar], .5, shadeColor(skin, .7, "#7a2f35"), .75);
    apply2(options2[face.scar], .24, shadeColor(skin, 1.34, "#ffe9dc"), .95);
    proportionsHelper27(detail, scale, proportionsHelper24(options2[face.scar].map(([item8, item9]) => apply(item8, item9))), .36, 1.1);
  }
  if (face.paint) {
    const {
      style,
      color
    } = face.paint;
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.globalAlpha = .94;
    const apply4 = value15 => {
      ctx.beginPath();
      for (const [item8, item9] of value15) {
        const value16 = apply(item8, item9);
        ctx.lineTo(value16[0], value16[1]);
      }
      ctx.closePath();
      ctx.fill();
    };
    const apply5 = (x, y, z) => {
      const [value15, value16] = apply(x, y);
      ctx.beginPath();
      ctx.arc(value15, value16, z, 0, 7);
      ctx.fill();
    };
    switch (style) {
      case "stripe":
        {
          const items2 = [];
          const items3 = [];
          for (let index2 = 0; index2 <= 26; index2++) {
            const value13 = proportionsHelper5(-5.2, 5.2, index2 / 26);
            const ratio = Math.abs(value13) / 5.2;
            items2.push([value13, 9.75 - .25 * ratio + .09 * Math.sin(value13 * 7)]);
            items3.push([value13, 8.25 + .2 * ratio + .12 * Math.sin(value13 * 9 + 1)]);
          }
          apply4([...items2, ...items3.reverse()]);
          break;
        }
      case "cheeks":
        for (const item4 of [1, -1]) {
          for (const item5 of [0, 1.25]) {
            apply4([[item4 * 3.1, 9.4 - item5], [item4 * 5.9, 9.9 - item5], [item4 * 5.7, 9.2 - item5], [item4 * 3.3, 8.7 - item5]]);
          }
        }
        break;
      case "half":
        {
          const items4 = [];
          for (let index3 = 0; index3 <= 20; index3++) {
            items4.push([.12 * Math.sin(index3 * 1.7), proportionsHelper5(18.6, 5.9, index3 / 20)]);
          }
          for (let index4 = 0; index4 <= 12; index4++) {
            items4.push([proportionsHelper5(.4, 7.2, index4 / 12), proportionsHelper5(5.9, 8, index4 / 12)]);
          }
          items4.push([7.4, 13], [7, 16]);
          apply4(items4);
          break;
        }
      case "dots":
        for (const item6 of [1, -1]) {
          for (let index5 = 0; index5 < 4; index5++) {
            apply5(item6 * (2.7 + index5 * 1), 9.35 + .05 * index5 * index5, .33 - index5 * .03);
          }
          for (let index6 = 0; index6 < 3; index6++) {
            apply5(item6 * (3.3 + index6 * .95), 8.3 + .07 * index6 * index6, .23 - index6 * .02);
          }
        }
        apply5(0, 15.6, .36);
        apply5(0, 16.7, .27);
        apply5(0, 17.6, .2);
        break;
      case "bolt":
        apply4([[3.7, 10], [5, 9.9], [4.5, 8.5], [5.5, 8.5], [3.7, 5.7], [4, 7.6], [3, 7.7]]);
        break;
    }
    ctx.globalAlpha = 1;
  }
  const radialGradient = ctx.createRadialGradient(featuresHelper112(1.66), featuresHelper122(9.5), .3, featuresHelper112(1.66), featuresHelper122(9.5), 3);
  const value14 = featuresHelper14(shadeColor(skin, .5, "#5a1c24"));
  radialGradient.addColorStop(0, `rgba(${value14},0.6)`);
  radialGradient.addColorStop(1, `rgba(${value14},0)`);
  for (const item7 of [0, 1]) {
    ctx.save();
    if (item7) {
      ctx.translate(skeletonLimit8, 0);
      ctx.scale(-1, 1);
    }
    ctx.fillStyle = radialGradient;
    ctx.fillRect(featuresHelper112(1.66) - 4, featuresHelper122(9.5) - 4, 8, 8);
    ctx.restore();
  }
}
function paintSkinDetails(x, y, z, w) {
  const {
    skin
  } = z.look;
  const matches = colorBrightness(skin) < .32;
  const apply = items => items.map(([item, item2]) => [item + skeletonTable3[0], skeletonLimit10 - (item2 + skeletonTable3[1])]);
  proportionsHelper1(x, y, shadeColor(skin, matches ? 1.03 : .98, matches ? "#c4552e" : "#d8452e"));
  const value = shadeColor(skin, .4, "#3a1020");
  const value2 = shadeColor(skin, .68, matches ? "#7a2417" : "#b23a2a");
  const apply2 = (fillStyle, globalAlpha, z2) => {
    x.fillStyle = fillStyle;
    x.globalAlpha = globalAlpha;
    x.beginPath();
    proportionsHelper25([...apply(z2), apply(z2)[0]])(x);
    x.fill();
    x.globalAlpha = 1;
  };
  apply2(value2, .85, [[-.55, 1.55], [-.2, 2.15], [.55, 2.4], [1.15, 2], [1.42, 1.2], [1.4, .4], [1.12, -.45], [.98, -.2], [1.12, .6], [1.02, 1.3], [.5, 1.75], [-.1, 1.6]]);
  apply2(value, .9, [[-.62, .65], [-.1, .95], [.5, .7], [.72, .1], [.55, -.65], [.1, -1.15], [-.3, -.95], [-.5, -.35], [-.75, .05]]);
  apply2(value2, .6, [[-.35, 1.25], [.15, 1.45], [.4, 1.15], [0, 1.02]]);
  x.strokeStyle = value;
  x.lineCap = "round";
  const apply3 = (lineWidth, globalAlpha, z2) => {
    x.lineWidth = lineWidth;
    x.globalAlpha = globalAlpha;
    x.beginPath();
    proportionsHelper25(apply(z2))(x);
    x.stroke();
    x.globalAlpha = 1;
  };
  apply3(.1, .8, [[-.75, .95], [-.6, 1.7], [0, 2.3], [.7, 2.45], [1.25, 2], [1.5, 1.1], [1.42, .2]]);
  apply3(.07, .5, [[.62, -1.05], [.3, -1.45], [-.15, -1.35]]);
  apply3(.17, .9, [[-.93, 1.1], [-.83, 1.88], [-.3, 2.66], [.6, 2.95], [1.43, 2.56], [1.87, 1.64], [1.89, .5]]);
  proportionsHelper27(w, y, proportionsHelper24(apply([[.75, 1.1], [.92, .3], [.72, -.6]])), .5, 1.2);
}
const patternedFabrics = ["sea", "desert", "fire", "vine", "circuit"];
function clothingPattern(first, second) {
  for (const {
    pattern
  } of [first.look.top, first.look.bottom]) {
    switch (pattern) {
      case "waves":
      case "hoops":
        return "sea";
      case "flames":
      case "checker":
        return "fire";
      case "leaves":
      case "camo":
        return "vine";
      case "bolts":
      case "grid":
      case "tiles":
        return "circuit";
      case "rays":
      case "zigzag":
        return "desert";
    }
  }
  return patternedFabrics[second % patternedFabrics.length];
}
function inkContrast(first, second) {
  const value = Math.abs(colorBrightness(first) - colorBrightness(second)) > .13 ? first : shadeColor(second, colorBrightness(second) > .25 ? .4 : 1.5);
  return `#${new Color(value).lerp(new Color(second), .13).getHexString()}`;
}
const markStrokeWidth = 1.35;
const markLine = (x, y, z) => featuresHelper91(x, y, z * markStrokeWidth, .25);
const sampleMarkPath = (first, callback) => Array.from({
  length: first + 1
}, (first2, second) => callback(second / first));
function wrapStripe(x, y, z, w) {
  x.fillRect(-.01, z - w * markStrokeWidth / 2, y.w + .02, w * markStrokeWidth);
}
function repeatStripe(drawing, value, value2, value3, value4) {
  const ratio = value.w / value4;
  for (let index = 0; index < value4; index++) {
    drawing.beginPath();
    drawing.moveTo(index * ratio, value2);
    drawing.lineTo((index + 1) * ratio, value2);
    drawing.lineTo((index + .5) * ratio, value2 + value3);
    drawing.fill();
  }
}
function paintTattoo(drawing, value, value2, value3, value4, value5, value6, value7) {
  const skin = value2.look.skin;
  const value8 = inkContrast(value3, skin);
  const appearanceRandom = new AppearanceRandom(value4 + 5);
  const value9 = value.w;
  const ratio = value9 / 2;
  const value10 = value5 + value6;
  const value11 = value10 + value7;
  switch (proportionsHelper1(drawing, value, skin), drawing.fillStyle = drawing.strokeStyle = value8, drawing.lineCap = drawing.lineJoin = "round", clothingPattern(value2, value4)) {
    case "sea":
      {
        const value12 = value5 + value6 * .3;
        drawing.lineWidth = .0032 * markStrokeWidth;
        drawing.beginPath();
        drawing.arc(ratio, value12, .019, 0, 7);
        drawing.fill();
        for (let index = 0; index < 14; index++) {
          const value13 = index / 14 * Math.PI * 2;
          const value14 = index % 2 ? .037 : .031;
          markLine(drawing, sampleMarkPath(4, value33 => [ratio + Math.cos(value13) * (.024 + (value14 - .024) * value33), value12 + Math.sin(value13) * (.024 + (value14 - .024) * value33)]), .0046);
        }
        const apply = (value33, value34, value35, value36, value37) => {
          const apply3 = value38 => value38 / 60 * Math.PI * 2 * value35 + value36;
          const apply4 = value38 => Array.from({
            length: 61
          }, (first, second) => [second / 60 * value9, value33 + value34 * Math.sin(apply3(second)) + value38 * value37 * markStrokeWidth * (.52 - .3 * Math.sin(apply3(second)))]);
          drawing.beginPath();
          [...apply4(-1), ...apply4(1).reverse()].forEach(([item10, item11], index13) => index13 ? drawing.lineTo(item10, item11) : drawing.moveTo(item10, item11));
          drawing.fill();
        };
        for (let index2 = 0; index2 < 4; index2++) {
          apply(value5 + value6 * (.62 + index2 * .085), .0075, 4, index2 * 1.2, .0052 - index2 * 8e-4);
        }
        for (let index3 = 0; index3 < 3; index3++) {
          apply(value10 + value7 * (.3 + index3 * .1), .007, 3, index3 * 1.3, .005);
        }
        for (let index4 = 0; index4 < 4; index4++) {
          const value15 = (index4 + .4) * (value9 / 4);
          const value16 = value5 + value6 * .565;
          markLine(drawing, sampleMarkPath(12, value33 => {
            const value34 = 2.6 - value33 * 5.2;
            const value35 = .0125 * (1 - value33 * .72);
            return [value15 + Math.cos(value34) * value35, value16 - Math.sin(value34) * value35];
          }), .0055);
        }
        wrapStripe(drawing, value, value11 - .034, .0045);
        repeatStripe(drawing, value, value11 - .028, .011, 14);
        break;
      }
    case "desert":
      {
        const value17 = value5 + value6 * .42;
        for (let index5 = 0; index5 < 11; index5++) {
          const value18 = Math.PI + index5 / 10 * Math.PI;
          const value19 = index5 % 2 ? .047 : .039;
          markLine(drawing, sampleMarkPath(4, value33 => [ratio + Math.cos(value18) * (.026 + (value19 - .026) * value33), value17 + Math.sin(value18) * (.026 + (value19 - .026) * value33)]), .005);
        }
        drawing.beginPath();
        drawing.arc(ratio, value17, .021, Math.PI, 0);
        drawing.fill();
        drawing.beginPath();
        drawing.moveTo(ratio - .075, value17 + .036);
        drawing.lineTo(ratio - .062, value17 + .008);
        drawing.lineTo(ratio - .034, value17 + .008);
        drawing.lineTo(ratio - .026, value17 + .022);
        drawing.lineTo(ratio + .012, value17 + .022);
        drawing.lineTo(ratio + .022, value17 + .002);
        drawing.lineTo(ratio + .055, value17 + .002);
        drawing.lineTo(ratio + .072, value17 + .036);
        drawing.fill();
        drawing.lineWidth = .0032 * markStrokeWidth;
        for (let index6 = 1; index6 < 4; index6++) {
          drawing.beginPath();
          drawing.moveTo(ratio - .075 + index6 * .012, value17 + .036 + index6 * .0085);
          drawing.lineTo(ratio + .075 - index6 * .012, value17 + .036 + index6 * .0085);
          drawing.stroke();
        }
        for (const [item, item2, item3] of [[-.052, -.045, .009], [.05, -.052, .0075], [.066, -.02, .0055], [-.068, -.012, .0055]]) {
          starPath(drawing, ratio + item, value17 + item2, item3);
        }
        wrapStripe(drawing, value, value10 + value7 * .2, .0055);
        repeatStripe(drawing, value, value10 + value7 * .2 + .006, .014, 10);
        const value20 = value10 + value7 * .4;
        const value21 = value11 - .03;
        drawing.lineWidth = .0036 * markStrokeWidth;
        drawing.beginPath();
        drawing.moveTo(ratio, value20);
        drawing.lineTo(ratio, value21);
        drawing.stroke();
        drawing.beginPath();
        drawing.moveTo(ratio - .011, value21 - .012);
        drawing.lineTo(ratio, value21 + .01);
        drawing.lineTo(ratio + .011, value21 - .012);
        drawing.fill();
        for (let index7 = 0; index7 < 4; index7++) {
          for (const item4 of [-1, 1]) {
            markLine(drawing, [[ratio, value20 + .012 + index7 * .008], [ratio + item4 * .007, value20 + .006 + index7 * .008], [ratio + item4 * .013, value20 - .003 + index7 * .008]], .0038);
          }
        }
        break;
      }
    case "fire":
      {
        for (const [item5, item6, item7, item8] of [[value11 - .02, value10 + value7 * .18, 5, 1], [value10 - .035, value5 + value6 * .22, 4, 1.15]]) {
          for (let index8 = 0; index8 < item7; index8++) {
            const value22 = (index8 + .5) * (value9 / item7);
            const value23 = (item5 - item6) * (index8 % 2 ? .72 : 1);
            const value24 = .017 * item8;
            drawing.beginPath();
            drawing.moveTo(value22, item5);
            drawing.bezierCurveTo(value22 - value24 * 1.5, item5 - value23 * .1, value22 - value24 * 1.2, item5 - value23 * .45, value22 - value24 * .2, item5 - value23 * .62);
            drawing.quadraticCurveTo(value22 + value24 * .35, item5 - value23 * .78, value22 + value24 * .1, item5 - value23);
            drawing.bezierCurveTo(value22 + value24 * 1.5, item5 - value23 * .72, value22 + value24 * .6, item5 - value23 * .5, value22 + value24 * 1.15, item5 - value23 * .38);
            drawing.bezierCurveTo(value22 + value24 * 1.6, item5 - value23 * .2, value22 + value24 * 1.1, item5 - value23 * .03, value22, item5);
            drawing.fill();
            drawing.fillStyle = skin;
            drawing.beginPath();
            drawing.moveTo(value22, item5 - .004);
            drawing.bezierCurveTo(value22 - value24 * .8, item5 - value23 * .12, value22 - value24 * .5, item5 - value23 * .3, value22 + value24 * .1, item5 - value23 * .46);
            drawing.bezierCurveTo(value22 + value24 * .3, item5 - value23 * .3, value22 + value24 * .9, item5 - value23 * .16, value22, item5 - .004);
            drawing.fill();
            drawing.fillStyle = value8;
          }
          wrapStripe(drawing, value, item5 + .003, .0055);
        }
        for (let index9 = 0; index9 < 4; index9++) {
          const value25 = (index9 + .5) * (value9 / 4) + .006;
          const value26 = index9 % 2 ? .8 : 1;
          const value27 = value10 - .035 - (value10 - .035 - value5 - value6 * .22) * (index9 % 2 ? .72 : 1) - .012;
          drawing.beginPath();
          drawing.moveTo(value25 + .002, value27 - .021 * value26);
          drawing.quadraticCurveTo(value25 + .0085 * value26, value27 - .006 * value26, value25, value27);
          drawing.quadraticCurveTo(value25 - .0075 * value26, value27 - .005 * value26, value25 + .002, value27 - .021 * value26);
          drawing.fill();
        }
        break;
      }
    case "vine":
      {
        for (const item9 of [0, .5]) {
          const value28 = value5 + .006;
          const value29 = value11 - .028;
          const apply2 = value33 => [((item9 + value33 * 1.5) % 1 + 1) % 1 * value9, value28 + (value29 - value28) * value33];
          let result = apply2(0);
          drawing.lineWidth = .0036 * markStrokeWidth;
          for (let index10 = 1; index10 <= 90; index10++) {
            const value30 = apply2(index10 / 90);
            drawing.lineWidth = .0036 * markStrokeWidth * (1 + .4 * Math.sin(index10 * .8));
            if (Math.abs(value30[0] - result[0]) < value9 * .5) {
              drawing.beginPath();
              drawing.moveTo(result[0], result[1]);
              drawing.lineTo(value30[0], value30[1]);
              drawing.stroke();
            }
            result = value30;
          }
          for (let index11 = 0; index11 < 15; index11++) {
            paintStar(drawing, ...apply2((index11 + .5) / 15), (index11 % 2 ? .5 : -2.4) + appearanceRandom.range(-.2, .2), appearanceRandom.range(.017, .024), skin);
          }
        }
        break;
      }
    case "circuit":
      {
        drawing.lineWidth = .0036 * markStrokeWidth;
        for (let index12 = 0; index12 < 9; index12++) {
          let result2 = (index12 + .5) * (value9 / 9);
          let result3 = value5 + value6 * appearanceRandom.range(.02, .2);
          const value31 = value11 - appearanceRandom.range(.02, .09);
          const ratio2 = value9 / 18;
          for (drawing.beginPath(), drawing.arc(result2, result3, .0042, 0, 7), drawing.stroke(), drawing.beginPath(), drawing.moveTo(result2, result3 + .0042); result3 < value31;) {
            result3 = Math.min(value31, result3 + appearanceRandom.range(.03, .06));
            drawing.lineTo(result2, result3);
            const value32 = appearanceRandom.next() < .5 ? ratio2 : -ratio2;
            if (result3 < value31 - .02 && result2 + value32 > .004 && result2 + value32 < value9 - .004) {
              result2 += value32;
              result3 += ratio2;
              drawing.lineTo(result2, result3);
            }
          }
          drawing.stroke();
          drawing.beginPath();
          drawing.arc(result2, result3 + .002, .0042, 0, 7);
          drawing.fill();
        }
        wrapStripe(drawing, value, value10 - .006, .007);
        wrapStripe(drawing, value, value10 + .008, .003);
        break;
      }
  }
}
function paintLimbMarks(drawing, y, z, w) {
  const value = inkContrast(w, z.look.skin);
  const value2 = y.w;
  proportionsHelper1(drawing, y, z.look.skin);
  drawing.fillStyle = drawing.strokeStyle = value;
  drawing.lineCap = "round";
  for (const [item, item2, item3, item4] of [[.33, .47, .06, 0], [.42, .6, .12, 1.6]]) {
    const apply = value9 => [value2 * (item + (item2 - item) * value9) + .011 * Math.sin(value9 * 7 + item4), y.h * (.98 - (.98 - item3) * value9)];
    markLine(drawing, sampleMarkPath(40, apply), .0062);
    for (let index = 1; index < 11; index++) {
      const ratio = index / 11;
      const [value3, value4] = apply(ratio);
      const [value5, value6] = apply(ratio + .02);
      const value7 = index % 2 ? 1 : -1;
      const value8 = Math.atan2(value6 - value4, value5 - value3) + value7 * 1.1;
      if (index % 3 === 0) {
        paintStar(drawing, value3, value4, value8, .023, z.look.skin);
      } else {
        drawing.beginPath();
        drawing.moveTo(value3 - (value5 - value3) * 1.2, value4 - (value6 - value4) * 1.2);
        drawing.lineTo(value3 + Math.cos(value8) * .0105, value4 + Math.sin(value8) * .0105);
        drawing.lineTo(value3 + (value5 - value3) * 1.2, value4 + (value6 - value4) * 1.2);
        drawing.fill();
      }
    }
  }
}
function paintStar(drawing, value, value2, value3, value4, strokeStyle) {
  drawing.save();
  drawing.translate(value, value2);
  drawing.rotate(value3);
  drawing.beginPath();
  drawing.moveTo(0, 0);
  drawing.quadraticCurveTo(value4 * .45, -value4 * .42, value4, 0);
  drawing.quadraticCurveTo(value4 * .45, value4 * .42, 0, 0);
  drawing.fill();
  const strokeStyle2 = drawing.strokeStyle;
  const lineWidth = drawing.lineWidth;
  drawing.strokeStyle = strokeStyle;
  drawing.lineWidth = value4 * .075;
  drawing.beginPath();
  drawing.moveTo(value4 * .16, 0);
  drawing.lineTo(value4 * .82, 0);
  drawing.stroke();
  drawing.strokeStyle = strokeStyle2;
  drawing.lineWidth = lineWidth;
  drawing.restore();
}
function starPath(drawing, y, z, w) {
  drawing.beginPath();
  for (let index = 0; index < 8; index++) {
    const value = index / 8 * Math.PI * 2 - Math.PI / 2;
    const value2 = index % 2 ? w * .32 : w;
    if (index) {
      drawing.lineTo(y + Math.cos(value) * value2, z + Math.sin(value) * value2);
    } else {
      drawing.moveTo(y + Math.cos(value) * value2, z + Math.sin(value) * value2);
    }
  }
  drawing.fill();
}
const markCircle = Math.PI * 2;
function skinPalette(base) {
  const value = colorBrightness(base);
  const value2 = proportionsHelper6(.5, .2, value);
  return {
    base,
    soft: shadeColor(base, proportionsHelper5(.72, .64, value2), "#6e2026"),
    hard: shadeColor(base, proportionsHelper5(.5, .42, value2), "#3a0e18"),
    light: shadeColor(base, proportionsHelper5(1.32, 1.2, value2), "#ffe2c4"),
    vein: value > .45 ? shadeColor(base, .74, "#5a78a8") : shadeColor(base, .7, "#1c1020"),
    warm: shadeColor(base, .8, "#b0322e")
  };
}
// Unwrap strokes in turns around the skin and draw copies across the atlas seam so that scars, plasters and muscle lines align in the color and relief textures.
class SkinPainter {
  constructor(colorContext, reliefContext, patch, topOffsetM, limbField, skinPalette2, athleteHeightM) {
    this.c = colorContext;
    this.e = reliefContext;
    this.r = patch;
    this.top = topOffsetM;
    this.f = limbField;
    this.t = skinPalette2;
    this.h = athleteHeightM;
  }
  snap(turn, distanceM) {
    const limbField = this.f;
    const samplesPerSide = 7;
    const turnStep = .0125;
    const radii = [];
    for (let index16 = -samplesPerSide; index16 <= samplesPerSide; index16++) {
      const value4 = (turn + index16 * turnStep) * markCircle - Math.PI / 2;
      radii.push(findSurfaceDistanceAlongRay(limbField, 0, -distanceM, 0, Math.sin(value4), 0, Math.cos(value4), .03 * this.h, .1 * this.h, 2e-4));
    }
    let bestStepOffset = 0;
    let bestGrooveScore = 0;
    for (let index17 = 1; index17 < 2 * samplesPerSide; index17++) {
      const value5 = ((radii[Math.max(0, index17 - 3)] + radii[Math.min(2 * samplesPerSide, index17 + 3)]) / 2 - radii[index17]) * (1 - (Math.abs(index17 - samplesPerSide) / (samplesPerSide + 1)) ** 2);
      if (value5 > bestGrooveScore) {
        bestGrooveScore = value5;
        bestStepOffset = index17 - samplesPerSide;
      }
    }
    return turn + bestStepOffset * turnStep;
  }
  wrap(points, drawCopy) {
    const {
      w: patchWidthM
    } = this.r;
    const turns = points.map(item30 => item30[0]);
    const minTurn = Math.min(...turns);
    const maxTurn = Math.max(...turns);
    for (const item29 of [-1, 0, 1]) {
      if (maxTurn + item29 > -.05 && minTurn + item29 < 1.05) {
        drawCopy(points.map(([item30, item31]) => [(item30 + item29) * patchWidthM, this.top + item31]));
      }
    }
  }
  line(points, widthM, color, strength = 1, options2 = {}) {
    if (strength < .06) {
      return;
    }
    let previousTurn = points[0][0];
    const unwrappedPoints = points.map(([item29, item30]) => {
      previousTurn = item29 - Math.round(item29 - previousTurn);
      return [options2.snap && this.f ? this.snap(previousTurn, item30) : previousTurn, item30];
    });
    const smoothPoints = smoothMarkPath(unwrappedPoints, 5);
    const {
      c: colorContext,
      e: reliefContext,
      r: patch
    } = this;
    this.wrap(smoothPoints, value4 => {
      if (options2.shade) {
        colorContext.globalAlpha = .62 * Math.min(1, strength);
        colorContext.fillStyle = this.t.soft;
        strokeMarkPath(colorContext, value4, options2.shade);
      }
      colorContext.globalAlpha = Math.min(1, strength);
      colorContext.fillStyle = color;
      featuresHelper91(colorContext, value4, widthM * proportionsHelper5(.6, 1, proportionsHelper4(strength)), options2.from);
      colorContext.globalAlpha = 1;
      if (options2.deep) {
        proportionsHelper27(reliefContext, patch, drawing => {
          value4.forEach(([item29, item30], index16) => index16 ? drawing.lineTo(item29, item30) : drawing.moveTo(item29, item30));
        }, widthM * 2.6, -.45 * options2.deep * proportionsHelper4(strength));
      }
    });
  }
  plane(points, widthM, opacity) {
    if (!(opacity < .05)) {
      this.wrap(smoothMarkPath(points, 5), value4 => {
        const {
          c: value5
        } = this;
        value5.globalAlpha = opacity;
        value5.fillStyle = this.t.light;
        featuresHelper91(value5, value4, widthM, .04);
        value5.globalAlpha = 1;
      });
    }
  }
  patch(turn, distanceM, radiusTurns, radiusM, color, opacity) {
    const {
      c: colorContext
    } = this;
    this.wrap([[turn, distanceM]], ([[value4, value5]]) => {
      colorContext.save();
      colorContext.translate(value4, value5);
      colorContext.scale(radiusTurns * this.r.w, radiusM);
      const radialGradient = colorContext.createRadialGradient(0, 0, .35, 0, 0, 1);
      radialGradient.addColorStop(0, color);
      radialGradient.addColorStop(1, `${color}00`);
      colorContext.globalAlpha = opacity;
      colorContext.fillStyle = radialGradient;
      colorContext.beginPath();
      colorContext.arc(0, 0, 1, 0, 7);
      colorContext.fill();
      colorContext.restore();
    });
  }
  dot(turn, distanceM, widthM, color, opacity = 1) {
    const {
      c: colorContext
    } = this;
    this.wrap([[turn, distanceM]], ([[value4, value5]]) => {
      colorContext.globalAlpha = opacity;
      colorContext.fillStyle = color;
      colorContext.beginPath();
      colorContext.ellipse(value4, value5, widthM * .5, widthM * .42, .5, 0, 7);
      colorContext.fill();
      colorContext.globalAlpha = 1;
    });
  }
  scar(turn, distanceM, lengthM, angleRad) {
    const {
      t: skinPalette2,
      r: patch
    } = this;
    const turnsPerMetreAlongScar = Math.sin(angleRad) / patch.w;
    const cosAngle = Math.cos(angleRad);
    const scarPoint = (first, second) => [turn + (turnsPerMetreAlongScar * first + Math.cos(angleRad) / patch.w * second), distanceM + cosAngle * first - Math.sin(angleRad) * second];
    this.line([scarPoint(-lengthM / 2, 0), scarPoint(-lengthM / 6, .0012), scarPoint(lengthM / 5, -.001), scarPoint(lengthM / 2, 0)], .0042, skinPalette2.light, 1, {
      deep: -.7,
      from: .3
    });
    this.line([scarPoint(-lengthM / 2, .0021), scarPoint(0, .003), scarPoint(lengthM / 2, .0021)], .0013, skinPalette2.soft, .8);
    for (let index16 = 0; index16 < 5; index16++) {
      const value4 = lengthM * (index16 / 5 - .4);
      this.line([scarPoint(value4, -.0055), scarPoint(value4, .0055)], .0014, skinPalette2.soft, .75, {
        from: .6
      });
    }
  }
  plaster(turn, distanceM, angleRad, color, scale = 1) {
    const {
      c: colorContext,
      e: reliefContext
    } = this;
    const widthM = .052 * scale;
    const heightM = .018 * scale;
    this.wrap([[turn, distanceM]], ([[value4, value5]]) => {
      for (const item29 of [colorContext, reliefContext]) {
        item29.save();
        item29.translate(value4, value5);
        item29.rotate(angleRad);
      }
      colorContext.fillStyle = this.t.soft;
      colorContext.globalAlpha = .7;
      colorContext.beginPath();
      colorContext.roundRect(-widthM / 2 - 8e-4, -heightM / 2 + 6e-4, widthM + .0016, heightM + .0016, heightM * .5);
      colorContext.fill();
      colorContext.globalAlpha = 1;
      colorContext.fillStyle = color;
      colorContext.beginPath();
      colorContext.roundRect(-widthM / 2, -heightM / 2, widthM, heightM, heightM * .48);
      colorContext.fill();
      colorContext.fillStyle = shadeColor(color, .84);
      colorContext.beginPath();
      colorContext.roundRect(-widthM * .17, -heightM / 2, widthM * .34, heightM, .001);
      colorContext.fill();
      colorContext.fillStyle = shadeColor(color, .7);
      for (const item30 of [-1, 1]) {
        for (let index16 = 0; index16 < 3; index16++) {
          for (let index17 = -1; index17 < 2; index17++) {
            colorContext.beginPath();
            colorContext.arc(item30 * widthM * (.25 + index16 * .065), index17 * heightM * .26, 9e-4 * scale, 0, 7);
            colorContext.fill();
          }
        }
      }
      reliefContext.fillStyle = "#a6a6a6";
      reliefContext.beginPath();
      reliefContext.roundRect(-widthM / 2, -heightM / 2, widthM, heightM, heightM * .48);
      reliefContext.fill();
      reliefContext.fillStyle = "#b8b8b8";
      reliefContext.fillRect(-widthM * .17, -heightM / 2, widthM * .34, heightM);
      colorContext.restore();
      reliefContext.restore();
    });
  }
}
function strokeMarkPath(drawing, values, z) {
  const value = values.length - 1;
  drawing.beginPath();
  values.forEach(([item, item2], index2) => index2 ? drawing.lineTo(item, item2) : drawing.moveTo(item, item2));
  for (let index = value - 1; index > 0; index--) {
    const value2 = values[index + 1][0] - values[index - 1][0];
    const value3 = values[index + 1][1] - values[index - 1][1];
    const ratio = z * Math.sin(Math.PI * index / value) ** .8 / (Math.hypot(value2, value3) || 1);
    drawing.lineTo(values[index][0] - value3 * ratio, values[index][1] + value2 * ratio);
  }
  drawing.closePath();
  drawing.fill();
}
function smoothMarkPath(values, second) {
  const items = [];
  for (let index = 0; index + 1 < values.length; index++) {
    for (let index2 = 0; index2 < second; index2++) {
      const value = values[Math.max(0, index - 1)];
      const value2 = values[index];
      const value3 = values[index + 1];
      const value4 = values[Math.min(values.length - 1, index + 2)];
      const ratio = index2 / second;
      const apply = value5 => .5 * (2 * value2[value5] + (value3[value5] - value[value5]) * ratio + (2 * value[value5] - 5 * value2[value5] + 4 * value3[value5] - value4[value5]) * ratio * ratio + (3 * value2[value5] - value[value5] - 3 * value3[value5] + value4[value5]) * ratio * ratio * ratio);
      items.push([apply(0), apply(1)]);
    }
  }
  items.push(values[values.length - 1]);
  return items;
}
const hasLimbMarks = (first, second) => !!first.marks?.some(value => value.on.startsWith(second));
// Paint only the selected limb’s marks, converting s to metres from the upper joint with s = 1 at the elbow or knee and s = 2 at the wrist or ankle.
function paintMarks(painter, {
  marks = []
}, limbId, upperLengthM, lowerLengthM) {
  for (const mark of marks) {
    if (mark.on === limbId) {
      const value = mark.s < 1 ? mark.s * upperLengthM : upperLengthM + (mark.s - 1) * lowerLengthM;
      if (mark.kind === "scar") {
        painter.scar(mark.u, value, mark.len ?? .05, mark.a ?? 0);
      } else {
        painter.plaster(mark.u, value, mark.a ?? 0, mark.color ?? "#f4d3a8");
      }
    }
  }
}
function paintFreckles(value, value2, value3, value4, value5) {
  for (let index = 0; index < value5; index++) {
    value.dot(value2.range(.05, .95), value2.range(value3, value4), value2.range(.0022, .0038), value.t.hard, .62);
  }
}
const skinDefinition = value => proportionsHelper4(value.cut * 1.15 + value.old * .6 - value.flesh * 1.5 - value.fem * .25);
function paintUpperArm(drawing, value, value2, value3, record, value4, value5, value6, value7) {
  const value8 = skinPalette(record.look.skin);
  const value9 = value3.h;
  const {
    upperArm,
    foreArm,
    palm
  } = value3.d;
  const value10 = upperArm + foreArm;
  const skinPainter = new SkinPainter(drawing, value, value2, value5, value3.arm, value8, value9);
  const appearanceRandom = new AppearanceRandom(value6 + (value4 === "l" ? 3 : 11));
  const value11 = proportionsHelper6(.12, .75, value3.cut);
  const value12 = skinDefinition(value3);
  const {
    tan
  } = record.look;
  if (tan) {
    drawing.fillStyle = shadeColor(record.look.skin, 1.2, "#fff0e2");
    drawing.globalAlpha = .6;
    drawing.beginPath();
    drawing.moveTo(-.01, -.01);
    for (let index = 0; index <= 24; index++) {
      drawing.lineTo(value2.w * (index / 24) * 1.04, value5 + upperArm * tan + .004 * Math.sin(index * .53));
    }
    drawing.lineTo(value2.w + .01, -.01);
    drawing.fill();
    drawing.globalAlpha = 1;
  }
  if (record.id === "tumbleweed" && value4 === "l") {
    const linearGradient = drawing.createLinearGradient(0, value5 + value10, 0, value5 + value10 + .7 * palm);
    linearGradient.addColorStop(0, "rgba(216,55,31,.42)");
    linearGradient.addColorStop(1, "rgba(216,55,31,0)");
    drawing.fillStyle = linearGradient;
    drawing.fillRect(-.01, value5 + upperArm * (tan ?? .6), value2.w + .02, value2.h);
  }
  skinPainter.patch(.75, upperArm + .001 * value9, .17, .021 * value9, value8.warm, .34 + .2 * value3.old);
  const value13 = .1 + .26 * value11;
  skinPainter.plane([[.33, .04 * upperArm], [.44, .13 * upperArm], [.485, .27 * upperArm], [.485, .42 * upperArm]], .021, value13);
  skinPainter.plane([[.27, .42 * upperArm], [.285, .6 * upperArm], [.265, .82 * upperArm]], .014, value13);
  skinPainter.plane([[.65, .24 * upperArm], [.665, .4 * upperArm], [.685, .58 * upperArm]], .0135, value13 * .9);
  skinPainter.plane([[.345, upperArm + .02 * foreArm], [.35, upperArm + .2 * foreArm], [.33, upperArm + .44 * foreArm]], .0125, value13 * .9);
  if (value11 > .05) {
    skinPainter.line([[.21, .05 * upperArm], [.27, .22 * upperArm], [.36, .4 * upperArm], [.45, .58 * upperArm]], .004, value8.hard, .85 * value11, {
      deep: .9,
      snap: true,
      shade: .0135
    });
    skinPainter.line([[.8, .08 * upperArm], [.72, .24 * upperArm], [.62, .42 * upperArm], [.54, .6 * upperArm]], .0038, value8.hard, .8 * value11, {
      deep: .9,
      snap: true,
      shade: -.0125
    });
    skinPainter.line([[.46, .6 * upperArm], [.42, .76 * upperArm], [.36, .93 * upperArm]], .0034, value8.hard, .74 * value11, {
      deep: .7,
      snap: true,
      shade: -.0095
    });
    skinPainter.line([[.05, .3 * upperArm], [.03, .55 * upperArm], [.08, .84 * upperArm]], .0036, value8.hard, .66 * value11, {
      deep: .7,
      snap: true,
      shade: .0105
    });
    skinPainter.line([[.63, .56 * upperArm], [.66, .69 * upperArm], [.72, .76 * upperArm]], .0034, value8.hard, .74 * value11, {
      deep: .7,
      shade: .01
    });
    skinPainter.line([[.86, .6 * upperArm], [.84, .73 * upperArm], [.78, .79 * upperArm]], .0034, value8.hard, .64 * value11, {
      deep: .7,
      shade: -.009
    });
    skinPainter.line([[.46, upperArm - .02 * foreArm], [.46, upperArm + .22 * foreArm], [.41, upperArm + .55 * foreArm]], .0032, value8.hard, .7 * value11, {
      deep: .6,
      snap: true,
      shade: -.008
    });
    skinPainter.line([[.2, upperArm + .14 * foreArm], [.2, upperArm + .36 * foreArm], [.23, upperArm + .62 * foreArm]], .0031, value8.hard, .64 * value11, {
      deep: .6,
      snap: true,
      shade: .0085
    });
    skinPainter.line([[.7, upperArm + .14 * foreArm], [.7, upperArm + .45 * foreArm], [.68, upperArm + .78 * foreArm]], .0031, value8.hard, .66 * value11, {
      deep: .6,
      snap: true,
      shade: -.0075
    });
  }
  skinPainter.line([[.15, upperArm - .002 * value9], [.24, upperArm + .003 * value9], [.34, upperArm - .001 * value9]], .0024, value8.hard, .7, {
    deep: .6
  });
  if (value3.flesh > .2 || value3.old > .4) {
    skinPainter.line([[.17, upperArm + .008 * value9], [.25, upperArm + .011 * value9], [.33, upperArm + .007 * value9]], .0018, value8.soft, .8, {
      deep: .5
    });
  }
  for (const [item, item2, item3] of [[-.0052, .07, .8], [0, .085, 1], [.005, .06, .7]]) {
    skinPainter.line([[.75 - item2, upperArm + (item - .0016) * value9], [.75, upperArm + (item + .0012) * value9], [.75 + item2, upperArm + (item - .0016) * value9]], .0019, value8.soft, item3 * proportionsHelper5(.75, 1, value3.old), {
      deep: .6
    });
  }
  for (const [item4, item5] of [[-.0105, .6], [-.0035, 1]]) {
    skinPainter.line([[-.14, value10 + (item4 - .001) * value9], [0, value10 + item4 * value9], [.13, value10 + (item4 - .0015) * value9]], .0019, value8.hard, .68 * item5, {
      deep: .5
    });
  }
  if (value3.flesh > .3) {
    const value14 = .35 + .55 * value3.flesh;
    skinPainter.line([[.99, .72 * upperArm], [.9, .83 * upperArm], [.78, .885 * upperArm], [.66, .87 * upperArm], [.57, .79 * upperArm]], .0042, value8.hard, value14, {
      deep: 1.1,
      shade: -.014
    });
    skinPainter.line([[.1, upperArm - .012 * value9], [.05, upperArm - .002 * value9], [.06, upperArm + .012 * value9]], .0032, value8.hard, .8 * value14, {
      deep: .8,
      shade: .008
    });
    for (const [item6, item7] of [[.09, .39], [.61, .9]]) {
      skinPainter.line([[item6, value10 - .114 * foreArm], [(item6 + item7) / 2, value10 - .095 * foreArm], [item7, value10 - .108 * foreArm]], .0034, value8.hard, .8 * value14, {
        deep: 1,
        shade: .008
      });
    }
  }
  if (value3.knob > .3) {
    skinPainter.line([[.645, upperArm + .3 * foreArm], [.65, upperArm + .6 * foreArm], [.61, upperArm + .93 * foreArm]], .0034, value8.hard, .72 * value3.knob, {
      deep: .8,
      snap: true,
      shade: .0085
    });
    skinPainter.line([[.56, value10 - .022 * value9], [.6, value10 - .03 * value9], [.66, value10 - .028 * value9], [.7, value10 - .018 * value9]], .0028, value8.hard, .7 * value3.knob, {
      deep: .6,
      shade: -.006
    });
    for (const item8 of [-.045, .03]) {
      skinPainter.line([[item8, value10 - .24 * foreArm], [item8 * .9, value10 - .12 * foreArm], [item8 * .8, value10 - .014 * foreArm]], .0026, value8.soft, .9 * value3.knob, {
        deep: -.7,
        from: .3
      });
    }
  }
  if (value12 > .2) {
    const apply = (x, y, z = 1) => skinPainter.line(x, y, value8.vein, .5 * value12 * z, {
      deep: -1.1,
      from: .45
    });
    apply([[.27, .5 * upperArm], [.3, .68 * upperArm], [.27, .86 * upperArm], [.29, upperArm + .02 * foreArm]], .0036, .8);
    apply([[.29, upperArm + .05 * foreArm], [.35, upperArm + .2 * foreArm], [.33, upperArm + .37 * foreArm], [.4, upperArm + .55 * foreArm], [.42, upperArm + .78 * foreArm], [.47, upperArm + .98 * foreArm]], .0038);
    apply([[.33, upperArm + .37 * foreArm], [.27, upperArm + .52 * foreArm], [.28, upperArm + .7 * foreArm]], .003, .9);
    apply([[.14, upperArm + .1 * foreArm], [.11, upperArm + .3 * foreArm], [.14, upperArm + .52 * foreArm]], .0032, .8);
    apply([[.47, value10], [.485, value10 + .28 * palm], [.47, value10 + .5 * palm], [.455, value10 + .74 * palm]], .0034, 1.1);
    apply([[.485, value10 + .28 * palm], [.52, value10 + .5 * palm], [.53, value10 + .74 * palm]], .003, 1.1);
    apply([[.55, value10 + .1 * palm], [.555, value10 + .4 * palm], [.58, value10 + .62 * palm]], .0028, .9);
  }
  const apply2 = (first, second) => [Math.atan(first * .52 / .0125) / markCircle, value10 + second * palm];
  const ratio = .5 * (value3.hand[0].o[2] - value3.hand[3].o[2]) / (.0163 * value9);
  const apply3 = (items, y, z) => skinPainter.line(items.map(([item10, item11]) => apply2(item10 * ratio, item11)), y, value8.hard, z, {
    deep: .8,
    from: .2
  });
  apply3([[.0185, .85], [.0085, .79], [.0012, .62], [-8e-4, .4], [.0016, .17]], .0026, .8);
  apply3([[.0182, .83], [.007, .73], [-.004, .66], [-.0132, .55]], .0023, .72);
  apply3([[-.0195, .79], [-.0095, .835], [5e-4, .89], [.0078, .985]], .0024, .76);
  if (value7) {
    apply3([[-8e-4, .24], [-.002, .55], [-.0018, .84]], .0015, .42);
  }
  for (let index2 = 0; index2 < 4; index2++) {
    const [, value15, value16] = value3.hand[index2].o;
    const value17 = .5 - Math.atan(value16 * .52 / (.0125 * value9)) / markCircle;
    skinPainter.plane([[value17 - .02, -value15 - .0012 * value9], [value17, -value15 - .0032 * value9], [value17 + .02, -value15 - .0012 * value9]], .0085, .34);
    for (const item9 of value7 ? [-4e-4, .0032] : [.001]) {
      skinPainter.line([[value17 - .017, -value15 + (item9 - 6e-4) * value9], [value17, -value15 + (item9 + 4e-4) * value9], [value17 + .017, -value15 + (item9 - 6e-4) * value9]], .0014, value8.soft, .8);
    }
  }
  if (value7) {
    paintFreckles(skinPainter, appearanceRandom, .1 * upperArm, upperArm + .8 * foreArm, record.look.face.freckles ? 9 : 3);
  }
  if (record.look.face.freckles) {
    for (let index3 = 0; index3 < 70; index3++) {
      const value18 = appearanceRandom.next() ** 1.6 * .75 * upperArm;
      skinPainter.dot(appearanceRandom.range(.25, .75), value18, appearanceRandom.range(.0018, .0036), value8.soft, .55);
    }
  }
  paintMarks(skinPainter, record.look, value4 === "l" ? "arm_l" : "arm_r", upperArm, foreArm);
}
function paintLeg(drawing, value, value2, value3, value4, value5, value6, value7, value8) {
  const value9 = skinPalette(value4.look.skin);
  const value10 = value3.h;
  const {
    thigh,
    shin
  } = value3.d;
  const skinPainter = new SkinPainter(drawing, value, value2, value6, value3.leg, value9, value10);
  const appearanceRandom = new AppearanceRandom(value7 + (value5 === "l" ? 21 : 37));
  const value11 = proportionsHelper6(.12, .75, value3.cut);
  const value12 = skinDefinition(value3);
  proportionsHelper1(drawing, value2, value4.look.skin);
  skinPainter.patch(.25, thigh - .003 * value10, .12, .022 * value10, value9.warm, .32 + .16 * value3.old);
  const value13 = .1 + .25 * value11;
  const value14 = proportionsHelper5(.8, 1, Math.max(value3.bony, value3.cut, value3.old)) * (1 - .45 * value3.flesh);
  skinPainter.plane([[.27, .3 * thigh], [.28, .55 * thigh], [.265, .82 * thigh]], .021, value13);
  skinPainter.plane([[.15, .73 * thigh], [.135, .83 * thigh], [.15, .915 * thigh]], .016, value13);
  skinPainter.plane([[.87, thigh + .1 * shin], [.88, thigh + .26 * shin], [.855, thigh + .42 * shin]], .0165, value13);
  skinPainter.plane([[.635, thigh + .09 * shin], [.63, thigh + .22 * shin], [.65, thigh + .36 * shin]], .0145, value13);
  skinPainter.plane([[.2, thigh - .004 * value10], [.225, thigh - .0125 * value10], [.262, thigh - .0135 * value10], [.292, thigh - .005 * value10]], .0095, .3 * value14);
  skinPainter.plane([[.243, thigh + .07 * shin], [.25, thigh + .42 * shin], [.243, thigh + .84 * shin]], .0068, .28 * value14);
  if (value11 > .05) {
    skinPainter.line([[.24, .6 * thigh], [.225, .78 * thigh], [.2, .92 * thigh], [.14, .965 * thigh], [.07, .93 * thigh]], .0045, value9.hard, .86 * value11, {
      deep: 1,
      shade: -.0145
    });
    skinPainter.line([[.33, .4 * thigh], [.335, .62 * thigh], [.32, .84 * thigh]], .004, value9.hard, .74 * value11, {
      deep: .9,
      snap: true,
      shade: -.0095
    });
    skinPainter.line([[.52, .5 * thigh], [.51, .74 * thigh], [.48, .95 * thigh]], .0038, value9.hard, .66 * value11, {
      deep: .8,
      snap: true,
      shade: -.0115
    });
    skinPainter.line([[.74, .55 * thigh], [.745, .78 * thigh], [.72, .95 * thigh]], .0038, value9.hard, .66 * value11, {
      deep: .8,
      snap: true,
      shade: .0095
    });
    skinPainter.line([[.75, thigh + .08 * shin], [.755, thigh + .24 * shin], [.745, thigh + .42 * shin]], .0038, value9.hard, .78 * value11, {
      deep: .8,
      snap: true,
      shade: .0085
    });
    skinPainter.line([[.93, thigh + .38 * shin], [.87, thigh + .475 * shin], [.8, thigh + .505 * shin], [.755, thigh + .45 * shin]], .0043, value9.hard, .86 * value11, {
      deep: .9,
      shade: -.015
    });
    skinPainter.line([[.745, thigh + .42 * shin], [.7, thigh + .435 * shin], [.64, thigh + .41 * shin], [.58, thigh + .32 * shin]], .0041, value9.hard, .82 * value11, {
      deep: .9,
      shade: -.013
    });
    skinPainter.line([[.05, thigh + .14 * shin], [.04, thigh + .32 * shin], [.08, thigh + .52 * shin]], .0036, value9.hard, .72 * value11, {
      deep: .7,
      snap: true,
      shade: -.0095
    });
    skinPainter.line([[.42, thigh + .14 * shin], [.43, thigh + .36 * shin], [.42, thigh + .62 * shin]], .0034, value9.hard, .66 * value11, {
      deep: .7,
      snap: true,
      shade: -.0085
    });
  }
  skinPainter.line([[.165, thigh + .004 * value10], [.18, thigh - .0135 * value10], [.25, thigh - .0205 * value10], [.32, thigh - .0135 * value10], [.335, thigh + .004 * value10]], .0034, value9.hard, .7 * value14, {
    deep: .8,
    shade: -.0065
  });
  skinPainter.line([[.172, thigh + .004 * value10], [.2, thigh + .0165 * value10], [.213, thigh + .033 * value10]], .0034, value9.hard, .76 * value14, {
    deep: .8,
    shade: .0105
  });
  skinPainter.line([[.33, thigh + .004 * value10], [.3, thigh + .0165 * value10], [.288, thigh + .033 * value10]], .0034, value9.hard, .76 * value14, {
    deep: .8,
    shade: -.0105
  });
  skinPainter.line([[.268, thigh + .14 * shin], [.276, thigh + .45 * shin], [.266, thigh + .86 * shin]], .0026, value9.soft, .8 * value14, {
    deep: .4
  });
  for (const item of [.685, .815]) {
    skinPainter.line([[item, thigh + .66 * shin], [item + (.75 - item) * .12, thigh + .82 * shin], [item, thigh + .98 * shin]], .0031, value9.hard, .6 * value14, {
      deep: .6,
      shade: item < .75 ? .008 : -.008
    });
  }
  skinPainter.line([[.66, thigh + .001 * value10], [.75, thigh + .0045 * value10], [.84, thigh + 5e-4 * value10]], .0024, value9.hard, .66, {
    deep: .6
  });
  if (value3.flesh > .3) {
    const value15 = .35 + .55 * value3.flesh;
    skinPainter.line([[.03, .885 * thigh], [.13, .94 * thigh], [.25, .954 * thigh], [.37, .938 * thigh], [.47, .88 * thigh]], .0046, value9.hard, value15, {
      deep: 1.2,
      shade: .013
    });
    skinPainter.line([[.99, thigh + .012 * value10], [.07, thigh + .0265 * value10], [.16, thigh + .021 * value10]], .0036, value9.hard, .85 * value15, {
      deep: 1,
      shade: .009
    });
    skinPainter.line([[.66, thigh - .012 * value10], [.76, thigh - .0085 * value10], [.86, thigh - .0125 * value10]], .0028, value9.hard, .7 * value15, {
      deep: .8
    });
  }
  if (value12 > .35) {
    for (const item2 of [[[.08, thigh + .2 * shin], [.12, thigh + .4 * shin], [.1, thigh + .6 * shin], [.14, thigh + .82 * shin]], [[.6, thigh + .2 * shin], [.57, thigh + .36 * shin], [.6, thigh + .54 * shin]]]) {
      skinPainter.line(item2, .0034, value9.vein, .4 * value12, {
        deep: -.9,
        from: .45
      });
    }
  }
  if (value8) {
    paintFreckles(skinPainter, appearanceRandom, .6 * thigh, thigh + .85 * shin, 3);
  }
  paintMarks(skinPainter, value4.look, value5 === "l" ? "leg_l" : "leg_r", thigh, shin);
  drawing.fillStyle = value9.hard;
  drawing.globalAlpha = .55;
  drawing.beginPath();
  drawing.moveTo(-.01, value2.h + .01);
  for (let index = 0; index <= 24; index++) {
    drawing.lineTo(value2.w * index / 24 + (index === 24 ? .01 : 0), value2.h - .0052 - .0016 * Math.sin(index * 1.7));
  }
  drawing.lineTo(value2.w + .01, value2.h + .01);
  drawing.fill();
  drawing.globalAlpha = 1;
}
function paintTorso(value, value2, value3, value4, value5, callback, value6, value7) {
  const value8 = skinPalette(value5.look.skin);
  const value9 = value4.h;
  const callback2 = value4.y;
  const skinPainter = new SkinPainter(value, value2, value3, 0, null, value8, value9);
  const appearanceRandom = new AppearanceRandom(value6 + 53);
  const value10 = proportionsHelper6(.12, .75, value4.cut);
  const lean = value4.lean;
  const apply = value12 => {
    const distance = Math.hypot(value12[0], value12[2]);
    let result = 0;
    let result2 = 1;
    for (let index3 = 0; index3 < 18; index3++) {
      const ratio = (result + result2) / 2;
      const [value13, value14] = featuresHelper97(value4, ratio);
      if (value13 + Math.tan(value14) * distance < value12[1]) {
        result = ratio;
      } else {
        result2 = ratio;
      }
    }
    return [(Math.atan2(value12[0], value12[2]) + Math.PI / 2) / markCircle, callback((result + result2) / 2)];
  };
  const apply2 = (x, y, z) => {
    let result = .05 * value9 * z;
    for (let index3 = 0; index3 < 9; index3++) {
      result -= value4.torso(x * value9, callback2(y), result) * z * .9;
    }
    return apply([x * value9, callback2(y), result]);
  };
  const apply3 = (items, callback3) => {
    for (const item4 of [1, -1]) {
      callback3(items.map(item5 => Array.isArray(item5) && Math.abs(item5[2]) === 1 ? apply2(item5[0] * item4, item5[1], item5[2]) : apply([item5[0] * item4, item5[1], item5[2]])));
    }
  };
  const {
    collar,
    cords
  } = value4.lines;
  apply3(collar.map((item4, index3) => [item4[0], item4[1] - (.0062 - 8e-4 * index3) * value9, item4[2] + .001 * value9]), value12 => skinPainter.line(value12, .004, value8.hard, .38 + .4 * lean, {
    shade: .009
  }));
  apply3(collar.slice(0, 3).map(item4 => [item4[0] + .004 * value9, item4[1] + .0066 * value9, item4[2] - .002 * value9]), value12 => skinPainter.line(value12, .003, value8.soft, .8 * lean));
  apply3(cords.slice(0, 3), value12 => skinPainter.line(value12, .0044, value8.hard, .3 + .42 * lean, {
    from: .05,
    shade: .006
  }));
  const [pit, pit2, pit3] = value4.lines.pit;
  skinPainter.line([apply([pit - .0058 * value9, pit2 + .0035 * value9, pit3]), apply([pit, pit2 - .003 * value9, pit3]), apply([pit + .0058 * value9, pit2 + .0035 * value9, pit3])], .0034, value8.hard, .42 + .3 * lean, {
    shade: .007
  });
  skinPainter.line([apply2(0, .778, 1), apply2(0, .75, 1), apply2(0, .715, 1)], .0034, value8.hard, (.3 + .45 * value10) * (1 - value4.fem * .5), {
    deep: .7
  });
  if (value4.fem < .5) {
    apply3([[.012, .7025, 1], [.034, .6985, 1], [.055, .7065, 1], [.068, .722, 1]], value12 => skinPainter.line(value12, .0042, value8.hard, .35 + .45 * Math.max(value10, value4.flesh), {
      deep: 1
    }));
  }
  if (value10 > .05) {
    skinPainter.line([apply2(0, .69, 1), apply2(0, .65, 1), apply2(0, .608, 1)], .0032, value8.hard, .62 * value10, {
      deep: .8
    });
    for (const item of [.6545, .6245]) {
      apply3([[.003, item, 1], [.014, item - .001, 1], [.028, item + .003, 1]], value12 => skinPainter.line(value12, .0028, value8.hard, .6 * value10, {
        deep: .7
      }));
    }
    apply3([[.034, .685, 1], [.0355, .645, 1], [.034, .6, 1], [.03, .565, 1]], value12 => skinPainter.line(value12, .0032, value8.hard, .56 * value10, {
      deep: .7
    }));
    apply3([[.064, .566, 1], [.045, .546, 1], [.028, .522, 1]], value12 => skinPainter.line(value12, .0036, value8.hard, .66 * value10, {
      deep: .9
    }));
  }
  const value11 = apply2(0, .5925, 1);
  skinPainter.line([[value11[0], value11[1] - .006], [value11[0] - .0012, value11[1]], [value11[0], value11[1] + .006]], .0056, value8.hard, .9, {
    deep: 1.2,
    from: .25
  });
  skinPainter.line([[value11[0] - .007, value11[1] - .0065], [value11[0], value11[1] - .0095], [value11[0] + .007, value11[1] - .0065]], .0018, value8.soft, .8);
  if (value4.flesh > .25) {
    apply3([[.052, .612, 1], [.066, .606, 1], [.078, .612, 1]], value12 => skinPainter.line(value12, .0034, value8.soft, value4.flesh, {
      deep: 1
    }));
  }
  skinPainter.line([apply2(0, .785, -1), apply2(0, .74, -1), apply2(0, .67, -1), apply2(0, .6, -1), apply2(0, .55, -1)], .0042, value8.hard, .34 + .4 * value10, {
    deep: .9
  });
  apply3([[.027, .783, -1], [.0245, .76, -1], [.0285, .735, -1], [.044, .714, -1]], value12 => skinPainter.line(value12, .0038, value8.hard, .28 + .44 * Math.max(value10, value4.bony), {
    deep: .9
  }));
  apply3([[.034, .792, -1], [.056, .79, -1], [.076, .796, -1]], value12 => skinPainter.line(value12, .003, value8.soft, .75 * lean));
  apply3([[.0105, .892, -1], [.0128, .862, -1], [.021, .838, -1], [.038, .823, -1]], value12 => skinPainter.line(value12, .004, value8.hard, .3 + .34 * lean, {
    shade: .0085
  }));
  skinPainter.line([apply2(-.0062, .8205, -1), apply2(0, .8172, -1), apply2(.0062, .8205, -1)], .0032, value8.soft, .4 + .5 * lean);
  if (value4.flesh > .3) {
    for (const [item2, item3] of [[.876, .022], [.853, .027]]) {
      skinPainter.line([apply2(-item3, item2 + .004, -1), apply2(-item3 * .4, item2, -1), apply2(item3 * .4, item2, -1), apply2(item3, item2 + .004, -1)], .0036, value8.hard, .3 + .5 * value4.flesh, {
        deep: .9,
        shade: .008
      });
    }
  }
  if (value5.look.face.freckles) {
    for (let index = 0; index < 90; index++) {
      skinPainter.dot(appearanceRandom.next(), callback(appearanceRandom.range(.62, .84)), appearanceRandom.range(.0018, .0034), value8.soft, .5);
    }
  }
  if (value7) {
    for (let index2 = 0; index2 < 4; index2++) {
      skinPainter.dot(appearanceRandom.next(), callback(proportionsHelper3(appearanceRandom.range(.4, .9), 0, 1)), appearanceRandom.range(.0022, .0036), value8.hard, .6);
    }
  }
}

export { hasLimbMarks, paintFace, paintLeg, paintLimbMarks, paintSkinDetails, paintTattoo, paintTorso, paintUpperArm }
