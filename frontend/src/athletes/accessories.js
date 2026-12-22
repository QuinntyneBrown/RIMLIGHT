// Accessory anchors and item recipes. See issues 077.

import { expressionChannels, expressionCount, expressionIndex, expressionPresets, neckFragment } from './materials.js'
import { sampleFacialExpressionDeltas, skeletonHelper1, skeletonHelper2, skeletonHelper8, skeletonTable7 } from './skeleton.js'
import { AppearanceRandom, colorBrightness, findSurfaceDistanceAlongRay, proportionsHelper1, proportionsHelper2, proportionsHelper23, proportionsHelper24, proportionsHelper25, proportionsHelper27, proportionsHelper28, proportionsHelper29, proportionsHelper3, proportionsHelper30, proportionsHelper5, proportionsHelper6, proportionsHelper7, proportionsHelper8, proportionsSettings2, shadeColor } from './proportions.js'
import { facesHelper1, facesHelper2, facesSettings3, facesValue1 } from './faces.js'
import { Color, DynamicDrawUsage, Matrix3, Matrix4, Quaternion, Vector2, Vector3, Vector4 } from 'three'
import { surfacesLimit3, surfacesLimit4, surfacesValue4 } from './surfaces.js'
import { clothingHelper15, clothingHelper16, clothingHelper51, clothingLimit11 } from './clothing.js'
import { FeaturesController2, featuresHelper17, featuresHelper18, featuresHelper20, featuresHelper21, featuresHelper40, featuresHelper41, featuresHelper42, featuresHelper43, featuresHelper44, featuresHelper45, featuresHelper46, featuresHelper47, featuresHelper48, featuresHelper49, featuresHelper50, featuresHelper51, featuresHelper56, featuresHelper57, featuresHelper58, featuresHelper61, featuresHelper94 } from './features.js'

