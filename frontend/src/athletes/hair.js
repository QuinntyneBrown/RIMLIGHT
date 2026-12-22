// Build the selected hairstyle and tuck it under headwear. See issues 077.

import { skullAzimuth } from './features.js'
import { fadeTopHeight, hairDataForHead, hairlineHeight } from './hairline.js'
import { bodyNoise3D, clampBodyValue, mixBodyValue, smoothBodyStep, unitBodyValue } from './fields.js'
import { addScaledPoint, crossPoints, mixPoints, normalizePoint, polylineLength } from './vectors.js'
import { hairChainPresets, hairFullTurn, hairHalfTurn, hairMassPresets, makeTipGradient, nearestHairPointIndex, projectOntoScalp } from './hair-presets.js'
import { buildBobHair, buildHangingLocks, buildLongHair } from './locks.js'
import { sampleCatmullRom } from './head.js'

// Set hair shading directions before tucking vertices near the skull (up to 2.2 head units out) inside the band or up to 1.4 units past its edges.
function* buildAndTuckHair(builder, style) {
  const {
    g: mesh,
    hat: {
      band: bandHeight,
      bandH: bandHalfWidth = 1.6
    }
  } = builder;
  const hairRange = mesh.begin();
  yield* buildHairstyle(builder, style);
  builder.whole(mesh.end(hairRange));
  if (!bandHeight) {
    return;
  }
  const point = new Float64Array(3);
  mesh.each(hairRange, (x, y, z, w) => {
    const value = skullAzimuth(y, w);
    if (!(Math.abs(z - bandHeight(value)) > bandHalfWidth + 1.4 || builder.cran(y, z, w) > 2.2)) {
      point[0] = y;
      point[1] = z;
      point[2] = w;
      builder.tuck(point, value);
      mesh.pos.set(point, x * 3);
    }
  });
}
// Dispatch seeded styles, skipping bald and buzz meshes, lowering high ponytails under lids, and adding beads to long braids only at details 2 and 3.
function* buildHairstyle(builder, style) {
  const {
    rnd: random,
    H: head,
    detail,
    g: mesh
  } = builder;
  const {
    hair,
    id: athleteId
  } = hairDataForHead(head);
  const {
    beads
  } = hair;
  const {
    lid: lidHeight
  } = builder.hat;
  const limitByLid = (first, second) => lidHeight ? Math.min(second, lidHeight(first) - .4) : second;
  const distanceWeight = value118 => (x, y, z) => smoothBodyStep(.1, 1, head.cran(x, y, z) / value118);
  const scalpPoint = (x, y, z = 0) => {
    const sine2 = Math.sin(x);
    const cosine2 = Math.cos(x);
    let result = 8.4;
    for (let index21 = 0; index21 < 6; index21++) {
      result -= builder.cran(sine2 * result, y, cosine2 * result - .8) * .9;
    }
    return [sine2 * (result + z), y, cosine2 * (result + z) - .8];
  };
  const traceScalp = (x, y, callback, w = 9) => Array.from({
    length: w + 1
  }, (first, second) => {
    const value118 = mixPoints(x, y, second / w);
    return projectOntoScalp(builder, value118, callback(second / w) * mixBodyValue(.05, 1, builder.press(skullAzimuth(value118[0], value118[2]), value118[1])));
  });
  const chainForPaths = (x, values4, z, w) => {
    const value118 = values4[0].length - 1;
    const items6 = [];
    for (let index21 = 0; index21 <= value118; index21++) {
      let items7 = [0, 0, 0];
      for (const item45 of values4) {
        items7 = addScaledPoint(items7, item45[index21], 1 / values4.length);
      }
      items6.push(items7);
    }
    return builder.chain(x, [0, .36, .7, 1].map(item46 => items6[Math.round(mixBodyValue(z, value118, item46))]), w);
  };
  const chainOffset = (values4, second) => -polylineLength(values4.slice(0, second + 1));
  function* buildGatheredHair(flow2, second = {}) {
    builder.shell({
      rise: (x, y, z, w) => mixBodyValue(.3, second.rise ?? .75, smoothBodyStep(0, 3.5, z)) * (second.sym ? mixBodyValue(.05, 1, smoothBodyStep(.05, .5, Math.abs(w))) : 1),
      flow: flow2,
      grooves: 12,
      depth: .42,
      sym: second.sym
    });
    if (!detail || lidHeight) {
      return;
    }
    const value118 = 2 * Math.round(builder.n(second.count ?? 7, 4));
    for (let index21 = 0; index21 < value118; index21++) {
      const value119 = (index21 + .5) / value118 * hairFullTurn - hairHalfTurn + random.range(-.05, .05);
      const value120 = value119 < 0 ? -1 : 1;
      const value121 = second.sym ? [value120 * flow2[0], flow2[1], flow2[2]] : flow2;
      const value122 = hairlineHeight(head, value119) + random.range(-.1, .6);
      const value123 = scalpPoint(value119, value122, .1);
      const apply8 = value125 => .1 + .78 * Math.sin(hairHalfTurn * mixBodyValue(0, .68, value125));
      const values4 = traceScalp(value123, mixPoints(value123, value121, .92), apply8);
      for (const [item45, item46] of values4.entries()) {
        const value124 = smoothBodyStep(.45, .2, Math.abs(Math.abs(skullAzimuth(item46[0], item46[2])) - 1.62));
        if (value124 && item46[1] < 14.2) {
          values4[item45] = projectOntoScalp(builder, [item46[0], mixBodyValue(item46[1], 14.2, value124), item46[2]], apply8(item45 / (values4.length - 1)));
        }
      }
      if (!(polylineLength(values4) < 3)) {
        yield;
        builder.clump(values4, (second.w ?? 1.5) * random.range(.85, 1.15), .46, {
          root: .5,
          tip: .45,
          belly: .4,
          laid: true,
          ink: .32,
          light: random.range(.94, 1.1),
          deep: 1
        });
      }
    }
  }
  function* buildCoiledBun(x, y, z, w = {}) {
    const value118 = normalizePoint(y);
    const value119 = normalizePoint(Math.abs(value118[1]) < .9 ? crossPoints(value118, [0, 1, 0]) : crossPoints(value118, [1, 0, 0]));
    const value120 = crossPoints(value118, value119);
    const value121 = mesh.begin();
    const value122 = w.n ?? (detail > 1 ? 7 : 5);
    const value123 = w.tall ?? 1;
    const value124 = w.turn ?? 2.7;
    const apply8 = (x2, y2, z2 = z) => addScaledPoint(addScaledPoint(addScaledPoint(x, value119, Math.cos(x2) * Math.cos(y2) * z2), value120, Math.sin(x2) * Math.cos(y2) * z2), value118, Math.sin(y2) * z2 * value123);
    const apply9 = value130 => value131 => {
      const value132 = normalizePoint(addScaledPoint(value131, x, -1));
      return addScaledPoint(value132, crossPoints(value118, value132), value130);
    };
    builder.ball(x, value118, z * .96, z * .96 * value123, .6, w.tips ? .5 : 0);
    for (let index21 = 0; index21 < value122; index21++) {
      yield;
      const value125 = (index21 + random.range(-.12, .12)) / value122 * hairFullTurn;
      builder.clump(Array.from({
        length: 12
      }, (first, second) => {
        const ratio6 = second / 11;
        return apply8(value125 + value124 * ratio6, mixBodyValue(-.95, 1.4, Math.pow(ratio6, .9)), z * (.9 + .1 * Math.sin(hairHalfTurn * ratio6)));
      }), z * .6, z * .36, {
        root: .8,
        tip: .14,
        belly: .4,
        tips: w.tips,
        ink: .5,
        deep: .8,
        light: random.range(.94, 1.08),
        out: apply9(.45)
      });
    }
    builder.clump(Array.from({
      length: 15
    }, (first, second) => apply8(.4 + second / 14 * (hairFullTurn + .5), -.62 + .1 * Math.sin(second), z * 1)), z * .32, z * .26, {
      root: .4,
      tip: .2,
      belly: .5,
      tips: w.tips ? () => w.tips(.3) : undefined,
      ink: .45,
      deep: .9,
      out: apply9(0)
    });
    for (let index22 = 0; index22 < Math.round((w.ends ?? 0) * [0, .5, .8, 1][detail]); index22++) {
      const value126 = random.next() * hairFullTurn;
      const value127 = random.range(-.2, 1.1);
      const value128 = apply8(value126, value127);
      const value129 = normalizePoint(addScaledPoint(addScaledPoint(value128, x, -1), crossPoints(value118, addScaledPoint(value128, x, -1)), 2.4));
      builder.clump(builder.fall(addScaledPoint(value128, addScaledPoint(value128, x, -1), -.12), value129, random.range(3.4, 5.6) * z / 3, 7, {
        g: .22,
        off: 0
      }), .34, .2, {
        ridges: 1,
        root: .8,
        tip: .02,
        tips: w.tips ? () => 1 : undefined,
        ink: .4,
        deep: .9
      });
    }
    builder.whole(mesh.end(value121), (x2, y2, z2) => [x2 - x[0], y2 - x[1], z2 - x[2]]);
    builder.bounce(`knot${x[0]}`, value121, x, hairMassPresets.knot, (x2, y2, z2) => smoothBodyStep(-z, z * .8, (x2 - x[0]) * value118[0] + (y2 - x[1]) * value118[1] + (z2 - x[2]) * value118[2]));
  }
  function* buildBraidedBun(x, y, z) {
    const value118 = normalizePoint(crossPoints(y, [1, 0, 0]));
    const value119 = crossPoints(y, value118);
    const value120 = mesh.begin();
    const apply8 = (x2, y2, z2) => addScaledPoint(addScaledPoint(addScaledPoint(x, value118, Math.cos(x2) * y2), value119, Math.sin(x2) * y2), y, z2);
    builder.ball(addScaledPoint(x, y, -.6), y, z * .96, z * .8, .5);
    for (const [item45, item46, item47, item48] of [[z * 1.02, -1.5, 2, .3], [z * .76, .75, 1.85, 2.6], [z * .3, 2.5, 1.7, 4.4]]) {
      yield;
      builder.braid(Array.from({
        length: 28
      }, (first, second) => {
        const ratio6 = second / 27;
        const value123 = smoothBodyStep(.86, 1, ratio6);
        return apply8(item48 + ratio6 * (hairFullTurn + .35), item45 * (1 - .14 * value123), item46 + .9 * value123 - .5 * smoothBodyStep(.14, 0, ratio6));
      }), item47, {
        link: item47 * 1.15,
        ink: .55,
        light: random.range(.96, 1.06),
        shape: value123 => mixBodyValue(.7, 1, smoothBodyStep(0, .08, value123) * smoothBodyStep(1, .92, value123))
      });
    }
    builder.whole(mesh.end(value120), (x2, y2, z2) => [x2 - x[0], y2 - x[1], z2 - x[2]]);
    if (beads) {
      const value121 = hairFullTurn * z * .92;
      const value122 = Array.from({
        length: 49
      }, (first, second) => apply8(second / 48 * hairFullTurn, z * .92, -3.5));
      for (let index21 = 0; index21 < 12; index21++) {
        builder.cuff(value122, (index21 + .5) / 12, .98, value121 / 12 * .94, index21 % 3 ? index21 % 3 === 1 ? hair.tie ?? "#f7f1e6" : "#fffaf0" : beads.color, false);
      }
    } else {
      builder.tie(addScaledPoint(x, y, -3.5), y, z * .86, .8, hair.tie ?? "#f7f1e6");
    }
    builder.bounce("snail", value120, x, hairMassPresets.knot, (x2, y2, z2) => smoothBodyStep(-z, z * .8, (x2 - x[0]) * y[0] + (y2 - x[1]) * y[1] + (z2 - x[2]) * y[2]));
    yield* buildGatheredHair(addScaledPoint(x, y, -3.2));
    for (const item49 of [1, -1]) {
      for (const [item50, item51, item52, item53] of [[1.12, 13.6, 7.5, .5], [1.3, 12.8, 5.2, .4]]) {
        builder.clump(curlPath(builder.fall(scalpPoint(item49 * item50, item51, .1), [item49 * .7, -.4, .6], item52, 14, {
          g: .3,
          off: .5
        }), .34, 1.1), item53, item53 * .6, {
          ridges: 1,
          root: .5,
          tip: .06,
          belly: .4,
          ink: .5,
          deep: .95,
          merge: true
        });
      }
    }
  }
  function* buildPonytail(value118, value119, value120, value121, value122, color) {
    const value123 = normalizePoint(value119);
    const items6 = builder.fall(value118, value123, value120, 12, {
      g: color.g,
      off: 1.8,
      body: true
    });
    const value124 = [1.5, 1.3, 1, .9][detail];
    const items7 = items6.map((item45, index22) => normalizePoint(addScaledPoint(items6[Math.min(12, index22 + 1)], items6[Math.max(0, index22 - 1)], -1)));
    const items8 = items7.map(item45 => normalizePoint([0, -item45[2], item45[1]]));
    const chain3 = builder.chain("tail", [0, .33, .66, 1].map(item45 => items6[Math.round(item45 * 12)]), color.hang);
    const rounded = Math.round(value121 * [.6, .8, 1.35, 1.9][detail]);
    const value125 = mesh.begin();
    for (let index21 = 0; index21 < rounded; index21++) {
      yield;
      const value126 = index21 * 2.39996 + .4;
      const value127 = index21 ? mixBodyValue(.5, 1, index21 % 3 / 2) : 0;
      const cosine2 = Math.cos(value126);
      const value128 = Math.sin(value126) * (Math.sin(value126) < 0 ? .5 : 1);
      const value129 = index21 ? random.range(.7, 1.06) : 1;
      const value130 = random.next() * hairFullTurn;
      const value131 = value122 * value124 * (index21 < 3 ? 1 : random.range(.5, .78));
      const items9 = items6.map((item45, index22) => {
        const ratio6 = index22 / 12;
        const value135 = ratio6 * value129 * 12;
        const minValue2 = Math.min(11, Math.floor(value135));
        const value136 = mixPoints(items6[minValue2], items6[minValue2 + 1], value135 - minValue2);
        const value137 = value127 * value122 * color.spread * (.3 + 1.3 * Math.sin(hairHalfTurn * Math.pow(ratio6, .62) * .84));
        const value138 = .6 * Math.sin(ratio6 * 6 + value130) * smoothBodyStep(.15, .7, ratio6);
        const value139 = items8[Math.min(12, Math.round(value135))];
        const value140 = cosine2 * value137 - value128 * value138;
        const value141 = value128 * value137 + cosine2 * value138;
        return [value136[0] + value140, value136[1] + value139[1] * value141, value136[2] + value139[2] * value141];
      });
      builder.clump(items9, value131, value131 * .6, {
        root: .55,
        tip: .1,
        belly: .42,
        tips: makeTipGradient(color.tip ?? .55),
        chain: chain3,
        ink: .5,
        light: random.range(.88, 1.1),
        out: (first, second) => {
          const value135 = items8[Math.min(12, Math.round(second * 12))];
          return [cosine2, value135[1] * value128, value135[2] * value128];
        }
      });
    }
    builder.whole(mesh.end(value125), (x, y, z) => {
      const items10 = [x, y, z];
      const value135 = nearestHairPointIndex(items6, items10);
      const value136 = addScaledPoint(items10, items6[value135], -1);
      const value137 = items7[value135];
      const ratio6 = (value136[0] * value137[0] + value136[1] * value137[1] + value136[2] * value137[2]) * 12 / value120;
      const value138 = clampBodyValue(value135 + Math.sign(ratio6), 0, 12);
      const minValue2 = Math.min(Math.abs(ratio6), .5);
      const value139 = normalizePoint(mixPoints(value137, items7[value138], minValue2));
      return crossPoints(crossPoints(value139, addScaledPoint(items10, mixPoints(items6[value135], items6[value138], minValue2), -1)), value139);
    });
    const value132 = normalizePoint(crossPoints(value123, [1, 0, 0]));
    const value133 = crossPoints(value123, value132);
    const value134 = addScaledPoint(value118, value123, .5);
    builder.tie(addScaledPoint(value118, value123, -.35), value123, color.r, .55, hair.tie ?? "#f7f1e6");
    if (detail > 1) {
      builder.clump(Array.from({
        length: 13
      }, (first, second) => {
        const value135 = second / 12 * (hairFullTurn + .8);
        return addScaledPoint(addScaledPoint(addScaledPoint(value134, value132, Math.cos(value135) * color.r), value133, Math.sin(value135) * color.r), value123, .5 * (second / 12) - .1);
      }), .62, .34, {
        root: .8,
        tip: .1,
        belly: .5,
        ink: .45,
        deep: .95,
        out: value135 => addScaledPoint(value135, value134, -1)
      });
    }
  }
  const curlPath = (values4, y, z) => {
    const value118 = random.next() * hairFullTurn;
    const value119 = values4.length - 1;
    const value120 = polylineLength(values4);
    return values4.map((item45, index21) => {
      const ratio6 = index21 / value119;
      const value121 = value118 + ratio6 * value120 * z;
      const value122 = y * smoothBodyStep(0, .3, ratio6) * mixBodyValue(1, .75, ratio6);
      const ratio7 = 1 / (Math.hypot(item45[0], item45[2] + 1) || 1);
      const value123 = item45[0] * ratio7;
      const value124 = (item45[2] + 1) * ratio7;
      return [item45[0] + (value124 * Math.cos(value121) + value123 * Math.sin(value121)) * value122, item45[1] + .25 * Math.sin(value121 * 2) * value122, item45[2] + (-value123 * Math.cos(value121) + value124 * Math.sin(value121)) * value122];
    });
  };
  const jitterRoot = (x, y, z) => {
    const value118 = normalizePoint([z[0] + random.range(-.9, .9), z[1] + random.range(-.9, .9), z[2] + random.range(-.9, .9)]);
    return {
      p: addScaledPoint(x, value118, y * .93),
      n: value118
    };
  };
  function* buildCrownCloud(x, y, z, w) {
    const items6 = [0, 13, -1.2];
    const value118 = mesh.begin();
    const lobes3 = [];
    const apply8 = (first, second) => Math.sqrt(unitBodyValue((builder.over(first, second) + .4) / 5)) * builder.press(first, second);
    for (const [item45, [item46, item47, item48]] of [y, z].entries()) {
      for (const item49 of builder.roots(item46, {
        inset: .15,
        phMin: -.9
      })) {
        if (builder.hat.band && item49.y < builder.hat.band(item49.th) && Math.abs(item49.th) < 1.75) {
          continue;
        }
        const value119 = apply8(item49.th, item49.y);
        const value120 = mixBodyValue(item47, item48, value119) * random.range(.84, 1.18) * mixBodyValue(.4, 1, builder.press(item49.th, item49.y));
        const maxValue = Math.max(.1, x * value119 * random.range(.94, 1.06) - value120 * (item45 ? .45 : .8));
        lobes3.push({
          p: addScaledPoint(item49.p, item49.n, maxValue),
          r: value120
        });
      }
    }
    yield;
    yield* builder.cloud({
      c: items6,
      from: [0, -.25, 1],
      to: [0, -1, -.3],
      arc: 268,
      rows: builder.n(w.rows ?? 32),
      cols: builder.n(w.cols ?? 38),
      lobes: lobes3,
      tips: w.tips,
      under: w.under,
      ground: value121 => {
        let result = 9;
        for (let index21 = 0; index21 < 6; index21++) {
          result -= builder.cran(items6[0] + value121[0] * result, items6[1] + value121[1] * result, items6[2] + value121[2] * result) * .92;
        }
        const value122 = items6[1] + value121[1] * result;
        const value123 = skullAzimuth(value121[0] * result, items6[2] + value121[2] * result);
        const value124 = builder.over(value123, value122);
        return [result, builder.hidden(value123, value122) ? -.6 : value124 < 0 ? Math.max(-.7, value124) : x * .62 * apply8(value123, value122) * smoothBodyStep(0, 1.2, value124)];
      }
    });
    yield;
    return mesh.end(value118);
  }
  const drapeFromScalp = (value118, value119, value120, value121, value122, value123) => {
    const value124 = traceScalp(value118, scalpPoint(value119, value120), value127 => value121 * mixBodyValue(.35, 1, smoothBodyStep(0, .35, value127)), scalpSteps);
    const value125 = value124[scalpSteps];
    const value126 = value124[scalpSteps - 1];
    return [...value124, ...builder.fall(value125, normalizePoint([value125[0] - value126[0], value125[1] - value126[1] - .6, value125[2] - value126[2]]), value122, value123.n ?? 10, {
      g: value123.g,
      off: value123.off,
      body: true
    }).slice(1)];
  };
  const scalpSteps = 5;
  const buildFade = value118 => {
    builder.shell({
      rise: (x, y, z) => .5 + .35 * smoothBodyStep(0, 3, z),
      keep: (first, second) => fadeTopHeight("fade", first) - .5 - second,
      soft: 2.4,
      flow: [0, 21, -9],
      pole: .42,
      rings: value118 ? [.066, .3] : undefined,
      nap: true,
      depth: 0,
      cols: 36,
      tips: () => 1
    });
  };
  function* buildLongStrands(x, y, callback) {
    const value118 = Array.from({
      length: 6
    }, () => []);
    const maxValue = Math.max(3, Math.round(x / 4));
    for (const item45 of [1, -1]) {
      for (const item46 of [0, 1]) {
        for (let index21 = 0; index21 < maxValue; index21++) {
          yield;
          const ratio6 = (index21 + (item46 ? .5 : 0) + random.range(-.12, .12)) / (maxValue - .5);
          const value119 = item45 * mixBodyValue(1, 3.06, unitBodyValue(ratio6));
          const value120 = mixBodyValue(6.6, -9.4, unitBodyValue(ratio6));
          const value121 = item46 ? .35 + y.part : 3.6;
          const value122 = projectOntoScalp(builder, [item45 * value121, 20, value120], .3);
          const value123 = 13.4 - random.range(0, 1);
          if (lidHeight && value123 > lidHeight(value119) - .5) {
            const value124 = lidHeight(value119) - .3;
            value118[(item45 < 0 ? 0 : 3) + (ratio6 < .33 ? 0 : ratio6 < .7 ? 1 : 2)].push([...traceScalp(scalpPoint(value119, value124 + .4), scalpPoint(value119, value124 - .5), () => y.w * .8, scalpSteps), ...builder.fall(scalpPoint(value119, value124 - .5, y.w), [Math.sin(value119) * .4, -1, Math.cos(value119) * .4], random.range(...y.len), 12, {
              g: y.g,
              off: y.w + .1,
              body: true
            }).slice(1)]);
            continue;
          }
          value118[(item45 < 0 ? 0 : 3) + (ratio6 < .33 ? 0 : ratio6 < .7 ? 1 : 2)].push(drapeFromScalp(value122, value119, value123, y.w * (item46 ? 1.9 : .85), random.range(...y.len), {
            g: y.g,
            off: y.w * (item46 ? 1.55 : .95) + .1,
            n: 12
          }));
        }
      }
    }
    let result = 0;
    for (const [item47, item48] of value118.entries()) {
      if (!item48.length) {
        continue;
      }
      const value125 = chainForPaths(`hair${item47}_`, item48, scalpSteps, y.hang);
      for (const item49 of item48) {
        yield;
        callback(item49, result++, value125, chainOffset(item49, scalpSteps));
      }
    }
  }
  const setCrestNormals = (first, second) => builder.whole(first, (x, y, z) => {
    const value118 = unitBodyValue(head.cran(x, y, z) / second);
    const value119 = normalizePoint([0, y - 11.5, z + 2]);
    return [Math.sqrt(1 - value118 * value118 * .96) * clampBodyValue(x / .8, -1, 1), value119[1] * value118 * value118, value119[2] * value118 * value118];
  });
  const addStrandBead = (value118, value119, value120, value121, value122, value123 = .55) => {
    if (beads && detail > 1 && value119 % beads.every === beads.every >> 1) {
      builder.cuff(value118, value123 + .25 * (value119 * .37 % 1), value120, beads.metal ? 1.5 : 1.25, beads.color, !!beads.metal, value121, value122);
    }
  };
  switch (style) {
    case "bald":
    case "buzz":
      return;
    case "fade":
      buildFade(!lidHeight && hair.wave !== 0);
      return;
    case "flattop":
      {
        if (lidHeight) {
          buildFade(false);
          return;
        }
        const value = builder.n(44, 20);
        const value2 = builder.n(8, 5);
        const value3 = 7.9;
        const value4 = -.6;
        const value5 = detail > 1 ? .1 : 0;
        const apply = value118 => 27.3 + value118 * .05;
        const apply2 = (first, second) => {
          const sine2 = Math.sin(first);
          const cosine2 = Math.cos(first);
          const value118 = 3.5;
          const value119 = Math.pow(Math.abs(sine2 / value3) ** value118 + Math.abs(cosine2 / (cosine2 > 0 ? 8.7 : 9.9)) ** value118, -1 / value118) * second;
          return [sine2 * value119, cosine2 * value119 + value4];
        };
        const apply3 = value118 => mixBodyValue(hairlineHeight(head, value118) - .05, fadeTopHeight("flattop", value118) - .5, smoothBodyStep(.86, 1.02, Math.abs(value118)));
        const value6 = mesh.grid(value2, value, (x, y, z) => {
          const value118 = (y / value - .5) * hairFullTurn;
          const value119 = apply3(value118);
          const ratio6 = x / value2;
          const sine2 = Math.sin(value118);
          const cosine2 = Math.cos(value118);
          const value120 = smoothBodyStep(1.1, .8, Math.abs(value118));
          const [value121, value122] = apply2(value118, mixBodyValue(.97, 1.035, ratio6));
          const value123 = mixBodyValue(value119, apply(value122) - .12, ratio6);
          let result = 8.6;
          for (let index21 = 0; index21 < 6; index21++) {
            result -= builder.cran(sine2 * result, value123, cosine2 * result - .8) * .9;
          }
          const value124 = smoothBodyStep(0, mixBodyValue(.6, .3, value120), ratio6);
          const value125 = value5 * (bodyNoise3D(sine2 * 9 + 20, value123 * .9, cosine2 * 9 + 20) - .5) * smoothBodyStep(.2, .5, ratio6);
          result += .06 + value125;
          z[0] = mixBodyValue(sine2 * result, value121 + sine2 * value125, value124);
          z[1] = value123;
          z[2] = mixBodyValue(cosine2 * result - .8, value122 + cosine2 * value125, value124);
        });
        mesh.gridNormals(value6, value2, value, true);
        for (let index = 0; index < (value2 + 1) * (value + 1); index++) {
          const [value7, value8] = apply2((index % (value + 1) / value - .5) * hairFullTurn, 1);
          const value9 = value8 > value4 ? 8.7 : 9.9;
          const value10 = (value6.v0 + index) * 3;
          const value11 = normalizePoint([Math.sign(value7) * Math.abs(value7 / value3) ** 2.5 / value3, 0, Math.sign(value8 - value4) * Math.abs((value8 - value4) / value9) ** 2.5 / value9]);
          const value12 = normalizePoint([mixBodyValue(mesh.nrm[value10], value11[0], .75), mixBodyValue(mesh.nrm[value10 + 1], 0, .75), mixBodyValue(mesh.nrm[value10 + 2], value11[2], .75)]);
          mesh.nrm[value10] = value12[0];
          mesh.nrm[value10 + 1] = value12[1];
          mesh.nrm[value10 + 2] = value12[2];
        }
        builder.naps(value6);
        builder.color(value6, (x, y, z) => {
          const ratio6 = Math.floor((x - value6.v0) / (value + 1)) / value2;
          mesh.srf[x * 3] = 0;
          mesh.ink[x] *= smoothBodyStep(.04, .4, ratio6);
          return [smoothBodyStep(.5, .66, ratio6), mixBodyValue(.96, 1.02, smoothBodyStep(14, 22, z)) * mixBodyValue(1, 1.18, smoothBodyStep(.86, 1, ratio6))];
        });
        const value13 = mesh.grid(5, value, (x, y, z) => {
          const value118 = (y / value - .5) * hairFullTurn;
          const value119 = [1.035, 1, .78, .5, .25, 0][x];
          const [value120, value121] = apply2(value118, value119);
          z[0] = value120;
          z[2] = value121;
          z[1] = apply(value121) + (x === 0 ? -.12 : .12 + (x > 1 ? value5 * 1.6 * (bodyNoise3D(value120 * .8 + 30, 3, value121 * .8 + 30) - .4) : 0));
        });
        mesh.gridNormals(value13, 5, value, true);
        mesh.each(value13, value118 => {
          const value119 = value118 * 3;
          if (value118 - value13.v0 > value) {
            mesh.nrm[value119] *= .35;
            mesh.nrm[value119 + 1] = 1;
            mesh.nrm[value119 + 2] *= .35;
          }
        });
        builder.naps(value13);
        builder.color(value13, value118 => {
          mesh.srf[value118 * 3] = 0;
          if (value118 - value13.v0 > 2 * value + 1) {
            mesh.srf[value118 * 3 + 2] = -1;
          }
          return [1, 1.3];
        });
        mesh.each(value6, value118 => {
          if (value118 >= value6.v1 - value - 1) {
            const value119 = value118 * 3;
            const value120 = normalizePoint([mesh.nrm[value119], .9, mesh.nrm[value119 + 2]]);
            mesh.smo[value119] = value120[0];
            mesh.smo[value119 + 1] = value120[1];
            mesh.smo[value119 + 2] = value120[2];
          }
        });
        return;
      }
    case "afro":
      {
        const tips = (x, y, z) => smoothBodyStep(.2, .95, head.cran(x, y, z) / 5.4);
        const value14 = yield* buildCrownCloud(5.4, [34, 2.2, 3.5], [builder.n(64, 30), 1, 1.9], {
          tips,
          rows: 36,
          cols: 44
        });
        builder.whole(mesh.end(value14), (x, y, z) => [x, y - 13, z + 1.2]);
        builder.bounce("crown", value14, [0, 22, -1.4], hairMassPresets.afro, distanceWeight(5.4));
        return;
      }
    case "frohawk":
      {
        const lobes = [];
        const value15 = mesh.begin();
        const items = [0, 11.5, -2];
        for (let index2 = 0; index2 < 15; index2++) {
          for (const item of [0, 1, -1]) {
            const value16 = mixBodyValue(.78, 3.5, (index2 + (item ? .5 : 0) + random.range(-.15, .15)) / 14.5);
            const value17 = value16 < hairHalfTurn / 2 ? value16 : hairHalfTurn - value16;
            const value18 = value16 < hairHalfTurn / 2 ? 0 : hairHalfTurn;
            const value19 = builder.scalp(value18, value17);
            if (builder.hidden(value18, value19.p[1] + 3)) {
              continue;
            }
            const value20 = smoothBodyStep(3.65, 2.75, value16);
            const value21 = 6.6 * (.6 + .44 * Math.sin(hairHalfTurn * clampBodyValue((value16 - .35) / 3.3, 0, 1))) * mixBodyValue(.2, 1, value20);
            const value22 = (item ? 1.75 : 2.2) * random.range(.78, 1.25) * mixBodyValue(.5, 1, value20);
            lobes.push({
              p: addScaledPoint([item * 1.35, value19.p[1], value19.p[2]], value19.n, item ? value21 * .5 : value21 - value22 * .8),
              r: value22
            });
            if (item) {
              lobes.push({
                p: addScaledPoint([item * 1.6, value19.p[1], value19.p[2]], value19.n, value21 * .2),
                r: 1.6 * mixBodyValue(.6, 1, value20)
              });
            }
            for (let index3 = 0; index3 < (detail ? 3 : 0); index3++) {
              const value23 = jitterRoot(addScaledPoint([item * 1.35, value19.p[1], value19.p[2]], value19.n, item ? value21 * random.range(.3, .6) : value21 - value22 * .8), value22, [item * .9, value19.n[1], value19.n[2]]);
              lobes.push({
                p: addScaledPoint(value23.p, value23.n, -.5),
                r: random.range(.9, 1.35)
              });
            }
          }
        }
        if (!lobes.length) {
          return;
        }
        const tips2 = (x, y, z) => smoothBodyStep(1.6, 5.6, head.cran(x, y, z));
        yield* builder.cloud({
          c: items,
          from: [0, -.2, 1],
          to: [0, -1, -.35],
          arc: 78,
          rows: builder.n(42),
          cols: builder.n(20),
          lobes,
          tips: tips2,
          ground: value118 => {
            let result = 9;
            for (let index21 = 0; index21 < 6; index21++) {
              result -= builder.cran(value118[0] * result, items[1] + value118[1] * result, items[2] + value118[2] * result) * .92;
            }
            return [result, -.6];
          }
        });
        setCrestNormals(mesh.end(value15), 6.6);
        builder.bounce("crest", value15, [0, 24, -4], hairMassPresets.crest, distanceWeight(6.4));
        return;
      }
    case "curly":
      {
        const value24 = [1, .75, .4, 0][detail];
        const value25 = mixBodyValue(1, 1.6, value24);
        const value26 = mixBodyValue(.1, .06, value24);
        const value27 = mixBodyValue(.85, 1.15, value24);
        const value28 = yield* buildCrownCloud(mixBodyValue(2.3, 3.3, value24), [26, 1.7, 2.7], [builder.n(8, 6), 1.1, 1.6], {
          tips: () => .35 * value24,
          rows: [30, 24, 16, 15][detail],
          cols: [36, 30, 20, 19][detail],
          under: mixBodyValue(.8, 1, value24)
        });
        for (const item2 of builder.roots([30, 38, 56, 78][detail], {
          inset: .35,
          phMin: -.35
        })) {
          yield;
          const value29 = builder.press(item2.th, item2.y);
          const value30 = smoothBodyStep(1, .3, Math.abs(item2.th));
          const value31 = smoothBodyStep(.7, .95, item2.n[1]);
          if (value29 < .4) {
            continue;
          }
          const value32 = random.next() * hairFullTurn;
          const value33 = normalizePoint([item2.n[0] * .8 + Math.sin(item2.th) * .55 + random.range(-.35, .35) + value31 * Math.sin(value32), (Math.max(item2.n[1], 0) * .5 + .22) * (1 - .8 * value31), (item2.n[2] * .8 + Math.cos(item2.th) * .55) * (1 - .45 * value30) + random.range(-.35, .35) + value31 * Math.cos(value32)]);
          const value34 = builder.fall(addScaledPoint(item2.p, item2.n, mixBodyValue(1, 1.6, value24) * value29), value33, random.range(6.4, 9.6) * mixBodyValue(1, .8, value30), 12, {
            g: mixBodyValue(.26, .48, value30),
            off: mixBodyValue(2, 2.6, value24) * value29
          });
          builder.clump(curlPath(value34, .62, mixBodyValue(1.25, 1, value24)), random.range(1, 1.35) * value25, value27, {
            ridges: detail > 2 ? 2 : 1,
            rows: [6, 7, 10, 14][detail],
            roll: polylineLength(value34) * value26,
            root: .8,
            tip: mixBodyValue(.12, .3, value24),
            belly: .4,
            tips: makeTipGradient(.3),
            ink: .5,
            light: random.range(.9, 1.1),
            deep: mixBodyValue(.6, .85, value24)
          });
        }
        builder.bounce("crown", mesh.end(value28), [0, 22, -1.4], hairMassPresets.curls, distanceWeight(3.4));
        const length = 5;
        const value35 = Array.from({
          length
        }, () => []);
        for (const item3 of [0, 1]) {
          for (let index4 = 0, index5 = [7, 8, 11, 17][detail]; index4 < index5; index4++) {
            const ratio = (index4 + (item3 ? .5 : 0) + random.range(-.15, .15)) / (index5 - .5);
            const value36 = mixBodyValue(1.12, hairFullTurn - 1.12, unitBodyValue(ratio));
            const sine = Math.sin(value36);
            const cosine = Math.cos(value36);
            const value37 = smoothBodyStep(1.2, 2.2, Math.min(value36, hairFullTurn - value36));
            const minValue = Math.min(mixBodyValue(14.4, 11.6, item3), lidHeight ? lidHeight(value36) - .4 : 99);
            const value38 = scalpPoint(value36, minValue, item3 ? .4 : 1.4);
            value35[Math.min(length - 1, Math.floor(unitBodyValue(ratio) * length))].push(curlPath(builder.fall(value38, [sine * .9, -.3, cosine * .9], random.range(12.5, 16.5) * mixBodyValue(.86, 1.05, value37), 16, {
              g: .32,
              off: item3 ? 1.2 : 2.3,
              body: true
            }), random.range(.65, 1), 1.12));
          }
        }
        for (const [item4, item5] of value35.entries()) {
          if (!item5.length) {
            continue;
          }
          const chain = chainForPaths(`mane${item4}_`, item5, 2, hairChainPresets.curls);
          for (const item6 of item5) {
            yield;
            builder.clump(item6, 1.3 * value25 * random.range(.85, 1.2), value27, {
              ridges: detail > 2 ? 2 : 1,
              rows: [8, 10, 14, 20][detail],
              roll: polylineLength(item6) * value26 * .9,
              root: .85,
              tip: mixBodyValue(.1, .25, value24),
              belly: .4,
              tips: makeTipGradient(.35),
              chain,
              from: chainOffset(item6, 2),
              ink: .5,
              light: random.range(.92, 1.08)
            });
          }
        }
        return;
      }
    case "puffs":
      {
        const value39 = limitByLid(2.1, 99) - 4;
        yield* buildGatheredHair(lidHeight ? [7, value39, -6] : [8.4, 18.9, -3.6], {
          sym: true,
          count: 8,
          w: 1.3
        });
        for (const item7 of [1, -1]) {
          const value40 = lidHeight ? [item7 * 9.8, value39, -8.8] : [item7 * 11.2, 20.7, -4.6];
          const value41 = normalizePoint(lidHeight ? [item7 * .75, -.05, -.66] : [item7 * .86, .52, -.22]);
          const value42 = mesh.begin();
          const lobes2 = [];
          for (const [item8, item9, item10, item11] of [[10, 2.2, 2.2, 2.7], detail > 1 ? [34, 3.95, 1.25, 1.8] : [16, 3.7, 1.7, 2.1]]) {
            for (let index6 = 0; index6 < item8; index6++) {
              const value43 = 1 - 2 * (index6 + .5) / item8;
              const value44 = index6 * 2.39996 + item9;
              const magnitude = Math.sqrt(1 - value43 * value43);
              const items2 = [Math.cos(value44) * magnitude, value43, Math.sin(value44) * magnitude];
              const value45 = random.range(item10, item11);
              lobes2.push({
                p: addScaledPoint(value40, items2, item9 * random.range(.94, 1.08)),
                r: value45
              });
            }
          }
          const tips3 = (x, y, z) => smoothBodyStep(-3.5, 4.5, (x - value40[0]) * value41[0] + (y - value40[1]) * value41[1] + (z - value40[2]) * value41[2]);
          yield;
          yield* builder.cloud({
            c: value40,
            from: normalizePoint([-value41[0], -value41[1] + .6, -value41[2]]),
            to: normalizePoint([-value41[0], -value41[1] - .6, -value41[2]]),
            arc: 338,
            reach: [-1.7, 1.7],
            rows: [14, 20, 29, 44][detail],
            cols: [18, 26, 36, 54][detail],
            lobes: lobes2,
            tips: tips3,
            ground: () => [3.6, .4]
          });
          builder.whole(mesh.end(value42), (x, y, z) => [x - value40[0], y - value40[1], z - value40[2]]);
          builder.bounce(`puff${item7}`, value42, value40, hairMassPresets.puff, (x, y, z) => smoothBodyStep(-5, 2.5, (x - value40[0]) * value41[0] + (y - value40[1]) * value41[1] + (z - value40[2]) * value41[2]));
          builder.tie(addScaledPoint(value40, value41, -4.1), value41, 1.9, .5, hair.tie ?? "#f7f1e6");
        }
        return;
      }
    case "twists":
      {
        const value46 = mesh.begin();
        const {
          band
        } = builder.hat;
        builder.shell({
          rise: (x, y, z) => mixBodyValue(.3, 1, smoothBodyStep(0, 3, z)),
          grooves: 18,
          depth: .5,
          flow: [0, 40, -10],
          ink: false,
          tone: .6,
          shine: .3
        });
        for (const [item12, item13] of builder.roots([34, 42, 60, 84][detail], {
          inset: .8,
          phMin: -.45
        }).entries()) {
          if (builder.press(item13.th, item13.y) < .5 || band && item13.y < band(item13.th)) {
            continue;
          }
          yield;
          const value47 = normalizePoint([item13.n[0] * 1.1 + random.range(-.25, .25), lidHeight ? -.5 : Math.max(item13.n[1], 0) * .75 + .5, item13.n[2] * 1.05 + random.range(-.25, .25)]);
          const value48 = builder.fall(addScaledPoint(item13.p, item13.n, -.2), value47, random.range(8.2, 11.6), 10, {
            g: lidHeight ? .4 : .17,
            off: .9
          });
          builder.twist(value48, .96 * random.range(.88, 1.12), {
            turn: 3.3,
            flat: .64,
            tips: makeTipGradient(.44, .58),
            ink: .5
          });
          addStrandBead(value48, item12, 1.02, undefined, 0, .3);
        }
        builder.bounce("twists", mesh.end(value46), [0, 22, -2], hairMassPresets.twists, distanceWeight(5.5));
        return;
      }
    case "locs_long":
      builder.shell({
        rise: (x, y, z) => mixBodyValue(.3, .8, smoothBodyStep(0, 3, z)),
        grooves: 13,
        depth: .5,
        flow: [0, 22, -5],
        ink: false,
        tone: .7
      });
      yield* buildLongStrands([22, 24, 28, 34][detail], {
        len: [15, 24],
        hang: hairChainPresets.locs,
        part: .4,
        w: .95,
        g: .34
      }, (x, y, chain3, from) => {
        const value118 = .95 * random.range(.84, 1.16);
        const value119 = random.next() * hairFullTurn;
        builder.twist(x, value118, {
          turn: 4.2,
          flat: .78,
          tips: makeTipGradient(.7, .88),
          chain: chain3,
          from,
          ink: .5,
          light: random.range(.9, 1.08),
          shape: value120 => (1 + .09 * Math.sin(value120 * 15 + value119) + .06 * Math.sin(value120 * 31 + value119 * 2)) * mixBodyValue(.9, 1, smoothBodyStep(0, .2, value120)) * mixBodyValue(1, .84, smoothBodyStep(.7, 1, value120))
        });
        addStrandBead(x, y, value118 * 1.12, chain3, from);
      });
      return;
    case "braids_long":
      builder.shell({
        rise: (x, y, z, w) => mixBodyValue(.2, .6, smoothBodyStep(0, 3, z)) * mixBodyValue(.1, 1, smoothBodyStep(.05, .4, Math.abs(w))),
        grooves: 12,
        depth: .5,
        flow: [9, 12, -9],
        sym: true,
        ink: false,
        tone: .7
      });
      yield* buildLongStrands([24, 26, 30, 36][detail], {
        len: [21, 30],
        hang: hairChainPresets.braids,
        part: 0,
        w: .72,
        g: .36
      }, (x, y, chain3, from) => {
        builder.braid(x, .72, {
          link: .86,
          tips: makeTipGradient(.45, .72),
          chain: chain3,
          from,
          ink: .46,
          light: random.range(.92, 1.08)
        });
        addStrandBead(x, y, .84, chain3, from, .5);
      });
      return;
    case "locs_up":
      {
        const flow = [0, 22.2, -5.2];
        const value49 = normalizePoint([0, 1, -.5]);
        const value50 = builder.n(13, 14);
        builder.shell({
          rise: (x, y, z) => .35 * smoothBodyStep(0, 1.5, z),
          flow,
          line: .3,
          tone: .5,
          rows: 10,
          cols: 28,
          shine: 0
        });
        for (let index7 = 0; index7 < value50; index7++) {
          const value51 = (index7 + .5) / value50 * hairFullTurn - hairHalfTurn;
          const value52 = hairlineHeight(head, value51) + .4;
          if (builder.hidden(value51, value52)) {
            continue;
          }
          yield;
          const value53 = scalpPoint(value51, value52);
          const value54 = lidHeight ? unitBodyValue((lidHeight(value51) + .7 - value52) / (flow[1] - value52)) : 1;
          builder.twist(traceScalp(value53, mixPoints(value53, flow, value54 * .96), () => .35, 10), 1.12, {
            turn: 3.4,
            flat: .74,
            laid: true,
            ink: .34,
            light: random.range(.95, 1.08),
            shape: value118 => Math.sqrt(smoothBodyStep(0, .12, value118)) * mixBodyValue(1, .6, smoothBodyStep(.45, 1, value118 * value54))
          });
        }
        if (lidHeight) {
          return;
        }
        const value55 = mesh.begin();
        const value56 = [14, 17, 21, 28][detail];
        for (let index8 = 0; index8 < value56; index8++) {
          yield;
          const value57 = index8 * 2.39996;
          const magnitude2 = Math.sqrt((index8 + .5) / value56);
          const value58 = normalizePoint([Math.cos(value57) * magnitude2 * 1.1, .95, Math.sin(value57) * magnitude2 * 1.1 - .35]);
          const value59 = builder.fall(addScaledPoint(flow, [Math.cos(value57) * magnitude2, .4, Math.sin(value57) * magnitude2], 1), value58, random.range(10.5, 17), 12, {
            g: .19,
            off: 1
          });
          const value60 = .92 * random.range(.85, 1.15);
          const value61 = random.next() * hairFullTurn;
          builder.twist(value59, value60, {
            turn: 3.8,
            flat: .74,
            tips: makeTipGradient(.55, .72),
            ink: .52,
            shape: value118 => 1 + .08 * Math.sin(value118 * 13 + value61)
          });
          addStrandBead(value59, index8, value60 * 1.14, undefined, 0, .42);
        }
        builder.bounce("locs", mesh.end(value55), addScaledPoint(flow, value49, 7), hairMassPresets.spray, (x, y, z) => smoothBodyStep(1, 9, Math.hypot(x - flow[0], y - flow[1], z - flow[2])));
        builder.tie(addScaledPoint(flow, value49, .5), value49, 1.95, .8, hair.tie ?? "#c9563a");
        return;
      }
    case "cornrows":
      {
        const value62 = [7, 9, 9, 9][detail];
        const items3 = [];
        for (let index9 = 0; index9 < value62; index9++) {
          const value63 = (index9 + .5) / value62 * 2 - 1;
          const values = [];
          for (let index10 = 0; index10 <= 44; index10++) {
            const ratio2 = index10 / 44;
            const value64 = mixBodyValue(.4, 3.78, ratio2);
            const value65 = value63 * mixBodyValue(1.2, 1, smoothBodyStep(.5, 1, ratio2)) + .16 * Math.sin(ratio2 * 7.5) * (1 - .5 * Math.abs(value63));
            const items4 = [Math.sin(value65), Math.cos(value65) * Math.sin(value64), Math.cos(value65) * Math.cos(value64)];
            const value66 = builder.scalp(Math.atan2(items4[0], items4[2]), Math.asin(clampBodyValue(items4[1], -1, 1)), .24);
            const value67 = skullAzimuth(value66.p[0], value66.p[2]);
            if (builder.over(value67, value66.p[1]) < .1 || builder.hidden(value67, value66.p[1])) {
              if (values.length > 9) {
                break;
              }
              values.length = 0;
              continue;
            }
            values.push(value66.p);
          }
          if (!(values.length < 10)) {
            yield;
            builder.braid(values, .82, {
              link: .95,
              laid: true,
              ink: .4,
              light: 1.05,
              shape: value118 => mixBodyValue(.35, 1, smoothBodyStep(0, .3, value118))
            });
            items3.push(values);
          }
        }
        const values2 = items3.map(values4 => values4[values4.length - 1]);
        if (!values2.length) {
          return;
        }
        let items5 = [0, 0, 0];
        for (const item14 of values2) {
          items5 = addScaledPoint(items5, item14, 1 / values2.length);
        }
        const chain2 = builder.chain("rows", [items5, addScaledPoint(items5, [0, -4.5, -1.2]), addScaledPoint(items5, [0, -11, -1.6])], hairChainPresets.cornrows);
        for (const [item15, item16] of values2.entries()) {
          const value68 = mixPoints(item16, items5, .25);
          const value69 = builder.fall(item16, normalizePoint([value68[0] - item16[0], -1, -.55]), random.range(8.5, 12), 9, {
            g: .1,
            off: .7,
            body: true
          });
          builder.braid(value69, .62, {
            link: .8,
            tips: makeTipGradient(.3, .5),
            chain: chain2,
            ink: .48
          });
          addStrandBead(value69, item15, .78, chain2, 0, .72);
          yield;
        }
        return;
      }
    case "ponytail":
    case "high_pony":
      {
        const value70 = style === "high_pony" && !lidHeight;
        const value71 = value70 ? 22 : limitByLid(hairHalfTurn, 15.8) - 1.4;
        yield* buildGatheredHair(value70 ? [0, value71, -6.6] : [0, value71 + .2, -10.6], {
          count: value70 ? 8 : 7
        });
        if (value70) {
          yield* buildPonytail([0, 22.5, -6.4], [0, 1.25, -.72], 38, 14, 2.4, {
            g: .13,
            hang: hairChainPresets.high,
            spread: 1.25,
            r: 1.95
          });
        } else {
          yield* buildPonytail([0, value71, -10.2], [0, .3, -1], 18, 9, 1.7, {
            g: .2,
            hang: hairChainPresets.tail,
            spread: .8,
            r: 1.5
          });
        }
        return;
      }
    case "bun":
    case "topknot":
      {
        const enabled = !lidHeight;
        const value72 = limitByLid(hairHalfTurn, 17.8) - 3;
        if (enabled && style === "bun") {
          yield* buildBraidedBun([0, 26.3, -5.4], normalizePoint([0, 1, -.34]), 4.9);
          return;
        }
        yield* buildGatheredHair(enabled ? [0, 22.6, -4.2] : [0, value72 - .6, -10.4]);
        if (enabled) {
          yield* buildCoiledBun([0, 25.2, -5.4], [0, 1, -.3], 3.5, {
            tall: .9,
            ends: 8,
            turn: 2.3
          });
          builder.tie([0, 22.7, -4.65], normalizePoint([0, 1, -.3]), 2.3, .7, hair.tie ?? "#f7f1e6");
        } else {
          yield* buildCoiledBun([0, value72, -11.6], [0, .3, -1], 3.5, {
            tall: .78,
            ends: 5
          });
        }
        return;
      }
    case "space_buns":
      {
        const value73 = limitByLid(2.3, 99) - 3.2;
        yield* buildGatheredHair(lidHeight ? [6.2, value73, -7] : [6.4, 20.6, -2.2], {
          sym: true,
          count: 8,
          w: 1.35
        });
        for (const item17 of [1, -1]) {
          yield* buildCoiledBun(lidHeight ? [item17 * 7.2, value73, -8.4] : [item17 * 7.6, 22, -2.8], lidHeight ? [item17 * .7, .1, -.7] : [item17 * .62, .8, -.1], lidHeight ? 2.9 : 3.5, {
            tall: .86,
            tips: makeTipGradient(.25, .95),
            ends: 3,
            turn: 2.7 * item17
          });
        }
        if (lidHeight) {
          return;
        }
        const value74 = mesh.begin();
        for (const item18 of [1, -1]) {
          for (const [item19, item20, item21, item22] of [[15.4, 13.5, 1.25, .5], [14.2, 10, 1, .25], [14.9, 7, .6, .6]]) {
            const value75 = scalpPoint(item18 * (item19 > 15 ? .9 : 1.04), item19, .1);
            const value76 = builder.fall(value75, [item18 * .6, .1, .6], item20, 11, {
              g: .3,
              off: .7,
              pull: [-item18 * .03, 0, -.01]
            });
            builder.clump(value76, item21, item21 * .5, {
              root: .4,
              tip: .05,
              belly: .4,
              tips: makeTipGradient(item22),
              ink: .55,
              deep: .9,
              merge: true
            });
          }
        }
        builder.bounce("front", mesh.end(value74), [0, 8, 8], hairMassPresets.sweep, (first, second) => smoothBodyStep(14, 3, second));
        return;
      }
    case "mohawk":
      {
        builder.shell({
          rise: (x, y, z) => .3 + .9 * smoothBodyStep(0, 1.5, z),
          keepX: 1.9,
          soft: .9,
          grooves: 8,
          depth: .3,
          flow: [0, 40, 0]
        });
        const value77 = [6, 7, 8, 9][detail];
        const value78 = mesh.begin();
        for (let index11 = 0; index11 < value77; index11++) {
          for (const item23 of detail > 1 ? [1, -1] : [0]) {
            const ratio3 = (index11 + (item23 > 0 ? .5 : 0)) / (value77 - .5);
            const value79 = mixBodyValue(.92, 2.86, ratio3);
            const value80 = value79 < hairHalfTurn / 2 ? value79 : hairHalfTurn - value79;
            const value81 = value79 < hairHalfTurn / 2 ? 0 : hairHalfTurn;
            const value82 = builder.scalp(value81, value80);
            if (builder.hidden(value81, value82.p[1] + 3)) {
              continue;
            }
            yield;
            const value83 = mixBodyValue(-.32, .5, ratio3);
            const value84 = normalizePoint([item23 * .1 + random.range(-.05, .05), value82.n[1] + .25, value82.n[2] - value83 * .6]);
            const value85 = 12.6 * (.62 + .44 * Math.sin(hairHalfTurn * clampBodyValue(ratio3 * .9 + .11, 0, 1))) * (index11 % 2 ? .86 : 1.02) * random.range(.94, 1.06);
            const value86 = builder.fall(addScaledPoint([item23 * .55, value82.p[1], value82.p[2]], value82.n, -.3), value84, value85, 8, {
              g: .012 * mixBodyValue(-1, 2, ratio3),
              off: 0,
              pull: [-item23 * .014, 0, -.012]
            });
            builder.clump(value86, (item23 ? 2.5 : 2.9) * mixBodyValue(1.05, .8, ratio3), item23 ? 1.15 : 1.3, {
              spike: true,
              merge: true,
              root: 1,
              belly: .05,
              tip: .02,
              rows: [3, 4, 7, 11][detail],
              tips: makeTipGradient(.42, .95),
              ink: .62,
              light: random.range(.94, 1.08),
              deep: .7,
              out: [item23 || 1, .05, 0]
            });
          }
        }
        for (let index12 = 0, index13 = [4, 6, 8, 10][detail]; index12 < index13; index12++) {
          const ratio4 = index12 / (index13 - 1);
          const value87 = index12 % 2 ? 1 : -1;
          const value88 = mixBodyValue(14.2, 7.8, ratio4);
          const value89 = scalpPoint(hairHalfTurn, value88, .1);
          if (!builder.hidden(hairHalfTurn, value88 + 2)) {
            yield;
            builder.clump(builder.fall([value87 * .5, value89[1], value89[2]], normalizePoint([value87 * .1, mixBodyValue(-.12, -1.5, ratio4), -1]), mixBodyValue(7.8, 4.6, ratio4) * random.range(.94, 1.06), 7, {
              g: .1,
              off: .3
            }), mixBodyValue(2.4, 1.5, ratio4), mixBodyValue(1, .62, ratio4), {
              spike: true,
              merge: true,
              root: 1,
              belly: .05,
              tip: .02,
              rows: [3, 4, 6, 9][detail],
              tips: makeTipGradient(.42, .95),
              ink: .55,
              light: random.range(.94, 1.08),
              deep: .75,
              out: [value87, .1, -.35]
            });
          }
        }
        setCrestNormals(mesh.end(value78), 11);
        builder.bounce("crest", value78, [0, 25, -4], hairMassPresets.crest, distanceWeight(9));
        return;
      }
    case "spikes":
      {
        builder.shell({
          rise: (x, y, z) => mixBodyValue(.5, 1.7, smoothBodyStep(0, 3.5, z)),
          grooves: 9,
          depth: .4,
          flow: [0, 24, -4],
          ink: false,
          tone: .8
        });
        const {
          band: band2,
          bandH: hat = 1.6
        } = builder.hat;
        const value90 = mesh.begin();
        const apply4 = (x, y, z) => builder.clump(x, y, z, {
          ridges: Math.min(2, detail),
          rows: [3, 4, 6, 9][detail],
          root: .92,
          tip: 0,
          belly: .1,
          spike: true,
          tips: makeTipGradient(.36, .84),
          ink: .62,
          light: random.range(.95, 1.1),
          deep: .66
        });
        if (!lidHeight) {
          for (const [item24, item25] of builder.roots([22, 26, 34, 50][detail], {
            inset: 1.5,
            phMin: -.42
          }).entries()) {
            if (item24 % 4 === 0) {
              yield;
            }
            if (builder.press(item25.th, item25.y) < .5 || band2 && item25.y < band2(item25.th)) {
              continue;
            }
            const value91 = item24 % 5 < 2 ? 1 : item24 % 5 < 4 ? .72 : .5;
            const value92 = smoothBodyStep(2, -8, item25.p[2]);
            const value93 = mixBodyValue(1.15, 2.15, value91) * random.range(.9, 1.1);
            const value94 = normalizePoint([item25.n[0] * 1.15 + random.range(-.16, .16), Math.max(item25.n[1], -.1) + .42, item25.n[2] - .15 - value92 * .2 + random.range(-.12, .12)]);
            apply4(builder.fall(addScaledPoint(item25.p, item25.n, .2), value94, 11.6 * value91 * random.range(.88, 1.1) * mixBodyValue(1, .86, value92), 8, {
              g: -.012,
              off: .3
            }), value93, value93 * .72);
          }
        }
        if (!band2) {
          for (const [item26, item27, item28] of [[-.62, 8.8, 1.1], [-.4, 6.4, .8], [-.2, 9.4, 1.25], [.06, 7.2, .9], [.24, 10.2, 1.3], [.48, 7.4, .9], [.66, 9.6, 1.15], [.88, 8.6, .9]]) {
            const value95 = builder.scalp(item26, .78);
            if (!builder.hidden(item26, value95.p[1])) {
              apply4(builder.fall(value95.p, [item26 * .9 + .16, .5, 1], item27, 9, {
                g: .32,
                off: .5
              }), item28, item28 * .6);
            }
          }
        }
        for (const item29 of [1, -1]) {
          for (const [item30, item31] of [[1.12, 9.4], [1.3, 7]]) {
            const value96 = scalpPoint(item29 * item30, Math.min(16, lidHeight ? lidHeight(item30) - .5 : band2 ? band2(item30) - hat : 16));
            apply4(builder.fall(value96, [item29, lidHeight || band2 ? -.6 : .1, .45], item31, 8, {
              g: .3,
              off: .6
            }), 1, .55);
          }
        }
        builder.bounce("spikes", mesh.end(value90), [0, 23, 0], hairMassPresets.spikes, distanceWeight(7.5));
        return;
      }
    case "undercut":
      {
        builder.shell({
          rise: (x, y, z, w) => .3 + 1.5 * smoothBodyStep(15.4, 18.5, y) * smoothBodyStep(-4.8, -2.4, w) * mixBodyValue(.8, 1, smoothBodyStep(0, 2, z)),
          keep: (first, second) => mixBodyValue(15.2, fadeTopHeight("undercut", first) - .4, smoothBodyStep(-.38, .38, Math.sin(first))) - second,
          soft: 1.3,
          grooves: 8,
          depth: .4,
          flow: [30, 10, 4]
        });
        if (lidHeight) {
          return;
        }
        const value97 = mesh.begin();
        const value98 = [7, 8, 10, 13][detail];
        for (const item32 of [0, 1]) {
          for (let index14 = 0; index14 < value98; index14++) {
            yield;
            const ratio5 = (index14 + item32 * .5) / (value98 - .5);
            const value99 = mixBodyValue(6.9, -7.2, ratio5);
            const value100 = projectOntoScalp(builder, [mixBodyValue(-3.4, -1.4, item32), 20, value99], .4);
            const value101 = normalizePoint([1, .62 - .2 * ratio5 + item32 * .12, .5 - .95 * ratio5]);
            builder.clump(builder.fall(value100, value101, mixBodyValue(16.5, 11.5, ratio5) * random.range(.9, 1.08) * mixBodyValue(.86, 1, item32), 11, {
              g: mixBodyValue(.18, .15, ratio5),
              off: 1 + .7 * item32
            }), 1.75 * random.range(.85, 1.15), .95, {
              root: .55,
              tip: .1,
              belly: .42,
              tips: makeTipGradient(.56),
              ink: .55,
              light: random.range(.92, 1.1),
              deep: .72
            });
          }
        }
        for (const [item33, item34, item35, item36] of [[-.1, [.72, .72, 1], 15, 1.35], [.12, [.82, .62, .95], 14, 1.2], [.36, [.9, .5, .8], 12.5, 1.05]]) {
          builder.clump(builder.fall(builder.scalp(item33, .92).p, item34, item35, 11, {
            g: .27,
            off: .6
          }), item36, item36 * .5, {
            root: .6,
            tip: .05,
            belly: .4,
            tips: makeTipGradient(.5),
            ink: .55,
            deep: .8
          });
        }
        builder.bounce("sweep", mesh.end(value97), [7, 17, 2], hairMassPresets.sweep, value118 => smoothBodyStep(-1, 10, value118));
        return;
      }
    case "slick":
      {
        builder.shell({
          rise: (x, y, z) => mixBodyValue(.35, 1.3, smoothBodyStep(0, 2.4, z)) * mixBodyValue(.72, 1.4, smoothBodyStep(.9, .2, Math.abs(x)) * smoothBodyStep(16, 19.5, y)),
          flow: [0, 5, -14],
          grooves: 9,
          depth: .5,
          cols: 48,
          soft: 1.4
        });
        if (lidHeight) {
          return;
        }
        const value102 = builder.n(8, 6);
        for (let index15 = 0; index15 < value102; index15++) {
          yield;
          const value103 = (index15 + .5) / value102 * 2 - 1;
          const value104 = value103 * 1;
          const value105 = scalpPoint(value104, hairlineHeight(head, value104) + .7, .2);
          const value106 = scalpPoint(Math.sign(value103) * mixBodyValue(hairHalfTurn - .15, 2.1, Math.abs(value103)), mixBodyValue(12, 11, Math.abs(value103)));
          const value107 = projectOntoScalp(builder, [value103 * 6.6, 21.4 - 3.4 * value103 * value103, -2], 1.2);
          const apply5 = value118 => (.5 + 1.15 * Math.sin(hairHalfTurn * mixBodyValue(.12, .8, value118))) * mixBodyValue(1.1, .75, Math.abs(value103));
          builder.clump([...traceScalp(value105, value107, value118 => apply5(value118 * .5), 7), ...traceScalp(value107, value106, value118 => apply5(.5 + value118 * .5), 7).slice(1)], 1.65, .58, {
            tip: .3,
            belly: .4,
            laid: true,
            ink: .4,
            light: random.range(.94, 1.1),
            deep: .9,
            rows: [4, 6, 9, 15][detail]
          });
        }
        const value108 = mesh.begin();
        builder.clump(builder.fall(builder.scalp(.16, .86, .6).p, [.35, .5, 1], 7.4, 9, {
          g: .42,
          off: .5
        }), .55, .3, {
          ridges: 1,
          root: .5,
          tip: .02,
          ink: .5,
          deep: .9
        });
        builder.bounce("front", mesh.end(value108), [0, 16, 9], hairMassPresets.sweep, (first, second) => smoothBodyStep(20, 14, second));
        return;
      }
    case "mullet":
      {
        builder.shell({
          rise: (x, y, z) => mixBodyValue(.4, 1.2, smoothBodyStep(0, 3, z)),
          grooves: 9,
          depth: .45,
          flow: [0, 10, -12],
          tone: .85
        });
        if (!lidHeight) {
          const value109 = mesh.begin();
          for (const [item37, item38, item39, item40] of [[1.32, 5, 8.4, .34], [1.02, 6, 8.6, .5], [.74, 6, 7.8, .66]]) {
            for (let index16 = 0, index17 = Math.round(item38 * [.7, .8, 1, 1.35][detail]); index16 < index17; index16++) {
              const value110 = mixBodyValue(-1.05, 1.05, (index16 + random.range(.2, .8)) / index17) * mixBodyValue(1, 1.6, smoothBodyStep(1, 1.3, item37));
              const value111 = builder.scalp(value110, item37);
              if (!(builder.press(skullAzimuth(value111.p[0], value111.p[2]), value111.p[1]) < .5)) {
                yield;
                builder.clump(builder.fall(addScaledPoint(value111.p, value111.n, .1), normalizePoint([value111.n[0] * .55 + random.range(-.18, .18), item40, -.8]), item39 * random.range(.8, 1.2), 8, {
                  g: .1,
                  off: .9
                }), 1.7 * random.range(.8, 1.2), .95, {
                  merge: true,
                  spike: true,
                  root: 1,
                  tip: .04,
                  belly: .25,
                  tips: makeTipGradient(.6),
                  ink: .5,
                  light: random.range(.94, 1.1),
                  deep: .8
                });
              }
            }
          }
          builder.bounce("top", mesh.end(value109), [0, 23, 2], hairMassPresets.spikes, distanceWeight(6));
        }
        yield* buildHangingLocks(builder, {
          a0: 1.72,
          count: [10, 13, 17, 23][detail],
          len: [15, 20],
          w: 1.8,
          h: .8,
          flare: .22,
          tip: .5,
          y: [13.5, 7.5],
          hang: hairChainPresets.mullet
        });
        return;
      }
    case "shag":
      {
        builder.shell({
          rise: (x, y, z) => mixBodyValue(.5, 1.6, smoothBodyStep(0, 3, z)),
          grooves: 8,
          depth: .45,
          flow: [0, 26, -4],
          ink: false,
          tone: .75
        });
        const apply6 = value118 => buildHangingLocks(builder, {
          a0: 1.12,
          count: [10, 13, 17, 23][detail],
          len: [9.5, 13],
          w: 2.35,
          h: .85,
          flare: .14,
          tip: .6,
          y: value118,
          hang: hairChainPresets.shag
        });
        if (lidHeight) {
          yield* apply6([14, 11]);
          return;
        }
        const value112 = mesh.begin();
        const {
          band: band3,
          bandH: hat2 = 1.6
        } = builder.hat;
        const apply7 = value118 => !!band3 && value118[1] < band3(skullAzimuth(value118[0], value118[2])) + hat2 + .4;
        for (const [item41, [item42, item43, item44, off]] of [[-.12, 11, 8.5, .7], [.26, 12, 9.5, 1], [.68, 11, 10, 1.35], [1.12, 8, 10.5, 1.7]].entries()) {
          for (let index18 = 0, index19 = Math.round(item43 * [.7, .8, 1, 1.5][detail]); index18 < index19; index18++) {
            const value113 = (index18 + item41 % 2 * .5 + random.range(-.15, .15)) / index19 * hairFullTurn - hairHalfTurn;
            const value114 = builder.scalp(value113, item42);
            const value115 = skullAzimuth(value114.p[0], value114.p[2]);
            const value116 = smoothBodyStep(.95, .35, Math.abs(value115));
            if (builder.over(value115, value114.p[1]) < .7) {
              continue;
            }
            yield;
            const value117 = normalizePoint([value114.n[0] * .9 + Math.sin(value113) * .6 + .5 * value116, Math.max(.05, value114.n[1] * .45), value114.n[2] * .9 + Math.cos(value113) * .6]);
            const values3 = builder.fall(addScaledPoint(value114.p, value114.n, .2), value117, item44 * random.range(.85, 1.15) * mixBodyValue(1, .74, value116), 10, {
              g: .3,
              off
            });
            const index20 = values3.findIndex(apply7);
            if (!(index20 >= 0 && index20 < 4)) {
              builder.clump(index20 < 0 ? values3 : values3.slice(0, index20), 1.5 * random.range(.85, 1.2), .75, {
                merge: true,
                root: .85,
                tip: .2,
                belly: .4,
                tips: makeTipGradient(.55),
                ink: .5,
                light: random.range(.92, 1.1),
                deep: .8
              });
            }
          }
        }
        builder.bounce("shag", mesh.end(value112), [0, 14, 0], hairMassPresets.sweep, (x, y, z) => smoothBodyStep(19, 6, y) * smoothBodyStep(.3, 1.5, head.cran(x, y, z)));
        if (band3) {
          yield* apply6([13, 9]);
        }
        return;
      }
    case "long":
      yield* athleteId === "steam" ? buildSteamHair(builder) : athleteId === "riptide" ? buildRiptideHair(builder) : buildLongHair(builder, hair.wave ?? .4);
      return;
    case "bob":
      yield* buildBobHair(builder);
      return;
  }
}
function* buildSteamHair(value) {
  const {
    g: value2,
    rnd,
    detail
  } = value;
  const value3 = [12, 15, 19, 28][detail];
  const items = [0, 26.6, -2.2];
  value.shell({
    rise: (x, y, z) => mixBodyValue(.35, 1, smoothBodyStep(0, 3, z)),
    grooves: 11,
    depth: .45,
    flow: [0, 23, -2.4],
    tone: .8
  });
  yield* buildHangingLocks(value, {
    a0: 1.75,
    count: [8, 10, 13, 18][detail],
    len: [9, 11.5],
    w: 1.75,
    h: .75,
    flare: .2,
    tip: .35,
    y: [13.5, 8],
    hang: hairChainPresets.mullet
  });
  const value4 = value2.begin();
  for (let index = 0, index2 = [6, 7, 9, 12][detail]; index < index2; index++) {
    const value5 = (index + .5) / index2 * hairFullTurn;
    const value6 = value.scalp(Math.atan2(Math.cos(value5), Math.sin(value5)), .86);
    const items2 = [Math.cos(value5), 0, Math.sin(value5)];
    value.clump(sampleCatmullRom([addScaledPoint(value6.p, value6.n, .2), addScaledPoint(addScaledPoint([items[0], 23.4, items[2]], items2, 2.9), [0, .2, 0]), addScaledPoint([items[0], 25.2, items[2]], items2, 1.75), addScaledPoint(items, items2, 1.55)], 10), 1.6 * [1.4, 1.25, 1, .8][detail], .7, {
      rows: [4, 6, 8, 12][detail],
      root: .7,
      tip: .7,
      belly: .4,
      laid: true,
      ink: .4,
      light: rnd.range(.94, 1.08),
      deep: .95,
      out: value13 => [value13[0] - items[0], .3, value13[2] - items[2]]
    });
  }
  yield;
  for (const [item, [item2, item3, item4, item5, item6]] of [[1.9, 21, 2.7, .15, .66], [.2, 17, 2.5, -.5, .56], [3.4, 16.5, 2.5, 3.5, .52], [4.9, 14.5, 2.3, 4.4, .55], [1.2, 11.5, 1.9, 1.1, .4], [2.7, 10, 1.6, 2.6, .45]].entries()) {
    yield;
    const ratio = item3 / value3;
    const wave = [Math.cos(item5), .1, Math.sin(item5)];
    const items3 = [addScaledPoint(items, [Math.cos(item2), -1.2, Math.sin(item2)], 1)];
    for (let index3 = 1; index3 <= value3; index3++) {
      const ratio2 = index3 / value3;
      const ratio3 = ratio2 * item3 / 21;
      const value7 = 3.9 * smoothBodyStep(item6, 1.04, ratio2) ** 1.15;
      const value8 = normalizePoint([-.8 * Math.sin(hairFullTurn * (ratio3 * .92 + .04)), 1, .4 * Math.sin(hairFullTurn * ratio3 * .8 + 1) - .25]);
      const value9 = .32 * smoothBodyStep(.3, 0, ratio2);
      items3.push(addScaledPoint(items3[index3 - 1], addScaledPoint(addScaledPoint(addScaledPoint([0, 0, 0], value8, Math.cos(value7)), wave, Math.sin(value7)), [Math.cos(item2), 0, Math.sin(item2)], value9 + .12), ratio));
    }
    const chain = value.chain(`wisp${item}`, [.04, .36, .68, 1].map(item11 => items3[Math.round(item11 * value3)]), {
      stiff: 66 + 4 * item,
      drag: 3.6,
      air: 2.2,
      gravity: 0,
      radius: .6,
      limit: .75,
      wave,
      free: true
    });
    const value10 = normalizePoint(crossPoints([0, 1, 0], wave));
    value.clump(items3, item4 * [1.15, 1.08, 1, 1][detail], item4 * .66, {
      rows: [8, 12, 16, 30][detail],
      root: .62,
      belly: .36,
      tip: .05,
      tips: value13 => smoothBodyStep(.1, .62, value13 * (item3 / 21) + .12 * value13),
      chain,
      from: -.04 * item3,
      out: (first, second) => addScaledPoint([Math.cos(item2), .1, Math.sin(item2)], value10, 1.4 * smoothBodyStep(item6 - .2, item6 + .1, second) * (value10[2] * Math.sin(item2) + value10[0] * Math.cos(item2) < 0 ? -1 : 1)),
      ink: .55,
      light: rnd.range(1, 1.1),
      deep: .85
    });
  }
  value2.each(value2.end(value4), value13 => {
    value2.srf[value13 * 3] *= .15;
  });
  value.whole(value4, (x, y, z) => [x - items[0], 1.2, z - items[2]], .15);
  value.tie(items, [0, 1, 0], 2.15, .8, "#fff6e2");
  const value11 = value2.begin();
  for (const [item7, item8, item9, item10] of [[-1.2, 12.5, 1.15, -1], [-2.4, 8.5, .7, -1]]) {
    const value12 = projectOntoScalp(value, [item7, 19.6, 6.6], .3);
    const items4 = value.fall(value12, [item10 * .6, .62, .5], item8, 14, {
      g: .28,
      off: .7
    });
    value.clump(items4.map((item11, index4) => {
      const ratio4 = index4 / 14;
      return [item11[0] - item10 * 1.1 * Math.sin(ratio4 * 5) * smoothBodyStep(.1, .5, ratio4), item11[1], item11[2] - .8 * ratio4 * ratio4];
    }), item9, item9 * .5, {
      root: .6,
      tip: .04,
      belly: .4,
      tips: makeTipGradient(.4, .95),
      ink: .5,
      deep: .85,
      merge: true
    });
  }
  value.bounce("front", value2.end(value11), [0, 14, 8], hairMassPresets.sweep, (first, second) => smoothBodyStep(20, 9, second));
}
function* buildRiptideHair(value) {
  const {
    g: value2,
    rnd,
    detail
  } = value;
  const value3 = [7, 8, 10, 14][detail];
  value.shell({
    rise: (x, y, z) => mixBodyValue(.4, 1.3, smoothBodyStep(0, 3, z)),
    grooves: 9,
    depth: .45,
    flow: [9, 19, 0],
    tone: .8
  });
  yield* buildHangingLocks(value, {
    a0: 1.22,
    count: [11, 14, 18, 25][detail],
    len: [15, 21],
    w: 2.05,
    h: .9,
    flare: .36,
    tip: .3,
    y: [14.6, 8.5],
    hang: hairChainPresets.mane
  });
  const value4 = value2.begin();
  for (let index = 0; index < value3; index++) {
    yield;
    const ratio = index / (value3 - 1);
    const value5 = mixBodyValue(-7.4, 5.6, ratio);
    const value6 = projectOntoScalp(value, [0, 22, value5], 0)[1];
    const value7 = (3.2 + 4.9 * Math.sin(hairHalfTurn * mixBodyValue(.1, .8, ratio))) * rnd.range(.95, 1.05);
    const value8 = mixBodyValue(-1.8, 1.6, ratio) + rnd.range(-.4, .4);
    const value9 = rnd.range(.7, 1.15);
    const apply = value13 => value6 + value7 * value13;
    const value10 = projectOntoScalp(value, [-6.4, 18.4 - 1.5 * ratio, value5 * .92], .2);
    const value11 = projectOntoScalp(value, [-4.6, 21, value5], 1.5);
    const value12 = sampleCatmullRom([value10, [value11[0], value11[1] + .3, value11[2]], [-1, apply(.62), value5 + value8 * .4], [3.4, apply(.98), value5 + value8 * .8], [7.4, apply(.86), value5 + value8], [9.8, apply(.36), value5 + value8], [9.2, apply(-.16 * value9), value5 + value8 * .9], [7.1, apply(-.14 * value9), value5 + value8 * .8]], 26);
    if (index % 2 === 0 || detail > 1) {
      value.clump(sampleCatmullRom([projectOntoScalp(value, [-4.4, 19.6, value5 * .95], .5), projectOntoScalp(value, [-1.5, 22, value5], 1.4), [2.2, apply(.42), value5 + value8 * .5], [5.4, apply(.4), value5 + value8 * .7], [7.4, apply(.08), value5 + value8 * .7], [7.6, apply(-.35), value5 + value8 * .5]], 14), 17 / value3 * .9, 1.5, {
        rows: [5, 7, 9, 14][detail],
        root: .6,
        belly: .5,
        tip: .3,
        tips: makeTipGradient(.55),
        out: value13 => [value13[0] * .4, 1, 0],
        ink: .4,
        light: .84,
        deep: .9,
        merge: true
      });
    }
    value.clump(value12, 15.5 / value3 * rnd.range(.95, 1.15), .95, {
      rows: [9, 12, 17, 28][detail],
      root: .5,
      belly: .42,
      tip: .08,
      tips: value13 => smoothBodyStep(.42, .9, value13),
      out: (first, second) => {
        const value13 = clampBodyValue(Math.round(second * 26), 1, 25);
        const value14 = addScaledPoint(value12[value13 + 1], value12[value13 - 1], -1);
        return normalizePoint([-value14[1], value14[0], .12 * (ratio - .5)]);
      },
      ink: .55,
      light: rnd.range(.94, 1.08),
      deep: .8,
      merge: true
    });
  }
  value2.each(value2.end(value4), value13 => {
    value2.srf[value13 * 3] *= .4;
  });
  value.bounce("surf", value4, [-3, 21, 0], hairMassPresets.sweep, (first, second) => smoothBodyStep(-5, 8, first) * smoothBodyStep(20, 26, second + .4 * first));
}

export { buildAndTuckHair }
