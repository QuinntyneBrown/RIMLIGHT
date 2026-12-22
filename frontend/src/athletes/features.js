// Head, face, hand and body features. See issues 074.

import { skeletonHelper14, skeletonHelper15, skeletonLimit6, skeletonLimit7, skeletonLimit8, skeletonSettings1, skeletonSettings2, skeletonSettings3, skeletonTable10, skeletonTable2, skeletonTable8, skeletonTable9, skeletonValue1, skeletonValue2 } from './skeleton.js'
import { AppearanceRandom, CubicProfile, colorBrightness, findSurfaceDistanceAlongRay, proportionsHelper1, proportionsHelper11, proportionsHelper12, proportionsHelper13, proportionsHelper23, proportionsHelper24, proportionsHelper27, proportionsHelper28, proportionsHelper29, proportionsHelper3, proportionsHelper30, proportionsHelper4, proportionsHelper5, proportionsHelper6, proportionsHelper7, proportionsHelper8, proportionsHelper9, proportionsLimit11, proportionsLimit17, proportionsLimit18, proportionsLimit19, proportionsLimit20, proportionsSettings2, shadeColor } from './proportions.js'
import { Color, Matrix4, Quaternion, ShapeUtils, SkinnedMesh, Vector2, Vector3 } from 'three'
import { facesLimit1, facesValue1 } from './faces.js'
import featuresSettings8 from '../data/athletes/features/featuresSettings8.json' with {type:'json'}

