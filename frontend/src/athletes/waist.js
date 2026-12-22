// Aprons, belts and tied shirts. Assemble the accessories around the body. See issues 077.

import { addScaledPoint, normalizePoint, pointDistance } from './vectors.js'
import { clampBodyValue, mixBodyValue, smoothBodyFalloff, smoothBodyStep } from './fields.js'
import { colorBrightness, fillAtlasPatch, paintAthleteNumber, shadeColor } from './atlas.js'
import { torsoLevel } from './fabric.js'
import { fabricIndex } from './weave.js'
import { blurReliefFill, paintClothSeam, paintClothStitches, polylinePath, quadraticPath } from './seams.js'
import { clothShadow, resamplePath, superellipseProfile, sweepProfile } from './sweep.js'
import { SurfaceWeightSampler, extrudeOutline } from './attachments.js'
import { singleBoneSampler, twoBoneSampler } from './weights.js'
import { athleteBoneIndex } from './skeleton.js'
import { sampleCatmullRom } from './head.js'
import { crewCrestPath, shadeFabricEdges } from './trim.js'
import { Matrix4 } from 'three'
import { buildArmAccessories } from './arms.js'
import { applySleeveDepthBias } from './arm-depth.js'
import { buildLegAccessories } from './legs.js'
import { buildRunningBlade } from './blade.js'
import { buildNeckAccessories } from './accessories.js'
import { buildAthleteProps } from './props.js'

