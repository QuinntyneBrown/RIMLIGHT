// Combine rest poses, gaze and expression channels for the head mesh and shaders. See issues 074.

import { expressionChannels, expressionCount, expressionIndex, expressionPresets, neckFragment } from './materials.js'
import { facialExpressionNames, sampleFacialExpressionDeltas } from './features.js'
import { AppearanceRandom, clampBodyValue, mixBodyValue, smoothBodyStep } from './fields.js'
import { appearanceSeedForId, hasFaceOverride } from './faces.js'
import { Color, DynamicDrawUsage, Matrix3, Matrix4, Vector2, Vector3, Vector4 } from 'three'
import { faceDesignVectors, faceMotionVectors, headTurnSamples } from './face-uniforms.js'

const jawChannel = expressionIndex("jaw");
const upperLipChannel = expressionIndex("lipUp");
const lowerLipChannel = expressionIndex("lipDown");
const leftSmileChannel = expressionIndex("smileL");
const puckerChannel = expressionIndex("pucker");
const innerBrowChannel = expressionIndex("browInL");
const symmetricExpressionPairs = [[leftSmileChannel, leftSmileChannel + 1], [innerBrowChannel, innerBrowChannel + 1], [expressionIndex("browOutL"), expressionIndex("browOutR")], [expressionIndex("sneerL"), expressionIndex("sneerR")], [expressionChannels.shutL, expressionChannels.shutR], [expressionChannels.foldL, expressionChannels.foldR]];
function packExpression(preset) {
  const weights = new Float32Array(expressionChannels.N);
  facialExpressionNames.forEach((item, index) => {
    weights[index] = preset.acts?.[item] ?? 0;
  });
  [weights[expressionChannels.up], weights[expressionChannels.low]] = preset.eye ?? [1, 1];
  [weights[expressionChannels.shutL], weights[expressionChannels.shutR]] = preset.shut ?? [0, 0];
  [weights[expressionChannels.lookX], weights[expressionChannels.lookY]] = preset.look ?? [0, 0];
  weights[expressionChannels.iris] = preset.iris ?? 1;
  weights[expressionChannels.lip] = preset.lip ?? 1;
  (preset.lines ?? [0, 0, 0, 0, 0]).forEach((item, index) => {
    weights[expressionChannels.frown + index] = item;
  });
  return weights;
}
const restExpressionByAthlete = {
  cannonball: ["grin", .16],
  lanes: ["grin", .4],
  turnstile: ["grin", .3],
  ledge: ["smug", .5],
  satellite: ["smug", .2],
  riptide: ["smug", .45],
  tilt: ["smug", .7],
  pipa: ["grin", .34],
  ladeira: ["smug", .4],
  matinee: ["smug", .45],
  midnight: ["smug", .6],
  blackice: ["focus", .45],
  extraspicy: ["smug", .55],
  bigbatch: ["grin", .2],
  steam: ["smug", .3],
  thorn: ["smug", .35],
  orchid: ["smug", .3],
  breaker: ["smug", .6]
};
const lidColorByAthlete = {
  matinee: "#d08a1e",
  midnight: "#7a3fc0",
  blackice: "#3fa9cc",
  extraspicy: "#d02a2a",
  orchid: "#b8489a",
  tilt: "#3fb7a0"
};
const browColorByAthlete = {
  zero: "#eefaff"
};
const restExpressions = [["neutral", 0], ["smug", .35], ["grin", .25], ["smug", .6], ["focus", .35], ["grin", .12]];
const expressionAccents = [["smileL", .34], ["smileR", .34], ["browOutL", .4], ["browOutR", .4], ["sneerL", .4], ["pucker", .35], ["frown", .35], ["browInR", -.3]];
const packedPresets = Object.fromEntries(Object.keys(expressionPresets).map(item => [item, packExpression(expressionPresets[item])]));
const shadedHeadwear = new Set(["cap", "bucket", "visor"]);
const faceLuma = color => color.r * .3 + color.g * .6 + color.b * .1;
// Pack 20 design vectors once per athlete and refresh four expression vectors in place from gaze, blinks and facial actions each frame while sharing head rotation with the neck shader.
let AthleteExpression = class {
  constructor(athlete, head, seed) {
    this.H = head;
    this.rnd = new AppearanceRandom(seed % 977);
    this.blinkT = this.rnd.range(2, 5.2);
    this.dartT = this.rnd.range(.2, 1.5);
    this.tic.wait = this.rnd.range(2, 7);
    this.right = this.rnd.next() < .5;
    this.rest = restExpressionByAthlete[athlete.id] ?? (hasFaceOverride(athlete.id) ? restExpressions[0] : restExpressions[appearanceSeedForId(athlete.id) % restExpressions.length]);
    const faceLook = athlete.look.face;
    const {
      fem: feminineBlend,
      D: design
    } = head;
    const skinColor = new Color(athlete.look.skin);
    const hairColor = new Color(athlete.look.hair.color);
    const skinDarkness = 1 - smoothBodyStep(.1, .45, faceLuma(skinColor));
    const browColor = hairColor.clone();
    if (athlete.look.hair.style === "bald") {
      browColor.lerp(skinColor.clone().multiplyScalar(.2), .72);
    }
    const browLumaLimit = .24 * faceLuma(skinColor) + .01;
    const browColorOverride = browColorByAthlete[athlete.id];
    if (browColorOverride) {
      browColor.set(browColorOverride);
    } else {
      if (faceLuma(browColor) > browLumaLimit) {
        browColor.multiplyScalar(browLumaLimit / faceLuma(browColor)).lerp(new Color(browLumaLimit * 1.5, browLumaLimit * .86, browLumaLimit * .5), .45);
      }
    }
    const lipColor = faceLook.lipColor ? new Color(faceLook.lipColor) : new Color(mixBodyValue(.9, 1, feminineBlend), mixBodyValue(.6, .52, feminineBlend), mixBodyValue(.6, .55, feminineBlend));
    const irisColor = new Color(faceLook.eyeColor);
    const lidColor = new Color(lidColorByAthlete[athlete.id] ?? faceLook.lipColor ?? athlete.look.skin).lerp(skinColor, .25);
    if (faceLuma(irisColor) < .05) {
      irisColor.lerp(new Color(.3, .13, .05), .3);
    }
    const openUpperLidHeight = design.eu * design.open;
    const cheekShadowHardness = clampBodyValue(.45 + .45 * design.hollow + .3 * design.bone + .5 * (design.box - 2.5) - .75 * design.full - .18 * feminineBlend - .15 * design.fresh, 0, 1);
    this.u = {
      uHead: {
        value: new Vector4(athlete.look.acc.some(event => shadedHeadwear.has(event.type)) ? .018 : .05, head.oy, 0, 1 / head.sc)
      },
      uHeadRot: {
        value: new Matrix3()
      },
      uD: {
        value: new Float32Array([design.ex, design.ey, design.ew, design.tilt, design.eu, design.el, design.ep, design.iris * clampBodyValue(.5 * (openUpperLidHeight + design.el) + .06, .94, 1.22), design.ei, design.eo, design.ci, design.co, design.deep, design.lash, design.wing, design.hairs, head.eye.r, head.eye.z, design.bag, design.fold, design.bx, design.bX, design.bt, design.taper, design.by, design.bY, design.arch, design.bush, design.ny, design.nt, design.nx, design.nw, ...head.nostril, design.hole * mixBodyValue(.8, 1.2, smoothBodyStep(1.2, 2.4, design.nx)), design.my, design.mw, design.lu, design.ll, design.bow, faceLook.lipColor ? 2 : mixBodyValue(.55, .95, feminineBlend), design.gap, browColorByAthlete[athlete.id] ? -1 : faceLook.brows === "slit" ? 1 : 0, design.nb, design.fresh, design.line, head.z(design.nx + .12, design.nw + .05), skinDarkness, (.5 * (openUpperLidHeight - design.el) + .1) / head.eye.r, design.chip, design.cleft, design.ry, design.shine, cheekShadowHardness, design.quirk, design.cheekW, design.cheekY, design.chinY, athlete.look.hair.style === "bald" ? 1 : 0, ...Array.from({
          length: headTurnSamples
        }, (first, second) => head.turn.at(second - 1))])
      },
      uM: {
        value: new Float32Array(faceMotionVectors * 4)
      },
      uIris: {
        value: irisColor
      },
      uBrowCol: {
        value: browColor
      },
      uLipCol: {
        value: lipColor
      },
      uInkCol: {
        value: skinColor.clone().multiply(new Color(.11, .06, .08)).lerp(new Color(.012, .006, .014), .4)
      },
      uLid: {
        value: new Vector4(lidColor.r, lidColor.g, lidColor.b, lidColorByAthlete[athlete.id] ? .8 : faceLook.lipColor && !hasFaceOverride(athlete.id) ? .4 : 0)
      }
    };
    if (this.u.uD.value.length !== faceDesignVectors * 4) {
      throw new Error("face: design does not fit the drawing");
    }
    this.neck = {
      uniforms: {
        uHeadRot: this.u.uHeadRot,
        uToHead: this.toHead,
        uJaw: {
          value: new Vector4(design.jawW + .2, Math.max(design.jawY - .7, design.chinY + .8), design.chinY - .2, design.chinZ - .5)
        }
      },
      pars: `uniform mat4 uToHead;
varying vec3 vHead;`,
      begin: "",
      project: "vHead = ( uToHead * ( modelMatrix * vec4( transformed, 1.0 ) ) ).xyz;",
      glsl: neckFragment
    };
    this.cur = this.own(packedPresets.neutral).slice();
    this.tgt = this.own(packedPresets.neutral);
    this.out = this.cur.slice();
    this.push();
  }
  u;
  neck;
  toHead = {
    value: new Matrix4()
  };
  gaze = {
    value: new Vector2()
  };
  cur;
  tgt;
  out;
  tic = {
    act: 0,
    k: 0,
    t: 1,
    len: 1,
    wait: 0
  };
  right;
  target = null;
  blinkT;
  blinkLen = .15;
  blink = 0;
  dart = new Vector2();
  dartT;
  rnd;
  settled = false;
  first = true;
  moods = new Map();
  rest;
  own(preset) {
    let adaptedExpression = this.moods.get(preset);
    if (adaptedExpression) {
      return adaptedExpression;
    }
    const {
      D: design
    } = this.H;
    adaptedExpression = preset.slice();
    if (preset === packedPresets.neutral) {
      packedPresets[this.rest[0]].forEach((item29, index17) => {
        adaptedExpression[index17] += (item29 - adaptedExpression[index17]) * this.rest[1];
      });
    }
    for (let index16 = 0; index16 < expressionCount; index16++) {
      adaptedExpression[index16] *= mixBodyValue(1, design.act, index16 === jawChannel || index16 === upperLipChannel || index16 === leftSmileChannel || index16 === leftSmileChannel + 1 ? .4 : 1);
    }
    if (preset === packedPresets.grin) {
      for (const item26 of [jawChannel, upperLipChannel, lowerLipChannel]) {
        adaptedExpression[item26] *= design.teeth;
      }
    }
    if (preset === packedPresets.grin || preset === packedPresets.shock || preset === packedPresets.pain) {
      for (const item27 of [innerBrowChannel, innerBrowChannel + 1]) {
        adaptedExpression[item27] += .6 * Math.max(0, design.bY - design.by - .4);
      }
    }
    if (this.right) {
      for (const [symmetricExpressionPair, symmetricExpressionPair2] of symmetricExpressionPairs) {
        [adaptedExpression[symmetricExpressionPair], adaptedExpression[symmetricExpressionPair2]] = [adaptedExpression[symmetricExpressionPair2], adaptedExpression[symmetricExpressionPair]];
      }
    }
    adaptedExpression[expressionChannels.up] *= mixBodyValue(design.open, 1, smoothBodyStep(1.02, 1.3, preset[expressionChannels.up]));
    const browLineScaleFloor = preset === packedPresets.shock || preset === packedPresets.pain ? .6 : 0;
    adaptedExpression[expressionChannels.brow] = Math.max(adaptedExpression[expressionChannels.brow] * Math.max(browLineScaleFloor, 1.2 * design.line), .85 * smoothBodyStep(.3, .9, this.H.age));
    adaptedExpression[expressionChannels.crow] = Math.max(adaptedExpression[expressionChannels.crow] * Math.max(.8 * browLineScaleFloor, 1.1 * design.line), design.crow);
    adaptedExpression[expressionChannels.frown] *= mixBodyValue(.45, 1, design.line);
    for (const item28 of [expressionChannels.foldL, expressionChannels.foldR]) {
      adaptedExpression[item28] *= mixBodyValue(.8, 1, design.line);
    }
    this.moods.set(preset, adaptedExpression);
    return adaptedExpression;
  }
  set(expressionName) {
    const targetExpression = this.own(packedPresets[expressionName]);
    if (this.tgt !== targetExpression) {
      this.tgt = targetExpression;
      this.settled = false;
    }
  }
  look(targetWorldPosition) {
    this.target = targetWorldPosition;
  }
  get acts() {
    return this.out;
  }
  update(deltaSeconds, headBone2) {
    let needsExpressionUpdate = this.first;
    if (!this.settled) {
      const value4 = this.first ? 1 : 1 - Math.exp(-17 * Math.min(deltaSeconds, .1));
      let result2 = 0;
      for (let index16 = 0; index16 < expressionChannels.N; index16++) {
        const value5 = this.tgt[index16] - this.cur[index16];
        this.cur[index16] += value5 * value4;
        result2 = Math.max(result2, Math.abs(value5));
      }
      if (result2 < .004) {
        this.cur.set(this.tgt);
        this.settled = true;
      }
      needsExpressionUpdate = true;
      this.first = false;
    }
    const {
      tic,
      rnd: random
    } = this;
    const canStartTic = this.settled && this.cur[expressionChannels.shutL] + this.cur[expressionChannels.shutR] === 0 && Math.abs(this.cur[jawChannel]) < .1;
    tic.wait -= deltaSeconds;
    if (tic.wait < 0) {
      const expressionAccent = expressionAccents[Math.floor(random.next() * expressionAccents.length) % expressionAccents.length];
      tic.wait = random.range(4, 10);
      tic.len = random.range(.55, 1.3);
      tic.t = canStartTic ? 0 : tic.len;
      tic.act = facialExpressionNames.indexOf(expressionAccent[0]);
      tic.k = expressionAccent[1] * random.range(.6, 1.1) * this.H.D.act;
    }
    if ((needsExpressionUpdate || tic.t < tic.len) && (this.out.set(this.cur), tic.t < tic.len)) {
      tic.t += deltaSeconds;
      const sine = Math.sin(Math.PI * Math.min(1, tic.t / tic.len));
      this.out[tic.act] += tic.k * sine * sine * (3 - 2 * sine);
      needsExpressionUpdate = true;
    }
    this.blinkT -= deltaSeconds;
    if (this.cur[expressionChannels.up] > 1.15) {
      this.blinkT = Math.max(this.blinkT, .6);
    }
    if (this.blinkT < 0) {
      const value6 = random.next();
      this.blinkLen = value6 > .8 ? .42 : .15;
      this.blinkT = value6 < .14 ? .26 : random.range(2, 5.2);
    }
    const blinkProgress = 1 - this.blinkT / this.blinkLen;
    this.blink = blinkProgress > 0 ? clampBodyValue(Math.min(blinkProgress / .33, (1 - blinkProgress) / .45), 0, 1) : 0;
    this.dartT -= deltaSeconds;
    if (this.dartT < 0) {
      const matches = random.next() < .2;
      const value7 = random.next() < .5 ? -1 : 1;
      this.dartT = matches ? random.range(.4, 1) : random.range(.4, 1.9);
      if (matches) {
        this.dart.set(value7 * random.range(.14, .3), random.range(-.06, .05));
      } else {
        this.dart.set(random.range(-.04, .04), random.range(-.02, .02));
      }
    }
    const idleGazeScale = this.target ? .35 : 1;
    let targetGazeX = (this.dart.x + this.cur[expressionChannels.lookX] * (this.right ? -1 : 1)) * idleGazeScale;
    let targetGazeY = (this.dart.y + this.cur[expressionChannels.lookY]) * idleGazeScale;
    if (this.target) {
      const point = gazePointScratch.copy(this.target).applyMatrix4(inverseHeadScratch.copy(headBone2.matrixWorld).invert());
      const angle = Math.atan2(point.x, Math.max(.05, point.z));
      const angle2 = Math.atan2(point.y - this.H.eye.y * this.H.sc, Math.hypot(point.x, point.z) || 1);
      targetGazeX += clampBodyValue(angle * .62, -.42, .42);
      targetGazeY += clampBodyValue(angle2 * .5, -.2, .18);
    }
    this.toHead.value.makeScale(1 / this.H.sc, 1 / this.H.sc, 1 / this.H.sc).multiply(inverseHeadScratch.copy(headBone2.matrixWorld).invert());
    const gazeBlend = 1 - Math.exp(-22 * Math.min(deltaSeconds, .1));
    const gaze = this.gaze.value;
    gaze.x += (targetGazeX - gaze.x) * gazeBlend;
    gaze.y += (targetGazeY - gaze.y) * gazeBlend;
    const headWorldElements = headBone2.matrixWorld.elements;
    const inverseHeadScale = 1 / (Math.hypot(headWorldElements[0], headWorldElements[1], headWorldElements[2]) || 1);
    this.u.uHeadRot.value.set(headWorldElements[0] * inverseHeadScale, headWorldElements[4] * inverseHeadScale, headWorldElements[8] * inverseHeadScale, headWorldElements[1] * inverseHeadScale, headWorldElements[5] * inverseHeadScale, headWorldElements[9] * inverseHeadScale, headWorldElements[2] * inverseHeadScale, headWorldElements[6] * inverseHeadScale, headWorldElements[10] * inverseHeadScale);
    this.push();
    return needsExpressionUpdate;
  }
  push() {
    const expressionWeights = this.out;
    const packedExpression = this.u.uM.value;
    packedExpression[0] = expressionWeights[expressionChannels.up] * (1 + this.gaze.value.y * .7);
    packedExpression[1] = expressionWeights[expressionChannels.low] * (1 - this.gaze.value.y * .4);
    packedExpression[2] = Math.max(this.blink, expressionWeights[expressionChannels.shutL]);
    packedExpression[3] = Math.max(this.blink, expressionWeights[expressionChannels.shutR]);
    packedExpression[4] = expressionWeights[expressionChannels.iris];
    packedExpression[5] = expressionWeights[jawChannel] * .93;
    packedExpression[6] = Math.max(0, expressionWeights[upperLipChannel]) * .42;
    packedExpression[7] = expressionWeights[expressionChannels.lip];
    packedExpression[8] = packedExpression[5] + packedExpression[6] + Math.max(0, expressionWeights[lowerLipChannel]) * .5;
    packedExpression[9] = clampBodyValue(expressionWeights[puckerChannel], 0, 1);
    packedExpression[10] = expressionWeights[expressionChannels.foldL];
    packedExpression[11] = expressionWeights[expressionChannels.foldR];
    packedExpression[12] = expressionWeights[expressionChannels.frown];
    packedExpression[13] = expressionWeights[expressionChannels.brow];
    packedExpression[14] = expressionWeights[expressionChannels.crow];
    packedExpression[15] = this.H.D.dimple * clampBodyValue(Math.max(expressionWeights[leftSmileChannel], expressionWeights[leftSmileChannel + 1]), 0, 1);
  }
};
const gazePointScratch = new Vector3();
const inverseHeadScratch = new Matrix4();
class FacialDeformation {
  constructor(geo, y, count, neck) {
    this.geo = geo;
    this.H = y;
    this.count = count;
    this.neck = neck;
    const attribute = geo.getAttribute("position");
    const attribute2 = geo.getAttribute("normal");
    this.base = attribute.array.slice(0, count * 3);
    this.nrm = attribute2.array.slice(0, count * 3);
    attribute.setUsage(DynamicDrawUsage);
    attribute2.setUsage(DynamicDrawUsage);
    this.work = new Float32Array(count * 3);
    this.n0 = new Float32Array(count * 3);
  }
  base;
  nrm;
  n0;
  delta = [];
  tris = new Uint32Array(0);
  live = new Uint32Array(0);
  work;
  *learn() {
    const {
      geo,
      H: value4,
      count,
      neck
    } = this;
    const attribute = geo.getAttribute("aFace");
    const float64Array2 = new Float64Array(expressionCount * 3);
    const ratio = 1 / value4.sc;
    const items = facialExpressionNames.map(() => new Float32Array(count * 3));
    for (let index16 = 0; index16 < count; index16++) {
      if (index16 % 2500 === 2499) {
        yield;
      }
      const value5 = index16 * 3;
      sampleFacialExpressionDeltas(value4, this.base[value5] * ratio, (this.base[value5 + 1] - value4.oy) * ratio, this.base[value5 + 2] * ratio, float64Array2, attribute.getX(index16) > 0 ? attribute.getZ(index16) - value4.D.my : undefined);
      for (let index17 = 0; index17 < expressionCount; index17++) {
        for (let index18 = 0; index18 < 3; index18++) {
          items[index17][value5 + index18] = float64Array2[index17 * 3 + index18] * value4.sc;
        }
      }
    }
    yield;
    this.slide(items[jawChannel], neck, value4.sc);
    yield;
    this.delta = items.map(values3 => {
      const items6 = [];
      const items7 = [];
      const value6 = 1e-4 * value4.sc;
      for (let index20 = 0; index20 < values3.length; index20 += 3) {
        if (Math.abs(values3[index20]) + Math.abs(values3[index20 + 1]) + Math.abs(values3[index20 + 2]) > value6) {
          items6.push(index20);
          items7.push(values3[index20], values3[index20 + 1], values3[index20 + 2]);
        }
      }
      return {
        at: Uint32Array.from(items6),
        by: Float32Array.from(items7)
      };
    });
    const values2 = geo.index.array.subarray(0, geo.drawRange.count);
    const items2 = [];
    const uint8Array = new Uint8Array(count);
    const uint8Array2 = new Uint8Array(count);
    for (const item26 of this.delta) {
      for (const item27 of item26.at) {
        uint8Array[item27 / 3] = 1;
      }
    }
    for (let index19 = 0; index19 < values2.length; index19 += 3) {
      const [items3, items4, items5] = [values2[index19], values2[index19 + 1], values2[index19 + 2]];
      if (items3 < count && items4 < count && items5 < count && uint8Array[items3] + uint8Array[items4] + uint8Array[items5]) {
        items2.push(items3, items4, items5);
        uint8Array2[items3] = uint8Array2[items4] = uint8Array2[items5] = 1;
      }
    }
    this.tris = Uint32Array.from(items2);
    this.live = Uint32Array.from([...uint8Array2.keys()].filter(item28 => uint8Array2[item28]), value6 => value6 * 3);
    this.meshNormals(this.base, this.n0);
  }
  slide(values2, callback, z) {
    const base = this.base;
    const value4 = expressionPresets.shout.acts?.jaw ?? 1;
    const value5 = .002;
    for (let index16 = 0; index16 < values2.length; index16 += 3) {
      if (values2[index16 + 1] > -.05 * z) {
        continue;
      }
      const value6 = base[index16] + values2[index16] * value4;
      const value7 = base[index16 + 1] + values2[index16 + 1] * value4;
      const value8 = base[index16 + 2] + values2[index16 + 2] * value4;
      const value9 = callback(value6, value7, value8);
      const value10 = Math.min(callback(base[index16], base[index16 + 1], base[index16 + 2]), .4 * z) - value9;
      if (value10 <= 0) {
        continue;
      }
      const value11 = callback(value6 + value5, value7, value8) - value9;
      const value12 = callback(value6, value7 + value5, value8) - value9;
      const value13 = callback(value6, value7, value8 + value5) - value9;
      const ratio = value10 / ((Math.hypot(value11, value12, value13) || 1) * value4);
      values2[index16] += value11 * ratio;
      values2[index16 + 1] += value12 * ratio;
      values2[index16 + 2] += value13 * ratio;
    }
  }
  meshNormals(first, second) {
    second.fill(0);
    const values2 = this.tris;
    for (let index16 = 0; index16 < values2.length; index16 += 3) {
      const value4 = values2[index16] * 3;
      const value5 = values2[index16 + 1] * 3;
      const value6 = values2[index16 + 2] * 3;
      const value7 = first[value5] - first[value4];
      const value8 = first[value5 + 1] - first[value4 + 1];
      const value9 = first[value5 + 2] - first[value4 + 2];
      const value10 = first[value6] - first[value4];
      const value11 = first[value6 + 1] - first[value4 + 1];
      const value12 = first[value6 + 2] - first[value4 + 2];
      const value13 = value8 * value12 - value9 * value11;
      const value14 = value9 * value10 - value7 * value12;
      const value15 = value7 * value11 - value8 * value10;
      second[value4] += value13;
      second[value4 + 1] += value14;
      second[value4 + 2] += value15;
      second[value5] += value13;
      second[value5 + 1] += value14;
      second[value5 + 2] += value15;
      second[value6] += value13;
      second[value6 + 1] += value14;
      second[value6 + 2] += value15;
    }
    for (let index17 = 0; index17 < this.live.length; index17++) {
      const value16 = this.live[index17];
      const ratio = 1 / (Math.sqrt(second[value16] * second[value16] + second[value16 + 1] * second[value16 + 1] + second[value16 + 2] * second[value16 + 2]) || 1);
      second[value16] *= ratio;
      second[value16 + 1] *= ratio;
      second[value16 + 2] *= ratio;
    }
  }
  apply(value4) {
    const attribute = this.geo.getAttribute("position");
    const attribute2 = this.geo.getAttribute("normal");
    const target = attribute.array;
    const target2 = attribute2.array;
    target.set(this.base);
    target2.set(this.nrm);
    let enabled2 = false;
    for (let index16 = 0; index16 < expressionCount; index16++) {
      const value5 = value4[index16];
      if (Math.abs(value5) < .001) {
        continue;
      }
      enabled2 = true;
      const {
        at,
        by
      } = this.delta[index16];
      for (let index17 = 0, index18 = 0; index17 < at.length; index17++, index18 += 3) {
        const value6 = at[index17];
        target[value6] += by[index18] * value5;
        target[value6 + 1] += by[index18 + 1] * value5;
        target[value6 + 2] += by[index18 + 2] * value5;
      }
    }
    if (enabled2) {
      const work = this.work;
      this.meshNormals(target, work);
      for (let index19 = 0; index19 < this.live.length; index19++) {
        const value7 = this.live[index19];
        const value8 = this.nrm[value7] + (work[value7] - this.n0[value7]) * .35;
        const value9 = this.nrm[value7 + 1] + (work[value7 + 1] - this.n0[value7 + 1]) * .35;
        const value10 = this.nrm[value7 + 2] + (work[value7 + 2] - this.n0[value7 + 2]) * .35;
        const ratio = 1 / (Math.sqrt(value8 * value8 + value9 * value9 + value10 * value10) || 1);
        target2[value7] = value8 * ratio;
        target2[value7 + 1] = value9 * ratio;
        target2[value7 + 2] = value10 * ratio;
      }
    }
    for (const item26 of [attribute, attribute2]) {
      item26.clearUpdateRanges();
      item26.addUpdateRange(0, this.count * 3);
      item26.needsUpdate = true;
    }
  }
}

export { AthleteExpression, FacialDeformation }
