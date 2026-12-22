// Scalp profiles, facial hair contours and coverage by headwear. See issues 077.

import { CubicProfile, clampBodyValue, mixBodyValue, smoothBodyFalloff, smoothBodyStep, unitBodyValue } from './fields.js'
import { faceTextureMaxY, faceTextureMinY, faceTextureWidth, skullCenter } from './head.js'
import { colorBrightness } from './atlas.js'
import { skullAzimuth } from './features.js'

const hairRadiansPerDegree = Math.PI / 180;
const hairHalfCircle = Math.PI;
const hairlineFrontProfiles = {
  soft: [[0, 18.7], [14, 18.65], [28, 18.35], [38, 17.5], [46, 16.1], [53, 14.7], [59, 13.5]],
  round: [[0, 18.45], [16, 18.25], [31, 17.5], [43, 16.1], [52, 14.5], [60, 12.8]],
  high: [[0, 18.5], [9, 18.75], [18, 19.4], [28, 20.1], [36, 20], [43, 18.6], [49, 16.1], [55, 14.3], [60, 13.2]],
  peak: [[0, 17.4], [6, 17.8], [15, 18.7], [27, 19], [36, 18.4], [44, 16.7], [51, 14.9], [58, 13.6]],
  sharp: [[0, 18], [22, 18], [37, 17.85], [42.5, 17.6], [45, 17], [46.5, 15.8], [48.5, 14.6], [52, 14], [56, 13.75], [59, 13.1]]
};
const hairlineBackProfile = [[66, 11.3], [70, 9.6], [75, 8.8], [81, 9.1], [90, 12.4], [104, 13.2], [118, 11], [132, 8.8], [148, 7.6], [162, 7.2], [172, 6.5], [180, 6.1]];
const feminineHairlineBackProfile = [[66, 11.2], [71, 9.9], [76, 9.7], [81, 10.4], [90, 12.6], [104, 13.2], [118, 10.8], [132, 8.4], [148, 7.1], [162, 6.6], [173, 5.9], [180, 5.6]];
const makeHairProfile = (controlPoints, samples = 90) => new CubicProfile(0, hairHalfCircle, controlPoints.map(item => item[0] * hairRadiansPerDegree), controlPoints.map(item => item[1]), samples);
const hairFadeProfiles = {
  buzz: {
    top: makeHairProfile([[0, 9], [52, 12.4], [90, 13], [120, 10.8], [150, 9], [180, 8.6]]),
    most: .86,
    step: .9
  },
  fade: {
    top: makeHairProfile([[0, 9], [48, 14.6], [64, 15.7], [90, 16], [112, 14.8], [134, 12.4], [155, 11.1], [180, 10.7]]),
    most: 1,
    step: 1.05
  },
  flattop: {
    top: makeHairProfile([[0, 9], [48, 14.6], [64, 15.6], [90, 15.9], [130, 15.4], [180, 14.8]]),
    most: 1,
    step: 1.25
  },
  undercut: {
    top: makeHairProfile([[0, 9], [50, 14.4], [90, 14.6], [124, 12.6], [180, 11.4]]),
    most: .7,
    step: 1.15
  },
  mohawk: {
    top: makeHairProfile([[0, 9], [50, 15.4], [90, 15.8], [124, 13.6], [180, 11.6]]),
    most: .5,
    step: 1.2
  },
  frohawk: {
    top: makeHairProfile([[0, 9], [50, 15.6], [90, 16.6], [124, 15], [180, 13.4]]),
    most: .66,
    step: 1.15
  },
  cornrows: {
    top: makeHairProfile([[0, 9], [90, 9], [180, 5]]),
    most: .3,
    step: 1
  }
};
const fadeBands = [1, .7, .44, .22, .08, 0, 0];
const shavedPatterns = {
  stripe: [[[-50, 14.3], [-66, 14.5], [-92, 14.4], [-120, 13.6]]],
  slashes: [[[-58, 15.4], [-72, 16.9], [-92, 18.3]], [[-61, 14.1], [-76, 15.6], [-98, 17]]],
  twin: [[[-60, 13.6], [-84, 14.9], [-112, 14.3]], [[-66, 12.6], [-88, 13.9], [-112, 13.1], [-134, 11.2]]],
  bolt: [[[-54, 14.9], [-72, 16.4], [-82, 14.9], [-104, 16.6]]],
  steps: [[[-60, 15.7], [-114, 15.4]], [[-60, 14.5], [-96, 14.3]], [[-60, 13.3], [-78, 13.2]]],
  arrow: [[[-58, 16.1], [-74, 14.5], [-60, 13]], [[-74, 16.5], [-91, 14.6], [-76, 12.9]]]
};
const defaultHairlineByStyle = {
  fade: "sharp",
  flattop: "sharp",
  frohawk: "sharp",
  cornrows: "sharp",
  slick: "peak",
  long: "peak",
  topknot: "peak"
};
const tiedNapeProfile = [[118, 11.4], [132, 9.5], [145, 7.9], [155, 7.1], [164, 7.2], [173, 7.9], [180, 8.2]];
const tiedHairStyles = new Set(["ponytail", "high_pony", "bun", "topknot", "space_buns", "puffs"]);
const hairDataByHead = new WeakMap();
const hairlineAngleStep = hairHalfCircle / 240;
const hairlineArcStep = hairlineAngleStep * 8.3;
function prepareHairline(head, athlete) {
  const {
    hair
  } = athlete.look;
  const {
    style
  } = hair;
  const line = hair.line ?? defaultHairlineByStyle[style] ?? (head.fem > .5 ? "round" : "soft");
  const heights = new Float32Array(241);
  const back = head.fem > .5 ? feminineHairlineBackProfile : hairlineBackProfile;
  const profile = makeHairProfile([...hairlineFrontProfiles[line], ...(tiedHairStyles.has(style) ? [...back.filter(([item]) => item < 118), ...tiedNapeProfile] : back)].map(([item, item2]) => [item, mixBodyValue(item2, 9.95 + (item2 - 9.95) * head.D.ear, smoothBodyStep(68, 80, item) * smoothBodyStep(130, 110, item))]), 180);
  for (let index = 0; index <= 240; index++) {
    heights[index] = head.band ? Math.min(profile.at(index * hairlineAngleStep), head.band(index * hairlineAngleStep) + .2) : profile.at(index * hairlineAngleStep);
  }
  hairDataByHead.set(head, {
    id: athlete.id,
    hair,
    beard: athlete.look.facialHair,
    sharp: line === "sharp",
    y: heights,
    shave: hair.shave ? shavedPatterns[hair.shave] : []
  });
}
const hairDataForHead = head => hairDataByHead.get(head);
const hairlineHeight = (head, azimuth) => {
  const {
    y: heights
  } = hairDataForHead(head);
  const sample = Math.min(239.999, Math.abs(azimuth) / hairlineAngleStep);
  const index = Math.floor(sample);
  return mixBodyValue(heights[index], heights[index + 1], sample - index);
};
function distanceToHairline(head, azimuth, y) {
  const heights = hairDataForHead(head).y;
  const sample = Math.min(239.999, Math.abs(azimuth) / hairlineAngleStep);
  const segment = Math.floor(sample);
  let closest = 1e9;
  let segment2 = segment;
  const apply = value => {
    if (value < 0 || value > 239) {
      return;
    }
    const value2 = heights[value + 1] - heights[value];
    const value3 = (sample - value) * hairlineArcStep;
    const value4 = y - heights[value];
    const value5 = unitBodyValue((value3 * hairlineArcStep + value4 * value2) / (hairlineArcStep * hairlineArcStep + value2 * value2));
    const value6 = value3 - hairlineArcStep * value5;
    const value7 = value4 - value2 * value5;
    const value8 = value6 * value6 + value7 * value7;
    if (value8 < closest) {
      closest = value8;
      segment2 = value;
    }
  };
  for (let index = 0; index < 240 && (index < 6 || ((index - 5) * hairlineArcStep) ** 2 < closest); index += 5) {
    apply(segment - index);
    apply(segment + index);
  }
  for (let index2 = segment2 - 4, index3 = segment2 + 4; index2 <= index3; index2++) {
    apply(index2);
  }
  return (y >= mixBodyValue(heights[segment], heights[segment + 1], sample - segment) ? 1 : -1) * Math.sqrt(closest);
}
function sampleJawHeights(head) {
  const data = hairDataForHead(head);
  if (data.jaw) {
    return data.jaw;
  }
  const heights = new Float32Array(20);
  const epsilon = .15;
  for (let index = 0; index < 20; index++) {
    const sine = Math.sin(index * 5 * hairRadiansPerDegree);
    const cosine = Math.cos(index * 5 * hairRadiansPerDegree);
    let result = head.mouth.y - 1.9 + 2 * smoothBodyStep(20, 45, index * 5);
    let result2 = 9;
    let result3 = 0;
    let result4 = 0;
    let result5 = 12;
    for (; result > -2.5 && result3 < .62; result -= .3, result5 = 5) {
      result4 = result3;
      for (let index2 = 0; index2 < result5; index2++) {
        result2 -= head.skull(sine * result2, result, cosine * result2 + skullCenter[2]) * .8;
      }
      const value = head.skull(sine * result2, result, cosine * result2 + skullCenter[2]);
      const value2 = head.skull(sine * result2, result + epsilon, cosine * result2 + skullCenter[2]) - value;
      const value3 = head.skull(sine * (result2 + epsilon), result, cosine * (result2 + epsilon) + skullCenter[2]) - value;
      result3 = -value2 / (Math.hypot(value2, value3) || 1);
    }
    heights[index] = result + .3 + (result3 > result4 ? .3 * (result3 - .62) / Math.max(.05, result3 - result4) : 0);
  }
  const apply = value4 => heights[clampBodyValue(value4, 0, 19)];
  return data.jaw = heights.map((item, index3) => (apply(index3 - 2) + 2 * apply(index3 - 1) + 2 * item + 2 * apply(index3 + 1) + apply(index3 + 2)) / 8);
}
function beardDistance(style, head, x, y, azimuth) {
  const mouthY = head.mouth.y;
  const mouthWidth = head.mouth.w;
  const lipDistance = 1 - Math.hypot(x / (mouthWidth + .35), (y - mouthY + .12) / (y > mouthY ? .82 : 1 - .18 * smoothBodyFalloff(x, 0, .8)));
  const moustacheDistance = Math.max(y - (mouthY + 1.95 - .12 * x * x + .1 * smoothBodyFalloff(x, 0, .5)), x - (mouthWidth + .75 - .25 * (mouthY + 1.4 - y)), mouthY - .6 - .9 * smoothBodyStep(mouthWidth * .8, mouthWidth + .6, x) - y);
  const degrees = azimuth / hairRadiansPerDegree;
  const cheekHeight = beardCheekCurve.at(clampBodyValue(degrees, 0, 90)) + (mouthY - 4.85) * smoothBodyStep(72, 30, degrees);
  const value = 81 - .9 * Math.max(0, 9 - y);
  const value2 = (degrees - value) * .14;
  switch (style) {
    case "none":
      return 1;
    case "mustache":
      return Math.max(moustacheDistance, lipDistance, mouthY + .3 - y);
    case "goatee":
      {
        const value3 = (Math.hypot(x / (mouthWidth + 1), (y - mouthY + .1) / 1.95) - 1) * 1.7;
        const maxValue = Math.max(x - 2.4, y - mouthY - .2);
        return Math.max(Math.min(moustacheDistance, value3, maxValue), lipDistance);
      }
    case "chinstrap":
      {
        const value4 = sampleJawHeights(head);
        const apply = value6 => {
          const value7 = clampBodyValue(value6 / 5, 0, 18.99);
          const rounded = Math.floor(value7);
          return Math.max(mixBodyValue(value4[rounded], value4[rounded + 1], value7 - rounded) + .45, chinstrapCurve.at(clampBodyValue(value6, 0, 90)));
        };
        const ratio = (apply(degrees + 1.5) - apply(degrees - 1.5)) / (3 * .155);
        return Math.max(Math.min(Math.max(Math.abs(y - apply(degrees)) / Math.hypot(1, ratio) - mixBodyValue(.92, .74, smoothBodyStep(20, 60, degrees)), (degrees - 82) * .14), Math.max(moustacheDistance + .35, lipDistance)), lipDistance);
      }
    case "muttonchops":
      {
        const maxValue2 = Math.max(y - Math.min(cheekHeight + .6, 11), value2, (mixBodyValue(43, 66, smoothBodyStep(3.2, 9.5, y)) - degrees) * .14, .9 + 1.9 * smoothBodyStep(60, 42, degrees) - y);
        const value5 = smoothBodyStep(14, 48, degrees);
        return Math.max(Math.min(maxValue2, moustacheDistance, Math.max(Math.abs(y - mouthY - mixBodyValue(1.1, -.7, value5)) - mixBodyValue(.9, 2.1, value5), (degrees - 56) * .14)), lipDistance);
      }
    case "stubble":
    case "beard":
    case "full_beard":
      return Math.max(Math.min(Math.max(y - cheekHeight, value2), moustacheDistance), lipDistance);
  }
}
const beardCheekCurve = new CubicProfile(0, 90, [0, 14, 22, 32, 44, 56, 66, 72, 78, 90], [6.6, 6.5, 5.9, 5.6, 6, 7.1, 8.9, 10.6, 11.6, 11.8], 60);
const chinstrapCurve = new CubicProfile(0, 90, [0, 50, 60, 68, 78, 90], [-3, -3, 2.6, 6.2, 9.6, 12], 60);
const fadeTopHeight = (style, azimuth) => hairFadeProfiles[style]?.top.at(Math.abs(azimuth));
function tintLightHair(color) {
  const [red, green, blue] = parseHairColor(color);
  const strength = smoothBodyStep(.72, .9, Math.min(red, green, blue) / (Math.max(red, green, blue) || 1)) * smoothBodyStep(.25, .5, colorBrightness(color));
  const hex = value => Math.round(clampBodyValue(value, 0, 255)).toString(16).padStart(2, "0");
  return `#${hex(red * (1 + .02 * strength))}${hex(green)}${hex(blue * (1 - .06 * strength))}`;
}
function scalpCoverage(style, azimuth, y, distance) {
  if (style === "bald") {
    return .09 * smoothBodyStep(0, .8, distance);
  }
  const fade = hairFadeProfiles[style];
  const angle = Math.abs(azimuth);
  if (!fade) {
    return smoothBodyStep(-.12, .42, distance);
  }
  const level = Math.max(0, fade.top.at(angle) - y) / fade.step;
  const band = Math.min(5, Math.floor(level));
  return fade.most * mixBodyValue(1, mixBodyValue(fadeBands[band], fadeBands[band + 1], smoothBodyStep(.55, 1, level - band)), smoothBodyStep(44, 56, angle / hairRadiansPerDegree)) * smoothBodyStep(-.12, mixBodyValue(.35, 1.6, smoothBodyStep(112, 140, angle / hairRadiansPerDegree)), distance);
}
function makeScalpCullingTest(style, head, lid) {
  const cutoff = {
    bald: 99,
    buzz: 99,
    mohawk: 99,
    frohawk: 99,
    cornrows: 99,
    fade: 17.9,
    flattop: 17.6,
    undercut: 18.4
  }[style] ?? -99;
  return (x, y, z) => {
    const value = skullAzimuth(x, z);
    return y > cutoff && y > hairlineHeight(head, value) + 2.4 || lid !== undefined && y > lid(value) + 1.8;
  };
}
const faceTextureU = azimuth => (azimuth / (Math.PI * 2) + .5) * faceTextureWidth;
const faceTextureV = y => faceTextureMaxY - y;
function paintScalpPixels(ctx, patch, sample) {
  const canvas = document.createElement("canvas");
  const rgba = new Float64Array(4);
  const divisor = patch.k < 9 ? 2 : 1;
  const width = 208 / divisor;
  const height = 116 / divisor;
  const margin = 4 / divisor;
  const stride = width + margin * 2;
  canvas.width = stride;
  canvas.height = height;
  const context = canvas.getContext("2d");
  const imageData = context.createImageData(stride, height);
  const data = imageData.data;
  const uint32Array = new Uint32Array(data.buffer);
  for (let index = 0; index < height; index++) {
    const value = faceTextureMaxY - (index + .5) / height * (faceTextureMaxY - faceTextureMinY);
    const value2 = index * stride + margin;
    for (let index2 = 0; index2 < width / 2; index2++) {
      sample(((index2 + .5) / width - .5) * Math.PI * 2, value, rgba);
      const value3 = (value2 + index2) * 4;
      data[value3] = rgba[0];
      data[value3 + 1] = rgba[1];
      data[value3 + 2] = rgba[2];
      data[value3 + 3] = rgba[3] * 255;
      uint32Array[value2 + width - 1 - index2] = uint32Array[value2 + index2];
    }
    for (let index3 = 0; index3 < margin; index3++) {
      uint32Array[value2 - margin + index3] = uint32Array[value2 - margin + index3 + width];
      uint32Array[value2 + width + index3] = uint32Array[value2 + index3];
    }
  }
  context.putImageData(imageData, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(canvas, -margin / width * faceTextureWidth, 0, stride / width * faceTextureWidth, faceTextureMaxY - faceTextureMinY);
}
const parseHairColor = hex => {
  const rgb = parseInt(hex.slice(1), 16);
  return [rgb >> 16, rgb >> 8 & 255, rgb & 255];
};

export { beardDistance, distanceToHairline, faceTextureU, faceTextureV, fadeTopHeight, hairDataForHead, hairFadeProfiles, hairRadiansPerDegree, hairlineAngleStep, hairlineHeight, makeScalpCullingTest, paintScalpPixels, parseHairColor, prepareHairline, scalpCoverage, tintLightHair }
