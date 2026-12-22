// Neck chains, pendants, whistles, scarves and towels. See issues 077.

import { athleteBoneIndex } from './skeleton.js'
import { torsoLevel } from './fabric.js'
import { clampBodyValue, mixBodyValue, smoothBodyStep } from './fields.js'
import { buildOvalRing, clothShadow, fieldNormal, resamplePath, superellipseProfile, sweepProfile } from './sweep.js'
import { addScaledPoint, crossPoints, normalizePoint, pointDistance } from './vectors.js'
import { sampleCatmullRom } from './head.js'
import { colorBrightness, fillAtlasPatch, paintAthleteNumber, shadeColor } from './atlas.js'
import { blurReliefFill, blurReliefStroke, paintClothSeam, paintClothStitches, polylinePath, reliefColor } from './seams.js'
import { fabricIndex } from './weave.js'
import { extrudeOutline } from './attachments.js'
import { crewCrestPath, embroiderPatch, paintRibs, paintStripedBand } from './trim.js'
import { keyOutline } from './props.js'
import { twoBoneSampler } from './weights.js'

const neckFullTurn = Math.PI * 2;
const pendantAxis = [1, 0, 0];
function buildNeckAccessories(outfit, accessories, coverage, athlete) {
  const {
    b: body,
    g: mesh,
    skel: skeleton,
    trunk: torso,
    detail
  } = outfit;
  const height = body.h;
  const y = body.y;
  const float64Array = new Float64Array(6);
  const value = outfit.w.torso(0);
  const apply = (first, second) => Math.max(torso.r(first, second), coverage.over(first, second));
  const apply2 = (x, y2, z) => {
    torso.ray(x, y2, float64Array);
    const value17 = apply(x, y2) + z;
    return [float64Array[0] + float64Array[3] * value17, float64Array[1] + float64Array[4] * value17, float64Array[2] + float64Array[5] * value17];
  };
  let result = -1;
  const value2 = apply2(.87, 0, .004 * height);
  const apply3 = (first, second = false) => {
    if (result < 0) {
      result = skeleton.add("chain", athleteBoneIndex.chest, value2);
      outfit.springs.add([result], apply2(torsoLevel(.725), 0, .01 * height), {
        stiff: 190,
        drag: 6,
        air: .2,
        radius: .004 * height,
        limit: .55,
        wall: [0, 0, 1]
      });
    }
    let result2 = value2[1];
    mesh.each(first, (x, y2, z) => {
      result2 = Math.min(result2, z);
    });
    if (!second) {
      mesh.weigh(first, value);
    }
    outfit.share(mesh, first, result, value17 => second ? 1 : mesh.pos[value17 * 3 + 2] > 0 ? smoothBodyStep(value2[1] - .012 * height, result2 + .004 * height, mesh.pos[value17 * 3 + 1]) : 0);
  };
  const apply4 = (x, y2, z, w = 1) => {
    const values2 = resamplePath(Array.from({
      length: 25
    }, (first, second) => {
      const value28 = Math.PI * (second / 24) ** 1.7;
      return apply2(mixBodyValue(x, .925, Math.pow(smoothBodyStep(0, .95, value28), .85)), value28, y2);
    }), 22).map(item5 => [...item5]);
    let result2 = 0;
    for (let index = 0; index < 22; index++) {
      result2 += pointDistance(values2[index], values2[index + 1]) / 22;
    }
    const value17 = new Float32Array(22).fill(1);
    for (let index2 = 0; index2 < 60; index2++) {
      for (let index3 = 0; index3 < 22; index3++) {
        values2[index3][1] -= .0011 * height * (index3 ? value17[index3] : w);
      }
      for (let index4 = 0; index4 < 4; index4++) {
        for (let index5 = 0; index5 < 22; index5++) {
          const value18 = values2[index5];
          const value19 = values2[index5 + 1];
          const value20 = pointDistance(value18, value19);
          const value21 = value20 > result2 ? (value20 - result2) / value20 : 0;
          const value22 = index5 === 21 ? 1 : .5;
          for (let index6 = 0; index6 < 3; index6++) {
            const value23 = (value19[index6] - value18[index6]) * value21;
            value18[index6] += value23 * value22;
            value19[index6] -= value23 * (1 - value22);
          }
        }
        values2[0][0] = 0;
      }
      for (let index7 = 0; index7 < 22; index7++) {
        const value24 = values2[index7];
        const [value25, value26] = torso.where(value24[0], value24[1], value24[2]);
        const value27 = apply(value25, value26) + y2;
        torso.ray(value25, value26, float64Array);
        value17[index7] = smoothBodyStep(.5, .12, float64Array[4]);
        if ((value24[0] - float64Array[0]) * float64Array[3] + (value24[1] - float64Array[1]) * float64Array[4] + (value24[2] - float64Array[2]) * float64Array[5] < value27) {
          for (let index8 = 0; index8 < 3; index8++) {
            value24[index8] = float64Array[index8] + float64Array[3 + index8] * value27;
          }
        }
      }
    }
    return resamplePath(sampleCatmullRom([...values2, ...values2.slice(1, 22).reverse().map(item5 => [-item5[0], item5[1], item5[2]])], 88, true), z, true);
  };
  const apply5 = (items, y2, z, w) => {
    let result2 = 0;
    items.forEach((item5, index) => {
      result2 += pointDistance(item5, items[(index + 1) % items.length]);
    });
    const rect = outfit.atlas.rect(.012, result2, 900, (first, second) => {
      fillAtlasPatch(first, second, z);
      for (let index = -1; index < second.h / .0056; index++) {
        first.fillStyle = index % 3 ? shadeColor(z, .58) : w;
        const value17 = index * .0056;
        first.beginPath();
        polylinePath([[0, value17], [second.w, value17 + .0052], [second.w, value17 + .0072], [0, value17 + .002]], true)(first);
        first.fill();
      }
    });
    return sweepProfile(mesh, items, items.map(item5 => fieldNormal(body.torso, item5)), outfit.n(3, 4), (x, y3, z2) => {
      z2[0] = Math.cos(y3 * neckFullTurn) * y2;
      z2[1] = Math.sin(y3 * neckFullTurn) * y2;
    }, {
      closed: true,
      skin: {
        rect,
        uv: (x, y3, z2) => {
          z2[0] = .006 + .0055 * Math.cos(y3 * neckFullTurn);
          z2[1] = result2 * clampBodyValue(x, .002, .998);
        }
      }
    });
  };
  const apply6 = (values2, value17, value18, value19, callback, value20, value21) => {
    let result2 = 0;
    values2.forEach((item5, index) => {
      result2 += pointDistance(item5, values2[(index + 1) % values2.length]);
    });
    const value22 = 2 * Math.round(result2 / (value17 - value19) / 4);
    const value23 = resamplePath(values2, value22, true);
    const value24 = mesh.begin();
    value23.forEach((item5, index) => {
      const value25 = normalizePoint(addScaledPoint(value23[(index + 1) % value22], value23[(index + value22 - 1) % value22], -1));
      const value26 = fieldNormal(body.torso, item5);
      const value27 = normalizePoint(crossPoints(value25, value26));
      const value28 = callback(index);
      buildOvalRing(mesh, item5, value25, normalizePoint(addScaledPoint([value27[0] * Math.cos(value28), value27[1] * Math.cos(value28), value27[2] * Math.cos(value28)], value26, Math.sin(value28))), value17, value18, value19, .85, value20, value21);
    });
    return mesh.end(value24);
  };
  const apply7 = (first, second) => {
    outfit.dye(second, .95, .9, detail > 2 ? 0 : .5, fabricIndex.metal);
    if (detail > 2) {
      return apply6(first, .0038 * height, .0026 * height, 92e-5 * height, () => .62, 7, 3);
    }
    const items = resamplePath(first, outfit.n(40, 24), true);
    const value17 = outfit.atlas.rect(.012, .5, 1e3, (first2, second2) => paintLanyard(first2, second2, second));
    const value18 = mesh.sweep(items, () => [.003 * height, .0016 * height], 4, {
      closed: true,
      ups: items.map(item5 => fieldNormal(body.torso, item5))
    });
    mesh.map(value18, value17, (item5, index, item6, item7, item8) => {
      const value19 = item5 - value18.v0;
      item8[0] = .006 + .0055 * Math.cos(value19 % 4 * (neckFullTurn / 4));
      item8[1] = .498 * (Math.floor(value19 / 4) / items.length);
    });
    return value18;
  };
  const apply8 = (x, y2, z, w = 0) => {
    const value17 = torso.where(x[0], x[1], x[2])[0];
    const value18 = apply2(value17, 0, z);
    const value19 = normalizePoint(addScaledPoint(value18, apply2(value17 - y2 * 2 / torso.unit, 0, z), -1));
    const value20 = crossPoints(pendantAxis, value19);
    const value21 = addScaledPoint(value18, value19, -y2);
    let result2 = 0;
    if (w) {
      for (const item5 of [.1, .5, .9]) {
        for (const item6 of [-1, -.5, .5, 1]) {
          const value22 = addScaledPoint(apply2(value17 - y2 * item5 / torso.unit, item6 * w / Math.hypot(value21[0], value21[2]), z), value21, -1);
          result2 = Math.max(result2, value22[0] * value20[0] + value22[1] * value20[1] + value22[2] * value20[2]);
        }
      }
    }
    return {
      m: addScaledPoint(value21, value20, result2),
      Y: value19,
      N: value20
    };
  };
  const apply9 = (value17, value18, value19, value20, value21) => mesh.sweep(Array.from({
    length: outfit.n(8, 6)
  }, (first, second) => {
    const value22 = second / outfit.n(8, 6) * neckFullTurn;
    return addScaledPoint(addScaledPoint(value17, value18, Math.cos(value22) * value20), value19, Math.sin(value22) * value20);
  }), () => [value21, value21], outfit.n(3, 4), {
    closed: true,
    up: pendantAxis
  });
  if (accessories.chain) {
    const value3 = apply4(torsoLevel(.752), .0026 * height, 88);
    const value4 = mesh.end(apply7(value3, accessories.chain.color));
    apply3(value4);
    if (accessories.chain.kind === "sickle" && detail > 0) {
      const value5 = .0088 * height;
      const {
        m: value6,
        Y: value7,
        N: value8
      } = apply8(value3[0], value5 * 1.5, .0016 * height);
      const value9 = mesh.begin();
      outfit.dye(accessories.chain.color, .95, .9, .6, fabricIndex.metal);
      extrudeOutline(mesh, addScaledPoint(value6, value7, -.1 * value5), pendantAxis, value7, chainLinkOutline(value5, outfit.n(9, 7)), .0011 * height, 6e-4 * height);
      apply9(addScaledPoint(value6, value7, value5 * 1.18), value7, value8, .0024 * height, 6e-4 * height);
      apply3(mesh.end(value9), true);
    }
  }
  if (accessories.chain_heavy) {
    outfit.dye(accessories.chain_heavy.color, .95, .9, .6, fabricIndex.metal);
    apply3(apply6(apply4(torsoLevel(.736), .0052 * height, 88, 2), .0098 * height, .0068 * height, .0027 * height, value17 => value17 % 2 ? .75 : -.75, [5, 6, 7, 9][detail], [3, 3, 4, 5][detail]));
  }
  if (accessories.pendant) {
    const pendant = accessories.pendant;
    const value10 = pendant.kind ?? "medal";
    const values = apply4(torsoLevel(.738), .0022 * height, outfit.n(38, 20), 4);
    const value11 = values[0];
    const value12 = pendant.color2 ?? (value10 === "token" ? "#33293d" : value10 === "crystal" ? "#5b4a86" : "#6a4326");
    if (value10 === "key" || value10 === "medal") {
      apply3(apply7(values, value10 === "key" ? "#dfe6ee" : shadeColor(pendant.color, .85)));
    } else {
      outfit.dye(value12, .1, .35, .5, fabricIndex.rib);
      apply3(apply5(values, .002 * height, value12, shadeColor(value12, 1.5)));
    }
    const value13 = mesh.begin();
    buildPendant(outfit, pendant, value10, athlete, (x, y2, z) => apply8(value11, x, y2, z), apply9);
    if (value10 === "tooth" && detail > 0) {
      for (const [item, item2, item3] of [[2, "#fff2d6", 1], [3, "#d94f32", .8], [4, "#2fb5b0", .9]]) {
        for (const item4 of [-1, 1]) {
          const length = values.length;
          const ratio = item * .0058 * height / pointDistance(values[0], values[1]);
          const rounded = Math.floor(ratio);
          const apply10 = value17 => values[(value17 + length * 2) % length];
          const value14 = addScaledPoint(apply10(item4 * rounded), addScaledPoint(apply10(item4 * (rounded + 1)), apply10(item4 * rounded), -1), ratio - rounded);
          const value15 = normalizePoint(addScaledPoint(apply10(item4 * (rounded + 1)), apply10(item4 * rounded), -1));
          const value16 = .0036 * height * item3;
          outfit.dye(item2, .4, .75, .5, fabricIndex.plain);
          mesh.sweep([addScaledPoint(value14, value15, -value16 * .4), addScaledPoint(value14, value15, value16 * .4)], () => [value16, value16], outfit.n(4, 4), {
            up: pendantAxis,
            round: true
          });
        }
      }
    }
    apply3(mesh.end(value13), true);
  }
  if (accessories.whistle) {
    buildWhistle(outfit, accessories.whistle, athlete, apply4(torsoLevel(.74), .0016 * height, outfit.n(34, 20), 4), apply3, (x, y2, z) => apply8(x, y2, z), apply9);
  }
  if (accessories.towel) {
    buildTowel(outfit, accessories.towel, athlete, apply2);
  }
  if (accessories.scarf) {
    buildScarf(outfit, accessories.scarf, apply2, y);
  }
}
const chainLinkOutline = (radius, segments) => [...Array.from({
  length: segments + 1
}, (first, second) => {
  const value = mixBodyValue(.85, neckFullTurn - .85, second / segments);
  return [Math.cos(value) * radius, Math.sin(value) * radius];
}), ...Array.from({
  length: segments - 1
}, (first, second) => {
  const value = mixBodyValue(neckFullTurn - 1.05, 1.05, (second + 1) / segments);
  return [Math.cos(value) * radius * .86 + radius * .24, Math.sin(value) * radius * .86];
})];
function buildPendant(outfit, pendant, value, athlete, callback, callback2) {
  const {
    g: mesh,
    b: body,
    atlas,
    detail
  } = outfit;
  const height = body.h;
  const fill = shadeColor(pendant.color, .42);
  const apply = (value35, value36, value37, value38, value39) => mesh.map(value35, value36, (item3, index3, item4, item5, item6) => {
    item6[0] = value36.w / 2 + (index3 - value37[0]) * value39;
    item6[1] = value36.h / 2 + ((item4 - value37[1]) * value38[1] + (item5 - value37[2]) * value38[2]) * value39;
  });
  if (value === "medal" || value === "token") {
    const value2 = (value === "token" ? .0158 : .0148) * height;
    const {
      m: value3,
      Y: up,
      N: value4
    } = callback(value2 * 1.24, .0026 * height);
    const value5 = outfit.n(14, 10);
    const value6 = addScaledPoint(value3, up, -.24 * value2);
    const items = [[.86, -.0022], [1, -.0014], [1, .0016], [.96, .0029], [.87, .0034]];
    outfit.dye(pendant.color, .92, .88, .7, fabricIndex.metal);
    mesh.sweep(items.map(([, item3]) => addScaledPoint(value6, value4, item3 * height)), (first, second) => [value2 * items[second][0], value2 * items[second][0]], value5, {
      up
    });
    const ratio = .026 / (.88 * value2);
    apply(mesh.disc(addScaledPoint(value6, value4, .0027 * height), value4, value2 * .89, value2 * .89, value5, up), atlas.rect(.054, .054, detail > 1 ? 2e3 : 900, (drawing, y, z) => {
      const apply4 = (first, lineWidth) => {
        drawing.strokeStyle = fill;
        drawing.lineWidth = lineWidth;
        drawing.beginPath();
        drawing.arc(.027, .027, first, 0, neckFullTurn);
        drawing.stroke();
      };
      fillAtlasPatch(drawing, y, shadeColor(pendant.color, .8));
      apply4(.0252, .0016);
      if (value === "token") {
        [..."GOOD FOR ONE DUNK * "].forEach((item3, index4, values2) => {
          drawing.save();
          drawing.translate(.027, .027);
          drawing.rotate(index4 / values2.length * neckFullTurn - 1.36);
          paintAthleteNumber(drawing, item3, 0, -.0203, .0052, .01, {
            fill
          });
          drawing.restore();
        });
        apply4(.0158, 9e-4);
        const callback3 = crewCrestPath(athlete.crew, .027, .027, .0125);
        drawing.fillStyle = shadeColor(pendant.color, 1.12);
        drawing.beginPath();
        callback3(drawing);
        drawing.fill("evenodd");
        drawing.strokeStyle = fill;
        drawing.lineWidth = 9e-4;
        drawing.beginPath();
        callback3(drawing);
        drawing.stroke();
        blurReliefFill(z, y, callback3, 1.4);
      } else {
        for (let index3 = 0; index3 < 28; index3++) {
          const value35 = index3 / 28 * neckFullTurn;
          drawing.fillStyle = fill;
          drawing.beginPath();
          drawing.arc(.027 + Math.cos(value35) * .0224, .027 + Math.sin(value35) * .0224, 9e-4, 0, neckFullTurn);
          drawing.fill();
        }
        const callback4 = crewCrestPath(athlete.crew, .027, .027, .0148);
        drawing.fillStyle = shadeColor(pendant.color, 1.15);
        drawing.beginPath();
        callback4(drawing);
        drawing.fill("evenodd");
        drawing.strokeStyle = fill;
        drawing.lineWidth = .0011;
        drawing.beginPath();
        callback4(drawing);
        drawing.stroke();
        blurReliefFill(z, y, callback4, 2);
      }
    }), value6, up, ratio);
    outfit.dye(pendant.color, .92, .88, .6, fabricIndex.metal);
    callback2(addScaledPoint(addScaledPoint(value6, up, value2 * 1.12), value4, 4e-4 * height), up, value4, .0038 * height, .001 * height);
  } else if (value === "key") {
    const value7 = .0175 * height;
    const value8 = .057 * height;
    const {
      m: value9,
      Y: value10,
      N: value11
    } = callback((value8 + value7 * 2.3) / 2, .0044 * height, value7 * 1.15);
    const value12 = addScaledPoint(value9, value10, value8 / 2 - value7 * .1);
    outfit.dye("#e9eff6", .92, .88, 1, fabricIndex.metal);
    extrudeOutline(mesh, value12, pendantAxis, value10, keyOutline(value7, value8, outfit.n(10, 7)), .0021 * height, 9e-4 * height);
    outfit.dye(shadeColor(pendant.color, .72), .5, .8, .4);
    extrudeOutline(mesh, addScaledPoint(value12, value11, .0024 * height), pendantAxis, value10, [[.2, 1], [-.62, -.16], [-.08, -.16], [-.26, -1], [.62, .26], [.06, .26], [.52, 1]].map(([item3, item4]) => [item3 * value7 * .72, item4 * value7 * .72]), 9e-4 * height, 5e-4 * height);
    callback2(addScaledPoint(value12, value10, value7 * 1.12), value10, value11, .0036 * height, .001 * height);
  } else if (value === "crystal") {
    const value13 = .0082 * height;
    const value14 = .024 * height;
    const {
      m: value15,
      Y: up2,
      N: value16
    } = callback(value14, value13 * .92);
    const apply2 = (x, y, z) => addScaledPoint(addScaledPoint(addScaledPoint(value15, pendantAxis, Math.cos(x) * value13 * y), value16, Math.sin(x) * value13 * y), up2, z * value14);
    const value17 = addScaledPoint(value15, up2, value14 * .62);
    const value18 = addScaledPoint(addScaledPoint(value15, up2, -value14), pendantAxis, .15 * value13);
    const items2 = [1, 1.42, .86, .6, .72, 1.18];
    for (let index = 0; index < 6; index++) {
      const value19 = index / 6 * neckFullTurn + .26;
      const value20 = value19 + neckFullTurn / 6;
      const value21 = apply2(value19, 1, .32);
      const value22 = apply2(value20, 1, .32);
      const value23 = apply2(value20, .92, -.52 - .1 * (index % 2));
      const value24 = apply2(value19, .92, -.52 - .1 * ((index + 1) % 2));
      outfit.dye(shadeColor(pendant.color, items2[index]), .6, .95, .75, fabricIndex.plain);
      for (const item of [[value24, value23, value22, value21], [value18, value23, value24], [value17, value21, value22]]) {
        const value25 = normalizePoint(crossPoints(addScaledPoint(item[1], item[0], -1), addScaledPoint(item[2], item[0], -1)));
        const value26 = addScaledPoint(item[0], addScaledPoint(item[2], item[0], -1), .5);
        const value27 = (value26[0] - value15[0]) * value25[0] + (value26[1] - value15[1]) * value25[1] + (value26[2] - value15[2]) * value25[2] < 0 ? -1 : 1;
        const values = item.map(item3 => {
          const value35 = mesh.vtx(item3[0], item3[1], item3[2], value25[0] * value27, value25[1] * value27, value25[2] * value27);
          const value36 = normalizePoint(addScaledPoint(item3, value15, -1));
          for (let index3 = 0; index3 < 3; index3++) {
            mesh.smo[value35 * 3 + index3] = value36[index3];
          }
          return value35;
        });
        for (let index2 = 2; index2 < values.length; index2++) {
          if (value27 > 0) {
            mesh.tri(values[0], values[index2 - 1], values[index2]);
          } else {
            mesh.tri(values[0], values[index2], values[index2 - 1]);
          }
        }
      }
    }
    outfit.dye("#d8e2ea", .95, .9, .35, fabricIndex.metal);
    mesh.sweep(Array.from({
      length: outfit.n(18, 12)
    }, (first, second) => {
      const ratio2 = second / outfit.n(18, 12);
      const value35 = ratio2 * neckFullTurn * 3;
      return addScaledPoint(addScaledPoint(addScaledPoint(value15, pendantAxis, Math.cos(value35) * value13 * 1.1), value16, Math.sin(value35) * value13 * 1.1), up2, value14 * mixBodyValue(.02, .5, ratio2));
    }), () => [9e-4 * height, 9e-4 * height], outfit.n(2, 4), {
      up: up2
    });
    callback2(addScaledPoint(value15, up2, value14 * .86), up2, value16, .0042 * height, .0011 * height);
  } else {
    const matches = value === "amber";
    const value28 = (matches ? .019 : .021) * height;
    const {
      m: value29,
      Y: up3,
      N: up4
    } = callback(value28, .0046 * height);
    const apply3 = (x, y, z) => addScaledPoint(addScaledPoint(x, pendantAxis, y * height), up3, z * height);
    const length = outfit.n(9, 7);
    outfit.dye(pendant.color, matches ? .55 : .3, .92, .75, fabricIndex.plain);
    const value30 = matches ? [apply3(value29, 0, .012), apply3(value29, 0, .004), apply3(value29, 4e-4, -.006), apply3(value29, 0, -.0135), apply3(value29, 0, -.0178)] : [apply3(value29, 0, .0118), apply3(value29, .0012, 0), apply3(value29, -4e-4, -.0105), apply3(value29, -.0056, -.0205), apply3(value29, -.0098, -.0265)];
    const value31 = matches ? [.0042, .0092, .0134, .0128, .0078] : [.0098, .0092, .0068, .0036, 8e-4];
    const value32 = outfit.n(4, 3);
    const value33 = sampleCatmullRom(value30, value32 * 2);
    const value34 = mesh.sweep(value33, value35 => {
      const value36 = value35 * 4;
      const minValue = Math.min(3, Math.floor(value36));
      const value37 = mixBodyValue(value31[minValue], value31[minValue + 1], smoothBodyStep(0, 1, value36 - minValue));
      return [value37 * height, value37 * height * (matches ? .5 : .52)];
    }, length, {
      up: up4,
      round: true
    });
    apply(value34, atlas.rect(.06, .09, detail > 1 ? 1400 : 700, (drawing, second) => {
      fillAtlasPatch(drawing, second, pendant.color);
      const ratio2 = second.w / 2;
      const ratio3 = second.h / 2;
      if (matches) {
        const radialGradient = drawing.createRadialGradient(ratio2 - .004, ratio3 + .004, .002, ratio2, ratio3 + .008, .03);
        radialGradient.addColorStop(0, shadeColor(pendant.color, 1.75));
        radialGradient.addColorStop(.5, pendant.color);
        radialGradient.addColorStop(1, shadeColor(pendant.color, .55));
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
        drawing.ellipse(ratio2 - .0125, ratio3 + .004, .0022, .009, .25, 0, neckFullTurn);
        drawing.fill();
      } else {
        for (let index3 = 0; index3 < 7; index3++) {
          drawing.strokeStyle = shadeColor(pendant.color, index3 % 2 ? .8 : .66);
          drawing.lineWidth = .001;
          drawing.beginPath();
          drawing.moveTo(ratio2 - .02 + index3 * .0062, ratio3 - .02);
          drawing.quadraticCurveTo(ratio2 - .014 + index3 * .005, ratio3 + .01, ratio2 - .021 + index3 * .0026, ratio3 + .044);
          drawing.stroke();
        }
      }
    }), value29, up3, 1);
    outfit.dye(matches ? "#5b3a22" : pendant.color2 ?? "#6a4326", .15, .4, .7, fabricIndex.leather);
    const items3 = matches ? [[.0128, .0052], [.0122, .006], [.0068, .0086], [.0058, .0084]] : [[.0165, .0072], [.016, .0094], [.0108, .0106], [.0072, .0108], [.0066, .0102]];
    mesh.sweep(items3.map(([item3]) => apply3(value29, 2e-4, item3)), (first, second) => [items3[second][1] * height, items3[second][1] * height * .58], length, {
      up: up4,
      round: true
    });
    if (!matches) {
      for (const item2 of [.0098, .0128]) {
        mesh.sweep(Array.from({
          length
        }, (first, second) => {
          const value35 = second / length * neckFullTurn;
          return addScaledPoint(apply3(value29, Math.cos(value35) * .0108, item2), up4, Math.sin(value35) * .0066 * height);
        }), () => [.001 * height, .001 * height], 3, {
          closed: true,
          up: up3
        });
      }
    }
    callback2(apply3(value29, 0, matches ? .0158 : .0192), up3, up4, .0036 * height, .001 * height);
  }
}
function paintLanyard(ctx, patch, color) {
  fillAtlasPatch(ctx, patch, color);
  ctx.fillStyle = shadeColor(color, colorBrightness(color) > .6 ? .55 : .45);
  for (let index = 0; index < patch.h; index += .0105) {
    ctx.beginPath();
    polylinePath([[0, index], [patch.w, index + .0105 * .45], [patch.w, index + .0105 * .66], [0, index + .0105 * .21]], true)(ctx);
    ctx.fill();
  }
}
function buildWhistle(outfit, whistle, athlete, path, callback, callback2, callback3) {
  const {
    g: mesh,
    b: body,
    atlas
  } = outfit;
  const height = body.h;
  const value = whistle.color2 ?? "#2b2733";
  const value2 = .0118 * height;
  const value3 = .0034 * height;
  let result = 0;
  path.forEach((item, index) => {
    result += pointDistance(item, path[(index + 1) % path.length]);
  });
  const rect = atlas.rect(.014, result, 800, (drawing, y, drawing2) => {
    fillAtlasPatch(drawing, y, value);
    drawing.fillStyle = shadeColor(value, 1.7);
    for (let index = 0; index < y.h; index += .011) {
      drawing.beginPath();
      polylinePath([[y.w * .5, index], [y.w * .72, index + .0034], [y.w * .5, index + .0068], [y.w * .28, index + .0034]], true)(drawing);
      drawing.fill();
    }
    for (const item of [.1, .9]) {
      drawing.fillStyle = shadeColor(value, .55);
      drawing.fillRect(y.w * item - 5e-4, 0, .001, y.h);
      drawing2.fillStyle = reliefColor(.6);
      drawing2.fillRect(y.w * item - .001, 0, .002, y.h);
    }
  });
  outfit.dye(value, .05, .35, .6, fabricIndex.nylon);
  callback(sweepProfile(mesh, path, path.map(item => fieldNormal(body.torso, item)), 6, (x, y, z) => {
    superellipseProfile(value3, .0011 * height, 4)(y, z);
  }, {
    closed: true,
    skin: {
      rect,
      uv: (x, y, z) => {
        z[0] = .007 + .0064 * Math.cos(y * neckFullTurn);
        z[1] = result * clampBodyValue(x, .002, .998);
      }
    }
  }));
  const {
    m: value4,
    Y: up,
    N: value5
  } = callback2(path[0], value2 * 2.1, value2 * .62);
  const value6 = mesh.begin();
  const value7 = addScaledPoint(value4, up, -.35 * value2);
  const value8 = 1.15;
  const value9 = addScaledPoint([pendantAxis[0] * Math.cos(value8), 0, 0], up, Math.sin(value8));
  const value10 = addScaledPoint([-pendantAxis[0] * Math.sin(value8), 0, 0], up, Math.cos(value8));
  outfit.dye(shadeColor(value, .7), .1, .4, .6, fabricIndex.rubber);
  sweepProfile(mesh, [addScaledPoint(path[0], up, .004 * height), addScaledPoint(path[0], up, -.007 * height)], [value5], outfit.n(5, 6), (x, y, z) => {
    superellipseProfile(.0046 * height, .0028 * height, 4)(y, z);
  });
  outfit.dye(whistle.color, .92, .88, .8, fabricIndex.metal);
  const value11 = outfit.n(10, 8);
  const items = [[-2.25, .5], [-.86, .5], ...Array.from({
    length: value11 + 1
  }, (first, second) => {
    const value17 = mixBodyValue(Math.PI - .32, neckFullTurn + Math.PI / 2, second / value11);
    return [Math.cos(value17), Math.sin(value17)];
  }), [-.12, 1], [-.28, .6], [-.66, 1.04], [-2.25, 1.06]];
  extrudeOutline(mesh, value7, value9, value10, items.map(([item, item2]) => [item * value2, item2 * value2]), value2 * .6, value2 * .13, atlas.rect(.09, .09, 1100, (drawing, y, z) => {
    const ratio = y.w / 2;
    const apply2 = (first, second) => [ratio + first * value2, ratio - second * value2];
    const callback4 = crewCrestPath(athlete.crew, ratio, ratio, value2 * .52);
    const value17 = shadeColor(whistle.color, .45);
    fillAtlasPatch(drawing, y, whistle.color);
    drawing.strokeStyle = shadeColor(whistle.color, .6);
    drawing.lineWidth = .0014;
    drawing.beginPath();
    drawing.arc(ratio, ratio, value2 * .76, 0, neckFullTurn);
    drawing.stroke();
    blurReliefStroke(z, y, value20 => {
      value20.arc(ratio, ratio, value2 * .76, 0, neckFullTurn);
    }, .003, -1.2);
    drawing.fillStyle = value17;
    drawing.beginPath();
    callback4(drawing);
    drawing.fill("evenodd");
    blurReliefFill(z, y, callback4, -1);
    for (const item of [-2.05, -1.85, -1.65]) {
      drawing.fillStyle = value17;
      const [value18, value19] = apply2(item, 1);
      drawing.fillRect(value18, value19, .0012, value2 * .5);
    }
    drawing.fillStyle = "#ffffff";
    drawing.beginPath();
    drawing.ellipse(...apply2(-.42, -.46), value2 * .28, value2 * .1, -.8, 0, neckFullTurn);
    drawing.fill();
  }));
  outfit.dye("#ff8a1f", .1, .4, .3, fabricIndex.plain);
  const value12 = addScaledPoint(addScaledPoint(value7, value9, -.33 * value2), value10, .82 * value2);
  mesh.sweep([addScaledPoint(value12, value5, -.1 * value2), addScaledPoint(value12, value5, .1 * value2)], () => [value2 * .2, value2 * .2], outfit.n(4, 5), {
    up,
    round: true
  });
  outfit.dye(whistle.color, .92, .88, .6, fabricIndex.metal);
  callback3(addScaledPoint(value7, up, value2 * 1.24), up, value5, value2 * .34, value2 * .08);
  if (outfit.detail > 1) {
    const value13 = .0072 * height;
    const value14 = addScaledPoint(addScaledPoint(value7, pendantAxis, value2 * 1.25), up, value2 * .1);
    const value15 = addScaledPoint([.3, 0, 0], up, -.95);
    const value16 = normalizePoint(crossPoints(value5, value15));
    const apply = (first, second) => [first * value13, second * value13];
    outfit.dye("#ffc94a", .92, .88, .6, fabricIndex.metal);
    extrudeOutline(mesh, value14, value16, [-value15[0], -value15[1], -value15[2]], [...Array.from({
      length: 10
    }, (first, second) => {
      const value17 = mixBodyValue(-1.25, Math.PI + 1.25, second / 9);
      return apply(Math.cos(value17), .6 + Math.sin(value17));
    }), apply(-.28, -.6), apply(-.28, -3), apply(0, -3.3), apply(.28, -3), apply(.28, -2.7), apply(.72, -2.7), apply(.72, -2.25), apply(.28, -2.25), apply(.28, -1.9), apply(.6, -1.9), apply(.6, -1.5), apply(.28, -1.5), apply(.28, -.6)], 9e-4 * height, 4e-4 * height);
  }
  callback(mesh.end(value6), true);
}
function buildTowel(outfit, towel, athlete, pointAt) {
  const {
    b: body,
    g: mesh,
    skel
  } = outfit;
  const value = body.h;
  const fill = towel.color2 ?? shadeColor(towel.color, .8);
  const value2 = outfit.n(14, 10);
  const value3 = outfit.n(8, 6);
  const apply = (first, second) => [[first, .58], [mixBodyValue(first, torsoLevel(.7), .5), .58], [torsoLevel(.7), .6], [torsoLevel(.758), .72], [.845, 1.1], [.885, 1.72], [.925, 2.4]].map(([item2, item3], index2) => pointAt(item2, item3 * second, (.0052 - index2 * 1e-4) * value));
  const values = resamplePath(sampleCatmullRom([...apply(torsoLevel(.555), 1), pointAt(.945, Math.PI, .006 * value), ...apply(torsoLevel(.598), -1).reverse()], 60), value2 * 2);
  const value4 = values.length - 1;
  const apply2 = value11 => 1 - smoothBodyStep(.12, .36, Math.abs(value11 - .5));
  const value5 = .13;
  let result = 0;
  for (let index = 0; index < value4; index++) {
    result += pointDistance(values[index], values[index + 1]);
  }
  const text = "#fff4dc";
  const rect = outfit.atlas.rect(value5, result, 520, (drawing, y, drawing2) => {
    paintStripedBand(drawing, drawing2, y, outfit.rnd, towel.color, .01, [], .001);
    drawing.fillStyle = shadeColor(towel.color, .86);
    for (let index2 = 0; index2 < 160; index2++) {
      const value11 = outfit.rnd.next() * y.w;
      const value12 = outfit.rnd.next() * y.h;
      drawing.fillRect(value11, value12, .0014, .0032);
    }
    for (const item2 of [0, 1]) {
      const apply5 = value13 => item2 ? value13 : y.h - value13;
      const apply6 = (x, y2, fillStyle) => {
        drawing.fillStyle = fillStyle;
        drawing.fillRect(-.01, Math.min(apply5(x), apply5(x + y2)), y.w + .02, y2);
        drawing2.fillStyle = reliefColor(-.9);
        drawing2.fillRect(-.01, Math.min(apply5(x), apply5(x + y2)), y.w + .02, y2);
      };
      apply6(0, .012, shadeColor(towel.color, .92));
      apply6(.022, .02, fill);
      apply6(.042, value5 / 4, text);
      apply6(.042 + value5 / 4, .02, fill);
      apply6(.072 + value5 / 4, .006, fill);
      drawing.fillStyle = fill;
      for (let index3 = 0; index3 < 8; index3++) {
        for (const item3 of [0, 1]) {
          if ((index3 + item3) % 2) {
            drawing.fillRect(index3 * value5 / 8, Math.min(apply5(.042 + item3 * value5 / 8), apply5(.042 + (item3 + 1) * value5 / 8)), value5 / 8, value5 / 8);
          }
        }
      }
      for (const item4 of [.0125, .022, .042 + value5 / 4 + .02]) {
        paintClothSeam(drawing, drawing2, polylinePath([[-.01, apply5(item4)], [y.w + .01, apply5(item4)]]), {
          shade: shadeColor(towel.color, .55)
        });
      }
      paintClothStitches(drawing, drawing2, polylinePath([[0, apply5(.009)], [y.w, apply5(.009)]]), shadeColor(towel.color, 1.3));
    }
    for (const item5 of [.07, .93]) {
      drawing.fillStyle = fill;
      drawing.fillRect(y.w * item5 - .0032, .12, .0064, y.h - .24);
    }
    if (towel.text) {
      drawing.save();
      drawing.translate(y.w * .53, .335);
      drawing.rotate(Math.PI / 2);
      drawing.scale(1, -1);
      paintAthleteNumber(drawing, towel.text, 0, 0, .062, .3, {
        fill,
        stroke: shadeColor(fill, .55),
        line: .003,
        tall: 1
      });
      drawing.restore();
    }
    embroiderPatch(drawing, drawing2, y, crewCrestPath(athlete.crew, y.w * .52, y.h - .152, .027), fill, .01, .028, y.w * .52, y.h - .152);
    drawing.fillStyle = clothShadow(.32);
    drawing.fillRect(y.w * .3, 0, .0055, y.h);
    drawing.fillStyle = shadeColor(towel.color, .5);
    drawing.fillRect(y.w * .3, 0, .0014, y.h);
  });
  outfit.dye(towel.color, 0, .2, 1, fabricIndex.terry);
  const value6 = sweepProfile(mesh, values, values.map(item2 => fieldNormal(body.drape, item2)), value3 * 2, (x, y, z) => {
    const cosine = Math.cos(y * neckFullTurn);
    const sine = Math.sin(y * neckFullTurn);
    const value11 = apply2(x);
    const value12 = mixBodyValue(.0335, .0185, value11) * value;
    const value13 = mixBodyValue(.0036, .0085, value11) * value;
    const value14 = Math.sign(cosine) * Math.abs(cosine) ** .62;
    const value15 = sine > 0 ? (.0046 * value11 + .0011) * value * Math.cos(value14 * 6.2 + 1.3 * Math.sin(x * 9)) * (1 - value14 * value14) + .0024 * value * smoothBodyStep(-.4, -.36, -value14) * (1 - .6 * value11) * smoothBodyStep(1, .94, Math.abs(value14)) : 0;
    z[0] = value14 * value12;
    z[1] = value13 * (sine > 0 ? 1.5 : .55) * Math.sign(sine) * Math.abs(sine) ** .5 + value15;
  }, {
    skin: {
      rect,
      uv: (x, y, z) => {
        const cosine = Math.cos(y * neckFullTurn);
        z[0] = value5 / 2 + (value5 / 2 - .001) * Math.sign(cosine) * Math.abs(cosine) ** .62;
        z[1] = result * clampBodyValue(x, .001, .999);
      }
    }
  });
  mesh.weigh(value6, outfit.w.torso(1));
  for (const item of [1, -1]) {
    const apply3 = value11 => values[item > 0 ? Math.round(value4 * value11) : value4 - Math.round(value4 * value11)];
    const value7 = apply3(.24);
    const value8 = apply3(.12);
    const value9 = skel.add(`towel${item}0`, athleteBoneIndex.chest, value7);
    const value10 = skel.add(`towel${item}1`, value9, value8);
    const apply4 = value11 => mesh.pos[value11 * 3] * item > 0 && mesh.pos[value11 * 3 + 2] > 0 ? mesh.pos[value11 * 3 + 1] : 9;
    outfit.springs.add([value9, value10], apply3(0), {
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
    outfit.share(mesh, value6, value9, value11 => smoothBodyStep(value7[1] + .01 * value, value7[1] - .03 * value, apply4(value11)));
    outfit.share(mesh, value6, value10, value11 => smoothBodyStep(value8[1] + .02 * value, value8[1] - .02 * value, apply4(value11)));
  }
}
function buildScarf(outfit, scarf, pointAt, callback) {
  const {
    b: outfit2,
    g: outfit3,
    skel
  } = outfit;
  const value = outfit2.h;
  const value2 = scarf.color2 ?? shadeColor(scarf.color, .7);
  const value3 = twoBoneSampler(athleteBoneIndex.chest, athleteBoneIndex.neck, (first, second) => .55 * smoothBodyStep(callback(.81), callback(.87), second));
  const apply = (first, second) => outfit.atlas.rect(first, second, 480, (drawing, y, z) => {
    fillAtlasPatch(drawing, y, scarf.color);
    for (let index4 = .03; index4 < y.h; index4 += .115) {
      drawing.fillStyle = value2;
      drawing.fillRect(-.01, index4, y.w + .02, .05);
      drawing.fillStyle = shadeColor(value2, .72);
      drawing.fillRect(-.01, index4 + .02, y.w + .02, .01);
    }
    paintRibs(drawing, z, y, .0085, 1.1, clothShadow(.34));
  });
  outfit.dye(scarf.color, 0, .25, 1, fabricIndex.knit);
  const value4 = outfit.n(20, 14);
  const value5 = outfit.n(8, 7);
  const value6 = .5;
  const value7 = neckFullTurn + 2.85;
  const apply2 = value22 => smoothBodyStep(neckFullTurn - 1.9, neckFullTurn - .2, value22);
  const value8 = resamplePath(Array.from({
    length: 61
  }, (first, second) => {
    const value22 = mixBodyValue(value6, value7, second / 60);
    const value23 = apply2(value22);
    const value24 = .5 - .5 * Math.cos(value22);
    const value25 = outfit2.neckR + mixBodyValue(.0125 + .0135 * value23, .0125 + .01 * value23, value24) * value;
    return [Math.sin(value22) * value25 * 1.1, mixBodyValue(callback(.838) - .026 * value * value23, callback(.858) + .004 * value * value23, value24) + .008 * value * Math.sin(value22) * (1 - value23), Math.cos(value22) * value25 + mixBodyValue(.009, -.005, value24) * value];
  }), value4);
  let result = 0;
  for (let index = 0; index < value4; index++) {
    result += pointDistance(value8[index], value8[index + 1]);
  }
  const rect = apply(.2, result);
  const value9 = sweepProfile(outfit3, value8, [[0, 1, 0]], value5, (x, y, z) => {
    const value22 = y * neckFullTurn;
    const minValue = Math.min(1, .55 + 4 * Math.min(x, 1 - x));
    const value23 = 1 + .13 * Math.cos(value22 * 5 + 2.4 * Math.sin(x * 13)) + .05 * Math.cos(value22 * 3 - x * 21);
    z[0] = Math.cos(value22) * .0185 * value * value23 * minValue;
    z[1] = Math.sin(value22) * .0225 * value * value23 * minValue;
  }, {
    skin: {
      rect,
      uv: (x, y, z) => {
        z[0] = .2 * clampBodyValue(y, .004, .996);
        z[1] = result * clampBodyValue(x, .002, .998);
      }
    }
  });
  outfit3.weigh(value9, value3);
  outfit3.tint(value9, (x, y, z, w) => {
    const value22 = value5 + 1;
    const value23 = w - value9.v0;
    if (value23 >= (value4 + 1) * value22) {
      return .8;
    }
    const ratio = Math.floor(value23 / value22) / value4;
    const value24 = value23 % value22 / value5 * neckFullTurn;
    return mixBodyValue(.6, 1.04, smoothBodyStep(-.9, .35, Math.cos(value24 * 5 + 2.4 * Math.sin(ratio * 13)))) * mixBodyValue(.74, 1, smoothBodyStep(-.8, .3, outfit3.nrm[w * 3 + 1]));
  });
  for (const [item, item2, item3, item4] of [[.46, .85, torsoLevel(.585), 1], [2.75, .92, torsoLevel(.66), -1]]) {
    const value10 = outfit.n(8, 5);
    const value11 = outfit.n(6, 5);
    const items = resamplePath(sampleCatmullRom([0, .25, .55, 1].map(item7 => pointAt(mixBodyValue(item2, item3, item7), item - .06 * item4 * item7, (.022 - .0165 * smoothBodyStep(0, .6, item7)) * value)), 20), value10);
    const apply3 = value22 => mixBodyValue(.019, .0285, smoothBodyStep(0, .7, value22)) * value;
    let result2 = 0;
    for (let index2 = 0; index2 < value10; index2++) {
      result2 += pointDistance(items[index2], items[index2 + 1]);
    }
    const value12 = outfit3.begin();
    const value13 = sweepProfile(outfit3, items, items.map(item7 => fieldNormal(outfit2.drape, item7)), value11 * 2, (x, y, z) => {
      const cosine = Math.cos(y * neckFullTurn);
      const sine = Math.sin(y * neckFullTurn);
      const value22 = Math.sign(cosine) * Math.abs(cosine) ** .6;
      z[0] = value22 * apply3(x);
      z[1] = Math.sign(sine) * Math.abs(sine) ** .5 * .0046 * value + (sine > 0 ? 1 : .4) * mixBodyValue(.0052, .0026, x) * value * Math.cos(value22 * 5.4 + item4 + .8 * x) * (1 - value22 * value22 * .7);
    }, {
      skin: {
        rect: apply(.11, result2),
        uv: (x, y, z) => {
          const cosine = Math.cos(y * neckFullTurn);
          z[0] = .055 + .0545 * Math.sign(cosine) * Math.abs(cosine) ** .6;
          z[1] = result2 * clampBodyValue(1 - x, .002, .998);
        }
      }
    });
    outfit3.tint(value13, (x, y, z, w) => mixBodyValue(.72, 1, smoothBodyStep(0, .16, Math.floor((w - value13.v0) / (value11 * 2 + 1)) / value10)));
    const item5 = items[value10];
    const value14 = normalizePoint(addScaledPoint(item5, items[value10 - 1], -1));
    const up = normalizePoint(crossPoints(fieldNormal(outfit2.drape, item5), value14));
    const value15 = outfit.n(3, 4);
    for (let index3 = 0; index3 < value15; index3++) {
      const value16 = (index3 + .5) / value15 * 2 - 1;
      const value17 = addScaledPoint(item5, up, value16 * apply3(1) * .92);
      const value18 = (.021 + .004 * Math.sin(index3 * 2.7 + item4)) * value;
      const value19 = apply3(1) / value15 * .86;
      outfit.dye(index3 % 3 === 1 ? value2 : scarf.color, 0, .25, .7, fabricIndex.hair);
      outfit3.sweep([addScaledPoint(value17, value14, -.001 * value), addScaledPoint(value17, value14, .0035 * value), addScaledPoint(value17, value14, .006 * value), addScaledPoint(addScaledPoint(value17, value14, value18 * .6), up, value16 * .002 * value), addScaledPoint(addScaledPoint(value17, value14, value18), up, value16 * .003 * value)], (first, second) => {
        const value22 = [.7, 1, .62, .95, .5][second] * value19;
        return [value22, value22 * .75];
      }, outfit.n(3, 4), {
        up
      });
    }
    outfit.dye(scarf.color, 0, .25, 1, fabricIndex.knit);
    outfit3.end(value12);
    const item6 = items[value10 >> 1];
    const value20 = skel.add(`scarf${item4}0`, athleteBoneIndex.chest, items[1]);
    const value21 = skel.add(`scarf${item4}1`, value20, item6);
    outfit.springs.add([value20, value21], item5, {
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
    outfit3.weigh(value12, twoBoneSampler(value20, value21, (first, second) => smoothBodyStep(item6[1] + .012 * value, item6[1] - .012 * value, second)));
  }
}

export { buildNeckAccessories }