const featuresSettings1 = {
  fade: "sharp",
  flattop: "sharp",
  frohawk: "sharp",
  cornrows: "sharp",
  slick: "peak",
  long: "peak",
  topknot: "peak"
};
const featuresTable1 = [[118, 11.4], [132, 9.5], [145, 7.9], [155, 7.1], [164, 7.2], [173, 7.9], [180, 8.2]];
const featuresObject1 = new Set(["ponytail", "high_pony", "bun", "topknot", "space_buns", "puffs"]);
const featuresObject2 = new WeakMap();
const featuresValue1 = skeletonValue2 / 240;
const featuresValue2 = featuresValue1 * 8.3;
function featuresHelper1(first, record) {
  const {
    hair
  } = record.look;
  const {
    style
  } = hair;
  const value = hair.line ?? featuresSettings1[style] ?? (first.fem > .5 ? "round" : "soft");
  const float32Array = new Float32Array(241);
  const value2 = first.fem > .5 ? skeletonTable9 : skeletonTable8;
  const value3 = skeletonHelper15([...skeletonSettings1[value], ...(featuresObject1.has(style) ? [...value2.filter(([item]) => item < 118), ...featuresTable1] : value2)].map(([item, item2]) => [item, proportionsHelper5(item2, 9.95 + (item2 - 9.95) * first.D.ear, proportionsHelper6(68, 80, item) * proportionsHelper6(130, 110, item))]), 180);
  for (let index = 0; index <= 240; index++) {
    float32Array[index] = first.band ? Math.min(value3.at(index * featuresValue1), first.band(index * featuresValue1) + .2) : value3.at(index * featuresValue1);
  }
  featuresObject2.set(first, {
    id: record.id,
    hair,
    beard: record.look.facialHair,
    sharp: value === "sharp",
    y: float32Array,
    shave: hair.shave ? skeletonSettings3[hair.shave] : []
  });
}
const featuresHelper2 = value => featuresObject2.get(value);
const featuresHelper3 = (first, second) => {
  const {
    y: value
  } = featuresHelper2(first);
  const minValue = Math.min(239.999, Math.abs(second) / featuresValue1);
  const rounded = Math.floor(minValue);
  return proportionsHelper5(value[rounded], value[rounded + 1], minValue - rounded);
};
function featuresHelper4(x, y, z) {
  const value = featuresHelper2(x).y;
  const minValue = Math.min(239.999, Math.abs(y) / featuresValue1);
  const rounded = Math.floor(minValue);
  let result = 1e9;
  let rounded2 = rounded;
  const apply = value2 => {
    if (value2 < 0 || value2 > 239) {
      return;
    }
    const value3 = value[value2 + 1] - value[value2];
    const value4 = (minValue - value2) * featuresValue2;
    const value5 = z - value[value2];
    const value6 = proportionsHelper4((value4 * featuresValue2 + value5 * value3) / (featuresValue2 * featuresValue2 + value3 * value3));
    const value7 = value4 - featuresValue2 * value6;
    const value8 = value5 - value3 * value6;
    const value9 = value7 * value7 + value8 * value8;
    if (value9 < result) {
      result = value9;
      rounded2 = value2;
    }
  };
  for (let index = 0; index < 240 && (index < 6 || ((index - 5) * featuresValue2) ** 2 < result); index += 5) {
    apply(rounded - index);
    apply(rounded + index);
  }
  for (let index2 = rounded2 - 4, index3 = rounded2 + 4; index2 <= index3; index2++) {
    apply(index2);
  }
  return (z >= proportionsHelper5(value[rounded], value[rounded + 1], minValue - rounded) ? 1 : -1) * Math.sqrt(result);
}
function featuresHelper5(value) {
  const value2 = featuresHelper2(value);
  if (value2.jaw) {
    return value2.jaw;
  }
  const float32Array = new Float32Array(20);
  const value3 = .15;
  for (let index = 0; index < 20; index++) {
    const sine = Math.sin(index * 5 * skeletonValue1);
    const cosine = Math.cos(index * 5 * skeletonValue1);
    let result = value.mouth.y - 1.9 + 2 * proportionsHelper6(20, 45, index * 5);
    let result2 = 9;
    let result3 = 0;
    let result4 = 0;
    let result5 = 12;
    for (; result > -2.5 && result3 < .62; result -= .3, result5 = 5) {
      result4 = result3;
      for (let index2 = 0; index2 < result5; index2++) {
        result2 -= value.skull(sine * result2, result, cosine * result2 + skeletonTable2[2]) * .8;
      }
      const value4 = value.skull(sine * result2, result, cosine * result2 + skeletonTable2[2]);
      const value5 = value.skull(sine * result2, result + value3, cosine * result2 + skeletonTable2[2]) - value4;
      const value6 = value.skull(sine * (result2 + value3), result, cosine * (result2 + value3) + skeletonTable2[2]) - value4;
      result3 = -value5 / (Math.hypot(value5, value6) || 1);
    }
    float32Array[index] = result + .3 + (result3 > result4 ? .3 * (result3 - .62) / Math.max(.05, result3 - result4) : 0);
  }
  const apply = value7 => float32Array[proportionsHelper3(value7, 0, 19)];
  return value2.jaw = float32Array.map((item, index3) => (apply(index3 - 2) + 2 * apply(index3 - 1) + 2 * item + 2 * apply(index3 + 1) + apply(index3 + 2)) / 8);
}
function featuresHelper6(value, value2, value3, value4, value5) {
  const value6 = value2.mouth.y;
  const value7 = value2.mouth.w;
  const value8 = 1 - Math.hypot(value3 / (value7 + .35), (value4 - value6 + .12) / (value4 > value6 ? .82 : 1 - .18 * proportionsHelper7(value3, 0, .8)));
  const maxValue = Math.max(value4 - (value6 + 1.95 - .12 * value3 * value3 + .1 * proportionsHelper7(value3, 0, .5)), value3 - (value7 + .75 - .25 * (value6 + 1.4 - value4)), value6 - .6 - .9 * proportionsHelper6(value7 * .8, value7 + .6, value3) - value4);
  const ratio = value5 / skeletonValue1;
  const value9 = featuresObject3.at(proportionsHelper3(ratio, 0, 90)) + (value6 - 4.85) * proportionsHelper6(72, 30, ratio);
  const value10 = 81 - .9 * Math.max(0, 9 - value4);
  const value11 = (ratio - value10) * .14;
  switch (value) {
    case "none":
      return 1;
    case "mustache":
      return Math.max(maxValue, value8, value6 + .3 - value4);
    case "goatee":
      {
        const value12 = (Math.hypot(value3 / (value7 + 1), (value4 - value6 + .1) / 1.95) - 1) * 1.7;
        const maxValue2 = Math.max(value3 - 2.4, value4 - value6 - .2);
        return Math.max(Math.min(maxValue, value12, maxValue2), value8);
      }
    case "chinstrap":
      {
        const value13 = featuresHelper5(value2);
        const apply = value15 => {
          const value16 = proportionsHelper3(value15 / 5, 0, 18.99);
          const rounded = Math.floor(value16);
          return Math.max(proportionsHelper5(value13[rounded], value13[rounded + 1], value16 - rounded) + .45, featuresObject4.at(proportionsHelper3(value15, 0, 90)));
        };
        const ratio2 = (apply(ratio + 1.5) - apply(ratio - 1.5)) / (3 * .155);
        return Math.max(Math.min(Math.max(Math.abs(value4 - apply(ratio)) / Math.hypot(1, ratio2) - proportionsHelper5(.92, .74, proportionsHelper6(20, 60, ratio)), (ratio - 82) * .14), Math.max(maxValue + .35, value8)), value8);
      }
    case "muttonchops":
      {
        const maxValue3 = Math.max(value4 - Math.min(value9 + .6, 11), value11, (proportionsHelper5(43, 66, proportionsHelper6(3.2, 9.5, value4)) - ratio) * .14, .9 + 1.9 * proportionsHelper6(60, 42, ratio) - value4);
        const value14 = proportionsHelper6(14, 48, ratio);
        return Math.max(Math.min(maxValue3, maxValue, Math.max(Math.abs(value4 - value6 - proportionsHelper5(1.1, -.7, value14)) - proportionsHelper5(.9, 2.1, value14), (ratio - 56) * .14)), value8);
      }
    case "stubble":
    case "beard":
    case "full_beard":
      return Math.max(Math.min(Math.max(value4 - value9, value11), maxValue), value8);
  }
}
const featuresObject3 = new CubicProfile(0, 90, [0, 14, 22, 32, 44, 56, 66, 72, 78, 90], [6.6, 6.5, 5.9, 5.6, 6, 7.1, 8.9, 10.6, 11.6, 11.8], 60);
const featuresObject4 = new CubicProfile(0, 90, [0, 50, 60, 68, 78, 90], [-3, -3, 2.6, 6.2, 9.6, 12], 60);
const featuresHelper7 = (first, second) => skeletonSettings2[first]?.top.at(Math.abs(second));
function featuresHelper8(value) {
  const [value2, value3, value4] = featuresHelper14(value);
  const value5 = proportionsHelper6(.72, .9, Math.min(value2, value3, value4) / (Math.max(value2, value3, value4) || 1)) * proportionsHelper6(.25, .5, colorBrightness(value));
  const apply = value6 => Math.round(proportionsHelper3(value6, 0, 255)).toString(16).padStart(2, "0");
  return `#${apply(value2 * (1 + .02 * value5))}${apply(value3)}${apply(value4 * (1 - .06 * value5))}`;
}
function featuresHelper9(x, y, z, w) {
  if (x === "bald") {
    return .09 * proportionsHelper6(0, .8, w);
  }
  const value = skeletonSettings2[x];
  const value2 = Math.abs(y);
  if (!value) {
    return proportionsHelper6(-.12, .42, w);
  }
  const ratio = Math.max(0, value.top.at(value2) - z) / value.step;
  const minValue = Math.min(5, Math.floor(ratio));
  return value.most * proportionsHelper5(1, proportionsHelper5(skeletonTable10[minValue], skeletonTable10[minValue + 1], proportionsHelper6(.55, 1, ratio - minValue)), proportionsHelper6(44, 56, value2 / skeletonValue1)) * proportionsHelper6(-.12, proportionsHelper5(.35, 1.6, proportionsHelper6(112, 140, value2 / skeletonValue1)), w);
}
function featuresHelper10(x, y, callback) {
  const value = {
    bald: 99,
    buzz: 99,
    mohawk: 99,
    frohawk: 99,
    cornrows: 99,
    fade: 17.9,
    flattop: 17.6,
    undercut: 18.4
  }[x] ?? -99;
  return (x2, y2, z) => {
    const value2 = skeletonHelper14(x2, z);
    return y2 > value && y2 > featuresHelper3(y, value2) + 2.4 || callback !== undefined && y2 > callback(value2) + 1.8;
  };
}
const featuresHelper11 = value => (value / (Math.PI * 2) + .5) * skeletonLimit8;
const featuresHelper12 = value => skeletonLimit7 - value;
function featuresHelper13(x, y, callback) {
  const canvas = document.createElement("canvas");
  const float64Array = new Float64Array(4);
  const value = y.k < 9 ? 2 : 1;
  const ratio = 208 / value;
  const ratio2 = 116 / value;
  const ratio3 = 4 / value;
  const value2 = ratio + ratio3 * 2;
  canvas.width = value2;
  canvas.height = ratio2;
  const context = canvas.getContext("2d");
  const imageData = context.createImageData(value2, ratio2);
  const data = imageData.data;
  const uint32Array = new Uint32Array(data.buffer);
  for (let index = 0; index < ratio2; index++) {
    const value3 = skeletonLimit7 - (index + .5) / ratio2 * (skeletonLimit7 - skeletonLimit6);
    const value4 = index * value2 + ratio3;
    for (let index2 = 0; index2 < ratio / 2; index2++) {
      callback(((index2 + .5) / ratio - .5) * Math.PI * 2, value3, float64Array);
      const value5 = (value4 + index2) * 4;
      data[value5] = float64Array[0];
      data[value5 + 1] = float64Array[1];
      data[value5 + 2] = float64Array[2];
      data[value5 + 3] = float64Array[3] * 255;
      uint32Array[value4 + ratio - 1 - index2] = uint32Array[value4 + index2];
    }
    for (let index3 = 0; index3 < ratio3; index3++) {
      uint32Array[value4 - ratio3 + index3] = uint32Array[value4 - ratio3 + index3 + ratio];
      uint32Array[value4 + ratio + index3] = uint32Array[value4 + index3];
    }
  }
  context.putImageData(imageData, 0, 0);
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = "high";
  x.drawImage(canvas, -ratio3 / ratio * skeletonLimit8, 0, value2 / ratio * skeletonLimit8, skeletonLimit7 - skeletonLimit6);
}
const featuresHelper14 = values => {
  const int = parseInt(values.slice(1), 16);
  return [int >> 16, int >> 8 & 255, int & 255];
};
class FeaturesController1 {
  q = [];
  add(value4, value5, value6, value7, value8, value9 = 0) {
    this.q.push(value4, value5, value6, value7, value8, value9);
  }
  paint(value4, value5, value6, globalAlpha, value7 = .4) {
    for (const [item29, item30] of [[value4, value6], [value5, proportionsHelper23(value7)]]) {
      if (!item29) {
        continue;
      }
      item29.fillStyle = item30;
      item29.globalAlpha = globalAlpha;
      const values2 = this.q;
      for (let index16 = 0; index16 < values2.length;) {
        item29.beginPath();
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
          item29.moveTo(value8 + value12 * ratio2, value9 + value13 * ratio2);
          item29.quadraticCurveTo(value15 + value12 * ratio2 * .7, value16 + value13 * ratio2 * .7, value8 + value10, value9 + value11);
          item29.quadraticCurveTo(value15 - value12 * ratio2 * .7, value16 - value13 * ratio2 * .7, value8 - value12 * ratio2, value9 - value13 * ratio2);
        }
        item29.fill();
      }
      item29.globalAlpha = 1;
    }
  }
}
const featuresObject5 = new Set(["ponytail", "high_pony", "bun", "topknot", "space_buns", "puffs", "braids_long", "locs_up", "cornrows"]);
const featuresObject6 = new Set(["afro", "curly", "long", "bob", "shag", "spikes", "locs_long", "braids_long", "twists", "mullet"]);
function* featuresHelper15(drawing, value, record, value2, value3) {
  const {
    hair,
    facialHair,
    skin
  } = record.look;
  const featuresHelper112 = featuresHelper11;
  const featuresHelper122 = featuresHelper12;
  const value4 = featuresHelper2(value2);
  const appearanceRandom = new AppearanceRandom(record.id.length * 7 + record.id.charCodeAt(0));
  const matches = value.k > 17;
  if (facialHair !== "none") {
    featuresHelper16(drawing, value, value3, matches, record, value2, appearanceRandom);
    yield;
  }
  if (hair.style === "bald") {
    const value5 = featuresHelper14(shadeColor(hair.color, .96));
    featuresHelper13(drawing, value, (x, y, z) => {
      z[0] = value5[0];
      z[1] = value5[1];
      z[2] = value5[2];
      z[3] = featuresHelper9("bald", x, y, y - featuresHelper3(value2, x));
    });
    return;
  }
  const value6 = featuresHelper14(shadeColor(hair.color, .96));
  const value7 = value4.y;
  const apply = value38 => [featuresHelper112(value38 * featuresValue1), featuresHelper122(value7[value38])];
  const value8 = hair.tips && (hair.style === "fade" || hair.style === "buzz") ? hair.tips : hair.color;
  const value9 = featuresHelper14(shadeColor(value8, .96));
  const apply2 = (first, second) => proportionsHelper6(-1.1, -.3, second - skeletonSettings2.fade.top.at(Math.abs(first)));
  if (featuresObject6.has(hair.style)) {
    const value10 = featuresHelper14(shadeColor(skin, .55, "#3a1230"));
    featuresHelper13(drawing, value, (x, y, z) => {
      z[0] = value10[0];
      z[1] = value10[1];
      z[2] = value10[2];
      z[3] = Math.abs(x) < 1.25 ? .42 * proportionsHelper6(-1.7, -.1, y - featuresHelper3(value2, x)) : 0;
    });
  }
  drawing.save();
  if (value4.sharp) {
    const apply3 = (first, second) => {
      drawing.beginPath();
      for (let index5 = first; index5 <= second; index5++) {
        drawing.lineTo(featuresHelper112(Math.abs(index5) * featuresValue1 * Math.sign(index5 || 1)), featuresHelper122(value7[Math.abs(index5)]));
      }
    };
    apply3(-56, 56);
    drawing.strokeStyle = shadeColor(skin, 1.18);
    drawing.globalAlpha = .3;
    drawing.lineWidth = .3;
    drawing.lineJoin = drawing.lineCap = "round";
    drawing.stroke();
    drawing.globalAlpha = 1;
    apply3(-112, 112);
    const value11 = skeletonLimit7 - skeletonLimit6 + 1;
    const value12 = featuresHelper112(112 * featuresValue1);
    for (const [item, item2] of [[value12, value11], [skeletonLimit8 + 1, value11], [skeletonLimit8 + 1, -2], [-1, -2], [-1, value11], [skeletonLimit8 - value12, value11]]) {
      drawing.lineTo(item, item2);
    }
    drawing.closePath();
    drawing.clip();
  }
  featuresHelper13(drawing, value, (x, y, z) => {
    const value38 = value8 === hair.color ? 0 : apply2(x, y);
    for (let index5 = 0; index5 < 3; index5++) {
      z[index5] = proportionsHelper5(value6[index5], value9[index5], value38);
    }
    const value39 = y - featuresHelper3(value2, x);
    const value40 = Math.abs(value39) > 5 ? value39 : featuresHelper4(value2, x, y);
    z[3] = featuresHelper9(hair.style, x, y, value4.sharp && Math.abs(x) < 1.5 ? value40 + .5 : value40);
  });
  drawing.restore();
  if (!matches) {
    return;
  }
  yield;
  const featuresController1 = new FeaturesController1();
  const featuresController12 = new FeaturesController1();
  const value13 = featuresObject5.has(hair.style);
  const value14 = skeletonSettings2[hair.style] ? .55 : 1;
  for (const item3 of [1, -1]) {
    let result = 0;
    let result2 = .1;
    for (let index = 0; index < 240; index++) {
      const [value15, value16] = apply(index);
      const [value17, value18] = apply(index + 1);
      const distance = Math.hypot(value17 - value15, value18 - value16);
      const ratio = index * featuresValue1 / skeletonValue1;
      const ratio2 = (value17 - value15) / distance;
      const ratio3 = (value18 - value16) / distance;
      result += distance;
      if (result < result2) {
        continue;
      }
      const value19 = value4.sharp && ratio < 84;
      const value20 = proportionsHelper6(116, 140, ratio);
      const value21 = proportionsHelper7(ratio, 97, 18);
      const value22 = proportionsHelper6(38, 50, ratio) * (1 - value20);
      result2 = result + appearanceRandom.range(.13, .3);
      if (value19) {
        continue;
      }
      const ratio32 = ratio3;
      const value23 = -ratio2;
      const value24 = Math.pow(appearanceRandom.next(), 1.6) * proportionsHelper5(.62, 1.05, value20) * (1 - .75 * value21) * value14 + .06;
      const value25 = appearanceRandom.range(-.3, .3) * (1 - value22);
      const value26 = appearanceRandom.range(.25, .6);
      const value27 = value15 + ratio32 * value26;
      const value28 = value16 + value23 * value26;
      const value29 = skeletonSettings2[hair.style];
      if (!((value29 ? featuresHelper9(hair.style, index * featuresValue1, skeletonLimit7 - value28, 1) : 1) < .2 || value29 && value21 > .15)) {
        featuresController1.add(featuresHelper112(0) + item3 * (value27 - featuresHelper112(0)), value28, item3 * (-ratio32 * (value26 + value24) + value25 * .5), -value23 * (value26 + value24) + value22 * .34, appearanceRandom.range(.12, .24) * (value29 ? .6 : 1));
        if (value13 && appearanceRandom.next() < .34 * (proportionsHelper7(ratio, 50, 16) + .9 * value20)) {
          featuresController12.add(featuresHelper112(0) + item3 * value15, value16, item3 * appearanceRandom.range(-.7, .35), appearanceRandom.range(.9, 1.9), .075, appearanceRandom.range(-.35, .35));
        }
      }
    }
    if (hair.laid) {
      for (const [item4, item5, item6] of [[22, 2, .75], [37, 2, 1], [48, 1.4, 1.5]]) {
        for (let index2 = 0; index2 < 5; index2++) {
          const value30 = item4 * skeletonValue1 * 8.28;
          const value31 = featuresHelper122(featuresHelper3(value2, item4 * skeletonValue1)) - .35 + index2 * .05;
          featuresController12.add(featuresHelper112(0) + item3 * (value30 - index2 * .1), value31, item3 * (item5 - index2 * .12), item6 * .55 - index2 * .1, .13, item3 * (item6 - index2 * .12));
        }
      }
    }
  }
  featuresController1.paint(drawing, value3, shadeColor(hair.color, .93), .95, .35);
  featuresController12.paint(drawing, value3, shadeColor(hair.color, .93), .9, .4);
  if (skeletonSettings2[hair.style] && hair.style !== "cornrows") {
    const items = [hair.color, value8].map(item14 => ({
      q: item14,
      nap: new FeaturesController1(),
      glint: new FeaturesController1()
    }));
    const value32 = hair.style === "buzz" || hair.style === "mohawk" || hair.style === "frohawk";
    for (let index3 = 6.2; index3 < (value32 ? 23 : 17.4); index3 += .34) {
      for (let index4 = -25.9 + appearanceRandom.next() * .4; index4 < 26; index4 += .42) {
        const value33 = index3 + appearanceRandom.range(-.16, .16);
        const value34 = index4 + appearanceRandom.range(-.18, .18);
        const ratio4 = value34 / 8.28;
        if (value33 - featuresHelper3(value2, ratio4) < .12 || Math.abs(ratio4) > .8 && Math.abs(ratio4) < 1.62 && featuresHelper4(value2, ratio4, value33) < .14) {
          continue;
        }
        const value35 = featuresHelper9(hair.style, ratio4, value33, 2);
        if (value35 < .06 || appearanceRandom.next() > .35 + value35) {
          continue;
        }
        const value36 = proportionsHelper5(.16, .46, value35);
        const value37 = .32 * Math.sin(ratio4) + appearanceRandom.range(-.18, .18);
        items[apply2(ratio4, value33) > .5 ? 1 : 0][appearanceRandom.next() < .7 ? "nap" : "glint"].add(value34 + skeletonLimit8 / 2, featuresHelper122(value33), -value37 * value36, value36, proportionsHelper5(.05, .085, value35));
      }
    }
    for (const {
      q: item7,
      nap,
      glint
    } of items) {
      nap.paint(drawing, value3, shadeColor(item7, .8), .62, .32);
      glint.paint(drawing, value3, shadeColor(item7, colorBrightness(item7) < .25 ? 1.2 : 1.12), .4, .42);
    }
  }
  for (const item8 of value4.shave) {
    for (const [item9, item10, item11] of [[drawing, shadeColor(skin, 1.05), .36], [value3, proportionsHelper23(-.7), .34]]) {
      item9.strokeStyle = item10;
      item9.lineWidth = item11;
      item9.lineCap = "round";
      item9.lineJoin = "miter";
      item9.beginPath();
      for (const [item12, item13] of item8) {
        item9.lineTo(featuresHelper112(item12 * skeletonValue1), featuresHelper122(item13));
      }
      item9.stroke();
    }
  }
}
function featuresHelper16(value, value2, value3, value4, value5, value6, iterator) {
  const {
    hair,
    facialHair,
    skin
  } = value5.look;
  const matches = facialHair === "stubble";
  const matches2 = facialHair === "chinstrap";
  const value7 = featuresHelper14(matches ? shadeColor(shadeColor(hair.color, .72, "#2b2a44"), .9, skin) : shadeColor(shadeColor(featuresHelper8(hair.color), .93), proportionsHelper5(1, .7, proportionsHelper6(.25, .5, colorBrightness(hair.color))), skin));
  const featuresHelper112 = featuresHelper11;
  const featuresHelper122 = featuresHelper12;
  featuresHelper13(value, value2, (x, y, z) => {
    const value19 = Math.abs(x);
    const value20 = featuresHelper6(facialHair, value6, Math.sin(value19) * 9, y, value19);
    z[0] = value7[0];
    z[1] = value7[1];
    z[2] = value7[2];
    z[3] = matches ? .4 * proportionsHelper6(.6, -.9, value20) : matches2 ? .95 * proportionsHelper6(.12, -.2, value20) : .9 * proportionsHelper6(.3, -.45, value20);
  });
  if (!value4) {
    return;
  }
  const featuresController1 = new FeaturesController1();
  const value8 = value6.mouth.y;
  const value9 = matches2 ? .1 : matches ? .5 : .85;
  for (let index = -2.6; index < 12.4; index += matches ? .3 : .26) {
    for (let index2 = .12; index2 < 13.4; index2 += matches ? .33 : .27) {
      for (const item of [1, -1]) {
        const value10 = index + iterator.range(-.13, .13);
        const value11 = index2 + iterator.range(-.13, .13);
        const ratio = value11 / 8.28;
        const value12 = Math.sin(ratio) * 9;
        const value13 = featuresHelper6(facialHair, value6, value12, value10, ratio);
        const value14 = iterator.next();
        if (value13 > value9 * value14 * value14 || !matches && value13 < -.75 || Math.hypot(value12 / (value6.mouth.w + .45), (value10 - value8) / .95) < 1) {
          continue;
        }
        const value15 = proportionsHelper6(value8 + .4, value8 + .9, value10) * proportionsHelper6(value6.mouth.w + 1.2, value6.mouth.w, value12);
        const value16 = matches ? iterator.range(.16, .3) : iterator.range(.3, .62) * proportionsHelper6(value9 + .2, -.3, value13) + .1;
        const value17 = proportionsHelper5(.3, .75, value15) * value16;
        const value18 = proportionsHelper5(1, .7, value15) * value16;
        featuresController1.add(featuresHelper112(item * ratio), featuresHelper122(value10), item * value17, value18, matches ? .085 : .1);
      }
    }
  }
  featuresController1.paint(value, value3, shadeColor(hair.color, matches ? .55 : .86), matches ? .62 : .9, matches ? .3 : .4);
}
const featuresValue3 = Math.PI * 2;
const featuresLimit1 = 8;
// Fit hair and facial hair to the head field at the selected detail, compress strands beneath headwear and attach moving sections to spring bones.
class HairMeshBuilder {
  constructor(mesh, head, body, skeleton, springs, atlas, detail, rootColor, tipColor, seed, headwear2, coatClearance) {
    this.g = mesh;
    this.H = head;
    this.b = body;
    this.skel = skeleton;
    this.springs = springs;
    this.atlas = atlas;
    this.detail = detail;
    this.hat = headwear2;
    this.coat = coatClearance;
    this.cran = head.cran;
    const toRGB = value4 => {
      const color = new Color(value4);
      return [color.r, color.g, color.b];
    };
    this.root = toRGB(featuresHelper8(rootColor));
    this.tip = tipColor ? toRGB(tipColor) : this.root;
    this.rnd = new AppearanceRandom(seed);
    mesh.pen = {
      ...mesh.pen,
      r: this.root[0],
      g: this.root[1],
      b: this.root[2],
      spec: .34,
      gloss: .55,
      skin: 0,
      ink: .85,
      bone: facesValue1.head,
      mat: proportionsSettings2.hair
    };
    mesh.pen.u = mesh.pen.v = 0;
  }
  cran;
  root;
  tip;
  rnd;
  rects = new Map();
  painted(key, width, height, density, paint) {
    let rect = this.rects.get(key);
    if (!rect) {
      this.rects.set(key, rect = this.atlas.rect(width, height, density, paint));
    }
    return rect;
  }
  get streak() {
    return this.painted("streak", .2, .2, 1200, featuresHelper28);
  }
  get rope() {
    return this.painted("rope", .02, .36, 1400, featuresHelper32);
  }
  get plait() {
    return this.painted("plait", .024, .36, 1400, featuresHelper33);
  }
  get curl() {
    return this.painted("curl", .13, .13, 1300, featuresHelper29);
  }
  get lock() {
    return this.painted("lock", .1, .13, 1100, featuresHelper30);
  }
  get nap() {
    return this.painted("nap", .12, .12, 1100, featuresHelper31);
  }
  plain(outUV) {
    outUV[0] = this.streak.w * .985;
    outUV[1] = this.streak.h * .5;
  }
  across(phase) {
    return Math.abs((phase % 2 + 2) % 2 - 1) * this.streak.w * .955;
  }
  n(baseCount, minimum = 1) {
    return Math.max(minimum, Math.round(baseCount * [.5, .72, 1.2, 2][this.detail]));
  }
  over(azimuth, y) {
    return featuresHelper4(this.H, azimuth, y);
  }
  press(azimuth, y) {
    let retainedScale = 1;
    const {
      lid,
      band,
      bandH: bandHeight = 1.6
    } = this.hat;
    if (lid) {
      retainedScale *= proportionsHelper6(lid(azimuth) + .4, lid(azimuth) - 3.4, y);
    }
    if (band) {
      retainedScale *= proportionsHelper5(.08, 1, proportionsHelper6(bandHeight * .7, bandHeight + 2.6, Math.abs(y - band(azimuth))));
    }
    return retainedScale;
  }
  tuck(point, azimuth) {
    const retainedScale = this.press(azimuth, point[1]);
    const cranium = this.cran;
    const step = .25;
    if (retainedScale >= 1) {
      return;
    }
    const targetDistance = proportionsHelper5(.1, cranium(point[0], point[1], point[2]), retainedScale);
    for (let index16 = 0; index16 < 4; index16++) {
      const value4 = cranium(point[0], point[1], point[2]);
      const value5 = featuresHelper17([cranium(point[0] + step, point[1], point[2]) - value4, cranium(point[0], point[1] + step, point[2]) - value4, cranium(point[0], point[1], point[2] + step) - value4]);
      for (let index17 = 0; index17 < 3; index17++) {
        point[index17] -= value5[index17] * (value4 - targetDistance);
      }
    }
  }
  hidden(azimuth, y) {
    return !!this.hat.lid && y > this.hat.lid(azimuth) + .7;
  }
  color(range, sampleColor) {
    const colors = this.g.col;
    const rootRGB = this.root;
    const tipRGB = this.tip;
    this.g.each(range, (x, y, z, w) => {
      const [value4, value5] = sampleColor(x, y, z, w);
      const value6 = proportionsHelper4(value4);
      for (let index16 = 0; index16 < 3; index16++) {
        colors[x * 3 + index16] = proportionsHelper5(rootRGB[index16], tipRGB[index16], value6) * value5;
      }
    });
  }
  whole(range, directionAt = (x, y, z) => [x, Math.max(y - 12, 0), z + 1.2], strength = 1) {
    const {
      pos: positions2,
      aux: faceAttributes,
      ink
    } = this.g;
    const {
      band
    } = this.hat;
    for (let index16 = range.v0; index16 < range.v1; index16++) {
      if (faceAttributes[index16 * 4] < 0) {
        continue;
      }
      const value4 = positions2[index16 * 3];
      const value5 = positions2[index16 * 3 + 1];
      const value6 = positions2[index16 * 3 + 2];
      const value7 = featuresHelper17(directionAt(value4, value5, value6));
      const value8 = band ? this.press(skeletonHelper14(value4, value6), value5) : 1;
      if (value8 < .99 && this.cran(value4, value5, value6) < 2) {
        ink[index16] *= proportionsHelper6(.72, .99, value8);
      }
      faceAttributes[index16 * 4] = -1;
      faceAttributes[index16 * 4 + 1] = value7[0] * strength;
      faceAttributes[index16 * 4 + 2] = value7[1] * strength;
      faceAttributes[index16 * 4 + 3] = value7[2] * strength;
      this.g.srf[index16 * 3] *= proportionsHelper6(.16, .6, value7[1] + .36 * (proportionsHelper11(40 + 7 * Math.atan2(value7[0], value7[2]), 5, 5) - .5));
    }
  }
  shell(options2) {
    const {
      g: mesh
    } = this;
    const rings = this.detail > 1 ? options2.rings : undefined;
    const softness = options2.soft ?? 1.7;
    const minLift = [.2, .15, .08, .05][this.detail];
    const columns = this.n(options2.cols ?? 38, 20);
    const rows = rings ? this.n(22) : this.n(options2.rows ?? 16, 9);
    const savedHull = mesh.hull;
    mesh.hull = savedHull && options2.ink !== false;
    const center = [0, 11.6, -.8];
    const minElevation = -.98;
    const lineOffset = options2.line ?? 0;
    const cosPole = Math.cos(options2.pole ?? 0);
    const sinPole = Math.sin(options2.pole ?? 0);
    const grooves = options2.grooves ? Math.min(options2.grooves, columns / 6) : 0;
    const flowTarget = options2.flow ?? [0, 9, -40];
    const flowAngle = featuresHelper24(center, flowTarget);
    const angleAt = options2.sym ? (x, y, z) => flowAngle(Math.abs(x), y, z) : flowAngle;
    const stride = columns + 1;
    const surfaceData = new Float32Array((rows + 1) * stride * 2);
    const hairlineMargin = (x, y, z) => {
      let result2 = this.over(x, z) - lineOffset;
      if (options2.keep) {
        result2 = Math.min(result2, -options2.keep(x, z));
      }
      if (options2.keepX) {
        result2 = Math.min(result2, options2.keepX - Math.abs(y));
      }
      return result2;
    };
    let lastRadius = 8.6;
    const writePoint = (x, y, z) => {
      const ratio = x / rows;
      const value5 = (y / columns - .5) * featuresValue3;
      const value6 = rings ? Math.PI / 2 - (rows - x) * rings[0] * (1 + .05 * Math.sin(value5 * 3) + .035 * Math.sin(value5 * 7 + 1)) : proportionsHelper5(minElevation, Math.PI / 2, ratio * (1.12 - .12 * ratio));
      const cosine = Math.cos(value6);
      const value7 = Math.sin(value5) * cosine;
      const sine = Math.sin(value6);
      const value8 = Math.cos(value5) * cosine;
      const value9 = sine * cosPole + value8 * sinPole;
      const value10 = value8 * cosPole - sine * sinPole;
      if (!y) {
        lastRadius = 8.6;
      }
      let lastRadius2 = lastRadius;
      for (let index17 = y ? 3 : 7; index17 > 0; index17--) {
        lastRadius2 -= this.cran(center[0] + value7 * lastRadius2, center[1] + value9 * lastRadius2, center[2] + value10 * lastRadius2) * .92;
      }
      lastRadius = lastRadius2;
      const value11 = center[0] + value7 * lastRadius2;
      const value12 = center[1] + value9 * lastRadius2;
      const value13 = center[2] + value10 * lastRadius2;
      const value14 = skeletonHelper14(value11, value13);
      const value15 = hairlineMargin(value14, value11, value12);
      const value16 = grooves ? Math.abs(Math.sin(angleAt(value11, value12, value13) * grooves)) : 1;
      const value17 = rings ? 1 - (rows - x) % 2 : grooves ? Math.pow(value16, .7) : 1;
      const value18 = proportionsHelper6(-.1, softness, value15);
      const value19 = minLift + value18 * Math.max(0, (options2.rise(value14, value12, value15, value11, value13) + (rings ? value17 * rings[1] : 0)) * this.press(value14, value12) * proportionsHelper5(1, value17, options2.depth ?? .25) - minLift);
      surfaceData[(x * stride + y) * 2] = value15;
      surfaceData[(x * stride + y) * 2 + 1] = value17;
      z[0] = value11 + value7 * value19;
      z[1] = value12 + value9 * value19;
      z[2] = value13 + value10 * value19;
    };
    const shellRange = mesh.grid(rows, columns, writePoint);
    mesh.gridNormals(shellRange, rows, columns, true);
    for (let index16 = 0; index16 <= columns; index16++) {
      const value4 = (shellRange.v0 + rows * stride + index16) * 3;
      mesh.nrm[value4] = 0;
      mesh.nrm[value4 + 1] = cosPole;
      mesh.nrm[value4 + 2] = -sinPole;
    }
    if (options2.nap) {
      this.naps(shellRange);
    } else {
      mesh.map(shellRange, this.streak, (item29, index17, item30, item31, item32) => {
        item32[0] = this.across(angleAt(index17, item30, item31) * 2 / Math.PI);
        item32[1] = this.streak.h * proportionsHelper4(Math.hypot((options2.sym ? Math.abs(index17) : index17) - flowTarget[0], item30 - flowTarget[1], item31 - flowTarget[2]) / 34);
      });
    }
    this.color(shellRange, (x, y, z) => {
      const value5 = (x - shellRange.v0) * 2;
      const value6 = surfaceData[value5];
      const value7 = proportionsHelper6(.2, 1.5, value6);
      return [options2.tips ? options2.tips(0, z, value6) : 0, proportionsHelper5(1, proportionsHelper5(.62, 1.05, surfaceData[value5 + 1]), value7) * (options2.tone ?? 1)];
    });
    const shine = options2.shine ?? 1;
    mesh.each(shellRange, (x, y, z, w) => {
      const value5 = surfaceData[(x - shellRange.v0) * 2 + 1];
      const value6 = surfaceData[(x - shellRange.v0) * 2];
      const value7 = angleAt(y, z, w);
      const value8 = shine * proportionsHelper7(z, 18.6 + Math.sin(value7 * 5) * .6 - Math.abs(y) * .22, 1.5) * proportionsHelper6(-6, 1, w) * proportionsHelper6(.25, .8, value5) * proportionsHelper6(.4, 1.6, value6);
      for (let index17 = 0; index17 < 3; index17++) {
        mesh.col[x * 3 + index17] += value8 * (.035 + this.root[index17] * .85);
      }
      mesh.srf[x * 3] = 0;
      mesh.ink[x] *= proportionsHelper6(.5, softness * .8 + .5, value6);
    });
    mesh.clip(shellRange, (x, y, z, w) => {
      const value5 = skeletonHelper14(x, z);
      const value6 = w - shellRange.v0;
      let result2 = -(value6 < surfaceData.length / 2 ? surfaceData[value6 * 2] : hairlineMargin(value5, x, y));
      if (this.hat.lid) {
        result2 = Math.max(result2, y - this.hat.lid(value5) - .9);
      }
      return result2;
    }, stride);
    mesh.hull = savedHull;
    return shellRange;
  }
  naps(range) {
    const {
      g: mesh,
      nap: napRect
    } = this;
    const foldUV = value4 => Math.abs((value4 % 2 + 2) % 2 - 1) * .12;
    mesh.map(range, napRect, (item29, index16, item30, item31, item32) => {
      item32[0] = foldUV(skeletonHelper14(index16, item31) * 1.45);
      item32[1] = foldUV((item30 + Math.hypot(index16, item31) * -.6) / 7.5);
    });
  }
  loft(path, rows, columns, outwardAt, writeSection) {
    const {
      g: mesh
    } = this;
    const lastPoint = path.length - 1;
    const normals = [];
    const binormals = [];
    const pathFractions = new Float32Array((rows + 1) * (columns + 1));
    const section = new Float64Array(3);
    for (let index16 = 0; index16 <= lastPoint; index16++) {
      const value4 = path[Math.max(0, index16 - 1)];
      const value5 = path[Math.min(lastPoint, index16 + 1)];
      const value6 = featuresHelper17([value5[0] - value4[0], value5[1] - value4[1], value5[2] - value4[2]]);
      const value7 = outwardAt(path[index16], index16 / lastPoint);
      const apply3 = value9 => {
        const value10 = value9[0] * value6[0] + value9[1] * value6[1] + value9[2] * value6[2];
        return [value9[0] - value6[0] * value10, value9[1] - value6[1] * value10, value9[2] - value6[2] * value10];
      };
      let result2 = apply3(featuresHelper17(value7));
      const distance = Math.hypot(...result2);
      const value8 = proportionsHelper6(.15, .5, distance);
      if (index16 && value8 < 1) {
        result2 = featuresHelper22(apply3(normals[index16 - 1]), featuresHelper17(result2), value8);
      }
      result2 = featuresHelper17(result2);
      normals.push(result2);
      binormals.push(featuresHelper18(value6, result2));
    }
    const {
      lid,
      band
    } = this.hat;
    const compression = lid || band ? path.map(item29 => this.cran(...item29) < 1.7 ? proportionsHelper5(.25, 1, this.press(skeletonHelper14(item29[0], item29[2]), item29[1])) : 1) : undefined;
    const range = mesh.grid(rows, columns, (x, y, z) => {
      writeSection(x, y % columns, section);
      const value9 = proportionsHelper3(section[2] * lastPoint, 0, lastPoint - 1e-6);
      const rounded = Math.floor(value9);
      const value10 = value9 - rounded;
      const value11 = path[Math.max(0, rounded - 1)];
      const value12 = path[rounded];
      const value13 = path[rounded + 1];
      const value14 = path[Math.min(lastPoint, rounded + 2)];
      pathFractions[x * (columns + 1) + y] = section[2];
      const value15 = compression ? proportionsHelper5(compression[rounded], compression[rounded + 1], value10) : 1;
      for (let index17 = 0; index17 < 3; index17++) {
        z[index17] = value12[index17] + .5 * value10 * (value13[index17] - value11[index17] + value10 * (2 * value11[index17] - 5 * value12[index17] + 4 * value13[index17] - value14[index17] + value10 * (3 * (value12[index17] - value13[index17]) + value14[index17] - value11[index17]))) + proportionsHelper5(binormals[rounded][index17], binormals[rounded + 1][index17], value10) * section[0] + proportionsHelper5(normals[rounded][index17], normals[rounded + 1][index17], value10) * section[1] * value15;
      }
    });
    mesh.gridNormals(range, rows, columns, true);
    return {
      r: range,
      t: pathFractions,
      N: normals
    };
  }
  clump(path, halfWidth, depth, options2 = {}) {
    const {
      g: mesh,
      rnd: random,
      detail
    } = this;
    const ridges = Math.max(1, options2.ridges ?? [1, 1, 2, 3][detail]);
    const backSegments = detail > 2 ? 2 : 1;
    const rows = options2.rows ?? [3, 5, 7, 12][detail];
    const frontSamples = 2 * ridges + 1;
    const columns = frontSamples + backSegments;
    const laidFlat = options2.merge || options2.laid;
    const widestAt = options2.belly ?? .36;
    const rootScale = options2.root ?? (laidFlat ? .2 : .5);
    const tipScale = options2.tip ?? .34;
    const items = [];
    const items2 = [];
    const items3 = [];
    const value4 = !options2.roll && !options2.even && !options2.spike;
    const tipOffset = value4 && !options2.laid ? halfWidth * random.range(.25, .75) * (random.next() < .5 ? 1 : -1) : 0;
    for (let index16 = 0; index16 < frontSamples; index16++) {
      const value5 = index16 / ridges - 1 + (value4 && index16 && index16 < frontSamples - 1 ? random.range(-.32, .32) / ridges : 0);
      const magnitude = Math.sqrt(1 - value5 * value5);
      items.push(value5);
      items2.push(index16 % 2 ? Math.max(.72, magnitude) : .58 * magnitude);
      items3.push(index16 % 2 ? random.range(.86, 1) : 0);
    }
    for (let index17 = 0; index17 < frontSamples; index17 += 2) {
      items3[index17] = Math.min(items3[index17 - 1] ?? 1, items3[index17 + 1] ?? 1) - (index17 === 0 || index17 === frontSamples - 1 ? .16 : .12);
    }
    for (let index18 = 1; index18 <= backSegments; index18++) {
      items.push(1 - 2 * index18 / (backSegments + 1));
      items2.push(-.28);
      items3.push(.84);
    }
    if (options2.even) {
      for (let index19 = 0; index19 < items3.length; index19++) {
        items3[index19] = proportionsHelper5(1, items3[index19], .3);
      }
    }
    const tipFraction = value10 => (value10 - widestAt) / (1 - widestAt);
    const widthAt = value10 => value10 < widestAt ? proportionsHelper5(rootScale, 1, Math.sin(value10 / widestAt * Math.PI * .5)) : proportionsHelper5(tipScale, 1, options2.spike ? 1 - tipFraction(value10) : Math.pow(Math.cos(tipFraction(value10) * Math.PI * .5), .85));
    const depthAt = value10 => value10 < widestAt ? proportionsHelper5(laidFlat ? .06 : .7, 1, Math.sin(value10 / widestAt * Math.PI * .5)) : options2.spike ? 1 - tipFraction(value10) : Math.sqrt(Math.max(0, 1 - Math.pow(tipFraction(value10), 2.3)));
    const outward = options2.out;
    const outwardAt = typeof outward == "function" ? outward : outward ? () => outward : value10 => [value10[0], Math.max((value10[1] - 11) * .9, 0), value10[2] + 1];
    const phase = random.next() * featuresValue3;
    const pathSamples = options2.roll ? undefined : featuresHelper23(path, rows);
    const bandScales = this.hat.band && path.map(item29 => this.cran(...item29) < 1.6 ? proportionsHelper5(.2, 1, this.press(skeletonHelper14(item29[0], item29[2]), item29[1])) : 1);
    const {
      r: range,
      t: pathFractions,
      N: normals
    } = this.loft(path, rows, columns, outwardAt, (x, y, z) => {
      const value10 = pathSamples ? pathSamples[x] : x / rows;
      const value11 = items[y] * halfWidth * widthAt(value10) + tipOffset * Math.max(0, tipFraction(value10)) ** 2;
      const value12 = items2[y] * depth * depthAt(value10) * (bandScales ? bandScales[Math.round(value10 * (path.length - 1))] : 1);
      const value13 = options2.roll ? phase + options2.roll * featuresValue3 * value10 : 0;
      z[0] = options2.roll ? value11 * Math.cos(value13) - value12 * Math.sin(value13) : value11;
      z[1] = options2.roll ? value11 * Math.sin(value13) + value12 * Math.cos(value13) : value12;
      z[2] = value10 * proportionsHelper5(1, items3[y], value10 * value10);
    });
    const length = featuresHelper19(path);
    const stride = columns + 1;
    const columnOf = value10 => (value10 - range.v0) % stride % columns;
    const value6 = random.next() < .5 ? 0 : .5;
    const flipUV = random.next() < .5;
    const {
      lock: lockRect
    } = this;
    const metresPerUnit = this.H.sc;
    const normalBlend = options2.even ? .8 : options2.laid ? .5 : options2.roll ? 0 : .28;
    const lastPoint = path.length - 1;
    if (normalBlend) {
      for (let index20 = range.v0; index20 < range.v0 + (rows + 1) * stride; index20++) {
        if (columnOf(index20) < frontSamples) {
          const value7 = index20 * 3;
          const normal = normals[Math.min(lastPoint, Math.round(pathFractions[index20 - range.v0] * lastPoint))];
          const value8 = featuresHelper17([proportionsHelper5(mesh.nrm[value7], normal[0], normalBlend), proportionsHelper5(mesh.nrm[value7 + 1], normal[1], normalBlend), proportionsHelper5(mesh.nrm[value7 + 2], normal[2], normalBlend)]);
          mesh.nrm[value7] = value8[0];
          mesh.nrm[value7 + 1] = value8[1];
          mesh.nrm[value7 + 2] = value8[2];
        }
      }
    }
    for (let index21 = 0; index21 <= columns; index21++) {
      const value9 = (range.v0 + rows * stride + index21) * 3;
      for (let index22 = 0; index22 < 3; index22++) {
        mesh.nrm[value9 + index22] = mesh.nrm[value9 - stride * 3 + index22];
      }
    }
    mesh.map(range, lockRect, (item29, index23, item30, item31, item32) => {
      const ratio = (items[columnOf(item29)] + 1) / 2;
      item32[0] = lockRect.w * (value6 + proportionsHelper5(.015, .485, flipUV ? 1 - ratio : ratio));
      item32[1] = lockRect.h * proportionsHelper5(.01, .99, pathFractions[item29 - range.v0]);
    });
    const light = options2.light ?? 1;
    const shadow = options2.deep ?? .64;
    this.color(range, value10 => {
      const value11 = columnOf(value10);
      const pathFraction = pathFractions[value10 - range.v0];
      const value12 = value11 < frontSamples && value11 % 2 === 0;
      mesh.met[value10 * 3] = (items[value11] + 1) * halfWidth * metresPerUnit;
      mesh.met[value10 * 3 + 1] = pathFraction * length * metresPerUnit;
      mesh.srf[value10 * 3] = value11 < frontSamples ? options2.spike ? .05 : options2.laid ? .1 : .16 : 0;
      mesh.ink[value10] = (options2.ink ?? .5) * (laidFlat ? proportionsHelper6(.12, .5, pathFraction) : proportionsHelper5(.55, 1, proportionsHelper6(0, .3, pathFraction))) * (options2.laid ? proportionsHelper6(1, .7, pathFraction) : 1);
      return [options2.tips ? options2.tips(pathFraction) : 0, light * proportionsHelper5(shadow, 1.03, proportionsHelper6(0, .34, pathFraction)) * (value11 >= frontSamples ? .62 : value12 ? .8 : 1.05)];
    });
    if (options2.chain) {
      this.hang(range, options2.chain, value10 => pathFractions[value10 - range.v0] * length + (options2.from ?? 0));
    }
    return range;
  }
  *cloud(options2) {
    const {
      g: mesh
    } = this;
    const savedHull = mesh.hull;
    const fromDirection = featuresHelper17(options2.from);
    const toDirection = featuresHelper17(options2.to);
    const value4 = featuresHelper17(featuresHelper21(fromDirection, toDirection));
    const value5 = featuresHelper17(featuresHelper21(fromDirection, toDirection, -1));
    const value6 = featuresHelper18(value4, value5);
    const ratio = 1 / Math.tan(Math.acos(proportionsHelper3(fromDirection[0] * value4[0] + fromDirection[1] * value4[1] + fromDirection[2] * value4[2], -1, 1)) / 2);
    const directionAt = (first, second) => {
      const value27 = 2 * Math.atan2(ratio * Math.sin(first / 2), Math.cos(first / 2));
      const value28 = Math.exp(second);
      const value29 = value28 * Math.cos(value27);
      const value30 = value28 * Math.sin(value27);
      const value31 = 1 - value29;
      const ratio4 = ratio / (value31 * value31 + value30 * value30);
      const value32 = ((1 + value29) * value31 - value30 * value30) * ratio4;
      const value33 = (value30 * value31 + (1 + value29) * value30) * ratio4;
      const value34 = value32 * value32 + value33 * value33;
      const ratio5 = 1 / (1 + value34);
      const value35 = 2 * value32 * ratio5;
      const value36 = 2 * value33 * ratio5;
      const value37 = (value34 - 1) * ratio5;
      return [value5[0] * value35 + value6[0] * value36 + value4[0] * value37, value5[1] * value35 + value6[1] * value36 + value4[1] * value37, value5[2] * value35 + value6[2] * value36 + value4[2] * value37];
    };
    const {
      rows,
      cols: columns
    } = options2;
    const [value7, value8] = options2.reach ?? [-1.35, 1.3];
    const halfArc = options2.arc / 360 * Math.PI;
    const stride = columns + 1;
    const vertexCount = (rows + 1) * stride;
    const heights = new Float32Array(vertexCount);
    const valleyWeights = new Float32Array(vertexCount);
    const positions2 = new Float32Array(vertexCount * 3);
    const lobes = options2.lobes.map(({
      p: item29,
      r: item30
    }) => {
      const value27 = featuresHelper21(item29, options2.c, -1);
      return {
        x: value27,
        q: value27[0] * value27[0] + value27[1] * value27[1] + value27[2] * value27[2] - item30 * item30
      };
    });
    const value9 = directionAt(Math.PI, 0);
    const value10 = featuresHelper21(directionAt(Math.PI + .01, 0), value9, -1);
    const value11 = featuresHelper21(directionAt(Math.PI, .01), value9, -1);
    const value12 = featuresHelper18(value10, value11);
    const flipWinding = value12[0] * value9[0] + value12[1] * value9[1] + value12[2] * value9[2] < 0;
    for (let index16 = 0; index16 < vertexCount; index16++) {
      const value13 = index16 % stride;
      const ratio2 = (index16 - value13) / stride;
      const value14 = directionAt(Math.PI + proportionsHelper5(-halfArc, halfArc, value13 / columns), proportionsHelper5(value7, value8, ratio2 / rows));
      const [value15, value16] = options2.ground(value14);
      if (index16 % 1200 === 1199) {
        yield;
      }
      let result2 = value15 + value16;
      let result22 = result2;
      let result3 = result2 - 9;
      for (const {
        x: lobe,
        q: lobe2
      } of lobes) {
        const value17 = value14[0] * lobe[0] + value14[1] * lobe[1] + value14[2] * lobe[2];
        const value18 = value17 * value17 - lobe2;
        if (value17 <= 0 || value18 <= 0) {
          continue;
        }
        const value19 = value17 + Math.sqrt(value18);
        result2 = proportionsHelper9(result2, value19, .55);
        if (value19 > result22) {
          result3 = result22;
          result22 = value19;
        } else {
          if (value19 > result3) {
            result3 = value19;
          }
        }
      }
      heights[index16] = result2 - value15;
      valleyWeights[index16] = 1 - proportionsHelper4((result22 - result3) / 1.15);
      for (let index17 = 0; index17 < 3; index17++) {
        positions2[index16 * 3 + index17] = options2.c[index17] + value14[index17] * value15;
      }
    }
    if (this.detail < 2) {
      const value20 = heights.slice();
      for (let index18 = 0; index18 < vertexCount; index18++) {
        const value21 = index18 % stride;
        heights[index18] = Math.min(value20[index18], (value20[value21 ? index18 - 1 : index18] + value20[value21 < columns ? index18 + 1 : index18] + value20[index18 >= stride ? index18 - stride : index18] + value20[index18 < vertexCount - stride ? index18 + stride : index18]) / 4 + .45);
      }
    }
    for (let index19 = 0; index19 < vertexCount; index19++) {
      const value22 = featuresHelper17([positions2[index19 * 3] - options2.c[0], positions2[index19 * 3 + 1] - options2.c[1], positions2[index19 * 3 + 2] - options2.c[2]]);
      for (let index20 = 0; index20 < 3; index20++) {
        positions2[index19 * 3 + index20] += value22[index20] * heights[index19];
      }
    }
    yield;
    mesh.hull = savedHull && !options2.under;
    const range = mesh.grid(rows, columns, (x, y, z) => {
      const value27 = (x * stride + y) * 3;
      z[0] = positions2[value27];
      z[1] = positions2[value27 + 1];
      z[2] = positions2[value27 + 2];
    }, flipWinding);
    mesh.gridNormals(range, rows, columns, false, flipWinding);
    mesh.each(range, (x, y, z, w) => {
      const value27 = x * 3;
      const value28 = featuresHelper17([y - options2.c[0], z - options2.c[1], w - options2.c[2]]);
      const value29 = featuresHelper17([mesh.nrm[value27] * .62 + value28[0] * .45, mesh.nrm[value27 + 1] * .62 + value28[1] * .45, mesh.nrm[value27 + 2] * .62 + value28[2] * .45]);
      mesh.nrm[value27] = value29[0];
      mesh.nrm[value27 + 1] = value29[1];
      mesh.nrm[value27 + 2] = value29[2];
    });
    const {
      curl: curlRect
    } = this;
    const columnLengths = new Float32Array(stride);
    const rowLengths = new Float32Array(rows + 1);
    const apply3 = value27 => Math.abs(value27 % 2 - 1);
    const vertexDistance = (first, second) => Math.hypot(mesh.pos[first * 3] - mesh.pos[second * 3], mesh.pos[first * 3 + 1] - mesh.pos[second * 3 + 1], mesh.pos[first * 3 + 2] - mesh.pos[second * 3 + 2]);
    for (let index21 = 0; index21 < vertexCount; index21++) {
      const value23 = index21 % stride;
      const ratio3 = (index21 - value23) / stride;
      const value24 = range.v0 + index21;
      if (value23) {
        columnLengths[value23] += vertexDistance(value24, value24 - 1) / (rows + 1);
      }
      if (ratio3) {
        rowLengths[ratio3] += vertexDistance(value24, value24 - stride) / stride;
      }
    }
    const apply4 = values2 => {
      const value27 = values2.length - 1;
      const float32Array = new Float32Array(value27 + 1);
      for (let index22 = 1; index22 <= value27; index22++) {
        values2[index22] += values2[index22 - 1];
      }
      const value28 = 1 + 2 * Math.max(1, Math.round((values2[value27] / featuresLimit1 - 1) / 2));
      for (let index23 = 1, index24 = 0, index25 = 0; index23 <= value28; index23++, index24 = index25) {
        for (index25 = index23 < value28 ? index24 + 1 : value27; index23 < value28 && index25 < value27 - value28 + index23 && values2[index25] < values2[value27] * index23 / value28;) {
          index25++;
        }
        for (let index26 = index24; index26 <= index25; index26++) {
          float32Array[index26] = index23 - 1 + (values2[index26] - values2[index24]) / (values2[index25] - values2[index24] || 1);
        }
      }
      return float32Array;
    };
    const value25 = apply4(columnLengths);
    const value26 = apply4(rowLengths);
    mesh.map(range, curlRect, (item29, index22, item30, item31, item32) => {
      const value27 = item29 - range.v0;
      item32[0] = apply3(value25[value27 % stride]) * curlRect.w;
      item32[1] = apply3(value26[Math.floor(value27 / stride)]) * curlRect.h;
    });
    this.color(range, (x, y, z, w) => {
      const value27 = x - range.v0;
      mesh.srf[x * 3] = .05;
      mesh.ink[x] *= proportionsHelper6(.5, 1.5, heights[value27]);
      return [options2.tips ? options2.tips(y, z, w) : 0, proportionsHelper5(1.06, .5, Math.pow(valleyWeights[value27], 1.3)) * proportionsHelper5(.8, 1, proportionsHelper6(0, 1.6, heights[value27])) * (options2.under ?? 1)];
    });
    mesh.cull(range, value27 => heights[value27 - range.v0] < -.1);
    mesh.hull = savedHull;
    return range;
  }
  twist(path, radius, options2) {
    const {
      g: mesh,
      rnd: random
    } = this;
    const length = featuresHelper19(path);
    const desiredRows = length / options2.turn * [2, 3, 4, 6][this.detail];
    const rows = Math.max(3, Math.min([4, 6, options2.laid ? 15 : 10, 30][this.detail], Math.round(desiredRows)));
    const columns = [4, 4, 5, 6][this.detail];
    const matches = rows * options2.turn > 2.6 * length;
    const depthScale = matches ? proportionsHelper5(.94, options2.flat ?? .66, proportionsHelper6(.55, .9, rows / desiredRows)) : .94;
    const phase = random.next() * featuresValue3;
    const tipFraction = Math.min(.4, radius / length);
    const metresPerUnit = this.H.sc;
    const taper = value6 => (options2.shape ? options2.shape(value6) : 1) * (value6 > 1 - tipFraction ? Math.sqrt(Math.max(0, 1 - ((value6 - 1 + tipFraction) / tipFraction) ** 2)) : 1);
    const pathSamples = matches ? undefined : featuresHelper23(path, rows - 1);
    const {
      r: range,
      t: pathFractions
    } = this.loft(path, rows, columns, value6 => [value6[0], (value6[1] - 11) * .9, value6[2] + 1], (x, y, z) => {
      const value6 = x === rows ? 1 : x === rows - 1 ? 1 - tipFraction * .4 : (pathSamples ? pathSamples[x] : x / (rows - 1)) * (1 - tipFraction * .4);
      const value7 = y / columns * featuresValue3 + Math.PI / 6;
      const value8 = matches ? phase + value6 * length * featuresValue3 / options2.turn : 0;
      const value9 = -Math.cos(value7) * radius * taper(value6);
      const value10 = Math.sin(value7) * radius * depthScale * taper(value6);
      z[0] = value9 * Math.cos(value8) - value10 * Math.sin(value8);
      z[1] = value9 * Math.sin(value8) + value10 * Math.cos(value8);
      z[2] = value6;
    });
    const useLock = depthScale < .8;
    const {
      rope: ropeRect,
      lock: lockRect
    } = this;
    const stride = columns + 1;
    for (let index16 = 0; index16 <= columns; index16++) {
      const value4 = (range.v0 + rows * stride + index16) * 3;
      const value5 = featuresHelper17(featuresHelper21(path[path.length - 1], path[path.length - 2], -1));
      for (let index17 = 0; index17 < 3; index17++) {
        mesh.nrm[value4 + index17] = value5[index17];
      }
    }
    const apply3 = value6 => Math.abs((value6 - range.v0) % stride / columns * 2 - 1);
    if (useLock) {
      mesh.map(range, lockRect, (item29, index18, item30, item31, item32) => {
        item32[0] = lockRect.w * .5 * proportionsHelper5(.05, .95, apply3(item29));
        item32[1] = lockRect.h * proportionsHelper5(.05, .8, pathFractions[item29 - range.v0]);
      });
    } else {
      mesh.map(range, ropeRect, (item29, index18, item30, item31, item32) => {
        item32[0] = ropeRect.w * apply3(item29);
        item32[1] = proportionsHelper3(pathFractions[item29 - range.v0] * length * (options2.laid ? .0135 : .0085), .002, .358);
      });
    }
    this.color(range, value6 => {
      const pathFraction = pathFractions[value6 - range.v0];
      const value7 = Math.abs(Math.sin((value6 - range.v0) % stride / columns * featuresValue3 + Math.PI / 6));
      mesh.met[value6 * 3] = apply3(value6) * radius * 3 * metresPerUnit;
      mesh.met[value6 * 3 + 1] = pathFraction * length * metresPerUnit;
      mesh.srf[value6 * 3] = .05;
      mesh.ink[value6] = (options2.ink ?? .5) * (options2.laid ? proportionsHelper6(.05, .3, pathFraction) : 1);
      return [options2.tips ? options2.tips(pathFraction) : 0, (options2.light ?? 1) * proportionsHelper5(options2.laid ? 1 : .66, 1.03, proportionsHelper6(0, .3, pathFraction)) * (useLock ? proportionsHelper5(1.06, .6, value7 * value7) : options2.laid ? proportionsHelper5(.55, 1.05, proportionsHelper6(.05, .75, value7)) : 1)];
    });
    if (options2.chain) {
      this.hang(range, options2.chain, value6 => pathFractions[value6 - range.v0] * length + (options2.from ?? 0));
    }
    return range;
  }
  braid(path, radius, options2) {
    const {
      g: mesh
    } = this;
    const length = featuresHelper19(path);
    const linkLength = options2.link ?? radius * 1.2;
    const links = length / linkLength;
    const rows = Math.max(3, Math.min([5, 8, 14, 46][this.detail], Math.round(links * (this.detail > 2 ? 1.5 : 1))));
    const columns = [4, 4, 5, 6][this.detail];
    const weaveAmount = .26 * proportionsHelper6(.75, 1, rows / links);
    const tipFraction = Math.min(.3, radius * 1.4 / length);
    const metresPerUnit = this.H.sc;
    const {
      plait: plaitRect
    } = this;
    const stride = columns + 1;
    const taper = value4 => (options2.shape ? options2.shape(value4) : 1) * (value4 > 1 - tipFraction ? proportionsHelper5(1, .35, (value4 - 1 + tipFraction) / tipFraction) : 1);
    const cosines = new Float32Array((rows + 1) * stride);
    const pathSamples = weaveAmount < .02 ? featuresHelper23(path, rows) : undefined;
    const {
      r: range,
      t: pathFractions
    } = this.loft(path, rows, columns, value4 => [value4[0], (value4[1] - 11) * .9, value4[2] + 1], (x, y, z) => {
      const value4 = pathSamples ? pathSamples[x] : x / rows;
      const value5 = y / columns * featuresValue3;
      const cosine = Math.cos(value5);
      const value6 = taper(value4);
      cosines[x * stride + y] = cosine;
      if (y === 0) {
        cosines[x * stride + columns] = 1;
      }
      z[0] = -cosine * radius * value6 * (1 + Math.sign(cosine) * weaveAmount * Math.cos(Math.PI * value4 * length / linkLength));
      z[1] = Math.sin(value5) * radius * .72 * value6;
      z[2] = value4;
    });
    mesh.map(range, plaitRect, (item29, index16, item30, item31, item32) => {
      const value4 = item29 - range.v0;
      item32[0] = plaitRect.w * (.5 - .49 * cosines[value4]);
      item32[1] = proportionsHelper3(plaitRect.h - .0064 * (2 + pathFractions[value4] * length / linkLength), .001, .359);
    });
    this.color(range, value4 => {
      const pathFraction = pathFractions[value4 - range.v0];
      mesh.met[value4 * 3 + 1] = pathFraction * length * metresPerUnit;
      mesh.srf[value4 * 3] = .05;
      mesh.ink[value4] = (options2.ink ?? .5) * (options2.laid ? proportionsHelper6(0, .12, pathFraction) : 1);
      return [options2.tips ? options2.tips(pathFraction) : 0, (options2.light ?? 1) * proportionsHelper5(options2.laid ? .95 : .7, 1.04, proportionsHelper6(0, .25, pathFraction)) * proportionsHelper5(.86, 1, 1 - Math.abs(cosines[value4 - range.v0]) ** 3)];
    });
    if (options2.chain) {
      this.hang(range, options2.chain, value4 => pathFractions[value4 - range.v0] * length + (options2.from ?? 0));
    }
    return range;
  }
  cuff(path, fraction, radius, width, color, metal, chain, offset = 0) {
    const {
      g: mesh
    } = this;
    const savedPen = {
      ...mesh.pen
    };
    const [swatchU, swatchV] = this.atlas.swatch(color);
    const lastPoint = path.length - 1;
    const length = featuresHelper19(path);
    const margin = width * .55 * lastPoint / length;
    const center = proportionsHelper3(fraction * lastPoint, margin, lastPoint - margin);
    const pointAtOffset = value4 => {
      const value5 = proportionsHelper3(center + value4 * lastPoint / length, 0, lastPoint - 1e-6);
      const rounded = Math.floor(value5);
      return featuresHelper22(path[rounded], path[rounded + 1], value5 - rounded);
    };
    Object.assign(mesh.pen, {
      u: swatchU,
      v: swatchV,
      r: 1,
      g: 1,
      b: 1,
      spec: metal ? .9 : .2,
      gloss: metal ? .85 : .5,
      ink: .45,
      mat: metal ? proportionsSettings2.metal : proportionsSettings2.plain
    });
    const range = mesh.sweep([-1, -.72, .72, 1].map(item29 => pointAtOffset(item29 * width / 2)), value4 => {
      const value5 = radius * (value4 > .1 && value4 < .9 ? 1 : .86);
      return [value5, value5 * .92];
    }, this.n(5, 5), {
      up: featuresHelper17([pointAtOffset(0)[0], .1, pointAtOffset(0)[2] + 1])
    });
    if (chain) {
      this.hang(range, chain, () => fraction * length + offset);
    }
    Object.assign(mesh.pen, savedPen);
  }
  ball(center, axis, radius, halfLength, brightness = .7, tipMix = 0) {
    const {
      g: mesh
    } = this;
    const direction = featuresHelper17(axis);
    const rows = this.n(5, 4);
    const path = Array.from({
      length: rows + 1
    }, (first, second) => featuresHelper21(center, direction, -halfLength * Math.cos(Math.PI * second / rows)));
    const range = mesh.sweep(path, (first, second) => {
      const value4 = radius * Math.sin(Math.PI * second / rows);
      return [value4, value4];
    }, this.n(8, 6), {
      up: Math.abs(direction[1]) < .9 ? [0, 1, 0] : [0, 0, 1]
    });
    mesh.map(range, this.lock, (item29, index16, item30, item31, item32) => {
      item32[0] = this.lock.w * .25;
      item32[1] = this.lock.h * .5;
    });
    this.color(range, value4 => {
      mesh.srf[value4 * 3] = 0;
      mesh.ink[value4] = 0;
      return [tipMix, brightness];
    });
    return range;
  }
  fall(start, initialDirection, length, steps, options2 = {}) {
    const path = [start];
    const stepLength = length / steps;
    let direction = featuresHelper17(initialDirection);
    let [currentX, currentY, currentZ] = start;
    const {
      sc: metresPerUnit,
      oy: originY
    } = this.H;
    const clearance = options2.off ?? .5;
    for (let index16 = 1; index16 <= steps; index16++) {
      const ratio = index16 / steps;
      direction = featuresHelper17([direction[0] + (options2.pull?.[0] ?? 0) * stepLength, direction[1] - (options2.g ?? .12) * stepLength + (options2.pull?.[1] ?? 0) * stepLength, direction[2] + (options2.pull?.[2] ?? 0) * stepLength]);
      currentX += direction[0] * stepLength;
      currentY += direction[1] * stepLength;
      currentZ += direction[2] * stepLength;
      for (let index17 = 0; index17 < 2; index17++) {
        const value4 = this.cran(currentX, currentY, currentZ);
        const value5 = clearance * proportionsHelper6(0, .25, ratio);
        if (value4 < value5) {
          const value6 = this.cran(currentX + .2, currentY, currentZ) - value4;
          const value7 = this.cran(currentX, currentY + .2, currentZ) - value4;
          const value8 = this.cran(currentX, currentY, currentZ + .2) - value4;
          const ratio2 = (value5 - value4) / (Math.hypot(value6, value7, value8) || 1);
          currentX += value6 * ratio2;
          currentY += value7 * ratio2;
          currentZ += value8 * ratio2;
        }
        if (options2.body && currentY < 5) {
          const ratio3 = this.b.torso(currentX * metresPerUnit, currentY * metresPerUnit + originY, currentZ * metresPerUnit) / metresPerUnit;
          if (ratio3 < clearance + this.coat) {
            const apply3 = (x, y, z) => this.b.torso(x * metresPerUnit, y * metresPerUnit + originY, z * metresPerUnit) / metresPerUnit - ratio3;
            const value9 = apply3(currentX + .4, currentY, currentZ);
            const value10 = apply3(currentX, currentY + .4, currentZ);
            const value11 = apply3(currentX, currentY, currentZ + .4);
            const ratio4 = (clearance + this.coat - ratio3) / (Math.hypot(value9, value10, value11) || 1);
            currentX += value9 * ratio4;
            currentY += value10 * ratio4;
            currentZ += value11 * ratio4;
          }
        }
      }
      const value12 = path[index16 - 1];
      direction = featuresHelper17([currentX - value12[0], currentY - value12[1], currentZ - value12[2]]);
      path.push([currentX, currentY, currentZ]);
    }
    for (let index18 = 0; index18 < 2; index18++) {
      for (let index19 = 1, index20 = path[0]; index19 < steps; index19++) {
        const value13 = path[index19];
        path[index19] = featuresHelper22(value13, featuresHelper22(index20, path[index19 + 1], .5), .5);
        index20 = value13;
      }
    }
    if (options2.curl) {
      for (let index21 = 1; index21 <= steps; index21++) {
        const ratio5 = index21 / steps;
        const value14 = (options2.phase ?? 0) + ratio5 * length * .9;
        const value15 = path[index21];
        const value16 = options2.curl * proportionsHelper6(0, .4, ratio5);
        path[index21] = [value15[0] + Math.cos(value14) * value16, value15[1], value15[2] + Math.sin(value14) * value16];
      }
    }
    return path;
  }
  chain(namePrefix, path, options2) {
    const {
      sc: metresPerUnit,
      oy: originY
    } = this.H;
    const toBindSpace = value4 => [value4[0] * metresPerUnit, value4[1] * metresPerUnit + originY, value4[2] * metresPerUnit];
    const bones = [];
    const distances = [0];
    let parent = options2.parent ?? facesValue1.head;
    for (let index16 = 0; index16 + 1 < path.length; index16++) {
      parent = this.skel.add(`${namePrefix}${index16}`, parent, toBindSpace(path[index16]));
      bones.push(parent);
      distances.push(distances[index16] + featuresHelper20(path[index16 + 1], path[index16]));
    }
    this.springs.add(bones, toBindSpace(path[path.length - 1]), {
      limit: 1.1,
      ...options2,
      radius: (options2.radius ?? .8) * metresPerUnit
    });
    return {
      bones,
      at: distances
    };
  }
  bounce(name, range, pivot, massOptions, influenceAt) {
    const {
      g: mesh
    } = this;
    const {
      sc: metresPerUnit,
      oy: originY
    } = this.H;
    const bone = this.skel.add(name, facesValue1.head, [pivot[0] * metresPerUnit, pivot[1] * metresPerUnit + originY, pivot[2] * metresPerUnit]);
    this.springs.mass(bone, massOptions);
    mesh.each(range, (x, y, z, w) => {
      const value4 = proportionsHelper4(influenceAt(y, z, w, x));
      const value5 = x * 4;
      if (value4 > .004) {
        mesh.si[value5] = bone;
        mesh.sw[value5] = value4;
        mesh.si[value5 + 1] = facesValue1.head;
        mesh.sw[value5 + 1] = 1 - value4;
      }
    });
  }
  bell(namePrefix, range, angles, rootY, tipYAt, pointAt, options2, coordinatesOf) {
    const {
      g: mesh
    } = this;
    const {
      sc: metresPerUnit,
      oy: originY
    } = this.H;
    const toBindSpace = value4 => [value4[0] * metresPerUnit, value4[1] * metresPerUnit + originY, value4[2] * metresPerUnit];
    const count = angles.length;
    const angleStep = angles[1] - angles[0];
    const bones = angles.map((item29, index16) => this.skel.loose(`${namePrefix}${index16}`));
    this.springs.ring(bones, angles.map(item29 => ({
      root: toBindSpace(pointAt(item29, rootY)),
      tip: toBindSpace(pointAt(item29, tipYAt(item29))),
      out: [Math.sin(item29), 0, Math.cos(item29)]
    })), false, (x, y, z, w) => {
      w.fill(0);
      w[0] = facesValue1.head;
      w[1] = 1;
    }, options2);
    mesh.each(range, value4 => {
      const [value5, value6] = coordinatesOf(value4);
      const value7 = proportionsHelper6(0, .75, (rootY - value6) / (rootY - tipYAt(value5)));
      const value8 = proportionsHelper3((value5 - angles[0]) / angleStep, 0, count - 1);
      const minValue = Math.min(count - 2, Math.floor(value8));
      const value9 = value4 * 4;
      if (value7 > .004) {
        mesh.si[value9] = bones[minValue];
        mesh.sw[value9] = value7 * (1 - value8 + minValue);
        mesh.si[value9 + 1] = bones[minValue + 1];
        mesh.sw[value9 + 1] = value7 * (value8 - minValue);
        mesh.si[value9 + 2] = facesValue1.head;
        mesh.sw[value9 + 2] = 1 - value7;
      }
    });
  }
  hang(range, chain, distanceOf) {
    const {
      g: mesh
    } = this;
    const boneCount = chain.bones.length;
    this.g.each(range, value4 => {
      const value5 = distanceOf(value4);
      let result2 = 0;
      for (; result2 < boneCount - 1 && value5 > chain.at[result2 + 1];) {
        result2++;
      }
      const value6 = proportionsHelper4((value5 - chain.at[result2]) / (chain.at[result2 + 1] - chain.at[result2]));
      const value7 = value4 * 4;
      const value8 = result2 > 0 ? chain.bones[result2 - 1] : facesValue1.head;
      const value9 = (result2 ? .5 : 1) * (1 - value6) ** 2;
      const value10 = result2 < boneCount - 1 ? .5 * value6 * value6 : 0;
      mesh.si[value7] = chain.bones[result2];
      mesh.sw[value7] = 1 - value9 - value10;
      mesh.si[value7 + 1] = value8;
      mesh.sw[value7 + 1] = value9;
      mesh.si[value7 + 2] = result2 < boneCount - 1 ? chain.bones[result2 + 1] : 0;
      mesh.sw[value7 + 2] = value10;
      mesh.si[value7 + 3] = 0;
      mesh.sw[value7 + 3] = 0;
    });
  }
  drape(range, chains, coordinatesOf) {
    const {
      g: mesh
    } = this;
    this.g.each(range, value4 => {
      const value5 = coordinatesOf(value4);
      const value6 = value4 * 4;
      if (!value5) {
        return;
      }
      const [value52, value53] = value5;
      const minValue = Math.min(chains.length - 1, Math.floor(value53));
      const value7 = value53 - minValue;
      let result2 = 0;
      const apply3 = (first, second) => {
        mesh.si[value6 + result2] = first;
        mesh.sw[value6 + result2] = second;
        result2++;
      };
      for (const [item29, item30] of [[chains[minValue], 1 - value7], [chains[Math.min(chains.length - 1, minValue + 1)], value7]]) {
        const length = item29.bones.length;
        const apply4 = value9 => (item29.at[value9] + item29.at[value9 + 1]) / 2;
        let result3 = -1;
        for (; result3 < length - 1 && value52 > apply4(result3 + 1);) {
          result3++;
        }
        const value8 = result3 < 0 ? proportionsHelper6(0, 1, value52 / apply4(0)) : result3 < length - 1 ? (value52 - apply4(result3)) / (apply4(result3 + 1) - apply4(result3)) : 0;
        apply3(result3 < 0 ? facesValue1.head : item29.bones[result3], item30 * (1 - value8));
        apply3(item29.bones[Math.min(length - 1, result3 + 1)], item30 * value8);
      }
    });
  }
  scalp(azimuth, elevation, offset = 0) {
    const cosElevation = Math.cos(elevation);
    const direction = [Math.sin(azimuth) * cosElevation, Math.sin(elevation), Math.cos(azimuth) * cosElevation];
    const center = [0, 12.4, -1.2];
    let radius = 8.4;
    for (let index16 = 0; index16 < 7; index16++) {
      radius -= this.cran(center[0] + direction[0] * radius, center[1] + direction[1] * radius, center[2] + direction[2] * radius) * .92;
    }
    const point = [center[0] + direction[0] * (radius + offset), center[1] + direction[1] * (radius + offset), center[2] + direction[2] * (radius + offset)];
    const step = .25;
    const distance = this.cran(...point);
    return {
      p: point,
      n: featuresHelper17([this.cran(point[0] + step, point[1], point[2]) - distance, this.cran(point[0], point[1] + step, point[2]) - distance, this.cran(point[0], point[1], point[2] + step) - distance])
    };
  }
  roots(count, options2 = {}) {
    const roots = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const minSin = Math.sin(options2.phMin ?? -.75);
    const maxSin = Math.sin(options2.phMax ?? 1.45);
    const candidates = Math.round(count * 1.5);
    for (let index16 = 0; index16 < candidates; index16++) {
      const value4 = proportionsHelper5(maxSin, minSin, (index16 + .5) / candidates);
      const value5 = Math.asin(value4);
      const value6 = (index16 * goldenAngle % featuresValue3 + featuresValue3) % featuresValue3 - Math.PI;
      const {
        p: value7,
        n: value8
      } = this.scalp(value6, value5);
      const th = skeletonHelper14(value7[0], value7[2]);
      if (!(this.over(th, value7[1]) < (options2.inset ?? .5) || this.hidden(th, value7[1]) || options2.keep && !options2.keep(th, value7[1]))) {
        roots.push({
          p: value7,
          n: value8,
          th,
          y: value7[1]
        });
      }
    }
    return roots;
  }
  tie(center, axis, radius, thickness, color) {
    const {
      g: mesh
    } = this;
    const tieColor = new Color(color);
    const savedPen = {
      ...mesh.pen
    };
    Object.assign(mesh.pen, {
      r: tieColor.r,
      g: tieColor.g,
      b: tieColor.b,
      spec: .2,
      gloss: .4,
      ink: .7
    });
    const normal = featuresHelper17(axis);
    const tangent = featuresHelper17(Math.abs(normal[1]) < .9 ? featuresHelper18(normal, [0, 1, 0]) : featuresHelper18(normal, [1, 0, 0]));
    const bitangent = featuresHelper18(normal, tangent);
    const segments = this.n(14, 8);
    const path = [];
    for (let index16 = 0; index16 < segments; index16++) {
      const value4 = index16 / segments * featuresValue3;
      path.push([center[0] + (tangent[0] * Math.cos(value4) + bitangent[0] * Math.sin(value4)) * radius, center[1] + (tangent[1] * Math.cos(value4) + bitangent[1] * Math.sin(value4)) * radius, center[2] + (tangent[2] * Math.cos(value4) + bitangent[2] * Math.sin(value4)) * radius]);
    }
    const range = mesh.sweep(path, () => [thickness * .55, thickness], 5, {
      closed: true,
      up: normal
    });
    mesh.map(range, this.streak, (item29, index17, item30, item31, item32) => this.plain(item32));
    Object.assign(mesh.pen, savedPen);
  }
}
const featuresHelper17 = value => {
  const ratio = 1 / (Math.hypot(value[0], value[1], value[2]) || 1);
  return [value[0] * ratio, value[1] * ratio, value[2] * ratio];
};
const featuresHelper18 = (first, second) => [first[1] * second[2] - first[2] * second[1], first[2] * second[0] - first[0] * second[2], first[0] * second[1] - first[1] * second[0]];
const featuresHelper19 = values => {
  let result = 0;
  for (let index = 1; index < values.length; index++) {
    result += featuresHelper20(values[index], values[index - 1]);
  }
  return result;
};
const featuresHelper20 = (first, second) => Math.hypot(first[0] - second[0], first[1] - second[1], first[2] - second[2]);
const featuresHelper21 = (x, y, z = 1) => [x[0] + y[0] * z, x[1] + y[1] * z, x[2] + y[2] * z];
const featuresHelper22 = (x, y, z) => [proportionsHelper5(x[0], y[0], z), proportionsHelper5(x[1], y[1], z), proportionsHelper5(x[2], y[2], z)];
function featuresHelper23(values, second) {
  const value = values.length - 1;
  const value2 = featuresHelper19(values);
  const items = [0];
  const apply = value6 => featuresHelper17(featuresHelper21(values[proportionsHelper3(value6 + 1, 1, value)], values[proportionsHelper3(value6, 0, value - 1)], -1));
  for (let index = 0; index < value; index++) {
    const value3 = apply(index - 1);
    const value4 = apply(index);
    const value5 = apply(index + 1);
    const apply2 = (first, second2) => Math.acos(proportionsHelper3(first[0] * second2[0] + first[1] * second2[1] + first[2] * second2[2], -1, 1));
    items.push(items[index] + featuresHelper20(values[index], values[index + 1]) / value2 + .3 * (apply2(value3, value4) + apply2(value4, value5)) + .7 * proportionsHelper6(.55, 1, (index + 1) / value) / value);
  }
  let result = 0;
  return Array.from({
    length: second + 1
  }, (first, second2) => {
    const ratio = items[value] * second2 / second;
    for (; result < value - 1 && items[result + 1] < ratio;) {
      result++;
    }
    return proportionsHelper3((result + (ratio - items[result]) / (items[result + 1] - items[result])) / value, 0, 1);
  });
}
function featuresHelper24(first, second) {
  const value = featuresHelper17([second[0] - first[0], second[1] - first[1], second[2] - first[2]]);
  const value2 = featuresHelper17(Math.abs(value[0]) < .9 ? featuresHelper18(value, [1, 0, 0]) : featuresHelper18(value, [0, 1, 0]));
  const value3 = featuresHelper18(value, value2);
  return (x, y, z) => {
    const value4 = x - first[0];
    const value5 = y - first[1];
    const value6 = z - first[2];
    return Math.atan2(value4 * value2[0] + value5 * value2[1] + value6 * value2[2], value4 * value3[0] + value5 * value3[1] + value6 * value3[2]);
  };
}
const featuresHelper25 = value => {
  const rounded = Math.round(255 * proportionsHelper3(value, 0, 1));
  return `rgb(${rounded},${rounded},${rounded})`;
};
const featuresHelper26 = (drawing, y, z) => {
  drawing.fillStyle = featuresHelper25(z);
  drawing.fillRect(-.01, -.01, y.w + .02, y.h + .02);
};
const featuresHelper27 = (first, second) => (value, value2, value3, value4, value5, value6, value7, value8) => {
  const value9 = (value + value3) / 2 + value6;
  const ratio = (value2 + value4) / 2;
  for (const [item, item2] of [[first, featuresHelper25(value7)], [second, proportionsHelper23(value8)]]) {
    item.fillStyle = item2;
    item.beginPath();
    item.moveTo(value - value5, value2);
    item.quadraticCurveTo(value9 - value5 * .7, ratio, value3, value4);
    item.quadraticCurveTo(value9 + value5 * .7, ratio, value + value5, value2);
    item.fill();
  }
};
function featuresHelper28(drawing, y, drawing2) {
  const appearanceRandom = new AppearanceRandom(41);
  const value = y.w * .965;
  const value2 = 11;
  const ratio = value / value2;
  const callback = featuresHelper27(drawing, drawing2);
  featuresHelper26(drawing, y, .97);
  for (let index = 0; index < 110; index++) {
    const value3 = appearanceRandom.range(0, value);
    const value4 = appearanceRandom.range(-.1, 1) * y.h;
    callback(value3, value4, value3 + appearanceRandom.range(-.3, .3) * ratio, value4 + appearanceRandom.range(.1, .3) * y.h, ratio * .035, 0, .88, -.25);
  }
  for (let index2 = 0; index2 < value2; index2++) {
    for (let index3 = 0; index3 < 4; index3++) {
      if (appearanceRandom.next() < .22) {
        continue;
      }
      const value5 = (index2 + .5 + index3 % 2 * .5 + appearanceRandom.range(-.22, .22)) * ratio;
      const value6 = (index3 * .26 + appearanceRandom.range(-.09, .07)) * y.h;
      const value7 = appearanceRandom.range(.2, .36) * y.h;
      const value8 = appearanceRandom.range(-.4, .4) * ratio;
      const matches = appearanceRandom.next() < .5;
      const [value9, value10] = matches ? [value6 + value7, value6] : [value6, value6 + value7];
      callback(value5, value9, value5 + value8 * .3, value10, ratio * appearanceRandom.range(.06, .11), value8, appearanceRandom.range(.6, .72), -.9);
      for (const item of [-1, 1]) {
        if (appearanceRandom.next() < .6) {
          callback(value5 + item * ratio * .22, proportionsHelper5(value9, value10, appearanceRandom.range(.05, .3)), value5 + item * ratio * .2 + value8 * .3, proportionsHelper5(value9, value10, appearanceRandom.range(.6, .9)), ratio * .035, value8, .8, -.45);
        }
      }
    }
  }
  drawing.fillStyle = featuresHelper25(.96);
  drawing.fillRect(value, -.01, y.w - value + .01, y.h + .02);
  drawing2.fillStyle = proportionsHelper23(0);
  drawing2.fillRect(value, -.01, y.w - value + .01, y.h + .02);
}
function* featuresHelper29(x, y, drawing) {
  const appearanceRandom = new AppearanceRandom(23);
  const value = 11;
  const ratio = y.w / value;
  const value2 = 14;
  featuresHelper26(x, y, .68);
  drawing.fillStyle = proportionsHelper23(-1.6);
  drawing.fillRect(-.01, -.01, y.w + .02, y.h + .02);
  x.lineCap = drawing.lineCap = "round";
  const apply = (first, second) => Float64Array.from({
    length: 3 * (value2 + 1)
  }, (first2, second2) => {
    const value14 = proportionsHelper5(first, second, Math.floor(second2 / 3) / value2);
    return [value14 - .5, Math.sin(value14 * featuresValue3 * .9), .5 * Math.pow(Math.sin(Math.PI * proportionsHelper5(.06, .94, value14)), .6)][second2 % 3];
  });
  const value3 = apply(0, 1);
  const value4 = apply(.12, .88);
  const value5 = apply(.1, .9);
  const value6 = apply(.25, .7);
  const value7 = apply(.2, .75);
  const value8 = Array.from({
    length: value * value * 2
  }, (first, second) => ({
    x: (second % value + appearanceRandom.range(-.3, 1.3)) * ratio,
    y: (Math.floor(second / value) % value + appearanceRandom.range(-.3, 1.3)) * ratio,
    z: appearanceRandom.next()
  })).sort((left, right) => left.z - right.z);
  for (const [item, {
    x: item2,
    y: item3,
    z: item4
  }] of value8.entries()) {
    if (item % 60 === 59) {
      yield;
    }
    const value9 = appearanceRandom.range(-1.15, 1.15) + (appearanceRandom.next() < .5 ? 0 : Math.PI);
    const value10 = ratio * appearanceRandom.range(1.5, 2.7);
    const value11 = ratio * appearanceRandom.range(.42, .72);
    const value12 = appearanceRandom.range(.35, .8) * (appearanceRandom.next() < .5 ? 1 : -1);
    const sine = Math.sin(value9);
    const cosine = Math.cos(value9);
    const value13 = proportionsHelper5(.86, 1, item4);
    const apply2 = (drawing2, fillStyle, value14, value15, value16 = value3) => {
      drawing2.fillStyle = fillStyle;
      drawing2.beginPath();
      for (let index = 0; index < 2 * (value2 + 1); index++) {
        const value17 = 3 * (index > value2 ? 2 * value2 + 1 - index : index);
        const value18 = value16[value17] * value10;
        const value19 = (value16[value17 + 1] * value12 * 1.15 + (index > value2 ? value15 : value14) * value16[value17 + 2]) * value11;
        drawing2.lineTo(item2 + cosine * value19 + sine * value18, item3 - sine * value19 + cosine * value18);
      }
      drawing2.fill();
    };
    apply2(x, featuresHelper25(.62), -1.3, 1.3);
    apply2(x, featuresHelper25(.93 * value13), -1, 1);
    apply2(x, featuresHelper25(value13), -.75, -.15, value4);
    apply2(x, featuresHelper25(.78 * value13), .52, .72, value5);
    apply2(x, featuresHelper25(.86 * value13), .02, .14, value6);
    apply2(drawing, proportionsHelper23(-1.4), -1.35, 1.35);
    apply2(drawing, proportionsHelper23(.1), -1, 1);
    apply2(drawing, proportionsHelper23(1.1), -.72, .6);
    apply2(drawing, proportionsHelper23(.5), .02, .16, value7);
  }
}
function featuresHelper30(x, y, z) {
  const appearanceRandom = new AppearanceRandom(17);
  const {
    h: value
  } = y;
  const ratio = y.w / 2;
  const callback = featuresHelper27(x, z);
  featuresHelper26(x, y, .99);
  for (const item of [0, ratio]) {
    for (let index = 0; index < 9; index++) {
      const value2 = item + ratio * (index + appearanceRandom.range(.2, .8)) / 9;
      callback(value2, value * 1.02, value2 + ratio * appearanceRandom.range(-.05, .05), value * (1 - appearanceRandom.range(.2, .66)), ratio * appearanceRandom.range(.012, .03), ratio * appearanceRandom.range(-.04, .04), appearanceRandom.range(.56, .74), -.8);
    }
    for (let index2 = 0; index2 < 8; index2++) {
      const value3 = item + ratio * (index2 + appearanceRandom.range(.2, .8)) / 8;
      callback(value3, -.02 * value, value3 + ratio * appearanceRandom.range(-.06, .06), value * appearanceRandom.range(.14, .42), ratio * appearanceRandom.range(.012, .03), ratio * appearanceRandom.range(-.05, .05), appearanceRandom.range(.6, .78), -.7);
    }
    for (let index3 = 0; index3 < 4; index3++) {
      const value4 = item + ratio * appearanceRandom.range(.1, .9);
      const value5 = value * appearanceRandom.range(.35, .6);
      callback(value4, value5, value4 + ratio * appearanceRandom.range(-.05, .05), value5 - value * appearanceRandom.range(.15, .3), ratio * .01, 0, .84, -.35);
    }
  }
}
function featuresHelper31(x, y, z) {
  const appearanceRandom = new AppearanceRandom(5);
  featuresHelper26(x, y, .95);
  for (let index = 0; index < 1500; index++) {
    const value = appearanceRandom.range(0, y.w);
    const value2 = appearanceRandom.range(0, y.h);
    const value3 = appearanceRandom.range(7e-4, .0013);
    const matches = appearanceRandom.next() < .5;
    x.fillStyle = featuresHelper25(matches ? 1 : .76);
    z.fillStyle = proportionsHelper23(matches ? .55 : -.5);
    for (const item of [x, z]) {
      item.beginPath();
      item.ellipse(value, value2, value3, value3 * 1.5, appearanceRandom.next() * 3, 0, 7);
      item.fill();
    }
  }
}
function featuresHelper32(x, y, z) {
  const apply = (drawing, fillStyle, value, value2, value3) => {
    drawing.fillStyle = fillStyle;
    drawing.beginPath();
    drawing.moveTo(-.002, value + value2);
    drawing.lineTo(y.w + .002, value + value2 + .0095);
    drawing.lineTo(y.w + .002, value + value3 + .0095);
    drawing.lineTo(-.002, value + value3);
    drawing.fill();
  };
  featuresHelper26(x, y, .98);
  for (let index = -.027; index < y.h + .02; index += .0135) {
    apply(x, featuresHelper25(.86), index, .0022, .005);
    apply(x, featuresHelper25(.6), index, 0, .0024);
    apply(z, proportionsHelper23(.5), index, .0035, .013);
    apply(z, proportionsHelper23(1.1), index, .0055, .0105);
    apply(z, proportionsHelper23(-1.4), index, 0, .0024);
    for (const item of [.006, .0085, .0105]) {
      apply(x, featuresHelper25(.86), index, item, item + 6e-4);
      apply(z, proportionsHelper23(.6), index, item, item + 6e-4);
    }
  }
}
function featuresHelper33(x, y, drawing) {
  const value = y.w;
  const value2 = .0064;
  featuresHelper26(x, y, .5);
  drawing.fillStyle = proportionsHelper23(-1.5);
  drawing.fillRect(-.01, -.01, value + .02, y.h + .02);
  for (let index = -2; index * value2 < y.h + .02; index++) {
    const value3 = index % 2 ? 1 : -1;
    const value4 = value * (.5 + value3 * .23);
    const value5 = index * value2;
    for (const item of [x, drawing]) {
      item.save();
      item.translate(value4, value5);
      item.rotate(value3 * .72);
      const apply = (fillStyle, y2, z, w = 0) => {
        item.fillStyle = fillStyle;
        item.beginPath();
        item.ellipse(0, w, y2, z, 0, 0, 7);
        item.fill();
      };
      if (item === x) {
        apply(featuresHelper25(.5), value * .44, value2 * .98);
        apply(featuresHelper25(.99), value * .41, value2 * .8);
        for (const item2 of [-.36, 0, .36]) {
          apply(featuresHelper25(.8), value * .3, value2 * .05, item2 * value2);
        }
      } else {
        apply(proportionsHelper23(-1.5), value * .44, value2 * .98);
        apply(proportionsHelper23(.1), value * .41, value2 * .82);
        apply(proportionsHelper23(.9), value * .35, value2 * .56);
        for (const item3 of [-.36, 0, .36]) {
          apply(proportionsHelper23(.3), value * .3, value2 * .06, item3 * value2);
        }
      }
      item.restore();
    }
  }
}
const featuresSettings2 = {
  full_beard: {
    n: 5,
    a: 1.34,
    base: 4.2,
    tip: 3.2,
    side: .3
  },
  beard: {
    n: 5,
    a: 1.38,
    base: 1.5,
    tip: 1.6,
    side: .36
  },
  goatee: {
    n: 3,
    a: .52,
    base: 2.1,
    tip: 1.9,
    side: .6
  }
};
const featuresSettings3 = {
  goatee: .7,
  beard: .8,
  full_beard: 1.15,
  chinstrap: .3,
  muttonchops: 1.05
};
const featuresSettings4 = {
  full_beard: [[12, 2, 9.2, 1.75, .95], [33, 3, 8.8, 1.8, 1.3], [54, 1.7, 9, 1.7, 1.2, true], [71, .8, 7.6, 1.35, .8, true]],
  beard: [[15, 1.6, 5.2, 1.4, .5], [36, 3, 5.6, 1.5, .95], [56, 1.6, 6.2, 1.4, .9, true], [71, .7, 6.4, 1.15, .6, true]],
  goatee: [[8, 1.1, 4.4, 1.05, .35]],
  muttonchops: [[34, 1, 5.4, 1.5, .9, true], [48, 2.6, 7.6, 1.9, 1, true], [61, 1.8, 9.8, 2.15, 1.25, true], [75, .8, 10.8, 1.85, 1, true], [67, .3, 9, 1.7, 1.7, true]]
};
function* featuresHelper34(first, second) {
  if (second === "none" || second === "stubble") {
    return;
  }
  const {
    g: first2,
    H: first3
  } = first;
  const value = first3.mouth.y;
  const value2 = first3.mouth.w;
  const v0 = first2.nv;
  const value3 = featuresSettings2[second];
  if (second !== "chinstrap") {
    featuresHelper36(first, second);
  }
  yield;
  if (second !== "mustache") {
    yield* featuresHelper35(first, second);
  }
  const value4 = first2.end({
    v0,
    v1: 0,
    i0: 0,
    i1: 0
  });
  first2.each(value4, (x, y, z, w) => {
    first2.srf[x * 3] = 0;
    if (w > 4) {
      first2.ink[x] *= proportionsHelper5(.15, 1, proportionsHelper6(0, .9, Math.max(Math.abs(y) - value2 - .5, Math.abs(z - value) - 1.2)));
    }
  });
  first.whole(value4, (x, y, z) => [x, (y - value) * (y < value ? .7 : .25), Math.max(z, 0) + 1], .4);
  if (!value3) {
    return;
  }
  const value5 = value3.base + value3.tip;
  const value6 = first3.D.chinY + .8;
  const value7 = first3.z(0, value6 + .6) - 1.4;
  const value8 = first.chain("beard", [[0, value6, value7], [0, value6 - value5 * .55, value7 + .5], [0, value6 - value5 - .8, value7 + .7]], {
    stiff: 300 - 18 * value5,
    drag: 11,
    air: .6,
    radius: .5,
    limit: .42
  });
  first.hang(value4, value8, value9 => value6 - first2.pos[value9 * 3 + 1]);
}
function* featuresHelper35(first, second) {
  const {
    g: first2,
    H: first3,
    rnd,
    detail
  } = first;
  const value = first3.mouth.y;
  first3.mouth.w;
  const light = 1 + first3.age * .12;
  const skull = first3.skull;
  const value2 = featuresSettings3[second];
  const ratio = Math.PI / 180;
  const value3 = featuresHelper37(first, second, light);
  if (!detail) {
    return;
  }
  const apply = (first4, second2) => {
    const sine = Math.sin(first4);
    const cosine = Math.cos(first4);
    const surfaceDistanceAlongRay = findSurfaceDistanceAlongRay(skull, 0, second2, -.4, sine, 0, cosine, 7.5, 13, .01);
    return [sine * surfaceDistanceAlongRay, second2, cosine * surfaceDistanceAlongRay - .4];
  };
  const apply2 = (value11, value12, value13, value14, value15) => {
    const ratio2 = value13 / 9;
    const items = [value11];
    let value112 = value11;
    let result2 = featuresHelper17(value12);
    for (let index = 1; index <= 9; index++) {
      result2 = featuresHelper17([result2[0] - Math.sign(value112[0]) * Math.min(1, Math.abs(value112[0]) * .4) * value15 * ratio2, result2[1] - .22 * ratio2, result2[2] - (value112[1] < first3.D.chinY + 1 && value112[2] > 2 ? .16 * ratio2 : 0)]);
      value112 = featuresHelper21(value112, result2, ratio2);
      for (let index2 = 0; index2 < 2; index2++) {
        const value16 = skull(...value112);
        const value17 = value14 * proportionsHelper6(0, .45, index / 9) * proportionsHelper5(1, .8, index / 9) + .12;
        const value18 = .2;
        if (value16 >= value17) {
          break;
        }
        value112 = featuresHelper21(value112, featuresHelper17([skull(value112[0] + value18, value112[1], value112[2]) - value16, skull(value112[0], value112[1] + value18, value112[2]) - value16, skull(value112[0], value112[1], value112[2] + value18) - value16]), value17 - value16);
      }
      result2 = featuresHelper17([value112[0] - items[index - 1][0], value112[1] - items[index - 1][1], value112[2] - items[index - 1][2]]);
      items.push(value112);
    }
    return items;
  };
  const matches = second === "muttonchops";
  for (const [item, [item2, item3, item4, item5, item6, item7]] of (featuresSettings4[second] ?? []).entries()) {
    for (const item8 of item % 2 ? [-1, 1] : [1, -1]) {
      if (detail < 2 && item % 2 !== (item8 > 0 ? 0 : 1)) {
        continue;
      }
      yield;
      const value4 = (item2 + rnd.range(-4, 4)) * ratio;
      const value5 = proportionsHelper6(15, 60, item2);
      let result = item3 + (item7 ? 0 : first3.D.chinY);
      if (item7) {
        for (result = 12; result > 1 && featuresHelper6(second, first3, Math.sin(value4) * 8, result, value4) > -item3 * .55;) {
          result -= .3;
        }
        result -= item3 * .4;
      }
      const value6 = apply(item8 * value4, result + rnd.range(-.4, .4));
      const value7 = matches ? [item8 * .24, -1, -.16] : [item8 * proportionsHelper5(.1, -.08, value5), -1, proportionsHelper5(.3, .12, value5)];
      first.clump(apply2(featuresHelper21(value6, featuresHelper17([value6[0], 0, value6[2]]), .05), value7, item4 * rnd.range(.88, 1.12), item6, matches ? -.02 : second === "goatee" ? .2 : .07), item5 * rnd.range(.9, 1.1), item5 * .4, {
        ridges: [1, 1, 2, 3][detail],
        rows: [3, 6, 9, 13][detail],
        root: matches ? .8 : .3,
        tip: matches ? .18 : .3,
        belly: matches ? .36 : .52,
        ink: matches ? .24 : .34,
        light: light * rnd.range(.94, 1.08),
        deep: .95,
        merge: true,
        out: value11 => [value11[0], proportionsHelper5(.1, -.35, proportionsHelper6(3, -3, value11[1])), value11[2] + 1.5]
      });
    }
  }
  if (second !== "chinstrap" && !matches) {
    for (const item9 of detail > 1 ? [-.42, .42] : [0]) {
      first.clump([0, .5, 1].map(item12 => {
        const value11 = item9 * proportionsHelper5(1, .7, item12);
        const value12 = value - 1.1 - 1.8 * item12;
        return [value11, value12, first3.z(value11, value12) + .1 + .5 * Math.sin(item12 * 2.4)];
      }), .52, .34, {
        ridges: 1,
        tip: .3,
        belly: .5,
        ink: .2,
        light,
        deep: .9,
        merge: true,
        out: [0, 0, 1]
      });
    }
  }
  if (detail > 1) {
    for (const [item10, item11] of value3.entries()) {
      if (item10 % (detail > 2 ? 2 : 5)) {
        continue;
      }
      if (item10 % 10 === 0) {
        yield;
      }
      const value8 = featuresHelper17([item11[0] * .05 + rnd.range(-.35, .35), -1, rnd.range(-.1, .5)]);
      const value9 = rnd.range(.7, 1.7) * (.6 + value2 * .4);
      const value10 = rnd.range(-.4, .4) * value9;
      first.clump([0, .3, .65, 1].map(item12 => [item11[0] + value8[0] * value9 * item12 + value10 * item12 * item12, item11[1] + .6 + value8[1] * (value9 + .6) * item12, item11[2] + value8[2] * value9 * item12]), rnd.range(.09, .15), .09, {
        ridges: 1,
        rows: 4,
        root: 1,
        tip: .02,
        belly: .3,
        ink: .2,
        light: light * rnd.range(.9, 1.1),
        deep: .9,
        spike: true,
        out: [item11[0], 0, item11[2] + 1]
      });
    }
  }
}
function featuresHelper36(first, second) {
  const {
    H: first2,
    rnd,
    detail
  } = first;
  const value = first2.mouth.y;
  const value2 = first2.mouth.w;
  const matches = second === "mustache";
  const matches2 = second === "muttonchops";
  const value3 = 1 + first2.age * .12;
  const value4 = matches2 ? 1.42 : matches ? 1.12 : second === "full_beard" ? 1.05 : second === "beard" ? .82 : .66;
  const value5 = matches ? [1, 2, 3, 4][detail] : [1, 2, 3, 3][detail];
  const value6 = value2 + (matches2 ? 2.5 : matches ? 1.75 : .85);
  for (const item of [1, -1]) {
    for (let index = 0; index < value5; index++) {
      const value7 = value5 > 1 ? index / (value5 - 1) : 0;
      const value8 = value6 * proportionsHelper5(1, .62, value7) * rnd.range(.95, 1.04);
      const value9 = value + proportionsHelper5(1.12, 1.78, value7);
      const items = [];
      for (let index2 = 0; index2 <= 7; index2++) {
        const ratio = index2 / 7;
        const value10 = proportionsHelper5(.06 + value7 * .1, value8, ratio);
        const value11 = value9 - (matches ? .5 : matches2 ? 1.3 : .95) * value4 * Math.pow(ratio, 1.7) * proportionsHelper5(1, 1.25, value7) + (matches ? 1.5 * Math.pow(proportionsHelper6(.55, 1, ratio), 1.4) * (1 - value7 * .6) : 0);
        items.push([item * value10, value11, first2.z(value10, Math.max(value + .5, value11)) + .1 + (.42 - .1 * value7) * value4 * Math.sin(Math.PI * proportionsHelper5(.12, matches ? .7 : .86, ratio))]);
      }
      first.clump(items, .62 * value4 * proportionsHelper5(1, .82, value7), .44 * value4, {
        ridges: Math.min(2, detail) || 1,
        rows: [4, 5, 7, 10][detail],
        root: .55,
        tip: matches ? .02 : .16,
        belly: matches ? .42 : .48,
        ink: .4,
        light: value3 * proportionsHelper5(.92, 1.08, value7),
        deep: .72,
        out: value12 => [value12[0] * .25, .25, 1]
      });
    }
  }
}
function featuresHelper37(x, y, z) {
  const {
    g: items,
    H: value,
    rnd,
    detail
  } = x;
  const value2 = value.mouth.y;
  const value3 = value.mouth.w;
  const value4 = featuresSettings3[y];
  const value5 = featuresSettings2[y];
  const items2 = [0, 4.6, 1.2];
  const items3 = [0, .3, .954];
  const items4 = [0, .954, -.3];
  const value6 = 2.18;
  const items5 = [];
  const value7 = x.n(4, 2);
  const apply = (x2, y2, z2, w) => {
    for (let index4 = w ? 0 : 1; index4 <= z2; index4++) {
      items5.push({
        f: proportionsHelper5(x2, y2, index4 / z2),
        ridge: .5,
        lock: -1,
        x: .25
      });
    }
  };
  if (value5) {
    const value8 = Array.from({
      length: value5.n + 1
    }, (first, second) => (second / value5.n * 2 - 1) * value5.a + (second && second < value5.n ? rnd.range(-.3, .3) * (value5.a / value5.n) : 0));
    const value9 = x.n(y === "goatee" ? 9 : 5, 3);
    apply(-value6, value8[0], value9, true);
    items5[items5.length - 1].ridge = 0;
    for (let lock = 0; lock < value5.n; lock++) {
      for (let index = 1; index <= value7; index++) {
        const ratio = index / value7;
        items5.push({
          f: proportionsHelper5(value8[lock], value8[lock + 1], ratio),
          ridge: Math.pow(Math.sin(Math.PI * ratio), .8),
          lock,
          x: (lock % 2 ? 1 - ratio : ratio) * .5
        });
      }
    }
    apply(value8[value5.n], value6, value9, false);
  } else {
    apply(-value6, value6, x.n(34, 20), true);
  }
  items5.reverse();
  const values = y === "chinstrap" || y === "goatee" ? (y === "goatee" ? featuresTable3 : featuresTable4).filter((item, index4) => detail > 1 || index4 % 2 === 0) : featuresTable2[detail];
  const value10 = values.length - 1;
  const value11 = items5.length - 1;
  const value12 = value11 + 1;
  const ratio2 = Math.PI / 180;
  const apply2 = (x2, y2, z2) => {
    const value17 = values[x2] * ratio2;
    const sine = Math.sin(value17);
    const cosine = Math.cos(value17);
    const cosine2 = Math.cos(items5[y2].f);
    const sine2 = Math.sin(items5[y2].f);
    z2[0] = items2[0];
    z2[1] = items2[1];
    z2[2] = items2[2];
    z2[3] = sine2 * sine;
    z2[4] = items3[1] * cosine - items4[1] * cosine2 * sine;
    z2[5] = items3[2] * cosine - items4[2] * cosine2 * sine;
  };
  const value13 = proportionsHelper12(value.skull, value10, value11, apply2, 7.5, 15, .008);
  const float64Array = new Float64Array(6);
  const float32Array = new Float32Array((value10 + 1) * value12);
  const value14 = [.16, .12, .07, .05][detail];
  const apply3 = (x2, y2, z2) => featuresHelper6(y, value, Math.abs(x2), y2, Math.abs(skeletonHelper14(x2, z2)));
  const value15 = value5 ? Array.from({
    length: value5.n
  }, (first, second) => {
    const value17 = Math.abs((second + .5) / value5.n * 2 - 1);
    return {
      long: value5.tip * proportionsHelper5(1, value5.side, value17) * rnd.range(.62, 1.2),
      way: rnd.range(-.7, .7)
    };
  }) : [];
  const items6 = [];
  const value16 = items.grid(value10, value11, (x2, y2, z2) => {
    apply2(x2, y2, float64Array);
    const value17 = items5[y2];
    const value18 = value13[x2 * value12 + y2];
    const value19 = float64Array[0] + float64Array[3] * value18;
    const value20 = float64Array[1] + float64Array[4] * value18;
    const value21 = float64Array[2] + float64Array[5] * value18;
    const value22 = apply3(value19, value20, value21);
    const value23 = values[x2];
    const value24 = value15[value17.lock];
    float32Array[x2 * value12 + y2] = value22;
    const value25 = proportionsHelper6(value2, value2 + .5, value20) * proportionsHelper6(value3 + 1.1, value3 + .5, Math.abs(value19)) * proportionsHelper6(3, 6, value21);
    const value26 = proportionsHelper4((.12 - value22) / 1.5);
    const value27 = proportionsHelper6(30, 62, value23);
    const value28 = value4 * proportionsHelper6(0, 1, value26) * (1 - .9 * value25) * (value17.lock >= 0 || value17.ridge === 0 ? proportionsHelper5(1, proportionsHelper5(.62, 1.08, value17.ridge), value27) : 1) + value14;
    let result = 0;
    let result2 = 0;
    if (value5 && value23 <= featuresLimit3) {
      const value29 = proportionsHelper4(Math.abs(value17.f) / value5.a);
      const value30 = value24 ? value24.long * (detail ? Math.pow(value17.ridge, .6) : proportionsHelper5(.55, .85, value17.ridge)) * proportionsHelper6(50, featuresLimit2, value23) : 0;
      result = (value5.base * proportionsHelper5(1, value5.side, value29) * proportionsHelper6(1.12, .8, value29) * proportionsHelper6(38, featuresLimit2, value23) * proportionsHelper4(value26 * 3) + value30) * proportionsHelper5(1, .25, proportionsHelper6(5.4, 6.4, Math.abs(value19)));
      result2 = value24 ? value24.way * (result / (value5.base + value5.tip)) ** 2 : 0;
    }
    const value31 = value5 && value23 > featuresLimit2 && value23 <= featuresLimit3 ? 1 : 0;
    const value32 = float64Array[3] * .35 - value19 * (value5 && value5.n < 5 ? .2 : .05);
    const value33 = -1;
    const value34 = .34 + .3 * float64Array[5];
    const ratio3 = result * (1 - .1 * value31) / Math.hypot(value32, value33, value34);
    z2[0] = value19 + float64Array[3] * value28 + value32 * ratio3 + result2;
    z2[1] = value20 + float64Array[4] * value28 + value33 * ratio3;
    z2[2] = value21 + float64Array[5] * value28 + value34 * ratio3 - value31 * .55 * value4;
    if (value23 === featuresLimit2 && value24 && value17.ridge > .2) {
      items6.push([z2[0], z2[1], z2[2]]);
    }
  });
  items.gridNormals(value16, value10, value11, false);
  if (detail < 1) {
    for (let index2 = 0, index3 = (value16.v0 + values.indexOf(featuresLimit2) * value12) * 3; index2 < value12 * 3; index2++) {
      items.nrm[index3 + index2] = items.nrm[index3 + index2 - value12 * 3];
    }
  }
  items.map(value16, x.lock, (item, index4, item2, item3, item4) => {
    const value17 = item - value16.v0;
    const value18 = value17 % value12;
    item4[0] = x.lock.w * proportionsHelper5(.01, .99, items5[value18].x);
    item4[1] = x.lock.h * proportionsHelper5(.12, .98, proportionsHelper6(20, featuresLimit2 + 3, values[Math.floor(value17 / value12)]));
  });
  x.color(value16, value17 => {
    const value18 = value17 - value16.v0;
    const value19 = values[Math.floor(value18 / value12)];
    const value20 = items5[value18 % value12];
    items.srf[value17 * 3] = 0;
    items.ink[value17] *= proportionsHelper6(.35, 1.3, -float32Array[value18]) * (y === "chinstrap" ? .4 : 1);
    return [0, proportionsHelper5(1, detail ? .9 : 1, proportionsHelper6(0, -1.2, float32Array[value18])) * z * (value19 > featuresLimit2 ? .5 : 1) * proportionsHelper5(1, proportionsHelper5(.62, 1.06, value20.ridge), value5 && value20.lock >= 0 ? proportionsHelper6(40, 72, value19) : 0)];
  });
  items.clip(value16, (x2, y2, z2, w) => float32Array[w - value16.v0] ?? apply3(x2, y2, z2));
  return items6;
}
const featuresLimit2 = 82;
const featuresLimit3 = 85;
const featuresTable2 = [[20, 34, 54, 70, featuresLimit2, 92, 126], [20, 28, 40, 54, 68, 77, featuresLimit2, featuresLimit3, 96, 126], [20, 27, 36, 46, 56, 65, 73, 79, featuresLimit2, featuresLimit3, 95, 109, 126], [20, 24, 29, 35, 41, 47, 53, 59, 65, 70, 75, 79, featuresLimit2, featuresLimit3, 92, 101, 112, 126]];
const featuresTable3 = [18, 21, 24, 27, 31, 37, 45, 54, 63, 71, 77, featuresLimit2, featuresLimit3, 94, 106];
const featuresTable4 = [44, 50, 56, 61, 66, 71, 76, 82, 88, 95, 103, 113, 126];
// Update rig and finger transforms before matrix-driven bones, then pack each world matrix times its inverse bind into the bone texture only when dirty.
class AthleteBoneMatrices {
  constructor(rig, bones, skeleton, firstMatrixDrivenBone) {
    this.rig = rig;
    this.skeleton = skeleton;
    this.free = firstMatrixDrivenBone;
    const {
      root
    } = rig;
    const boneCount = bones.length;
    const indexByBone = new Map(bones.map((item29, index16) => [item29, index16]));
    this.world = bones.map(object => object.matrixWorld.elements);
    this.above = bones.map(item29 => item29.parent.matrixWorld.elements);
    this.up = Int16Array.from(bones, value4 => indexByBone.get(value4.parent) ?? -1);
    this.pos = bones.map(item29 => item29.position);
    this.rot = bones.map(item29 => item29.quaternion);
    this.own = bones.map(item29 => item29.matrix.elements);
    this.was = new Float64Array(rig.list.length * 7).fill(NaN);
    this.moved = new Uint8Array(rig.list.length);
    this.inv = new Float64Array(boneCount * 16);
    skeleton.boneInverses.forEach((item29, index16) => item29.toArray(this.inv, index16 * 16));
    skeleton.computeBoneTexture();
    skeleton.update = () => this.pack();
    for (const bone of bones) {
      if (bone.parent === root) {
        bone.visible = false;
        this.mine.add(bone);
      }
    }
    for (const bone2 of bones) {
      bone2.quaternion._onChange(featuresHelper38);
    }
    root.updateMatrixWorld = () => this.core();
  }
  world;
  above;
  up;
  pos;
  rot;
  own;
  was;
  base = new Float64Array(12).fill(NaN);
  moved;
  inv;
  back = new Matrix4();
  mine = new Set();
  stale = true;
  dirty = true;
  hold(object, transformSource = this.rig.root) {
    this.rig.root.add(object);
    this.mine.add(object);
    object.matrixAutoUpdate = object.matrixWorldAutoUpdate = false;
    object.matrixWorld = transformSource.matrixWorld;
    if (object instanceof SkinnedMesh) {
      object.bindMatrixInverse = this.back;
    }
  }
  core() {
    const {
      root
    } = this.rig;
    const {
      base: previousRoot,
      was: previousTransforms,
      world: worldMatrices,
      above: parentMatrices,
      up: parentIndices,
      pos: positions2,
      rot: rotations2,
      moved,
      mine: managedObjects
    } = this;
    const rootMatrix = root.matrixWorld.elements;
    const rigBoneCount = moved.length;
    if (root.matrixAutoUpdate) {
      root.updateMatrix();
    }
    if (root.parent) {
      root.matrixWorld.multiplyMatrices(root.parent.matrixWorld, root.matrix);
    } else {
      root.matrixWorld.copy(root.matrix);
    }
    root.matrixWorldNeedsUpdate = false;
    let rootMoved = 0;
    let rigMoved = 0;
    for (let index16 = 0, index17 = 0; index16 < 16; index16 += 4) {
      for (let index18 = 0; index18 < 3; index18++, index17++) {
        if (previousRoot[index17] !== rootMatrix[index16 + index18]) {
          previousRoot[index17] = rootMatrix[index16 + index18];
          rootMoved = 1;
        }
      }
    }
    if (rootMoved) {
      this.back.copy(root.matrixWorld).invert();
    }
    for (let index19 = 0, index20 = 0; index19 < rigBoneCount; index19++, index20 += 7) {
      const point = positions2[index19];
      const point2 = rotations2[index19];
      const parentIndice = parentIndices[index19];
      if (!(parentIndice < 0 ? rootMoved : moved[parentIndice]) && previousTransforms[index20] === point.x && previousTransforms[index20 + 1] === point.y && previousTransforms[index20 + 2] === point.z && previousTransforms[index20 + 3] === point2.x && previousTransforms[index20 + 4] === point2.y && previousTransforms[index20 + 5] === point2.z && previousTransforms[index20 + 6] === point2.w) {
        moved[index19] = 0;
        continue;
      }
      previousTransforms[index20] = point.x;
      previousTransforms[index20 + 1] = point.y;
      previousTransforms[index20 + 2] = point.z;
      previousTransforms[index20 + 3] = point2.x;
      previousTransforms[index20 + 4] = point2.y;
      previousTransforms[index20 + 5] = point2.z;
      previousTransforms[index20 + 6] = point2.w;
      moved[index19] = rigMoved = 1;
      featuresHelper39(point, point2, parentMatrices[index19], worldMatrices[index19]);
    }
    if (rootMoved || rigMoved) {
      this.stale = this.dirty = true;
    }
    if (root.children.length !== managedObjects.size) {
      for (const item29 of root.children) {
        if (!managedObjects.has(item29)) {
          item29.updateMatrixWorld(true);
        }
      }
    }
  }
  inner() {
    const {
      pos: positions2,
      rot: rotations2,
      above: parentMatrices,
      world: worldMatrices,
      free: firstMatrixDrivenBone
    } = this;
    for (let index16 = this.moved.length; index16 < firstMatrixDrivenBone; index16++) {
      featuresHelper39(positions2[index16], rotations2[index16], parentMatrices[index16], worldMatrices[index16]);
    }
    this.dirty = true;
  }
  outer() {
    const {
      own: localMatrices,
      above: parentMatrices,
      world: worldMatrices
    } = this;
    for (let index16 = this.free; index16 < worldMatrices.length; index16++) {
      const parentMatrice = parentMatrices[index16];
      const localMatrice = localMatrices[index16];
      const worldMatrice = worldMatrices[index16];
      const value4 = parentMatrice[0];
      const value5 = parentMatrice[1];
      const value6 = parentMatrice[2];
      const value7 = parentMatrice[4];
      const value8 = parentMatrice[5];
      const value9 = parentMatrice[6];
      const value10 = parentMatrice[8];
      const value11 = parentMatrice[9];
      const value12 = parentMatrice[10];
      for (let index17 = 0; index17 < 12; index17 += 4) {
        const value13 = localMatrice[index17];
        const value14 = localMatrice[index17 + 1];
        const value15 = localMatrice[index17 + 2];
        worldMatrice[index17] = value4 * value13 + value7 * value14 + value10 * value15;
        worldMatrice[index17 + 1] = value5 * value13 + value8 * value14 + value11 * value15;
        worldMatrice[index17 + 2] = value6 * value13 + value9 * value14 + value12 * value15;
      }
      const value16 = localMatrice[12];
      const value17 = localMatrice[13];
      const value18 = localMatrice[14];
      worldMatrice[12] = value4 * value16 + value7 * value17 + value10 * value18 + parentMatrice[12];
      worldMatrice[13] = value5 * value16 + value8 * value17 + value11 * value18 + parentMatrice[13];
      worldMatrice[14] = value6 * value16 + value9 * value17 + value12 * value18 + parentMatrice[14];
    }
    this.stale = false;
    this.dirty = true;
  }
  pack() {
    if (this.stale) {
      this.inner();
      this.outer();
    }
    if (!this.dirty) {
      return;
    }
    this.dirty = false;
    const {
      world: worldMatrices,
      inv: inverseBinds
    } = this;
    const boneMatrices = this.skeleton.boneMatrices;
    for (let index16 = 0, index17 = 0; index16 < worldMatrices.length; index16++, index17 += 16) {
      const worldMatrice = worldMatrices[index16];
      const value4 = worldMatrice[0];
      const value5 = worldMatrice[1];
      const value6 = worldMatrice[2];
      const value7 = worldMatrice[4];
      const value8 = worldMatrice[5];
      const value9 = worldMatrice[6];
      const value10 = worldMatrice[8];
      const value11 = worldMatrice[9];
      const value12 = worldMatrice[10];
      for (let index18 = index17; index18 < index17 + 12; index18 += 4) {
        const inverseBind = inverseBinds[index18];
        const inverseBind2 = inverseBinds[index18 + 1];
        const inverseBind3 = inverseBinds[index18 + 2];
        boneMatrices[index18] = value4 * inverseBind + value7 * inverseBind2 + value10 * inverseBind3;
        boneMatrices[index18 + 1] = value5 * inverseBind + value8 * inverseBind2 + value11 * inverseBind3;
        boneMatrices[index18 + 2] = value6 * inverseBind + value9 * inverseBind2 + value12 * inverseBind3;
      }
      const inverseBind4 = inverseBinds[index17 + 12];
      const inverseBind5 = inverseBinds[index17 + 13];
      const inverseBind6 = inverseBinds[index17 + 14];
      const inverseBind7 = inverseBinds[index17 + 15];
      boneMatrices[index17 + 12] = value4 * inverseBind4 + value7 * inverseBind5 + value10 * inverseBind6 + worldMatrice[12] * inverseBind7;
      boneMatrices[index17 + 13] = value5 * inverseBind4 + value8 * inverseBind5 + value11 * inverseBind6 + worldMatrice[13] * inverseBind7;
      boneMatrices[index17 + 14] = value6 * inverseBind4 + value9 * inverseBind5 + value12 * inverseBind6 + worldMatrice[14] * inverseBind7;
      boneMatrices[index17 + 15] = inverseBind7;
    }
    this.skeleton.boneTexture.needsUpdate = true;
  }
}
const featuresHelper38 = () => {};
function featuresHelper39(point, point2, z, w) {
  const value = point.x;
  const value2 = point.y;
  const value3 = point.z;
  const value4 = point2.x;
  const value5 = point2.y;
  const value6 = point2.z;
  const value7 = point2.w;
  const value8 = value4 + value4;
  const value9 = value5 + value5;
  const value10 = value6 + value6;
  const value11 = value4 * value8;
  const value12 = value4 * value9;
  const value13 = value4 * value10;
  const value14 = value5 * value9;
  const value15 = value5 * value10;
  const value16 = value6 * value10;
  const value17 = value7 * value8;
  const value18 = value7 * value9;
  const value19 = value7 * value10;
  const value20 = z[0];
  const value21 = z[1];
  const value22 = z[2];
  const value23 = z[4];
  const value24 = z[5];
  const value25 = z[6];
  const value26 = z[8];
  const value27 = z[9];
  const value28 = z[10];
  let result = 1 - (value14 + value16);
  let result2 = value12 + value19;
  let result3 = value13 - value18;
  w[0] = value20 * result + value23 * result2 + value26 * result3;
  w[1] = value21 * result + value24 * result2 + value27 * result3;
  w[2] = value22 * result + value25 * result2 + value28 * result3;
  result = value12 - value19;
  result2 = 1 - (value11 + value16);
  result3 = value15 + value17;
  w[4] = value20 * result + value23 * result2 + value26 * result3;
  w[5] = value21 * result + value24 * result2 + value27 * result3;
  w[6] = value22 * result + value25 * result2 + value28 * result3;
  result = value13 + value18;
  result2 = value15 - value17;
  result3 = 1 - (value11 + value14);
  w[8] = value20 * result + value23 * result2 + value26 * result3;
  w[9] = value21 * result + value24 * result2 + value27 * result3;
  w[10] = value22 * result + value25 * result2 + value28 * result3;
  w[12] = value20 * value + value23 * value2 + value26 * value3 + z[12];
  w[13] = value21 * value + value24 * value2 + value27 * value3 + z[13];
  w[14] = value22 * value + value25 * value2 + value28 * value3 + z[14];
}
const featuresValue4 = Math.PI * 2;
const featuresHelper40 = value => `rgba(34,14,52,${value})`;
function featuresHelper41(x, y, z = false) {
  const values = z ? [...x, x[0]] : x;
  const items = [0];
  for (let index = 1; index < values.length; index++) {
    items.push(items[index - 1] + featuresHelper20(values[index], values[index - 1]));
  }
  const items2 = [];
  const item = items[items.length - 1];
  let result = 0;
  for (let index2 = 0; index2 < (z ? y : y + 1); index2++) {
    const value = index2 / y * item;
    for (; result < values.length - 2 && items[result + 1] < value;) {
      result++;
    }
    items2.push(featuresHelper22(values[result], values[result + 1], proportionsHelper4((value - items[result]) / (items[result + 1] - items[result] || 1))));
  }
  return items2;
}
const featuresHelper42 = (callback, second) => {
  const value = callback(second[0], second[1], second[2]);
  return featuresHelper17([callback(second[0] + .004, second[1], second[2]) - value, callback(second[0], second[1] + .004, second[2]) - value, callback(second[0], second[1], second[2] + .004) - value]);
};
function featuresHelper43(items, values, values2, value, callback, value2 = {}) {
  const length = values.length;
  const value3 = value2.closed ? length : length - 1;
  const items2 = [];
  const items3 = [];
  const items4 = [];
  const value4 = value + 1;
  for (let index = 0; index < length; index++) {
    const value5 = values[index > 0 ? index - 1 : value2.closed ? length - 1 : 0];
    const value6 = values[index < length - 1 ? index + 1 : value2.closed ? 0 : length - 1];
    const value7 = featuresHelper17(featuresHelper21(value6, value5, -1));
    const value8 = values2[index % values2.length];
    const value9 = featuresHelper17(featuresHelper21(value8, value7, -(value8[0] * value7[0] + value8[1] * value7[1] + value8[2] * value7[2])));
    items4.push(value7);
    items3.push(value9);
    items2.push(featuresHelper18(value9, value7));
  }
  const float64Array = new Float64Array(2);
  const value10 = items.grid(value3, value, (x, y, z) => {
    const value20 = x % length;
    callback(x / value3, y % value / value, float64Array);
    for (let index7 = 0; index7 < 3; index7++) {
      z[index7] = values[value20][index7] + items2[value20][index7] * float64Array[0] + items3[value20][index7] * float64Array[1];
    }
  });
  items.gridNormals(value10, value3, value, true);
  if (value2.closed) {
    for (let index2 = 0; index2 < value4 * 3; index2++) {
      const value11 = value10.v0 * 3 + index2;
      const value12 = value11 + value3 * value4 * 3;
      const ratio = (items.nrm[value11] + items.nrm[value12]) / 2;
      items.nrm[value11] = items.nrm[value12] = ratio;
    }
  }
  if (value2.skin) {
    const {
      rect,
      uv
    } = value2.skin;
    items.map(value10, rect, (item2, index7, item3, item4, item5) => {
      const value20 = item2 - value10.v0;
      uv(Math.floor(value20 / value4) / value3, value20 % value4 / value, item5);
    });
  }
  if (!value2.closed) {
    for (const item of [-1, 1]) {
      const value13 = item > 0 ? value3 : 0;
      const value14 = items4[value13];
      const value15 = value10.v0 + value13 * value4;
      const items5 = [];
      const value16 = items.dup(value15);
      const items6 = [0, 0, 0];
      for (let index3 = 0; index3 < value; index3++) {
        const value17 = items.dup(value15 + index3);
        items5.push(value17);
        for (let index4 = 0; index4 < 3; index4++) {
          items6[index4] += items.pos[value17 * 3 + index4] / value;
          items.smo[value17 * 3 + index4] = items.smo[(value15 + index3) * 3 + index4] = (items.nrm[value17 * 3 + index4] + value14[index4] * item) * .7;
          items.nrm[value17 * 3 + index4] = value14[index4] * item;
        }
      }
      for (let index5 = 0; index5 < 3; index5++) {
        items.smo[(value15 + value) * 3 + index5] = items.smo[value15 * 3 + index5];
        items.pos[value16 * 3 + index5] = items6[index5];
        items.nrm[value16 * 3 + index5] = value14[index5] * item;
      }
      for (let index6 = 0; index6 < value; index6++) {
        const value18 = items5[index6];
        const value19 = items5[(index6 + 1) % value];
        if (item > 0) {
          items.tri(value16, value18, value19);
        } else {
          items.tri(value16, value19, value18);
        }
      }
    }
  }
  items.end(value10);
  if (value2.skin) {
    items.mapped[items.mapped.length - 1].v1 = value10.v1;
  }
  return value10;
}
const featuresHelper44 = (x, y, z) => (first, second) => {
  const cosine = Math.cos(first * featuresValue4);
  const sine = Math.sin(first * featuresValue4);
  const ratio = 1 / Math.pow(Math.abs(cosine) ** z + Math.abs(sine) ** z, 1 / z);
  second[0] = cosine * ratio * x;
  second[1] = sine * ratio * y;
};
function featuresHelper45(value, value2, value3, value4, value5, value6, value7, value8, length, value9) {
  const value10 = Array.from({
    length
  }, (first, second) => {
    const value11 = (second + .5) / length * featuresValue4;
    return featuresHelper21(featuresHelper21(value2, value3, Math.cos(value11) * value5), value4, Math.sin(value11) * value6);
  });
  return value.sweep(value10, () => [value7, value7 * value8], value9, {
    closed: true,
    up: featuresHelper17(featuresHelper18(value3, value4))
  });
}
function featuresHelper46(value, value2, value3, value4, value5, value6, value7, value8, value9 = -1) {
  const value10 = value5 - value3;
  const value11 = value6 - value4;
  const value12 = Math.hypot(value10, value11) || 1;
  const value13 = -value11 / value12 * value7 * .5;
  const value14 = value10 / value12 * value7 * .5;
  const ratio = (value3 + value5) / 2;
  const ratio2 = (value4 + value6) / 2;
  for (const [item, item2] of [[value, value8], [value2, proportionsHelper23(value9)]]) {
    item.fillStyle = item2;
    item.beginPath();
    item.moveTo(value3 + value13, value4 + value14);
    item.quadraticCurveTo(ratio + value13 * .8, ratio2 + value14 * .8, value5, value6);
    item.quadraticCurveTo(ratio - value13 * .8, ratio2 - value14 * .8, value3 - value13, value4 - value14);
    item.fill();
  }
}
function featuresHelper47(drawing, value, value2, value3 = .34, value4 = .46) {
  const linearGradient = drawing.createLinearGradient(0, 0, 0, value.h);
  linearGradient.addColorStop(0, featuresHelper40(value3));
  linearGradient.addColorStop(value2, featuresHelper40(0));
  linearGradient.addColorStop(1 - value2, featuresHelper40(0));
  linearGradient.addColorStop(1, featuresHelper40(value4));
  drawing.fillStyle = linearGradient;
  drawing.fillRect(-value.w, -value.h, value.w * 3, value.h * 3);
}
function featuresHelper48(drawing, drawing2, value, value2, value3, fillStyle, value4 = 0, value5 = value.h, value6 = 0) {
  const maxValue = Math.max(1, Math.round(value.w / value2));
  const ratio = value.w / maxValue;
  drawing.fillStyle = fillStyle;
  for (let index = 0; index <= maxValue; index++) {
    const value7 = index * ratio;
    const linearGradient = drawing2.createLinearGradient(value7, 0, value7 + ratio, 0);
    linearGradient.addColorStop(0, proportionsHelper23(-value3));
    linearGradient.addColorStop(.22, proportionsHelper23(value3 * .55));
    linearGradient.addColorStop(.5, proportionsHelper23(value3));
    linearGradient.addColorStop(.78, proportionsHelper23(value3 * .55));
    linearGradient.addColorStop(1, proportionsHelper23(-value3));
    drawing2.fillStyle = linearGradient;
    drawing2.fillRect(value7, value4, ratio * 1.02, value5 - value4);
    drawing.beginPath();
    drawing.moveTo(value7 - ratio * .11, value5);
    drawing.lineTo(value7 + ratio * .11, value5);
    drawing.lineTo(value7 + ratio * .11 * (1 - value6), value4);
    drawing.lineTo(value7 - ratio * .11 * (1 - value6), value4);
    drawing.fill();
  }
}
function featuresHelper49(drawing, drawing2, value, value2, value3, value4, value5 = [], value6 = .17) {
  const shade = shadeColor(value3, .58);
  const value7 = value.w + value4;
  proportionsHelper1(drawing, value, value3);
  for (const [item, item2, item3] of value5) {
    drawing.fillStyle = item3;
    drawing.fillRect(-value4, value.h * item, value7 + value4, value.h * (item2 - item));
    drawing2.fillStyle = proportionsHelper23(.7);
    drawing2.fillRect(-value4, value.h * item, value7 + value4, value.h * (item2 - item));
    drawing.fillStyle = shadeColor(value3, .66);
    for (const item4 of [item, item2]) {
      drawing.fillRect(-value4, value.h * item4 - value4 * .035, value7 + value4, value4 * .07);
    }
  }
  for (const [item5, item6] of [[value.h * value6, 1], [value.h * (1 - value6), -1]]) {
    proportionsHelper29(drawing, drawing2, proportionsHelper24([[-value4, item5], [value7, item5]]), {
      deep: 1.3,
      wide: .3 * value4,
      shade
    });
    for (let index = 0; index < value.w; index += value4 * value2.range(.7, 1.5)) {
      featuresHelper46(drawing, drawing2, index, item5, index + value4 * value2.range(-.12, .12), item5 + item6 * value4 * value2.range(.35, .8), .13 * value4, shade, -1.1);
    }
  }
  featuresHelper47(drawing, value, value6 * .95);
}
function featuresHelper50(drawing, drawing2, value, value2, value3, value4) {
  drawing.fillStyle = featuresHelper40(.3);
  drawing.fillRect(value2, 0, .16 * value3, value.h);
  drawing2.fillStyle = proportionsHelper23(.8);
  drawing2.fillRect(value2 - 1.1 * value3, 0, 1.1 * value3, value.h);
  for (const item of [-.25, -.95]) {
    proportionsHelper30(drawing, drawing2, proportionsHelper24([[value2 + item * value3, 0], [value2 + item * value3, value.h]]), shadeColor(value4, 1.35), {
      long: .26 * value3,
      gap: .1 * value3,
      wide: .075 * value3
    });
  }
}
function featuresHelper51(drawing, value, value2, callback, fillStyle, value3, value4, value5, value6) {
  drawing.save();
  drawing.beginPath();
  callback(drawing);
  drawing.fillStyle = fillStyle;
  drawing.fill("evenodd");
  drawing.clip("evenodd");
  drawing.fillStyle = shadeColor(fillStyle, .82);
  for (let index = -value4 * 2; index < value4 * 2; index += .16 * value3) {
    drawing.beginPath();
    drawing.moveTo(value5 + index, value6 - value4);
    drawing.lineTo(value5 + index + .06 * value3, value6 - value4);
    drawing.lineTo(value5 + index + value4 + .06 * value3, value6 + value4);
    drawing.lineTo(value5 + index + value4, value6 + value4);
    drawing.fill();
  }
  drawing.restore();
  drawing.strokeStyle = shadeColor(fillStyle, .5);
  drawing.lineWidth = .07 * value3;
  drawing.lineJoin = "round";
  drawing.beginPath();
  callback(drawing);
  drawing.stroke();
  proportionsHelper28(value, value2, callback, 1.4, .06 * value3);
}
const featuresHelper52 = (...value) => proportionsHelper24(value, true);
const featuresHelper53 = (...value) => value2 => {
  for (const item of value) {
    item(value2);
  }
};
const featuresHelper54 = (x, y, z) => value => {
  value.moveTo(x + z, y);
  value.arc(x, y, z, 0, featuresValue4);
  value.closePath();
};
const featuresHelper55 = (value, value2, value3, value4, value5, value6) => value7 => {
  value7.moveTo(value + Math.cos(value5) * value4, value2 + Math.sin(value5) * value4);
  value7.arc(value, value2, value4, value5, value6);
  value7.arc(value, value2, value3, value6, value5, true);
  value7.closePath();
};
const featuresSettings5 = {
  lifeguards: featuresHelper53(...[0, 1, 2, 3].map(item => featuresHelper55(0, 0, .46, 1, item * 1.571 + .98, item * 1.571 + 2.16)), ...[0, 1, 2, 3].map(item => featuresHelper55(0, 0, .52, .94, item * 1.571 + .66, item * 1.571 + .91))),
  "third-rail": featuresHelper53(featuresHelper52([-.62, -1], [.62, -1], [.84, -.6], [.84, .5], [.6, .68], [-.6, .68], [-.84, .5], [-.84, -.6]), featuresHelper52([-.56, -.62], [.56, -.62], [.56, -.05], [-.56, -.05]), featuresHelper54(-.46, .3, .16), featuresHelper54(.46, .3, .16), featuresHelper52([-.95, .82], [.95, .82], [.95, 1], [-.95, 1])),
  "roof-rats": featuresHelper53(featuresHelper52([0, -.12], [.52, 1], [.28, 1], [0, .36], [-.28, 1], [-.52, 1]), featuresHelper54(0, -.42, .2), ...[0, Math.PI].flatMap(value => [featuresHelper55(0, -.42, .42, .6, value - .8, value + .8), featuresHelper55(0, -.42, .8, 1, value - .72, value + .72)])),
  "high-tide": drawing => {
    drawing.moveTo(-1, .62);
    drawing.bezierCurveTo(-.62, .55, -.6, -.78, .22, -.82);
    drawing.bezierCurveTo(.9, -.82, 1.04, -.1, .6, .06);
    drawing.bezierCurveTo(.72, -.28, .42, -.42, .18, -.28);
    drawing.bezierCurveTo(-.14, -.08, .06, .52, 1, .56);
    drawing.lineTo(1, .86);
    drawing.lineTo(-1, .86);
    drawing.closePath();
  },
  "kite-club": featuresHelper53(featuresHelper52([-.06, -1], [-.06, -.3], [-.6, -.3]), featuresHelper52([.06, -1], [.6, -.3], [.06, -.3]), featuresHelper52([-.6, -.18], [-.06, -.18], [-.06, .46]), featuresHelper52([.06, -.18], [.6, -.18], [.06, .46]), featuresHelper52([-.02, .62], [.3, .5], [.3, .76]), featuresHelper52([-.1, .62], [-.38, .5], [-.38, .76]), featuresHelper52([.08, .92], [.34, .82], [.34, 1.04])),
  "dust-devils": featuresHelper53(...[[0, -.8, .95, .19], [-.12, -.36, .7, .17], [.1, .05, .48, .15], [-.04, .44, .3, .14], [.08, .82, .14, .13]].map(([item, item2, item3, item4]) => value => {
    value.moveTo(item + item3, item2);
    value.ellipse(item, item2, item3, item4, 0, 0, featuresValue4);
    value.closePath();
  })),
  "cold-storage": featuresHelper53(featuresHelper54(0, 0, .17), ...[0, 1, 2, 3, 4, 5].flatMap(value => {
    const ratio = value * Math.PI / 3;
    const items = [Math.sin(ratio), -Math.cos(ratio)];
    const items2 = [Math.cos(ratio), Math.sin(ratio)];
    const apply = (first, second) => [items2[0] * first + items[0] * second, items2[1] * first + items[1] * second];
    return [featuresHelper52(apply(-.09, .26), apply(-.09, .5), apply(-.36, .72), apply(-.28, .86), apply(-.09, .72), apply(-.09, 1), apply(.09, 1), apply(.09, .72), apply(.28, .86), apply(.36, .72), apply(.09, .5), apply(.09, .26))];
  })),
  "midnight-snack": featuresHelper53(drawing => {
    drawing.moveTo(-1, 0);
    drawing.lineTo(1, 0);
    drawing.bezierCurveTo(.95, .6, .6, .82, .42, .84);
    drawing.lineTo(.42, 1);
    drawing.lineTo(-.42, 1);
    drawing.lineTo(-.42, .84);
    drawing.bezierCurveTo(-.6, .82, -.95, .6, -1, 0);
    drawing.closePath();
  }, ...[-.36, .3].map(item => value => {
    value.moveTo(item - .1, -.16);
    value.bezierCurveTo(item - .42, -.5, item + .2, -.6, item - .02, -1);
    value.bezierCurveTo(item + .42, -.66, item - .12, -.5, item + .12, -.16);
    value.closePath();
  })),
  nightshade: featuresHelper53(value => {
    for (let index = 0; index < 10; index++) {
      const value2 = index / 10 * featuresValue4 - Math.PI / 2;
      const value3 = index % 2 ? .4 : 1.02;
      if (index) {
        value.quadraticCurveTo(Math.cos(value2 - (index % 2 ? .12 : .5)) * .62, Math.sin(value2 - (index % 2 ? .12 : .5)) * .62, Math.cos(value2) * value3, Math.sin(value2) * value3);
      } else {
        value.moveTo(Math.cos(value2) * value3, Math.sin(value2) * value3);
      }
    }
    value.closePath();
  }, featuresHelper54(0, 0, .22)),
  kilowatt: featuresHelper52([.2, -1], [-.62, .16], [-.08, .16], [-.26, 1], [.62, -.26], [.06, -.26], [.52, -1])
};
const featuresResult1 = featuresHelper53(featuresHelper52([-1, .52], [-.92, -.6], [-.46, -.02], [0, -.92], [.46, -.02], [.92, -.6], [1, .52]), featuresHelper52([-.98, .66], [.98, .66], [.98, .9], [-.98, .9]));
const featuresHelper56 = (x, y, z, w) => drawing => {
  drawing.save();
  drawing.translate(y, z);
  drawing.scale(w, w);
  (featuresSettings5[x] ?? featuresResult1)(drawing);
  drawing.restore();
};
const featuresHelper57 = (first, second) => {
  let result = 11;
  for (const item of first) {
    result = (result * 37 + item.charCodeAt(0)) % 8191;
  }
  return result % second;
};
function featuresHelper58(items, value, value2, value3, values, value4, value5, value6) {
  const length = values.length;
  const value7 = featuresHelper17(featuresHelper18(value2, value3));
  const value8 = items.begin();
  const value9 = values.reduce((x, y, z) => {
    const value13 = values[(z + 1) % length];
    return x + y[0] * value13[1] - value13[0] * y[1];
  }, 0);
  const items2 = value9 > 0 ? values : [...values].reverse();
  const items3 = items2.map((item4, index) => {
    const value13 = items2[(index + length - 1) % length];
    const value14 = items2[(index + 1) % length];
    const value15 = value14[0] - value13[0];
    const value16 = value14[1] - value13[1];
    const value17 = Math.hypot(value15, value16) || 1;
    return [value16 / value17, -value15 / value17];
  });
  const items4 = [];
  const apply = (value13, value14, value15, value16, value17) => {
    const [value18, value19] = items3[value13];
    const value20 = items2[value13][0] - value18 * value14;
    const value21 = items2[value13][1] - value19 * value14;
    const value22 = featuresHelper21(featuresHelper21(featuresHelper21(value, value2, value20), value3, value21), value7, value15);
    const value23 = featuresHelper17(featuresHelper21(featuresHelper21([0, 0, 0], value7, value17), featuresHelper21([0, 0, 0], featuresHelper21(featuresHelper21([0, 0, 0], value2, value18), value3, value19)), value16));
    items4.push([value20, value21]);
    const value24 = items.vtx(value22[0], value22[1], value22[2], value23[0], value23[1], value23[2]);
    const value25 = featuresHelper17(featuresHelper21(featuresHelper21(featuresHelper21([0, 0, 0], value2, value18), value3, value19), value7, value15 > 0 ? .7 : -.7));
    for (let index = 0; index < 3; index++) {
      items.smo[value24 * 3 + index] = value25[index];
    }
    return value24;
  };
  const apply2 = (x, y, z, w) => items2.map((item4, index) => apply(index, x, y, z, w));
  const apply3 = (first, second) => {
    for (let index = 0; index < length; index++) {
      const value13 = (index + 1) % length;
      items.quad(first[index], first[value13], second[value13], second[index]);
    }
  };
  const value10 = ShapeUtils.triangulateShape(items2.map(item4 => new Vector2(item4[0], item4[1])), []);
  const value11 = apply2(value5, value4, 0, 1);
  const value12 = apply2(0, -value4, 0, -1);
  for (const [item, item2, item3] of value10) {
    items.tri(value11[item], value11[item2], value11[item3]);
    items.tri(value12[item], value12[item3], value12[item2]);
  }
  apply3(apply2(0, value4 - value5, .7, .7), apply2(value5, value4, .7, .7));
  apply3(apply2(0, -value4, 1, 0), apply2(0, value4 - value5, 1, 0));
  items.end(value8);
  if (value6) {
    items.map(value8, value6, (item4, index, item5, item6, item7) => {
      const [value13, value14] = items4[item4 - value8.v0];
      item7[0] = value6.w / 2 + value13;
      item7[1] = value6.h / 2 + value14;
    });
  }
  return value8;
}
class FeaturesController2 {
  constructor(value4, value5, value6, value7, value8 = 1e3) {
    this.g = value4;
    const {
      pos
    } = value4;
    const items = [];
    const items2 = [];
    const items3 = [];
    const value9 = Math.ceil((value6 - value5) / .03);
    const float32Array = new Float32Array(41 * value9);
    for (let index16 = 0; index16 < value4.nv; index16++) {
      const value10 = pos[index16 * 3 + 1];
      if (value10 <= value5 || value10 >= value6 || value7 && index16 >= value7.v0 && index16 < value7.v1) {
        continue;
      }
      const value11 = pos[index16 * 3];
      const value12 = pos[index16 * 3 + 2];
      const magnitude = Math.sqrt(value11 * value11 + value12 * value12);
      const value13 = Math.floor((Math.atan2(value11, value12) / Math.PI + 1) * 20) * value9 + Math.floor((value10 - value5) / .03);
      items.push(index16);
      items2.push(magnitude);
      items3.push(value13);
      if (magnitude > float32Array[value13]) {
        float32Array[value13] = magnitude;
      }
    }
    const values2 = items.filter((item29, index17) => items2[index17] > float32Array[items3[index17]] - .012);
    const maxValue = Math.max(1, Math.floor(values2.length / value8));
    this.at = values2.filter((item29, index17) => index17 % maxValue === 0).sort((left, right) => pos[left * 3 + 1] - pos[right * 3 + 1]);
    this.spot = new Float32Array(this.at.length * 3);
    this.at.forEach((item29, index17) => {
      for (let index18 = 0; index18 < 3; index18++) {
        this.spot[index17 * 3 + index18] = pos[item29 * 3 + index18];
      }
    });
    this.bones = this.at.reduce((first, second) => Math.max(first, value4.si[second * 4], value4.si[second * 4 + 1], value4.si[second * 4 + 2], value4.si[second * 4 + 3]), 0) + 1;
  }
  at;
  spot;
  bones;
  lay(first, second) {
    const {
      at,
      spot
    } = this;
    const {
      pos,
      si,
      sw
    } = this.g;
    const length = at.length;
    const value4 = second * second;
    const float32Array = new Float32Array(this.bones);
    const items = [];
    if (!length) {
      return;
    }
    const apply3 = (first2, second2) => {
      for (let index20 = at[first2] * 4, index21 = index20 + 4; index20 < index21; index20++) {
        if (sw[index20] > 0) {
          if (!float32Array[si[index20]]) {
            items.push(si[index20]);
          }
          float32Array[si[index20]] += second2 * sw[index20];
        }
      }
    };
    for (let index16 = first.v0; index16 < first.v1; index16++) {
      const value5 = pos[index16 * 3];
      const value6 = pos[index16 * 3 + 1];
      const value7 = pos[index16 * 3 + 2];
      let result2 = 0;
      let length2 = length;
      let result3 = -1;
      let ratio = 1 / 0;
      for (; result2 < length2;) {
        const value8 = result2 + length2 >> 1;
        if (spot[value8 * 3 + 1] < value6 - second * 2) {
          result2 = value8 + 1;
        } else {
          length2 = value8;
        }
      }
      for (let index17 = Math.min(result2, length - 1); index17 < length && (result3 < 0 || spot[index17 * 3 + 1] < value6 + second * 2); index17++) {
        const value9 = spot[index17 * 3] - value5;
        const value10 = spot[index17 * 3 + 1] - value6;
        const value11 = spot[index17 * 3 + 2] - value7;
        const value12 = value9 * value9 + value10 * value10 + value11 * value11;
        if (value12 < ratio) {
          ratio = value12;
          result3 = index17;
        }
        if (value12 < 4 * value4) {
          apply3(index17, Math.exp(-value12 / value4));
        }
      }
      if (!items.length) {
        apply3(result3, 1);
      }
      items.sort((left, right) => float32Array[right] - float32Array[left]);
      const value13 = items.length > 4 ? float32Array[items[4]] : 0;
      let result4 = 0;
      for (let index18 = 0; index18 < 4 && index18 < items.length; index18++) {
        result4 += float32Array[items[index18]] - value13;
      }
      for (let index19 = 0; index19 < 4; index19++) {
        const value14 = index19 < items.length && result4 > 1e-9;
        si[index16 * 4 + index19] = value14 ? items[index19] : items[0];
        sw[index16 * 4 + index19] = value14 ? (float32Array[items[index19]] - value13) / result4 : index19 ? 0 : 1;
      }
      for (const item29 of items) {
        float32Array[item29] = 0;
      }
      items.length = 0;
    }
  }
}
const featuresSettings6 = {
  tank: proportionsSettings2.mesh,
  tee: proportionsSettings2.cotton,
  cutoff: proportionsSettings2.cotton,
  hoodie: proportionsSettings2.fleece,
  hoodie_sl: proportionsSettings2.fleece,
  crop: proportionsSettings2.cotton,
  longsleeve: proportionsSettings2.cotton,
  tank_over_tee: proportionsSettings2.mesh,
  vest: proportionsSettings2.nylon,
  track_jacket: proportionsSettings2.nylon,
  overalls: proportionsSettings2.denim,
  shorts: proportionsSettings2.mesh,
  long_shorts: proportionsSettings2.mesh,
  short_shorts: proportionsSettings2.satin,
  joggers: proportionsSettings2.fleece,
  tights_shorts: proportionsSettings2.satin,
  cargo_shorts: proportionsSettings2.denim,
  track_pants: proportionsSettings2.nylon
};
const featuresSettings7 = {
  mesh: {
    wide: .024,
    high: .0095,
    crisp: .15,
    many: 1
  },
  cotton: {
    wide: .0265,
    high: .0105,
    crisp: .3,
    many: .8
  },
  fleece: {
    wide: .041,
    high: .0155,
    crisp: 0,
    many: .4
  },
  nylon: {
    wide: .026,
    high: .0125,
    crisp: 1,
    many: .9
  },
  denim: {
    wide: .034,
    high: .0115,
    crisp: .75,
    many: .3
  }
};
const featuresHelper59 = value => value === proportionsSettings2.mesh || value === proportionsSettings2.satin ? featuresSettings7.mesh : value === proportionsSettings2.fleece ? featuresSettings7.fleece : value === proportionsSettings2.nylon ? featuresSettings7.nylon : value === proportionsSettings2.denim ? featuresSettings7.denim : featuresSettings7.cotton;
const featuresLimit4 = .0045;
const featuresLimit5 = .62;
const featuresHelper60 = value => .585 - value.spec.belly * .012;
const featuresHelper61 = value => value < .752 ? (value - .5) / .252 * .56 : .56 + (value - .752) / .04 * .28;
const featuresResult2 = [0, 1, 2, 3, 4, 5, 6, 7].map(item => item * Math.PI / 4);
const featuresResult3 = [0, 1, 2, 3, 4, 5, 6].map(item => proportionsHelper5(.4, Math.PI * 2 - .4, item / 6));
function featuresHelper62(drawing, value, value2, value3, fillStyle, drawing2) {
  drawing.fillStyle = fillStyle;
  drawing.fillRect(-.01, value2, value.w + .02, value3 - value2);
  drawing.fillStyle = shadeColor(fillStyle, .72);
  const maxValue = Math.max(1, Math.round(value.w / .0085));
  const ratio = value.w / maxValue;
  for (let index = 0; index <= maxValue; index++) {
    if (drawing.fillRect(index * ratio - .0013, value2, .0026, value3 - value2), drawing2) {
      for (const [item, item2] of [[.0052, -.35], [.0026, -.95]]) {
        drawing2.fillStyle = proportionsHelper23(item2);
        drawing2.fillRect(index * ratio - item / 2, value2, item, value3 - value2);
      }
    }
  }
  const value4 = value2 < 0 ? value3 - .003 : value2;
  drawing.fillRect(-.01, value4, value.w + .02, .003);
  if (drawing2) {
    drawing2.fillStyle = proportionsHelper23(-1.1);
    drawing2.fillRect(-.01, value4, value.w + .02, .0022);
  }
}
const featuresLimit6 = 6;
const featuresLimit7 = 18;
const featuresHelper63 = value => value * value * (3 - 2 * value);
const featuresHelper64 = value => 6 * value * (1 - value);
const featuresLimit8 = .4;
const featuresHelper65 = value => .36 * Math.abs(value);
const featuresHelper66 = value => value + (1 - value) * .74;
const featuresHelper67 = value => value + .55;
let FeaturesController3 = class {
  folds;
  S;
  F;
  n = 0;
  constructor(items, y, z) {
    this.folds = items.map(item30 => {
      const value5 = featuresHelper65(item30.lean);
      const ratio = proportionsHelper5(1.2, 1.7, item30.crisp) * z / (featuresHelper66(value5) - value5);
      const items2 = [Math.max(item30.w[0], ratio), Math.max(item30.w[1], ratio)];
      return {
        ...item30,
        w: items2,
        h: item30.h * Math.sqrt((item30.w[0] + item30.w[1]) / (items2[0] + items2[1]))
      };
    });
    const value4 = items.length * (y ? 2 : 1);
    this.S = new Float64Array(value4 * (featuresLimit6 + 1) * 2);
    this.F = new Float64Array(value4 * featuresLimit7);
    for (const fold of this.folds) {
      for (const item29 of y ? [-y, 0, y] : [0]) {
        this.put(fold, item29, y);
      }
    }
  }
  put(x, y, z) {
    const value4 = featuresHelper68(x, featuresLimit6);
    const value5 = Math.max(x.w[0], x.w[1]) * featuresHelper67(featuresHelper66(featuresHelper65(x.lean)));
    let result2 = 1e9;
    let result3 = -1e9;
    let result4 = 1e9;
    let result5 = -1e9;
    let result6 = 0;
    for (let index16 = 0; index16 <= featuresLimit6; index16++) {
      const value6 = value4[index16][0] + y;
      const value7 = value4[index16][1];
      result2 = Math.min(result2, value6 - value5);
      result3 = Math.max(result3, value6 + value5);
      result4 = Math.min(result4, value7 - value5);
      result5 = Math.max(result5, value7 + value5);
      if (index16) {
        result6 += Math.hypot(value4[index16][0] - value4[index16 - 1][0], value4[index16][1] - value4[index16 - 1][1]);
      }
    }
    if (z && (result3 < 0 || result2 > z) || (this.n + 1) * featuresLimit7 > this.F.length) {
      return;
    }
    const value8 = this.n * featuresLimit7;
    const value9 = this.n * (featuresLimit6 + 1) * 2;
    for (let index17 = 0; index17 <= featuresLimit6; index17++) {
      this.S[value9 + index17 * 2] = value4[index17][0] + y;
      this.S[value9 + index17 * 2 + 1] = value4[index17][1];
    }
    const value10 = featuresHelper65(x.lean);
    const value11 = featuresHelper66(value10);
    this.F.set([result2, result3, result4, result5, x.w[0], x.w[1], x.h, x.lean < 0 ? -1 : 1, x.crisp, x.from, x.to, Math.min(.98, Math.max(.02, x.top)), value10, value11, featuresHelper67(value11), result6, x.line, 0], value8);
    this.n++;
  }
  at(x, y, z) {
    const {
      S: value4,
      F: value5,
      n: value6
    } = this;
    let result2 = 0;
    let result3 = 0;
    let result4 = 0;
    let result5 = 0;
    for (let index16 = 0, index17 = 0, index18 = 0; index16 < value6; index16++, index17 += featuresLimit7, index18 += (featuresLimit6 + 1) * 2) {
      if (x < value5[index17] || x > value5[index17 + 1] || y < value5[index17 + 2] || y > value5[index17 + 3]) {
        continue;
      }
      let result6 = 1e9;
      let result7 = 0;
      let result8 = 0;
      let result9 = 1;
      let result10 = 0;
      let result11 = 0;
      let enabled2 = false;
      for (let index19 = 0; index19 < featuresLimit6; index19++) {
        const value7 = index18 + index19 * 2;
        const value8 = value4[value7];
        const value9 = value4[value7 + 1];
        const value10 = value4[value7 + 2] - value8;
        const value11 = value4[value7 + 3] - value9;
        const value12 = value10 * value10 + value11 * value11 || 1e-12;
        const ratio = ((x - value8) * value10 + (y - value9) * value11) / value12;
        const value13 = ratio < 0 ? 0 : ratio > 1 ? 1 : ratio;
        const value14 = x - value8 - value10 * value13;
        const value15 = y - value9 - value11 * value13;
        const value16 = value14 * value14 + value15 * value15;
        if (value16 < result6) {
          const ratio2 = 1 / Math.sqrt(value12);
          result6 = value16;
          result7 = value14;
          result8 = value15;
          result9 = value10 * ratio2;
          result10 = value11 * ratio2;
          result11 = (index19 + value13) / featuresLimit6;
          enabled2 = (index19 > 0 || ratio > 0) && (index19 < featuresLimit6 - 1 || ratio < 1);
        }
      }
      const value17 = proportionsHelper5(value5[index17 + 4], value5[index17 + 5], result11);
      const magnitude = Math.sqrt(result6);
      const value18 = value5[index17 + 12];
      const value19 = value5[index17 + 13];
      const value20 = value5[index17 + 14];
      const value21 = (result9 * result8 - result10 * result7 < 0 ? -1 : 1) * value5[index17 + 7];
      const ratio3 = value21 * magnitude / value17;
      if (ratio3 <= -1 || ratio3 >= value20) {
        continue;
      }
      const value22 = value5[index17 + 8];
      let result12;
      let result13;
      let result14;
      let result15;
      let result16 = 0;
      if (ratio3 < value18) {
        const ratio4 = (ratio3 + 1) / (1 + value18);
        const ratio5 = 1 / (1 + value18);
        result14 = featuresHelper63(ratio4);
        result15 = featuresHelper64(ratio4) * ratio5;
        result12 = proportionsHelper5(result14, Math.pow(ratio4, 1.4), value22);
        result13 = proportionsHelper5(result15, 1.4 * Math.pow(ratio4, .4) * ratio5, value22);
      } else if (ratio3 < value19) {
        const ratio6 = 1 / (value19 - value18);
        const value23 = (ratio3 - value18) * ratio6;
        result12 = 1 - (1 + featuresLimit8) * proportionsHelper5(Math.pow(value23, 1.7), value23, value22);
        result13 = -1.4 * proportionsHelper5(1.7 * Math.pow(value23, .7), 1, value22) * ratio6;
        result14 = 1;
        result15 = 0;
        result16 = value23 * value23;
      } else {
        const ratio7 = 1 / (value20 - value19);
        const value24 = (ratio3 - value19) * ratio7;
        const value25 = featuresHelper63(value24);
        result12 = -featuresLimit8 * (1 - value25);
        result13 = featuresLimit8 * featuresHelper64(value24) * ratio7;
        result14 = 1 - value25;
        result15 = -featuresHelper64(value24) * ratio7;
        result16 = result14;
      }
      const value26 = value5[index17 + 11];
      const matches = result11 < value26;
      const value27 = matches ? result11 / value26 : (1 - result11) / (1 - value26);
      const value28 = value5[index17 + (matches ? 9 : 10)];
      const value29 = value28 + (1 - value28) * featuresHelper63(value27);
      const value30 = enabled2 ? (matches ? 1 : -1) * (1 - value28) * featuresHelper64(value27) / ((matches ? value26 : 1 - value26) * value5[index17 + 15]) : 0;
      const value31 = value5[index17 + 6];
      const value32 = magnitude > 1e-6 ? value21 / (magnitude * value17) : 0;
      const value33 = value32 ? result7 * value32 : -result10 * value5[index17 + 7] / value17;
      const value34 = value32 ? result8 * value32 : result9 * value5[index17 + 7] / value17;
      const value35 = .85 * value29 * result14;
      const value36 = 1 - value35;
      result3 = result3 * value36 - .85 * result2 * (value30 * result14 * result9 + value29 * result15 * value33) + value31 * (value30 * result12 * result9 + value29 * result13 * value33);
      result4 = result4 * value36 - .85 * result2 * (value30 * result14 * result10 + value29 * result15 * value34) + value31 * (value30 * result12 * result10 + value29 * result13 * value34);
      result2 = result2 * value36 + value31 * value29 * result12;
      result5 = Math.max(result5 * value36, value29 * result16 * value5[index17 + 16]);
    }
    z[0] = result2;
    z[1] = result3;
    z[2] = result4;
    z[3] = result5;
  }
};
function featuresHelper68(first, second) {
  const [value, value2, value3] = first.p;
  return Array.from({
    length: second + 1
  }, (first2, second2) => {
    const ratio = second2 / second;
    const value4 = (1 - ratio) * (1 - ratio);
    const value5 = 2 * ratio * (1 - ratio);
    const value6 = ratio * ratio;
    return [value[0] * value4 + value2[0] * value5 + value3[0] * value6, value[1] * value4 + value2[1] * value5 + value3[1] * value6];
  });
}
const featuresLimit9 = 1.55;
const featuresTable5 = [.4, .5, .3];
function featuresHelper69(value, value2, value3, value4, value5, value6, value7, callback, callback2 = () => 0) {
  const value8 = value4 + 1;
  const value9 = (value3 + 1) * value8;
  const float32Array = new Float32Array(value9 * 2);
  const float32Array2 = new Float32Array(value9 * 3);
  const float64Array = new Float64Array(4);
  const value10 = featuresHelper70(value9, value7);
  const value11 = value.pos.slice(value2.v0 * 3, (value2.v0 + value9) * 3);
  for (let index = 0; index <= value3; index++) {
    for (let index2 = 0; index2 <= value4; index2++) {
      const value12 = index * value8 + index2;
      const value13 = callback(value12);
      if (value13 <= .002) {
        continue;
      }
      value6.at(value10[value12 * 2], value10[value12 * 2 + 1], float64Array);
      float32Array[value12] = float64Array[0] * value13;
      float32Array[value9 + value12] = float64Array[3] * value13;
      const value14 = (value2.v0 + value12) * 3;
      const value15 = float64Array[3] * value13;
      for (let index3 = 0; index3 < 3; index3++) {
        value.col[value14 + index3] *= 1 - featuresTable5[index3] * value15;
      }
      if (float64Array[1] || float64Array[2]) {
        featuresHelper71(value11, value10, value3, value4, value5, index, index2, float64Array[1] * value13, float64Array[2] * value13, float32Array2, value12 * 3);
      }
    }
  }
  for (let index4 = 0; index4 < value9; index4++) {
    const value16 = (value2.v0 + index4) * 3;
    const nrm = value.nrm;
    for (let index5 = 0; index5 < 3; index5++) {
      value.pos[value16 + index5] += nrm[value16 + index5] * float32Array[index4];
      value.smo[value16 + index5] = nrm[value16 + index5];
    }
    value.pos[value16 + 1] -= callback2(index4) * float32Array[index4];
    const value17 = nrm[value16] - featuresLimit9 * float32Array2[index4 * 3];
    const value18 = nrm[value16 + 1] - featuresLimit9 * float32Array2[index4 * 3 + 1];
    const value19 = nrm[value16 + 2] - featuresLimit9 * float32Array2[index4 * 3 + 2];
    const ratio = 1 / (Math.hypot(value17, value18, value19) || 1);
    nrm[value16] = value17 * ratio;
    nrm[value16 + 1] = value18 * ratio;
    nrm[value16 + 2] = value19 * ratio;
  }
  featuresHelper74(value, value2, value3, value4, !!value5);
  featuresHelper73(value, value2, value3, value4);
  return float32Array;
}
const featuresHelper70 = (first, callback) => {
  const float32Array = new Float32Array(first * 2);
  const float64Array = new Float64Array(2);
  for (let index = 0; index < first; index++) {
    callback(index, float64Array);
    float32Array[index * 2] = float64Array[0];
    float32Array[index * 2 + 1] = float64Array[1];
  }
  return float32Array;
};
function featuresHelper71(value, value2, value3, value4, value5, value6, value7, value8, value9, value10, value11) {
  const value12 = value4 + 1;
  const value13 = value6 * value12 + value7;
  const value14 = value7 > 0 ? value13 - 1 : value5 ? value13 + value4 - 1 : value13;
  const value15 = value7 < value4 ? value13 + 1 : value5 ? value13 - value4 + 1 : value13;
  const value16 = value6 > 0 ? value13 - value12 : value13;
  const value17 = value6 < value3 ? value13 + value12 : value13;
  const value18 = value5 && (value7 === 0 || value7 === value4) ? value5 : 0;
  const value19 = value[value15 * 3] - value[value14 * 3];
  const value20 = value[value15 * 3 + 1] - value[value14 * 3 + 1];
  const value21 = value[value15 * 3 + 2] - value[value14 * 3 + 2];
  const value22 = value[value17 * 3] - value[value16 * 3];
  const value23 = value[value17 * 3 + 1] - value[value16 * 3 + 1];
  const value24 = value[value17 * 3 + 2] - value[value16 * 3 + 2];
  const value25 = value8 * (value2[value15 * 2] - value2[value14 * 2] + value18) + value9 * (value2[value15 * 2 + 1] - value2[value14 * 2 + 1]);
  const value26 = value8 * (value2[value17 * 2] - value2[value16 * 2]) + value9 * (value2[value17 * 2 + 1] - value2[value16 * 2 + 1]);
  const value27 = value19 * value19 + value20 * value20 + value21 * value21;
  const value28 = value22 * value22 + value23 * value23 + value24 * value24;
  const value29 = value19 * value22 + value20 * value23 + value21 * value24;
  const ratio = 1 / Math.max(value27 * value28 - value29 * value29, .05 * value27 * value28, 1e-16);
  const value30 = (value25 * value28 - value26 * value29) * ratio;
  const value31 = (value26 * value27 - value25 * value29) * ratio;
  value10[value11] = value19 * value30 + value22 * value31;
  value10[value11 + 1] = value20 * value30 + value23 * value31;
  value10[value11 + 2] = value21 * value30 + value24 * value31;
}
function* featuresHelper72(value, value2, value3, value4, value5, value6, value7, value8) {
  const value9 = value4 + 1;
  const value10 = (value3 + 1) * value9;
  const value11 = featuresHelper70(value10, value7);
  const value12 = value.pos.slice(value2.v0 * 3, (value2.v0 + value10) * 3);
  const float64Array = new Float64Array(6);
  const float64Array2 = new Float64Array(4);
  const float64Array3 = new Float64Array(3);
  const float64Array4 = new Float64Array(8);
  const {
    smo,
    nrm
  } = value;
  for (let index = 0; index <= value3; index++) {
    for (let index2 = 0; index2 <= value4; index2++) {
      const value13 = index * value9 + index2;
      const value14 = (value2.v0 + value13) * 3;
      if (value13 % 700 === 699) {
        yield;
      }
      float64Array.fill(0);
      value8.at(value13, float64Array);
      const value15 = value8.body(value12[value13 * 3], value12[value13 * 3 + 1], value12[value13 * 3 + 2], float64Array4);
      const value16 = value15 !== 0 && float64Array4[3] !== float64Array[0];
      const value17 = value16 ? proportionsHelper6(.004, .001, Math.abs(value15)) : 1;
      const value18 = value16 && value17 === 0 ? float64Array4[3] : float64Array[0];
      const value19 = value18 === float64Array4[3] ? value15 : 0;
      const value20 = float64Array[1] * value17;
      const value21 = (1 - float64Array[2]) * value17;
      if (!value18 || value20 < .002 && value21 < .002 && !float64Array[4] && !(value19 && float64Array4[4] > 1)) {
        continue;
      }
      float64Array2.fill(0);
      float64Array3.fill(0);
      if (value20 > .002) {
        value8.cloth.at(value11[value13 * 2], value11[value13 * 2 + 1], float64Array2);
        if (float64Array2[1] || float64Array2[2]) {
          featuresHelper71(value12, value11, value3, value4, value5, index, index2, float64Array2[1] * value20, float64Array2[2] * value20, float64Array3, 0);
        }
      }
      const value22 = float64Array2[0] * value20 - value6[value13] * value21;
      const value23 = nrm[value14] + (smo[value14] - nrm[value14]) * value21 - featuresLimit9 * float64Array3[0];
      const value24 = nrm[value14 + 1] + (smo[value14 + 1] - nrm[value14 + 1]) * value21 - featuresLimit9 * float64Array3[1];
      const value25 = nrm[value14 + 2] + (smo[value14 + 2] - nrm[value14 + 2]) * value21 - featuresLimit9 * float64Array3[2];
      const ratio = 1 / (Math.hypot(value23, value24, value25) || 1);
      value.gives.set(value2.v0 + value13, [smo[value14] * value22 + float64Array[3] + float64Array4[0] * value19, smo[value14 + 1] * value22 + float64Array[4] + float64Array4[1] * value19, smo[value14 + 2] * value22 + float64Array[5] + float64Array4[2] * value19, value18, value23 * ratio - nrm[value14], value24 * ratio - nrm[value14 + 1], value25 * ratio - nrm[value14 + 2], .8 * float64Array2[3] * value20 - .6 * value6[value10 + value13] * value21]);
    }
  }
}
function featuresHelper73(x, y, z, w) {
  const value = w + 1;
  const nrm = x.nrm;
  const apply = (first, second) => nrm[first * 3] * nrm[second * 3] + nrm[first * 3 + 1] * nrm[second * 3 + 1] + nrm[first * 3 + 2] * nrm[second * 3 + 2];
  const matches = x.idx[y.i0 + 1] === y.v0 + value;
  for (let index = 0, index2 = y.i0; index < z; index++) {
    for (let index3 = 0; index3 < w; index3++, index2 += 6) {
      const value2 = y.v0 + index * value + index3;
      const value3 = value2 + value + 1;
      const value4 = matches ? value2 + value : value2 + 1;
      const value5 = matches ? value2 + 1 : value2 + value;
      x.idx.set(apply(value2, value3) >= apply(value4, value5) ? [value2, value4, value3, value2, value3, value5] : [value2, value4, value5, value4, value3, value5], index2);
    }
  }
}
function featuresHelper74(value, value2, value3, value4, value5) {
  const value6 = value4 + 1;
  const smo = value.smo;
  const value7 = value2.v0 * 3;
  const float32Array = new Float32Array((value3 + 1) * value6 * 3);
  for (let index = Math.round(value4 / 14); index > 0; index--) {
    float32Array.set(smo.subarray(value7, value7 + float32Array.length));
    for (let index2 = 0; index2 <= value3; index2++) {
      for (let index3 = 0; index3 <= value4; index3++) {
        const value8 = index2 * value6 + index3;
        const value9 = index3 > 0 ? value8 - 1 : value5 ? value8 + value4 - 1 : value8;
        const value10 = index3 < value4 ? value8 + 1 : value5 ? value8 - value4 + 1 : value8;
        const value11 = index2 > 0 ? value8 - value6 : value8;
        const value12 = index2 < value3 ? value8 + value6 : value8;
        const apply = value18 => Math.min(1, Math.max(0, 5 * (float32Array[value8 * 3] * float32Array[value18 * 3] + float32Array[value8 * 3 + 1] * float32Array[value18 * 3 + 1] + float32Array[value8 * 3 + 2] * float32Array[value18 * 3 + 2]) - 3.6));
        const value13 = 2 * apply(value9);
        const value14 = 2 * apply(value10);
        const value15 = apply(value11);
        const value16 = apply(value12);
        let result = 0;
        for (let index4 = 0; index4 < 3; index4++) {
          const value17 = 2 * float32Array[value8 * 3 + index4] + value13 * float32Array[value9 * 3 + index4] + value14 * float32Array[value10 * 3 + index4] + value15 * float32Array[value11 * 3 + index4] + value16 * float32Array[value12 * 3 + index4];
          smo[value7 + value8 * 3 + index4] = value17;
          result += value17 * value17;
        }
        result = 1 / (Math.sqrt(result) || 1);
        for (let index5 = 0; index5 < 3; index5++) {
          smo[value7 + value8 * 3 + index5] *= result;
        }
      }
    }
  }
}
function featuresHelper75(drawing, value, value2, value3, value4 = 1) {
  drawing.save();
  drawing.globalCompositeOperation = "multiply";
  const value5 = value2.w;
  for (const item of value3) {
    if (item.line <= .05) {
      continue;
    }
    const value6 = 16;
    const items = featuresHelper68(item, value6);
    const value7 = featuresHelper66(featuresHelper65(item.lean));
    const value8 = item.lean < 0 ? -1 : 1;
    const apply = value10 => {
      const item2 = items[Math.max(0, value10 - 1)];
      const item3 = items[Math.min(value6, value10 + 1)];
      const value11 = Math.hypot(item3[0] - item2[0], item3[1] - item2[1]) || 1;
      const value12 = -(item3[1] - item2[1]) / value11 * value8;
      const value13 = (item3[0] - item2[0]) / value11 * value8;
      const ratio2 = value10 / value6;
      const value14 = proportionsHelper5(item.w[0], item.w[1], ratio2);
      const value15 = ratio2 < item.top ? ratio2 / item.top : (1 - ratio2) / (1 - item.top || 1);
      const value16 = ratio2 < item.top ? item.from : item.to;
      const value17 = (item.from > .99 ? 1 : featuresHelper63(Math.min(1, ratio2 * 5))) * (item.to > .99 ? 1 : featuresHelper63(Math.min(1, (1 - ratio2) * 5)));
      return [items[value10][0] + value12 * value7 * value14, value2.h - (items[value10][1] + value13 * value7 * value14), value12, -value13, (value16 + (1 - value16) * featuresHelper63(Math.min(1, value15))) * value17];
    };
    const items2 = items.map((item2, index) => apply(index));
    const apply2 = (value10, value11, value12, value13, value14 = 1) => {
      const apply3 = (first, second) => {
        const [value19, value20, value21, value22, value23] = items2[first];
        const value24 = second * Math.max(0, (value23 - value13) / (1 - value13)) ** value14;
        return [value19 + value21 * value24, value20 + value22 * value24];
      };
      for (const item2 of [0, -value5, value5]) {
        if (!(item2 && items2.every(item3 => item3[0] + item2 < -.03 || item3[0] + item2 > value5 + .03))) {
          value10.beginPath();
          for (let index = 0; index <= value6; index++) {
            const [value15, value16] = apply3(index, value11);
            value10.lineTo(value15 + item2, value16);
          }
          for (let index2 = value6; index2 >= 0; index2--) {
            const [value17, value18] = apply3(index2, value12);
            value10.lineTo(value17 + item2, value18);
          }
          value10.fill();
        }
      }
    };
    const value9 = item.line * value4;
    const ratio = (item.w[0] + item.w[1]) / 2;
    drawing.fillStyle = `rgba(74,50,110,${(.36 * Math.sqrt(value9) * Math.min(1, value4 + .1)).toFixed(3)})`;
    apply2(drawing, -.44 * ratio, .0012, .08, 1.7);
    drawing.fillStyle = `rgba(52,32,84,${(.62 * value9).toFixed(3)})`;
    apply2(drawing, -.0012, .0012, .22);
    value.fillStyle = proportionsHelper23(-.7 * value9);
    apply2(value, -.0012, .0012, .2);
  }
  drawing.restore();
}
function featuresHelper76(drawing, y, z) {
  drawing.save();
  drawing.globalCompositeOperation = "multiply";
  for (const item of z) {
    if (item.line <= .05) {
      continue;
    }
    const value = 16;
    const value2 = featuresHelper68(item, value);
    const value3 = featuresHelper66(featuresHelper65(item.lean));
    const value4 = item.lean < 0 ? -1 : 1;
    const items = [];
    const items2 = [];
    for (let index = 0; index <= value; index++) {
      const value5 = value2[Math.max(0, index - 1)];
      const value6 = value2[Math.min(value, index + 1)];
      const value7 = Math.hypot(value6[0] - value5[0], value6[1] - value5[1]) || 1;
      const value8 = -(value6[1] - value5[1]) / value7 * value4;
      const value9 = (value6[0] - value5[0]) / value7 * value4;
      const ratio = index / value;
      const value10 = value3 * proportionsHelper5(item.w[0], item.w[1], ratio);
      const value11 = .0015 * featuresHelper63(Math.min(1, ratio * 4)) * featuresHelper63(Math.min(1, (1 - ratio) * 3));
      items.push([value2[index][0] + value8 * (value10 - value11), y.h - value2[index][1] - value9 * (value10 - value11)]);
      items2.push([value2[index][0] + value8 * (value10 + value11), y.h - value2[index][1] - value9 * (value10 + value11)]);
    }
    drawing.fillStyle = `rgb(255,${Math.round(255 - 92 * item.line)},255)`;
    for (const item2 of [0, -y.w, y.w]) {
      drawing.beginPath();
      for (const [item3, item4] of items) {
        drawing.lineTo(item3 + item2, item4);
      }
      for (const [item5, item6] of items2.reverse()) {
        drawing.lineTo(item5 + item2, item6);
      }
      items2.reverse();
      drawing.fill();
    }
  }
  drawing.restore();
}
function featuresHelper77(callback, value, iterator, value2, value3 = 0) {
  const folds = [];
  return {
    folds,
    draw: (x, y, z = {}) => {
      const items = [iterator.next(), iterator.next(), iterator.next(), iterator.next(), iterator.next()];
      const apply = (first, second) => value3 ? callback(first[0] + value3 * proportionsHelper5(.17, .05, second) * iterator.range(-1, 1), first[1] + (second < .9 ? value3 * proportionsHelper5(.022, .006, second) : 0) * iterator.range(-1, 1)) : callback(first[0], first[1]);
      const value4 = apply(x, z.from ?? 0);
      const value5 = apply(y, z.to ?? 0);
      if (items[0] > (z.maybe ?? 1)) {
        return;
      }
      const value6 = value5[0] - value4[0];
      const value7 = value5[1] - value4[1];
      const value8 = Math.hypot(value6, value7) || 1;
      const value9 = (z.bow ?? 0) * value8 * proportionsHelper5(.7, 1.3, items[1]);
      const value10 = proportionsHelper5(.84, 1.18, items[2]);
      const value11 = z.drop ?? [0, -1];
      const value12 = -value7 * value11[0] + value6 * value11[1] < 0 ? -1 : 1;
      const value13 = -value7 / value8 * value12;
      const value14 = value6 / value8 * value12;
      folds.push({
        p: [value4, [(value4[0] + value5[0]) / 2 + value13 * value9 + (items[3] - .5) * .06 * value8, (value4[1] + value5[1]) / 2 + value14 * value9 + (items[4] - .5) * .06 * value8], value5],
        w: [(z.w?.[0] ?? 1) * value.wide * value2 * value10, (z.w?.[1] ?? .6) * value.wide * value2 * value10],
        h: (z.h ?? 1) * value.high * value2 * proportionsHelper5(.85, 1.15, items[3]),
        lean: value12 * (1 - (z.both ?? 0)),
        crisp: value.crisp,
        from: z.from ?? 0,
        to: z.to ?? 0,
        top: z.top ?? .4,
        line: z.line ?? .8
      });
    }
  };
}
const featuresValue5 = Math.PI;
function featuresHelper78(value) {
  const value2 = value.rnd.next();
  const value3 = value2 < .5 ? 1 : -1;
  const appearanceRandom = new AppearanceRandom(value2 * 61);
  const rounded = Math.floor(appearanceRandom.next() * 3);
  const matches = rounded === 1;
  const matches2 = rounded === 2;
  const {
    hem,
    belly,
    fem,
    end
  } = value;
  const {
    many
  } = value.hand;
  const {
    folds,
    draw
  } = featuresHelper77(value.at, value.hand, appearanceRandom, value.scale, 1);
  const matches3 = belly > .4;
  const matches4 = end === "short";
  const value4 = hem(0);
  const value5 = end === "band" ? value4 + .1 : value4;
  const value6 = value.sleeved ? 1 : .8;
  const value7 = end === "free" || matches4;
  const to = value7 ? 1 : .35;
  const value8 = value7 ? 1.5 : 1;
  const value9 = featuresHelper61(end === "band" ? .548 : .59);
  const value10 = matches3 ? featuresHelper61(.592) : matches4 ? featuresHelper61(.742) : fem > .5 ? featuresHelper61(.7) : featuresHelper61(.688);
  const value11 = matches3 ? .62 : proportionsHelper5(.46, .4, fem);
  for (const item of [1, -1]) {
    const value12 = item === value3 ? 1 : .8;
    if (value5 < value10 - .06) {
      draw([item * value11, value10], [item * value11 * 1.16, value5], {
        w: [.55, 1.4],
        h: .95 * value8 * value12,
        drop: [item, 0],
        to,
        top: .86,
        line: .55,
        bow: .04
      });
    }
    draw([item * .98, matches3 ? featuresHelper61(.6) : proportionsHelper5(featuresHelper61(.62), value10, .3)], [item * 1.1, value5], {
      w: [.5, 1.2],
      h: .8 * value8,
      drop: [-item, 0],
      to,
      top: .85,
      line: .5,
      maybe: .55 + .45 * many
    });
  }
  draw([.09 * value3, proportionsHelper5(value10, value5, .35)], [-.05 * value3, value5], {
    w: [.5, 1.1],
    h: .6 * value8,
    drop: [value3, 0],
    to,
    top: .9,
    line: .4,
    maybe: .3 + .6 * many
  });
  if (matches) {
    draw([featuresValue5 - value3 * .86, featuresHelper61(.742)], [featuresValue5 + value3 * .9, featuresHelper61(.655)], {
      w: [.6, 1],
      h: .95,
      bow: .1,
      top: .42,
      line: .6,
      both: .2
    });
    if (!matches4) {
      draw([featuresValue5 - value3 * .5, featuresHelper61(.69)], [featuresValue5 + value3 * 1.05, featuresHelper61(.598)], {
        w: [.55, .9],
        h: .85,
        bow: .1,
        top: .5,
        line: .55
      });
    }
  } else if (draw([featuresValue5 - .85, featuresHelper61(.752)], [featuresValue5 + .8, featuresHelper61(.755)], {
    w: [.7, .7],
    h: .55,
    bow: .13,
    top: .5,
    line: .3,
    both: .5
  }), matches2) {
    for (const item2 of [value3, -value3]) {
      draw([featuresValue5 - item2 * .2, featuresHelper61(.73)], [featuresValue5 - item2 * .14, Math.max(value5, featuresHelper61(.56))], {
        w: [.45, 1],
        h: .7,
        drop: [item2, 0],
        top: .7,
        line: .4,
        bow: .03,
        maybe: item2 === value3 ? 1 : .5
      });
    }
  } else {
    if (!matches4) {
      draw([featuresValue5 - .66, featuresHelper61(.716)], [featuresValue5 + .6, featuresHelper61(.72)], {
        w: [.8, .8],
        h: .75,
        bow: .17,
        top: .5,
        line: .45,
        both: .3
      });
    }
  }
  for (const item3 of [1, -1]) {
    draw([featuresValue5 - item3 * .52, featuresHelper61(.69)], [featuresValue5 - item3 * .44, value5], {
      w: [.55, 1.35],
      h: .9 * value8 * (item3 === value3 ? 1 : .8),
      drop: [item3, 0],
      to,
      top: .85,
      line: .5,
      bow: .05
    });
    draw([featuresValue5 - item3 * 1.02, featuresHelper61(.61)], [featuresValue5 - item3 * 1.12, value5], {
      w: [.5, 1.2],
      h: .75 * value8,
      drop: [item3, 0],
      to,
      top: .85,
      line: .45,
      maybe: .5 + .5 * many
    });
  }
  for (const item4 of [1, -1]) {
    for (const item5 of [0, 1]) {
      const apply = value26 => item5 ? featuresValue5 - item4 * value26 : item4 * value26;
      const value13 = item5 ? .742 : fem > .5 ? .738 : .748;
      const value14 = appearanceRandom.range(-.05, .34);
      const value15 = appearanceRandom.next();
      draw([apply(1.2), featuresHelper61(.717)], [apply(.36 + value14), featuresHelper61(value13)], {
        w: [.85, .5],
        h: .8 * value6,
        bow: .08,
        from: .55,
        top: .22,
        line: .75,
        maybe: value15 < .3 ? 0 : 1
      });
      draw([apply(1.3), featuresHelper61(.692)], [apply((matches3 ? .6 : .3) + .3 - value14), featuresHelper61(matches4 ? .7 : matches === (item4 === value3) ? .652 : .672)], {
        w: [1, .55],
        h: 1.05 * value6,
        bow: .1,
        from: .6,
        top: .26,
        line: .9,
        maybe: value15 > .78 ? 0 : 1
      });
      if (!matches4) {
        draw([apply(1.42), featuresHelper61(.668)], [apply(.84), featuresHelper61(.612)], {
          w: [.9, .55],
          h: .85,
          bow: .09,
          from: .4,
          top: .35,
          line: .7,
          maybe: .45 + .5 * many
        });
      }
    }
  }
  if (matches3) {
    for (const item6 of [value3, -value3]) {
      const value16 = item6 === value3 ? 1 : .75;
      draw([item6 * 1.5, featuresHelper61(.66)], [item6 * .52, featuresHelper61(.634)], {
        w: [.9, .45],
        h: 1.05 * value16,
        bow: .12,
        from: .5,
        top: .3,
        line: .85
      });
      draw([item6 * 1.6, featuresHelper61(.612)], [item6 * .7, featuresHelper61(.606)], {
        w: [.95, .5],
        h: 1.2 * value16,
        bow: .11,
        from: .55,
        top: .28,
        line: .95
      });
    }
  }
  if (value.pull) {
    const [pull, pull2] = value.pull;
    const value17 = featuresHelper61(.583);
    for (const item7 of [1, -1]) {
      draw([pull + item7 * pull2 * .45, value17 + .01], [pull + item7 * (pull2 + 1.15), featuresHelper61(.525)], {
        w: [.55, 1],
        h: 1.15,
        bow: .12,
        from: .7,
        top: .3,
        line: 1
      });
      draw([pull + item7 * pull2 * .75, value17], [pull + item7 * (pull2 + .8), featuresHelper61(.485)], {
        w: [.5, 1],
        h: 1.2,
        bow: .1,
        from: .8,
        top: .35,
        line: 1
      });
      draw([pull + item7 * pull2 * .2, value17 + .02], [pull + item7 * (pull2 + .95), featuresHelper61(.575)], {
        w: [.5, .8],
        h: .85,
        bow: .1,
        from: .6,
        top: .3,
        line: .8
      });
    }
  }
  if (end === "tuck" || value.pull) {
    const [value18, value19] = value.pull ?? [0, featuresValue5];
    const rounded2 = Math.round(4 + value19 * 3.4);
    for (let index = 0; index < rounded2; index++) {
      const value20 = value18 + value19 * (2 * (index + .5) / rounded2 - 1) + value.rnd.range(-.09, .09);
      draw([value20, featuresHelper61(.578)], [value20 + value.rnd.range(-.16, .16), featuresHelper61(value.rnd.range(.622, .655))], {
        w: [.42, .34],
        h: value.rnd.range(.5, .85),
        drop: [index % 2 ? 1 : -1, 0],
        from: .9,
        top: .12,
        line: .75
      });
    }
  }
  if (matches4) {
    return folds;
  }
  for (const item8 of [value3, -value3]) {
    const value21 = item8 === value3 ? 1 : .72;
    const value22 = value9 + (item8 === value3 ? 0 : .03);
    const value23 = end === "band" ? .7 : 1;
    draw([item8 * 1.72, value22 + .045], [item8 * (matches3 ? 1 : .68), value22 - .035 * value23], {
      w: [.85, .5],
      h: 1.2 * value21,
      bow: .1,
      from: .75,
      top: .24,
      line: 1
    });
    draw([item8 * 1.66, value22 - .045 * value23], [item8 * (matches3 ? 1.12 : .94), value22 + .012], {
      w: [.8, .45],
      h: 1.05 * value21,
      bow: .12,
      from: .8,
      top: .2,
      line: .9
    });
    if (end === "free") {
      draw([item8 * 1.74, value22 - .12], [item8 * .96, value22 - .165], {
        w: [.8, .5],
        h: .95 * value21,
        bow: .12,
        from: .7,
        top: .25,
        line: .8,
        maybe: item8 === value3 ? 1 : .5
      });
    }
    const value24 = matches2 ? .04 * value23 : matches && item8 !== value3 ? .025 * value23 : 0;
    const value25 = matches2 ? .62 : matches && item8 === value3 ? -.35 : -.12;
    draw([featuresValue5 - item8 * 1.36, value22 + .03 - value24], [featuresValue5 - item8 * value25, value22 - .02 * value23 - value24], {
      w: [.85, .6],
      h: 1.15 * value21,
      bow: .13,
      from: .35,
      top: .4,
      line: .95,
      maybe: matches && item8 !== value3 ? .35 : 1
    });
    draw([featuresValue5 - item8 * 1.3, value22 - .05 * value23 - value24], [featuresValue5 - item8 * (.3 + .4 * appearanceRandom.next()), value22 - .075 * value23 - value24], {
      w: [.8, .5],
      h: 1 * value21,
      bow: .14,
      from: .4,
      top: .36,
      line: .85,
      maybe: .5 + .5 * many
    });
  }
  return folds;
}
function featuresHelper79(value) {
  const {
    folds,
    draw
  } = featuresHelper77(value.at, value.hand, value.rnd, value.scale);
  const value2 = value.rnd.next() < .5 ? 1 : -1;
  const matches = value.belly > .4;
  const value3 = value.hem(0);
  const matches2 = value.end === "short";
  (matches2 ? [featuresHelper61(.725), featuresHelper61(.7)] : matches ? [featuresHelper61(.655), featuresHelper61(.605), featuresHelper61(.565)] : [featuresHelper61(.672), featuresHelper61(.636), featuresHelper61(.6), featuresHelper61(.562)]).forEach((item3, index) => {
    if (item3 < value3 + .03) {
      return;
    }
    const value5 = index % 2 ? -value2 : value2;
    draw([value5 * .98, item3 + .05], [-value5 * .66, item3 - .004], {
      w: [1.05, .7],
      h: [1.35, 1.75, 1.6, 1.2][index],
      bow: .12,
      from: .25,
      top: .42,
      line: 1
    });
    draw([-value5 * 1.02, item3 + .012], [-value5 * .05, item3 + .034], {
      w: [.8, .45],
      h: 1,
      bow: .12,
      from: .35,
      top: .3,
      line: .8
    });
  });
  for (const item of [1, -1]) {
    draw([featuresValue5 - item * .62, featuresHelper61(.752)], [featuresValue5 - item * .18, Math.max(value3 + .02, featuresHelper61(.585))], {
      w: [.7, .9],
      h: .65,
      bow: .05,
      both: .6,
      top: .45,
      line: .45,
      drop: [item, 0]
    });
    for (const item2 of [0, 1]) {
      const apply = value5 => item2 ? featuresValue5 - item * value5 : item * value5;
      const value4 = item2 ? .85 : 1;
      if (!matches2) {
        draw([apply(.86), Math.max(value3, featuresHelper61(.5))], [apply(1.46), featuresHelper61(.705)], {
          w: [1, .55],
          h: 1.15 * value4,
          bow: .07,
          to: .55,
          from: .15,
          top: .72,
          line: .85,
          drop: [item2 ? item : -item, 0]
        });
      }
      draw([apply(1.08), matches2 ? value3 : featuresHelper61(.565)], [apply(1.55), featuresHelper61(.712)], {
        w: [.9, .5],
        h: 1.05 * value4,
        bow: .05,
        to: .6,
        from: .2,
        top: .75,
        line: .8,
        drop: [item2 ? item : -item, 0]
      });
    }
  }
  return folds;
}
function featuresHelper80(x, y, z, w) {
  const sine = Math.sin(x);
  const value = Math.abs(sine);
  const value2 = proportionsHelper6(featuresHelper61(.735), featuresHelper61(.69), y);
  if (value > .72) {
    const value3 = proportionsHelper6(.72, .84, value) * value2;
    w[0] = sine > 0 ? proportionsLimit18 : proportionsLimit18 + proportionsLimit19;
    w[1] = value3;
    w[2] = 1 - .75 * value3;
    w[4] = .034 * value3 * proportionsHelper6(.42, 0, y - z);
    return;
  }
  const matches = Math.cos(x) > 0;
  const value4 = proportionsHelper6(.72, .58, value) * value2 * (matches ? proportionsHelper6(-.02, .09, y - z) : 1);
  w[0] = proportionsLimit17;
  w[1] = value4;
  w[2] = 1 - (matches ? .55 : .8) * value4;
}
function featuresHelper81(value, value2, value3, value4, value5, value6, value7) {
  const {
    folds,
    draw
  } = featuresHelper77(value, value2, value3, value4);
  const value8 = 9;
  for (let index = 0; index < value8; index++) {
    const value9 = (index + value3.range(-.25, .25)) / value8 * featuresValue5 * 2;
    const value10 = Math.sin(value9) < 0 ? -1 : 1;
    draw([value9, proportionsHelper5(value5, value6, value3.range(.05, .3))], [value9 + value3.range(-.1, .1), value6], {
      w: [.6, 1.2],
      h: value7 * value3.range(.7, 1.1),
      drop: [value10, 0],
      from: .3,
      to: 1,
      top: .9,
      line: .5
    });
  }
  return folds;
}
function featuresHelper82(value) {
  const {
    to,
    elbow,
    cuff
  } = value;
  const {
    many
  } = value.hand;
  const {
    folds,
    draw
  } = featuresHelper77(value.at, value.hand, value.rnd, value.scale);
  const matches = to > elbow * 1.2;
  const value2 = matches ? elbow : to;
  if (!matches) {
    draw([.45, value2 * .42], [.36, value2], {
      w: [.55, 1.05],
      h: .8,
      drop: [-1, 0],
      to: 1,
      top: .9,
      line: .5
    });
    draw([1.7, value2 * .5], [1.76, value2], {
      w: [.5, 1.05],
      h: .75,
      drop: [1, 0],
      to: 1,
      top: .9,
      line: .5,
      maybe: .4 + .6 * many
    });
    draw([2.75, value2 * .4], [2.85, value2], {
      w: [.55, 1.05],
      h: .85,
      drop: [1, 0],
      to: 1,
      top: .9,
      line: .5
    });
  }
  draw([-1, value2 * .26], [.95, value2 * .1], {
    w: [.8, .45],
    h: .8,
    bow: .1,
    from: .6,
    top: .25,
    line: .7
  });
  draw([-1.15, value2 * .44], [.98, value2 * (matches ? .62 : .74)], {
    w: [.95, .55],
    h: 1,
    bow: .1,
    from: .6,
    top: .3,
    line: .9
  });
  draw([-2.1, value2 * .3], [-4.1, value2 * .14], {
    w: [.85, .45],
    h: .8,
    bow: .1,
    from: .6,
    top: .25,
    line: .7
  });
  draw([-2, value2 * .48], [-4, value2 * (matches ? .66 : .78)], {
    w: [.95, .55],
    h: .95,
    bow: .1,
    from: .6,
    top: .3,
    line: .85
  });
  if (!matches) {
    return folds;
  }
  const value3 = .024 * value.scale * 1.93;
  draw([-1.25, elbow - 1.5 * value3], [1.05, elbow - .55 * value3], {
    w: [.8, .45],
    h: 1.05,
    bow: .12,
    from: .2,
    top: .35,
    line: .95
  });
  draw([1.35, elbow + .1 * value3], [-.95, elbow + .55 * value3], {
    w: [.85, .45],
    h: 1.15,
    bow: .12,
    from: .2,
    top: .35,
    line: 1
  });
  draw([-1.2, elbow + 1.5 * value3], [1.1, elbow + 2.1 * value3], {
    w: [.8, .45],
    h: .95,
    bow: .12,
    from: .2,
    top: .35,
    line: .85,
    maybe: .5 + .5 * many
  });
  draw([2.6, elbow - 1.1 * value3], [1.2, elbow + 1.4 * value3], {
    w: [.7, .4],
    h: .7,
    bow: .08,
    top: .4,
    line: .6,
    maybe: .4 + .5 * many
  });
  draw([1.9, elbow + 2.6 * value3], [-.4, proportionsHelper5(elbow, to, .62)], {
    w: [.7, .5],
    h: .75,
    bow: .06,
    top: .45,
    line: .6
  });
  if (!cuff) {
    return folds;
  }
  const value4 = to - .021 * value.scale * 1.93;
  draw([-2.4, value4 - 3.1 * value3], [-.2, value4 - 2.6 * value3], {
    w: [.8, .5],
    h: .95,
    bow: .12,
    top: .4,
    line: .8,
    maybe: .45 + .5 * many
  });
  draw([1, value4 - 2.5 * value3], [3.4, value4 - 2 * value3], {
    w: [.85, .5],
    h: 1.05,
    bow: .12,
    top: .4,
    line: .9
  });
  draw([2.3, value4 - 1.55 * value3], [-.5, value4 - 1.2 * value3], {
    w: [.9, .55],
    h: 1.25,
    bow: .1,
    top: .45,
    line: 1
  });
  draw([-1.5, value4 - 1.1 * value3], [1, value4 - .55 * value3], {
    w: [.9, .55],
    h: 1.2,
    bow: .1,
    top: .45,
    line: 1
  });
  draw([-2, value4 - .7 * value3], [-4.3, value4 - .4 * value3], {
    w: [.9, .55],
    h: 1.1,
    bow: .1,
    top: .45,
    line: .9
  });
  return folds;
}
function featuresHelper83(value) {
  const {
    elbow
  } = value;
  const {
    folds,
    draw
  } = featuresHelper77(value.at, value.hand, value.rnd, value.scale);
  const value2 = .024 * value.scale * 1.93;
  draw([-1.35, elbow - 2.1 * value2], [1.15, elbow - 1.35 * value2], {
    w: [.85, .5],
    h: 1.35,
    bow: .12,
    from: .25,
    top: .35,
    line: .9
  });
  draw([1.45, elbow - .5 * value2], [-1.2, elbow - .1 * value2], {
    w: [.95, .5],
    h: 1.9,
    bow: .12,
    from: .25,
    top: .38,
    line: 1
  });
  draw([-1.4, elbow + .9 * value2], [1.3, elbow + 1.05 * value2], {
    w: [.95, .5],
    h: 1.9,
    bow: .12,
    from: .25,
    top: .38,
    line: 1
  });
  draw([1.35, elbow + 2.2 * value2], [-1.05, elbow + 2.5 * value2], {
    w: [.85, .5],
    h: 1.3,
    bow: .12,
    from: .25,
    top: .35,
    line: .85
  });
  for (const [item, item2] of [[1.4, -1], [1.5, 1], [4.7, -1], [4.8, 1]]) {
    draw([featuresValue5 + (item < featuresValue5 ? -.25 : .25), elbow + item2 * .25 * value2], [item, elbow + item2 * 2.9 * value2], {
      w: [.55, .8],
      h: .85,
      bow: .08,
      from: .5,
      top: .3,
      line: .7
    });
  }
  return folds;
}
function featuresHelper84(x, y, z, w) {
  const value = proportionsHelper6(.3 * z, .6 * z, y) * proportionsHelper6(1.75 * z, 1.5 * z, y);
  w[0] = proportionsLimit11;
  w[1] = value;
  w[2] = 1 - proportionsHelper5(.75, .5, proportionsHelper6(-.2, .6, Math.cos(x))) * value;
}
function featuresHelper85(value, value2, callback, value3, callback2, value4 = .0066 * value3) {
  const ratio = 2 * value3 / (value4 * value4);
  value.each(value2, (x, y, z, w) => {
    const value5 = callback2(x, z);
    if (value5 <= 0) {
      return;
    }
    const value6 = ratio * ((callback(y + value4, z - value4, w - value4) + callback(y - value4, z - value4, w + value4) + callback(y - value4, z + value4, w - value4) + callback(y + value4, z + value4, w + value4)) / 4 - callback(y, z, w)) - value3 / Math.max(.012 * value3, Math.hypot(y, w));
    featuresHelper87(value, x, value5 * proportionsHelper6(-12, -78, value6), value5 * proportionsHelper6(12, 60, value6));
  });
}
function featuresHelper86(x, y, callback) {
  x.each(y, (x2, y2, z, w) => {
    const value = x2 * 3;
    const [value2, value3, value4] = callback(z);
    const ratio = y2 / (value3 * value3);
    const value5 = w - value2;
    const value6 = Math.hypot(ratio, value5) || 1;
    const value7 = proportionsHelper5(x.nrm[value], ratio / value6, value4);
    const value8 = x.nrm[value + 1] * (1 - value4);
    const value9 = proportionsHelper5(x.nrm[value + 2], value5 / value6, value4);
    const value10 = Math.hypot(value7, value8, value9) || 1;
    x.smo[value] = value7 / value10;
    x.smo[value + 1] = value8 / value10;
    x.smo[value + 2] = value9 / value10;
  });
}
function featuresHelper87(x, y, z, w = 0) {
  const value = y * 3;
  x.col[value] *= 1 - .1 * z + .03 * w;
  x.col[value + 1] *= 1 - .2 * z + .03 * w;
  x.col[value + 2] *= 1 - .19 * z + .02 * w;
  x.srf[value + 2] += .24 * z - .12 * w;
}
function featuresHelper88(x, y, z) {
  const value = y * 3;
  const value2 = .46 * z;
  x.col[value] *= 1 - value2 * .55;
  x.col[value + 1] *= 1 - value2;
  x.col[value + 2] *= 1 - value2 * .92;
}
function featuresHelper89(value, value2, callback, value3, callback2 = () => true, value4 = 0, value5 = null) {
  const pos = value.pos;
  const nrm = value.nrm;
  value.each(value2, (x, y, z, w) => {
    if (!callback2(z)) {
      return;
    }
    const value6 = callback(y, z, w);
    if (value6 >= value3) {
      return;
    }
    const value7 = x * 3;
    if (value4) {
      value.srf[value7 + 2] += value4 * proportionsHelper6(value3, value3 * .4, value6);
    }
    if (value6 <= -value3 * .2) {
      value.ink[x] = 0;
      return;
    }
    const ratio = (value3 - Math.max(0, value6)) ** 2 / (4 * value3);
    const value8 = value5 ? .5 * proportionsHelper6(.25, .7, nrm[value7] * value5[0] + nrm[value7 + 1] * value5[1] + nrm[value7 + 2] * value5[2]) : 0;
    pos[value7] += nrm[value7] * ratio;
    pos[value7 + 1] += nrm[value7 + 1] * ratio;
    pos[value7 + 2] += nrm[value7 + 2] * ratio;
    value.ink[x] *= Math.max(value8, proportionsHelper6(value3 * .1, value3 * .95, value6));
  });
}
function featuresHelper90(value, value2, value3, value4, value5) {
  const value6 = value2 * 3;
  const value7 = value5 * value3;
  const value8 = .5 * value3 + .5 * value4;
  value.col[value6] *= (1 + .95 * value7) * (1 + .02 * value8);
  value.col[value6 + 1] *= (1 + 1.05 * value7) * (1 - .085 * value8);
  value.col[value6 + 2] *= (1 + 1.3 * value7) * (1 - .075 * value8);
}
function featuresHelper91(drawing, values, z, w = .12) {
  const items = [];
  const items2 = [];
  values.forEach((item, index) => {
    const value = values[Math.max(0, index - 1)];
    const value2 = values[Math.min(values.length - 1, index + 1)];
    const value3 = value2[0] - value[0];
    const value4 = value2[1] - value[1];
    const value5 = Math.hypot(value3, value4) || 1;
    const value6 = z * .5 * (w + (1 - w) * Math.sin(Math.PI * index / (values.length - 1)));
    items.push([item[0] - value4 / value5 * value6, item[1] + value3 / value5 * value6]);
    items2.push([item[0] + value4 / value5 * value6, item[1] - value3 / value5 * value6]);
  });
  drawing.beginPath();
  [...items, ...items2.reverse()].forEach(([item, item2], index) => index ? drawing.lineTo(item, item2) : drawing.moveTo(item, item2));
  drawing.closePath();
  drawing.fill();
}
const featuresLimit10 = .0042;
const featuresHelper92 = value => [facesValue1.handL, facesLimit1 + value * 3, facesLimit1 + value * 3 + 1, ...(value < 4 ? [facesLimit1 + value * 3 + 2] : [])];
// Pass the remaining hand weight down the finger chain at successive local Y thresholds, shifting each transition with surface orientation.
function writeFingerSkinWeights(finger, fingerIndex, localY, dorsalBlend, height, boneWeightPairs) {
  const chain = featuresHelper92(fingerIndex);
  const lastBoneIndex = chain.length - 1;
  let remainingWeight = 1;
  for (let index = 0; index < lastBoneIndex; index++) {
    const value = (index ? .0048 : .0064) * height;
    const value2 = finger.at[index][1] - (index ? .003 : .006) * height * (dorsalBlend * 2 - 1) - (index ? 0 : .002 * height);
    const value3 = proportionsHelper6(value2 + value, value2 - value, localY);
    boneWeightPairs[index * 2] = chain[index];
    boneWeightPairs[index * 2 + 1] = remainingWeight * (1 - value3);
    remainingWeight *= value3;
  }
  boneWeightPairs[lastBoneIndex * 2] = chain[lastBoneIndex];
  boneWeightPairs[lastBoneIndex * 2 + 1] = remainingWeight;
}
function featuresHelper93(value, value2, value3, value4, value5) {
  const hand = value.hand;
  const value6 = value.h;
  let result = 0;
  for (; result < 2 && value4 < hand[result + 1].o[2];) {
    result++;
  }
  const value7 = proportionsHelper4((hand[result].o[2] - value4) / (hand[result].o[2] - hand[result + 1].o[2]));
  const value8 = proportionsHelper5(hand[result].o[1], hand[result + 1].o[1], value7) - .006 * value6 * (2 * proportionsHelper6(-.005 * value6, .007 * value6, value2) - 1) - .002 * value6;
  const value9 = proportionsHelper6(value8 + .0064 * value6, value8 - .0064 * value6, value3);
  const value10 = proportionsHelper6(.32, .68, value7);
  value5.fill(0);
  value5[0] = facesValue1.handL;
  value5[1] = 1 - value9;
  value5[2] = facesLimit1 + result * 3;
  value5[3] = value9 * (1 - value10);
  value5[4] = facesLimit1 + (result + 1) * 3;
  value5[5] = value9 * value10;
}
function featuresHelper94(value) {
  const float64Array = new Float64Array(8);
  return value.hand.map((item, index) => ({
    path: item.path,
    ra: item.r * 1.17,
    rb: item.r * 1.05,
    bones: value2 => {
      float64Array.fill(0);
      writeFingerSkinWeights(item, index, (value2 - item.o[1]) / item.m[4], .5, value.h, float64Array);
      const value3 = float64Array[7] > .001 ? 2 : 0;
      return [float64Array[value3], float64Array[value3 + 1], float64Array[value3 + 2], float64Array[value3 + 3], float64Array[value3 + 4], float64Array[value3 + 5]];
    }
  }));
}
function createHandPose(body) {
  const value = body.h;
  const value2 = body.hand[4];
  const value3 = -(body.d.upperArm + body.d.foreArm + body.d.palm);
  const apply = value23 => new Vector3(...value23);
  const value4 = apply(value2.o);
  const value5 = proportionsLimit20 * value;
  const value6 = apply([-.0236 * value5, value3 + .0072 * value5, .0246 * value5]);
  const value7 = apply([-.0352 * value5, value3 + .0012 * value5, .0035 * value5]);
  const value8 = value6.clone().sub(value4).normalize();
  const value9 = value7.clone().sub(value6).normalize();
  const value10 = value8.clone().cross(value9).normalize();
  const apply2 = value23 => {
    const value24 = value23.clone().negate();
    const value25 = value10.clone().negate();
    const value26 = value24.clone().cross(value25);
    return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(value26, value24, value25));
  };
  const [value11, value12, value13, value14, value15, value16, value17, value18, value19] = value2.m;
  const value20 = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(apply([value11, value12, value13]), apply([value14, value15, value16]), apply([value17, value18, value19]))).invert();
  const value21 = apply2(value8).multiply(value20);
  const value22 = apply2(value9).multiply(value20);
  return {
    joints: body.hand.map(item => item.at.slice(0, -1).map(item2 => item.to(item2))),
    shut: [value21, value21.clone().invert().multiply(value22)]
  };
}
const featuresValue6 = Math.PI * 2;
const featuresHelper95 = value => ({
  w: .066,
  h: .083 * value,
  up: .011 * value
});
// Skin the five digits locally, add textured nails at details 2 and 3, then move them to arm space and blend the roots into the palm.
function* buildSkinnedFingers(mesh, body, detail, fingerRects, palmLightening) {
  const height = body.h;
  const handRange = mesh.begin();
  const radialSegments = [4, 6, 8, 10][detail];
  const shaftSegments = [4, 6, 8, 14][detail];
  const tipSegments = [1, 1, 2, 3][detail];
  const palmBlendDistance = featuresLimit10 * height;
  const savedPen = {
    ...mesh.pen
  };
  const rootWeights = [];
  const boneWeightPairs = new Float64Array(8);
  const textureLayout = featuresHelper95(height);
  const fingerToArm = new Matrix4();
  for (const [item, item2] of body.hand.entries()) {
    const {
      at,
      m: item22,
      own
    } = item2;
    const value = at.length - 1;
    const value2 = -at[value][1];
    const value3 = item < 4 ? -.004 * height : -.012 * height;
    const apply = value7 => {
      let result = 0;
      for (; result < value - 1 && value7 > -at[result + 1][1];) {
        result++;
      }
      return proportionsHelper5(at[result][0], at[result + 1][0], proportionsHelper4((value7 + at[result][1]) / (at[result][1] - at[result + 1][1]))) - .08 * item2.r;
    };
    const value4 = proportionsHelper13(shaftSegments, value2, value3, value7 => {
      let result = 1;
      for (let index = 1; index < value; index++) {
        result += 1.5 * proportionsHelper7(value7, -at[index][1], .007 * height);
      }
      return result;
    });
    const apply2 = (x, y, z) => {
      const value7 = Math.PI + y / radialSegments * featuresValue6;
      const value8 = x < tipSegments ? (1 - x / tipSegments) * Math.PI * .5 : 0;
      const value9 = x < tipSegments ? value2 : value4[x - tipSegments];
      const cosine = Math.cos(value8);
      z[0] = apply(value9);
      z[1] = -value9;
      z[2] = 0;
      z[3] = Math.sin(value7) * cosine;
      z[4] = -Math.sin(value8);
      z[5] = Math.cos(value7) * cosine;
    };
    const float64Array = new Float64Array(6);
    const value5 = proportionsHelper12(own, shaftSegments + tipSegments, radialSegments, apply2, item2.r, .02 * height);
    const value6 = mesh.grid(shaftSegments + tipSegments, radialSegments, (x, y, z) => {
      apply2(x, y, float64Array);
      const value7 = value5[x * (radialSegments + 1) + y];
      for (let index = 0; index < 3; index++) {
        z[index] = float64Array[index] + float64Array[3 + index] * value7;
      }
    });
    mesh.fieldNormals(value6, own, 9e-4);
    if (fingerRects) {
      mesh.map(value6, fingerRects.skin, (item3, index, item4, item5, item6) => {
        item6[0] = (item + (item3 - value6.v0) % (radialSegments + 1) / radialSegments) * textureLayout.w;
        item6[1] = textureLayout.h - textureLayout.up - Math.min(-item4, textureLayout.h - textureLayout.up - .001);
      });
    }
    const items = [];
    const apply3 = (x, y, z) => {
      writeFingerSkinWeights(item2, item, y, z, height, boneWeightPairs);
      for (let index = 0; index < 4; index++) {
        mesh.si[x * 4 + index] = index <= value ? boneWeightPairs[index * 2] : 0;
        mesh.sw[x * 4 + index] = index <= value ? boneWeightPairs[index * 2 + 1] : 0;
      }
    };
    mesh.each(value6, (x, y, z) => {
      const value7 = proportionsHelper6(-.35, .45, mesh.nrm[x * 3]);
      apply3(x, z, value7);
      rootWeights.push(proportionsHelper6(-at[1][1] * .7, -at[1][1] * .1, -z));
      const value8 = proportionsHelper6(-at[value - 1][1], value2, -z);
      items.push(1 - value7, value8);
      mesh.srf[x * 3] *= Math.max(value7, value8) * proportionsHelper6(.002 * height, .008 * height, -z);
      mesh.srf[x * 3 + 2] += .09 * proportionsHelper6(-.3, -.75, mesh.nrm[x * 3]);
    });
    if (detail > 1 && fingerRects) {
      appendFingernail(mesh, item2, apply, detail, fingerRects.nail, value7 => {
        apply3(value7, -value2, 1);
        featuresHelper90(mesh, value7, 0, 1, palmLightening);
        rootWeights.push(0);
      });
    }
    const options2 = {
      ...value6,
      v1: mesh.nv,
      i1: mesh.ni
    };
    mesh.move(options2, fingerToArm.set(item22[0], item22[3], item22[6], item2.o[0], item22[1], item22[4], item22[7], item2.o[1], item22[2], item22[5], item22[8], item2.o[2], 0, 0, 0, 1));
    featuresHelper89(mesh, value6, body.palm, palmBlendDistance, undefined, .09);
    mesh.fieldNormals(value6, (x, y, z) => proportionsHelper8(item2.arm(x, y, z), body.palm(x, y, z), palmBlendDistance), .0018, value7 => body.palm(mesh.pos[value7 * 3], mesh.pos[value7 * 3 + 1], mesh.pos[value7 * 3 + 2]) < palmBlendDistance);
    mesh.each(value6, (x, y, z, w) => {
      mesh.ink[x] *= .62;
      const value7 = (x - value6.v0) * 2;
      const value8 = proportionsHelper6(2.6 * palmBlendDistance, .5 * palmBlendDistance, body.palm(y, z, w));
      featuresHelper90(mesh, x, proportionsHelper5(items[value7], proportionsHelper6(.35, -.3, mesh.nrm[x * 3]), value8), items[value7 + 1], palmLightening);
      let result = 1;
      for (const item3 of [item - 1, item + 1]) {
        if (item3 >= 0 && item3 < 4 && item < 4) {
          result = Math.min(result, body.hand[item3].arm(y, z, w));
        }
      }
      featuresHelper88(mesh, x, proportionsHelper6(.0042 * height, 4e-4 * height, result));
    });
    yield;
  }
  mesh.pen = savedPen;
  return {
    r: mesh.end(handRange),
    roots: Float32Array.from(rootWeights)
  };
}
// Project a nail grid onto the fingertip field using the thumb or finger dimensions, map the nail texture and apply tip weights before restoring the pen.
function appendFingernail(mesh, finger, centerXAtDistance, detail, nailRect, bindNailVertex) {
  const tipIndex = finger.at.length - 1;
  const radius = finger.r;
  const nailTipDistance = -finger.at[tipIndex][1] + (finger.thumb ? .86 : .76) * radius;
  const nailLength = (finger.thumb ? 1.55 : 1.32) * radius;
  const halfArcRadians = finger.thumb ? 1 : .92;
  const lengthSegments = detail > 2 ? 5 : 3;
  const arcSegments = detail > 2 ? 6 : 4;
  const savedPen = mesh.pen;
  mesh.pen = {
    ...savedPen,
    ink: 0,
    spec: .34,
    gloss: .62,
    skin: .45
  };
  const nailRange = mesh.grid(lengthSegments, arcSegments, (x, y, z) => {
    const ratio = x / lengthSegments;
    const value = (y / arcSegments * 2 - 1) * halfArcRadians * (1 - .1 * ratio);
    const value2 = nailTipDistance - nailLength * ratio;
    const value3 = centerXAtDistance(Math.min(value2, -finger.at[tipIndex][1]));
    const cosine = Math.cos(value);
    const sine = Math.sin(value);
    const value4 = findSurfaceDistanceAlongRay(finger.own, value3, -value2, 0, cosine, 0, sine, radius * .8, radius * 3) + radius * (.055 * proportionsHelper6(1, .75, ratio) * proportionsHelper6(halfArcRadians, halfArcRadians * .8, Math.abs(value)) + .05 * (1 - ratio));
    z[0] = value3 + cosine * value4;
    z[1] = -value2;
    z[2] = sine * value4;
  });
  mesh.fieldNormals(nailRange, finger.own, .0012);
  mesh.map(nailRange, nailRect, (item, index, item2, item3, item4) => {
    const value = item - nailRange.v0;
    item4[0] = value % (arcSegments + 1) / arcSegments * nailRect.w;
    item4[1] = Math.floor(value / (arcSegments + 1)) / lengthSegments * nailRect.h;
  });
  mesh.each(nailRange, bindNailVertex);
  mesh.pen = savedPen;
}
function featuresHelper96(x, y, {
  skin: value,
  nails: value2
}, w) {
  if (!w) {
    return null;
  }
  const value3 = y.h;
  const value4 = featuresHelper95(value3);
  const value5 = shadeColor(value, .5, "#4a1420");
  const value6 = shadeColor(value, .72, "#7a2a2c");
  const value7 = .5 + .5 * Math.max(y.old, y.bony);
  const skin = x.rect(value4.w * 5, value4.h, w > 1 ? 720 : 300, (x2, y2, z) => {
    proportionsHelper1(x2, y2, value);
    y.hand.forEach((item, index) => {
      const apply = value11 => (index + value11) * value4.w;
      const apply2 = value11 => value4.up + value11;
      const value9 = item.at.length - 1;
      const apply3 = (value11, value12, value13, value14, value15, fillStyle, value16) => {
        const value17 = Array.from({
          length: 9
        }, (first, second) => {
          const value18 = second / 4 - 1;
          return [apply(value11 + value18 * value13), apply2(value12 + value14 * (1 - value18 * value18))];
        });
        x2.fillStyle = fillStyle;
        featuresHelper91(x2, value17, value15);
        proportionsHelper27(z, y2, drawing => {
          value17.forEach(([item4, item5], index3) => index3 ? drawing.lineTo(item4, item5) : drawing.moveTo(item4, item5));
        }, value15 * 2.2, -value16);
      };
      for (let index2 = 1; index2 < value9; index2++) {
        const value10 = -item.at[index2][1];
        apply3(.25, value10 - 5e-4 * value3, .2, 6e-4 * value3, .0017, value5, .8);
        if (index2 === 1) {
          apply3(.25, value10 + .0022 * value3, .17, 6e-4 * value3, .0012, value6, .5);
        }
        for (const [item2, item3] of [[-.0026, 1], [0, 1.1], [.0026, .9]]) {
          if (item2 === 0 || value7 > .6 || index2 === 1) {
            apply3(.75, value10 + item2 * value3, .1 * item3, (item2 < 0 ? -1 : 1) * 8e-4 * value3, .0011 * value7 * 1.3, value6, .45);
          }
        }
      }
      if (index < 4) {
        apply3(.25, .0145 * value3, .2, 8e-4 * value3, .0015, value5, .7);
      }
    });
  });
  const value8 = value2 ?? shadeColor(shadeColor(value, .8, "#ff9d90"), colorBrightness(value) > .5 ? 1.16 : 1.34);
  const nail = x.rect(.016, .018, w > 1 ? 1700 : 300, (drawing, y2, drawing2) => {
    const {
      w: y22,
      h: y23
    } = y2;
    const apply = value9 => {
      drawing.beginPath();
      drawing.moveTo(value9, y23 + .001);
      drawing.lineTo(value9, y23 * .34);
      drawing.bezierCurveTo(value9, value9 - y23 * .07, y22 - value9, value9 - y23 * .07, y22 - value9, y23 * .34);
      drawing.lineTo(y22 - value9, y23 + .001);
      drawing.closePath();
    };
    proportionsHelper1(drawing, y2, value);
    drawing.fillStyle = shadeColor(value, .42, "#3a0f1c");
    apply(3e-4);
    drawing.fill();
    drawing.save();
    apply(.0011);
    drawing.clip();
    drawing.fillStyle = value8;
    drawing.fillRect(0, 0, y22, y23);
    if (!value2) {
      drawing.fillStyle = shadeColor(value8, 1.3);
      drawing.beginPath();
      drawing.ellipse(y22 / 2, y23 * .17, y22 * .27, y23 * .13, 0, 0, 7);
      drawing.fill();
      drawing.fillStyle = shadeColor(value8, 1.55);
      drawing.beginPath();
      drawing.moveTo(0, y23);
      drawing.lineTo(0, y23 * .84);
      drawing.quadraticCurveTo(y22 / 2, y23 * .94, y22, y23 * .84);
      drawing.lineTo(y22, y23);
      drawing.fill();
    }
    drawing.fillStyle = shadeColor(value8, .82);
    drawing.fillRect(y22 * .8, 0, y22 * .2, y23);
    drawing.fillStyle = shadeColor(value8, 1.75);
    drawing.beginPath();
    drawing.roundRect(y22 * .24, y23 * .3, y22 * .13, y23 * .42, y22 * .06);
    drawing.fill();
    drawing.restore();
    drawing2.fillStyle = "#8c8c8c";
    drawing2.fillRect(0, 0, y22, y23);
  });
  return {
    skin,
    nail
  };
}
function featuresHelper97(first, second) {
  const {
    y: first2
  } = first;
  if (second < .56) {
    return [proportionsHelper5(first2(.5), first2(.752), second / .56), 0];
  }
  if (second < .84) {
    const ratio = (second - .56) / .28;
    return [proportionsHelper5(first2(.752), first2(.792), ratio), ratio * .88];
  }
  const minValue = Math.min(1, (second - .84) / .16);
  const value = .88 * Math.pow(1 - minValue, 1.25);
  return [proportionsHelper5(first2(.792) + first.neckR * 1.21, first2(.828) + .084 * first.h, minValue) + .012 * first.h * minValue ** 6 - first.neckR * Math.tan(value), value];
}
const featuresLimit11 = .0038;
const featuresLimit12 = .0018;
const featuresHelper98 = value => proportionsHelper5(.021, .0125, value.cut) * value.h;
function* featuresHelper99(value, value2, value3, value4, value5, value6) {
  const {
    sc,
    oy
  } = value6;
  const value7 = .02 * value5.h;
  const ratio = value7 / sc;
  const apply = value9 => ratio * proportionsHelper6(-2.2, 1.2, value9);
  const apply2 = (x, y, z) => value6.bind(x, y, z) + apply(z / sc) * sc;
  const apply3 = value9 => value9 > oy - .03 * value5.h;
  featuresHelper89(value, value2, apply2, value7, apply3);
  value.fieldNormals(value2, (x, y, z) => proportionsHelper8(value5.torso(x, y, z), apply2(x, y, z), value7), .002, value9 => apply3(value.pos[value9 * 3 + 1]));
  value.each(value2, (x, y, z, w) => {
    const ratio2 = (z - oy) / sc;
    const ratio3 = w / sc;
    const value9 = proportionsHelper6(3.2, 4.6, ratio2) * proportionsHelper6(-.5, 1.5, ratio3);
    if (value9 <= 0) {
      return;
    }
    const value10 = value6.bind(y, z, w);
    const value11 = .1 * sc;
    const value12 = (value10 + .7 * sc) * value9;
    value.ink[x] *= 1 - value9;
    if (value12 <= 0) {
      return;
    }
    const value13 = value6.bind(y + value11, z, w) - value10;
    const value14 = value6.bind(y, z + value11, w) - value10;
    const value15 = value6.bind(y, z, w + value11) - value10;
    const ratio4 = value12 / (Math.hypot(value13, value14, value15) || 1);
    const value16 = x * 3;
    value.pos[value16] -= value13 * ratio4;
    value.pos[value16 + 1] -= value14 * ratio4;
    value.pos[value16 + 2] -= value15 * ratio4;
  });
  yield;
  const apply4 = (x, y, z) => value5.torso(x * sc, y * sc + oy, z * sc) / sc + apply(z);
  const apply5 = value9 => value9 < 10;
  featuresHelper89(value3, value4, apply4, ratio, apply5);
  const values = value3.nrm;
  const value8 = values.slice(value4.v0 * 3, value4.v1 * 3);
  const float32Array = new Float32Array(value4.v1 - value4.v0);
  value3.each(value4, (x, y, z, w) => {
    if (apply5(z)) {
      float32Array[x - value4.v0] = proportionsHelper6(ratio * 1.1, ratio * .35, apply4(y, z, w));
    }
  });
  value3.fieldNormals(value4, (x, y, z) => proportionsHelper8(value6.skull(x, y, z), apply4(x, y, z), ratio), .15, value9 => float32Array[value9 - value4.v0] > 0);
  value3.each(value4, value9 => {
    const value10 = float32Array[value9 - value4.v0];
    const value11 = value9 * 3;
    const value12 = (value9 - value4.v0) * 3;
    if (value10 <= 0) {
      return;
    }
    const value13 = proportionsHelper5(value8[value12], values[value11], value10);
    const value14 = proportionsHelper5(value8[value12 + 1], values[value11 + 1], value10);
    const value15 = proportionsHelper5(value8[value12 + 2], values[value11 + 2], value10);
    const ratio2 = 1 / (Math.hypot(value13, value14, value15) || 1);
    values[value11] = value13 * ratio2;
    values[value11 + 1] = value14 * ratio2;
    values[value11 + 2] = value15 * ratio2;
  });
}
const featuresHelper100 = (first, second) => -Math.PI / 2 + first / second * Math.PI * 2;
const featuresLimit13 = 9;