const waistFullTurn = Math.PI * 2;
const paintApronPepper = (drawing, y, z, w) => {
  drawing.strokeStyle = "#2f8a3a";
  drawing.lineWidth = w * .17;
  drawing.lineCap = "round";
  drawing.beginPath();
  drawing.moveTo(y + w * .02, z - w * .62);
  drawing.quadraticCurveTo(y + w * .02, z - w * .95, y - w * .24, z - w * 1.1);
  drawing.stroke();
  drawing.fillStyle = "#2f8a3a";
  drawing.beginPath();
  drawing.ellipse(y + w * .02, z - w * .6, w * .4, w * .2, .06, 0, waistFullTurn);
  drawing.fill();
  return value => {
    value.moveTo(y - w * .36, z - w * .5);
    value.bezierCurveTo(y - w * .62, z + w * .12, y - w * .22, z + w * .72, y + w * .62, z + w * 1);
    value.bezierCurveTo(y + w * .3, z + w * .6, y + w * .42, z + w * .1, y + w * .4, z - w * .48);
    value.quadraticCurveTo(y + w * .02, z - w * .34, y - w * .36, z - w * .5);
  };
};
const pathRadialNormals = items => items.map(item => normalizePoint([item[0], 0, item[2]]));
const measureAccessoryPath = (values, second = false) => {
  let result = 0;
  for (let index = 1; index < values.length; index++) {
    result += pointDistance(values[index], values[index - 1]);
  }
  if (second) {
    return result + pointDistance(values[0], values[values.length - 1]);
  }
  return result;
};
const tintLowerEdge = (x, y, z, w = .3) => {
  x.g.tint({
    ...y,
    v0: y.v1 - z - 1
  }, () => w);
};
// Build the tied shirt and apron with hanging hem panels, then sample the waist surface for the belt builder that attaches swinging tools to the hips.
function* buildWaistAccessories(outfit, accessories, garmentFit, athlete, excludedMeshRange) {
  if (!accessories.waist_shirt && !accessories.apron && !accessories.tool_belt) {
    return;
  }
  const {
    b: body,
    g: mesh
  } = outfit;
  const height = body.h;
  const torsoRay = new Float64Array(6);
  const outerRadius = (x, y, z) => Math.max(outfit.trunk.r(x, y) + .0125 * height, garmentFit.over(x, y) + .004 * height) + z;
  const pointAtWaist = (x, y, z) => {
    const value2 = outerRadius(x, y, z);
    outfit.trunk.ray(x, y, torsoRay);
    return [torsoRay[3] * value2, torsoRay[1], torsoRay[5] * value2 + torsoRay[2]];
  };
  const waistLoop = (x, y, length, w = 0) => Array.from({
    length
  }, (first, second) => {
    const value2 = second / length * waistFullTurn;
    return pointAtWaist(x - w * (.5 + .5 * Math.cos(value2)), value2, y);
  });
  const buildWaistPanel = value2 => outfit.shirt({
    top: () => value2.top,
    hem: value2.hem,
    ease: (first, second) => Math.max(outerRadius(first, second, (value2.lift ?? .003) * height + value2.flare * height * smoothBodyStep(value2.top, value2.hem(second), first)), value2.on ? value2.on(first, second) + .0068 * height : 0) - outfit.trunk.r(first, second),
    slope: .02,
    folds: value2.folds,
    open: value2.open,
    rows: 7,
    cols: 23,
    weigh: value2.weigh,
    lining: .12,
    ...(value2.at && value2.cloth && {
      hang: {
        from: value2.from ?? value2.top - .02,
        at: value2.at,
        o: value2.cloth
      }
    })
  }, value2.dens, value2.paint);
  if (accessories.waist_shirt) {
    const waist_shirt = accessories.waist_shirt;
    const value = waist_shirt.color2 ?? shadeColor(waist_shirt.color, .7);
    const top = torsoLevel(.556);
    const callback = body.y;
    outfit.dye(waist_shirt.color, 0, .25, 1, fabricIndex.cotton);
    buildWaistPanel({
      on: outfit.outline(),
      top,
      hem: value2 => mixBodyValue(torsoLevel(.385), torsoLevel(.425), smoothBodyStep(.5, 1.7, Math.abs((value2 % waistFullTurn + waistFullTurn) % waistFullTurn - Math.PI))),
      flare: .004,
      dens: 520,
      folds: 1.3,
      weigh: outfit.w.torso(.35),
      open: (x, y, z) => z - mixBodyValue(-.045 * height, .022 * height, smoothBodyStep(callback(.41), callback(.55), y)),
      paint: (x, y, z, w) => {
        paintWaistShirt(x, y, waist_shirt.color, value);
        const value2 = polylinePath(Array.from({
          length: z.hem.length / 2
        }, (first, second) => [z.hem[second * 2], y.h - z.hem[second * 2 + 1] - .013]));
        paintClothStitches(x, w, value2, shadeColor(value, .6));
        x.fillStyle = clothShadow(.16);
        for (const item of [-.012, .012]) {
          paintClothSeam(x, w, quadraticPath([[z.back + item, 0], [z.back + item * 1.4, y.h * .4], [z.back + item * 2.2, y.h]]), {
            shade: shadeColor(value, .62)
          });
        }
      },
      at: [1.75, 2.45, 3.15, 3.85, 4.55].map(item => item - .01),
      cloth: {
        stiff: 48,
        damp: 3,
        air: .4,
        puff: .7,
        hold: 90,
        give: .006,
        flare: 1.4,
        twist: .6,
        bunch: .8,
        wide: 1.2,
        slap: .35
      }
    });
    yield;
    buildTiedShirtKnot(outfit, waist_shirt.color, value, waistLoop(top - .01, 5e-4 * height, outfit.n(25, 16), .05));
  }
  if (accessories.apron) {
    yield;
    yield* buildApron(outfit, accessories.apron, athlete, waistLoop, buildWaistPanel);
  }
  if (!accessories.tool_belt) {
    return;
  }
  const waistSurface = new SurfaceWeightSampler(mesh, body.y(.3), body.y(.6), excludedMeshRange);
  yield;
  yield* buildToolBelt(outfit, accessories.tool_belt, pointAtWaist, waistLoop, waistSurface);
}
// Skin the knot to the hips and hang two waving tails from separate two-bone chains with a forward wall, thigh contact and a 1.35 radian base limit.
function buildTiedShirtKnot(outfit, baseColor, checkColor, waistPath) {
  const {
    g: mesh,
    b: body,
    skel: skeleton
  } = outfit;
  const height = body.h;
  const pathLength = measureAccessoryPath(waistPath, true);
  const crossSectionSteps = outfit.n(7, 6);
  const pointCount = waistPath.length;
  const twistCount = 14;
  const endScale = value11 => 1 - .3 * smoothBodyFalloff(Math.min(value11, 1 - value11), 0, .035);
  const makePlaidRect = (x, y, z) => outfit.atlas.rect(x, y, 460, (drawing, second) => {
    drawing.save();
    drawing.transform(1, 0, z, 1, 0, 0);
    drawing.translate(-second.w - second.h * z, 0);
    paintWaistShirt(drawing, {
      ...second,
      w: second.w * 3 + second.h * z * 2
    }, baseColor, checkColor);
    drawing.restore();
  });
  const twistWave = (first, second) => Math.cos(3 * second * waistFullTurn - twistCount * waistFullTurn * first);
  outfit.dye(baseColor, 0, .25, 1, fabricIndex.cotton);
  const waistBand = sweepProfile(mesh, waistPath, pathRadialNormals(waistPath), crossSectionSteps, (x, y, z) => {
    const value11 = y * waistFullTurn;
    const value12 = (1 + .15 * twistWave(x, y) + .05 * Math.cos(5 * value11 + waistFullTurn * 5 * x)) * endScale(x);
    z[0] = Math.cos(value11) * .0178 * height * value12;
    z[1] = (Math.sin(value11) * .0108 + .0062) * height * value12;
  }, {
    closed: true,
    skin: {
      rect: makePlaidRect(.11, pathLength, .42),
      uv: (x, y, z) => {
        z[0] = .11 * clampBodyValue(y, .004, .996);
        z[1] = pathLength * clampBodyValue(x, .002, .998);
      }
    }
  });
  mesh.tint(waistBand, (x, y, z, w) => {
    const value11 = w - waistBand.v0;
    const value12 = crossSectionSteps + 1;
    return mixBodyValue(.58, 1.04, smoothBodyStep(-1, .15, twistWave(Math.floor(value11 / value12) / pointCount, value11 % value12 / crossSectionSteps))) * mixBodyValue(.74, 1, smoothBodyStep(-.7, .3, mesh.nrm[w * 3 + 1]));
  });
  mesh.weigh(waistBand, singleBoneSampler(athleteBoneIndex.hips));
  const knotOrigin = addScaledPoint(waistPath[0], [.003 * height, -.002 * height, .0105 * height]);
  const knotPoint = (x, y, z) => addScaledPoint(knotOrigin, [x * height, y * height, z * height]);
  const knotStart = mesh.begin();
  const knotRect = makePlaidRect(.09, .22, .2);
  const sweepFabric = (value11, value12, value13, callback, callback2, callback3, value14) => sweepProfile(mesh, value11, value12, value13, (x, y, z) => {
    const value15 = y * waistFullTurn;
    const cosine = Math.cos(value15);
    const sine = Math.sin(value15);
    const value16 = Math.sign(cosine) * Math.abs(cosine) ** .7;
    z[0] = value16 * callback(x) * height;
    z[1] = (Math.sign(sine) * Math.abs(sine) ** .6 * callback2(x) + (sine > 0 ? 1 : .3) * callback3(x) * Math.cos(value16 * 5.2 + x * 1.4) * (1 - value16 * value16 * .6)) * height;
  }, {
    skin: {
      rect: knotRect,
      uv: (x, y, z) => {
        z[0] = .045 + .044 * Math.cos(y * waistFullTurn);
        z[1] = value14 * clampBodyValue(1 - x, .004, .996);
      }
    }
  });
  mesh.map(mesh.sweep([knotPoint(-.0175, .002, -.004), knotPoint(-.008, .001, 0), knotPoint(.008, 0, 0), knotPoint(.0175, .001, -.004)], () => [.0148 * height, .0118 * height], outfit.n(6, 6), {
    round: true,
    up: [0, 0, 1]
  }), knotRect, (item3, index, item4, item5, item6) => {
    item6[0] = clampBodyValue(.045 + index - knotOrigin[0], .002, .088);
    item6[1] = clampBodyValue(.1 + item4 - knotOrigin[1], .002, .218);
  });
  const knotPath = sampleCatmullRom([knotPoint(-.0085, .0165, -.006), knotPoint(-.0062, .0168, .005), knotPoint(-.0015, .007, .0142), knotPoint(.0045, -.009, .0135), knotPoint(.009, -.019, .004), knotPoint(.0095, -.022, -.004)], outfit.n(5, 5));
  sweepFabric(knotPath, knotPath.map(item3 => normalizePoint(addScaledPoint(item3, addScaledPoint(knotOrigin, [0, 0, -.006 * height]), -1))), outfit.n(6, 5), () => .0118, () => .0042, () => .0011, .09);
  mesh.tint(mesh.end(knotStart), (x, y, z, w) => mixBodyValue(.7, 1.03, smoothBodyStep(-.8, .3, mesh.nrm[w * 3 + 1] + (y - knotOrigin[1]) / (.03 * height))));
  mesh.weigh(knotStart, singleBoneSampler(athleteBoneIndex.hips));
  for (const [item, item2] of [[1, .152], [-1, .128]]) {
    const value = outfit.n(7, 5);
    const value2 = outfit.n(5, 4);
    const value3 = resamplePath(sampleCatmullRom([knotPoint(item * .001, .001, .001), knotPoint(item * .022, -item2 * .24, .0105), knotPoint(item * .033, -item2 * .62, .0115), knotPoint(item * .035, -item2, .007)], 18), value);
    const value4 = mesh.begin();
    const value5 = .8;
    const value6 = sweepFabric(value3, [[0, 0, 1]], value2 * 2, value11 => mixBodyValue(.0062, .0205, smoothBodyStep(0, .42, value11) ** .8) * (value11 > value5 ? .94 : 1) + .0014 * smoothBodyFalloff(value11, value5 - .05, .05), value11 => mixBodyValue(.0068, .0058, value11) + (value11 > value5 ? .001 : .0022 * smoothBodyFalloff(value11, value5 - .07, .06)), value11 => mixBodyValue(.0034, .0012, smoothBodyStep(0, .6, value11)) * (value11 > value5 ? .15 : 1), .21);
    mesh.tint(value6, (x, y, z, w) => {
      const ratio = Math.floor((w - value6.v0) / (value2 * 2 + 1)) / value;
      return mixBodyValue(.62, 1, smoothBodyStep(0, .14, ratio)) * (ratio > value5 - .04 && ratio < value5 + .02 ? .72 : 1);
    });
    tintLowerEdge(outfit, value6, value2 * 2);
    outfit.dye(colorBrightness(baseColor) > .6 ? shadeColor(checkColor, .8) : "#fff4de", .2, .6, .4, fabricIndex.plain);
    const value7 = addScaledPoint(value3[value], [item * -.009 * height, .011 * height, .0068 * height]);
    mesh.sweep([value7, addScaledPoint(value7, [0, 0, .0018 * height])], () => [.0032 * height, .0032 * height], outfit.n(5, 5), {
      up: [0, 1, 0],
      round: "end"
    });
    mesh.end(value4);
    const value8 = value3[value >> 1];
    const value9 = skeleton.add(`knot${item}0`, athleteBoneIndex.hips, value3[0]);
    const value10 = skeleton.add(`knot${item}1`, value9, value8);
    outfit.springs.add([value9, value10], value3[value], {
      stiff: 85,
      drag: 4.2,
      air: .7,
      limit: 1.35,
      firm: 4,
      radius: .012,
      wall: [0, 0, 1],
      over: true,
      wave: [0, 0, 1]
    });
    mesh.weigh(value4, twoBoneSampler(value9, value10, (first, second) => smoothBodyStep(value8[1] + .015 * height, value8[1] - .015 * height, second)));
    outfit.dye(baseColor, 0, .25, 1, fabricIndex.cotton);
  }
}
function* buildApron(value, value2, value3, callback, callback2) {
  const {
    b: value4,
    g: value5
  } = value;
  const value6 = value4.h;
  const callback3 = value4.y;
  const value7 = value2.color2 ?? shadeColor(value2.color, .7);
  const top = torsoLevel(.572);
  const value8 = .105 * value6;
  const shade = shadeColor(value2.color, .55);
  const matches = value2.kind === "pepper";
  value.dye(value2.color, 0, .25, 1, fabricIndex.denim);
  const apply = value20 => value6 * mixBodyValue(-.013, .02, smoothBodyStep(callback3(.55), callback3(.42), value20));
  const on = value.outline();
  const callback4 = value.w.torso(1);
  const apply2 = value20 => callback2({
    on,
    top,
    hem: value21 => torsoLevel(.404) + .03 * smoothBodyStep(.35, .85, Math.abs(Math.atan2(Math.sin(value21), Math.cos(value21)))),
    flare: .012,
    lift: value20 > 0 ? .0082 : .0052,
    dens: 620,
    folds: .7,
    open: (x, y, z) => z < 0 ? .03 : Math.max(Math.abs(x) - value8 - .012 * value6 * smoothBodyStep(callback3(.55), callback3(.44), y), apply(y) - value20 * x),
    weigh: (x, y, z, w) => callback4(value20 * Math.max(.03 * value6, value20 * x), y, z, w),
    from: torsoLevel(.55),
    at: value20 > 0 ? [.12, .5, .88] : [-.88, -.5, -.12],
    cloth: {
      stiff: 120,
      damp: 5,
      air: .2,
      puff: .2,
      hold: 60,
      give: .004,
      flare: .32,
      twist: .3,
      bunch: .9,
      wide: 1.6,
      slap: .1
    },
    paint: (x, y, z, w) => {
      fillAtlasPatch(x, y, value2.color);
      const front = z.front;
      const apply7 = value23 => polylinePath(Array.from({
        length: z.hem.length / 2
      }, (first, second) => [z.hem[second * 2], y.h - z.hem[second * 2 + 1] - value23]));
      x.strokeStyle = value7;
      x.lineWidth = .022;
      for (const item7 of [apply7(.006), polylinePath([[front + value20 * (value8 + .004), 0], [front + value20 * (value8 + .012 * value6 * .6), y.h]]), polylinePath(Array.from({
        length: 9
      }, (first, second) => [front + value20 * apply(mixBodyValue(callback3(.555), callback3(.405), second / 8)), y.h * second / 8]))]) {
        x.beginPath();
        item7(x);
        x.stroke();
      }
      paintClothSeam(x, w, apply7(.02), {
        shade
      });
      for (const [item8, item9, item10] of [[-.055, .8, .011], [-.04, .84, .005], [.07, .72, .007], [.062, .9, .004]]) {
        x.fillStyle = "rgba(214,72,20,.4)";
        x.beginPath();
        x.ellipse(front + item8, y.h * item9, item10, item10 * .8, .5, 0, waistFullTurn);
        x.fill();
      }
      if (matches && value20 > 0) {
        const value21 = front + .068;
        const value22 = y.h * .5;
        const apply8 = value23 => {
          value23.moveTo(value21 + .038, value22);
          value23.arc(value21, value22, .038, 0, waistFullTurn);
        };
        x.fillStyle = clothShadow(.3);
        x.beginPath();
        x.arc(value21 + .001, value22 + .003, .039, 0, waistFullTurn);
        x.fill();
        x.fillStyle = value7;
        x.beginPath();
        apply8(x);
        x.fill();
        blurReliefFill(w, y, apply8, 1.2);
        x.strokeStyle = "#ffd23f";
        x.lineWidth = .0036;
        x.beginPath();
        x.arc(value21, value22, .032, 0, waistFullTurn);
        x.stroke();
        paintAthleteNumber(x, "9", value21, value22, .043, .05, {
          fill: "#fffaf0",
          tall: 1
        });
      }
    }
  });
  apply2(1);
  yield;
  const value9 = apply2(-1);
  yield;
  const float64Array = new Float64Array(3);
  const apply3 = (x, y, z) => {
    value9.at(x, y, float64Array);
    const value20 = Math.hypot(float64Array[0], float64Array[2]) || 1;
    return [float64Array[0] + float64Array[0] / value20 * z, float64Array[1], float64Array[2] + float64Array[2] / value20 * z];
  };
  const value10 = -.55;
  const value11 = -.028;
  const nv = value5.nv;
  const apply4 = (value20, value21, value22, value23, value24) => [apply3(value22, value20, value24), apply3(mixBodyValue(value22, value23, .5), (value20 + value21) / 2, value24 + .001 * value6), apply3(value23, value21, value24 + .003 * value6)];
  if (value.detail > 0) {
    for (const [item, item2, item3] of [[.2, .27, 0], [.24, .33, .008]]) {
      value.dye(value7, .25, .7, .6, fabricIndex.plain);
      value5.sweep(apply4(item + value10, item2 + value10, torsoLevel(.485 + value11), torsoLevel(.553 + value11 + item3), .0024 * value6), value20 => [mixBodyValue(.0014, .0022, value20) * value6, mixBodyValue(.0014, .0022, value20) * value6], value.n(3, 4), {
        up: [0, 0, 1],
        round: true
      });
    }
    value.dye("#fffaf0", 0, .3, .7, fabricIndex.plain);
    const rect = value.atlas.rect(.05, .07, 700, (drawing, second) => {
      fillAtlasPatch(drawing, second, "#fffaf0");
      drawing.fillStyle = "#7fb2d8";
      for (let index2 = .012; index2 < second.h; index2 += .0085) {
        drawing.fillRect(.004, index2, second.w - .008, .0012);
      }
      drawing.fillStyle = value7;
      drawing.fillRect(0, 0, second.w, .006);
      paintAthleteNumber(drawing, "2X HOT", second.w * .5, .018, .0085, second.w * .8, {
        fill: "#33293d",
        tall: 1
      });
    });
    const value12 = apply3(torsoLevel(.541 + value11), value10 - .17, .0034 * value6);
    sweepProfile(value5, [apply3(torsoLevel(.49 + value11), value10 - .15, .0012 * value6), value12], [normalizePoint([value12[0], 0, value12[2]])], value.n(5, 6), (x, y, z) => {
      superellipseProfile(.0125 * value6, .001 * value6, 6)(y, z);
    }, {
      skin: {
        rect,
        uv: (x, y, z) => {
          z[0] = .025 - .0245 * Math.cos(y * waistFullTurn);
          z[1] = .07 * clampBodyValue(x, .02, .98);
        }
      }
    });
    value.dye("#e6262f", .45, .85, .7, fabricIndex.plain);
    const value13 = sampleCatmullRom([apply3(torsoLevel(.5 + value11), value10 + .02, .003 * value6), apply3(torsoLevel(.525 + value11), value10 + .015, .004 * value6), apply3(torsoLevel(.541 + value11), value10 + .045, .0062 * value6), apply3(torsoLevel(.547 + value11), value10 + .085, .008 * value6)], 6);
    value5.sweep(value13, value20 => [mixBodyValue(.0052, .0024, value20) * value6, mixBodyValue(.0052, .0024, value20) * value6], value.n(4, 5), {
      up: [0, 0, 1],
      round: true
    });
  }
  value.dye(value2.color, 0, .25, .4, fabricIndex.denim);
  const nv2 = value5.nv;
  const value14 = value.patch(value9.at, [torsoLevel(.438 + value11), torsoLevel(.522 + value11)], [value10 - .39, value10 + .39], {
    lift: .0046 * value6,
    puff: .0066 * value6,
    rows: 4,
    cols: 7,
    weigh: value20 => value9.cling(value20),
    size: [.17, .13],
    dens: 900,
    paint: (drawing, y, z) => {
      fillAtlasPatch(drawing, y, shadeColor(value2.color, .95));
      drawing.fillStyle = value7;
      drawing.fillRect(0, 0, y.w, .0135);
      paintClothSeam(drawing, z, polylinePath([[0, .0135], [y.w, .0135]]), {
        shade: shadeColor(value7, .6)
      });
      paintClothStitches(drawing, z, polylinePath([[.005, .014], [.005, y.h - .005], [y.w - .005, y.h - .005], [y.w - .005, .014]]), shadeColor(value7, .9));
      paintClothSeam(drawing, z, polylinePath([[y.w * .8, .0135], [y.w * .8, y.h]]), {
        shade
      });
      paintClothStitches(drawing, z, polylinePath([[y.w * .8 + .003, .0135], [y.w * .8 + .003, y.h]]), value7);
      const callback5 = matches ? paintApronPepper(drawing, y.w * .39, y.h * .58, .036) : crewCrestPath(value3.crew, y.w * .42, y.h * .56, .031);
      drawing.fillStyle = value7;
      drawing.beginPath();
      callback5(drawing);
      drawing.fill("evenodd");
      blurReliefFill(z, y, callback5, .5);
    }
  });
  const value15 = (value14.v0 + value14.v1 >> 1) * 4;
  for (let index = nv * 4; index < nv2 * 4; index++) {
    value5.si[index] = value5.si[value15 + (index & 3)];
    value5.sw[index] = value5.sw[value15 + (index & 3)];
  }
  yield;
  value.dye(value7, 0, .3, .9, fabricIndex.cotton);
  const values = callback(top - .012, .0058 * value6, value.n(26, 16));
  const value16 = measureAccessoryPath(values, true);
  const value17 = value5.begin();
  const rect2 = value.atlas.rect(.036, value16, 480, (drawing, y, z) => {
    fillAtlasPatch(drawing, y, value7);
    for (const item7 of [.14, .86]) {
      paintClothStitches(drawing, z, polylinePath([[y.w * item7, 0], [y.w * item7, y.h]]), shadeColor(value7, 1.5));
    }
    drawing.fillStyle = clothShadow(.28);
    drawing.fillRect(0, 0, y.w * .1, y.h);
    drawing.fillRect(y.w * .9, 0, y.w * .1, y.h);
  });
  const apply5 = value20 => ({
    rect: rect2,
    uv: (x, y, z) => {
      z[0] = .018 + .0175 * Math.cos(y * waistFullTurn);
      z[1] = value20 * clampBodyValue(x, .003, .997);
    }
  });
  sweepProfile(value5, values, pathRadialNormals(values), value.n(4, 4), (x, y, z) => {
    superellipseProfile(.0088 * value6, .0022 * value6, 5)(y, z);
  }, {
    closed: true,
    skin: apply5(value16)
  });
  const value18 = addScaledPoint(values[values.length >> 1], [0, 0, -.004 * value6]);
  const apply6 = (x, y, z) => addScaledPoint(value18, [x * value6, y * value6, z * value6]);
  sweepProfile(value5, sampleCatmullRom([apply6(-.001, .0095, .002), apply6(0, .004, -.0075), apply6(.001, -.004, -.0075), apply6(.001, -.0095, .002)], 5), [[0, 0, -1]], value.n(4, 5), (x, y, z) => {
    superellipseProfile(.0062 * value6, .0035 * value6, 3)(y, z);
  }, {
    skin: apply5(.05)
  });
  for (const item4 of [1, -1]) {
    const value19 = item4 > 0 ? 1 : .8;
    for (const [item5, item6] of [[[apply6(item4 * .003, .002, -.003), apply6(item4 * .016, .0125, -.0085), apply6(item4 * .034, .009, -.0095), apply6(item4 * .0375, -.003, -.008), apply6(item4 * .024, -.0085, -.0045), apply6(item4 * .004, -.001, -.002)], .0078], [[apply6(item4 * .003, -.003, -.002), apply6(item4 * .012, -.024 * value19, -.0075), apply6(item4 * .017, -.05 * value19, -.0065), apply6(item4 * .024, -.078 * value19, -.008)], .0084]]) {
      sweepProfile(value5, sampleCatmullRom(item5, value.n(6, 5)), item5.length > 4 ? [[0, .35, -1]] : [[0, 0, -1]], value.n(3, 4), (x, y, z) => {
        superellipseProfile(item6 * value6 * (.72 + .28 * smoothBodyStep(0, .3, x)), .0014 * value6, 3)(y, z);
      }, {
        skin: apply5(.16)
      });
    }
  }
  value5.weigh(value5.end(value17), singleBoneSampler(athleteBoneIndex.hips));
}
function* buildToolBelt(value, value2, callback, callback2, value3) {
  const {
    b: value4,
    g: items,
    skel,
    atlas
  } = value;
  const value5 = value4.h;
  const value6 = value2.color2 ?? "#dbe5ea";
  const value7 = torsoLevel(.568);
  const value8 = .014;
  const value9 = items.begin();
  const value10 = shadeColor(value2.color, .5);
  const value11 = shadeColor(value2.color, 1.7);
  const value12 = shadeColor(value2.color, .78);
  const matches = value.detail > 0;
  const apply = (x, y, z) => {
    fillAtlasPatch(x, y, z);
    for (let index = 0; index < 26; index++) {
      x.fillStyle = index % 2 ? shadeColor(z, 1.12) : shadeColor(z, .88);
      x.beginPath();
      x.ellipse(value.rnd.next() * y.w, value.rnd.next() * y.h, value.rnd.range(.004, .016), .0014, value.rnd.range(-.3, .3), 0, waistFullTurn);
      x.fill();
    }
  };
  const apply2 = (value35, value36, value37, value38, value39, value40 = .0032) => {
    const apply6 = value41 => {
      value41.moveTo(value38 + value40, value39);
      value41.arc(value38, value39, value40, 0, waistFullTurn);
    };
    value35.fillStyle = clothShadow(.45);
    value35.beginPath();
    value35.arc(value38, value39 + value40 * .3, value40 * 1.35, 0, waistFullTurn);
    value35.fill();
    value35.fillStyle = value6;
    value35.beginPath();
    apply6(value35);
    value35.fill();
    value35.fillStyle = "#ffffff";
    value35.beginPath();
    value35.arc(value38 - value40 * .3, value39 - value40 * .3, value40 * .35, 0, waistFullTurn);
    value35.fill();
    blurReliefFill(value36, value37, apply6, 2);
  };
  const value13 = callback2(value7, .0026 * value5, value.n(17, 16), value8);
  const value14 = measureAccessoryPath(value13, true);
  const value15 = .0135 * value5;
  const value16 = value15 * 2;
  value.dye(value2.color, .22, .5, 1, fabricIndex.leather);
  const rect = atlas.rect(value14, value16, 520, (x, y, z) => {
    apply(x, y, value2.color);
    shadeFabricEdges(x, y, .16, .22, .42);
    for (const item12 of [.15, .85]) {
      paintClothStitches(x, z, polylinePath([[0, y.h * item12], [y.w, y.h * item12]]), value11, {
        long: .0065,
        gap: .004,
        wide: .0018
      });
    }
    for (let index = 0; index < 6; index++) {
      for (const item13 of [.36, .64]) {
        const value35 = y.w - .05 - index * .021;
        apply2(x, z, y, value35, y.h * item13, .003);
        x.fillStyle = "#1c1420";
        x.beginPath();
        x.arc(value35, y.h * item13, .0016, 0, waistFullTurn);
        x.fill();
      }
    }
  });
  sweepProfile(items, value13, pathRadialNormals(value13), value.n(3, 4), (x, y, z) => {
    superellipseProfile(value15, .0034 * value5, 5)(y, z);
  }, {
    closed: true,
    skin: {
      rect,
      uv: (x, y, z) => {
        z[0] = value14 * clampBodyValue(x, .001, .999);
        z[1] = value16 / 2 + (value16 / 2 - .001) * Math.cos(y * waistFullTurn);
      }
    }
  });
  const apply3 = (x, y, z) => {
    const value35 = callback(value7 - z, x, y);
    const cosine = Math.cos(x);
    const sine = Math.sin(x);
    return new Matrix4().set(cosine, 0, sine, value35[0], 0, 1, 0, value35[1], -sine, 0, cosine, value35[2], 0, 0, 0, 1);
  };
  const items2 = [];
  const apply4 = (value35, value36, value37, value38, value39, value40, stiff) => {
    const value41 = callback(value7 - value38, value36, value37);
    const value42 = skel.add("tool", athleteBoneIndex.hips, addScaledPoint(value41, [0, value39, 0]));
    value.springs.add([value42], addScaledPoint(value41, [0, -value40, 0]), {
      stiff,
      drag: 3.4,
      air: .15,
      limit: 1.1,
      firm: 6,
      free: true,
      radius: .002,
      wall: [Math.sin(value36), 0, Math.cos(value36)],
      over: Math.abs(value36) < 1.2
    });
    items2.push([value35, value42]);
  };
  for (const [item, item2, item3, item4, item5] of [[-.92, .0275, .032, .0135, 0], [1, .021, .025, .0125, 1], [2.45, .031, .029, .015, 1]]) {
    const value17 = item2 * value5;
    const value18 = item3 * value5;
    const value19 = item4 * value5;
    const value20 = items.begin();
    const value21 = value.n(7, 7);
    const value22 = value19 * .75;
    if (!item5 && value.detail > 0) {
      value.dye("#ffd23f", .3, .7, .8, fabricIndex.rubber);
      items.sweep([[-value17 * .45, value18 * .6, 0], [-value17 * .5, value18 * 1.16, 0], [-value17 * .52, value18 * 1.3, 0], [-value17 * .58, value18 * 1.78, 0], [-value17 * .6, value18 * 1.92, 0]], (first, second) => {
        const value35 = [.0026, .0028, .0056, .0062, .0042][second] * value5;
        return [value35, value35];
      }, value.n(3, 4), {
        up: [0, 0, 1],
        round: true,
        sq: .25
      });
      value.dye("#e6262f", .1, .4, .7, fabricIndex.plain);
      items.sweep([[-value17 * .05, value18 * .6, value19 * .1], [-value17 * .02, value18 * 1.75, value19 * .1], [-value17 * .02, value18 * 1.78, value19 * .1], [-value17 * .01, value18 * 2.05, value19 * .1]], (first, second) => [[.0044, .0044, .004, 8e-4][second] * value5, [.0026, .0026, .0022, 6e-4][second] * value5], value.n(3, 4), {
        up: [0, 0, 1],
        sq: .4
      });
      value.dye("#f2dfb0", .05, .3, .8, fabricIndex.plain);
      const rect2 = atlas.rect(.034, .12, 640, (drawing, second) => {
        fillAtlasPatch(drawing, second, "#ffe88f");
        drawing.fillStyle = "#23202e";
        for (let index = .006, index2 = 0; index < second.h; index += .0072, index2++) {
          drawing.fillRect(0, index, second.w * (index2 % 4 ? .3 : .62), .0022);
          if (index2 % 4) {
            drawing.fillRect(second.w * .84, index, second.w * .16, .0018);
          }
        }
        drawing.fillStyle = "#e6262f";
        drawing.fillRect(0, 0, second.w, .009);
      });
      const items3 = [value17 * .4, .074 * value5, value19 * 1.75];
      for (const [item6, item7] of [[[value17 * .3, value18 * .4, value19 * .35], 0], [[value17 * .4 + .046 * value5, .024 * value5, value19 * 1.6], .0052 * value5]]) {
        sweepProfile(items, [addScaledPoint(item6, [0, 0, item7]), addScaledPoint(items3, [0, 0, item7])], [[0, 0, 1]], value.n(4, 6), (x, y, z) => {
          superellipseProfile(.0082 * value5, .0025 * value5, 6)(y, z);
        }, {
          skin: {
            rect: rect2,
            uv: (x, y, z) => {
              z[0] = .017 - .0166 * Math.cos(y * waistFullTurn);
              z[1] = .12 * clampBodyValue(x, .01, .99);
            }
          }
        });
      }
      value.dye("#e0a93a", .9, .85, .7, fabricIndex.metal);
      items.sweep([addScaledPoint(items3, [0, 0, -.004 * value5]), addScaledPoint(items3, [0, 0, .0095 * value5])], () => [.0046 * value5, .0046 * value5], value.n(4, 6), {
        up: [0, 1, 0],
        round: true
      });
    }
    value.dye(value2.color, .2, .5, 1, fabricIndex.leather);
    const value23 = atlas.rect(value17 * 2.3, value18 * 2.3, 640, (drawing, y, z) => {
      apply(drawing, y, value2.color);
      shadeFabricEdges(drawing, y, .14, .4, .4);
      const value35 = y.w * .12;
      const value36 = y.w * .88;
      const value37 = y.h * (item5 ? .2 : .42);
      const value38 = y.h * .9;
      const callback3 = polylinePath([[value35, value37], [value36, value37], [value36, value38 - .012], [value36 - .012, value38], [value35 + .012, value38], [value35, value38 - .012]], true);
      drawing.fillStyle = value12;
      drawing.beginPath();
      callback3(drawing);
      drawing.fill();
      blurReliefFill(z, y, callback3, 1.6);
      drawing.strokeStyle = value10;
      drawing.lineWidth = .0016;
      drawing.beginPath();
      callback3(drawing);
      drawing.stroke();
      paintClothStitches(drawing, z, polylinePath([[value35 + .005, value37 + .004], [value35 + .005, value38 - .013], [value35 + .014, value38 - .005], [value36 - .014, value38 - .005], [value36 - .005, value38 - .013], [value36 - .005, value37 + .004]]), value11, {
        long: .006,
        gap: .0035,
        wide: .0017
      });
      if (!item5) {
        for (const item12 of [value35 + .006, value36 - .006]) {
          apply2(drawing, z, y, item12, value37 + .006, .0036);
        }
      }
      drawing.fillStyle = clothShadow(.4);
      drawing.fillRect(0, 0, y.w, y.h * .07);
    });
    const items4 = [[0, value18, 0], [0, value18 * .3, 0], [0, -value18 * .45, 0], [0, -value18 * .85, 0], [0, -value18, 0]];
    const value24 = sweepProfile(items, items4, [[0, 0, 1]], value21, (x, y, z) => {
      const value35 = x * 4;
      superellipseProfile(value17 * (value35 < 1 ? 1.04 : value35 < 3 ? 1 : value35 < 4 ? .96 : .84), value19 * (value35 < 1 ? .92 : value35 < 3 ? 1.08 : value35 < 4 ? .98 : .74), 3.6)(y, z);
    });
    items.map(value24, value23, (item12, index, item13, item14, item15) => {
      item15[0] = clampBodyValue(value23.w / 2 + index, .002, value23.w - .002);
      item15[1] = clampBodyValue(value23.h / 2 + item13, .002, value23.h - .002);
    });
    value.dye(value12, .2, .5, .9, fabricIndex.leather);
    const rect3 = atlas.rect(.02, .09, 640, (x, y, z) => {
      apply(x, y, value12);
      for (const item12 of [.16, .84]) {
        paintClothStitches(x, z, polylinePath([[y.w * item12, 0], [y.w * item12, y.h]]), value11);
      }
      apply2(x, z, y, y.w / 2, y.h * .88, .0034);
    });
    if (matches) {
      for (const item8 of [-1, 1]) {
        sweepProfile(items, sampleCatmullRom([[item8 * value17 * .55, value18 * .55, value19 * (item5 ? .5 : 1)], [item8 * value17 * .55, value18 * 1.05, value19 * .62], [item8 * value17 * .55, .045 * value5, -value22 + .0125 * value5], [item8 * value17 * .55, .052 * value5, -value22 + .004 * value5]], value.n(3, 4)), [[0, 0, 1]], value.n(3, 4), (x, y, z) => {
          superellipseProfile(.0058 * value5, .0016 * value5, 5)(y, z);
        }, {
          skin: {
            rect: rect3,
            uv: (x, y, z) => {
              z[0] = .01 + .0098 * Math.cos(y * waistFullTurn);
              z[1] = .09 * clampBodyValue(x, .01, .99);
            }
          }
        });
      }
    }
    if (item5) {
      value.dye(value12, .24, .55, 1, fabricIndex.leather);
      const rect4 = atlas.rect(value17 * 2.3, value18 * 1.7, 640, (x, y, z) => {
        apply(x, y, value12);
        paintClothStitches(x, z, polylinePath([[.006, 0], [.006, y.h - .022], [.018, y.h - .006], [y.w - .018, y.h - .006], [y.w - .006, y.h - .022], [y.w - .006, 0]]), value11, {
          long: .006,
          gap: .0035,
          wide: .0017
        });
        apply2(x, z, y, y.w / 2, y.h - .019, .0062);
      });
      const items5 = sampleCatmullRom([[0, value18 * .95, -value19 * .9], [0, value18 * 1.12, -value19 * .2], [0, value18 * 1.06, value19 * .72], [0, value18 * .72, value19 * 1.2], [0, value18 * .05, value19 * 1.24]], value.n(4, 4));
      sweepProfile(items, items5, items5.map(item12 => normalizePoint([0, item12[1] - value18 * .4, item12[2]])), value.n(4, 6), (x, y, z) => {
        superellipseProfile(value17 * (1.09 - .36 * smoothBodyStep(.8, 1, x) ** 2), .0021 * value5, 7)(y, z);
      }, {
        skin: {
          rect: rect4,
          uv: (x, y, z) => {
            z[0] = rect4.w / 2 + (rect4.w / 2 - .001) * Math.cos(y * waistFullTurn);
            z[1] = rect4.h * clampBodyValue(1 - x, .005, .995);
          }
        }
      });
    } else {
      tintLowerEdge(value, {
        ...value24,
        v1: value24.v1 - value21 - 1
      }, value21, .22);
    }
    items.move(items.end(value20), apply3(item, value22, .085));
    apply4(value20, item, value22, .085, value18, value18, 215 - 30 * item);
  }
  yield;
  const value25 = items.begin();
  const apply5 = (x, y, z) => [x * value5, y * value5, z * value5];
  value.dye("#e0a860", .15, .4, 1, fabricIndex.plain);
  items.sweep([apply5(0, .022, 0), apply5(0, -.03, .002), apply5(0, -.05, .003)], value35 => [mixBodyValue(.0044, .0054, value35) * value5, mixBodyValue(.0036, .0044, value35) * value5], value.n(4, 5), {
    up: [0, 0, 1]
  });
  value.dye("#285084", .05, .35, 1, fabricIndex.rubber);
  items.sweep([apply5(0, -.048, .003), apply5(0, -.055, .0034), apply5(0, -.075, .005), apply5(0, -.1, .007), apply5(0, -.112, .008)], (first, second) => {
    const value35 = [.006, .0068, .0058, .007, .0062][second] * value5;
    return [value35, value35 * .8];
  }, value.n(5, 5), {
    up: [0, 0, 1],
    round: true
  });
  value.dye(value6, .92, .88, 1, fabricIndex.metal);
  extrudeOutline(items, apply5(0, .025, 0), [1, 0, 0], [0, 1, 0], [[.0275, .0082], [.0275, -.0082], [.0205, -.0082], [.0175, -.0048], [.0068, -.0052], [.006, -.0105], [-.006, -.0105], [-.0072, -.0048], [-.017, -.0035], [-.0262, -.0088], [-.031, -.0155], [-.0292, -.0062], [-.02, .0036], [-.009, .0072], [.0175, .0062], [.0205, .0082]].map(([item12, item13]) => [item12 * value5, item13 * value5]), .0066 * value5, .0016 * value5);
  if (matches) {
    value.dye(value12, .2, .5, .9, fabricIndex.leather);
    sweepProfile(items, [apply5(0, .03, -.01), apply5(0, .012, -.0075), apply5(0, .002, -.006)], [[0, 0, 1]], 6, (x, y, z) => {
      superellipseProfile(.0095 * value5, .0016 * value5, 5)(y, z);
    });
    value.dye(value6, .92, .88, .8, fabricIndex.metal);
    items.sweep(Array.from({
      length: value.n(6, 6)
    }, (first, second) => {
      const value35 = second / value.n(6, 6) * waistFullTurn;
      return apply5(Math.cos(value35) * .0112, 5e-4, 5e-4 + Math.sin(value35) * .0098);
    }), () => [.0019 * value5, .0019 * value5], value.n(3, 4), {
      closed: true,
      up: [0, 1, 0]
    });
  }
  items.move(items.end(value25), apply3(-1.72, .0135 * value5, .03));
  apply4(value25, -1.72, .0135 * value5, .03, .02 * value5, .105 * value5, 125);
  const value26 = items.begin();
  const value27 = .0165 * value5;
  const value28 = atlas.rect(.09, .09, 700, (drawing, y, z) => {
    fillAtlasPatch(drawing, y, "#ffd23f");
    drawing.fillStyle = "#23202e";
    drawing.fillRect(0, y.h * .6, y.w, y.h * .4);
    const ratio = y.w / 2;
    const apply6 = value35 => {
      value35.moveTo(ratio + value27 * .62, ratio);
      value35.arc(ratio, ratio, value27 * .62, 0, waistFullTurn);
    };
    drawing.fillStyle = "#fff6e0";
    drawing.beginPath();
    apply6(drawing);
    drawing.fill();
    blurReliefFill(z, y, apply6, 1.2);
    paintAthleteNumber(drawing, "5M", ratio, ratio, value27 * .6, value27 * 1, {
      fill: "#23202e",
      italic: true,
      tall: 1
    });
  });
  value.dye("#ffd23f", .3, .7, 1, fabricIndex.rubber);
  extrudeOutline(items, [0, 0, 0], [1, 0, 0], [0, 1, 0], [[1, .55], [.55, 1], [-.75, 1], [-1, .75], [-1, -.8], [-.8, -1], [1, -1]].map(([item12, item13]) => [item12 * value27, item13 * value27]), .0075 * value5, .0026 * value5, value28);
  value.dye(value6, .92, .88, .7, fabricIndex.metal);
  if (matches) {
    items.block([value27 * 1.06, -value27 * .84, 0], [.0016 * value5, .0042 * value5, .0052 * value5]);
  }
  items.block([0, value27 * .55, .0082 * value5], [.0036 * value5, .0105 * value5, .001 * value5]);
  items.move(items.end(value26), apply3(-.46, .0125 * value5, .012));
  if (matches) {
    const value29 = Array.from({
      length: value.n(5, 5) + 1
    }, (first, second) => {
      const ratio = second / value.n(5, 5);
      return callback(value7 - value8 * (.5 + .5 * Math.cos(ratio * .66)), .02 + ratio * .62, .0072 * value5);
    });
    value.dye(value2.color, .22, .5, 1, fabricIndex.leather);
    sweepProfile(items, value29, pathRadialNormals(value29), value.n(4, 5), (x, y, z) => {
      superellipseProfile(value15 * .94 * Math.sqrt(1 - .9 * smoothBodyStep(.84, 1, x) ** 2), .0021 * value5, 5)(y, z);
    }, {
      skin: {
        rect,
        uv: (x, y, z) => {
          z[0] = value14 - .2 + .17 * clampBodyValue(x, .01, .99);
          z[1] = value16 / 2 + (value16 / 2 - .001) * Math.cos(y * waistFullTurn);
        }
      }
    });
    const value30 = callback(value7 - value8 * .97, .3, .0072 * value5);
    const value31 = normalizePoint([value30[0], 0, value30[2]]);
    value.dye(value12, .22, .5, .9, fabricIndex.leather);
    sweepProfile(items, [addScaledPoint(value30, [0, value15 * 1.12, 0]), addScaledPoint(value30, [0, -value15 * 1.12, 0])], [value31], value.n(4, 5), (x, y, z) => {
      superellipseProfile(.0042 * value5, .0042 * value5, 4)(y, z);
    });
  }
  value.dye(value6, .92, .88, 1, fabricIndex.metal);
  const value32 = addScaledPoint(value13[0], [0, 0, .0062 * value5]);
  const value33 = .0185 * value5;
  const value34 = .0178 * value5;
  const length = value.n(6, 8);
  items.sweep(Array.from({
    length
  }, (first, second) => {
    const float64Array = new Float64Array(2);
    superellipseProfile(value33, value34, 5)((second + .5) / length, float64Array);
    return addScaledPoint(value32, [float64Array[0], float64Array[1], .001 * value5]);
  }), () => [.0034 * value5, .003 * value5], value.n(4, 4), {
    closed: true,
    up: [0, 0, 1]
  });
  items.sweep([addScaledPoint(value32, [-value33 * .35, value34, 0]), addScaledPoint(value32, [-value33 * .35, -value34, 0])], () => [.0024 * value5, .0024 * value5], value.n(3, 4), {
    up: [0, 0, 1]
  });
  if (value.detail > 1) {
    for (const item9 of [-1, 1]) {
      items.sweep([addScaledPoint(value32, [-value33 * .42, item9 * value34 * .36, .0022 * value5]), addScaledPoint(value32, [value33 * .3, item9 * value34 * .36, .0042 * value5]), addScaledPoint(value32, [value33 * 1.02, item9 * value34 * .36, .0034 * value5])], () => [.0019 * value5, .0017 * value5], value.n(3, 4), {
        up: [0, 0, 1],
        round: true
      });
    }
  }
  value3.lay(items.end(value9), .022);
  for (const [item10, item11] of items2) {
    items.weigh(item10, singleBoneSampler(item11));
  }
}
function paintWaistShirt(drawing, y, z, fillStyle) {
  const value = shadeColor(fillStyle, .82);
  fillAtlasPatch(drawing, y, z);
  drawing.fillStyle = fillStyle;
  drawing.globalAlpha = .6;
  for (let index = .01; index < y.w; index += .066) {
    drawing.fillRect(index, -.01, .027, y.h + .02);
  }
  for (let index2 = .012; index2 < y.h; index2 += .066) {
    drawing.fillRect(-.01, index2, y.w + .02, .027);
  }
  drawing.globalAlpha = 1;
  drawing.fillStyle = value;
  for (let index3 = .01; index3 < y.w; index3 += .066) {
    for (let index4 = .012; index4 < y.h; index4 += .066) {
      drawing.fillRect(index3 + .0035, index4 + .0035, .02, .02);
    }
  }
  drawing.fillStyle = shadeColor(z, colorBrightness(z) > .5 ? .62 : 1.7);
  for (let index5 = .0465; index5 < y.w; index5 += .066) {
    drawing.fillRect(index5, -.01, .0036, y.h + .02);
  }
  for (let index6 = .0485; index6 < y.h; index6 += .066) {
    drawing.fillRect(-.01, index6, y.w + .02, .0036);
  }
}
function* assembleBodyAccessories(color, y, z, w) {
  const options2 = {
    ...color.g.pen
  };
  const value = color.g.begin();
  buildArmAccessories(color, y, z, w);
  if (z.arm > 0 && z.arm < color.b.d.upperArm) {
    applySleeveDepthBias(color.g, color.g.end(value), color.skel.bind[athleteBoneIndex.armL], z.arm + .03 * color.b.h);
  }
  yield;
  const value2 = color.g.begin();
  buildLegAccessories(color, y, z, w);
  applySleeveDepthBias(color.g, color.g.end(value2), color.skel.bind[athleteBoneIndex.thighL], z.hem);
  if (y.blade_r) {
    buildRunningBlade(color, y.blade_r);
  }
  yield;
  const value3 = color.g.begin();
  buildNeckAccessories(color, y, z, w);
  const value4 = color.g.end(value3);
  yield;
  const value5 = color.g.begin();
  yield* buildWaistAccessories(color, y, z, w, value4);
  color.g.each(color.g.end(value5), value6 => {
    color.g.lie[value6] = -.03;
  });
  yield* buildAthleteProps(color, z, w);
  Object.assign(color.g.pen, options2);
}

export { assembleBodyAccessories }
