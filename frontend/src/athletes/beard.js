// Beard and moustache surfaces, clumps and suspension chains. See issues 077.

import { findSurfaceDistanceAlongRay, mixBodyValue, sampleSurfaceRadii, smoothBodyStep, unitBodyValue } from './fields.js'
import { addScaledPoint, normalizePoint } from './vectors.js'
import { beardDistance } from './hairline.js'
import { skullAzimuth } from './features.js'

const longBeardProfiles = {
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
const beardFullness = {
  goatee: .7,
  beard: .8,
  full_beard: 1.15,
  chinstrap: .3,
  muttonchops: 1.05
};
const beardClumps = {
  full_beard: [[12, 2, 9.2, 1.75, .95], [33, 3, 8.8, 1.8, 1.3], [54, 1.7, 9, 1.7, 1.2, true], [71, .8, 7.6, 1.35, .8, true]],
  beard: [[15, 1.6, 5.2, 1.4, .5], [36, 3, 5.6, 1.5, .95], [56, 1.6, 6.2, 1.4, .9, true], [71, .7, 6.4, 1.15, .6, true]],
  goatee: [[8, 1.1, 4.4, 1.05, .35]],
  muttonchops: [[34, 1, 5.4, 1.5, .9, true], [48, 2.6, 7.6, 1.9, 1, true], [61, 1.8, 9.8, 2.15, 1.25, true], [75, .8, 10.8, 1.85, 1, true], [67, .3, 9, 1.7, 1.7, true]]
};
function* buildFacialHair(strands, style) {
  if (style === "none" || style === "stubble") {
    return;
  }
  const {
    g: mesh,
    H: head
  } = strands;
  const mouthY = head.mouth.y;
  const mouthWidth = head.mouth.w;
  const start = mesh.nv;
  const profile = longBeardProfiles[style];
  if (style !== "chinstrap") {
    buildMustache(strands, style);
  }
  yield;
  if (style !== "mustache") {
    yield* buildBeard(strands, style);
  }
  const part = mesh.end({
    v0: start,
    v1: 0,
    i0: 0,
    i1: 0
  });
  mesh.each(part, (x, y, z, w) => {
    mesh.srf[x * 3] = 0;
    if (w > 4) {
      mesh.ink[x] *= mixBodyValue(.15, 1, smoothBodyStep(0, .9, Math.max(Math.abs(y) - mouthWidth - .5, Math.abs(z - mouthY) - 1.2)));
    }
  });
  strands.whole(part, (x, y, z) => [x, (y - mouthY) * (y < mouthY ? .7 : .25), Math.max(z, 0) + 1], .4);
  if (!profile) {
    return;
  }
  const length = profile.base + profile.tip;
  const chinY = head.D.chinY + .8;
  const chinZ = head.z(0, chinY + .6) - 1.4;
  const chain = strands.chain("beard", [[0, chinY, chinZ], [0, chinY - length * .55, chinZ + .5], [0, chinY - length - .8, chinZ + .7]], {
    stiff: 300 - 18 * length,
    drag: 11,
    air: .6,
    radius: .5,
    limit: .42
  });
  strands.hang(part, chain, value => chinY - mesh.pos[value * 3 + 1]);
}
function* buildBeard(strands, style) {
  const {
    g: mesh,
    H: head,
    rnd: random,
    detail
  } = strands;
  const mouthY = head.mouth.y;
  head.mouth.w;
  const fullness = 1 + head.age * .12;
  const skull = head.skull;
  const clumps = beardFullness[style];
  const radians = Math.PI / 180;
  const surface = buildBeardSurface(strands, style, fullness);
  if (!detail) {
    return;
  }
  const apply = (first, second) => {
    const sine = Math.sin(first);
    const cosine = Math.cos(first);
    const surfaceDistanceAlongRay = findSurfaceDistanceAlongRay(skull, 0, second, -.4, sine, 0, cosine, 7.5, 13, .01);
    return [sine * surfaceDistanceAlongRay, second, cosine * surfaceDistanceAlongRay - .4];
  };
  const apply2 = (value8, value9, value10, value11, value12) => {
    const ratio = value10 / 9;
    const items = [value8];
    let value82 = value8;
    let result2 = normalizePoint(value9);
    for (let index = 1; index <= 9; index++) {
      result2 = normalizePoint([result2[0] - Math.sign(value82[0]) * Math.min(1, Math.abs(value82[0]) * .4) * value12 * ratio, result2[1] - .22 * ratio, result2[2] - (value82[1] < head.D.chinY + 1 && value82[2] > 2 ? .16 * ratio : 0)]);
      value82 = addScaledPoint(value82, result2, ratio);
      for (let index2 = 0; index2 < 2; index2++) {
        const value13 = skull(...value82);
        const value14 = value11 * smoothBodyStep(0, .45, index / 9) * mixBodyValue(1, .8, index / 9) + .12;
        const value15 = .2;
        if (value13 >= value14) {
          break;
        }
        value82 = addScaledPoint(value82, normalizePoint([skull(value82[0] + value15, value82[1], value82[2]) - value13, skull(value82[0], value82[1] + value15, value82[2]) - value13, skull(value82[0], value82[1], value82[2] + value15) - value13]), value14 - value13);
      }
      result2 = normalizePoint([value82[0] - items[index - 1][0], value82[1] - items[index - 1][1], value82[2] - items[index - 1][2]]);
      items.push(value82);
    }
    return items;
  };
  const matches = style === "muttonchops";
  for (const [item, [item2, item3, item4, item5, item6, item7]] of (beardClumps[style] ?? []).entries()) {
    for (const item8 of item % 2 ? [-1, 1] : [1, -1]) {
      if (detail < 2 && item % 2 !== (item8 > 0 ? 0 : 1)) {
        continue;
      }
      yield;
      const value = (item2 + random.range(-4, 4)) * radians;
      const value2 = smoothBodyStep(15, 60, item2);
      let result = item3 + (item7 ? 0 : head.D.chinY);
      if (item7) {
        for (result = 12; result > 1 && beardDistance(style, head, Math.sin(value) * 8, result, value) > -item3 * .55;) {
          result -= .3;
        }
        result -= item3 * .4;
      }
      const value3 = apply(item8 * value, result + random.range(-.4, .4));
      const value4 = matches ? [item8 * .24, -1, -.16] : [item8 * mixBodyValue(.1, -.08, value2), -1, mixBodyValue(.3, .12, value2)];
      strands.clump(apply2(addScaledPoint(value3, normalizePoint([value3[0], 0, value3[2]]), .05), value4, item4 * random.range(.88, 1.12), item6, matches ? -.02 : style === "goatee" ? .2 : .07), item5 * random.range(.9, 1.1), item5 * .4, {
        ridges: [1, 1, 2, 3][detail],
        rows: [3, 6, 9, 13][detail],
        root: matches ? .8 : .3,
        tip: matches ? .18 : .3,
        belly: matches ? .36 : .52,
        ink: matches ? .24 : .34,
        light: fullness * random.range(.94, 1.08),
        deep: .95,
        merge: true,
        out: value8 => [value8[0], mixBodyValue(.1, -.35, smoothBodyStep(3, -3, value8[1])), value8[2] + 1.5]
      });
    }
  }
  if (style !== "chinstrap" && !matches) {
    for (const item9 of detail > 1 ? [-.42, .42] : [0]) {
      strands.clump([0, .5, 1].map(item12 => {
        const value8 = item9 * mixBodyValue(1, .7, item12);
        const value9 = mouthY - 1.1 - 1.8 * item12;
        return [value8, value9, head.z(value8, value9) + .1 + .5 * Math.sin(item12 * 2.4)];
      }), .52, .34, {
        ridges: 1,
        tip: .3,
        belly: .5,
        ink: .2,
        light: fullness,
        deep: .9,
        merge: true,
        out: [0, 0, 1]
      });
    }
  }
  if (detail > 1) {
    for (const [item10, item11] of surface.entries()) {
      if (item10 % (detail > 2 ? 2 : 5)) {
        continue;
      }
      if (item10 % 10 === 0) {
        yield;
      }
      const value5 = normalizePoint([item11[0] * .05 + random.range(-.35, .35), -1, random.range(-.1, .5)]);
      const value6 = random.range(.7, 1.7) * (.6 + clumps * .4);
      const value7 = random.range(-.4, .4) * value6;
      strands.clump([0, .3, .65, 1].map(item12 => [item11[0] + value5[0] * value6 * item12 + value7 * item12 * item12, item11[1] + .6 + value5[1] * (value6 + .6) * item12, item11[2] + value5[2] * value6 * item12]), random.range(.09, .15), .09, {
        ridges: 1,
        rows: 4,
        root: 1,
        tip: .02,
        belly: .3,
        ink: .2,
        light: fullness * random.range(.9, 1.1),
        deep: .9,
        spike: true,
        out: [item11[0], 0, item11[2] + 1]
      });
    }
  }
}
function buildMustache(strands, style) {
  const {
    H: head,
    rnd: random,
    detail
  } = strands;
  const mouthY = head.mouth.y;
  const mouthWidth = head.mouth.w;
  const mustache = style === "mustache";
  const sideburns = style === "muttonchops";
  const fullness = 1 + head.age * .12;
  const value = sideburns ? 1.42 : mustache ? 1.12 : style === "full_beard" ? 1.05 : style === "beard" ? .82 : .66;
  const value2 = mustache ? [1, 2, 3, 4][detail] : [1, 2, 3, 3][detail];
  const value3 = mouthWidth + (sideburns ? 2.5 : mustache ? 1.75 : .85);
  for (const item of [1, -1]) {
    for (let index = 0; index < value2; index++) {
      const value4 = value2 > 1 ? index / (value2 - 1) : 0;
      const value5 = value3 * mixBodyValue(1, .62, value4) * random.range(.95, 1.04);
      const value6 = mouthY + mixBodyValue(1.12, 1.78, value4);
      const items = [];
      for (let index2 = 0; index2 <= 7; index2++) {
        const ratio = index2 / 7;
        const value7 = mixBodyValue(.06 + value4 * .1, value5, ratio);
        const value8 = value6 - (mustache ? .5 : sideburns ? 1.3 : .95) * value * Math.pow(ratio, 1.7) * mixBodyValue(1, 1.25, value4) + (mustache ? 1.5 * Math.pow(smoothBodyStep(.55, 1, ratio), 1.4) * (1 - value4 * .6) : 0);
        items.push([item * value7, value8, head.z(value7, Math.max(mouthY + .5, value8)) + .1 + (.42 - .1 * value4) * value * Math.sin(Math.PI * mixBodyValue(.12, mustache ? .7 : .86, ratio))]);
      }
      strands.clump(items, .62 * value * mixBodyValue(1, .82, value4), .44 * value, {
        ridges: Math.min(2, detail) || 1,
        rows: [4, 5, 7, 10][detail],
        root: .55,
        tip: mustache ? .02 : .16,
        belly: mustache ? .42 : .48,
        ink: .4,
        light: fullness * mixBodyValue(.92, 1.08, value4),
        deep: .72,
        out: value9 => [value9[0] * .25, .25, 1]
      });
    }
  }
}
function buildBeardSurface(strands, style, fullness) {
  const {
    g: mesh,
    H: head,
    rnd: random,
    detail
  } = strands;
  const value = head.mouth.y;
  const value2 = head.mouth.w;
  const value3 = beardFullness[style];
  const longBeardProfile = longBeardProfiles[style];
  const items = [0, 4.6, 1.2];
  const items2 = [0, .3, .954];
  const items3 = [0, .954, -.3];
  const value4 = 2.18;
  const items4 = [];
  const value5 = strands.n(4, 2);
  const apply = (x, y, z, w) => {
    for (let index4 = w ? 0 : 1; index4 <= z; index4++) {
      items4.push({
        f: mixBodyValue(x, y, index4 / z),
        ridge: .5,
        lock: -1,
        x: .25
      });
    }
  };
  if (longBeardProfile) {
    const value6 = Array.from({
      length: longBeardProfile.n + 1
    }, (first, second) => (second / longBeardProfile.n * 2 - 1) * longBeardProfile.a + (second && second < longBeardProfile.n ? random.range(-.3, .3) * (longBeardProfile.a / longBeardProfile.n) : 0));
    const value7 = strands.n(style === "goatee" ? 9 : 5, 3);
    apply(-value4, value6[0], value7, true);
    items4[items4.length - 1].ridge = 0;
    for (let lock = 0; lock < longBeardProfile.n; lock++) {
      for (let index = 1; index <= value5; index++) {
        const ratio = index / value5;
        items4.push({
          f: mixBodyValue(value6[lock], value6[lock + 1], ratio),
          ridge: Math.pow(Math.sin(Math.PI * ratio), .8),
          lock,
          x: (lock % 2 ? 1 - ratio : ratio) * .5
        });
      }
    }
    apply(value6[longBeardProfile.n], value4, value7, false);
  } else {
    apply(-value4, value4, strands.n(34, 20), true);
  }
  items4.reverse();
  const values = style === "chinstrap" || style === "goatee" ? (style === "goatee" ? goateeAngles : chinstrapAngles).filter((item, index4) => detail > 1 || index4 % 2 === 0) : beardAnglesByDetail[detail];
  const value8 = values.length - 1;
  const value9 = items4.length - 1;
  const value10 = value9 + 1;
  const ratio2 = Math.PI / 180;
  const apply2 = (x, y, z) => {
    const value15 = values[x] * ratio2;
    const sine = Math.sin(value15);
    const cosine = Math.cos(value15);
    const cosine2 = Math.cos(items4[y].f);
    const sine2 = Math.sin(items4[y].f);
    z[0] = items[0];
    z[1] = items[1];
    z[2] = items[2];
    z[3] = sine2 * sine;
    z[4] = items2[1] * cosine - items3[1] * cosine2 * sine;
    z[5] = items2[2] * cosine - items3[2] * cosine2 * sine;
  };
  const value11 = sampleSurfaceRadii(head.skull, value8, value9, apply2, 7.5, 15, .008);
  const float64Array = new Float64Array(6);
  const float32Array = new Float32Array((value8 + 1) * value10);
  const value12 = [.16, .12, .07, .05][detail];
  const apply3 = (x, y, z) => beardDistance(style, head, Math.abs(x), y, Math.abs(skullAzimuth(x, z)));
  const value13 = longBeardProfile ? Array.from({
    length: longBeardProfile.n
  }, (first, second) => {
    const value15 = Math.abs((second + .5) / longBeardProfile.n * 2 - 1);
    return {
      long: longBeardProfile.tip * mixBodyValue(1, longBeardProfile.side, value15) * random.range(.62, 1.2),
      way: random.range(-.7, .7)
    };
  }) : [];
  const items5 = [];
  const value14 = mesh.grid(value8, value9, (x, y, z) => {
    apply2(x, y, float64Array);
    const value15 = items4[y];
    const value16 = value11[x * value10 + y];
    const value17 = float64Array[0] + float64Array[3] * value16;
    const value18 = float64Array[1] + float64Array[4] * value16;
    const value19 = float64Array[2] + float64Array[5] * value16;
    const value20 = apply3(value17, value18, value19);
    const value21 = values[x];
    const value22 = value13[value15.lock];
    float32Array[x * value10 + y] = value20;
    const value23 = smoothBodyStep(value, value + .5, value18) * smoothBodyStep(value2 + 1.1, value2 + .5, Math.abs(value17)) * smoothBodyStep(3, 6, value19);
    const value24 = unitBodyValue((.12 - value20) / 1.5);
    const value25 = smoothBodyStep(30, 62, value21);
    const value26 = value3 * smoothBodyStep(0, 1, value24) * (1 - .9 * value23) * (value15.lock >= 0 || value15.ridge === 0 ? mixBodyValue(1, mixBodyValue(.62, 1.08, value15.ridge), value25) : 1) + value12;
    let result = 0;
    let result2 = 0;
    if (longBeardProfile && value21 <= beardEndDegrees) {
      const value27 = unitBodyValue(Math.abs(value15.f) / longBeardProfile.a);
      const value28 = value22 ? value22.long * (detail ? Math.pow(value15.ridge, .6) : mixBodyValue(.55, .85, value15.ridge)) * smoothBodyStep(50, beardTaperDegrees, value21) : 0;
      result = (longBeardProfile.base * mixBodyValue(1, longBeardProfile.side, value27) * smoothBodyStep(1.12, .8, value27) * smoothBodyStep(38, beardTaperDegrees, value21) * unitBodyValue(value24 * 3) + value28) * mixBodyValue(1, .25, smoothBodyStep(5.4, 6.4, Math.abs(value17)));
      result2 = value22 ? value22.way * (result / (longBeardProfile.base + longBeardProfile.tip)) ** 2 : 0;
    }
    const value29 = longBeardProfile && value21 > beardTaperDegrees && value21 <= beardEndDegrees ? 1 : 0;
    const value30 = float64Array[3] * .35 - value17 * (longBeardProfile && longBeardProfile.n < 5 ? .2 : .05);
    const value31 = -1;
    const value32 = .34 + .3 * float64Array[5];
    const ratio3 = result * (1 - .1 * value29) / Math.hypot(value30, value31, value32);
    z[0] = value17 + float64Array[3] * value26 + value30 * ratio3 + result2;
    z[1] = value18 + float64Array[4] * value26 + value31 * ratio3;
    z[2] = value19 + float64Array[5] * value26 + value32 * ratio3 - value29 * .55 * value3;
    if (value21 === beardTaperDegrees && value22 && value15.ridge > .2) {
      items5.push([z[0], z[1], z[2]]);
    }
  });
  mesh.gridNormals(value14, value8, value9, false);
  if (detail < 1) {
    for (let index2 = 0, index3 = (value14.v0 + values.indexOf(beardTaperDegrees) * value10) * 3; index2 < value10 * 3; index2++) {
      mesh.nrm[index3 + index2] = mesh.nrm[index3 + index2 - value10 * 3];
    }
  }
  mesh.map(value14, strands.lock, (item, index4, item2, item3, item4) => {
    const value15 = item - value14.v0;
    const value16 = value15 % value10;
    item4[0] = strands.lock.w * mixBodyValue(.01, .99, items4[value16].x);
    item4[1] = strands.lock.h * mixBodyValue(.12, .98, smoothBodyStep(20, beardTaperDegrees + 3, values[Math.floor(value15 / value10)]));
  });
  strands.color(value14, value15 => {
    const value16 = value15 - value14.v0;
    const value17 = values[Math.floor(value16 / value10)];
    const value18 = items4[value16 % value10];
    mesh.srf[value15 * 3] = 0;
    mesh.ink[value15] *= smoothBodyStep(.35, 1.3, -float32Array[value16]) * (style === "chinstrap" ? .4 : 1);
    return [0, mixBodyValue(1, detail ? .9 : 1, smoothBodyStep(0, -1.2, float32Array[value16])) * fullness * (value17 > beardTaperDegrees ? .5 : 1) * mixBodyValue(1, mixBodyValue(.62, 1.06, value18.ridge), longBeardProfile && value18.lock >= 0 ? smoothBodyStep(40, 72, value17) : 0)];
  });
  mesh.clip(value14, (x, y, z, w) => float32Array[w - value14.v0] ?? apply3(x, y, z));
  return items5;
}
const beardTaperDegrees = 82;
const beardEndDegrees = 85;
const beardAnglesByDetail = [[20, 34, 54, 70, beardTaperDegrees, 92, 126], [20, 28, 40, 54, 68, 77, beardTaperDegrees, beardEndDegrees, 96, 126], [20, 27, 36, 46, 56, 65, 73, 79, beardTaperDegrees, beardEndDegrees, 95, 109, 126], [20, 24, 29, 35, 41, 47, 53, 59, 65, 70, 75, 79, beardTaperDegrees, beardEndDegrees, 92, 101, 112, 126]];
const goateeAngles = [18, 21, 24, 27, 31, 37, 45, 54, 63, 71, 77, beardTaperDegrees, beardEndDegrees, 94, 106];
const chinstrapAngles = [44, 50, 56, 61, 66, 71, 76, 82, 88, 95, 103, 113, 126];

export { buildFacialHair }
