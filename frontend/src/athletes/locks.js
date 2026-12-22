// Long hair, hanging locks and bobs. See issues 077.

import { clampBodyValue, mixBodyValue, smoothBodyStep, unitBodyValue } from './fields.js'
import { hairChainPresets, hairFullTurn, hairHalfTurn, hairMassPresets, makeTipGradient, projectOntoScalp } from './hair-presets.js'
import { addScaledPoint, mixPoints, normalizePoint, polylineLength } from './vectors.js'
import { skullAzimuth } from './features.js'

// Vary lock roots and lengths with the seeded generator and share a chain along the mean path of each occupied sector.
function* buildHangingLocks(builder, options2) {
  const {
    rnd: random
  } = builder;
  const sectors = [[], [], [], [], []];
  const rootStep = 2;
  const fallSteps = 12;
  for (let index = 0; index < options2.count; index++) {
    const ratio = index / (options2.count - 1);
    const value = mixBodyValue(options2.a0, hairFullTurn - options2.a0, ratio);
    const value2 = value > hairHalfTurn ? value - hairFullTurn : value;
    const value3 = smoothBodyStep(options2.a0, hairHalfTurn * .8, Math.abs(value2));
    const value4 = mixBodyValue(options2.y[0], options2.y[1], (index % 2 * .6 + random.next() * .3) * smoothBodyStep(options2.a0, options2.a0 + .5, Math.abs(value2))) + (builder.hat.band ? 1.2 * smoothBodyStep(options2.a0 + .5, options2.a0, Math.abs(value2)) : 0);
    const sine = Math.sin(value2);
    const cosine = Math.cos(value2);
    const value5 = builder.hat.lid?.(value2) ?? 99;
    const value6 = value4 > value5 - 1.6 || value5 < 99 && Math.abs(value2) < 1.7 ? value5 + .6 : value4;
    let result = 8.4;
    for (let index2 = 0; index2 < 6; index2++) {
      result -= builder.cran(sine * result, value6, cosine * result - .8) * .9;
    }
    const items = builder.fall([sine * (result + .1), value6, cosine * (result + .1) - .8], normalizePoint([sine * (.55 + options2.flare), -.55, cosine * (.55 + options2.flare)]), random.range(...options2.len) * mixBodyValue(.88, 1, value3), fallSteps, {
      g: .3 - options2.flare * .2,
      off: .9 + index % 2 * .5,
      body: true
    });
    const value7 = random.next() * hairFullTurn;
    const value8 = random.range(.2, .6);
    sectors[Math.min(4, Math.floor(ratio * 5))].push(items.map((item4, index3) => {
      const ratio2 = index3 / fallSteps;
      const value9 = value8 * Math.sin(ratio2 * 5 + value7) * smoothBodyStep(.2, .6, ratio2) + 1.1 * value8 * smoothBodyStep(.7, 1, ratio2);
      return [item4[0] + sine * value9, item4[1], item4[2] + cosine * value9];
    }));
  }
  for (const [item, item2] of sectors.entries()) {
    if (!item2.length) {
      continue;
    }
    yield;
    const items2 = item2[0].map((item4, index3) => {
      let items3 = [0, 0, 0];
      for (const item5 of item2) {
        items3 = addScaledPoint(items3, item5[index3], 1 / item2.length);
      }
      return items3;
    });
    const chain = builder.chain(`lock${item}_`, [items2[rootStep], items2[5], items2[8], items2[fallSteps]], options2.hang);
    for (const item3 of item2) {
      yield;
      builder.clump(item3, options2.w * random.range(.82, 1.18), options2.h, {
        merge: true,
        root: .85,
        tip: .22,
        belly: .4,
        tips: value9 => smoothBodyStep(options2.tip, 1, value9),
        chain,
        from: -polylineLength(item3.slice(0, rootStep + 1)),
        ink: .5,
        light: random.range(.92, 1.1),
        deep: .8
      });
    }
  }
}
// For long hair outside the Steam and Riptide variants, drape two layers toward the shoulders or scarf, share one chain per occupied sector and skip front locks under a lid or band.
function* buildLongHair(builder, wave) {
  const {
    g: mesh,
    rnd: random,
    detail,
    H: head
  } = builder;
  const {
    lid: lidHeight,
    collar: collarHeight
  } = builder.hat;
  const groupCount = 5;
  const partX = -1.1;
  const groups = Array.from({
    length: groupCount
  }, () => []);
  const scalpSteps = 6;
  const fallSteps = 11;
  builder.shell({
    rise: (x, y, z, w) => mixBodyValue(.35, 1, smoothBodyStep(0, 3, z)) * mixBodyValue(.05, 1, smoothBodyStep(.05, .7, Math.abs(w - partX))),
    grooves: 9,
    depth: .45,
    flow: [partX, 34, -2],
    tone: .8,
    shine: .6
  });
  const shoulderHeightAt = value18 => {
    const {
      sc,
      oy
    } = head;
    const value19 = Math.sin(value18) * 9.4 * sc;
    const value20 = (Math.cos(value18) * 9.4 - 1) * sc;
    let result = 4;
    for (; result > -11 && builder.b.torso(value19, result * sc + oy, value20) > 1.7 * sc;) {
      result -= .6;
    }
    return result;
  };
  const scalpPoint = (first, second) => {
    const sine = Math.sin(first);
    const cosine = Math.cos(first);
    let result = 8.4;
    for (let index6 = 0; index6 < 6; index6++) {
      result -= builder.cran(sine * result, second, cosine * result - .8) * .9;
    }
    return [sine * result, second, cosine * result - .8];
  };
  for (const up of [0, 1]) {
    for (const item of [1, -1]) {
      for (let index = 0, index2 = [4, 5, 7, up ? 11 : 9][detail]; index < index2; index++) {
        yield;
        const ratio = (index + (up ? 0 : .5)) / (index2 - (up ? 1 : .5));
        const value = mixBodyValue(1, 3.1, Math.pow(unitBodyValue(ratio), .92));
        const value2 = item * value;
        const value3 = smoothBodyStep(1.05, 2.4, value);
        const value4 = smoothBodyStep(2.5, 1.95, value);
        const value5 = projectOntoScalp(builder, [partX + item * .15, 20, mixBodyValue(6.9, -9.2, Math.pow(unitBodyValue(ratio), 1.15))], .35);
        const value6 = lidHeight ? Math.min(12.6, lidHeight(value2) - .6) : 12.6;
        const value7 = scalpPoint(value2, value6);
        const value8 = up ? 1.95 : 1.15;
        const value9 = mixBodyValue(-3.4, -9.6, value3) - random.range(-1.6, 1.6);
        const value10 = collarHeight ?? mixBodyValue(value9, Math.max(value9, shoulderHeightAt(value2) + 1.9), value4);
        const value11 = Array.from({
          length: scalpSteps + 1
        }, (first, second) => {
          const ratio2 = second / scalpSteps;
          const value18 = mixPoints(lidHeight ? scalpPoint(value2, value6 + 1.2) : value5, value7, ratio2);
          return projectOntoScalp(builder, value18, value8 * mixBodyValue(.3, 1, smoothBodyStep(0, .4, ratio2)) * mixBodyValue(.35, 1, builder.press(skullAzimuth(value18[0], value18[2]), value18[1])));
        });
        const value12 = value11[scalpSteps];
        const value13 = value11[scalpSteps - 1];
        const values = builder.fall(value12, normalizePoint([value12[0] - value13[0], value12[1] - value13[1] - 1, value12[2] - value13[2]]), Math.max(3, (value12[1] - value10) * 1.05), fallSteps, {
          g: .34,
          off: 1 + .75 * up,
          body: true
        });
        const value14 = random.next() * hairFullTurn;
        const items = [...value11, ...values.slice(1)];
        const value15 = polylineLength(values);
        const minValue = Math.min(9, value15 * .55);
        const value16 = wave * smoothBodyStep(5, 15, value15);
        for (let index3 = 0; index3 < 4; index3++) {
          for (let index4 = scalpSteps - 2, index5 = items[index4 - 1]; index4 < scalpSteps + 5; index4++) {
            const item2 = items[index4];
            items[index4] = mixPoints(item2, mixPoints(index5, items[index4 + 1], .5), .6);
            index5 = item2;
          }
        }
        groups[Math.min(groupCount - 1, Math.floor(((item > 0 ? value : hairFullTurn - value) - 1) / ((hairFullTurn - 2) / groupCount)))].push({
          up,
          p: items.map((item9, index6) => {
            const maxValue = Math.max(0, (index6 - scalpSteps + 2) / (fallSteps + 2));
            const ratio2 = 1 / (Math.hypot(item9[0], item9[2] + 1.2) || 1);
            const value18 = item9[0] * ratio2;
            const value19 = (item9[2] + 1.2) * ratio2;
            const value20 = value16 * Math.sin(maxValue * minValue + value14) * smoothBodyStep(0, .3, maxValue);
            const value21 = .7 * Math.sin(hairHalfTurn * Math.min(1, maxValue * 1.4)) * (1 - value3 * .4) + .6 * value16 * Math.cos(maxValue * minValue + value14) * smoothBodyStep(0, .3, maxValue);
            return [item9[0] + value18 * value21 + value19 * value20, item9[1], item9[2] + value19 * value21 - value18 * value20];
          })
        });
      }
    }
  }
  const maneRange = mesh.begin();
  for (const [item3, item4] of groups.entries()) {
    if (!item4.length) {
      continue;
    }
    yield;
    const values2 = item4[0].p.map((item9, index6) => {
      let items2 = [0, 0, 0];
      for (const {
        p: item10
      } of item4) {
        items2 = addScaledPoint(items2, item10[index6], 1 / item4.length);
      }
      return items2;
    });
    const value17 = clampBodyValue(26 / polylineLength(values2.slice(scalpSteps - 1)), 1, 2.4);
    const chain = builder.chain(`mane${item3}_`, [scalpSteps - 1, scalpSteps + 3, scalpSteps + 7, scalpSteps + fallSteps].map(item9 => values2[item9]), {
      ...hairChainPresets.mane,
      stiff: hairChainPresets.mane.stiff * value17,
      drag: hairChainPresets.mane.drag * Math.sqrt(value17),
      limit: item3 && item3 < groupCount - 1 ? .75 : .35
    });
    for (const {
      p: item5,
      up: up2
    } of item4) {
      yield;
      builder.clump(item5, (up2 ? 1.95 : 2.2) * random.range(.88, 1.12), .8, {
        rows: [6, 9, 12, 18][detail],
        merge: true,
        root: .5,
        tip: .2,
        belly: .55,
        tips: makeTipGradient(.6),
        chain,
        from: -polylineLength(item5.slice(0, scalpSteps)),
        ink: .52,
        light: (up2 ? 1 : .86) * random.range(.94, 1.08),
        deep: .86
      });
    }
  }
  mesh.end(maneRange);
  if (lidHeight || builder.hat.band) {
    return;
  }
  const frontRange = mesh.begin();
  for (const [item6, item7, item8] of [[1, 15.5, .95], [-1, 13, .85], [1, 11, .5]]) {
    builder.clump(builder.fall(projectOntoScalp(builder, [partX + item6 * .3, 20, 6.9], .4), [item6 * 1.35, .42, .66], item7, 12, {
      g: .21,
      off: .8
    }), item8, item8 * .45, {
      root: .5,
      tip: .04,
      belly: .42,
      tips: makeTipGradient(.65),
      ink: .5,
      deep: .9
    });
  }
  builder.bounce("front", mesh.end(frontRange), [0, 14, 8], hairMassPresets.sweep, (first, second) => smoothBodyStep(20, 9, second));
}
// Cull fully covered shell triangles under a lid, layer fringe and side locks in alternating passes and bind the bob to seven angular samples.
function* buildBobHair(builder) {
  const {
    g: mesh,
    rnd: random,
    detail
  } = builder;
  const {
    lid: lidHeight
  } = builder.hat;
  const columns = builder.n(30, 24);
  const rows = builder.n(9, 8);
  const fringeAngle = .84;
  const fringeY = 15.3;
  const crownY = 24.4;
  const hemHeightAt = value3 => {
    const value4 = Math.abs(value3);
    if (value4 < fringeAngle) {
      return fringeY - .7 * (value4 / fringeAngle) ** 2;
    }
    return mixBodyValue(3.2, 1.6, smoothBodyStep(fringeAngle, 2.4, value4));
  };
  const surfacePoint = (x, y, z) => {
    const sine = Math.sin(x);
    const cosine = Math.cos(x);
    const value3 = unitBodyValue((14 - y) / 12);
    const value4 = mixBodyValue(-.8, z, builder.press(x, y)) - .5;
    y = Math.min(y, crownY + value4);
    const magnitude = Math.sqrt(Math.max(0, 1 - ((Math.max(y, 14) - 14) / (crownY + value4 - 14)) ** 2));
    const value5 = 9.3 + value4 + .9 * Math.sin(value3 * hairHalfTurn * .8) - 1.9 * smoothBodyStep(.78, 1, value3);
    const value6 = (cosine > 0 ? 9.7 : 11.2 + .6 * Math.sin(value3 * hairHalfTurn * .7)) + value4 - 1.6 * smoothBodyStep(.78, 1, value3);
    const ratio2 = magnitude / Math.hypot(sine / value5, cosine / value6);
    const float64Array = new Float64Array([sine * ratio2, y, cosine * ratio2 - .9]);
    builder.tuck(float64Array, x);
    return [float64Array[0], float64Array[1], float64Array[2]];
  };
  const sampleHeight = (first, second) => first > 14 ? 14 + (crownY - 14) * Math.cos(second * Math.acos((first - 14) / (crownY - 14))) : second < .45 ? 14 + (crownY - 14) * Math.cos(second / .45 * hairHalfTurn * .5) : mixBodyValue(14, first, (second - .45) / .55);
  const bobRange = mesh.begin();
  const savedHull = mesh.hull;
  const angles = Array.from({
    length: columns + 1
  }, (first, second) => {
    const value3 = second / columns * 2 - 1;
    const value4 = Math.abs(value3);
    return (value4 < .34 ? value4 / .34 * fringeAngle * .97 : mixBodyValue(fringeAngle * 1.03, hairHalfTurn, (value4 - .34) / .66)) * Math.sign(value3);
  });
  mesh.hull = false;
  const shell = mesh.grid(rows, columns, (x, y, z) => {
    const value3 = surfacePoint(angles[y], sampleHeight(hemHeightAt(angles[y]) + (Math.abs(angles[y]) < fringeAngle ? 2.2 : .7), 1 - x / rows), 0);
    for (let index3 = 0; index3 < 3; index3++) {
      z[index3] = value3[index3];
    }
  });
  mesh.gridNormals(shell, rows, columns, true);
  builder.color(shell, value3 => {
    mesh.srf[value3 * 3] = 0;
    const value4 = 1 - Math.floor((value3 - shell.v0) / (columns + 1)) / rows;
    return [smoothBodyStep(.7, 1, value4) * .6, .8];
  });
  mesh.map(shell, builder.lock, (item2, index3, item3, item4, item5) => {
    item5[0] = builder.lock.w * .25;
    item5[1] = builder.lock.h * .5 * (1 - Math.floor((item2 - shell.v0) / (columns + 1)) / rows);
  });
  if (lidHeight) {
    const uint8Array = new Uint8Array(shell.v1 - shell.v0);
    mesh.each(shell, (x, y, z, w) => {
      uint8Array[x - shell.v0] = builder.hidden(skullAzimuth(y, w), z) ? 1 : 0;
    });
    mesh.cull(shell, value3 => uint8Array[value3 - shell.v0] === 1);
  }
  mesh.rim(mesh.rowEdges(shell, columns, 0, false).filter((item2, index3) => Math.min(Math.abs(angles[index3 >> 1]), Math.abs(angles[(index3 >> 1) + 1])) > fringeAngle), 1.6, 3.5, .8);
  mesh.hull = savedHull;
  const sideCount = [11, 13, 17, 26][detail];
  const fringeCount = [5, 5, 7, 11][detail];
  const startFraction = .1;
  const addLock = (value3, value4, value5, value6, value7) => {
    const value8 = hemHeightAt(value3) + value6;
    const value9 = lidHeight ? .3 : startFraction;
    const items = [];
    for (let index3 = 0; index3 <= 22; index3++) {
      const value10 = mixBodyValue(value9, 1, index3 / 22);
      const value11 = sampleHeight(value8, value10);
      const value12 = value3 + value7 * (1 - value10) * (1 - value10);
      if (!(lidHeight && value11 > lidHeight(value12) + .3)) {
        items.push(surfacePoint(value12, value11, mixBodyValue(lidHeight ? .2 : -.45, value5, smoothBodyStep(0, .3, value10 - value9))));
      }
    }
    if (items.length > 4) {
      builder.clump(items, value4, .5, {
        rows: (builder.hat.band ? [9, 13, 18, 22] : [5, 7, 10, 15])[detail],
        even: true,
        root: lidHeight ? .9 : .3,
        belly: lidHeight ? .2 : .62,
        tip: .9,
        tips: value13 => smoothBodyStep(.62, 1, value13) * (Math.abs(value3) < fringeAngle ? .55 : 1),
        ink: .42,
        light: random.range(.93, 1.06),
        deep: .9,
        out: value13 => [value13[0], Math.max(value13[1] - 12, 0) * 1.1, value13[2] + .9]
      });
    }
  };
  for (const item of [0, 1]) {
    yield;
    for (let index = item; index < sideCount; index += 2) {
      const ratio = index / (sideCount - 1);
      const value = mixBodyValue(fringeAngle * 1.06, hairFullTurn - fringeAngle * 1.06, ratio);
      const value2 = value > hairHalfTurn ? value - hairFullTurn : value;
      addLock(value2, 26 / sideCount * (item ? 1.6 : 1.75), item ? .84 : .6, random.range(-.25, .25), random.range(-.1, .1));
    }
    for (let index2 = item; index2 < fringeCount; index2 += 2) {
      addLock(mixBodyValue(-fringeAngle, fringeAngle, (index2 + .5) / fringeCount), 8.6 / fringeCount * (item ? 1.15 : 1.3), item ? .85 : .5, random.range(-.2, .25), random.range(-.12, .12));
    }
  }
  mesh.end(bobRange);
  const sideAngle = fringeAngle * 1.04;
  const positiveAngle = value3 => value3 < 0 ? value3 + hairFullTurn : value3;
  const signedAngle2 = value3 => value3 > hairHalfTurn ? value3 - hairFullTurn : value3;
  builder.bell("bob", bobRange, [0, 1, 2, 3, 4, 5, 6].map(item2 => mixBodyValue(sideAngle, hairFullTurn - sideAngle, item2 / 6)), 12.5, value3 => hemHeightAt(signedAngle2(value3)), (first, second) => surfacePoint(signedAngle2(first), second, .5), {
    stiff: 125,
    damp: 4,
    air: .16,
    puff: .5,
    hold: 150,
    give: .004,
    flare: .8,
    twist: .35,
    bunch: .92,
    wide: 1.2,
    slap: .3
  }, value3 => {
    const value4 = skullAzimuth(mesh.pos[value3 * 3], mesh.pos[value3 * 3 + 2]);
    return [clampBodyValue(positiveAngle(value4), sideAngle, hairFullTurn - sideAngle), Math.abs(value4) < fringeAngle && mesh.pos[value3 * 3 + 1] > 13.4 ? 99 : mesh.pos[value3 * 3 + 1]];
  });
}

export { buildBobHair, buildHangingLocks, buildLongHair }