export { AthleteBoneMatrices, FeaturesController2, FeaturesController3, HairMeshBuilder, buildSkinnedFingers, createHandPose, featuresHelper1, featuresHelper10, featuresHelper100, featuresHelper11, featuresHelper12, featuresHelper13, featuresHelper14, featuresHelper15, featuresHelper17, featuresHelper18, featuresHelper19, featuresHelper2, featuresHelper20, featuresHelper21, featuresHelper22, featuresHelper3, featuresHelper34, featuresHelper40, featuresHelper41, featuresHelper42, featuresHelper43, featuresHelper44, featuresHelper45, featuresHelper46, featuresHelper47, featuresHelper48, featuresHelper49, featuresHelper50, featuresHelper51, featuresHelper56, featuresHelper57, featuresHelper58, featuresHelper59, featuresHelper60, featuresHelper61, featuresHelper62, featuresHelper69, featuresHelper7, featuresHelper72, featuresHelper73, featuresHelper74, featuresHelper75, featuresHelper76, featuresHelper77, featuresHelper78, featuresHelper79, featuresHelper80, featuresHelper81, featuresHelper82, featuresHelper83, featuresHelper84, featuresHelper85, featuresHelper86, featuresHelper87, featuresHelper88, featuresHelper89, featuresHelper90, featuresHelper91, featuresHelper93, featuresHelper94, featuresHelper96, featuresHelper97, featuresHelper98, featuresHelper99, featuresLimit10, featuresLimit11, featuresLimit12, featuresLimit13, featuresLimit4, featuresLimit5, featuresResult2, featuresResult3, featuresSettings6, featuresSettings7, featuresSettings8 }