const accessoriesResult1 = expressionIndex("jaw");
const accessoriesResult2 = expressionIndex("lipUp");
const accessoriesResult3 = expressionIndex("lipDown");
const accessoriesResult4 = expressionIndex("smileL");
const accessoriesResult5 = expressionIndex("pucker");
const accessoriesResult6 = expressionIndex("browInL");
const accessoriesTable1 = [[accessoriesResult4, accessoriesResult4 + 1], [accessoriesResult6, accessoriesResult6 + 1], [expressionIndex("browOutL"), expressionIndex("browOutR")], [expressionIndex("sneerL"), expressionIndex("sneerR")], [expressionChannels.shutL, expressionChannels.shutR], [expressionChannels.foldL, expressionChannels.foldR]];
function accessoriesHelper1(value) {
  const float32Array = new Float32Array(expressionChannels.N);
  skeletonTable7.forEach((item, index) => {
    float32Array[index] = value.acts?.[item] ?? 0;
  });
  [float32Array[expressionChannels.up], float32Array[expressionChannels.low]] = value.eye ?? [1, 1];
  [float32Array[expressionChannels.shutL], float32Array[expressionChannels.shutR]] = value.shut ?? [0, 0];
  [float32Array[expressionChannels.lookX], float32Array[expressionChannels.lookY]] = value.look ?? [0, 0];
  float32Array[expressionChannels.iris] = value.iris ?? 1;
  float32Array[expressionChannels.lip] = value.lip ?? 1;
  (value.lines ?? [0, 0, 0, 0, 0]).forEach((item, index) => {
    float32Array[expressionChannels.frown + index] = item;
  });
  return float32Array;
}
const accessoriesSettings1 = {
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
const accessoriesSettings2 = {
  matinee: "#d08a1e",
  midnight: "#7a3fc0",
  blackice: "#3fa9cc",
  extraspicy: "#d02a2a",
  orchid: "#b8489a",
  tilt: "#3fb7a0"
};
const accessoriesSettings3 = {
  zero: "#eefaff"
};
const accessoriesTable2 = [["neutral", 0], ["smug", .35], ["grin", .25], ["smug", .6], ["focus", .35], ["grin", .12]];
const accessoriesTable3 = [["smileL", .34], ["smileR", .34], ["browOutL", .4], ["browOutR", .4], ["sneerL", .4], ["pucker", .35], ["frown", .35], ["browInR", -.3]];
const accessoriesResult7 = Object.fromEntries(Object.keys(expressionPresets).map(item => [item, accessoriesHelper1(expressionPresets[item])]));
const accessoriesObject1 = new Set(["cap", "bucket", "visor"]);
const accessoriesHelper2 = color => color.r * .3 + color.g * .6 + color.b * .1;
// Pack 20 design vectors once per athlete and refresh four expression vectors in place from gaze, blinks and facial actions each frame while sharing head rotation with the neck shader.
let AthleteExpression = class {
  constructor(athlete, head, seed) {
    this.H = head;
    this.rnd = new AppearanceRandom(seed % 977);
    this.blinkT = this.rnd.range(2, 5.2);
    this.dartT = this.rnd.range(.2, 1.5);
    this.tic.wait = this.rnd.range(2, 7);
    this.right = this.rnd.next() < .5;
    this.rest = accessoriesSettings1[athlete.id] ?? (facesHelper1(athlete.id) ? accessoriesTable2[0] : accessoriesTable2[facesHelper2(athlete.id) % accessoriesTable2.length]);
    const faceLook = athlete.look.face;
    const {
      fem: feminineBlend,
      D: design
    } = head;
    const skinColor = new Color(athlete.look.skin);
    const hairColor = new Color(athlete.look.hair.color);
    const skinDarkness = 1 - proportionsHelper6(.1, .45, accessoriesHelper2(skinColor));
    const browColor = hairColor.clone();
    if (athlete.look.hair.style === "bald") {
      browColor.lerp(skinColor.clone().multiplyScalar(.2), .72);
    }
    const browLumaLimit = .24 * accessoriesHelper2(skinColor) + .01;
    const browColorOverride = accessoriesSettings3[athlete.id];
    if (browColorOverride) {
      browColor.set(browColorOverride);
    } else {
      if (accessoriesHelper2(browColor) > browLumaLimit) {
        browColor.multiplyScalar(browLumaLimit / accessoriesHelper2(browColor)).lerp(new Color(browLumaLimit * 1.5, browLumaLimit * .86, browLumaLimit * .5), .45);
      }
    }
    const lipColor = faceLook.lipColor ? new Color(faceLook.lipColor) : new Color(proportionsHelper5(.9, 1, feminineBlend), proportionsHelper5(.6, .52, feminineBlend), proportionsHelper5(.6, .55, feminineBlend));
    const irisColor = new Color(faceLook.eyeColor);
    const lidColor = new Color(accessoriesSettings2[athlete.id] ?? faceLook.lipColor ?? athlete.look.skin).lerp(skinColor, .25);
    if (accessoriesHelper2(irisColor) < .05) {
      irisColor.lerp(new Color(.3, .13, .05), .3);
    }
    const openUpperLidHeight = design.eu * design.open;
    const cheekShadowHardness = proportionsHelper3(.45 + .45 * design.hollow + .3 * design.bone + .5 * (design.box - 2.5) - .75 * design.full - .18 * feminineBlend - .15 * design.fresh, 0, 1);
    this.u = {
      uHead: {
        value: new Vector4(athlete.look.acc.some(event => accessoriesObject1.has(event.type)) ? .018 : .05, head.oy, 0, 1 / head.sc)
      },
      uHeadRot: {
        value: new Matrix3()
      },
      uD: {
        value: new Float32Array([design.ex, design.ey, design.ew, design.tilt, design.eu, design.el, design.ep, design.iris * proportionsHelper3(.5 * (openUpperLidHeight + design.el) + .06, .94, 1.22), design.ei, design.eo, design.ci, design.co, design.deep, design.lash, design.wing, design.hairs, head.eye.r, head.eye.z, design.bag, design.fold, design.bx, design.bX, design.bt, design.taper, design.by, design.bY, design.arch, design.bush, design.ny, design.nt, design.nx, design.nw, ...head.nostril, design.hole * proportionsHelper5(.8, 1.2, proportionsHelper6(1.2, 2.4, design.nx)), design.my, design.mw, design.lu, design.ll, design.bow, faceLook.lipColor ? 2 : proportionsHelper5(.55, .95, feminineBlend), design.gap, accessoriesSettings3[athlete.id] ? -1 : faceLook.brows === "slit" ? 1 : 0, design.nb, design.fresh, design.line, head.z(design.nx + .12, design.nw + .05), skinDarkness, (.5 * (openUpperLidHeight - design.el) + .1) / head.eye.r, design.chip, design.cleft, design.ry, design.shine, cheekShadowHardness, design.quirk, design.cheekW, design.cheekY, design.chinY, athlete.look.hair.style === "bald" ? 1 : 0, ...Array.from({
          length: surfacesLimit3
        }, (first, second) => head.turn.at(second - 1))])
      },
      uM: {
        value: new Float32Array(surfacesLimit4 * 4)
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
        value: new Vector4(lidColor.r, lidColor.g, lidColor.b, accessoriesSettings2[athlete.id] ? .8 : faceLook.lipColor && !facesHelper1(athlete.id) ? .4 : 0)
      }
    };
    if (this.u.uD.value.length !== surfacesValue4 * 4) {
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
    this.cur = this.own(accessoriesResult7.neutral).slice();
    this.tgt = this.own(accessoriesResult7.neutral);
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
    if (preset === accessoriesResult7.neutral) {
      accessoriesResult7[this.rest[0]].forEach((item34, index17) => {
        adaptedExpression[index17] += (item34 - adaptedExpression[index17]) * this.rest[1];
      });
    }
    for (let index16 = 0; index16 < expressionCount; index16++) {
      adaptedExpression[index16] *= proportionsHelper5(1, design.act, index16 === accessoriesResult1 || index16 === accessoriesResult2 || index16 === accessoriesResult4 || index16 === accessoriesResult4 + 1 ? .4 : 1);
    }
    if (preset === accessoriesResult7.grin) {
      for (const item29 of [accessoriesResult1, accessoriesResult2, accessoriesResult3]) {
        adaptedExpression[item29] *= design.teeth;
      }
    }
    if (preset === accessoriesResult7.grin || preset === accessoriesResult7.shock || preset === accessoriesResult7.pain) {
      for (const item30 of [accessoriesResult6, accessoriesResult6 + 1]) {
        adaptedExpression[item30] += .6 * Math.max(0, design.bY - design.by - .4);
      }
    }
    if (this.right) {
      for (const [item31, item32] of accessoriesTable1) {
        [adaptedExpression[item31], adaptedExpression[item32]] = [adaptedExpression[item32], adaptedExpression[item31]];
      }
    }
    adaptedExpression[expressionChannels.up] *= proportionsHelper5(design.open, 1, proportionsHelper6(1.02, 1.3, preset[expressionChannels.up]));
    const browLineScaleFloor = preset === accessoriesResult7.shock || preset === accessoriesResult7.pain ? .6 : 0;
    adaptedExpression[expressionChannels.brow] = Math.max(adaptedExpression[expressionChannels.brow] * Math.max(browLineScaleFloor, 1.2 * design.line), .85 * proportionsHelper6(.3, .9, this.H.age));
    adaptedExpression[expressionChannels.crow] = Math.max(adaptedExpression[expressionChannels.crow] * Math.max(.8 * browLineScaleFloor, 1.1 * design.line), design.crow);
    adaptedExpression[expressionChannels.frown] *= proportionsHelper5(.45, 1, design.line);
    for (const item33 of [expressionChannels.foldL, expressionChannels.foldR]) {
      adaptedExpression[item33] *= proportionsHelper5(.8, 1, design.line);
    }
    this.moods.set(preset, adaptedExpression);
    return adaptedExpression;
  }
  set(expressionName) {
    const targetExpression = this.own(accessoriesResult7[expressionName]);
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
    const canStartTic = this.settled && this.cur[expressionChannels.shutL] + this.cur[expressionChannels.shutR] === 0 && Math.abs(this.cur[accessoriesResult1]) < .1;
    tic.wait -= deltaSeconds;
    if (tic.wait < 0) {
      const value6 = accessoriesTable3[Math.floor(random.next() * accessoriesTable3.length) % accessoriesTable3.length];
      tic.wait = random.range(4, 10);
      tic.len = random.range(.55, 1.3);
      tic.t = canStartTic ? 0 : tic.len;
      tic.act = skeletonTable7.indexOf(value6[0]);
      tic.k = value6[1] * random.range(.6, 1.1) * this.H.D.act;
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
      const value7 = random.next();
      this.blinkLen = value7 > .8 ? .42 : .15;
      this.blinkT = value7 < .14 ? .26 : random.range(2, 5.2);
    }
    const blinkProgress = 1 - this.blinkT / this.blinkLen;
    this.blink = blinkProgress > 0 ? proportionsHelper3(Math.min(blinkProgress / .33, (1 - blinkProgress) / .45), 0, 1) : 0;
    this.dartT -= deltaSeconds;
    if (this.dartT < 0) {
      const matches = random.next() < .2;
      const value8 = random.next() < .5 ? -1 : 1;
      this.dartT = matches ? random.range(.4, 1) : random.range(.4, 1.9);
      if (matches) {
        this.dart.set(value8 * random.range(.14, .3), random.range(-.06, .05));
      } else {
        this.dart.set(random.range(-.04, .04), random.range(-.02, .02));
      }
    }
    const idleGazeScale = this.target ? .35 : 1;
    let targetGazeX = (this.dart.x + this.cur[expressionChannels.lookX] * (this.right ? -1 : 1)) * idleGazeScale;
    let targetGazeY = (this.dart.y + this.cur[expressionChannels.lookY]) * idleGazeScale;
    if (this.target) {
      const point = accessoriesObject2.copy(this.target).applyMatrix4(accessoriesObject3.copy(headBone2.matrixWorld).invert());
      const angle = Math.atan2(point.x, Math.max(.05, point.z));
      const angle2 = Math.atan2(point.y - this.H.eye.y * this.H.sc, Math.hypot(point.x, point.z) || 1);
      targetGazeX += proportionsHelper3(angle * .62, -.42, .42);
      targetGazeY += proportionsHelper3(angle2 * .5, -.2, .18);
    }
    this.toHead.value.makeScale(1 / this.H.sc, 1 / this.H.sc, 1 / this.H.sc).multiply(accessoriesObject3.copy(headBone2.matrixWorld).invert());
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
    packedExpression[5] = expressionWeights[accessoriesResult1] * .93;
    packedExpression[6] = Math.max(0, expressionWeights[accessoriesResult2]) * .42;
    packedExpression[7] = expressionWeights[expressionChannels.lip];
    packedExpression[8] = packedExpression[5] + packedExpression[6] + Math.max(0, expressionWeights[accessoriesResult3]) * .5;
    packedExpression[9] = proportionsHelper3(expressionWeights[accessoriesResult5], 0, 1);
    packedExpression[10] = expressionWeights[expressionChannels.foldL];
    packedExpression[11] = expressionWeights[expressionChannels.foldR];
    packedExpression[12] = expressionWeights[expressionChannels.frown];
    packedExpression[13] = expressionWeights[expressionChannels.brow];
    packedExpression[14] = expressionWeights[expressionChannels.crow];
    packedExpression[15] = this.H.D.dimple * proportionsHelper3(Math.max(expressionWeights[accessoriesResult4], expressionWeights[accessoriesResult4 + 1]), 0, 1);
  }
};
const accessoriesObject2 = new Vector3();
const accessoriesObject3 = new Matrix4();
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
    const items = skeletonTable7.map(() => new Float32Array(count * 3));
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
    this.slide(items[accessoriesResult1], neck, value4.sc);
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
    for (const item29 of this.delta) {
      for (const item30 of item29.at) {
        uint8Array[item30 / 3] = 1;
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
    this.live = Uint32Array.from([...uint8Array2.keys()].filter(item31 => uint8Array2[item31]), value6 => value6 * 3);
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
    for (const item29 of [attribute, attribute2]) {
      item29.clearUpdateRanges();
      item29.addUpdateRange(0, this.count * 3);
      item29.needsUpdate = true;
    }
  }
}
const accessoriesValue1 = Math.PI * 2;
const accessoriesText1 = "#33323e";
const accessoriesText2 = "#1c1a25";
const accessoriesHelper3 = value => value.b.d.thigh + .034 * value.b.h;
function accessoriesHelper4(drawing, drawing2, value, value2, value3, value4, value5 = .0055) {
  drawing.fillStyle = accessoriesText1;
  drawing.fillRect(value, value2, value3, value4);
  const value6 = shadeColor(accessoriesText1, 1.38);
  const value7 = shadeColor(accessoriesText1, 1.16);
  for (let index = 0, index2 = value2; index2 < value2 + value4; index2 += value5 * .5, index++) {
    for (let index3 = -1, index4 = value + index * .5 % 2 * value5; index4 < value + value3; index4 += value5 * 2, index3++) {
      drawing.fillStyle = (index3 + index) % 3 ? value6 : value7;
      drawing.beginPath();
      drawing.moveTo(index4, index2);
      drawing.lineTo(index4 + value5, index2);
      drawing.lineTo(index4 + value5 * 1.3, index2 + value5 * .42);
      drawing.lineTo(index4 + value5 * .3, index2 + value5 * .42);
      drawing.fill();
    }
  }
  drawing2.fillStyle = proportionsHelper23(0);
  drawing2.fillRect(value, value2, value3, value4);
}
function accessoriesHelper5(value, value2, callback, value3, value4) {
  for (const [item, item2, item3] of [[value, value3, value4], [value2, proportionsHelper23(.6), proportionsHelper23(.6)]]) {
    item.fillStyle = item2;
    item.strokeStyle = item3;
    item.lineWidth = .002;
    item.lineJoin = "round";
    item.beginPath();
    callback(item);
    item.fill();
    item.stroke();
  }
}
const accessoriesTable4 = [[1, -.5, 1, -.3, 0], [1, .5, 1, .3, .07], [.88, 1, .15, 1, .09], [0, 1, 0, 1, .29], [-.88, 1, -.15, 1, .49], [-1, .5, -1, .3, .51], [-1, -.5, -1, -.3, .58], [-.88, -1, -.15, -1, .6], [0, -1, 0, -1, .79], [.88, -1, .15, -1, .98], [1, -.5, 1, -.3, 1]];
const accessoriesTable5 = [.08, .42];
const accessoriesTable6 = [.58, .42];
function accessoriesHelper6(first, second) {
  const {
    g: items
  } = first;
  const value = second.path.length - 1;
  const value2 = accessoriesTable4.length - 1;
  const items2 = [0];
  for (let index = 1; index <= value; index++) {
    items2.push(items2[index - 1] + Math.hypot(second.path[index][1] - second.path[index - 1][1], second.path[index][2] - second.path[index - 1][2]));
  }
  const value3 = items2[value];
  const items3 = [];
  const value4 = first.atlas.rect(second.W, value3, second.dens, second.paint);
  const value5 = value + 4;
  const value6 = items.grid(value5, value2, (x, y, z) => {
    const value7 = x < 2 ? -1 : x > value + 2 ? 1 : 0;
    const value8 = x % value5 ? value7 ? .6 : 1 : 0;
    const value9 = value - proportionsHelper3(x - 2, 0, value);
    const ratio = value9 / value;
    const value10 = second.path[Math.max(0, value9 - 1)];
    const value11 = second.path[Math.min(value, value9 + 1)];
    const distance = Math.hypot(value11[1] - value10[1], value11[2] - value10[2]);
    const ratio2 = (value11[1] - value10[1]) / distance;
    const ratio3 = (value11[2] - value10[2]) / distance;
    const [value12, value13, value14, value15] = accessoriesTable4[y];
    const value16 = second.w(ratio) * value8;
    const value17 = value13 > 0 ? 1 : 1 - (second.cut?.(value9) ?? 0);
    const value18 = second.th(ratio) * value8;
    const value19 = (second.off?.(ratio, value9) ?? 0) + value13 * value18 * value17;
    const value20 = -value7 * second.th(ratio) * .5;
    const value21 = second.path[value9];
    z[0] = value21[0] + value12 * value16;
    z[1] = value21[1] + ratio3 * value19 + ratio2 * value20;
    z[2] = value21[2] - ratio2 * value19 + ratio3 * value20;
    const value22 = value8 ? 1 : 0;
    const ratio4 = 1 / Math.hypot(value14 * value22, value15 * value22, value7);
    items3.push(value14 * value22 * ratio4, (ratio3 * value15 * value22 - ratio2 * value7) * ratio4, (-ratio2 * value15 * value22 - ratio3 * value7) * ratio4);
  }, true);
  items.nrm.set(items3, value6.v0 * 3);
  items.map(value6, value4, (item, index2, item2, item3, item4) => {
    const value7 = item - value6.v0;
    const rounded = Math.floor(value7 / (value2 + 1));
    item4[0] = second.W * proportionsHelper3(accessoriesTable4[value7 % (value2 + 1)][4], .004, .996);
    item4[1] = proportionsHelper3(value3 - items2[value - proportionsHelper3(rounded - 2, 0, value)], .001, value3 - .001);
  });
  items.each(value6, value7 => second.bend((value - proportionsHelper3(Math.floor((value7 - value6.v0) / (value2 + 1)) - 2, 0, value)) / value, value7));
  return value6;
}
function accessoriesHelper7(first, second) {
  const {
    b: first2,
    g: items,
    skel,
    atlas
  } = first;
  const value = first2.h;
  const value2 = first2.d;
  const thigh = value2.thigh;
  const shin = value2.shin;
  const ratio = .01 * value / 1.9;
  const value3 = second.color2 ?? "#e8b93c";
  const value4 = colorBrightness(value3) > .45 ? accessoriesText2 : "#f4efe6";
  const value5 = skeletonHelper1(facesValue1.shinL);
  const options2 = {
    ...items.pen
  };
  const value6 = thigh + .03 * value;
  const value7 = thigh + shin * .47;
  const apply = (first3, second2) => {
    let result = .03 * value;
    for (let index2 = 0; index2 < 8; index2++) {
      result -= first2.leg(first3 * result, -(value6 + .012 * value), second2 * result) * .9;
    }
    return result + .0085 * value;
  };
  const value8 = apply(0, 1);
  const value9 = apply(0, -1);
  const ratio2 = (value8 - value9) / 2;
  const ratio3 = (apply(1, 0) + apply(-1, 0)) / 2;
  const ratio4 = (value8 + value9) / 2;
  const apply2 = value33 => {
    items.weigh(value33, value5);
    items.move(value33, skel.bind[facesValue1.thighL]);
    first.flip(value33);
  };
  first.dye("#34303f", .02, .3, .9, proportionsSettings2.rib);
  clothingHelper16(first, {
    from: thigh - .012 * value,
    to: value6 + .026 * value,
    side: -1,
    rows: 4,
    ease: value33 => (.0024 + .0016 * proportionsHelper7(value33, thigh - .006 * value, .005 * value)) * value,
    thick: .004
  });
  const apply3 = (x, y, z, w) => {
    const cosine = Math.cos(y);
    const sine = Math.sin(y);
    const value33 = thigh + value * (.026 - .026 * sine * sine + .026 * proportionsHelper6(-.35, -1, cosine));
    const value34 = proportionsHelper5(value33, value7, x);
    const ratio6 = (value34 - value6) / (value7 - value6);
    const value35 = (proportionsHelper5(1.03, .55, proportionsHelper6(.02, .95, ratio6)) + .05 * proportionsHelper7(ratio6, .3, .2)) * Math.sqrt(Math.max(0, 1 - proportionsHelper3((x - .8) / .2, 0, 1) ** 2.4)) * (1 + .03 * proportionsHelper6(.1, 0, x));
    const value36 = sine * (ratio3 * value35 + z);
    const value37 = cosine * (ratio4 * value35 + z) + .09 * ratio4 * value35 * Math.max(0, cosine) ** 5 * proportionsHelper6(0, .25, ratio6);
    w[0] = value36;
    w[1] = -value34;
    w[2] = ratio2 * (1 - ratio6) - .004 * value + Math.max(value37, -(ratio4 * value35 * proportionsHelper5(1, .84, proportionsHelper6(.1, .35, ratio6)) + z));
  };
  first.dye(second.color, .3, .6, 1, proportionsSettings2.plain);
  const value10 = first.n(6, 5);
  const value11 = first.n(13, 10);
  const value12 = .32;
  const value13 = .22;
  const value14 = Array.from({
    length: value10 + 1
  }, (first3, second2) => 1 - (second2 / value10) ** .8);
  const float64Array = new Float64Array(3);
  const value15 = items.grid(value10, value11, (x, y, z) => apply3(value14[x], y / value11 * accessoriesValue1 - Math.PI, 0, z));
  items.gridNormals(value15, value10, value11, true);
  items.each(value15, value33 => {
    if (value33 - value15.v0 <= value11) {
      items.nrm[value33 * 3] = items.nrm[value33 * 3 + 2] = 0;
      items.nrm[value33 * 3 + 1] = -1;
    }
  });
  items.map(value15, atlas.rect(value12, value13, 560, (drawing, y, z) => {
    proportionsHelper1(drawing, y, second.color);
    const items4 = [[-.01, .15], [.04, .15], [.07, .115], [.115, .115], [.14, .085], [.18, .085], [.205, .115], [.25, .115], [.28, .15], [.33, .15]];
    drawing.save();
    drawing.beginPath();
    proportionsHelper24([...items4, [.33, .24], [-.01, .24]], true)(drawing);
    drawing.clip();
    accessoriesHelper4(drawing, z, -.01, .07, value12 + .02, .16, .0055);
    drawing.restore();
    proportionsHelper28(z, y, proportionsHelper24([...items4, [.33, .24], [-.01, .24]], true), -.7);
    for (const [item4, item5, item6] of [[-.0045, .0075, value3], [.0012, .0022, shadeColor(accessoriesText1, .4)], [-.0095, .0018, shadeColor(second.color, .5)]]) {
      drawing.strokeStyle = item6;
      drawing.lineWidth = item5;
      drawing.lineJoin = "miter";
      drawing.beginPath();
      proportionsHelper24(items4.map(([item11, item12]) => [item11, item12 + item4]))(drawing);
      drawing.stroke();
    }
    for (const [item7, item8] of [[drawing, shadeColor(second.color, .62)], [z, proportionsHelper23(-1)]]) {
      item7.fillStyle = item8;
      item7.fillRect(-.01, .021, value12 + .02, .0024);
    }
    for (let index2 = 0; index2 < 9; index2++) {
      for (const [item9, item10] of [[drawing, shadeColor(second.color, .5)], [z, proportionsHelper23(1.6)]]) {
        item9.fillStyle = item10;
        item9.beginPath();
        item9.arc((index2 + .5) / 9 * value12, .012, .0026, 0, 7);
        item9.fill();
      }
    }
    const callback = featuresHelper56("third-rail", .24, .083, .017);
    drawing.fillStyle = value4;
    drawing.beginPath();
    callback(drawing);
    drawing.fill("evenodd");
    proportionsHelper28(z, y, callback, .8);
    drawing.fillStyle = shadeColor(second.color, .7);
    drawing.fillRect(.062, .074, .038, .016);
    drawing.fillStyle = shadeColor(second.color, .4);
    for (let index3 = 0; index3 < 3; index3++) {
      drawing.fillRect(.066, .0772 + index3 * .0038, .03 - index3 * .007, .0014);
    }
  }), (item4, index2, item5, item6, item7) => {
    const value33 = item4 - value15.v0;
    const value34 = value14[Math.floor(value33 / (value11 + 1))];
    item7[0] = value33 % (value11 + 1) / value11 * value12;
    item7[1] = proportionsHelper3(value13 - value34 * .2, .001, value13 - .001);
  });
  const value16 = items.rowEdges(value15, value11, value10, true);
  items.rim(value16, .55 * ratio, .03, .5);
  value15.v1 = items.nv;
  value15.i1 = items.ni;
  apply2(value15);
  first.dye(value3, .05, .4, .8, proportionsSettings2.rubber);
  const length = first.n(14, 10);
  apply2(items.sweep(Array.from({
    length
  }, (first3, second2) => {
    apply3(0, second2 / length * accessoriesValue1, -.2 * ratio, float64Array);
    return [float64Array[0], float64Array[1] + .12 * ratio, float64Array[2]];
  }), () => [.46 * ratio, .46 * ratio], first.n(2.6, 4), {
    closed: true
  }));
  first.dye("#3a3547", 0, .3, 1, proportionsSettings2.nylon);
  const value17 = first.n(12, 10);
  const items2 = [];
  const ups = [];
  const value18 = .36;
  for (let index = 0; index < value17; index++) {
    const value19 = index / value17 * accessoriesValue1;
    apply3(value18 + .05 * Math.cos(value19), value19, .2 * ratio, float64Array);
    items2.push([float64Array[0], float64Array[1], float64Array[2]]);
    ups.push([Math.sin(value19), 0, Math.cos(value19)]);
  }
  apply2(items.sweep(items2, () => [1.05 * ratio, .2 * ratio], 6, {
    ups,
    closed: true,
    sq: .5
  }));
  first.dye("#cfd6de", .6, .75, .8, proportionsSettings2.metal);
  const value20 = items.begin();
  const apply4 = (x, y, z) => {
    apply3(y, x, z, float64Array);
    return [float64Array[0], float64Array[1], float64Array[2]];
  };
  const value21 = .62;
  const value22 = value18 + .05 * Math.cos(value21);
  const value23 = apply4(value21 - .32, value22, .42 * ratio);
  const value24 = apply4(value21 + .3, value22, .42 * ratio);
  items.sweep([value23, apply4(value21, value22, .5 * ratio), value24], () => [1.3 * ratio, .24 * ratio], 8, {
    up: [Math.sin(value21), 0, Math.cos(value21)],
    sq: .8,
    round: "end"
  });
  first.dye(value3, .2, .6, .8, proportionsSettings2.plain);
  items.sweep([apply4(value21 - .24, value22, .85 * ratio), apply4(value21 + .24, value22, .85 * ratio)], () => [.62 * ratio, .24 * ratio], 8, {
    up: [Math.sin(value21), 0, Math.cos(value21)],
    sq: .6,
    round: true
  });
  first.dye(accessoriesText2, .15, .5, .8, proportionsSettings2.rubber);
  const apply5 = value33 => apply4(2.1, .62, value33);
  items.sweep([apply5(-.2 * ratio), apply5(.35 * ratio), apply5(.42 * ratio)], value33 => {
    const value34 = value33 > .99 ? .8 : 1;
    return [1.05 * ratio * value34, 1.05 * ratio * value34];
  }, first.n(5, 7));
  items.disc(apply5(.42 * ratio), [Math.sin(2.1), 0, Math.cos(2.1)], .85 * ratio, .85 * ratio, first.n(5, 7));
  first.dye(value3, .2, .6, .6, proportionsSettings2.plain);
  items.sweep([apply5(.4 * ratio), apply5(.75 * ratio)], () => [.42 * ratio, .42 * ratio], 6, {
    round: true
  });
  apply2(items.end(value20));
  const apply6 = (first3, second2) => clothingHelper15(skel, facesValue1.thighL, 0, -(thigh + shin * first3), second2 * value);
  const value25 = clothingHelper15(skel, facesValue1.thighL, 0, -(thigh + shin));
  const value26 = value25[1] - value2.ankleH;
  const apply7 = (first3, second2) => [value25[0], value26 + first3 * value, second2 * value];
  const ratio5 = -(ratio4 * .92 + .004 * value) / value;
  const path = skeletonHelper8([apply6(.15, ratio5 - .006), apply6(.3, ratio5 - .003), apply6(.45, ratio5 - .0045), apply6(.62, ratio5 - .013), apply6(.8, ratio5 - .021), apply7(.06, -.061), apply7(.025, -.045), apply7(.0135, -.012), apply7(.0122, .03), apply7(.0135, .068), apply7(.0225, .104)], first.n(26, 16));
  const apply8 = value33 => value * proportionsHelper5(.0158, .0192, proportionsHelper6(.25, .95, value33));
  const th = value33 => value * (.0044 + .0016 * proportionsHelper7(value33, .58, .2) - .0014 * proportionsHelper6(.75, 1, value33));
  first.dye(accessoriesText1, .35, .62, 1, proportionsSettings2.plain);
  const paint = (drawing, y, z) => {
    const value33 = y.w;
    const value34 = y.h;
    const items4 = [accessoriesTable5, accessoriesTable6];
    proportionsHelper1(drawing, y, accessoriesText1);
    for (const [item4, item5] of items4) {
      accessoriesHelper4(drawing, z, item4 * value33, 0, item5 * value33, value34);
    }
    for (const item6 of [0, .5]) {
      for (let index2 = 0; index2 < 5; index2++) {
        drawing.fillStyle = index2 % 2 ? "#7a788e" : index2 === 2 ? value3 : "#1b1924";
        drawing.fillRect((item6 + .004 + index2 * .0148) * value33, 0, .0128 * value33, value34);
      }
    }
    for (const [item7, item8] of items4) {
      drawing.fillStyle = value3;
      for (const [item9, item10] of [[.4, .52], [.535, .59], [.605, .638], [.653, .67]]) {
        drawing.fillRect(item7 * value33, item9 * value34, item8 * value33, (item10 - item9) * value34);
      }
      for (const item11 of [.005, item8 - .017]) {
        drawing.fillRect((item7 + item11) * value33, .68 * value34, .012 * value33, value34);
      }
      for (let index3 = 0; index3 < 4; index3++) {
        const value35 = (.715 + index3 * .038) * value34;
        const value36 = .014 - index3 * .002;
        const value37 = (item7 + item8 / 2) * value33;
        const value38 = item8 * value33 * .34;
        drawing.beginPath();
        proportionsHelper24([[value37 - value38, value35], [value37, value35 + .012], [value37 + value38, value35], [value37 + value38, value35 + value36], [value37, value35 + .012 + value36], [value37 - value38, value35 + value36]], true)(drawing);
        drawing.fill();
      }
    }
    const apply12 = (x, y2, z2, callback2) => drawing2 => {
      drawing2.save();
      drawing2.translate(x * value33, y2 * value34);
      drawing2.rotate(z2);
      callback2(drawing2);
      drawing2.restore();
    };
    for (const [item12, item13] of items4) {
      const callback = apply12(item12 + item13 / 2, .46, 0, featuresHelper56("third-rail", 0, 0, .0155));
      drawing.fillStyle = value4;
      drawing.beginPath();
      callback(drawing);
      drawing.fill("evenodd");
    }
    accessoriesHelper5(drawing, z, apply12(.23, .3, -.24, value43 => value43.rect(-.014, -.0085, .028, .017)), "#e2452f", "#f4efe6");
    accessoriesHelper5(drawing, z, apply12(.36, .35, .1, value43 => {
      value43.moveTo(.0105, 0);
      value43.arc(0, 0, .0105, 0, 7);
    }), "#2aa7b8", "#f4efe6");
    accessoriesHelper5(drawing, z, apply12(.72, .345, .3, value43 => value43.rect(-.011, -.0075, .022, .015)), "#f4efe6", value3);
    drawing.save();
    drawing.translate(.23 * value33, .3 * value34);
    drawing.rotate(-.24);
    drawing.fillStyle = "#f4efe6";
    for (let index4 = 0; index4 < 3; index4++) {
      drawing.fillRect(-.0085 + index4 * .0066, -.0035, .0038, .007);
    }
    drawing.restore();
    for (let index5 = 0; index5 < 30; index5++) {
      const value39 = (index5 % 2 ? first.rnd.range(.1, .48) : first.rnd.range(.6, .98)) * value33;
      const value40 = proportionsHelper5(.62, .95, first.rnd.next() ** .7) * value34;
      const value41 = first.rnd.range(.003, .012);
      const value42 = first.rnd.range(-.5, .5);
      drawing.strokeStyle = `rgba(214,212,226,${first.rnd.range(.25, .7)})`;
      drawing.lineWidth = first.rnd.range(4e-4, 9e-4);
      drawing.beginPath();
      drawing.moveTo(value39, value40);
      drawing.lineTo(value39 + value42 * value41, value40 + value41);
      drawing.stroke();
    }
  };
  const bend = (first3, second2) => {
    const value33 = proportionsHelper6(.2, .74, first3);
    const value34 = second2 * 4;
    items.si[value34] = facesValue1.shinL;
    items.si[value34 + 1] = facesSettings3.sprL;
    items.si[value34 + 2] = items.si[value34 + 3] = 0;
    items.sw[value34] = 1 - value33;
    items.sw[value34 + 1] = value33;
    items.sw[value34 + 2] = items.sw[value34 + 3] = 0;
  };
  const value27 = accessoriesHelper6(first, {
    path,
    w: apply8,
    th,
    W: .15,
    dens: 520,
    paint,
    bend
  });
  const rounded = Math.round(path.length * .66);
  const values = path.slice(rounded);
  const value28 = values[values.length - 1];
  const value29 = values[values.length - 2];
  const distance = Math.hypot(value28[1] - value29[1], value28[2] - value29[2]);
  const items3 = [value28[0], value28[1] + (value28[1] - value29[1]) / distance * .9 * ratio, value28[2] + (value28[2] - value29[2]) / distance * .9 * ratio];
  const length2 = values.length;
  const apply9 = value33 => Math.min(1, (rounded + value33 * length2) / (path.length - 1));
  first.dye(accessoriesText2, .02, .3, 1, proportionsSettings2.rubber);
  const apply10 = value33 => proportionsHelper6(.8, .9, value33);
  const th2 = value33 => proportionsHelper5(.62 * ratio * proportionsHelper5(.35, 1, proportionsHelper6(0, .16, value33)), th(1) + .62 * ratio, apply10(value33));
  const value30 = accessoriesHelper6(first, {
    path: [...values, items3],
    w: value33 => apply8(apply9(value33)) + proportionsHelper5(.12, .42, apply10(value33)) * ratio,
    th: th2,
    off: value33 => proportionsHelper5(-(th(apply9(value33)) + th2(value33) - .06 * ratio), -.3 * ratio, apply10(value33)),
    cut: value33 => first.detail > 1 && value33 % 2 && value33 > 1 && value33 < length2 * .76 ? .55 : 0,
    W: .15,
    dens: 420,
    bend: (first3, second2) => bend(apply9(first3), second2),
    paint: (drawing, y, z) => {
      proportionsHelper1(drawing, y, accessoriesText2);
      const value33 = y.h * .76;
      drawing.fillStyle = value3;
      drawing.fillRect(-.01, value33, y.w + .02, y.h);
      drawing.fillStyle = shadeColor(value3, .4);
      drawing.fillRect(-.01, value33 - .001, y.w + .02, .0022);
      for (let index2 = .008; index2 < y.h; index2 += .0125) {
        for (const [item4, item5] of [[drawing, index2 > value33 ? shadeColor(value3, .55) : "#0c0a13"], [z, proportionsHelper23(-2)]]) {
          item4.fillStyle = item5;
          item4.fillRect(accessoriesTable6[0] * y.w, index2, accessoriesTable6[1] * y.w, .0042);
        }
      }
      for (const [item6, item7] of [[drawing, shadeColor(value3, .5)], [z, proportionsHelper23(-1)]]) {
        item6.strokeStyle = item7;
        item6.lineWidth = .0016;
        for (let index3 = 0; index3 < 3; index3++) {
          item6.beginPath();
          item6.moveTo(y.w * .13, value33 + .008 + index3 * .006);
          item6.lineTo(y.w * .29, value33 + .013 + index3 * .006);
          item6.lineTo(y.w * .45, value33 + .008 + index3 * .006);
          item6.stroke();
        }
      }
    }
  });
  first.dye("#aeb6c2", .55, .7, 1, proportionsSettings2.metal);
  const value31 = items.begin();
  const apply11 = (x, y, z = 0) => {
    const value33 = apply6(x, y);
    return [value33[0] + z * ratio, value33[1], value33[2]];
  };
  const value32 = ratio5 - .0035;
  items.sweep([apply11(.17, value32 + .0065), apply11(.41, value32 + .0085)], value33 => [proportionsHelper5(2.7, 2.2, value33) * ratio, .42 * ratio], 8, {
    up: [0, 0, 1],
    sq: 1,
    round: "end"
  });
  items.sweep([apply11(.19, value32 - .0058), apply11(.38, value32 - .0048)], () => [2.1 * ratio, .24 * ratio], 8, {
    up: [0, 0, -1],
    sq: 1,
    round: "end"
  });
  first.dye("#e6ebf0", .8, .8, .8, proportionsSettings2.metal);
  for (const item of [.225, .345]) {
    for (const item2 of [-1.1, 1.1]) {
      items.sweep([apply11(item, value32 - .004, item2), apply11(item, value32 - .0098, item2)], () => [.78 * ratio, .78 * ratio], 6);
      items.disc(apply11(item, value32 - .0098, item2), [0, 0, -1], .78 * ratio, .78 * ratio, 6);
    }
  }
  items.end(value31);
  items.weigh(value31, value5);
  for (const item3 of [value27, value30, value31]) {
    first.flip(item3);
  }
  Object.assign(items.pen, options2);
}
const accessoriesValue2 = Math.PI * 2;
const accessoriesLimit1 = 0;
const accessoriesValue3 = Math.PI / 2;
const accessoriesValue4 = Math.PI;
const accessoriesValue5 = -Math.PI / 2;
class AccessoriesController1 {
  constructor(x, leg, below) {
    this.t = x;
    this.leg = leg;
    this.below = below;
    const {
      b: value4
    } = x;
    const value5 = this.h = value4.h;
    const value6 = value4.d.upperArm + value4.d.foreArm;
    const value7 = -value6 - value4.d.palm * .5;
    const items = value4.hand.filter(item29 => !item29.thumb);
    this.f = leg ? value4.leg : (x2, y, z) => {
      if (y > .03 * value5 - value6) {
        return value4.arm(x2, y, z);
      }
      let result2 = proportionsHelper8(value4.arm(x2, y, z), value4.palm(x2, y, z), .009 * value5);
      if (y < value7) {
        for (const item29 of items) {
          result2 = Math.min(result2, item29.arm(x2, y, z));
        }
      }
      return result2;
    };
  }
  h;
  f;
  back(value4) {
    const {
      thigh,
      shin
    } = this.t.b.d;
    if (this.leg) {
      return -.004 * this.h * proportionsHelper7(value4, thigh + shin * .28, shin * .5);
    }
    return 0;
  }
  r(x, y, z = .03 * this.h) {
    return findSurfaceDistanceAlongRay(this.f, 0, -x, this.back(x), Math.sin(y), 0, Math.cos(y), z, .1 * this.h, 4e-5) + this.below(x);
  }
  p(x, y, z = 0) {
    const value4 = this.r(x, y) + z;
    return [Math.sin(y) * value4, -x, this.back(x) + Math.cos(y) * value4];
  }
  tube(value4) {
    const {
      g: items,
      atlas,
      wraps
    } = this.t;
    const {
      rows,
      H: value42
    } = value4;
    const value5 = value4.cols ?? this.t.n(12, 8);
    const value6 = value5 + 1;
    const float64Array2 = new Float64Array(2);
    const value7 = new Float32Array(value6).fill(.03 * this.h);
    const apply3 = value12 => value4.vs ? value4.vs[value12] : value12 / rows;
    const value8 = items.grid(rows, value5, (x, y, z) => {
      const value12 = accessoriesValue5 + y % value5 / value5 * accessoriesValue2;
      value4.at(apply3(x), value12, float64Array2);
      const value13 = (value7[y] = this.r(float64Array2[0], value12, value7[y])) + float64Array2[1];
      z[0] = Math.sin(value12) * value13;
      z[1] = -float64Array2[0];
      z[2] = this.back(float64Array2[0]) + Math.cos(value12) * value13;
    });
    items.gridNormals(value8, rows, value5, true);
    const float32Array = new Float32Array(value6);
    const value9 = value8.v0 + (rows >> 1) * value6;
    for (let index16 = 1; index16 < value6; index16++) {
      const value10 = (value9 + index16) * 3;
      float32Array[index16] = float32Array[index16 - 1] + Math.hypot(items.pos[value10] - items.pos[value10 - 3], items.pos[value10 + 1] - items.pos[value10 - 2], items.pos[value10 + 2] - items.pos[value10 - 1]);
    }
    const apply4 = value12 => {
      const value13 = ((value12 - accessoriesValue5) / accessoriesValue2 % 1 + 1) % 1 * value5;
      const minValue = Math.min(value5 - 1, Math.floor(value13));
      return proportionsHelper5(float32Array[minValue], float32Array[minValue + 1], value13 - minValue);
    };
    const value11 = atlas.rect(float32Array[value5], value42, value4.dens, (x, y, z) => value4.paint(x, y, z, apply4));
    items.map(value8, value11, (item29, index17, item30, item31, item32) => {
      const value12 = item29 - value8.v0;
      item32[0] = float32Array[value12 % value6];
      item32[1] = proportionsHelper3(apply3(Math.floor(value12 / value6)), .002, .998) * value42;
    });
    if (value4.edge) {
      items.rim(items.rowEdges(value8, value5, 0, false), value4.edge, .007, .7);
      items.rim(items.rowEdges(value8, value5, rows, true), value4.edge, 0, .8);
      items.end(value8);
    }
    if (value4.worn) {
      wraps.push({
        limb: this.leg ? "leg" : "arm",
        side: value4.side,
        from: value4.worn[0],
        to: value4.worn[1]
      });
    }
    return value8;
  }
  band(value4) {
    const ratio = 2 / (value4.p ?? 3);
    const value5 = value4.low ?? -4e-4 * this.h;
    const value6 = value4.half * 2 + value4.high(0, .5) * 1.3;
    return this.tube({
      side: value4.side,
      rows: value4.rows ?? this.t.n(4, 4),
      cols: value4.cols,
      H: value6,
      dens: value4.dens,
      paint: value4.paint,
      worn: value4.worn === false ? undefined : [value4.mid - value4.half, value4.mid + value4.half],
      at: (x, y, z) => {
        const value7 = Math.PI * x;
        const cosine = Math.cos(value7);
        const sine = Math.sin(value7);
        z[0] = value4.mid + Math.sign(cosine) * Math.abs(cosine) ** ratio * value4.half;
        z[1] = value5 + (value4.high(y, x) - value5) * Math.max(0, sine) ** ratio;
      }
    });
  }
  pad(value4) {
    const {
      g: items,
      atlas
    } = this.t;
    const value5 = value4.seg ?? this.t.n(14, 10);
    const value6 = value4.rings ?? this.t.n(1.4, 1);
    const value7 = this.r(value4.s, value4.a) + value4.lift * .6;
    const value8 = value5 + 1;
    const items2 = [[1.05, -.12], [1, .45], [.95, .88], [.86, 1]];
    for (let index16 = 1; index16 <= value6; index16++) {
      items2.push([.86 * (1 - index16 / value6) + .02, 1]);
    }
    const apply3 = (first, second) => {
      const value14 = second % value5 / value5 * accessoriesValue2;
      const value15 = items2[first][0] * value4.edge(value14);
      return [Math.cos(value14) * value15 * value4.w, Math.sin(value14) * value15 * value4.d];
    };
    const value9 = items.grid(items2.length - 1, value5, (x, y, z) => {
      const [value14, value15] = apply3(x, y);
      const [value16, value17] = items2[x];
      const value18 = this.p(value4.s - value15, value4.a + value14 / value7, (value4.base ?? 0) + value4.lift * value17 + (value4.dome ?? 0) * Math.max(0, 1 - value16 * value16));
      z[0] = value18[0];
      z[1] = value18[1];
      z[2] = value18[2];
    });
    items.gridNormals(value9, items2.length - 1, value5, true);
    const nrm = items.nrm;
    const value10 = value9.v0 + (items2.length - 1) * value8;
    const items3 = [0, 0, 0];
    for (let index17 = 0; index17 < value5; index17++) {
      for (let index18 = 0; index18 < 3; index18++) {
        items3[index18] += nrm[(value10 - value8 + index17) * 3 + index18];
      }
    }
    const value11 = Math.hypot(items3[0], items3[1], items3[2]) || 1;
    for (let index19 = 0; index19 < value8; index19++) {
      for (let index20 = 0; index20 < 3; index20++) {
        nrm[(value10 + index19) * 3 + index20] = items3[index20] / value11;
      }
    }
    const value12 = value4.w * 2.24;
    const value13 = value4.d * 2.24;
    items.map(value9, atlas.rect(value12, value13, value4.dens, value4.paint), (item29, index21, item30, item31, item32) => {
      const value14 = item29 - value9.v0;
      const [value15, value16] = apply3(Math.floor(value14 / value8), value14 % value8);
      item32[0] = value12 / 2 + value15;
      item32[1] = value13 / 2 + value16;
    });
    return value9;
  }
  ribbon(items, y, z, w) {
    const {
      g: items2,
      atlas,
      detail
    } = this.t;
    const value4 = this.h;
    const value5 = .022 * value4;
    const items3 = skeletonHelper8(items.map(([item29, item30]) => [item30 * value5, item29, 0]), w.cols).map(item29 => [item29[1], item29[0] / value5]);
    const values2 = detail > 2 ? [-1, -.86, -.3, .3, .86, 1] : [-1, -.84, .84, 1];
    const value6 = values2.length - 1;
    const value7 = w.cols + 1;
    const items4 = items3.map(([item29, item30]) => this.r(item29, item30));
    const float32Array = new Float32Array(value7);
    for (let index16 = 1; index16 < value7; index16++) {
      float32Array[index16] = float32Array[index16 - 1] + Math.hypot((items3[index16][1] - items3[index16 - 1][1]) * items4[index16], items3[index16][0] - items3[index16 - 1][0]);
    }
    const value8 = items2.grid(value6, w.cols, (x, y2, z2) => {
      const value10 = items3[Math.max(0, y2 - 1)];
      const value11 = items3[Math.min(w.cols, y2 + 1)];
      const value12 = (value11[1] - value10[1]) * items4[y2];
      const value13 = value10[0] - value11[0];
      const value14 = Math.hypot(value12, value13) || 1;
      const value15 = values2[x] * y;
      const value16 = this.p(items3[y2][0] - value12 / value14 * value15, items3[y2][1] - value13 / value14 * value15 / items4[y2], (w.base ?? 0) + (Math.abs(values2[x]) < 1 ? z : 0) * (w.end?.(y2 / w.cols) ?? 1));
      z2[0] = value16[0];
      z2[1] = value16[1];
      z2[2] = value16[2];
    });
    items2.gridNormals(value8, value6, w.cols, false);
    const value9 = y * 2;
    items2.map(value8, atlas.rect(float32Array[w.cols], value9, w.dens, w.paint), (item29, index17, item30, item31, item32) => {
      const value10 = item29 - value8.v0;
      item32[0] = float32Array[value10 % value7];
      item32[1] = proportionsHelper3(.5 + values2[Math.floor(value10 / value7)] * .5, .01, .99) * value9;
    });
    return value8;
  }
  wear(x, y, z) {
    const {
      t: value4
    } = this;
    const {
      g: value42
    } = value4;
    const float32Array = new Float32Array(8);
    value42.end(x);
    value42.each(x, (x2, y2, z2) => {
      if (this.leg) {
        value4.w.leg(z ?? -z2, 1, float32Array);
      } else {
        value4.w.arm(z ?? -z2, 1, float32Array);
      }
      for (let index16 = 0; index16 < 4; index16++) {
        value42.si[x2 * 4 + index16] = float32Array[index16 * 2];
        value42.sw[x2 * 4 + index16] = float32Array[index16 * 2 + 1];
      }
    });
    this.place(x, y);
  }
  place(first, second) {
    const {
      t: value4
    } = this;
    value4.g.move(first, value4.skel.bind[this.leg ? facesValue1.thighL : facesValue1.armL]);
    if (second === -1) {
      value4.flip(first);
    } else {
      if (!second) {
        value4.twin(first);
      }
    }
  }
}
const accessoriesHelper8 = (x, y, z) => value => {
  const value2 = ((value - y) / accessoriesValue2 * x % 1 + 1) % 1 - .5;
  const ratio = value2 * accessoriesValue2 / x;
  const cosine = Math.cos(Math.PI / x);
  return proportionsHelper5(cosine / Math.cos(ratio), 1, z);
};
function accessoriesHelper9(drawing, value, value2, value3, value4, callback, value5 = .5) {
  for (const [item, item2] of [[1.16, .35], [1.1, .5], [1.05, .8]]) {
    drawing.fillStyle = featuresHelper40(value5 * item2);
    drawing.beginPath();
    for (let index = 0; index <= 36; index++) {
      const value6 = index / 36 * accessoriesValue2;
      const value7 = callback(value6) * item;
      if (index) {
        drawing.lineTo(value + Math.cos(value6) * value7 * value3, value2 - Math.sin(value6) * value7 * value4 + .0012);
      } else {
        drawing.moveTo(value + value7 * value3, value2);
      }
    }
    drawing.fill();
  }
}
const accessoriesValue6 = Math.PI * 2;
function accessoriesHelper10(x, y, z, callback) {
  if (x) {
    callback(x, undefined);
  } else {
    if (y && z && y.color === z.color && y.color2 === z.color2) {
      callback(y, undefined);
    } else {
      if (y) {
        callback(y, 1);
      }
      if (z) {
        callback(z, -1);
      }
    }
  }
}
const accessoriesHelper11 = value => value.kind ?? "blade";
const accessoriesHelper12 = (first, second = .7) => first.color2 ?? shadeColor(first.color, colorBrightness(first.color) > .2 ? second : 1.5);
function accessoriesHelper13(drawing, value, value2, value3, value4, value5, value6, fill, italic = false) {
  drawing.save();
  drawing.translate(value3, value4);
  if (value === -1) {
    drawing.scale(-1, 1);
  }
  proportionsHelper2(drawing, value2, 0, 0, value5, value6, {
    fill,
    italic,
    tall: 1
  });
  drawing.restore();
}
const accessoriesHelper14 = value => value ? [value] : [1, -1];
const accessoriesHelper15 = (x, y = .55, z = 1.6) => shadeColor(x, colorBrightness(x) > .45 ? y : z);
const accessoriesObject4 = new Set(["dipped", "work"]);
const accessoriesSettings4 = {
  rubber: ["rubber", "beads", "rubber"],
  pass: ["ticket", "rubber", "rubber"],
  shore: ["beads", "cord", "weave"],
  friends: ["weave", "cord", "weave", "beads"],
  ward: ["wood", "cuff", "ward"]
};
function accessoriesHelper16(x, y, z, w) {
  const {
    b: value,
    g: value2
  } = x;
  const value3 = value.h;
  const upperArm = value.d.upperArm;
  const value4 = upperArm + value.d.foreArm;
  const {
    id,
    crew
  } = w;
  const value5 = .01;
  const value6 = z.arm >= 0 ? z.arm + .03 * value3 : -1;
  const accessoriesController1 = new AccessoriesController1(x, false, value7 => .0065 * value3 * proportionsHelper6(value6 + .012 * value3, value6 - .006 * value3, value7));
  const accessoriesController12 = new AccessoriesController1(x, false, () => 0);
  accessoriesHelper10(undefined, y.sleeve_l, y.sleeve_r, (first, side) => {
    const value7 = accessoriesHelper12(first);
    const maxValue = Math.max(upperArm * .34, value6 - .035 * value3);
    const value8 = value4 - .005 * value3;
    const value9 = value2.begin();
    const value10 = .013 * value3;
    const value11 = featuresHelper57(id, 6);
    x.dye(first.color, .12, .45, .8, proportionsSettings2.satin);
    accessoriesController1.tube({
      side,
      rows: x.n(9, 6),
      H: value8 - maxValue,
      dens: 520,
      worn: [maxValue, value8],
      edge: .0022,
      at: (x2, y2, z2) => {
        z2[0] = proportionsHelper5(value8, maxValue, x2);
        const value12 = proportionsHelper7(z2[0], upperArm, .05 * value3) * Math.max(0, Math.cos(y2 - .3));
        z2[1] = value3 * proportionsHelper5(.2, 1, proportionsHelper6(value6 - .012 * value3, value6 + .012 * value3, z2[0])) * (.0024 + .0013 * proportionsHelper6(maxValue + value10 * 1.15, maxValue + value10 * .9, z2[0]) + 8e-4 * proportionsHelper6(value8 - .012 * value3, value8 - .008 * value3, z2[0]) - .0011 * value12 * (.5 + .5 * Math.sin(z2[0] / value3 * 420 + value11)));
      },
      paint: (drawing, y2, z2, callback) => {
        const apply = value15 => value15 - maxValue;
        const value12 = shadeColor(first.color, .6);
        const apply2 = value15 => {
          value15.moveTo(0, 0);
          value15.bezierCurveTo(.012, y2.h * .35, -.008, y2.h * .65, 0, y2.h);
        };
        proportionsHelper1(drawing, y2, first.color);
        accessoriesHelper21(drawing, z2, y2, accessoriesHelper11(first), callback(accessoriesValue3), apply(maxValue + value10 * 1.5), apply(value8 - .02 * value3), apply(upperArm), value7, first.color);
        for (const item2 of [accessoriesValue5 + .55, accessoriesLimit1 + .35]) {
          accessoriesHelper18(drawing, z2, callback(item2), apply2, value12);
        }
        const value13 = callback(accessoriesLimit1 + .2);
        for (const [item3, item4, item5] of [[-1, -.03, .03], [1, -.012, .034], [-1, .008, .03], [1, .026, .026]]) {
          featuresHelper46(drawing, z2, value13 + item3 * .003, apply(upperArm + item4 * value3), value13 + item3 * item5, apply(upperArm + item4 * 1.7 * value3), .0055, value12, -1.4);
        }
        drawing.fillStyle = value7;
        drawing.fillRect(-.01, -.01, y2.w + .02, value10 + .01);
        drawing.fillStyle = shadeColor(value7, .62);
        drawing.fillRect(-.01, value10, y2.w + .02, .0016);
        const value14 = callback(accessoriesValue3);
        const callback2 = featuresHelper56(crew, value14, value10 * .5, value10 * .36);
        drawing.fillStyle = accessoriesHelper15(value7, .5);
        for (let index = .006; index < y2.w; index += .012) {
          if (Math.abs(index - value14) > .013) {
            for (const item6 of [drawing, z2]) {
              if (item6 === z2) {
                z2.fillStyle = proportionsHelper23(.8);
              }
              item6.beginPath();
              item6.arc(index, value10 * .5, .0016, 0, accessoriesValue6);
              item6.fill();
            }
          }
        }
        drawing.beginPath();
        callback2(drawing);
        drawing.fill("evenodd");
        proportionsHelper28(z2, y2, callback2, .7);
        accessoriesHelper19(drawing, z2, y2, value7, .012);
      }
    });
    accessoriesController1.wear(value9, side);
  });
  accessoriesHelper10(undefined, y.elbow_l, y.elbow_r, (first, side) => {
    const value7 = accessoriesHelper12(first, .66);
    const value8 = upperArm - .05 * value3;
    const value9 = upperArm + .05 * value3;
    const value10 = value2.begin();
    const value11 = 2.5;
    const value12 = .026 * value3;
    const value13 = .036 * value3;
    const edge = accessoriesHelper8(6, Math.PI / 6, .12);
    x.dye(first.color, 0, .3, .8, proportionsSettings2.rib);
    accessoriesController1.tube({
      side,
      rows: x.n(6, 5),
      H: value9 - value8,
      dens: 560,
      worn: [value8, value9],
      at: (x2, y2, z2) => {
        z2[0] = proportionsHelper5(value9, value8, x2);
        z2[1] = value3 * accessoriesHelper17(x2, .0034, .0024);
      },
      paint: (drawing, y2, z2, callback) => {
        proportionsHelper1(drawing, y2, first.color);
        featuresHelper48(drawing, z2, y2, .0062, .9, shadeColor(first.color, .68));
        accessoriesHelper9(drawing, callback(value11), y2.h / 2, value12, value13, edge);
        for (const item2 of [.12, .88]) {
          drawing.fillStyle = value7;
          drawing.fillRect(-.01, y2.h * item2 - .0035, y2.w + .02, .007);
        }
        for (const [item3, item4] of [[-1, -.012], [1, 0], [-1, .012]]) {
          featuresHelper46(drawing, z2, callback(accessoriesLimit1) + item3 * .002, y2.h / 2 + item4 * value3, callback(accessoriesLimit1) + item3 * .024, y2.h / 2 + item4 * 1.5 * value3, .005, shadeColor(first.color, .5), -1.6);
        }
        featuresHelper47(drawing, y2, .07);
      }
    });
    x.dye(value7, .05, .4, .7, proportionsSettings2.rubber);
    accessoriesController1.pad({
      s: upperArm + .001 * value3,
      a: value11,
      w: value12,
      d: value13,
      edge,
      lift: .0105 * value3,
      dome: .003 * value3,
      base: .002 * value3,
      dens: 900,
      paint: (x2, y2, z2) => accessoriesHelper20(x2, y2, z2, value7, first.color, .0165, crew)
    });
    accessoriesController1.wear(value10, side);
  });
  accessoriesHelper10(y.wrists, y.wrist_l, y.wrist_r, (first, side) => {
    const value7 = value4 - .05 * value3;
    const value8 = value4 - .0045 * value3;
    const value9 = accessoriesHelper12(first, .66);
    const value10 = value2.begin();
    const value11 = featuresHelper57(id, 3);
    x.dye(first.color, 0, .25, .8, proportionsSettings2.terry);
    accessoriesController1.band({
      side,
      mid: (value7 + value8) / 2,
      half: (value8 - value7) / 2,
      p: 3.6,
      dens: 620,
      cols: x.n(13, 9),
      high: (first2, second) => (.0066 + 5e-4 * Math.sin(first2 * 5 + 1) + 35e-5 * Math.sin(first2 * 11 + second * 7)) * value3,
      paint: (x2, y2, z2, callback) => {
        const value12 = callback(.72);
        const value13 = y2.h * .33;
        featuresHelper49(x2, z2, y2, x.rnd, first.color, value5, value11 === 0 ? [[.32, .68, value9]] : value11 === 1 ? [[.25, .36, value9], [.64, .75, value9]] : [[.27, .42, value9], [.48, .52, value9]]);
        for (const [item2, item3] of [[x2, first.color], [z2, proportionsHelper23(0)]]) {
          item2.fillStyle = item3;
          item2.fillRect(value12 - value13, y2.h * .23, value13 * 2, y2.h * .54);
        }
        featuresHelper51(x2, z2, y2, featuresHelper56(crew, value12, y2.h * .5, y2.h * .2), value9, value5, y2.h * .22, value12, y2.h * .5);
        featuresHelper50(x2, z2, y2, callback(accessoriesValue4 + .9), value5, first.color);
      }
    });
    accessoriesController1.wear(value10, side);
  });
  accessoriesHelper10(undefined, y.tape_l, y.tape_r, (first, second) => accessoriesHelper22(accessoriesController1, first, second, y.wrists || (second === -1 ? y.wrist_r : y.wrist_l) ? 0 : 4));
  accessoriesHelper10(y.gloves, y.glove_l, y.glove_r, (first, second) => accessoriesHelper24(accessoriesController12, first, second, w, value6));
  if (y.watch) {
    accessoriesHelper25(accessoriesController1, y.watch, y.wrist_l || y.sleeve_l || y.glove_l || y.wrists || y.gloves || y.tape_l ? -1 : 1, y.watch.kind ?? "sport");
  }
  if (y.bracelets) {
    for (const item of accessoriesHelper14(y.wrist_r || y.sleeve_r || y.tape_r ? 1 : y.tape_l || y.sleeve_l || y.wrist_l ? -1 : undefined)) {
      accessoriesHelper27(accessoriesController1, y.bracelets, item, accessoriesSettings4[y.bracelets.kind ?? "rubber"], value4);
    }
  }
}
const accessoriesHelper17 = (x, y, z) => {
  const minValue = Math.min(x, 1 - x);
  return y * proportionsHelper6(-.004, .03, minValue) + z * proportionsHelper7(minValue, .055, .032) - 2e-4 * proportionsHelper6(0, .012, .012 - minValue);
};
function accessoriesHelper18(value, value2, value3, value4, shade) {
  for (const item of [value, value2]) {
    item.save();
    item.translate(value3, 0);
  }
  proportionsHelper29(value, value2, value4, {
    shade
  });
  for (const item2 of [value, value2]) {
    item2.translate(.0036, 0);
  }
  proportionsHelper30(value, value2, value4, shade);
  value.restore();
  value2.restore();
}
function accessoriesHelper19(drawing, value, value2, fillStyle, value3) {
  drawing.fillStyle = fillStyle;
  drawing.fillRect(-.01, value2.h - value3, value2.w + .02, value3 + .02);
  proportionsHelper29(drawing, value, proportionsHelper24([[-.01, value2.h - value3], [value2.w + .01, value2.h - value3]]), {
    shade: shadeColor(fillStyle, .55)
  });
}
function accessoriesHelper20(value, value2, value3, value4, value5, value6, value7) {
  const ratio = value2.w / 2;
  const ratio2 = value2.h / 2;
  const value8 = value6 / Math.sqrt(3) * .86;
  const value9 = colorBrightness(value5) - colorBrightness(value4);
  proportionsHelper1(value, value2, value4);
  value.strokeStyle = shadeColor(value4, colorBrightness(value4) > .25 ? .6 : .3);
  value.lineWidth = .0022;
  value.lineJoin = "round";
  for (let index = -4; index <= 4; index++) {
    for (let index2 = -3; index2 <= 3; index2++) {
      const value10 = ratio + index2 * value6 * .866;
      const value11 = ratio2 + (index + (index2 % 2 ? .5 : 0)) * value6;
      if (value10 < -value6 || value10 > value2.w + value6 || value11 < -value6 || value11 > value2.h + value6) {
        continue;
      }
      const callback = proportionsHelper24([0, 1, 2, 3, 4, 5].map(item => [value10 + Math.cos(item * Math.PI / 3) * value8, value11 + Math.sin(item * Math.PI / 3) * value8]), true);
      value.beginPath();
      callback(value);
      value.stroke();
      proportionsHelper28(value3, value2, callback, 1.8, .0014);
    }
  }
  value.fillStyle = Math.abs(value9) > .12 ? value5 : accessoriesHelper15(value4, .45);
  value.beginPath();
  featuresHelper56(value7, ratio, ratio2, value6 * .36)(value);
  value.fill("evenodd");
}
function accessoriesHelper21(drawing, value, value2, value3, value4, value5, value6, value7, value8, fillStyle) {
  const value9 = value6 - value5;
  const value10 = shadeColor(value8, 1.35);
  if (value9 < .04) {
    return;
  }
  const apply = (callback2, fillStyle2 = value8, z = .45) => {
    drawing.fillStyle = fillStyle2;
    drawing.beginPath();
    callback2(drawing);
    drawing.fill("evenodd");
    proportionsHelper28(value, value2, callback2, z);
  };
  const apply2 = (x, y, z) => value27 => {
    value27.moveTo(x + z, y);
    value27.arc(x, y, z, 0, accessoriesValue6);
    value27.closePath();
  };
  const apply3 = (x, y, z) => proportionsHelper24([0, 1, 2, 3, 4, 5, 6, 7].map(item15 => {
    const ratio3 = item15 * Math.PI / 4;
    const value27 = item15 % 2 ? .32 : 1;
    return [x + Math.sin(ratio3) * z * value27, y - Math.cos(ratio3) * z * value27];
  }), true);
  if (value3 === "moons") {
    const ratio = value9 / 5;
    const minValue = Math.min(.021, ratio * .42);
    for (let index = 0; index < 5; index++) {
      const value11 = value5 + ratio * (index + .5);
      const value12 = 1 - index / 4 * .86;
      if (index) {
        apply(value27 => {
          value27.moveTo(value4, value11 - minValue);
          value27.arc(value4, value11, minValue, -Math.PI / 2, Math.PI / 2);
          value27.ellipse(value4, value11, minValue * Math.abs(value12 * 2 - 1), minValue, 0, Math.PI / 2, -Math.PI / 2, value12 < .5);
          value27.closePath();
        });
        drawing.strokeStyle = value8;
        drawing.lineWidth = .0014;
        drawing.beginPath();
        drawing.arc(value4, value11, minValue, 0, accessoriesValue6);
        drawing.stroke();
      } else {
        apply(apply2(value4, value11, minValue));
        for (const [item, item2, item3] of [[-.3, -.2, .24], [.35, .3, .17], [-.15, .45, .13]]) {
          apply(apply2(value4 + item * minValue, value11 + item2 * minValue, item3 * minValue), shadeColor(value8, .72), .2);
        }
      }
      for (const [item4, item5, item6] of [[-1.75, .55, .3], [1.7, -.5, .36]]) {
        apply(apply3(value4 + item4 * minValue, value11 + item5 * ratio * .8, item6 * minValue), value10);
      }
    }
  } else if (value3 === "vine") {
    const apply4 = value27 => [value4 + Math.sin(value27 * 9.4) * .018, proportionsHelper5(value5, value6, value27)];
    const callback = proportionsHelper24(Array.from({
      length: 25
    }, (first, second) => apply4(second / 24)));
    drawing.strokeStyle = value8;
    drawing.lineWidth = .0036;
    drawing.lineCap = "round";
    drawing.beginPath();
    callback(drawing);
    drawing.stroke();
    proportionsHelper27(value, value2, callback, .005, .8);
    for (let index2 = 0; index2 < 13; index2++) {
      const [value13, value14] = apply4((index2 + .5) / 13);
      const value15 = .026 - index2 % 3 * .003;
      const value16 = index2 % 2 ? value15 : -value15;
      const value17 = -value15 * .55;
      apply(value27 => {
        value27.moveTo(value13, value14);
        value27.quadraticCurveTo(value13 + value16 * .25, value14 + value17 * 1.5, value13 + value16, value14 + value17);
        value27.quadraticCurveTo(value13 + value16 * .7, value14 + value17 * .1, value13, value14);
        value27.closePath();
      }, index2 % 3 ? value8 : value10);
      drawing.strokeStyle = shadeColor(value8, .6);
      drawing.lineWidth = .001;
      drawing.beginPath();
      drawing.moveTo(value13, value14);
      drawing.lineTo(value13 + value16 * .8, value14 + value17 * .8);
      drawing.stroke();
    }
  } else if (value3 === "steps") {
    const ratio2 = value9 / 6;
    const value18 = .0165;
    const value19 = ratio2 * .42;
    for (let index3 = 0; index3 < 6; index3++) {
      const value20 = index3 % 2 ? 1 : -1;
      const value21 = value4 + value20 * .0115;
      const value22 = value5 + (index3 + .82) * ratio2;
      apply(value27 => value27.rect(value21 - value18, value22 - value19, value18 * 2, value19), ["#f73c85", "#fff4de", "#2fa8d8"][index3 % 3]);
      apply(proportionsHelper24([[value21 - value18 * 1.3, value22 - value19], [value21, value22 - value19 - ratio2 * .3], [value21 + value18 * 1.3, value22 - value19]], true));
      drawing.fillStyle = value8;
      drawing.fillRect(value21 - value20 * value18 * .45 - value18 * .25, value22 - value19 * .62, value18 * .5, value19 * .62);
      drawing.fillRect(value21 + value20 * value18 * .45 - value18 * .3, value22 - value19 * .74, value18 * .6, value19 * .42);
      drawing.fillStyle = fillStyle;
      drawing.fillRect(value21 + value20 * value18 * .45 - value18 * .2, value22 - value19 * .67, value18 * .4, value19 * .28);
      drawing.fillStyle = value8;
      for (let index4 = 0; index4 < 3 && index3 < 5; index4++) {
        drawing.fillRect(value21 - value20 * (value18 * .45 + index4 * .0042) - .0055, value22 + ratio2 * (.05 + index4 * .085), .011, ratio2 * .045);
      }
    }
  } else if (value3 === "rays") {
    for (let index5 = -6; index5 <= 6; index5++) {
      for (const item7 of [-1, 1]) {
        const value23 = index5 * .235;
        const value24 = .034;
        const value25 = value24 + (item7 < 0 ? value7 - value5 : value6 - value7) * .92 * (index5 % 2 ? .75 : 1);
        apply(proportionsHelper24([[value4 + Math.sin(value23 - .055) * value24, value7 + item7 * Math.cos(value23 - .055) * value24], [value4 + Math.sin(value23) * value25 * .62, value7 + item7 * Math.cos(value23) * value25], [value4 + Math.sin(value23 + .055) * value24, value7 + item7 * Math.cos(value23 + .055) * value24]], true), index5 % 2 ? shadeColor(value8, .86) : value8);
      }
    }
    apply(apply2(value4, value7, .027));
    apply(apply2(value4, value7, .017), fillStyle, .2);
    apply(apply2(value4, value7, .01));
  } else if (value3 === "bolts") {
    apply(proportionsHelper24([[value4 + .021, value5], [value4 - .021, value5 + value9 * .36], [value4 - .021 * .15, value5 + value9 * .35], [value4 - .021 * .7, value6 - value9 * .24], [value4 + .021 * 1.05, value5 + value9 * .27], [value4 + .021 * .15, value5 + value9 * .28], [value4 + .021 * 1.5, value5]], true));
    drawing.save();
    drawing.beginPath();
    drawing.rect(-.01, value6 - value9 * .17, value2.w + .02, value9 * .13);
    drawing.clip();
    drawing.fillStyle = value8;
    drawing.fillRect(-.01, value5, value2.w + .02, value9 + .05);
    drawing.fillStyle = fillStyle;
    for (let index6 = -.05; index6 < value2.w + .05; index6 += .024) {
      drawing.beginPath();
      proportionsHelper24([[index6, value6], [index6 + .012, value6], [index6 + .012 + value9 * .17, value6 - value9 * .17], [index6 + value9 * .17, value6 - value9 * .17]], true)(drawing);
      drawing.fill();
    }
    drawing.restore();
  } else if (value3 === "floats") {
    for (const [item8, item9] of [[value4 - .024, .0085], [value4 + .02, .0125]]) {
      drawing.strokeStyle = shadeColor(value8, .7);
      drawing.lineWidth = .0022;
      drawing.beginPath();
      drawing.moveTo(item8, value5);
      drawing.lineTo(item8, value6);
      drawing.stroke();
      for (let index7 = value5 + item9, index8 = 0; index7 < value6; index7 += item9 * 1.7, index8++) {
        apply(value27 => {
          value27.rect(item8 - item9, index7 - item9 * .55, item9 * 2, item9 * 1.1);
        }, index8 % 5 === 2 ? "#ffffff" : index8 % 2 ? value8 : shadeColor(value8, .82));
      }
    }
  } else if (value3 === "shards") {
    for (const [item10, item11, item12, item13, item14] of [[0, .02, .02, .42, .12], [.022, .2, .014, .4, -.1], [-.021, .3, .013, .36, .2], [.004, .5, .019, .46, -.14], [-.018, .72, .01, .25, .1]]) {
      const value26 = item13 * value9;
      const apply5 = (first, second) => [value4 + item10 + first * item12 + second * value26 * item14, value5 + item11 * value9 + second * value26];
      apply(proportionsHelper24([apply5(0, 0), apply5(1, .34), apply5(.2, 1), apply5(-1, .42)], true));
      drawing.fillStyle = shadeColor(value8, 1.45);
      drawing.beginPath();
      proportionsHelper24([apply5(0, 0), apply5(-1, .42), apply5(.2, 1), apply5(-.12, .4)], true)(drawing);
      drawing.fill();
    }
  } else {
    const apply6 = (first, second) => [value4 + first, value5 + second * value9];
    apply(proportionsHelper24([apply6(-.023, .02), apply6(.02, .02), apply6(.011, .44), apply6(.03, .48), apply6(-.008, .98), apply6(0, .57), apply6(-.02, .53)], true));
    apply(proportionsHelper24([apply6(.027, .02), apply6(.036, .02), apply6(.026, .4), apply6(.018, .4)], true), value10);
  }
}
function accessoriesHelper22(x, y, side, w) {
  const {
    t: value,
    h: value2
  } = x;
  const {
    g: value3,
    b: value4,
    detail
  } = value;
  const value5 = value4.d.upperArm + value4.d.foreArm;
  const palm = value4.d.palm;
  const value6 = value3.begin();
  const value7 = shadeColor(y.color, .6);
  const value8 = .0013 * value2;
  const value9 = featuresHelper94(value4);
  const apply = (value15, value16, value17, callback, value18) => {
    for (let index = 0; index < value18; index++) {
      const value19 = value.rnd.next() * value16.w;
      featuresHelper46(value15, value17, value19, callback(value19), value19 + value.rnd.range(-.007, .007), callback(value19) + value.rnd.range(.004, .011), .0022, value7, -.8);
    }
  };
  value.dye(y.color, 0, .25, .7, proportionsSettings2.tape);
  if (w) {
    const value10 = .0118 * value2;
    const value11 = value5 + .004 * value2;
    const value12 = value11 - value10 * (w + 1);
    const matches = detail > 0;
    const rows = matches ? w * 2 + 1 : 2;
    x.tube({
      side,
      rows,
      H: value11 - value12,
      dens: 640,
      worn: [value12 + value10, value11],
      at: (x2, y2, z) => {
        const rounded = Math.round(x2 * rows);
        const rounded2 = Math.floor((rounded + 1) / 2);
        const ratio = (y2 - accessoriesValue5) / accessoriesValue6;
        z[0] = matches ? value11 - value10 * (rounded ? rounded2 - ratio : -ratio * .3) : proportionsHelper5(value11, value12, x2);
        z[1] = value2 * .0012 + value8 * (matches ? rounded % 2 ? .35 : 1.7 : 1);
      },
      paint: (x2, y2, z) => {
        proportionsHelper1(x2, y2, y.color);
        for (let index = -1; index <= w + 1; index++) {
          const apply2 = value15 => (index + value15 / y2.w) * value10;
          const apply3 = (drawing, y3, strokeStyle, lineWidth) => {
            drawing.strokeStyle = strokeStyle;
            drawing.lineWidth = lineWidth;
            drawing.beginPath();
            drawing.moveTo(-.01, apply2(-.01) + y3);
            drawing.lineTo(y2.w + .01, apply2(y2.w + .01) + y3);
            drawing.stroke();
          };
          apply3(x2, .0034, featuresHelper40(.16), .0056);
          apply3(x2, .0016, featuresHelper40(.26), .0028);
          apply3(x2, 0, value7, .0013);
          apply3(z, -.0014, proportionsHelper23(1.1), .002);
          apply3(z, .0011, proportionsHelper23(-1.3), .0016);
          apply(x2, y2, z, apply2, 9);
        }
        featuresHelper47(x2, y2, .05, .2, .3);
      }
    });
  }
  const items = [[value5 - .008 * value2, -.15], [value5 + .3 * palm, accessoriesValue3 - .2], [value5 + .62 * palm, accessoriesValue4 - .35], [value5 + .7 * palm, accessoriesValue4 + .9], [value5 + .72 * palm, accessoriesValue5 + accessoriesValue6], [value5 + .72 * palm, accessoriesValue6 - .35], [value5 + .62 * palm, accessoriesValue6 + .45], [value5 + .34 * palm, accessoriesValue6 + accessoriesValue3 + .15], [value5, accessoriesValue6 + accessoriesValue4 - .2]];
  x.ribbon(items, .0088 * value2, value8 * 1.3, {
    cols: value.n(16, 10),
    base: 9e-4 * value2,
    dens: 560,
    paint: (x2, y2, z) => {
      proportionsHelper1(x2, y2, y.color);
      apply(x2, y2, z, () => .001, 26);
      apply(x2, y2, z, () => y2.h * .55, 20);
      featuresHelper47(x2, y2, .16, .3, .42);
    }
  });
  x.wear(value6, side);
  if (y.text && detail > 0) {
    for (const item of accessoriesHelper14(side)) {
      const value13 = value3.begin();
      const value14 = value5 - .027 * value2;
      x.ribbon([[value14, accessoriesValue3 - .98], [value14 - .001 * value2, accessoriesValue3], [value14 + .001 * value2, accessoriesValue3 + .9]], .0125 * value2, value8, {
        cols: value.n(5, 4),
        base: .0042 * value2,
        dens: 900,
        paint: (drawing, y2, z) => {
          proportionsHelper1(drawing, y2, shadeColor(y.color, 1.12));
          accessoriesHelper13(drawing, item, y.text, y2.w / 2, y2.h * .52, y2.h * .52, y2.w * .78, "#232031", true);
          apply(drawing, y2, z, () => y2.h * .1, 8);
          featuresHelper47(drawing, y2, .1, .24, .36);
          for (const item7 of [0, y2.w]) {
            drawing.fillStyle = featuresHelper40(.5);
            drawing.beginPath();
            drawing.moveTo(item7, 0);
            for (let index = 0; index <= 9; index++) {
              drawing.lineTo(item7 + (item7 ? -1 : 1) * (index % 2 ? .0024 : 5e-4), index / 9 * y2.h);
            }
            drawing.lineTo(item7, y2.h);
            drawing.fill();
          }
        }
      });
      x.wear(value13, item);
    }
  }
  for (const [item2, item3, item4, item5, item6] of [[1, 1.7, 2.35, 1.2, .95], [1, 2.2, 2.8, 1.15, 1.04], [2, 1.7, 2.7, 1.2, .95]]) {
    accessoriesHelper23(x, value9[item2], item3, item4, item5, side, shadeColor(y.color, item6), proportionsSettings2.tape);
  }
}
function accessoriesHelper23(value, value2, value3, value4, value5, value6, value7, value8, value9 = false) {
  const {
    t: value10,
    h: value11
  } = value;
  const {
    g: value102
  } = value10;
  const value12 = value2.path.length - 1;
  const value13 = skeletonHelper8(value2.path, 24);
  const value14 = value10.n(value9 ? 4 : 3, 3);
  const items = [];
  const items2 = [];
  const apply = value18 => {
    const value19 = proportionsHelper3(value18 / value12 * 24, 0, 24);
    const minValue = Math.min(23, Math.floor(value19));
    const value20 = value19 - minValue;
    const value21 = value13[minValue];
    const value22 = value13[minValue + 1];
    return [proportionsHelper5(value21[0], value22[0], value20), proportionsHelper5(value21[1], value22[1], value20), proportionsHelper5(value21[2], value22[2], value20)];
  };
  for (let index = 0; index <= value14; index++) {
    const value15 = proportionsHelper5(value3, value4, index / value14);
    items.push(apply(value15));
    items2.push((proportionsHelper5(value2.ra, value2.rb, value15 / value12) * value5 + 4e-4 * value11) * (1 - .06 * proportionsHelper7(value15, 1.55, .3) + (value9 ? .05 * proportionsHelper7(value15, 2, .25) : .05 * proportionsHelper7(index / value14, .93, .1))));
  }
  if (!value9) {
    const value16 = apply(value4 + .05);
    items.push(value16, featuresHelper21(value16, [0, 1e-4 * value11, 0]));
    items2.push(items2[value14] * .96, items2[value14] * .78);
  }
  value10.dye(value7, .08, .35, .6, value8);
  const value17 = value102.sweep(items, (first, second) => [items2[second], items2[second] * .96], value10.n(5, 6), {
    up: [1, 0, 0],
    round: value9 ? "end" : false
  });
  value102.each(value17, (x, y, z) => {
    const value18 = value2.bones(z);
    for (let index2 = 0; index2 < 3; index2++) {
      value102.si[x * 4 + index2] = value18[index2 * 2];
      value102.sw[x * 4 + index2] = value18[index2 * 2 + 1];
    }
    value102.si[x * 4 + 3] = 0;
    value102.sw[x * 4 + 3] = 0;
  });
  value.place(value17, value6);
}
function accessoriesHelper24(value, value2, side, value3, value4) {
  const {
    t: value5,
    h: value6
  } = value;
  const {
    g: value52,
    b: value53
  } = value5;
  const value7 = value53.d.upperArm + value53.d.foreArm;
  const palm = value53.d.palm;
  const value8 = value2.kind ?? "padded";
  const value9 = accessoriesObject4.has(value8);
  const matches = value8 === "dipped";
  const matches2 = value8 === "work";
  const value10 = accessoriesHelper12(value2, .6);
  const shade = shadeColor(value2.color, .56);
  const maxValue = Math.max(value7 - (matches2 ? .052 : matches ? .044 : .027) * value6, value4 + .004 * value6);
  const value11 = value7 + palm * .94;
  const value12 = value52.begin();
  const value13 = matches2 ? .0085 : matches ? .0012 : 0;
  const value14 = matches ? proportionsSettings2.rubber : proportionsSettings2.leather;
  value5.dye(value2.color, matches ? .3 : .12, matches ? .7 : .4, .8, value14);
  value.tube({
    side,
    rows: value5.n(7, 6),
    cols: value5.n(11, 9),
    H: value11 - maxValue,
    dens: 760,
    worn: [maxValue, value11],
    edge: .0032,
    at: (x, y, z) => {
      const ratio = ((z[0] = proportionsHelper5(value11, maxValue, x)) - value7) / value6;
      z[1] = value6 * (.0025 + .0012 * proportionsHelper7(ratio, -.012, .006) + value13 * proportionsHelper6(-.014, -.05, ratio) + .0011 * proportionsHelper6(.4, 1, Math.sin(y)) * proportionsHelper6(.2 * palm, .7 * palm, z[0] - value7));
    },
    paint: (drawing, y, z, callback) => {
      const apply2 = value25 => value25 - maxValue;
      const value16 = callback(accessoriesValue3);
      const value17 = y.w;
      const value18 = apply2(value7 - .004 * value6);
      const apply3 = value25 => proportionsHelper24([[-.01, value25], [value17 + .01, value25]]);
      if (matches) {
        const apply4 = drawing2 => {
          drawing2.moveTo(-.01, y.h + .01);
          for (let index5 = 0; index5 <= 24; index5++) {
            const value25 = index5 / 24 * value17;
            drawing2.lineTo(value25, apply2(value7 + palm * (.42 - .26 * Math.cos((value25 - callback(accessoriesValue5)) / value17 * accessoriesValue6)) + .0022 * value6 * Math.sin(index5 * 1.9)));
          }
          drawing2.lineTo(value17 + .01, y.h + .01);
          drawing2.closePath();
        };
        proportionsHelper1(drawing, y, value10);
        drawing.save();
        drawing.beginPath();
        drawing.rect(-.01, -.01, value17 + .02, value18 + .01);
        drawing.clip();
        proportionsHelper1(drawing, y, value2.color);
        featuresHelper48(drawing, z, y, .0055, .9, shadeColor(value2.color, .64), 0, value18);
        drawing.restore();
        drawing.fillStyle = value2.color;
        drawing.beginPath();
        apply4(drawing);
        drawing.fill();
        proportionsHelper28(z, y, apply4, 1.1);
        drawing.strokeStyle = shadeColor(value2.color, .62);
        drawing.lineWidth = .0014;
        drawing.beginPath();
        apply4(drawing);
        drawing.stroke();
        drawing.fillStyle = shadeColor(value2.color, .8);
        for (let index = 0; index < 70; index++) {
          const value19 = value5.rnd.next() * value17;
          const value20 = value5.rnd.range(.55, 1) * y.h;
          if (Math.abs(value19 - value16) > value17 * .16) {
            drawing.beginPath();
            drawing.arc(value19, value20, .0014, 0, accessoriesValue6);
            drawing.fill();
          }
        }
        drawing.fillStyle = value2.color;
        drawing.beginPath();
        featuresHelper56(value3.crew, value16, apply2(value7 + palm * .24), .0105)(drawing);
        drawing.fill("evenodd");
      } else {
        proportionsHelper1(drawing, y, value2.color);
        drawing.fillStyle = matches2 ? shadeColor(value2.color, .78) : shadeColor(value10, .86);
        drawing.fillRect(-.01, value18, callback(accessoriesValue5 + 1.22) + .01, y.h);
        drawing.fillRect(callback(accessoriesValue5 - 1.22), value18, value17, y.h);
        for (const item2 of [accessoriesValue5 - 1.22, accessoriesValue5 + 1.22]) {
          const value21 = callback(item2);
          proportionsHelper29(drawing, z, proportionsHelper24([[value21, value18], [value21, y.h + .01]]), {
            shade
          });
          proportionsHelper30(drawing, z, proportionsHelper24([[value21 + .003, value18], [value21 + .003, y.h]]), shadeColor(value2.color, 1.4));
        }
        for (const item3 of [-1, 0, 1]) {
          const value22 = value16 + item3 * .0119 * value6;
          proportionsHelper27(z, y, proportionsHelper24([[value22, y.h], [proportionsHelper5(value22, value16, .35), apply2(value7 + palm * .32)]]), .004, -1.4);
          featuresHelper46(drawing, z, value22, y.h, proportionsHelper5(value22, value16, .35), apply2(value7 + palm * .3), .0026, shade, -1);
        }
        if (value8 === "holes") {
          for (let index2 = 0; index2 < 4; index2++) {
            for (let index3 = -2; index3 <= 2; index3++) {
              const value23 = value16 + (index3 + index2 % 2 * .5 - .25) * .0053 * value6;
              const value24 = apply2(value7 + palm * (.24 + index2 * .1));
              drawing.fillStyle = shadeColor(value2.color, .3);
              z.fillStyle = proportionsHelper23(-1.6);
              for (const item4 of [drawing, z]) {
                item4.beginPath();
                item4.arc(value23, value24, .0017, 0, accessoriesValue6);
                item4.fill();
              }
            }
          }
        } else {
          featuresHelper51(drawing, z, y, featuresHelper56(value3.crew, value16, apply2(value7 + palm * .36), .0115), Math.abs(colorBrightness(value10) - colorBrightness(value2.color)) > .1 ? value10 : shadeColor(value2.color, 1.5), .01, .0125, value16, apply2(value7 + palm * .36));
        }
        drawing.fillStyle = value10;
        if (matches2) {
          drawing.fillRect(-.01, -.01, value17 + .02, value18 + .01);
          for (const item5 of [.008, .013]) {
            proportionsHelper30(drawing, z, apply3(item5), shadeColor(value10, 1.6));
          }
          for (let index4 = .012; index4 < value17; index4 += .034) {
            proportionsHelper29(drawing, z, proportionsHelper24([[index4, .016], [index4 + .004, value18]]), {
              shade: shadeColor(value10, .6)
            });
          }
        } else {
          drawing.fillRect(-.01, -.01, value17 + .02, .0075);
          proportionsHelper30(drawing, z, apply3(.0095), shadeColor(value2.color, 1.4));
        }
      }
      drawing.fillStyle = featuresHelper40(.3);
      drawing.fillRect(-.01, value18 - 5e-4, value17 + .02, .002);
    }
  });
  if (!matches) {
    const maxValue2 = Math.max(value7 - .0075 * value6, value4 + .0052 * value6);
    const value15 = shadeColor(value10, colorBrightness(value10) > .3 ? .6 : 1.5);
    value5.dye(value10, .05, .4, .7, proportionsSettings2.nylon);
    value.ribbon([[maxValue2 + .002 * value6, accessoriesValue5 - .5], [maxValue2, accessoriesValue5 + .6], [maxValue2, accessoriesLimit1], [maxValue2 - 5e-4 * value6, accessoriesValue3], [maxValue2 + .002 * value6, accessoriesValue4 - .55]], .0068 * value6, .0022 * value6, {
      cols: value5.n(7, 6),
      base: (.003 + value13 * .1) * value6,
      dens: 800,
      paint: (drawing, y, z) => {
        const value16 = y.w * .8;
        proportionsHelper1(drawing, y, value10);
        for (const item2 of [.14, .86]) {
          proportionsHelper30(drawing, z, proportionsHelper24([[0, y.h * item2], [y.w, y.h * item2]]), value15);
        }
        drawing.fillStyle = value15;
        drawing.fillRect(value16, -.01, y.w, y.h + .02);
        proportionsHelper28(z, y, value17 => {
          value17.rect(value16, 0, y.w, y.h);
        }, 1.2);
        drawing.fillStyle = value10;
        for (let index = 0; index < 4; index++) {
          drawing.fillRect(value16 + .003 + index * .0032, y.h * .25, .0014, y.h * .5);
        }
        featuresHelper47(drawing, y, .14, .2, .34);
      }
    });
    if (value8 !== "holes") {
      const items = value53.hand.slice(0, 4).map(item2 => [-item2.o[1] - .0035 * value6, Math.atan2(item2.o[0] + item2.r, item2.o[2])]);
      const apply = (first, second) => [items[first][0] * 1.45 - items[second][0] * .45, items[first][1] * 1.45 - items[second][1] * .45];
      value5.dye(value10, .08, .45, .7, proportionsSettings2.rubber);
      value.ribbon([apply(0, 1), ...items, apply(3, 2)], .0076 * value6, .0046 * value6, {
        cols: value5.n(7, 6),
        base: .0034 * value6,
        dens: 900,
        end: value16 => {
          const value17 = value16 * 3.9 - .45;
          const minValue = Math.min(1, value16 * 7, (1 - value16) * 7);
          return Math.max(.12, (.62 + .38 * Math.cos(value17 * accessoriesValue6)) * minValue);
        },
        paint: (x, y, z) => {
          proportionsHelper1(x, y, value10);
          featuresHelper47(x, y, .2, .2, .36);
          x.fillStyle = value15;
          z.fillStyle = proportionsHelper23(-1.6);
          for (let index = 0; index < 4; index++) {
            for (const item2 of [.34, .5, .66]) {
              for (const item3 of [x, z]) {
                item3.fillRect(y.w * (.115 + .256 * index) - .0042, y.h * item2 - 6e-4, .0084, .0012);
              }
            }
          }
          for (let index2 = 0; index2 < 3; index2++) {
            featuresHelper46(x, z, y.w * (.243 + .256 * index2), y.h, y.w * (.243 + .256 * index2), y.h * .1, .0026, value15, -1.6);
          }
        }
      });
    }
  }
  value.wear(value12, side);
  for (const item of featuresHelper94(value53)) {
    accessoriesHelper23(value, item, item.path.length < 5 ? .8 : .5, value9 ? item.path.length - 1 : item.path.length < 5 ? 2.15 : 2.22, value9 ? 1.24 : 1.2, side, value2.color, value14, value9);
  }
}
function accessoriesHelper25(x, y, side, w) {
  const {
    t: value,
    h: value2
  } = x;
  const {
    g: items,
    b: value3
  } = value;
  const mid = value3.d.upperArm + value3.d.foreArm - .019 * value2;
  const value4 = items.begin();
  const value5 = y.color2 ?? "#2b2733";
  const value6 = shadeColor(value5, .55);
  const value7 = w === "west" || w === "diver";
  const value8 = value7 ? .92 : .35;
  value.dye(value5, .08, .35, .7, w === "west" ? proportionsSettings2.leather : proportionsSettings2.rubber);
  x.band({
    side,
    mid,
    half: .0072 * value2,
    high: value13 => (.0031 + .0012 * Math.max(0, Math.sin(value13)) ** 3) * value2,
    p: 5,
    rows: value.n(3, 4),
    dens: 700,
    worn: false,
    paint: (x2, y2, z, callback) => {
      proportionsHelper1(x2, y2, value5);
      featuresHelper47(x2, y2, .2, .3, .4);
      for (const item3 of [.24, .76]) {
        proportionsHelper30(x2, z, proportionsHelper24([[-.01, y2.h * item3], [y2.w + .01, y2.h * item3]]), accessoriesHelper15(value5, .6, 1.7));
      }
      x2.fillStyle = shadeColor(value5, .32);
      z.fillStyle = proportionsHelper23(-1.8);
      for (let index = -4; index <= 4; index++) {
        for (const item4 of [x2, z]) {
          item4.beginPath();
          item4.arc(callback(accessoriesValue5) + index * .0085, y2.h * .5, .0015, 0, accessoriesValue6);
          item4.fill();
        }
      }
      x2.fillStyle = value6;
      z.fillStyle = proportionsHelper23(1.4);
      for (const item5 of [x2, z]) {
        item5.fillRect(callback(accessoriesLimit1 - .35), -.01, .0048, y2.h + .02);
      }
      if (w === "west") {
        for (const item6 of [accessoriesValue3 - .95, accessoriesValue3 + .95]) {
          const value13 = callback(item6);
          const apply2 = value14 => value15 => {
            value15.moveTo(value13 + .0058 * value14, y2.h * .5);
            value15.ellipse(value13, y2.h * .5, .0058 * value14, .0078 * value14, 0, 0, accessoriesValue6);
          };
          x2.fillStyle = y.color;
          x2.beginPath();
          apply2(1)(x2);
          x2.fill();
          proportionsHelper28(z, y2, apply2(1), 1.8);
          x2.fillStyle = "#1fbdb4";
          x2.beginPath();
          apply2(.54)(x2);
          x2.fill();
        }
      }
    }
  });
  const value9 = x.p(mid, accessoriesValue3, .0026 * value2);
  const items2 = [1, 0, 0];
  const value10 = .0126 * value2;
  const value11 = value.n(12, 9);
  const sq = w === "square" ? .5 : w === "sport" ? .18 : 0;
  const apply = items3 => items.sweep(items3.map(([, item3]) => featuresHelper21(value9, items2, item3 * value2)), (first, second) => [value10 * items3[second][0], value10 * items3[second][0]], value11, {
    up: [0, 1, 0],
    sq
  });
  value.dye(y.color, value8, .85, .7, value7 ? proportionsSettings2.metal : proportionsSettings2.plain);
  for (const item of [1, -1]) {
    for (const item2 of [-.6, .6]) {
      featuresHelper43(items, [featuresHelper21(value9, [5e-4 * value2, item * value10 * .72, item2 * value10]), featuresHelper21(value9, [-6e-4 * value2, item * value10 * 1.22, item2 * value10])], [[1, 0, 0]], 5, (x2, y2, z) => {
        featuresHelper44(.0022 * value2, proportionsHelper5(.0034, .0018, x2) * value2, 4)(y2, z);
      });
    }
  }
  apply([[.86, -.003], [1, 2e-4], [1.03, .0026], [.98, .0052], [.92, .0062]]);
  value.dye(w === "diver" ? "#1d2b3f" : shadeColor(y.color, w === "west" ? .9 : .7), value8, .85, .5, proportionsSettings2.metal);
  apply([[.95, .0054], [.94, .0072], [.8, .0078]]);
  value.dye(y.color, .9, .85, .5, proportionsSettings2.metal);
  items.sweep([featuresHelper21(value9, [.0026 * value2, 0, -value10]), featuresHelper21(value9, [.0026 * value2, 0, -value10 * 1.2])], () => [.0026 * value2, .0026 * value2], value.n(5, 5), {
    up: [0, 1, 0],
    round: "end"
  });
  value.dye("#101018", .5, .9, 0, proportionsSettings2.plain);
  const value12 = items.disc(featuresHelper21(value9, items2, .0076 * value2), items2, value10 * .83, value10 * .83, value11, [0, 0, -1]);
  items.map(value12, value.atlas.rect(.05, .05, 1e3, (first, second) => accessoriesHelper26(first, second, y, w, side)), (item3, index, item4, item5, item6) => {
    item6[0] = .025 - (item5 - value9[2]) / value10 * .0285;
    item6[1] = .025 + (item4 - value9[1]) / value10 * .0285;
  });
  x.wear(value4, side, mid);
}
function accessoriesHelper26(drawing, value, value2, value3, value4) {
  const ratio = value.w / 2;
  const value5 = value2.color2 ?? "#ff8a1f";
  const apply = (x, y, lineWidth, strokeStyle) => {
    drawing.strokeStyle = strokeStyle;
    drawing.lineWidth = lineWidth;
    drawing.beginPath();
    drawing.moveTo(ratio, ratio);
    drawing.lineTo(ratio + x, ratio + y);
    drawing.stroke();
  };
  if (value3 === "square") {
    proportionsHelper1(drawing, value, "#1b2a2e");
    drawing.fillStyle = "#c8e6b0";
    drawing.fillRect(ratio - .0165, ratio - .0095, .033, .019);
    accessoriesHelper13(drawing, value4, "24:7", ratio, ratio + 2e-4, .0112, .03, "#17301f");
    drawing.fillStyle = value5;
    drawing.fillRect(ratio - .0165, ratio + .0125, .033, .0024);
  } else {
    const value6 = value3 === "west" ? "#1fbdb4" : value3 === "diver" ? "#12324f" : "#201c2b";
    const text = "#fff6e4";
    proportionsHelper1(drawing, value, value6);
    drawing.strokeStyle = shadeColor(value6, 1.4);
    drawing.lineWidth = .0012;
    drawing.beginPath();
    drawing.arc(ratio, ratio, .0205, 0, accessoriesValue6);
    drawing.stroke();
    drawing.fillStyle = text;
    for (let index = 0; index < 12; index++) {
      drawing.save();
      drawing.translate(ratio, ratio);
      drawing.rotate(index * accessoriesValue6 / 12);
      drawing.fillRect(-9e-4, -.0198, index % 3 ? .0016 : .0026, index % 3 ? .003 : .0052);
      drawing.restore();
    }
    drawing.lineCap = "round";
    apply(.0085, -.0062, .003, text);
    apply(-.0045, -.0148, .0022, text);
    apply(.012, .0095, .001, value5);
    drawing.fillStyle = value5;
    drawing.beginPath();
    drawing.arc(ratio, ratio, .0019, 0, accessoriesValue6);
    drawing.fill();
  }
  drawing.fillStyle = "rgba(255,255,255,.3)";
  drawing.beginPath();
  proportionsHelper24([[ratio - .019, ratio + .004], [ratio + .004, ratio - .019], [ratio + .011, ratio - .016], [ratio - .016, ratio + .011]], true)(drawing);
  drawing.fill();
}
const accessoriesSettings5 = {
  rubber: .0098,
  beads: .0092,
  wood: .0125,
  cord: .0064,
  weave: .0092,
  ticket: .0125,
  cuff: .0145,
  ward: .0145
};
function accessoriesHelper27(value, value2, side, value3, value4) {
  const {
    t: value5,
    h: value6
  } = value;
  const {
    g: value52,
    detail
  } = value5;
  const value7 = accessoriesHelper12(value2, 1.3);
  const value8 = value52.begin();
  const cols = value5.n(12, 9);
  let result = .004;
  value3.forEach((item, index) => {
    const value9 = value4 - (result + accessoriesSettings5[item] / 2) * value6;
    const value10 = (index % 2 ? 1 : -1) * .0012 * value6;
    const value11 = index % 2 ? value7 : value2.color;
    const value12 = index % 2 ? value2.color : value7;
    const apply = value19 => value9 + value10 * Math.sin(value19 + index);
    const value13 = accessoriesSettings5[item] * .46 * value6;
    result += accessoriesSettings5[item];
    const apply2 = (length, second) => Array.from({
      length
    }, (first, second2) => {
      const value19 = second2 / length * accessoriesValue6;
      return value.p(apply(value19), value19, second);
    });
    const apply3 = (value19, value20, value21, dens, paint) => {
      value5.dye(value21, .15, .5, .6, item === "weave" ? proportionsSettings2.cotton : proportionsSettings2.rubber);
      value.tube({
        side,
        rows: value5.n(2, 3),
        cols,
        H: value13 * 2.4,
        dens,
        paint,
        at: (x, y, z) => {
          const value22 = Math.PI * x;
          const cosine = Math.cos(value22);
          z[0] = apply(y) + Math.sign(cosine) * Math.abs(cosine) ** (2 / value20) * value13;
          z[1] = value19 * value6 * Math.max(0, Math.sin(value22)) ** (2 / value20);
        }
      });
    };
    if (item === "rubber") {
      apply3(.0042, 3, value11, 700, (x, y, z, callback) => {
        proportionsHelper1(x, y, value11);
        accessoriesHelper13(x, side, index % 2 ? "NO SEATS" : "LAST TRAIN", callback(accessoriesValue3 * .8), y.h * .5, y.h * .42, y.w * .4, accessoriesHelper15(value11, .45, 1.7));
        featuresHelper47(x, y, .2, .2, .36);
      });
    } else if (item === "weave") {
      apply3(.0026, 4, value11, 900, (x, y, drawing) => {
        proportionsHelper1(x, y, value11);
        const rounded = Math.round(y.w / .0075);
        const ratio = y.w / rounded;
        for (let index3 = 0; index3 < rounded; index3++) {
          x.fillStyle = index3 % 3 === 1 ? "#ffffff" : index3 % 3 ? value12 : shadeColor(value11, .7);
          x.beginPath();
          proportionsHelper24([[index3 * ratio, 0], [(index3 + .5) * ratio, 0], [(index3 + 1) * ratio, y.h / 2], [(index3 + .5) * ratio, y.h], [index3 * ratio, y.h], [(index3 + .5) * ratio, y.h / 2]], true)(x);
          x.fill();
          drawing.fillStyle = proportionsHelper23(.7);
          drawing.fillRect(index3 * ratio, 0, ratio * .5, y.h);
        }
        featuresHelper47(x, y, .16);
      });
      const value14 = value.p(value9, .95, .003 * value6);
      value5.dye(value11, 0, .3, .4, proportionsSettings2.cotton);
      value52.sweep([featuresHelper21(value14, [-.002 * value6, .001 * value6, 0]), featuresHelper21(value14, [.0018 * value6, 0, 0])], () => [.0034 * value6, .0034 * value6], value5.n(5, 5), {
        up: [0, 1, 0],
        round: true
      });
      for (const item2 of [-1, 1]) {
        value52.sweep(skeletonHelper8([value14, featuresHelper21(value14, [.003 * value6, -.007 * value6, item2 * .003 * value6]), featuresHelper21(value14, [.002 * value6, -.018 * value6, item2 * .0055 * value6])], value5.n(3, 3)), value19 => [.0013 * value6 * (1 + .5 * proportionsHelper7(value19, .86, .1)), .0013 * value6], 4, {
          up: [1, 0, 0]
        });
      }
    } else if (item === "cord") {
      value5.dye(value11, .05, .4, .5, proportionsSettings2.rib);
      const items = apply2(value5.n(16, 10), .0022 * value6);
      const rect = value5.atlas.rect(.012, .2, 900, (first, second) => {
        proportionsHelper1(first, second, value11);
        for (let index3 = -2; index3 < 32; index3++) {
          first.fillStyle = index3 % 2 ? shadeColor(value11, .62) : value12;
          first.beginPath();
          proportionsHelper24([[0, index3 * .0066], [second.w, index3 * .0066 + .006], [second.w, index3 * .0066 + .008], [0, index3 * .0066 + .002]], true)(first);
          first.fill();
        }
      });
      featuresHelper43(value52, items, items.map(item4 => [item4[0], 0, item4[2]]), value5.n(3, 4), (x, y, z) => {
        z[0] = Math.cos(y * accessoriesValue6) * .0028 * value6;
        z[1] = Math.sin(y * accessoriesValue6) * .0028 * value6;
      }, {
        closed: true,
        skin: {
          rect,
          uv: (x, y, z) => {
            z[0] = .006 + .0055 * Math.cos(y * accessoriesValue6);
            z[1] = .2 * proportionsHelper3(x, .005, .995);
          }
        }
      });
    } else if (item === "beads" || item === "wood") {
      const matches = item === "wood";
      const value15 = (matches ? .0056 : .0042) * value6;
      const values = accessoriesHelper28(apply2(24, value15 * .86));
      const maxValue = Math.max(6, Math.round(values.length / (value15 * 1.96)));
      if (detail < 2) {
        value5.dye(value11, .3, .6, .6, proportionsSettings2.plain);
        value52.sweep(apply2(cols, value15 * .8), (first, second) => [value15 * (second % 2 ? 1 : .72), value15 * (second % 2 ? 1 : .72)], 4, {
          closed: true,
          up: [0, 1, 0]
        });
      } else {
        for (let index2 = 0; index2 < maxValue; index2++) {
          const [value16, up] = values.point((index2 + .5) / maxValue);
          const value17 = (matches ? 1.02 : index2 % 6 === 2 ? 1.16 : 1) * value15;
          value5.dye(matches ? index2 % 4 === 1 ? shadeColor(value2.color, .6) : value2.color : index2 % 5 === 3 ? "#ffffff" : index2 % 5 === 1 ? value12 : value11, matches ? .25 : .45, .75, .45, proportionsSettings2.plain);
          value52.sweep([featuresHelper21(value16, [0, value17 * .24, 0]), featuresHelper21(value16, [0, -value17 * .24, 0])], () => [value17 * .98, value17 * .98], detail > 2 ? 7 : 5, {
            up,
            round: true
          });
        }
      }
    } else if (item === "cuff") {
      value5.dye("#d98a4e", .92, .86, .7, proportionsSettings2.metal);
      const value18 = value5.n(12, 8);
      const items2 = Array.from({
        length: value18 + 1
      }, (first, second) => {
        const value19 = proportionsHelper5(-.95, accessoriesValue6 - 1.75, second / value18);
        return value.p(apply(value19), value19, .0024 * value6);
      });
      featuresHelper43(value52, items2, items2.map(item4 => [item4[0], 0, item4[2]]), value5.n(3, 5), (x, y, z) => {
        const cosine = Math.cos(y * accessoriesValue6);
        featuresHelper44(value13 * (1 - .3 * proportionsHelper7(x, 0, .05) - .3 * proportionsHelper7(x, 1, .05)), .0017 * value6 * (1 + .8 * cosine * cosine), 3)(y, z);
      });
      for (const item3 of [items2[0], items2[value18]]) {
        value52.sweep([featuresHelper21(item3, [0, value13 * .5, 0]), featuresHelper21(item3, [0, -value13 * .5, 0])], () => [.0034 * value6, .0034 * value6], value5.n(5, 5), {
          up: [1, 0, 0],
          round: true
        });
      }
    } else {
      apply3(.0022, 5, "#fbfaf4", 1e3, (drawing, y, z, callback) => {
        const value19 = callback(accessoriesValue3 * .75);
        const matches2 = item === "ticket";
        const value20 = matches2 ? "#3d4887" : "#2b3a55";
        const value21 = callback(accessoriesValue4 + .4);
        const apply4 = value23 => {
          value23.moveTo(value21 + .0042, y.h / 2);
          value23.arc(value21, y.h / 2, .0042, 0, accessoriesValue6);
        };
        proportionsHelper1(drawing, y, matches2 ? "#fff3c9" : "#f7fbff");
        featuresHelper47(drawing, y, .12, .2, .3);
        drawing.fillStyle = value20;
        for (let index3 = 0, index4 = value19 - .022; index3 < 15; index3++) {
          const value22 = 6e-4 + index3 * 7 % 5 * 3e-4;
          drawing.fillRect(index4, y.h * .24, value22, y.h * .52);
          index4 += value22 + 8e-4;
        }
        drawing.fillRect(value19 + .003, y.h * .62, .022, y.h * .06);
        drawing.fillRect(value19 + .003, y.h * .72, .015, y.h * .06);
        accessoriesHelper13(drawing, side, matches2 ? "DAY PASS" : "WARD 9", value19 + .014, y.h * .4, y.h * .26, .026, value20);
        drawing.fillStyle = matches2 ? "#e23b5a" : "#7fc4ff";
        drawing.beginPath();
        apply4(drawing);
        drawing.fill();
        proportionsHelper28(z, y, apply4, 1.5);
      });
    }
  });
  value.wear(value8, side);
}
function accessoriesHelper28(values) {
  const length = values.length;
  const items = [0];
  for (let index = 0; index < length; index++) {
    const value = values[index];
    const value2 = values[(index + 1) % length];
    items.push(items[index] + Math.hypot(value[0] - value2[0], value[1] - value2[1], value[2] - value2[2]));
  }
  return {
    length: items[length],
    point: value3 => {
      let result = 0;
      for (; result < length - 1 && items[result + 1] < value3 * items[length];) {
        result++;
      }
      const ratio = (value3 * items[length] - items[result]) / (items[result + 1] - items[result]);
      const value4 = values[result];
      const value5 = values[(result + 1) % length];
      const items2 = [proportionsHelper5(value4[0], value5[0], ratio), proportionsHelper5(value4[1], value5[1], ratio), proportionsHelper5(value4[2], value5[2], ratio)];
      return [items2, [items2[0], 0, items2[2]]];
    }
  };
}
function accessoriesHelper29(x, y, z, w) {
  const {
    b: value,
    g: value2
  } = x;
  const value3 = value.h;
  const thigh = value.d.thigh;
  const shin = value.d.shin;
  const matches = w.look.bottom.type === "tights_shorts";
  const accessoriesController1 = new AccessoriesController1(x, true, () => matches ? .0028 * value3 : 0);
  const {
    crew,
    id
  } = w;
  if (matches || z.leg < thigh * 1.4) {
    accessoriesHelper10(undefined, y.legsleeve_l, y.legsleeve_r, (first, side) => {
      const value4 = accessoriesHelper12(first);
      const value5 = matches ? Math.max(thigh * .6, z.hem - .02 * value3) : Math.min(thigh * .72, z.leg);
      const minValue = Math.min(thigh + shin * .94, clothingHelper51(x, w.look.shoes, z.hem) + clothingLimit11 * value3);
      const value6 = value2.begin();
      const value7 = featuresHelper57(id, 6);
      const value8 = .029 * value3;
      const value9 = .036 * value3;
      const edge = accessoriesHelper8(6, 0, .12);
      const value10 = shadeColor(first.color, .6);
      x.dye(first.color, .12, .45, .8, proportionsSettings2.satin);
      accessoriesController1.tube({
        side,
        rows: x.n(9, 6),
        H: minValue - value5,
        dens: 460,
        worn: [value5, minValue],
        edge: .0022,
        at: (x2, y2, z2) => {
          z2[0] = proportionsHelper5(minValue, value5, x2);
          z2[1] = value3 * (.0025 + 9e-4 * proportionsHelper6(minValue - .014 * value3, minValue - .01 * value3, z2[0]) - .0012 * proportionsHelper7(z2[0], thigh + .004 * value3, .04 * value3) * Math.max(0, -Math.cos(y2)) * (.5 + .5 * Math.sin(z2[0] / value3 * 380 + value7)));
        },
        paint: (x2, y2, z2, callback) => {
          const apply = value11 => value11 - value5;
          const apply2 = value11 => {
            value11.moveTo(0, 0);
            value11.bezierCurveTo(.01, y2.h * .3, -.012, y2.h * .65, 0, y2.h);
          };
          proportionsHelper1(x2, y2, first.color);
          accessoriesHelper21(x2, z2, y2, accessoriesHelper11(first), callback(accessoriesValue3 - .35), apply(thigh + .05 * value3), apply(minValue - .022 * value3), apply(thigh + shin * .42), value4, first.color);
          accessoriesHelper9(x2, callback(accessoriesLimit1), apply(thigh), value8, value9, edge);
          for (const item of [accessoriesValue5 + .35, accessoriesValue4 - .5]) {
            accessoriesHelper18(x2, z2, callback(item), apply2, value10);
          }
          for (const [item2, item3, item4] of [[-1, -.02, .03], [1, -.004, .034], [-1, .014, .03]]) {
            featuresHelper46(x2, z2, callback(accessoriesValue4) + item2 * .003, apply(thigh + item3 * value3), callback(accessoriesValue4) + item2 * item4, apply(thigh + item3 * 1.6 * value3), .006, value10, -1.4);
          }
          accessoriesHelper19(x2, z2, y2, value4, .017);
        }
      });
      x.dye(value4, .05, .4, .6, proportionsSettings2.rubber);
      accessoriesController1.pad({
        s: thigh,
        a: accessoriesLimit1,
        w: value8,
        d: value9,
        edge,
        lift: .0064 * value3,
        dome: .002 * value3,
        base: .0015 * value3,
        dens: 760,
        paint: (x2, y2, z2) => accessoriesHelper20(x2, y2, z2, value4, first.color, .0185, crew)
      });
      accessoriesController1.wear(value6, side);
    });
  }
  accessoriesHelper10(y.knees, y.knee_l, y.knee_r, (first, side) => {
    const value4 = accessoriesHelper12(first, .62);
    const value5 = shadeColor(value4, .82);
    const value6 = thigh - .062 * value3;
    const value7 = thigh + .058 * value3;
    const value8 = value2.begin();
    const value9 = .0325 * value3;
    const value10 = .0385 * value3;
    const edge = accessoriesHelper8(6, Math.PI / 6, .3);
    const value11 = shadeColor(first.color, .6);
    x.dye(first.color, 0, .3, .8, proportionsSettings2.rib);
    accessoriesController1.tube({
      side,
      rows: x.n(7, 6),
      H: value7 - value6,
      dens: 520,
      worn: [value6, value7],
      at: (x2, y2, z2) => {
        z2[0] = proportionsHelper5(value7, value6, x2);
        z2[1] = value3 * (accessoriesHelper17(x2, .0038, .0026) + .0024 * Math.max(0, Math.cos(y2)) ** 2 * proportionsHelper7(x2, .5, .24));
      },
      paint: (drawing, y2, z2, callback) => {
        proportionsHelper1(drawing, y2, first.color);
        featuresHelper48(drawing, z2, y2, .0068, .9, shadeColor(first.color, .7));
        accessoriesHelper9(drawing, callback(accessoriesLimit1), y2.h * .5, value9, value10, edge, .6);
        for (const item2 of [.1, .9]) {
          drawing.fillStyle = value4;
          drawing.fillRect(-.01, y2.h * item2 - .004, y2.w + .02, .008);
        }
        for (const [item3, item4] of [[-1, -.014], [1, .002], [-1, .018]]) {
          featuresHelper46(drawing, z2, callback(accessoriesValue4) + item3 * .002, y2.h / 2 + item4 * value3, callback(accessoriesValue4) + item3 * .03, y2.h / 2 + item4 * 1.5 * value3, .006, value11, -1.6);
        }
        featuresHelper47(drawing, y2, .06);
      }
    });
    x.dye(value5, .05, .4, .6, proportionsSettings2.nylon);
    for (const item of [-.024, .026]) {
      accessoriesController1.ribbon([[thigh + item * .7 * value3, .75], [thigh + item * value3, accessoriesValue3], [thigh + item * 1.25 * value3, accessoriesValue4], [thigh + item * value3, accessoriesValue4 + accessoriesValue3], [thigh + item * .7 * value3, accessoriesValue6 - .75]], .0062 * value3, .0022 * value3, {
        cols: x.n(12, 8),
        base: .0036 * value3,
        dens: 560,
        paint: (drawing, y2, z2) => {
          const value12 = y2.w * .2;
          proportionsHelper1(drawing, y2, value5);
          for (const item2 of [.16, .84]) {
            proportionsHelper30(drawing, z2, proportionsHelper24([[0, y2.h * item2], [y2.w, y2.h * item2]]), accessoriesHelper15(value5, .6));
          }
          featuresHelper47(drawing, y2, .16, .24, .4);
          drawing.fillStyle = first.color;
          drawing.fillRect(value12, 0, .018, y2.h);
          proportionsHelper28(z2, y2, value13 => {
            value13.rect(value12, 0, .018, y2.h);
          }, 1.4);
          drawing.fillStyle = value11;
          for (let index = 0; index < 4; index++) {
            drawing.fillRect(value12 + .003 + index * .0036, y2.h * .24, .0014, y2.h * .52);
          }
        }
      });
    }
    x.dye(value4, .22, .6, .8, proportionsSettings2.rubber);
    accessoriesController1.pad({
      s: thigh,
      a: accessoriesLimit1,
      w: value9,
      d: value10,
      edge,
      lift: .0125 * value3,
      dome: .0045 * value3,
      base: .003 * value3,
      dens: 820,
      paint: (x2, y2, z2) => {
        const ratio = y2.w / 2;
        const ratio2 = y2.h / 2;
        const value12 = shadeColor(value4, colorBrightness(value4) > .25 ? .62 : 1.5);
        const callback = featuresHelper56(crew, ratio, ratio2, .0115);
        const value13 = proportionsHelper24(Array.from({
          length: 36
        }, (first2, second) => {
          const value14 = second / 36 * accessoriesValue6;
          const value15 = edge(value14) * .8;
          return [ratio + Math.cos(value14) * value15 * value9, ratio2 - Math.sin(value14) * value15 * value10];
        }), true);
        const apply = callback2 => {
          x2.strokeStyle = value12;
          z2.strokeStyle = proportionsHelper23(-1.8);
          for (const item5 of [x2, z2]) {
            item5.lineWidth = .0024;
            item5.lineCap = "round";
            item5.beginPath();
            callback2(item5);
            item5.stroke();
          }
        };
        proportionsHelper1(x2, y2, value4);
        apply(value13);
        for (const item2 of [-1, 1]) {
          for (const item3 of [.36, .55]) {
            apply(proportionsHelper25([[ratio - value9 * .5, ratio2 + item2 * item3 * value10], [ratio, ratio2 + item2 * (item3 + .1) * value10], [ratio + value9 * .5, ratio2 + item2 * item3 * value10]]));
          }
        }
        x2.fillStyle = first.color;
        x2.beginPath();
        callback(x2);
        x2.fill("evenodd");
        proportionsHelper28(z2, y2, callback, 1);
        x2.fillStyle = shadeColor(value4, .4);
        for (const item4 of [-1, 1]) {
          x2.beginPath();
          x2.arc(ratio + item4 * value9 * .88, ratio2, .0022, 0, accessoriesValue6);
          x2.fill();
        }
      }
    });
    accessoriesController1.wear(value8, side);
  });
}
const accessoriesValue7 = Math.PI * 2;
const accessoriesText3 = "#e0a860";
const accessoriesText4 = "#2b2733";
const accessoriesText5 = "#fff6e2";
const accessoriesText6 = "#8a5230";
const accessoriesHelper30 = (value, value2, value3, value4, value5, value6) => Array.from({
  length: value6 + 1
}, (first, second) => {
  const value7 = proportionsHelper5(value4, value5, second / value6);
  return [value + Math.cos(value7) * value3, value2 + Math.sin(value7) * value3];
});
const accessoriesHelper31 = (x, y, z) => [[x - z, -y], [x, z - y], [x, y - z], [x - z, y], [z - x, y], [-x, y - z], [-x, z - y], [z - x, -y]];
const accessoriesHelper32 = (x, y, z) => [...accessoriesHelper30(0, 0, x, -1.2, Math.PI + 1.2, z), [-x * .34, -y], [0, -y - x * .3], [x * .34, -y], [x * .34, -y * .94], [x * 1.05, -y * .94], [x * 1.05, -y * .8], [x * .34, -y * .8], [x * .34, -y * .72], [x * .85, -y * .72], [x * .85, -y * .6], [x * .34, -y * .6]];
// Pair each carry recipe with its hem angle in radians, length in scaled centimeters and optional strap and spring overrides.
const carryMountsByType = {
  keys: {
    an: -.86,
    len: 11
  },
  spanner: {
    an: -.88,
    len: 19,
    stiff: 42
  },
  counter: {
    an: -.86,
    len: 8
  },
  carabiner: {
    an: -.88,
    len: 15
  },
  float: {
    an: -.86,
    len: 12,
    strap: "#fff2d6"
  },
  chalk: {
    an: -2.3,
    len: 13,
    stiff: 80
  },
  joystick: {
    an: -.86,
    len: 9
  },
  postbag: {
    an: -.92,
    len: 13,
    stiff: 80,
    strap: "#224a84"
  },
  mallets: {
    an: -2.1,
    len: 26,
    stiff: 34,
    strap: "#224a84",
    near: .88,
    slack: .4
  },
  tickets: {
    an: -.86,
    len: 19,
    stiff: 40,
    parts: 3
  },
  notebook: {
    an: -.86,
    len: 12,
    stiff: 60
  },
  spoon: {
    an: -.86,
    len: 24,
    stiff: 46
  },
  mug: {
    an: -.86,
    len: 11,
    strap: "#ffb52e",
    near: .93
  },
  shears: {
    an: -.92,
    len: 15,
    stiff: 80,
    strap: accessoriesText6
  },
  tag: {
    an: -.84,
    len: 13,
    stiff: 40,
    strap: "#ffc320"
  },
  lamp: {
    an: -.86,
    len: 11
  }
};
const accessoriesHelper33 = (drawing, value, value2, value3, value4, value5, fill) => {
  drawing.save();
  drawing.translate(value2, value3);
  drawing.scale(1, -1);
  proportionsHelper2(drawing, value, 0, 0, value4, value5, {
    fill
  });
  drawing.restore();
};
const accessoriesHelper34 = (drawing, value, value2, value3, value4) => {
  drawing.save();
  drawing.translate(value2, value3);
  drawing.scale(1, -1);
  drawing.beginPath();
  featuresHelper56(value, 0, 0, value4)(drawing);
  drawing.fill("evenodd");
  drawing.restore();
};
// Convert recipe centimeters to meters at the athlete's height relative to 1.93 m and apply the item scale to both shapes and atlas patches.
class AccessoryPropBuilder {
  constructor(outfit, scale = 1) {
    this.t = outfit;
    this.cm = .01 * (outfit.b.h / 1.93) * scale;
  }
  cm;
  v(x, y, z = 0) {
    const {
      cm
    } = this;
    return [x * cm, y * cm, z * cm];
  }
  steel(ink = .7) {
    this.t.dye("#dfe6ee", .92, .88, ink, proportionsSettings2.metal);
  }
  gloss(color, ink = .8) {
    this.t.dye(color, .35, .8, ink, proportionsSettings2.plain);
  }
  cloth(color, ink = .8) {
    this.t.dye(color, 0, .3, ink, proportionsSettings2.denim);
  }
  drawn(width, height, background, paint) {
    const {
      cm
    } = this;
    return drawing => {
      drawing.save();
      drawing.translate(0, height * cm);
      drawing.scale(cm, -cm);
      drawing.fillStyle = background;
      drawing.fillRect(-1, -1, width + 2, height + 2);
      paint(drawing);
      drawing.restore();
    };
  }
  face(width, height, background, paint) {
    const {
      cm,
      t: outfit
    } = this;
    return outfit.atlas.rect(width * cm, height * cm, outfit.detail > 1 ? 1300 : 700, this.drawn(width, height, background, paint));
  }
  lay(range, patch, originX, originY) {
    const {
      cm
    } = this;
    this.t.g.map(range, patch, (item29, index16, item30, item31, item32) => {
      item32[0] = index16 - originX * cm;
      item32[1] = item30 - originY * cm;
    });
  }
  tube(path, radiusAt, sides = 5, roundCaps = true) {
    return this.t.g.sweep(path, value4 => {
      const value5 = radiusAt(value4) * this.cm;
      return [value5, value5];
    }, this.t.n(sides, 4), {
      up: [0, 0, 1],
      round: roundCaps
    });
  }
  lathe(x, y, z, profile, sides = 8, aspect = 1) {
    return this.t.g.sweep(profile.map(([item29]) => this.v(x, y - item29, z)), (first, second) => {
      const value4 = Math.max(profile[second][1], 1e-5) * this.cm;
      return [value4, value4 * aspect];
    }, this.t.n(sides, 6), {
      up: [0, 0, 1]
    });
  }
  orb(x, y, z, radius, startAngle = 0, endAngle = Math.PI, sides = 8) {
    const rows = this.t.n(4, 3);
    return this.lathe(x, y, z, Array.from({
      length: rows + 1
    }, (first, second) => {
      const value4 = proportionsHelper5(startAngle, endAngle, second / rows);
      return [-Math.cos(value4) * radius, Math.sin(value4) * radius];
    }), sides);
  }
  slab(x, y, z, outline, halfDepth, patch, rotation = 0, bevel = halfDepth * .7) {
    const {
      cm
    } = this;
    return featuresHelper58(this.t.g, this.v(x, y, z), [Math.cos(rotation), Math.sin(rotation), 0], [-Math.sin(rotation), Math.cos(rotation), 0], outline.map(([item29, item30]) => [item29 * cm, item30 * cm]), halfDepth * cm, bevel * cm, patch);
  }
  loop(path, radius, sides = 4, up = [0, 0, 1]) {
    const tubeRadius = radius * this.cm;
    return this.t.g.sweep(path, () => [tubeRadius, tubeRadius], this.t.n(sides, 4), {
      closed: true,
      up
    });
  }
  ring(x, y, z, radius, wireRadius, stretch = 1, yaw = 0) {
    const segments = this.t.n(9, 7);
    this.loop(Array.from({
      length: segments
    }, (first, second) => {
      const value4 = second / segments * accessoriesValue7;
      const value5 = Math.cos(value4) * radius;
      return this.v(x + value5 * Math.cos(yaw), y + Math.sin(value4) * radius * stretch, z + value5 * Math.sin(yaw));
    }), wireRadius, 3);
  }
  key(x, y, z, bowRadius, length, rotation, color) {
    const {
      t: outfit,
      cm
    } = this;
    outfit.dye(color, .9, .86, .7, proportionsSettings2.metal);
    this.slab(x, y, z, accessoriesHelper32(bowRadius, length, outfit.n(7, 5)), .16, undefined, rotation);
    outfit.dye(accessoriesText4, 0, .2, 0);
    outfit.g.disc(this.v(x - Math.sin(rotation) * bowRadius * .25, y + Math.cos(rotation) * bowRadius * .25, z + .18), [0, 0, 1], bowRadius * .36 * cm, bowRadius * .36 * cm, outfit.n(5, 5));
  }
  dot(x, y, z, radiusX, radiusY, color, sides = 6, normal = [0, 0, 1]) {
    this.t.dye(color, .1, .5, 0);
    this.t.g.disc(this.v(x, y, z), normal, radiusX * this.cm, radiusY * this.cm, this.t.n(sides, 6));
  }
}
// Build 16 local prop shapes by saved carry key, including the postbag used at the hem or on Ladeira's back.
const carryRecipesByType = {
  keys: value => {
    value.steel();
    value.ring(0, -2, .6, 1.9, .2);
    value.key(.7, -3.9, .9, 1.35, 6.6, .34, "#ffc94a");
    value.key(-.4, -4.1, 1.35, 1.25, 5.6, -.12, "#dfe6ee");
    value.key(-1.4, -3.6, .5, 1.45, 7, -.52, "#b9743a");
    value.gloss("#ff6426");
    value.slab(2.1, -2.9, 1.3, accessoriesHelper30(0, 0, 1.9, 0, accessoriesValue7 * .93, value.t.n(9, 7)), .2, value.face(3.8, 3.8, "#ff6426", value2 => {
      value2.strokeStyle = accessoriesText5;
      value2.lineWidth = .28;
      value2.beginPath();
      value2.arc(1.9, 1.9, 1.45, 0, accessoriesValue7);
      value2.stroke();
      accessoriesHelper33(value2, "9", 1.9, 1.9, 1.7, 2, accessoriesText5);
    }));
  },
  spanner: value => {
    const value2 = value.t.n(5, 4);
    const value3 = -6.8;
    value.steel(1);
    value.slab(0, -8, .7, [...accessoriesHelper30(0, 6.6, 1.95, -1.1, Math.PI + 1.1, value.t.n(8, 6)), [-.95, 4.4], [-1.05, -4.2], ...accessoriesHelper30(0, value3, 2.7, 2.2, 4.25, value2), [-1.1, value3 - 1.4], [-.95, value3 + .2], [.2, value3 + .8], [1.2, value3 - .1], [1.25, value3 - 1.9], ...accessoriesHelper30(0, value3, 2.7, 5.35, 6.9, value2), [1.05, -4.2], [.95, 4.4]], .42, value.face(7, 22, "#dfe6ee", drawing => {
      drawing.fillStyle = shadeColor("#dfe6ee", .78);
      drawing.fillRect(2.95, 7.4, 1.1, 7.4);
      drawing.fillStyle = accessoriesText4;
      drawing.beginPath();
      drawing.arc(3.5, 17.6, .95, 0, accessoriesValue7);
      drawing.fill();
      drawing.fillStyle = "#ff6426";
      drawing.fillRect(2, 12.6, 3, 1.3);
      drawing.fillStyle = "#ffffff";
      drawing.fillRect(2.6, 7.4, .22, 7.4);
    }), 0, .16);
  },
  counter: value => {
    value.steel();
    value.ring(0, -.9, .9, .95, .16);
    value.lathe(1.55, -1.1, .95, [[-.2, 0], [-.2, .62], [.5, .62], [1, .4]], 5);
    value.slab(0, -4.7, .95, accessoriesHelper30(0, 0, 3, 0, accessoriesValue7 * .94, value.t.n(12, 9)), .8, value.face(6, 6, "#dfe6ee", drawing => {
      drawing.strokeStyle = shadeColor("#dfe6ee", .6);
      drawing.lineWidth = .2;
      drawing.beginPath();
      drawing.arc(3, 3, 2.35, 0, accessoriesValue7);
      drawing.stroke();
      drawing.fillStyle = accessoriesText4;
      drawing.fillRect(.9, 2.45, 4.2, 1.75);
      for (let index = 0; index < 4; index++) {
        drawing.fillStyle = accessoriesText5;
        drawing.fillRect(1.04 + index, 2.6, .9, 1.45);
        accessoriesHelper33(drawing, "1114"[index], 1.49 + index, 3.33, 1.1, .8, accessoriesText4);
      }
      drawing.fillStyle = "#ee4f16";
      drawing.fillRect(1.6, 1.2, 2.8, .55);
    }), 0, .3);
    value.gloss("#ee4f16");
    value.orb(-1.7, -1.3, .95, .85, 0, Math.PI, 6);
  },
  carabiner: value => {
    const {
      t: value2
    } = value;
    value2.dye("#2edcb6", .8, .86, .9, proportionsSettings2.metal);
    value.loop(skeletonHelper8([value.v(-1.7, -.9, .6), value.v(.4, -.3, .6), value.v(2.1, -1.5, .6), value.v(1.9, -4.4, .6), value.v(1.2, -7.6, .6), value.v(-.2, -8.4, .6), value.v(-1.5, -7.6, .6), value.v(-1.9, -4.4, .6)], value2.n(16, 11), true), .42);
    value.steel(.5);
    value.tube([value.v(-1.95, -3.2, .6), value.v(-1.8, -6.2, .6)], () => .5, 4);
    for (const [item, item2, item3, item4] of [[-1.2, 8.4, "#ff62a8", .9], [1.1, 7, "#f5f1ff", 1.2]]) {
      value2.dye(item3, 0, .3, .7, proportionsSettings2.rib);
      value.loop(skeletonHelper8([value.v(0, -7.7, item4), value.v(item + 1.5, -10, item4 + .3), value.v(item + 1.1, -7.7 - item2, item4), value.v(item - 1.1, -7.8 - item2, item4), value.v(item - 1.6, -10, item4 - .3)], value2.n(12, 9), true), .36);
    }
  },
  float: value => {
    value.t.dye("#fff2d6", 0, .3, .6, proportionsSettings2.rib);
    value.tube([value.v(0, 0, 1), value.v(0, -3, 2.2)], () => .28, 4);
    for (const [item, item2, item3, item4] of [["#ff9a1f", 2.8, 0, 1.3], ["#fff8ea", 2.83, 1.3, 1.9], ["#ff9a1f", 2.8, 1.9, Math.PI]]) {
      value.gloss(item, 1);
      value.orb(0, -5.4, 2.7, item2, item3, item4);
    }
    value.steel();
    value.ring(.4, -8.7, 2.4, .9, .14);
    value.key(.7, -10, 2.5, 1.35, 5, .22, "#dfe6ee");
    value.gloss("#1f70e4");
    value.slab(.7, -9.9, 2.5, accessoriesHelper30(0, 0, 1.5, 0, accessoriesValue7 * .92, value.t.n(7, 6)), .32, undefined, .22);
  },
  chalk: value => {
    const {
      t: value2,
      cm
    } = value;
    const length = value2.n(10, 8);
    value.cloth("#ff6350", 1);
    value.lay(value.lathe(0, -1.2, 4.4, [[0, 3.9], [1.6, 4.35], [6, 4.5], [9.4, 4.4], [10.8, 3.7], [11.2, 0]], 10), value.face(11, 14, "#ff6350", drawing => {
      drawing.fillStyle = "#ffc53d";
      drawing.fillRect(-1, 9.6, 13, 1.5);
      drawing.fillStyle = "#1f4ea6";
      drawing.fillRect(-1, 2, 13, 1.6);
      drawing.fillStyle = "rgba(255,255,255,.86)";
      for (const [item, item2, item3, item4] of [[4.6, 6.6, 1.3, .9], [3.4, 8.4, .42, 2.2], [4.4, 8.9, .42, 2.4], [5.4, 8.8, .42, 2.3], [6.3, 8.1, .4, 2], [6.5, 6.4, .42, 1.5]]) {
        drawing.beginPath();
        drawing.ellipse(item, item2, item3, item3 * item4, (item - 5) * -.16, 0, accessoriesValue7);
        drawing.fill();
      }
    }), -5.5, -13.4);
    value2.dye("#ffffff", 0, .2, .9, proportionsSettings2.terry);
    value.loop(Array.from({
      length
    }, (first, second) => {
      const value3 = second / length * accessoriesValue7;
      return value.v(Math.cos(value3) * 3.9, -1.1 + .5 * Math.sin(value3), 4.4 + Math.sin(value3) * 3.9);
    }), .85, 4, [0, 1, 0]);
    value2.dye("#d5dcea", 0, .2, 0);
    value2.g.disc(value.v(0, -1.5, 4.4), [0, 1, 0], 3.7 * cm, 3.7 * cm, length, [0, 0, 1]);
  },
  joystick: value => {
    value.steel();
    value.ring(0, -.9, .8, .95, .16);
    value.tube([value.v(0, -1.7, 2), value.v(0, -4.8, 2.3)], () => .48, 5);
    value.gloss(accessoriesText4, .9);
    value.lathe(0, -3.3, 2.2, [[0, 0], [0, 1.9], [.5, 2.1], [.8, 0]], 9);
    value.gloss("#ff3b30", 1);
    value.orb(0, -6.9, 2.5, 2.5);
    value.dot(-.9, -6, 4.72, .5, .34, "#ffffff", 5, featuresHelper17([-.36, .36, .86]));
  },
  postbag: (first, second) => {
    const {
      t: first2,
      cm
    } = first;
    const value = first2.n(8, 8);
    const items = [0, 0, 1];
    for (const [item, item2, item3, item4, item5, item6] of [[1.1, -2.6, 1.2, -.13, "#ffb3cf", "#224a84"], [-.9, -3.1, 1.9, .1, accessoriesText5, "#f73c85"]]) {
      first2.dye(item5, 0, .3, .8);
      first.slab(item, item2, item3, accessoriesHelper31(4.5, 3.6, .2), .12, first.face(9, 7.2, item5, drawing => {
        for (let index = 0; index < 16; index++) {
          drawing.fillStyle = index % 2 ? "#e6262f" : "#1b9fe4";
          for (const item7 of [0, 6.72]) {
            drawing.beginPath();
            drawing.moveTo(index * .6, item7);
            drawing.lineTo(index * .6 + .4, item7);
            drawing.lineTo(index * .6 + .6, item7 + .48);
            drawing.lineTo(index * .6 + .2, item7 + .48);
            drawing.fill();
          }
        }
        drawing.fillStyle = item6;
        drawing.fillRect(6.6, 4.2, 1.6, 2);
        drawing.fillStyle = accessoriesText5;
        drawing.beginPath();
        drawing.arc(7.4, 5.2, .5, 0, accessoriesValue7);
        drawing.fill();
        drawing.fillStyle = accessoriesText4;
        for (const item8 of [5.4, 4.6]) {
          drawing.fillRect(1, item8, 3.4, .22);
        }
      }), item4);
    }
    const apply = (value2, value3, value4, strokeStyle, value5) => first.face(value2, value3, value4, value6 => {
      value6.strokeStyle = strokeStyle;
      value6.lineWidth = .16;
      value6.setLineDash([.6, .35]);
      value6.strokeRect(.6, .6, value2 - 1.2, value3 + 2);
      value6.setLineDash([]);
      if (value5) {
        value6.fillStyle = "#ffd21f";
        accessoriesHelper34(value6, second, value2 / 2, value3 * .5, 1.5);
      }
    });
    first.cloth("#ffd21f", 1);
    first.lay(featuresHelper43(first2.g, [first.v(0, -4.4, 1.9), first.v(0, -5.4, 1.9), first.v(0, -11.6, 2), first.v(0, -12.9, 1.8)], [items], value, (x, y, z) => {
      featuresHelper44((x > .9 ? 5.2 : 5.7) * cm, (x > .9 ? 1.3 : 1.8) * cm, 4)(y, z);
    }), apply(11.6, 9, "#ffd21f", "#a8780a", false), -5.8, -13.2);
    first.cloth("#224a84", 1);
    first.lay(featuresHelper43(first2.g, [first.v(0, -4.7, .9), first.v(0, -4.5, 2.6), first.v(0, -6, 4), first.v(0, -9.4, 4.05)], [[0, .5, 1]], value, (x, y, z) => {
      featuresHelper44(5.95 * cm, .24 * cm, 5)(y, z);
    }), apply(12, 5.6, "#224a84", "#7fa8e0", true), -6, -9.8);
  },
  mallets: value => {
    const {
      t: value2
    } = value;
    for (const [item, item2, item3, item4, item5] of [[-.6, 2.6, 1.3, "#ffd21f", 24], [1, -2.9, 3, "#fff6e0", 22.5]]) {
      const apply = (first, second = 0) => value.v(proportionsHelper5(item, item2, first), -.4 - (item5 - .4) * first, item3 - .6 + 2.2 * first + second);
      value2.dye(accessoriesText3, .2, .5, 1);
      value.tube([apply(0), apply(.5), apply(1)], value3 => proportionsHelper5(.72, .6, value3));
      value2.dye("#224a84", .05, .4, 0, proportionsSettings2.rib);
      value.tube([apply(.02), apply(.27)], () => .8, 5, "end");
      value2.dye(item4, 0, .2, 1, proportionsSettings2.terry);
      value.orb(item2 * 1.05, -item5 - 1, item3 + 1.7, 3.1);
      value2.dye("#f73c85", .05, .4, 0, proportionsSettings2.rib);
      value.lathe(item2, 1.3 - item5, item3 + 1.6, [[0, .7], [.2, 1.4], [1, 1.75], [1.3, 1.5]], 6);
    }
  },
  tickets: value => {
    const {
      t: value2,
      cm
    } = value;
    const value3 = 4;
    const value4 = 4.6;
    const value5 = value3 * value4;
    const value6 = value2.n(9, 6);
    const rect = value.face(4.4, value5, "#ffbd33", drawing => {
      for (let index = 0; index < value3; index++) {
        const value7 = index * value4;
        const value8 = index % 2 ? "#d94f22" : "#63379a";
        drawing.fillStyle = index % 2 ? "#fff0cc" : "#ffbd33";
        drawing.fillRect(-1, value7, 7, value4);
        drawing.strokeStyle = value8;
        drawing.lineWidth = .2;
        drawing.strokeRect(.55, value7 + .6, 3.3, value4 - 1.2);
        accessoriesHelper33(drawing, "ADMIT", 2.2, value7 + 2.95, .72, 2.8, value8);
        accessoriesHelper33(drawing, "ONE", 2.2, value7 + 1.65, 1.2, 2.6, value8);
        drawing.fillStyle = accessoriesText4;
        for (const item of [0, 4.4]) {
          drawing.beginPath();
          drawing.arc(item, value7, .42, 0, accessoriesValue7);
          drawing.fill();
        }
        for (let index2 = .7; index2 < 3.9; index2 += .5) {
          drawing.fillRect(index2, value7 - .07, .24, .14);
        }
      }
    });
    value2.dye("#ffbd33", .05, .4, .9);
    featuresHelper43(value2.g, Array.from({
      length: value6 + 1
    }, (first, second) => {
      const ratio = second / value6;
      return value.v(Math.sin(ratio * 2.6) * 1.1, .6 - value5 * .98 * ratio, .5 + 1.5 * Math.sin(ratio * 5.2) ** 2 + .6 * ratio);
    }), [[0, 0, 1]], value2.n(4, 5), (x, y, z) => {
      featuresHelper44(2.2 * cm, .09 * cm, 7)(y, z);
    }, {
      skin: {
        rect,
        uv: (x, y, z) => {
          z[0] = (2.2 + 2.15 * Math.cos(y * accessoriesValue7)) * cm;
          z[1] = value5 * cm * (1 - proportionsHelper5(.004, .996, x));
        }
      }
    });
  },
  notebook: value => {
    const value2 = value.t.detail > 0 ? 5 : 3;
    value.t.dye("#fffaf0", 0, .3, .8);
    value.slab(.12, -6.6, 1, accessoriesHelper31(3.7, 4.9, .5), .62, undefined, 0, .1);
    value.gloss("#f86c1c", 1);
    value.slab(0, -6.5, .25, accessoriesHelper31(4, 5.2, .5), .2);
    value.slab(0, -6.5, 1.8, accessoriesHelper31(4, 5.2, .5), .2, value.face(8, 10.4, "#f86c1c", drawing => {
      drawing.fillStyle = shadeColor("#f86c1c", .7);
      drawing.fillRect(-1, 9, 10, 2);
      drawing.fillStyle = "#f4fafc";
      drawing.fillRect(.9, 4.4, 5.2, 3.7);
      accessoriesHelper33(drawing, "MISSES", 3.5, 6.8, 1.05, 4.7, "#285084");
      drawing.fillStyle = "#285084";
      drawing.fillRect(1.5, 5.2, 2.2, .26);
      drawing.fillRect(6.5, -1, .75, 13);
    }));
    value.steel(.4);
    for (let index = 0; index < value2; index++) {
      value.ring(-2.8 + index * 5.6 / (value2 - 1), -1.3, 1, .95, .14, .9, Math.PI / 2);
    }
  },
  spoon: value => {
    const {
      t: value2,
      cm
    } = value;
    value2.dye("#e6262f", 0, .3, .7, proportionsSettings2.rib);
    value.ring(0, -.9, .8, 1, .24, 1.3);
    value2.dye(accessoriesText3, .12, .45);
    value.tube([value.v(0, -1.4, .8), value.v(.2, -8, .9), value.v(0, -15.4, 1)], value3 => proportionsHelper5(.72, .62, value3));
    value2.g.tint(value.lathe(0, -14.8, 1.1, [[0, .62], [1.4, 1.5], [3.4, 2.75], [5.6, 3], [7.8, 2.4], [9, 1.2], [9.4, 0]], 9, .42), (first, second) => proportionsHelper5(1, .62, proportionsHelper6(-21, -24, second / cm)));
    value.dot(0, -20, 2.42, 2.05, 2.9, shadeColor(accessoriesText3, .66), 9);
    value.dot(.3, -21.2, 2.47, 1.35, 1.5, "#d8322a", 8);
  },
  mug: value => {
    const {
      t: value2,
      cm
    } = value;
    const items = [-Math.cos(.5), 0, Math.sin(.5)];
    const up = [-items[2], 0, items[0]];
    const apply = (first, second) => featuresHelper21(value.v(0, second, 2.4), items, first * cm);
    const text = "#fbf6ea";
    const text2 = "#11a684";
    const items2 = [0, 3.2, 3.75, 3.85, 4.15, 3.6];
    const value3 = value2.n(11, 8);
    value.gloss(text, 1);
    const value4 = value2.g.sweep([-3.75, -3.7, -3.2, 3.4, 3.9, 3.95].map(item => apply(item, -7.1)), (first, second) => {
      const value5 = Math.max(1e-5, items2[second]) * cm;
      return [value5, value5];
    }, value3, {
      up: [0, 1, 0]
    });
    value2.g.map(value4, value.face(9, 9, text, drawing => {
      drawing.fillStyle = text2;
      drawing.fillRect(7.55, -1, 3, 11);
      drawing.save();
      drawing.translate(4, 4.9);
      drawing.rotate(.6);
      drawing.beginPath();
      drawing.moveTo(0, -2.1);
      drawing.bezierCurveTo(1.9, -.9, 1.5, 1.2, 0, 2.1);
      drawing.bezierCurveTo(-1.5, 1.2, -1.9, -.9, 0, -2.1);
      drawing.fill();
      drawing.strokeStyle = text;
      drawing.lineWidth = .22;
      drawing.beginPath();
      drawing.moveTo(0, -2.1);
      drawing.lineTo(0, 1.6);
      drawing.stroke();
      drawing.restore();
      drawing.fillStyle = accessoriesText4;
      for (const [item, item2, item3] of [[1.1, 1.9, .34], [6.6, 2.4, .28], [1.5, 7.1, .24]]) {
        drawing.beginPath();
        drawing.ellipse(item, item2, item3 * 1.5, item3, .5, 0, accessoriesValue7);
        drawing.fill();
      }
    }), (item, index, item2, item3, item4) => {
      item4[0] = index * items[0] + (item3 - 2.4 * cm) * items[2] + 4.2 * cm;
      item4[1] = item2 + 11.4 * cm;
    });
    value2.dye("#5e6580", 0, .3, 0);
    value2.g.disc(apply(3.86, -7.1), items, 3.55 * cm, 3.55 * cm, value3);
    value.gloss(text2, .9);
    value2.g.sweep(skeletonHelper8([apply(-2.1, -3.5), apply(-2.2, -1.9), apply(-.6, -.9), apply(1.3, -1.6), apply(1.7, -3.4)], value2.n(8, 6)), () => [.55 * cm, .4 * cm], value2.n(4, 4), {
      up
    });
  },
  shears: (first, second) => {
    const {
      t: first2,
      cm
    } = first;
    for (const item of [1, -1]) {
      first2.dye("#ff3b30", .25, .7, 1, proportionsSettings2.rubber);
      first.tube(skeletonHelper8([first.v(item * .3, -7.6, 1.4), first.v(item * 1.5, -5.4, 1.5), first.v(item * 2.2, -2.6, 1.5), first.v(item * 1.5, .3, 1.4)], first2.n(5, 4)), value => proportionsHelper5(.6, .85, proportionsHelper6(0, .6, value)));
    }
    first.steel();
    first2.g.sweep([first.v(0, -7.4, .8), first.v(0, -7.4, 2.3)], () => [1.05 * cm, 1.05 * cm], first2.n(6, 6), {
      round: "end",
      up: [0, 1, 0]
    });
    first2.dye(accessoriesText6, .2, .5, 1, proportionsSettings2.leather);
    first.lay(featuresHelper43(first2.g, [first.v(0, -7.6, 1.5), first.v(0, -8.6, 1.5), first.v(0, -13.4, 1.4), first.v(0, -15.8, 1.2)], [[0, 0, 1]], first2.n(8, 8), (x, y, z) => {
      featuresHelper44(proportionsHelper5(3.1, 1.7, proportionsHelper6(.1, 1, x)) * cm, proportionsHelper5(1.6, .9, x) * cm, 3)(y, z);
    }), first.face(7, 9, accessoriesText6, drawing => {
      drawing.fillStyle = shadeColor(accessoriesText6, .7);
      drawing.fillRect(-1, 7.2, 9, 1);
      drawing.strokeStyle = "#ffe2b0";
      drawing.lineWidth = .18;
      drawing.setLineDash([.55, .35]);
      drawing.beginPath();
      drawing.moveTo(.9, 7);
      drawing.lineTo(2.1, .8);
      drawing.lineTo(4.9, .8);
      drawing.lineTo(6.1, 7);
      drawing.stroke();
      drawing.setLineDash([]);
      drawing.fillStyle = "#7df694";
      accessoriesHelper34(drawing, second, 3.5, 4.5, 1.4);
    }), -3.5, -16.2);
  },
  tag: value => {
    value.t.dye("#ffc320", .05, .4, .7, proportionsSettings2.nylon);
    value.ring(0, -1.2, .5, .9, .22, 1.5);
    value.t.dye("#fffaf0", .1, .5);
    value.slab(0, -8.2, .7, [[3.9, -6.1], [3.9, 4.6], [2.3, 6.1], [-2.3, 6.1], [-3.9, 4.6], [-3.9, -6.1]], .14, value.face(7.8, 12.2, "#fffaf0", drawing => {
      drawing.fillStyle = "#e6262f";
      drawing.fillRect(-1, 6.9, 10, 3);
      accessoriesHelper33(drawing, "STOP", 3.9, 8.4, 1.9, 6.2, "#fffaf0");
      accessoriesHelper33(drawing, "DO NOT", 3.9, 5.5, 1.35, 6.2, accessoriesText4);
      accessoriesHelper33(drawing, "MOVE", 3.9, 3.4, 1.9, 6.4, accessoriesText4);
      for (let index = -1; index < 7; index++) {
        drawing.fillStyle = index % 2 ? accessoriesText4 : "#ffc320";
        drawing.beginPath();
        drawing.moveTo(index * 1.4, 0);
        drawing.lineTo(index * 1.4 + 1.4, 0);
        drawing.lineTo(index * 1.4 + 2.4, 1.5);
        drawing.lineTo(index * 1.4 + 1, 1.5);
        drawing.fill();
      }
      drawing.fillStyle = accessoriesText4;
      drawing.beginPath();
      drawing.arc(3.9, 11.1, .5, 0, accessoriesValue7);
      drawing.fill();
    }));
  },
  lamp: value => {
    const {
      t: value2,
      cm
    } = value;
    value.steel();
    value.ring(0, -.9, 1.4, .95, .16);
    value2.dye("#ffc94a", .92, .88, .9, proportionsSettings2.metal);
    value.lathe(0, -1.7, 2.6, [[0, 0], [0, .9], [.4, 1.5], [.8, 1.3], [1.2, 1.55], [1.6, 1.35], [2, 1.6], [2.6, 1.7]], 7);
    value.gloss("#ff3a28", 1);
    value2.g.tint(value.lathe(0, -4.2, 2.6, [[0, 1.6], [1, 2.1], [2.4, 2.85], [3.9, 2.95], [5.2, 2.3], [6, 1.2], [6.3, 0]], 9), (x, y, z) => {
      const value3 = proportionsHelper6(3.2, .4, Math.hypot(x, y + 7.4 * cm) / cm) * proportionsHelper6(2.6, 4.4, z / cm);
      return [proportionsHelper5(.92, 1.05, value3), proportionsHelper5(.7, 3.4, value3), proportionsHelper5(.7, 2.2, value3)];
    });
  }
};
// Handle kitetail and chain separately, reserve Ladeira's postbag for the 2.35 scale chest attachment instead of the 1.2 scale hem mount, and apply leg labels after pins and signature items.
function* buildAthleteProps(outfit, coverage, athlete) {
  const {
    g: mesh,
    b: body
  } = outfit;
  const height = body.h;
  const {
    carry,
    pinned
  } = athlete.look;
  const prop = new AccessoryPropBuilder(outfit);
  const {
    cm
  } = prop;
  if (carry === "kitetail") {
    accessoriesHelper40(outfit, coverage, cm);
    yield;
  } else if (carry === "chain") {
    accessoriesHelper41(outfit, coverage, cm);
    yield;
  } else if (carry && carry !== "label" && athlete.id !== "ladeira") {
    const accessoryPropBuilder = new AccessoryPropBuilder(outfit, 1.2);
    mountCarryProp(outfit, coverage, carryMountsByType[carry], accessoryPropBuilder.cm, () => carryRecipesByType[carry](accessoryPropBuilder, athlete.crew));
    yield;
  }
  if (pinned) {
    accessoriesHelper37(prop, coverage, pinned);
    yield;
  }
  const buildSignature = accessoriesSettings6[athlete.id];
  if (buildSignature) {
    buildSignature(prop, coverage);
    yield;
  }
  if (carry !== "label" || !outfit.legs) {
    return;
  }
  const labelStart = body.d.thigh * .72;
  const legWeights = new FeaturesController2(mesh, body.y(.33), body.y(.5));
  outfit.dye("#fffaf0", .1, .5, .7);
  outfit.patch(outfit.legs.at, [labelStart, labelStart - 9.5 * cm], [-.42, .58], {
    lift: .0022 * height,
    rows: 3,
    cols: 4,
    weigh: value => legWeights.lay(value, .02),
    size: [10.5 * cm, 9.5 * cm],
    dens: 900,
    paint: prop.drawn(10.5, 9.5, "#fffaf0", drawing => {
      drawing.fillStyle = "#f86c1c";
      drawing.fillRect(-1, 7.2, 13, 3);
      accessoriesHelper33(drawing, "EMPTY", 5.25, 8.4, 1.5, 8, "#fffaf0");
      drawing.fillStyle = accessoriesText4;
      for (let index = 0, index2 = .7; index2 < 6; index++) {
        const value = [.2, .4, .14, .32, .2][index % 5];
        drawing.fillRect(index2, 1, value, 3.2);
        index2 += value + .22;
      }
      for (const item of [5.9, 5]) {
        drawing.fillRect(.7, item, 5.2, .4);
      }
      for (const item2 of [7.3, 9]) {
        drawing.beginPath();
        drawing.moveTo(item2, 5.8);
        drawing.lineTo(item2 + .75, 4.2);
        drawing.lineTo(item2 + .25, 4.2);
        drawing.lineTo(item2 + .25, 1.4);
        drawing.lineTo(item2 - .25, 1.4);
        drawing.lineTo(item2 - .25, 4.2);
        drawing.lineTo(item2 - .75, 4.2);
        drawing.fill();
      }
      drawing.fillRect(6.4, .7, 3.5, .35);
    })
  });
}
const accessoriesSettings6 = {
  lanes: (first, second) => {
    const {
      t: first2,
      cm
    } = first;
    const {
      g: first22,
      b: first23
    } = first2;
    const callback = accessoriesHelper35(first2, second);
    const value = 15;
    const value2 = 21.5;
    const value3 = first2.n(11, 8);
    const text = "#ee3e2c";
    const text2 = "#176694";
    const items = [-1, 0, 0];
    const items2 = [.655, .7, .745, .79].flatMap(value9 => [-.4, 0, .4].map(item2 => callback(value9, Math.PI + item2, .4)));
    const value4 = featuresHelper17([0, .05, -1]);
    const value5 = featuresHelper18(value4, items);
    const maxValue = Math.max(...items2.map(item2 => item2[1] * value4[1] + item2[2] * value4[2]));
    const items3 = [0, first23.y(.722), 0];
    const value6 = featuresHelper21(items3, value4, maxValue + 1.7 * cm - items3[1] * value4[1]);
    const value7 = value + .4;
    const apply = (value9, value10, value11, value12, value13) => accessoriesHelper30(value9, value10, value11, value12, value13, first2.n(4, 3));
    const value8 = first22.begin();
    first2.dye("#ffcf33", .05, .4, 1, proportionsSettings2.rubber);
    first.slab(0, 0, 0, [[1.6 - value, -value2], [value - 1.6, -value2], [value, 1.6 - value2], [value, -6.4], ...apply(value7, -3.6, 2.8, -1.7, -3.9), ...apply(value7, .8, 3.9, -2.6, -4), ...apply(value7, 5.6, 3.2, -2.5, -4.1), ...accessoriesHelper30(0, value2 - value, value, .2, Math.PI, value3), [-value, 1.6 - value2]], 1.5, first.face(30, 43, "#ffcf33", drawing => {
      drawing.fillStyle = text;
      for (const item2 of [0, 26]) {
        drawing.fillRect(item2, -1, 4, 46);
      }
      drawing.fillStyle = "#fffaf0";
      for (const item3 of [4, 25.1]) {
        drawing.fillRect(item3, -1, .9, 46);
      }
      for (let index = 0; index < 8; index++) {
        drawing.fillStyle = index % 2 ? "#fffaf0" : text;
        drawing.fillRect(index * 3.9 - .6, 3.6, 3.9, 3.4);
      }
      drawing.fillStyle = text2;
      drawing.fillRect(-1, 2.8, 34, .8);
      drawing.fillRect(-1, 7, 34, .8);
      accessoriesHelper33(drawing, "LANE", 14.4, 34, 4.6, 17, text2);
      accessoriesHelper33(drawing, "4", 14.4, 20, 19.5, 18, text2);
    }), 0, .5);
    first22.move(first22.end(value8), new Matrix4().set(items[0], value5[0], value4[0], value6[0], items[1], value5[1], value4[1], value6[1], items[2], value5[2], value4[2], value6[2], 0, 0, 0, 1));
    first22.weigh(value8, skeletonHelper1(facesValue1.chest));
    for (const item of [1, -1]) {
      accessoriesHelper36(first, [[.784, 2.86], [accessoriesLimit2, 2.3], [accessoriesLimit2, 1.62], [.784, .98], [.74, .76], [.69, .86], [.664, 1.3], [.655, 1.9], [.652, 2.7]].map(([item2, item3]) => callback(item2, item3 * item, .45)), 1.35, text, "#fffaf0");
    }
  },
  ladeira: (first, second) => {
    const {
      t: first2
    } = first;
    const {
      g: first22,
      b: first23
    } = first2;
    const callback = accessoriesHelper35(first2, second);
    const accessoryPropBuilder = new AccessoryPropBuilder(first2, 2.35);
    const value = .2;
    const wall = featuresHelper17([0, .12, -1]);
    const value2 = featuresHelper18(wall, [-1, 0, 0]);
    const items = [.63, .67, .71, .75].flatMap(value8 => [-.5, 0, .5].map(item => callback(value8, Math.PI + item, .4)));
    const maxValue = Math.max(...items.map(item => item[1] * wall[1] + item[2] * wall[2]));
    const value3 = featuresHelper21(featuresHelper21([0, 0, 0], [-1, 0, 0], Math.cos(value)), value2, Math.sin(value));
    const value4 = featuresHelper18(wall, value3);
    const items2 = [0, first23.y(.775), 0];
    const value5 = featuresHelper21(items2, wall, maxValue - .4 * accessoryPropBuilder.cm - items2[1] * wall[1]);
    const value6 = first22.begin();
    carryRecipesByType.postbag(accessoryPropBuilder, "kite-club");
    first22.move(first22.end(value6), new Matrix4().set(value3[0], value4[0], wall[0], value5[0], value3[1], value4[1], wall[1], value5[1], value3[2], value4[2], wall[2], value5[2], 0, 0, 0, 1));
    const value7 = first2.skel.add("satchel", facesValue1.chest, value5);
    first2.springs.add([value7], featuresHelper21(value5, value4, -13 * accessoryPropBuilder.cm), {
      stiff: 170,
      drag: 8,
      air: .1,
      limit: .4,
      firm: 20,
      free: true,
      wall
    });
    first22.weigh(value6, skeletonHelper1(value7));
    accessoriesHelper36(first, [[.7, -2.95], [.755, -2.75], [accessoriesLimit2, -2.3], [accessoriesLimit2, -1.62], [.784, -.72], [.75, -.2], [.71, .32], [.675, .8], [.65, 1.35], [.645, 1.95], [.66, 2.7]].map(([item, item2]) => callback(item, item2, .45)), 1.9, "#224a84", "#ffd21f");
  }
};
const accessoriesLimit2 = -1;
function accessoriesHelper35(first, second) {
  const {
    trunk,
    b: first2
  } = first;
  const float64Array = new Float64Array(6);
  const value = .01 * (first2.h / 1.93);
  return (x, y, z) => {
    const value2 = x === accessoriesLimit2 ? .878 : featuresHelper61(x);
    trunk.ray(value2, y, float64Array);
    const value3 = Math.max(trunk.r(value2, y), second.over(value2, y)) + z * value;
    return [float64Array[0] + float64Array[3] * value3, float64Array[1] + float64Array[4] * value3, float64Array[2] + float64Array[5] * value3];
  };
}
function accessoriesHelper36(value, value2, value3, value4, fillStyle) {
  const {
    t: value5,
    cm
  } = value;
  const {
    g: value52,
    b: value53
  } = value5;
  const items = featuresHelper41(skeletonHelper8(value2, 48), value5.n(20, 14));
  const value6 = 60;
  const rect = value.face(3, value6, value4, drawing => {
    drawing.fillStyle = fillStyle;
    for (const item of [.25, 2.45]) {
      drawing.fillRect(item, -1, .3, value6 + 2);
    }
  });
  value5.dye(value4, .05, .35, .9, proportionsSettings2.nylon);
  value52.weigh(featuresHelper43(value52, items, items.map(item => featuresHelper42(value53.drape, item)), value5.n(4, 5), (x, y, z) => {
    featuresHelper44(value3 * cm, .24 * cm, 5)(y, z);
  }, {
    skin: {
      rect,
      uv: (x, y, z) => {
        z[0] = (1.5 + 1.45 * Math.cos(y * accessoriesValue7)) * cm;
        z[1] = value6 * cm * (.01 + .98 * x);
      }
    }
  }), value5.w.torso(1));
}
function accessoriesHelper37(x, y, z) {
  const {
    t: value,
    cm
  } = x;
  const {
    g: value2,
    b: value3,
    trunk
  } = value;
  const float64Array = new Float64Array(6);
  const featuresController2 = new FeaturesController2(value2, value3.y(.6), value3.y(.84));
  const apply = (x2, y2, z2) => {
    const apply4 = (first, second) => {
      trunk.ray(first, second, float64Array);
      const maxValue = Math.max(trunk.r(first, second), y.over(first, second));
      return [float64Array[0] + float64Array[3] * maxValue, float64Array[1] + float64Array[4] * maxValue, float64Array[2] + float64Array[5] * maxValue];
    };
    const value8 = featuresHelper17(featuresHelper21(apply4(x2, y2 + .06), apply4(x2, y2 - .06), -1));
    const value9 = featuresHelper17(featuresHelper18(value8, featuresHelper21(apply4(x2 + .03, y2), apply4(x2 - .03, y2), -1)));
    return {
      P: featuresHelper21(apply4(x2, y2), value9, z2 * cm),
      X: value8,
      Y: featuresHelper18(value9, value8),
      N: value9
    };
  };
  const apply2 = (value8, value9, value10, value11, callback) => {
    const {
      P: value12,
      X: value13,
      Y: value14,
      N: value15
    } = apply(value8, value9, value10);
    const cosine = Math.cos(value11);
    const sine = Math.sin(value11);
    const value16 = value2.begin();
    const items = [value13[0] * cosine + value14[0] * sine, value13[1] * cosine + value14[1] * sine, value13[2] * cosine + value14[2] * sine];
    const value17 = featuresHelper18(value15, items);
    callback();
    value2.move(value2.end(value16), new Matrix4().set(items[0], value17[0], value15[0], value12[0], items[1], value17[1], value15[1], value12[1], items[2], value17[2], value15[2], value12[2], 0, 0, 0, 1));
    featuresController2.lay(value16, .03);
    return value16;
  };
  if (z === "pass") {
    const {
      P: value4,
      N: wall
    } = apply(featuresHelper61(.732), -.8, 2.6);
    const value5 = apply2(featuresHelper61(.732), -.8, 2.6, -.04, () => {
      x.steel();
      x.slab(0, .2, 0, accessoriesHelper31(.9, 1.1, .25), .34, undefined, 0, .14);
      value.dye("#fffaf0", .3, .8);
      x.slab(0, -5.6, 0, accessoriesHelper31(3.6, 4.9, .6), .16, x.face(7.2, 9.8, "#fffaf0", drawing => {
        drawing.fillStyle = "#ff6426";
        drawing.fillRect(-1, 7.3, 10, 3);
        accessoriesHelper33(drawing, "NIGHTS", 3.6, 8.35, 1.15, 5.6, "#fffaf0");
        drawing.fillStyle = "#9fd6e8";
        drawing.fillRect(.8, 2.5, 3.3, 4.2);
        drawing.fillStyle = "#2b201c";
        drawing.beginPath();
        drawing.ellipse(2.45, 5, 1.15, 1.35, 0, 0, accessoriesValue7);
        drawing.fill();
        drawing.fillRect(1.3, 3, 2.3, 2);
        drawing.fillStyle = "#6a4630";
        drawing.beginPath();
        drawing.ellipse(2.45, 4.8, .72, .95, 0, 0, accessoriesValue7);
        drawing.fill();
        drawing.fillStyle = "#3d4887";
        drawing.fillRect(1, 2.5, 2.9, .9);
        drawing.fillStyle = accessoriesText4;
        for (const item of [6, 5.1, 4.2]) {
          drawing.fillRect(4.7, item, 1.8, .4);
        }
        for (let index = 0, index2 = .8; index2 < 6.3; index++) {
          const value8 = [.18, .36, .12, .28][index % 4];
          drawing.fillRect(index2, .7, value8, 1.3);
          index2 += value8 + .2;
        }
      }));
    });
    const value6 = value.skel.add("card", facesValue1.chest, value4);
    value.springs.add([value6], featuresHelper21(value4, [0, -9 * cm, 0]), {
      stiff: 90,
      drag: 3.2,
      air: .5,
      limit: .9,
      firm: 5,
      free: true,
      wall
    });
    value2.weigh(value5, skeletonHelper1(value6));
  } else if (z === "pins") {
    const apply3 = (value8, value9, value10, value11, value12, callback) => apply2(value8, value9, .9, value11, () => {
      x.gloss(value12, .9);
      x.slab(0, 0, 0, accessoriesHelper30(0, 0, value10, 0, accessoriesValue7 * .94, value.n(10, 8)), .42, x.face(value10 * 2, value10 * 2, value12, value13 => {
        value13.translate(value10, value10);
        callback(value13);
      }), 0, .3);
    });
    apply3(featuresHelper61(.748), .66, 2.7, .06, "#d94f22", drawing => {
      drawing.fillStyle = "#ffbd33";
      drawing.beginPath();
      drawing.arc(0, .2, 1.15, 0, accessoriesValue7);
      drawing.fill();
      drawing.fillStyle = "#4a2a20";
      drawing.fillRect(-3, -3, 6, 2.6);
      drawing.fillStyle = "#fbe9cc";
      drawing.beginPath();
      drawing.moveTo(-.7, -3);
      drawing.lineTo(.7, -3);
      drawing.lineTo(.14, -.4);
      drawing.lineTo(-.14, -.4);
      drawing.fill();
    });
    apply3(featuresHelper61(.757), 1.03, 2.4, -.12, "#fbe9cc", drawing => {
      accessoriesHelper33(drawing, "2M", 0, .25, 1.7, 3.2, "#a03418");
      drawing.fillStyle = "#a03418";
      drawing.fillRect(-1.3, -1.15, 2.6, .3);
    });
    apply3(featuresHelper61(.781), .74, 2.2, .2, "#1fbdb4", drawing => {
      drawing.fillStyle = "#fffaf0";
      drawing.beginPath();
      for (let index = 0; index < 10; index++) {
        const value8 = index / 10 * accessoriesValue7 + Math.PI / 2;
        const value9 = index % 2 ? .55 : 1.35;
        drawing.lineTo(Math.cos(value8) * value9, Math.sin(value8) * value9);
      }
      drawing.fill();
    });
    apply2(featuresHelper61(.735), -.79, 1.2, -.09, () => {
      const text3 = "#3a3346";
      x.gloss(text3, 1);
      x.slab(0, 1.6, 0, accessoriesHelper31(3.3, 5.2, .4), .6, x.face(6.6, 10.4, text3, drawing => {
        drawing.fillStyle = "#fbe9cc";
        drawing.fillRect(.7, 1, 4.2, 8.4);
        for (const [item, item2] of ["#d94f22", "#ffbd33", "#1fbdb4"].entries()) {
          drawing.fillStyle = item2;
          drawing.fillRect(3.5 + item * .5, 1, .5, 8.4);
        }
        drawing.fillStyle = text3;
        drawing.fillRect(1.5, 2.7, 1.7, 5);
        for (const item3 of [3.5, 6.9]) {
          for (const [item4, item5] of [[.7, "#fbe9cc"], [.32, text3]]) {
            drawing.fillStyle = item5;
            drawing.beginPath();
            drawing.arc(2.35, item3, item4, 0, accessoriesValue7);
            drawing.fill();
          }
        }
      }), 0, .2);
    });
  } else if (z === "yarn") {
    const text = "#a9e5f3";
    apply2(featuresHelper61(.702), .3, .6, 0, () => {
      for (const [item, item2, item3, item4] of [[-3, 4.4, 14, 1.6], [3, -4, 13, 2.6]]) {
        value.dye("#fff0cc", .2, .6, .9);
        x.tube([x.v(item, -1, item4), x.v(item2, item3, item4)], () => .5, 4);
        x.gloss("#f86c1c", 1);
        x.orb(item2, item3 + .5, item4, 1.2);
      }
      value.dye(text, 0, .2, 1, proportionsSettings2.knit);
      x.lay(x.orb(0, 2.6, 2, 4.7), x.face(10, 10, text, drawing => {
        for (const [item5, item6, item7] of [[.4, 5, 5], [-.75, 7, 6.6], [1.7, 3.2, 3.4]]) {
          drawing.save();
          drawing.translate(item6, item7);
          drawing.rotate(item5);
          drawing.fillStyle = text;
          drawing.beginPath();
          drawing.ellipse(0, 0, 2.6, 4.4, 0, 0, accessoriesValue7);
          drawing.fill();
          drawing.strokeStyle = shadeColor(text, .5);
          drawing.lineWidth = .26;
          for (let index = -2; index < 3; index++) {
            drawing.beginPath();
            drawing.ellipse(index * 1.05, 0, .6, 4.4, 0, -1.35, 1.35);
            drawing.stroke();
          }
          drawing.restore();
        }
      }), -5, -2.4);
    });
  } else {
    const value7 = value.detail > 0 ? 16 : 11;
    const text2 = "#ffcf33";
    apply2(featuresHelper61(.758), .66, 1.1, .05, () => {
      for (const [item, item2] of [[1, "#176694"], [-1, "#14b4c2"]]) {
        value.dye(item2, .35, .6, 1, proportionsSettings2.satin);
        x.slab(item * 1.5, -5.8, -.3, [[1.2, -4.4], [1.2, 4], [-1.2, 4], [-1.2, -4.4], [0, -3.3]], .12, undefined, item * .2);
      }
      value.dye(text2, .35, .6, 1, proportionsSettings2.satin);
      x.slab(0, 0, .1, Array.from({
        length: value7 * 2
      }, (first, second) => {
        const value8 = second / (value7 * 2) * accessoriesValue7;
        const value9 = second % 2 ? 3.6 : 4.4;
        return [Math.cos(value8) * value9, Math.sin(value8) * value9];
      }), .3, x.face(9, 9, text2, drawing => {
        drawing.strokeStyle = shadeColor(text2, .62);
        drawing.lineWidth = .22;
        for (let index = 0; index < value7; index++) {
          const value8 = (index + .5) / value7 * accessoriesValue7;
          drawing.beginPath();
          drawing.moveTo(4.5 + Math.cos(value8) * 2, 4.5 + Math.sin(value8) * 2);
          drawing.lineTo(4.5 + Math.cos(value8) * 3.7, 4.5 + Math.sin(value8) * 3.7);
          drawing.stroke();
        }
      }));
      x.gloss("#fdf8f2", .7);
      x.slab(0, 0, .5, accessoriesHelper30(0, 0, 2.4, 0, accessoriesValue7 * .93, value.n(9, 8)), .3, x.face(4.8, 4.8, "#fdf8f2", value8 => accessoriesHelper33(value8, "1", 2.4, 2.4, 2.9, 3, "#176694")));
    });
  }
}
function accessoriesHelper38(first, second) {
  const {
    b: first2,
    trunk
  } = first;
  const callback = first.outline();
  const out = (first3, second2) => Math.max(trunk.r(featuresHelper61(first3), second2) + .0125 * first2.h, callback(featuresHelper61(first3), second2));
  return {
    out,
    at: (x, y, z) => {
      const value = out(x, y) + z;
      return [Math.sin(y) * value, first2.y(x), Math.cos(y) * value];
    },
    hem: value => {
      let result = .6;
      for (; result > .37 && second.over(featuresHelper61(result), value) > 0;) {
        result -= .004;
      }
      return Math.min(result + .004, .545);
    }
  };
}
// Sample five clearances below the hem to tilt the prop outward, then weight the strap to the hip chain root and the item to its segments.
function mountCarryProp(outfit, coverage, mount, cm, buildItem) {
  const {
    g: mesh,
    b: body
  } = outfit;
  const {
    out: outerRadius,
    at: pointAt,
    hem: hemAt
  } = accessoriesHelper38(outfit, coverage);
  const hemHeight = hemAt(mount.an);
  const height = body.h;
  const length = mount.len * cm;
  const cosAngle = Math.cos(mount.an);
  const sinAngle = Math.sin(mount.an);
  const strapHeight = .558;
  const radiusAt = value2 => outerRadius(value2, mount.an) * (mount.near ?? 1) + .003 * height;
  const hemRadius = radiusAt(hemHeight);
  let slope = 0;
  for (let index = 1; index <= 5; index++) {
    const value = index / 5 * length;
    slope = Math.max(slope, (radiusAt(hemHeight - value / height) - hemRadius) / value);
  }
  const pivot = [sinAngle * hemRadius, body.y(hemHeight), cosAngle * hemRadius];
  const strapAnchor = pointAt(strapHeight, mount.an, .002 * height);
  const start = mesh.begin();
  const cosTilt = 1 / Math.hypot(1, slope);
  const sinTilt = slope * cosTilt;
  buildItem();
  const item = mesh.end(start);
  mesh.move(item, new Matrix4().set(cosAngle, -sinAngle * sinTilt, sinAngle * cosTilt, pivot[0], 0, cosTilt, sinTilt, pivot[1], -sinAngle, -cosAngle * sinTilt, cosAngle * cosTilt, pivot[2], 0, 0, 0, 1));
  outfit.dye(mount.strap ?? accessoriesText4, .05, .35, .6, proportionsSettings2.nylon);
  const strap = mesh.sweep([...[[1, 0], [.45, 0], [.09, 1]].map(([item2, item3]) => {
    const value2 = proportionsHelper5(hemHeight, strapHeight, item2);
    const value3 = outfit.trunk.r(featuresHelper61(value2), mount.an) + .003 * height;
    const value4 = proportionsHelper5(value3, Math.min(outerRadius(value2, mount.an) + .003 * height, Math.max((coverage.over(featuresHelper61(value2), mount.an) || 9) - .009 * height, value3)), coverage.over(featuresHelper61(value2), mount.an) ? item3 : 1);
    return [sinAngle * value4, body.y(value2), cosAngle * value4];
  }), featuresHelper21(pivot, [sinAngle * .4 * cm, -.5 * cm, cosAngle * .4 * cm])], () => [.75 * cm, .16 * cm], 4, {
    up: [sinAngle, 0, cosAngle]
  });
  const segments = mount.parts ?? 1;
  const joints = Array.from({
    length: segments + 1
  }, (first, second) => featuresHelper21(pivot, [sinAngle * sinTilt, -cosTilt, cosAngle * sinTilt], length * second / segments));
  const bones = [outfit.skel.add("story", facesValue1.hips, strapAnchor)];
  for (let index2 = 0; index2 < segments; index2++) {
    bones.push(outfit.skel.add("story", bones[index2], joints[index2]));
  }
  outfit.springs.add(bones, joints[segments], {
    stiff: mount.stiff ?? 55,
    root: 4,
    drag: 3.6,
    air: .2,
    limit: 1.15,
    firm: 7,
    free: true,
    radius: .002,
    wall: [sinAngle, 0, cosAngle],
    slack: mount.slack,
    over: Math.abs(mount.an) < 1.4 || !!mount.slack
  });
  mesh.weigh(strap, skeletonHelper1(bones[0]));
  mesh.weigh(item, segments > 1 ? accessoriesHelper39(bones.slice(1), joints) : skeletonHelper1(bones[1]));
}
const accessoriesHelper39 = (values, second) => (x, y, z, w) => {
  let result = 0;
  for (; result < values.length - 1 && y < second[result + 1][1];) {
    result++;
  }
  const value = result ? proportionsHelper6(second[result][1] - .02, second[result][1], y) / 2 : 0;
  const value2 = result < values.length - 1 ? proportionsHelper6(second[result + 1][1] + .02, second[result + 1][1], y) / 2 : 0;
  const maxValue = Math.max(value, value2);
  w.fill(0);
  w[0] = values[result];
  w[1] = 1 - maxValue;
  w[2] = values[value > value2 ? result - 1 : Math.min(values.length - 1, result + 1)];
  w[3] = maxValue;
};
function accessoriesHelper40(x, y, z) {
  const {
    g: value,
    b: value2
  } = x;
  const value3 = value2.h;
  const {
    at
  } = accessoriesHelper38(x, y);
  const value4 = -2.05;
  const items = [.574, .526, .478, .43, .382, .335].map(item6 => at(item6, value4, .006 * value3));
  const items2 = [];
  const items3 = [Math.sin(value4), 0, Math.cos(value4)];
  const items4 = [items3[2], 0, -items3[0]];
  for (let index = 0; index < 5; index++) {
    items2.push(x.skel.add("tail", index ? items2[index - 1] : facesValue1.hips, items[index]));
  }
  x.springs.add(items2, items[5], {
    stiff: 24,
    drag: 1.8,
    air: 1.6,
    limit: 1.4,
    firm: 2,
    free: true,
    radius: .004 * value3,
    wall: items3,
    slack: .5,
    over: true,
    wave: items3
  });
  x.dye("#fff9ea", 0, .3, .8, proportionsSettings2.rib);
  value.weigh(value.sweep(skeletonHelper8(items, x.n(11, 6)), () => [.3 * z, .3 * z], 4, {
    up: items3
  }), accessoriesHelper39(items2, items));
  for (const [item, item2, item3, item4] of [[1, .19, "#f73c85", 1], [2, .38, "#224a84", 1.12], [3, .46, "#ffd21f", 1.05], [4, .86, "#f73c85", 1.2]]) {
    const value5 = featuresHelper21(featuresHelper21(items[item], featuresHelper21(items[item + 1], items[item], -1), item2), items3, .3 * z);
    const value6 = value.begin();
    const value7 = z * item4;
    x.dye(item3, .1, .4, 1, proportionsSettings2.nylon);
    for (const item5 of [1, -1]) {
      featuresHelper58(value, value5, [items4[0] * item5, 0, items4[2] * item5], [0, 1, 0], [[.3, .5], [3.9, 2.1], [3.5, .1], [3.9, -2.1], [.3, -.5]].map(([item6, item7]) => [item6 * value7, item7 * value7]), .16 * value7, .1 * value7);
    }
    x.dye(shadeColor(item3, .7), .1, .4, .4, proportionsSettings2.nylon);
    value.sweep([featuresHelper21(value5, items4, -.45 * value7), featuresHelper21(value5, items4, .45 * value7)], () => [.75 * value7, .55 * value7], x.n(4, 4), {
      up: items3,
      round: true
    });
    value.weigh(value.end(value6), skeletonHelper1(items2[item]));
  }
}
function accessoriesHelper41(x, y, z) {
  const {
    g: value,
    b: value2
  } = x;
  const value3 = value2.h;
  const {
    out,
    hem
  } = accessoriesHelper38(x, y);
  const value4 = -.42;
  const value5 = -2.3;
  const value6 = Math.min(hem(value4), hem(-1.3)) - .049;
  const value7 = x.n(17, 12);
  const value8 = Array.from({
    length: 25
  }, (first, second) => {
    const ratio = second / 24;
    const value19 = proportionsHelper5(value4, value5, ratio);
    const value20 = proportionsHelper5(.545, value6, Math.sin(Math.PI * ratio) ** .62);
    const value21 = y.over(featuresHelper61(value20), value19);
    const minValue = Math.min(Math.max(out(value20, value19), out(proportionsHelper5(value20, value6, .5), value19)) + .005 * value3, value21 ? value21 - .008 * value3 : 9);
    return [Math.sin(value19) * minValue, value2.y(value20), Math.cos(value19) * minValue];
  });
  const value9 = value8[12];
  const value10 = featuresHelper17([value9[0], 0, value9[2]]);
  const items = [value9[0], value2.y(.55), value9[2]];
  const value11 = x.skel.add("story", facesValue1.hips, items);
  const value12 = value.begin();
  x.dye("#dfe6ee", .95, .9, .7, proportionsSettings2.metal);
  if (x.detail > 1) {
    const values = skeletonHelper8(value8, value7 * 2);
    const rounded = Math.round(value7 * 1.9);
    for (let index = 0; index < rounded; index++) {
      const value13 = (index + .5) / rounded * (values.length - 1);
      const rounded2 = Math.floor(value13);
      const value14 = featuresHelper21(values[rounded2 + 1], values[rounded2], -1);
      const value15 = featuresHelper21(values[rounded2], value14, value13 - rounded2);
      const value16 = featuresHelper17(value14);
      const value17 = featuresHelper17([value15[0], 0, value15[2]]);
      const value18 = featuresHelper17(featuresHelper18(value16, value17));
      featuresHelper45(value, value15, value16, index % 2 ? value18 : featuresHelper17(featuresHelper21(value18, value17, 1.6)), 1.5 * z, .8 * z, .24 * z, 1, x.n(3, 6), 4);
    }
  } else {
    value.sweep(skeletonHelper8(value8, value7), (first, second) => second % 2 ? [.62 * z, .26 * z] : [.26 * z, .62 * z], 4, {
      up: value10
    });
  }
  value.weigh(value.end(value12), skeletonHelper1(facesValue1.hips));
  x.springs.add([value11], value9, {
    stiff: 150,
    drag: 6,
    air: .1,
    limit: .7,
    firm: 30,
    free: true,
    radius: .003,
    wall: value10
  });
  x.share(value, value12, value11, value19 => proportionsHelper6(items[1], items[1] - .05 * value3, value.pos[value19 * 3 + 1]));
}
const accessoriesValue8 = Math.PI * 2;
const accessoriesTable7 = [1, 0, 0];
function accessoriesHelper42(x, y, z, w) {
  const {
    b: value,
    g: items,
    skel,
    trunk,
    detail
  } = x;
  const value2 = value.h;
  const value3 = value.y;
  const float64Array = new Float64Array(6);
  const value4 = x.w.torso(0);
  const apply = (first, second) => Math.max(trunk.r(first, second), z.over(first, second));
  const apply2 = (x2, y2, z2) => {
    trunk.ray(x2, y2, float64Array);
    const value20 = apply(x2, y2) + z2;
    return [float64Array[0] + float64Array[3] * value20, float64Array[1] + float64Array[4] * value20, float64Array[2] + float64Array[5] * value20];
  };
  let result = -1;
  const value5 = apply2(.87, 0, .004 * value2);
  const apply3 = (first, second = false) => {
    if (result < 0) {
      result = skel.add("chain", facesValue1.chest, value5);
      x.springs.add([result], apply2(featuresHelper61(.725), 0, .01 * value2), {
        stiff: 190,
        drag: 6,
        air: .2,
        radius: .004 * value2,
        limit: .55,
        wall: [0, 0, 1]
      });
    }
    let result2 = value5[1];
    items.each(first, (x2, y2, z2) => {
      result2 = Math.min(result2, z2);
    });
    if (!second) {
      items.weigh(first, value4);
    }
    x.share(items, first, result, value20 => second ? 1 : items.pos[value20 * 3 + 2] > 0 ? proportionsHelper6(value5[1] - .012 * value2, result2 + .004 * value2, items.pos[value20 * 3 + 1]) : 0);
  };
  const apply4 = (x2, y2, z2, w2 = 1) => {
    const values2 = featuresHelper41(Array.from({
      length: 25
    }, (first, second) => {
      const value31 = Math.PI * (second / 24) ** 1.7;
      return apply2(proportionsHelper5(x2, .925, Math.pow(proportionsHelper6(0, .95, value31), .85)), value31, y2);
    }), 22).map(item5 => [...item5]);
    let result2 = 0;
    for (let index = 0; index < 22; index++) {
      result2 += featuresHelper20(values2[index], values2[index + 1]) / 22;
    }
    const value20 = new Float32Array(22).fill(1);
    for (let index2 = 0; index2 < 60; index2++) {
      for (let index3 = 0; index3 < 22; index3++) {
        values2[index3][1] -= .0011 * value2 * (index3 ? value20[index3] : w2);
      }
      for (let index4 = 0; index4 < 4; index4++) {
        for (let index5 = 0; index5 < 22; index5++) {
          const value21 = values2[index5];
          const value22 = values2[index5 + 1];
          const value23 = featuresHelper20(value21, value22);
          const value24 = value23 > result2 ? (value23 - result2) / value23 : 0;
          const value25 = index5 === 21 ? 1 : .5;
          for (let index6 = 0; index6 < 3; index6++) {
            const value26 = (value22[index6] - value21[index6]) * value24;
            value21[index6] += value26 * value25;
            value22[index6] -= value26 * (1 - value25);
          }
        }
        values2[0][0] = 0;
      }
      for (let index7 = 0; index7 < 22; index7++) {
        const value27 = values2[index7];
        const [value28, value29] = trunk.where(value27[0], value27[1], value27[2]);
        const value30 = apply(value28, value29) + y2;
        trunk.ray(value28, value29, float64Array);
        value20[index7] = proportionsHelper6(.5, .12, float64Array[4]);
        if ((value27[0] - float64Array[0]) * float64Array[3] + (value27[1] - float64Array[1]) * float64Array[4] + (value27[2] - float64Array[2]) * float64Array[5] < value30) {
          for (let index8 = 0; index8 < 3; index8++) {
            value27[index8] = float64Array[index8] + float64Array[3 + index8] * value30;
          }
        }
      }
    }
    return featuresHelper41(skeletonHelper8([...values2, ...values2.slice(1, 22).reverse().map(item5 => [-item5[0], item5[1], item5[2]])], 88, true), z2, true);
  };
  const apply5 = (items2, y2, z2, w2) => {
    let result2 = 0;
    items2.forEach((item5, index) => {
      result2 += featuresHelper20(item5, items2[(index + 1) % items2.length]);
    });
    const rect = x.atlas.rect(.012, result2, 900, (first, second) => {
      proportionsHelper1(first, second, z2);
      for (let index = -1; index < second.h / .0056; index++) {
        first.fillStyle = index % 3 ? shadeColor(z2, .58) : w2;
        const value20 = index * .0056;
        first.beginPath();
        proportionsHelper24([[0, value20], [second.w, value20 + .0052], [second.w, value20 + .0072], [0, value20 + .002]], true)(first);
        first.fill();
      }
    });
    return featuresHelper43(items, items2, items2.map(item5 => featuresHelper42(value.torso, item5)), x.n(3, 4), (x2, y3, z3) => {
      z3[0] = Math.cos(y3 * accessoriesValue8) * y2;
      z3[1] = Math.sin(y3 * accessoriesValue8) * y2;
    }, {
      closed: true,
      skin: {
        rect,
        uv: (x2, y3, z3) => {
          z3[0] = .006 + .0055 * Math.cos(y3 * accessoriesValue8);
          z3[1] = result2 * proportionsHelper3(x2, .002, .998);
        }
      }
    });
  };
  const apply6 = (values2, value20, value21, value22, callback, value23, value24) => {
    let result2 = 0;
    values2.forEach((item5, index) => {
      result2 += featuresHelper20(item5, values2[(index + 1) % values2.length]);
    });
    const value25 = 2 * Math.round(result2 / (value20 - value22) / 4);
    const value26 = featuresHelper41(values2, value25, true);
    const value27 = items.begin();
    value26.forEach((item5, index) => {
      const value28 = featuresHelper17(featuresHelper21(value26[(index + 1) % value25], value26[(index + value25 - 1) % value25], -1));
      const value29 = featuresHelper42(value.torso, item5);
      const value30 = featuresHelper17(featuresHelper18(value28, value29));
      const value31 = callback(index);
      featuresHelper45(items, item5, value28, featuresHelper17(featuresHelper21([value30[0] * Math.cos(value31), value30[1] * Math.cos(value31), value30[2] * Math.cos(value31)], value29, Math.sin(value31))), value20, value21, value22, .85, value23, value24);
    });
    return items.end(value27);
  };
  const apply7 = (first, second) => {
    x.dye(second, .95, .9, detail > 2 ? 0 : .5, proportionsSettings2.metal);
    if (detail > 2) {
      return apply6(first, .0038 * value2, .0026 * value2, 92e-5 * value2, () => .62, 7, 3);
    }
    const items2 = featuresHelper41(first, x.n(40, 24), true);
    const value20 = x.atlas.rect(.012, .5, 1e3, (first2, second2) => accessoriesHelper45(first2, second2, second));
    const value21 = items.sweep(items2, () => [.003 * value2, .0016 * value2], 4, {
      closed: true,
      ups: items2.map(item5 => featuresHelper42(value.torso, item5))
    });
    items.map(value21, value20, (item5, index, item6, item7, item8) => {
      const value22 = item5 - value21.v0;
      item8[0] = .006 + .0055 * Math.cos(value22 % 4 * (accessoriesValue8 / 4));
      item8[1] = .498 * (Math.floor(value22 / 4) / items2.length);
    });
    return value21;
  };
  const apply8 = (x2, y2, z2, w2 = 0) => {
    const value20 = trunk.where(x2[0], x2[1], x2[2])[0];
    const value21 = apply2(value20, 0, z2);
    const value22 = featuresHelper17(featuresHelper21(value21, apply2(value20 - y2 * 2 / trunk.unit, 0, z2), -1));
    const value23 = featuresHelper18(accessoriesTable7, value22);
    const value24 = featuresHelper21(value21, value22, -y2);
    let result2 = 0;
    if (w2) {
      for (const item5 of [.1, .5, .9]) {
        for (const item6 of [-1, -.5, .5, 1]) {
          const value25 = featuresHelper21(apply2(value20 - y2 * item5 / trunk.unit, item6 * w2 / Math.hypot(value24[0], value24[2]), z2), value24, -1);
          result2 = Math.max(result2, value25[0] * value23[0] + value25[1] * value23[1] + value25[2] * value23[2]);
        }
      }
    }
    return {
      m: featuresHelper21(value24, value23, result2),
      Y: value22,
      N: value23
    };
  };
  const apply9 = (value20, value21, value22, value23, value24) => items.sweep(Array.from({
    length: x.n(8, 6)
  }, (first, second) => {
    const value25 = second / x.n(8, 6) * accessoriesValue8;
    return featuresHelper21(featuresHelper21(value20, value21, Math.cos(value25) * value23), value22, Math.sin(value25) * value23);
  }), () => [value24, value24], x.n(3, 4), {
    closed: true,
    up: accessoriesTable7
  });
  if (y.chain) {
    const value6 = apply4(featuresHelper61(.752), .0026 * value2, 88);
    const value7 = items.end(apply7(value6, y.chain.color));
    apply3(value7);
    if (y.chain.kind === "sickle" && detail > 0) {
      const value8 = .0088 * value2;
      const {
        m: value9,
        Y: value10,
        N: value11
      } = apply8(value6[0], value8 * 1.5, .0016 * value2);
      const value12 = items.begin();
      x.dye(y.chain.color, .95, .9, .6, proportionsSettings2.metal);
      featuresHelper58(items, featuresHelper21(value9, value10, -.1 * value8), accessoriesTable7, value10, accessoriesHelper43(value8, x.n(9, 7)), .0011 * value2, 6e-4 * value2);
      apply9(featuresHelper21(value9, value10, value8 * 1.18), value10, value11, .0024 * value2, 6e-4 * value2);
      apply3(items.end(value12), true);
    }
  }
  if (y.chain_heavy) {
    x.dye(y.chain_heavy.color, .95, .9, .6, proportionsSettings2.metal);
    apply3(apply6(apply4(featuresHelper61(.736), .0052 * value2, 88, 2), .0098 * value2, .0068 * value2, .0027 * value2, value20 => value20 % 2 ? .75 : -.75, [5, 6, 7, 9][detail], [3, 3, 4, 5][detail]));
  }
  if (y.pendant) {
    const pendant = y.pendant;
    const value13 = pendant.kind ?? "medal";
    const values = apply4(featuresHelper61(.738), .0022 * value2, x.n(38, 20), 4);
    const value14 = values[0];
    const value15 = pendant.color2 ?? (value13 === "token" ? "#33293d" : value13 === "crystal" ? "#5b4a86" : "#6a4326");
    if (value13 === "key" || value13 === "medal") {
      apply3(apply7(values, value13 === "key" ? "#dfe6ee" : shadeColor(pendant.color, .85)));
    } else {
      x.dye(value15, .1, .35, .5, proportionsSettings2.rib);
      apply3(apply5(values, .002 * value2, value15, shadeColor(value15, 1.5)));
    }
    const value16 = items.begin();
    accessoriesHelper44(x, pendant, value13, w, (x2, y2, z2) => apply8(value14, x2, y2, z2), apply9);
    if (value13 === "tooth" && detail > 0) {
      for (const [item, item2, item3] of [[2, "#fff2d6", 1], [3, "#d94f32", .8], [4, "#2fb5b0", .9]]) {
        for (const item4 of [-1, 1]) {
          const length = values.length;
          const ratio = item * .0058 * value2 / featuresHelper20(values[0], values[1]);
          const rounded = Math.floor(ratio);
          const apply10 = value20 => values[(value20 + length * 2) % length];
          const value17 = featuresHelper21(apply10(item4 * rounded), featuresHelper21(apply10(item4 * (rounded + 1)), apply10(item4 * rounded), -1), ratio - rounded);
          const value18 = featuresHelper17(featuresHelper21(apply10(item4 * (rounded + 1)), apply10(item4 * rounded), -1));
          const value19 = .0036 * value2 * item3;
          x.dye(item2, .4, .75, .5, proportionsSettings2.plain);
          items.sweep([featuresHelper21(value17, value18, -value19 * .4), featuresHelper21(value17, value18, value19 * .4)], () => [value19, value19], x.n(4, 4), {
            up: accessoriesTable7,
            round: true
          });
        }
      }
    }
    apply3(items.end(value16), true);
  }
  if (y.whistle) {
    accessoriesHelper46(x, y.whistle, w, apply4(featuresHelper61(.74), .0016 * value2, x.n(34, 20), 4), apply3, (x2, y2, z2) => apply8(x2, y2, z2), apply9);
  }
  if (y.towel) {
    accessoriesHelper47(x, y.towel, w, apply2);
  }
  if (y.scarf) {
    accessoriesHelper48(x, y.scarf, apply2, value3);
  }
}
const accessoriesHelper43 = (first, second) => [...Array.from({
  length: second + 1
}, (first2, second2) => {
  const value = proportionsHelper5(.85, accessoriesValue8 - .85, second2 / second);
  return [Math.cos(value) * first, Math.sin(value) * first];
}), ...Array.from({
  length: second - 1
}, (first2, second2) => {
  const value = proportionsHelper5(accessoriesValue8 - 1.05, 1.05, (second2 + 1) / second);
  return [Math.cos(value) * first * .86 + first * .24, Math.sin(value) * first * .86];
})];
function accessoriesHelper44(value, value2, value3, value4, callback, callback2) {
  const {
    g: items,
    b: value5,
    atlas,
    detail
  } = value;
  const value6 = value5.h;
  const fill = shadeColor(value2.color, .42);
  const apply = (value40, value41, value42, value43, value44) => items.map(value40, value41, (item3, index3, item4, item5, item6) => {
    item6[0] = value41.w / 2 + (index3 - value42[0]) * value44;
    item6[1] = value41.h / 2 + ((item4 - value42[1]) * value43[1] + (item5 - value42[2]) * value43[2]) * value44;
  });
  if (value3 === "medal" || value3 === "token") {
    const value7 = (value3 === "token" ? .0158 : .0148) * value6;
    const {
      m: value8,
      Y: up,
      N: value9
    } = callback(value7 * 1.24, .0026 * value6);
    const value10 = value.n(14, 10);
    const value11 = featuresHelper21(value8, up, -.24 * value7);
    const items2 = [[.86, -.0022], [1, -.0014], [1, .0016], [.96, .0029], [.87, .0034]];
    value.dye(value2.color, .92, .88, .7, proportionsSettings2.metal);
    items.sweep(items2.map(([, item3]) => featuresHelper21(value11, value9, item3 * value6)), (first, second) => [value7 * items2[second][0], value7 * items2[second][0]], value10, {
      up
    });
    const ratio = .026 / (.88 * value7);
    apply(items.disc(featuresHelper21(value11, value9, .0027 * value6), value9, value7 * .89, value7 * .89, value10, up), atlas.rect(.054, .054, detail > 1 ? 2e3 : 900, (drawing, y, z) => {
      const apply4 = (first, lineWidth) => {
        drawing.strokeStyle = fill;
        drawing.lineWidth = lineWidth;
        drawing.beginPath();
        drawing.arc(.027, .027, first, 0, accessoriesValue8);
        drawing.stroke();
      };
      proportionsHelper1(drawing, y, shadeColor(value2.color, .8));
      apply4(.0252, .0016);
      if (value3 === "token") {
        [..."GOOD FOR ONE DUNK * "].forEach((item3, index4, values2) => {
          drawing.save();
          drawing.translate(.027, .027);
          drawing.rotate(index4 / values2.length * accessoriesValue8 - 1.36);
          proportionsHelper2(drawing, item3, 0, -.0203, .0052, .01, {
            fill
          });
          drawing.restore();
        });
        apply4(.0158, 9e-4);
        const callback3 = featuresHelper56(value4.crew, .027, .027, .0125);
        drawing.fillStyle = shadeColor(value2.color, 1.12);
        drawing.beginPath();
        callback3(drawing);
        drawing.fill("evenodd");
        drawing.strokeStyle = fill;
        drawing.lineWidth = 9e-4;
        drawing.beginPath();
        callback3(drawing);
        drawing.stroke();
        proportionsHelper28(z, y, callback3, 1.4);
      } else {
        for (let index3 = 0; index3 < 28; index3++) {
          const value40 = index3 / 28 * accessoriesValue8;
          drawing.fillStyle = fill;
          drawing.beginPath();
          drawing.arc(.027 + Math.cos(value40) * .0224, .027 + Math.sin(value40) * .0224, 9e-4, 0, accessoriesValue8);
          drawing.fill();
        }
        const callback4 = featuresHelper56(value4.crew, .027, .027, .0148);
        drawing.fillStyle = shadeColor(value2.color, 1.15);
        drawing.beginPath();
        callback4(drawing);
        drawing.fill("evenodd");
        drawing.strokeStyle = fill;
        drawing.lineWidth = .0011;
        drawing.beginPath();
        callback4(drawing);
        drawing.stroke();
        proportionsHelper28(z, y, callback4, 2);
      }
    }), value11, up, ratio);
    value.dye(value2.color, .92, .88, .6, proportionsSettings2.metal);
    callback2(featuresHelper21(featuresHelper21(value11, up, value7 * 1.12), value9, 4e-4 * value6), up, value9, .0038 * value6, .001 * value6);
  } else if (value3 === "key") {
    const value12 = .0175 * value6;
    const value13 = .057 * value6;
    const {
      m: value14,
      Y: value15,
      N: value16
    } = callback((value13 + value12 * 2.3) / 2, .0044 * value6, value12 * 1.15);
    const value17 = featuresHelper21(value14, value15, value13 / 2 - value12 * .1);
    value.dye("#e9eff6", .92, .88, 1, proportionsSettings2.metal);
    featuresHelper58(items, value17, accessoriesTable7, value15, accessoriesHelper32(value12, value13, value.n(10, 7)), .0021 * value6, 9e-4 * value6);
    value.dye(shadeColor(value2.color, .72), .5, .8, .4);
    featuresHelper58(items, featuresHelper21(value17, value16, .0024 * value6), accessoriesTable7, value15, [[.2, 1], [-.62, -.16], [-.08, -.16], [-.26, -1], [.62, .26], [.06, .26], [.52, 1]].map(([item3, item4]) => [item3 * value12 * .72, item4 * value12 * .72]), 9e-4 * value6, 5e-4 * value6);
    callback2(featuresHelper21(value17, value15, value12 * 1.12), value15, value16, .0036 * value6, .001 * value6);
  } else if (value3 === "crystal") {
    const value18 = .0082 * value6;
    const value19 = .024 * value6;
    const {
      m: value20,
      Y: up2,
      N: value21
    } = callback(value19, value18 * .92);
    const apply2 = (x, y, z) => featuresHelper21(featuresHelper21(featuresHelper21(value20, accessoriesTable7, Math.cos(x) * value18 * y), value21, Math.sin(x) * value18 * y), up2, z * value19);
    const value22 = featuresHelper21(value20, up2, value19 * .62);
    const value23 = featuresHelper21(featuresHelper21(value20, up2, -value19), accessoriesTable7, .15 * value18);
    const items3 = [1, 1.42, .86, .6, .72, 1.18];
    for (let index = 0; index < 6; index++) {
      const value24 = index / 6 * accessoriesValue8 + .26;
      const value25 = value24 + accessoriesValue8 / 6;
      const value26 = apply2(value24, 1, .32);
      const value27 = apply2(value25, 1, .32);
      const value28 = apply2(value25, .92, -.52 - .1 * (index % 2));
      const value29 = apply2(value24, .92, -.52 - .1 * ((index + 1) % 2));
      value.dye(shadeColor(value2.color, items3[index]), .6, .95, .75, proportionsSettings2.plain);
      for (const item of [[value29, value28, value27, value26], [value23, value28, value29], [value22, value26, value27]]) {
        const value30 = featuresHelper17(featuresHelper18(featuresHelper21(item[1], item[0], -1), featuresHelper21(item[2], item[0], -1)));
        const value31 = featuresHelper21(item[0], featuresHelper21(item[2], item[0], -1), .5);
        const value32 = (value31[0] - value20[0]) * value30[0] + (value31[1] - value20[1]) * value30[1] + (value31[2] - value20[2]) * value30[2] < 0 ? -1 : 1;
        const values = item.map(item3 => {
          const value40 = items.vtx(item3[0], item3[1], item3[2], value30[0] * value32, value30[1] * value32, value30[2] * value32);
          const value41 = featuresHelper17(featuresHelper21(item3, value20, -1));
          for (let index3 = 0; index3 < 3; index3++) {
            items.smo[value40 * 3 + index3] = value41[index3];
          }
          return value40;
        });
        for (let index2 = 2; index2 < values.length; index2++) {
          if (value32 > 0) {
            items.tri(values[0], values[index2 - 1], values[index2]);
          } else {
            items.tri(values[0], values[index2], values[index2 - 1]);
          }
        }
      }
    }
    value.dye("#d8e2ea", .95, .9, .35, proportionsSettings2.metal);
    items.sweep(Array.from({
      length: value.n(18, 12)
    }, (first, second) => {
      const ratio2 = second / value.n(18, 12);
      const value40 = ratio2 * accessoriesValue8 * 3;
      return featuresHelper21(featuresHelper21(featuresHelper21(value20, accessoriesTable7, Math.cos(value40) * value18 * 1.1), value21, Math.sin(value40) * value18 * 1.1), up2, value19 * proportionsHelper5(.02, .5, ratio2));
    }), () => [9e-4 * value6, 9e-4 * value6], value.n(2, 4), {
      up: up2
    });
    callback2(featuresHelper21(value20, up2, value19 * .86), up2, value21, .0042 * value6, .0011 * value6);
  } else {
    const matches = value3 === "amber";
    const value33 = (matches ? .019 : .021) * value6;
    const {
      m: value34,
      Y: up3,
      N: up4
    } = callback(value33, .0046 * value6);
    const apply3 = (x, y, z) => featuresHelper21(featuresHelper21(x, accessoriesTable7, y * value6), up3, z * value6);
    const length = value.n(9, 7);
    value.dye(value2.color, matches ? .55 : .3, .92, .75, proportionsSettings2.plain);
    const value35 = matches ? [apply3(value34, 0, .012), apply3(value34, 0, .004), apply3(value34, 4e-4, -.006), apply3(value34, 0, -.0135), apply3(value34, 0, -.0178)] : [apply3(value34, 0, .0118), apply3(value34, .0012, 0), apply3(value34, -4e-4, -.0105), apply3(value34, -.0056, -.0205), apply3(value34, -.0098, -.0265)];
    const value36 = matches ? [.0042, .0092, .0134, .0128, .0078] : [.0098, .0092, .0068, .0036, 8e-4];
    const value37 = value.n(4, 3);
    const value38 = skeletonHelper8(value35, value37 * 2);
    const value39 = items.sweep(value38, value40 => {
      const value41 = value40 * 4;
      const minValue = Math.min(3, Math.floor(value41));
      const value42 = proportionsHelper5(value36[minValue], value36[minValue + 1], proportionsHelper6(0, 1, value41 - minValue));
      return [value42 * value6, value42 * value6 * (matches ? .5 : .52)];
    }, length, {
      up: up4,
      round: true
    });
    apply(value39, atlas.rect(.06, .09, detail > 1 ? 1400 : 700, (drawing, second) => {
      proportionsHelper1(drawing, second, value2.color);
      const ratio2 = second.w / 2;
      const ratio3 = second.h / 2;
      if (matches) {
        const radialGradient = drawing.createRadialGradient(ratio2 - .004, ratio3 + .004, .002, ratio2, ratio3 + .008, .03);
        radialGradient.addColorStop(0, shadeColor(value2.color, 1.75));
        radialGradient.addColorStop(.5, value2.color);
        radialGradient.addColorStop(1, shadeColor(value2.color, .55));
        drawing.fillStyle = radialGradient;
        drawing.fillRect(0, 0, second.w, second.h);
        drawing.save();
        drawing.translate(ratio2 + .001, ratio3 + .008);
        drawing.rotate(.62);
        drawing.fillStyle = "#5b6b1e";
        drawing.beginPath();
        drawing.moveTo(0, -.017);
        drawing.bezierCurveTo(.0125, -.007, .0095, .008, 0, .0135);
        drawing.bezierCurveTo(-.0095, .008, -.0125, -.007, 0, -.017);
        drawing.fill();
        drawing.strokeStyle = "#2f3b12";
        drawing.lineWidth = .0013;
        drawing.lineCap = "round";
        drawing.beginPath();
        drawing.moveTo(0, -.0135);
        drawing.lineTo(0, .02);
        for (const item3 of [-.007, 0, .006]) {
          for (const item4 of [-1, 1]) {
            drawing.moveTo(0, item3 + .003);
            drawing.lineTo(item4 * .006, item3 - .002);
          }
        }
        drawing.stroke();
        drawing.restore();
        drawing.fillStyle = "rgba(255,250,220,.75)";
        drawing.beginPath();
        drawing.ellipse(ratio2 - .0125, ratio3 + .004, .0022, .009, .25, 0, accessoriesValue8);
        drawing.fill();
      } else {
        for (let index3 = 0; index3 < 7; index3++) {
          drawing.strokeStyle = shadeColor(value2.color, index3 % 2 ? .8 : .66);
          drawing.lineWidth = .001;
          drawing.beginPath();
          drawing.moveTo(ratio2 - .02 + index3 * .0062, ratio3 - .02);
          drawing.quadraticCurveTo(ratio2 - .014 + index3 * .005, ratio3 + .01, ratio2 - .021 + index3 * .0026, ratio3 + .044);
          drawing.stroke();
        }
      }
    }), value34, up3, 1);
    value.dye(matches ? "#5b3a22" : value2.color2 ?? "#6a4326", .15, .4, .7, proportionsSettings2.leather);
    const items4 = matches ? [[.0128, .0052], [.0122, .006], [.0068, .0086], [.0058, .0084]] : [[.0165, .0072], [.016, .0094], [.0108, .0106], [.0072, .0108], [.0066, .0102]];
    items.sweep(items4.map(([item3]) => apply3(value34, 2e-4, item3)), (first, second) => [items4[second][1] * value6, items4[second][1] * value6 * .58], length, {
      up: up4,
      round: true
    });
    if (!matches) {
      for (const item2 of [.0098, .0128]) {
        items.sweep(Array.from({
          length
        }, (first, second) => {
          const value40 = second / length * accessoriesValue8;
          return featuresHelper21(apply3(value34, Math.cos(value40) * .0108, item2), up4, Math.sin(value40) * .0066 * value6);
        }), () => [.001 * value6, .001 * value6], 3, {
          closed: true,
          up: up3
        });
      }
    }
    callback2(apply3(value34, 0, matches ? .0158 : .0192), up3, up4, .0036 * value6, .001 * value6);
  }
}
function accessoriesHelper45(x, y, z) {
  proportionsHelper1(x, y, z);
  x.fillStyle = shadeColor(z, colorBrightness(z) > .6 ? .55 : .45);
  for (let index = 0; index < y.h; index += .0105) {
    x.beginPath();
    proportionsHelper24([[0, index], [y.w, index + .0105 * .45], [y.w, index + .0105 * .66], [0, index + .0105 * .21]], true)(x);
    x.fill();
  }
}
function accessoriesHelper46(value, value2, value3, items, callback, callback2, callback3) {
  const {
    g: value4,
    b: value5,
    atlas
  } = value;
  const value6 = value5.h;
  const value7 = value2.color2 ?? "#2b2733";
  const value8 = .0118 * value6;
  const value9 = .0034 * value6;
  let result = 0;
  items.forEach((item, index) => {
    result += featuresHelper20(item, items[(index + 1) % items.length]);
  });
  const rect = atlas.rect(.014, result, 800, (drawing, y, drawing2) => {
    proportionsHelper1(drawing, y, value7);
    drawing.fillStyle = shadeColor(value7, 1.7);
    for (let index = 0; index < y.h; index += .011) {
      drawing.beginPath();
      proportionsHelper24([[y.w * .5, index], [y.w * .72, index + .0034], [y.w * .5, index + .0068], [y.w * .28, index + .0034]], true)(drawing);
      drawing.fill();
    }
    for (const item of [.1, .9]) {
      drawing.fillStyle = shadeColor(value7, .55);
      drawing.fillRect(y.w * item - 5e-4, 0, .001, y.h);
      drawing2.fillStyle = proportionsHelper23(.6);
      drawing2.fillRect(y.w * item - .001, 0, .002, y.h);
    }
  });
  value.dye(value7, .05, .35, .6, proportionsSettings2.nylon);
  callback(featuresHelper43(value4, items, items.map(item => featuresHelper42(value5.torso, item)), 6, (x, y, z) => {
    featuresHelper44(value9, .0011 * value6, 4)(y, z);
  }, {
    closed: true,
    skin: {
      rect,
      uv: (x, y, z) => {
        z[0] = .007 + .0064 * Math.cos(y * accessoriesValue8);
        z[1] = result * proportionsHelper3(x, .002, .998);
      }
    }
  }));
  const {
    m: value10,
    Y: up,
    N: value11
  } = callback2(items[0], value8 * 2.1, value8 * .62);
  const value12 = value4.begin();
  const value13 = featuresHelper21(value10, up, -.35 * value8);
  const value14 = 1.15;
  const value15 = featuresHelper21([accessoriesTable7[0] * Math.cos(value14), 0, 0], up, Math.sin(value14));
  const value16 = featuresHelper21([-accessoriesTable7[0] * Math.sin(value14), 0, 0], up, Math.cos(value14));
  value.dye(shadeColor(value7, .7), .1, .4, .6, proportionsSettings2.rubber);
  featuresHelper43(value4, [featuresHelper21(items[0], up, .004 * value6), featuresHelper21(items[0], up, -.007 * value6)], [value11], value.n(5, 6), (x, y, z) => {
    featuresHelper44(.0046 * value6, .0028 * value6, 4)(y, z);
  });
  value.dye(value2.color, .92, .88, .8, proportionsSettings2.metal);
  const value17 = value.n(10, 8);
  const items2 = [[-2.25, .5], [-.86, .5], ...Array.from({
    length: value17 + 1
  }, (first, second) => {
    const value23 = proportionsHelper5(Math.PI - .32, accessoriesValue8 + Math.PI / 2, second / value17);
    return [Math.cos(value23), Math.sin(value23)];
  }), [-.12, 1], [-.28, .6], [-.66, 1.04], [-2.25, 1.06]];
  featuresHelper58(value4, value13, value15, value16, items2.map(([item, item2]) => [item * value8, item2 * value8]), value8 * .6, value8 * .13, atlas.rect(.09, .09, 1100, (drawing, y, z) => {
    const ratio = y.w / 2;
    const apply2 = (first, second) => [ratio + first * value8, ratio - second * value8];
    const callback4 = featuresHelper56(value3.crew, ratio, ratio, value8 * .52);
    const value23 = shadeColor(value2.color, .45);
    proportionsHelper1(drawing, y, value2.color);
    drawing.strokeStyle = shadeColor(value2.color, .6);
    drawing.lineWidth = .0014;
    drawing.beginPath();
    drawing.arc(ratio, ratio, value8 * .76, 0, accessoriesValue8);
    drawing.stroke();
    proportionsHelper27(z, y, value26 => {
      value26.arc(ratio, ratio, value8 * .76, 0, accessoriesValue8);
    }, .003, -1.2);
    drawing.fillStyle = value23;
    drawing.beginPath();
    callback4(drawing);
    drawing.fill("evenodd");
    proportionsHelper28(z, y, callback4, -1);
    for (const item of [-2.05, -1.85, -1.65]) {
      drawing.fillStyle = value23;
      const [value24, value25] = apply2(item, 1);
      drawing.fillRect(value24, value25, .0012, value8 * .5);
    }
    drawing.fillStyle = "#ffffff";
    drawing.beginPath();
    drawing.ellipse(...apply2(-.42, -.46), value8 * .28, value8 * .1, -.8, 0, accessoriesValue8);
    drawing.fill();
  }));
  value.dye("#ff8a1f", .1, .4, .3, proportionsSettings2.plain);
  const value18 = featuresHelper21(featuresHelper21(value13, value15, -.33 * value8), value16, .82 * value8);
  value4.sweep([featuresHelper21(value18, value11, -.1 * value8), featuresHelper21(value18, value11, .1 * value8)], () => [value8 * .2, value8 * .2], value.n(4, 5), {
    up,
    round: true
  });
  value.dye(value2.color, .92, .88, .6, proportionsSettings2.metal);
  callback3(featuresHelper21(value13, up, value8 * 1.24), up, value11, value8 * .34, value8 * .08);
  if (value.detail > 1) {
    const value19 = .0072 * value6;
    const value20 = featuresHelper21(featuresHelper21(value13, accessoriesTable7, value8 * 1.25), up, value8 * .1);
    const value21 = featuresHelper21([.3, 0, 0], up, -.95);
    const value22 = featuresHelper17(featuresHelper18(value11, value21));
    const apply = (first, second) => [first * value19, second * value19];
    value.dye("#ffc94a", .92, .88, .6, proportionsSettings2.metal);
    featuresHelper58(value4, value20, value22, [-value21[0], -value21[1], -value21[2]], [...Array.from({
      length: 10
    }, (first, second) => {
      const value23 = proportionsHelper5(-1.25, Math.PI + 1.25, second / 9);
      return apply(Math.cos(value23), .6 + Math.sin(value23));
    }), apply(-.28, -.6), apply(-.28, -3), apply(0, -3.3), apply(.28, -3), apply(.28, -2.7), apply(.72, -2.7), apply(.72, -2.25), apply(.28, -2.25), apply(.28, -1.9), apply(.6, -1.9), apply(.6, -1.5), apply(.28, -1.5), apply(.28, -.6)], 9e-4 * value6, 4e-4 * value6);
  }
  callback(value4.end(value12), true);
}
function accessoriesHelper47(x, y, z, callback) {
  const {
    b: value,
    g: value2,
    skel
  } = x;
  const value3 = value.h;
  const fill = y.color2 ?? shadeColor(y.color, .8);
  const value4 = x.n(14, 10);
  const value5 = x.n(8, 6);
  const apply = (first, second) => [[first, .58], [proportionsHelper5(first, featuresHelper61(.7), .5), .58], [featuresHelper61(.7), .6], [featuresHelper61(.758), .72], [.845, 1.1], [.885, 1.72], [.925, 2.4]].map(([item2, item3], index2) => callback(item2, item3 * second, (.0052 - index2 * 1e-4) * value3));
  const values = featuresHelper41(skeletonHelper8([...apply(featuresHelper61(.555), 1), callback(.945, Math.PI, .006 * value3), ...apply(featuresHelper61(.598), -1).reverse()], 60), value4 * 2);
  const value6 = values.length - 1;
  const apply2 = value13 => 1 - proportionsHelper6(.12, .36, Math.abs(value13 - .5));
  const value7 = .13;
  let result = 0;
  for (let index = 0; index < value6; index++) {
    result += featuresHelper20(values[index], values[index + 1]);
  }
  const text = "#fff4dc";
  const rect = x.atlas.rect(value7, result, 520, (drawing, y2, drawing2) => {
    featuresHelper49(drawing, drawing2, y2, x.rnd, y.color, .01, [], .001);
    drawing.fillStyle = shadeColor(y.color, .86);
    for (let index2 = 0; index2 < 160; index2++) {
      const value13 = x.rnd.next() * y2.w;
      const value14 = x.rnd.next() * y2.h;
      drawing.fillRect(value13, value14, .0014, .0032);
    }
    for (const item2 of [0, 1]) {
      const apply5 = value15 => item2 ? value15 : y2.h - value15;
      const apply6 = (x2, y3, fillStyle) => {
        drawing.fillStyle = fillStyle;
        drawing.fillRect(-.01, Math.min(apply5(x2), apply5(x2 + y3)), y2.w + .02, y3);
        drawing2.fillStyle = proportionsHelper23(-.9);
        drawing2.fillRect(-.01, Math.min(apply5(x2), apply5(x2 + y3)), y2.w + .02, y3);
      };
      apply6(0, .012, shadeColor(y.color, .92));
      apply6(.022, .02, fill);
      apply6(.042, value7 / 4, text);
      apply6(.042 + value7 / 4, .02, fill);
      apply6(.072 + value7 / 4, .006, fill);
      drawing.fillStyle = fill;
      for (let index3 = 0; index3 < 8; index3++) {
        for (const item3 of [0, 1]) {
          if ((index3 + item3) % 2) {
            drawing.fillRect(index3 * value7 / 8, Math.min(apply5(.042 + item3 * value7 / 8), apply5(.042 + (item3 + 1) * value7 / 8)), value7 / 8, value7 / 8);
          }
        }
      }
      for (const item4 of [.0125, .022, .042 + value7 / 4 + .02]) {
        proportionsHelper29(drawing, drawing2, proportionsHelper24([[-.01, apply5(item4)], [y2.w + .01, apply5(item4)]]), {
          shade: shadeColor(y.color, .55)
        });
      }
      proportionsHelper30(drawing, drawing2, proportionsHelper24([[0, apply5(.009)], [y2.w, apply5(.009)]]), shadeColor(y.color, 1.3));
    }
    for (const item5 of [.07, .93]) {
      drawing.fillStyle = fill;
      drawing.fillRect(y2.w * item5 - .0032, .12, .0064, y2.h - .24);
    }
    if (y.text) {
      drawing.save();
      drawing.translate(y2.w * .53, .335);
      drawing.rotate(Math.PI / 2);
      drawing.scale(1, -1);
      proportionsHelper2(drawing, y.text, 0, 0, .062, .3, {
        fill,
        stroke: shadeColor(fill, .55),
        line: .003,
        tall: 1
      });
      drawing.restore();
    }
    featuresHelper51(drawing, drawing2, y2, featuresHelper56(z.crew, y2.w * .52, y2.h - .152, .027), fill, .01, .028, y2.w * .52, y2.h - .152);
    drawing.fillStyle = featuresHelper40(.32);
    drawing.fillRect(y2.w * .3, 0, .0055, y2.h);
    drawing.fillStyle = shadeColor(y.color, .5);
    drawing.fillRect(y2.w * .3, 0, .0014, y2.h);
  });
  x.dye(y.color, 0, .2, 1, proportionsSettings2.terry);
  const value8 = featuresHelper43(value2, values, values.map(item2 => featuresHelper42(value.drape, item2)), value5 * 2, (x2, y2, z2) => {
    const cosine = Math.cos(y2 * accessoriesValue8);
    const sine = Math.sin(y2 * accessoriesValue8);
    const value13 = apply2(x2);
    const value14 = proportionsHelper5(.0335, .0185, value13) * value3;
    const value15 = proportionsHelper5(.0036, .0085, value13) * value3;
    const value16 = Math.sign(cosine) * Math.abs(cosine) ** .62;
    const value17 = sine > 0 ? (.0046 * value13 + .0011) * value3 * Math.cos(value16 * 6.2 + 1.3 * Math.sin(x2 * 9)) * (1 - value16 * value16) + .0024 * value3 * proportionsHelper6(-.4, -.36, -value16) * (1 - .6 * value13) * proportionsHelper6(1, .94, Math.abs(value16)) : 0;
    z2[0] = value16 * value14;
    z2[1] = value15 * (sine > 0 ? 1.5 : .55) * Math.sign(sine) * Math.abs(sine) ** .5 + value17;
  }, {
    skin: {
      rect,
      uv: (x2, y2, z2) => {
        const cosine = Math.cos(y2 * accessoriesValue8);
        z2[0] = value7 / 2 + (value7 / 2 - .001) * Math.sign(cosine) * Math.abs(cosine) ** .62;
        z2[1] = result * proportionsHelper3(x2, .001, .999);
      }
    }
  });
  value2.weigh(value8, x.w.torso(1));
  for (const item of [1, -1]) {
    const apply3 = value13 => values[item > 0 ? Math.round(value6 * value13) : value6 - Math.round(value6 * value13)];
    const value9 = apply3(.24);
    const value10 = apply3(.12);
    const value11 = skel.add(`towel${item}0`, facesValue1.chest, value9);
    const value12 = skel.add(`towel${item}1`, value11, value10);
    const apply4 = value13 => value2.pos[value13 * 3] * item > 0 && value2.pos[value13 * 3 + 2] > 0 ? value2.pos[value13 * 3 + 1] : 9;
    x.springs.add([value11, value12], apply3(0), {
      stiff: 140,
      drag: 6,
      air: .3,
      radius: .01,
      limit: 1.1,
      firm: 3,
      lies: true,
      wall: [0, 0, 1],
      wave: [0, 0, 1]
    });
    x.share(value2, value8, value11, value13 => proportionsHelper6(value9[1] + .01 * value3, value9[1] - .03 * value3, apply4(value13)));
    x.share(value2, value8, value12, value13 => proportionsHelper6(value10[1] + .02 * value3, value10[1] - .02 * value3, apply4(value13)));
  }
}
function accessoriesHelper48(x, y, callback, callback2) {
  const {
    b: value,
    g: value2,
    skel
  } = x;
  const value3 = value.h;
  const value4 = y.color2 ?? shadeColor(y.color, .7);
  const value5 = skeletonHelper2(facesValue1.chest, facesValue1.neck, (first, second) => .55 * proportionsHelper6(callback2(.81), callback2(.87), second));
  const apply = (first, second) => x.atlas.rect(first, second, 480, (drawing, y2, z) => {
    proportionsHelper1(drawing, y2, y.color);
    for (let index4 = .03; index4 < y2.h; index4 += .115) {
      drawing.fillStyle = value4;
      drawing.fillRect(-.01, index4, y2.w + .02, .05);
      drawing.fillStyle = shadeColor(value4, .72);
      drawing.fillRect(-.01, index4 + .02, y2.w + .02, .01);
    }
    featuresHelper48(drawing, z, y2, .0085, 1.1, featuresHelper40(.34));
  });
  x.dye(y.color, 0, .25, 1, proportionsSettings2.knit);
  const value6 = x.n(20, 14);
  const value7 = x.n(8, 7);
  const value8 = .5;
  const value9 = accessoriesValue8 + 2.85;
  const apply2 = value24 => proportionsHelper6(accessoriesValue8 - 1.9, accessoriesValue8 - .2, value24);
  const value10 = featuresHelper41(Array.from({
    length: 61
  }, (first, second) => {
    const value24 = proportionsHelper5(value8, value9, second / 60);
    const value25 = apply2(value24);
    const value26 = .5 - .5 * Math.cos(value24);
    const value27 = value.neckR + proportionsHelper5(.0125 + .0135 * value25, .0125 + .01 * value25, value26) * value3;
    return [Math.sin(value24) * value27 * 1.1, proportionsHelper5(callback2(.838) - .026 * value3 * value25, callback2(.858) + .004 * value3 * value25, value26) + .008 * value3 * Math.sin(value24) * (1 - value25), Math.cos(value24) * value27 + proportionsHelper5(.009, -.005, value26) * value3];
  }), value6);
  let result = 0;
  for (let index = 0; index < value6; index++) {
    result += featuresHelper20(value10[index], value10[index + 1]);
  }
  const rect = apply(.2, result);
  const value11 = featuresHelper43(value2, value10, [[0, 1, 0]], value7, (x2, y2, z) => {
    const value24 = y2 * accessoriesValue8;
    const minValue = Math.min(1, .55 + 4 * Math.min(x2, 1 - x2));
    const value25 = 1 + .13 * Math.cos(value24 * 5 + 2.4 * Math.sin(x2 * 13)) + .05 * Math.cos(value24 * 3 - x2 * 21);
    z[0] = Math.cos(value24) * .0185 * value3 * value25 * minValue;
    z[1] = Math.sin(value24) * .0225 * value3 * value25 * minValue;
  }, {
    skin: {
      rect,
      uv: (x2, y2, z) => {
        z[0] = .2 * proportionsHelper3(y2, .004, .996);
        z[1] = result * proportionsHelper3(x2, .002, .998);
      }
    }
  });
  value2.weigh(value11, value5);
  value2.tint(value11, (x2, y2, z, w) => {
    const value24 = value7 + 1;
    const value25 = w - value11.v0;
    if (value25 >= (value6 + 1) * value24) {
      return .8;
    }
    const ratio = Math.floor(value25 / value24) / value6;
    const value26 = value25 % value24 / value7 * accessoriesValue8;
    return proportionsHelper5(.6, 1.04, proportionsHelper6(-.9, .35, Math.cos(value26 * 5 + 2.4 * Math.sin(ratio * 13)))) * proportionsHelper5(.74, 1, proportionsHelper6(-.8, .3, value2.nrm[w * 3 + 1]));
  });
  for (const [item, item2, item3, item4] of [[.46, .85, featuresHelper61(.585), 1], [2.75, .92, featuresHelper61(.66), -1]]) {
    const value12 = x.n(8, 5);
    const value13 = x.n(6, 5);
    const items = featuresHelper41(skeletonHelper8([0, .25, .55, 1].map(item7 => callback(proportionsHelper5(item2, item3, item7), item - .06 * item4 * item7, (.022 - .0165 * proportionsHelper6(0, .6, item7)) * value3)), 20), value12);
    const apply3 = value24 => proportionsHelper5(.019, .0285, proportionsHelper6(0, .7, value24)) * value3;
    let result2 = 0;
    for (let index2 = 0; index2 < value12; index2++) {
      result2 += featuresHelper20(items[index2], items[index2 + 1]);
    }
    const value14 = value2.begin();
    const value15 = featuresHelper43(value2, items, items.map(item7 => featuresHelper42(value.drape, item7)), value13 * 2, (x2, y2, z) => {
      const cosine = Math.cos(y2 * accessoriesValue8);
      const sine = Math.sin(y2 * accessoriesValue8);
      const value24 = Math.sign(cosine) * Math.abs(cosine) ** .6;
      z[0] = value24 * apply3(x2);
      z[1] = Math.sign(sine) * Math.abs(sine) ** .5 * .0046 * value3 + (sine > 0 ? 1 : .4) * proportionsHelper5(.0052, .0026, x2) * value3 * Math.cos(value24 * 5.4 + item4 + .8 * x2) * (1 - value24 * value24 * .7);
    }, {
      skin: {
        rect: apply(.11, result2),
        uv: (x2, y2, z) => {
          const cosine = Math.cos(y2 * accessoriesValue8);
          z[0] = .055 + .0545 * Math.sign(cosine) * Math.abs(cosine) ** .6;
          z[1] = result2 * proportionsHelper3(1 - x2, .002, .998);
        }
      }
    });
    value2.tint(value15, (x2, y2, z, w) => proportionsHelper5(.72, 1, proportionsHelper6(0, .16, Math.floor((w - value15.v0) / (value13 * 2 + 1)) / value12)));
    const item5 = items[value12];
    const value16 = featuresHelper17(featuresHelper21(item5, items[value12 - 1], -1));
    const up = featuresHelper17(featuresHelper18(featuresHelper42(value.drape, item5), value16));
    const value17 = x.n(3, 4);
    for (let index3 = 0; index3 < value17; index3++) {
      const value18 = (index3 + .5) / value17 * 2 - 1;
      const value19 = featuresHelper21(item5, up, value18 * apply3(1) * .92);
      const value20 = (.021 + .004 * Math.sin(index3 * 2.7 + item4)) * value3;
      const value21 = apply3(1) / value17 * .86;
      x.dye(index3 % 3 === 1 ? value4 : y.color, 0, .25, .7, proportionsSettings2.hair);
      value2.sweep([featuresHelper21(value19, value16, -.001 * value3), featuresHelper21(value19, value16, .0035 * value3), featuresHelper21(value19, value16, .006 * value3), featuresHelper21(featuresHelper21(value19, value16, value20 * .6), up, value18 * .002 * value3), featuresHelper21(featuresHelper21(value19, value16, value20), up, value18 * .003 * value3)], (first, second) => {
        const value24 = [.7, 1, .62, .95, .5][second] * value21;
        return [value24, value24 * .75];
      }, x.n(3, 4), {
        up
      });
    }
    x.dye(y.color, 0, .25, 1, proportionsSettings2.knit);
    value2.end(value14);
    const item6 = items[value12 >> 1];
    const value22 = skel.add(`scarf${item4}0`, facesValue1.chest, items[1]);
    const value23 = skel.add(`scarf${item4}1`, value22, item6);
    x.springs.add([value22, value23], item5, {
      stiff: 135,
      drag: 5,
      air: .45,
      radius: .01,
      limit: 1.1,
      firm: 3,
      lies: item4 > 0,
      wall: [0, 0, item4],
      wave: [0, 0, item4]
    });
    value2.weigh(value14, skeletonHelper2(value22, value23, (first, second) => proportionsHelper6(item6[1] + .012 * value3, item6[1] - .012 * value3, second)));
  }
}
const accessoriesValue9 = Math.PI * 2;
const accessoriesLimit3 = 9.81;
const accessoriesLimit4 = 24;
const accessoriesValue10 = 1 / 120;
const accessoriesLimit5 = 45;
const accessoriesLimit6 = .03;
const accessoriesLimit7 = .005;
const accessoriesObject5 = new Vector3();
const accessoriesObject6 = new Matrix4();
const accessoriesObject7 = new Quaternion();
let AccessoriesController2 = class {
  constructor(bone, rows, cols, callback) {
    this.bone = bone;
    this.rows = rows;
    this.cols = cols;
    const float64Array2 = new Float64Array(6);
    let wide = 0;
    this.foot = new Float32Array(rows + 1);
    this.sin = new Float32Array(rows + 1);
    this.cos = new Float32Array(rows + 1);
    this.R = new Float32Array((rows + 1) * cols);
    for (let index16 = 0; index16 <= rows; index16++) {
      for (let index17 = 0; index17 < cols; index17++) {
        this.R[index16 * cols + index17] = callback(index16, index17 / cols * accessoriesValue9, float64Array2);
      }
      this.foot[index16] = float64Array2[1];
      this.sin[index16] = float64Array2[4];
      this.cos[index16] = Math.hypot(float64Array2[3], float64Array2[5]);
      for (let index18 = 0; index18 < cols; index18++) {
        wide = Math.max(wide, this.R[index16 * cols + index18] * this.cos[index16]);
      }
    }
    this.wide = wide;
  }
  foot;
  sin;
  cos;
  R;
  wide;
  n = new Float64Array(3);
  q = new Float64Array(4);
  level(first, second) {
    return this.foot[first] + second * this.sin[first] / this.cos[first];
  }
  along() {
    const {
      rows,
      cols,
      cos,
      R: value4,
      q: value5
    } = this;
    const value6 = value5[0];
    const value7 = value5[1];
    const value8 = value5[2];
    const magnitude = Math.sqrt(value6 * value6 + value8 * value8);
    if (value7 <= this.level(0, magnitude) || value7 >= this.level(rows, magnitude)) {
      value5[3] = magnitude;
      return;
    }
    let result2 = 0;
    let rows2 = rows;
    for (; rows2 - result2 > 1;) {
      const value9 = result2 + rows2 >> 1;
      if (this.level(value9, magnitude) <= value7) {
        result2 = value9;
      } else {
        rows2 = value9;
      }
    }
    const value10 = this.level(result2, magnitude);
    const ratio = (value7 - value10) / (this.level(rows2, magnitude) - value10 || 1);
    const value11 = (Math.atan2(value6, value8) / accessoriesValue9 + 1) % 1 * cols;
    const minValue = Math.min(cols - 1, Math.floor(value11));
    const value12 = (minValue + 1) % cols;
    value5[3] = magnitude / proportionsHelper5(cos[result2], cos[rows2], ratio) - proportionsHelper5(proportionsHelper5(value4[result2 * cols + minValue], value4[result2 * cols + value12], value11 - minValue), proportionsHelper5(value4[rows2 * cols + minValue], value4[rows2 * cols + value12], value11 - minValue), ratio);
  }
  near() {
    const {
      n: value4,
      q: value5
    } = this;
    const value6 = .006;
    const value7 = value5[0];
    const value8 = value5[1];
    const value9 = value5[2];
    this.along();
    const value10 = value5[3];
    value5[0] = value7 + value6;
    this.along();
    value4[0] = (value5[3] - value10) / value6;
    value5[0] = value7;
    value5[1] = value8 + value6;
    this.along();
    value4[1] = (value5[3] - value10) / value6;
    value5[1] = value8;
    value5[2] = value9 + value6;
    this.along();
    value4[2] = (value5[3] - value10) / value6;
    value5[2] = value9;
    const value11 = Math.sqrt(value4[0] * value4[0] + value4[1] * value4[1] + value4[2] * value4[2]) || 1;
    value4[0] /= value11;
    value4[1] /= value11;
    value4[2] /= value11;
    value5[3] = value10 / value11;
  }
  section(x, y, z) {
    const {
      rows,
      cols,
      cos,
      R: value4,
      n: value5
    } = this;
    const magnitude = Math.sqrt(x * x + z * z);
    let result2 = 0;
    for (; result2 < rows && this.level(result2, magnitude) < y;) {
      result2++;
    }
    const value6 = result2 * cols;
    const value7 = cos[result2];
    value5[0] = Math.max(.05, Math.max(value4[value6 + (cols >> 2)], value4[value6 + (cols * 3 >> 2)]) * value7);
    value5[1] = Math.max(.05, value4[value6] * value7);
    value5[2] = Math.max(.05, value4[value6 + (cols >> 1)] * value7);
    return value5;
  }
  gap(x, y, z) {
    const {
      q: value4
    } = this;
    value4[0] = x;
    value4[1] = y;
    value4[2] = z;
    this.near();
    return value4[3];
  }
  push(value4) {
    const {
      n: value5,
      q: value6
    } = this;
    value6[0] = value4[0];
    value6[1] = value4[1];
    value6[2] = value4[2];
    this.near();
    const value7 = value4[3] - value6[3];
    const value8 = Math.abs(value5[2]);
    if (value7 <= 0 || value8 <= .3) {
      return false;
    }
    const magnitude = Math.sqrt(value4[0] * value4[0] + value4[2] * value4[2]);
    const value9 = proportionsHelper6(.3, .6, value8) * proportionsHelper6(value4[4], value4[4] * .5, value7) * proportionsHelper6(0, accessoriesLimit6, Math.min(this.level(this.rows, magnitude) - value4[1], value4[1] - this.level(0, magnitude)));
    if (value9 <= 0) {
      return false;
    }
    value4[2] += Math.sign(value5[2]) * value9 * Math.min(value7 / value8, value4[5]);
    return true;
  }
};

export { AccessoriesController2, AthleteExpression, FacialDeformation, accessoriesHelper16, accessoriesHelper29, accessoriesHelper3, accessoriesHelper42, accessoriesHelper7, accessoriesLimit3, accessoriesLimit4, accessoriesLimit5, accessoriesLimit7, accessoriesObject5, accessoriesObject6, accessoriesObject7, accessoriesValue10, buildAthleteProps }
