// Hair and accessory meshes. See issues 077.

import { sampleFacialExpressionDeltas, skeletonHelper14, skeletonHelper8, skeletonTable7 } from './skeleton.js'
import { featuresHelper17, featuresHelper18, featuresHelper19, featuresHelper2, featuresHelper21, featuresHelper22, featuresHelper3, featuresHelper40, featuresHelper43, featuresHelper44, featuresHelper45, featuresHelper46, featuresHelper47, featuresHelper48, featuresHelper49, featuresHelper50, featuresHelper51, featuresHelper56, featuresHelper57, featuresHelper58, featuresHelper7 } from './features.js'
import { AppearanceRandom, colorBrightness, proportionsHelper1, proportionsHelper11, proportionsHelper12, proportionsHelper2, proportionsHelper23, proportionsHelper24, proportionsHelper27, proportionsHelper28, proportionsHelper29, proportionsHelper3, proportionsHelper30, proportionsHelper4, proportionsHelper5, proportionsHelper6, proportionsHelper7, proportionsSettings2, shadeColor } from './proportions.js'
import { dynamicsHelper20, dynamicsSettings1, dynamicsSettings2, dynamicsValue2, dynamicsValue3 } from './dynamics.js'
import { facesValue1 } from './faces.js'
import { Color } from 'three'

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
    const value = skeletonHelper14(y, w);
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
  } = featuresHelper2(head);
  const {
    beads
  } = hair;
  const {
    lid: lidHeight
  } = builder.hat;
  const limitByLid = (first, second) => lidHeight ? Math.min(second, lidHeight(first) - .4) : second;
  const distanceWeight = value118 => (x, y, z) => proportionsHelper6(.1, 1, head.cran(x, y, z) / value118);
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
    const value118 = featuresHelper22(x, y, second / w);
    return hairHelper4(builder, value118, callback(second / w) * proportionsHelper5(.05, 1, builder.press(skeletonHelper14(value118[0], value118[2]), value118[1])));
  });
  const chainForPaths = (x, values4, z, w) => {
    const value118 = values4[0].length - 1;
    const items6 = [];
    for (let index21 = 0; index21 <= value118; index21++) {
      let items7 = [0, 0, 0];
      for (const item45 of values4) {
        items7 = featuresHelper21(items7, item45[index21], 1 / values4.length);
      }
      items6.push(items7);
    }
    return builder.chain(x, [0, .36, .7, 1].map(item46 => items6[Math.round(proportionsHelper5(z, value118, item46))]), w);
  };
  const chainOffset = (values4, second) => -featuresHelper19(values4.slice(0, second + 1));
  function* buildGatheredHair(flow2, second = {}) {
    builder.shell({
      rise: (x, y, z, w) => proportionsHelper5(.3, second.rise ?? .75, proportionsHelper6(0, 3.5, z)) * (second.sym ? proportionsHelper5(.05, 1, proportionsHelper6(.05, .5, Math.abs(w))) : 1),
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
      const value119 = (index21 + .5) / value118 * dynamicsValue3 - dynamicsValue2 + random.range(-.05, .05);
      const value120 = value119 < 0 ? -1 : 1;
      const value121 = second.sym ? [value120 * flow2[0], flow2[1], flow2[2]] : flow2;
      const value122 = featuresHelper3(head, value119) + random.range(-.1, .6);
      const value123 = scalpPoint(value119, value122, .1);
      const apply8 = value125 => .1 + .78 * Math.sin(dynamicsValue2 * proportionsHelper5(0, .68, value125));
      const values4 = traceScalp(value123, featuresHelper22(value123, value121, .92), apply8);
      for (const [item45, item46] of values4.entries()) {
        const value124 = proportionsHelper6(.45, .2, Math.abs(Math.abs(skeletonHelper14(item46[0], item46[2])) - 1.62));
        if (value124 && item46[1] < 14.2) {
          values4[item45] = hairHelper4(builder, [item46[0], proportionsHelper5(item46[1], 14.2, value124), item46[2]], apply8(item45 / (values4.length - 1)));
        }
      }
      if (!(featuresHelper19(values4) < 3)) {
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
    const value118 = featuresHelper17(y);
    const value119 = featuresHelper17(Math.abs(value118[1]) < .9 ? featuresHelper18(value118, [0, 1, 0]) : featuresHelper18(value118, [1, 0, 0]));
    const value120 = featuresHelper18(value118, value119);
    const value121 = mesh.begin();
    const value122 = w.n ?? (detail > 1 ? 7 : 5);
    const value123 = w.tall ?? 1;
    const value124 = w.turn ?? 2.7;
    const apply8 = (x2, y2, z2 = z) => featuresHelper21(featuresHelper21(featuresHelper21(x, value119, Math.cos(x2) * Math.cos(y2) * z2), value120, Math.sin(x2) * Math.cos(y2) * z2), value118, Math.sin(y2) * z2 * value123);
    const apply9 = value130 => value131 => {
      const value132 = featuresHelper17(featuresHelper21(value131, x, -1));
      return featuresHelper21(value132, featuresHelper18(value118, value132), value130);
    };
    builder.ball(x, value118, z * .96, z * .96 * value123, .6, w.tips ? .5 : 0);
    for (let index21 = 0; index21 < value122; index21++) {
      yield;
      const value125 = (index21 + random.range(-.12, .12)) / value122 * dynamicsValue3;
      builder.clump(Array.from({
        length: 12
      }, (first, second) => {
        const ratio6 = second / 11;
        return apply8(value125 + value124 * ratio6, proportionsHelper5(-.95, 1.4, Math.pow(ratio6, .9)), z * (.9 + .1 * Math.sin(dynamicsValue2 * ratio6)));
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
    }, (first, second) => apply8(.4 + second / 14 * (dynamicsValue3 + .5), -.62 + .1 * Math.sin(second), z * 1)), z * .32, z * .26, {
      root: .4,
      tip: .2,
      belly: .5,
      tips: w.tips ? () => w.tips(.3) : undefined,
      ink: .45,
      deep: .9,
      out: apply9(0)
    });
    for (let index22 = 0; index22 < Math.round((w.ends ?? 0) * [0, .5, .8, 1][detail]); index22++) {
      const value126 = random.next() * dynamicsValue3;
      const value127 = random.range(-.2, 1.1);
      const value128 = apply8(value126, value127);
      const value129 = featuresHelper17(featuresHelper21(featuresHelper21(value128, x, -1), featuresHelper18(value118, featuresHelper21(value128, x, -1)), 2.4));
      builder.clump(builder.fall(featuresHelper21(value128, featuresHelper21(value128, x, -1), -.12), value129, random.range(3.4, 5.6) * z / 3, 7, {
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
    builder.bounce(`knot${x[0]}`, value121, x, dynamicsSettings2.knot, (x2, y2, z2) => proportionsHelper6(-z, z * .8, (x2 - x[0]) * value118[0] + (y2 - x[1]) * value118[1] + (z2 - x[2]) * value118[2]));
  }
  function* buildBraidedBun(x, y, z) {
    const value118 = featuresHelper17(featuresHelper18(y, [1, 0, 0]));
    const value119 = featuresHelper18(y, value118);
    const value120 = mesh.begin();
    const apply8 = (x2, y2, z2) => featuresHelper21(featuresHelper21(featuresHelper21(x, value118, Math.cos(x2) * y2), value119, Math.sin(x2) * y2), y, z2);
    builder.ball(featuresHelper21(x, y, -.6), y, z * .96, z * .8, .5);
    for (const [item45, item46, item47, item48] of [[z * 1.02, -1.5, 2, .3], [z * .76, .75, 1.85, 2.6], [z * .3, 2.5, 1.7, 4.4]]) {
      yield;
      builder.braid(Array.from({
        length: 28
      }, (first, second) => {
        const ratio6 = second / 27;
        const value123 = proportionsHelper6(.86, 1, ratio6);
        return apply8(item48 + ratio6 * (dynamicsValue3 + .35), item45 * (1 - .14 * value123), item46 + .9 * value123 - .5 * proportionsHelper6(.14, 0, ratio6));
      }), item47, {
        link: item47 * 1.15,
        ink: .55,
        light: random.range(.96, 1.06),
        shape: value123 => proportionsHelper5(.7, 1, proportionsHelper6(0, .08, value123) * proportionsHelper6(1, .92, value123))
      });
    }
    builder.whole(mesh.end(value120), (x2, y2, z2) => [x2 - x[0], y2 - x[1], z2 - x[2]]);
    if (beads) {
      const value121 = dynamicsValue3 * z * .92;
      const value122 = Array.from({
        length: 49
      }, (first, second) => apply8(second / 48 * dynamicsValue3, z * .92, -3.5));
      for (let index21 = 0; index21 < 12; index21++) {
        builder.cuff(value122, (index21 + .5) / 12, .98, value121 / 12 * .94, index21 % 3 ? index21 % 3 === 1 ? hair.tie ?? "#f7f1e6" : "#fffaf0" : beads.color, false);
      }
    } else {
      builder.tie(featuresHelper21(x, y, -3.5), y, z * .86, .8, hair.tie ?? "#f7f1e6");
    }
    builder.bounce("snail", value120, x, dynamicsSettings2.knot, (x2, y2, z2) => proportionsHelper6(-z, z * .8, (x2 - x[0]) * y[0] + (y2 - x[1]) * y[1] + (z2 - x[2]) * y[2]));
    yield* buildGatheredHair(featuresHelper21(x, y, -3.2));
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
    const value123 = featuresHelper17(value119);
    const items6 = builder.fall(value118, value123, value120, 12, {
      g: color.g,
      off: 1.8,
      body: true
    });
    const value124 = [1.5, 1.3, 1, .9][detail];
    const items7 = items6.map((item45, index22) => featuresHelper17(featuresHelper21(items6[Math.min(12, index22 + 1)], items6[Math.max(0, index22 - 1)], -1)));
    const items8 = items7.map(item45 => featuresHelper17([0, -item45[2], item45[1]]));
    const chain3 = builder.chain("tail", [0, .33, .66, 1].map(item45 => items6[Math.round(item45 * 12)]), color.hang);
    const rounded = Math.round(value121 * [.6, .8, 1.35, 1.9][detail]);
    const value125 = mesh.begin();
    for (let index21 = 0; index21 < rounded; index21++) {
      yield;
      const value126 = index21 * 2.39996 + .4;
      const value127 = index21 ? proportionsHelper5(.5, 1, index21 % 3 / 2) : 0;
      const cosine2 = Math.cos(value126);
      const value128 = Math.sin(value126) * (Math.sin(value126) < 0 ? .5 : 1);
      const value129 = index21 ? random.range(.7, 1.06) : 1;
      const value130 = random.next() * dynamicsValue3;
      const value131 = value122 * value124 * (index21 < 3 ? 1 : random.range(.5, .78));
      const items9 = items6.map((item45, index22) => {
        const ratio6 = index22 / 12;
        const value135 = ratio6 * value129 * 12;
        const minValue2 = Math.min(11, Math.floor(value135));
        const value136 = featuresHelper22(items6[minValue2], items6[minValue2 + 1], value135 - minValue2);
        const value137 = value127 * value122 * color.spread * (.3 + 1.3 * Math.sin(dynamicsValue2 * Math.pow(ratio6, .62) * .84));
        const value138 = .6 * Math.sin(ratio6 * 6 + value130) * proportionsHelper6(.15, .7, ratio6);
        const value139 = items8[Math.min(12, Math.round(value135))];
        const value140 = cosine2 * value137 - value128 * value138;
        const value141 = value128 * value137 + cosine2 * value138;
        return [value136[0] + value140, value136[1] + value139[1] * value141, value136[2] + value139[2] * value141];
      });
      builder.clump(items9, value131, value131 * .6, {
        root: .55,
        tip: .1,
        belly: .42,
        tips: dynamicsHelper20(color.tip ?? .55),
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
      const value135 = hairHelper3(items6, items10);
      const value136 = featuresHelper21(items10, items6[value135], -1);
      const value137 = items7[value135];
      const ratio6 = (value136[0] * value137[0] + value136[1] * value137[1] + value136[2] * value137[2]) * 12 / value120;
      const value138 = proportionsHelper3(value135 + Math.sign(ratio6), 0, 12);
      const minValue2 = Math.min(Math.abs(ratio6), .5);
      const value139 = featuresHelper17(featuresHelper22(value137, items7[value138], minValue2));
      return featuresHelper18(featuresHelper18(value139, featuresHelper21(items10, featuresHelper22(items6[value135], items6[value138], minValue2), -1)), value139);
    });
    const value132 = featuresHelper17(featuresHelper18(value123, [1, 0, 0]));
    const value133 = featuresHelper18(value123, value132);
    const value134 = featuresHelper21(value118, value123, .5);
    builder.tie(featuresHelper21(value118, value123, -.35), value123, color.r, .55, hair.tie ?? "#f7f1e6");
    if (detail > 1) {
      builder.clump(Array.from({
        length: 13
      }, (first, second) => {
        const value135 = second / 12 * (dynamicsValue3 + .8);
        return featuresHelper21(featuresHelper21(featuresHelper21(value134, value132, Math.cos(value135) * color.r), value133, Math.sin(value135) * color.r), value123, .5 * (second / 12) - .1);
      }), .62, .34, {
        root: .8,
        tip: .1,
        belly: .5,
        ink: .45,
        deep: .95,
        out: value135 => featuresHelper21(value135, value134, -1)
      });
    }
  }
  const curlPath = (values4, y, z) => {
    const value118 = random.next() * dynamicsValue3;
    const value119 = values4.length - 1;
    const value120 = featuresHelper19(values4);
    return values4.map((item45, index21) => {
      const ratio6 = index21 / value119;
      const value121 = value118 + ratio6 * value120 * z;
      const value122 = y * proportionsHelper6(0, .3, ratio6) * proportionsHelper5(1, .75, ratio6);
      const ratio7 = 1 / (Math.hypot(item45[0], item45[2] + 1) || 1);
      const value123 = item45[0] * ratio7;
      const value124 = (item45[2] + 1) * ratio7;
      return [item45[0] + (value124 * Math.cos(value121) + value123 * Math.sin(value121)) * value122, item45[1] + .25 * Math.sin(value121 * 2) * value122, item45[2] + (-value123 * Math.cos(value121) + value124 * Math.sin(value121)) * value122];
    });
  };
  const jitterRoot = (x, y, z) => {
    const value118 = featuresHelper17([z[0] + random.range(-.9, .9), z[1] + random.range(-.9, .9), z[2] + random.range(-.9, .9)]);
    return {
      p: featuresHelper21(x, value118, y * .93),
      n: value118
    };
  };
  function* buildCrownCloud(x, y, z, w) {
    const items6 = [0, 13, -1.2];
    const value118 = mesh.begin();
    const lobes3 = [];
    const apply8 = (first, second) => Math.sqrt(proportionsHelper4((builder.over(first, second) + .4) / 5)) * builder.press(first, second);
    for (const [item45, [item46, item47, item48]] of [y, z].entries()) {
      for (const item49 of builder.roots(item46, {
        inset: .15,
        phMin: -.9
      })) {
        if (builder.hat.band && item49.y < builder.hat.band(item49.th) && Math.abs(item49.th) < 1.75) {
          continue;
        }
        const value119 = apply8(item49.th, item49.y);
        const value120 = proportionsHelper5(item47, item48, value119) * random.range(.84, 1.18) * proportionsHelper5(.4, 1, builder.press(item49.th, item49.y));
        const maxValue = Math.max(.1, x * value119 * random.range(.94, 1.06) - value120 * (item45 ? .45 : .8));
        lobes3.push({
          p: featuresHelper21(item49.p, item49.n, maxValue),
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
        const value123 = skeletonHelper14(value121[0] * result, items6[2] + value121[2] * result);
        const value124 = builder.over(value123, value122);
        return [result, builder.hidden(value123, value122) ? -.6 : value124 < 0 ? Math.max(-.7, value124) : x * .62 * apply8(value123, value122) * proportionsHelper6(0, 1.2, value124)];
      }
    });
    yield;
    return mesh.end(value118);
  }
  const drapeFromScalp = (value118, value119, value120, value121, value122, value123) => {
    const value124 = traceScalp(value118, scalpPoint(value119, value120), value127 => value121 * proportionsHelper5(.35, 1, proportionsHelper6(0, .35, value127)), scalpSteps);
    const value125 = value124[scalpSteps];
    const value126 = value124[scalpSteps - 1];
    return [...value124, ...builder.fall(value125, featuresHelper17([value125[0] - value126[0], value125[1] - value126[1] - .6, value125[2] - value126[2]]), value122, value123.n ?? 10, {
      g: value123.g,
      off: value123.off,
      body: true
    }).slice(1)];
  };
  const scalpSteps = 5;
  const buildFade = value118 => {
    builder.shell({
      rise: (x, y, z) => .5 + .35 * proportionsHelper6(0, 3, z),
      keep: (first, second) => featuresHelper7("fade", first) - .5 - second,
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
          const value119 = item45 * proportionsHelper5(1, 3.06, proportionsHelper4(ratio6));
          const value120 = proportionsHelper5(6.6, -9.4, proportionsHelper4(ratio6));
          const value121 = item46 ? .35 + y.part : 3.6;
          const value122 = hairHelper4(builder, [item45 * value121, 20, value120], .3);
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
    const value118 = proportionsHelper4(head.cran(x, y, z) / second);
    const value119 = featuresHelper17([0, y - 11.5, z + 2]);
    return [Math.sqrt(1 - value118 * value118 * .96) * proportionsHelper3(x / .8, -1, 1), value119[1] * value118 * value118, value119[2] * value118 * value118];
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
        const apply3 = value118 => proportionsHelper5(featuresHelper3(head, value118) - .05, featuresHelper7("flattop", value118) - .5, proportionsHelper6(.86, 1.02, Math.abs(value118)));
        const value6 = mesh.grid(value2, value, (x, y, z) => {
          const value118 = (y / value - .5) * dynamicsValue3;
          const value119 = apply3(value118);
          const ratio6 = x / value2;
          const sine2 = Math.sin(value118);
          const cosine2 = Math.cos(value118);
          const value120 = proportionsHelper6(1.1, .8, Math.abs(value118));
          const [value121, value122] = apply2(value118, proportionsHelper5(.97, 1.035, ratio6));
          const value123 = proportionsHelper5(value119, apply(value122) - .12, ratio6);
          let result = 8.6;
          for (let index21 = 0; index21 < 6; index21++) {
            result -= builder.cran(sine2 * result, value123, cosine2 * result - .8) * .9;
          }
          const value124 = proportionsHelper6(0, proportionsHelper5(.6, .3, value120), ratio6);
          const value125 = value5 * (proportionsHelper11(sine2 * 9 + 20, value123 * .9, cosine2 * 9 + 20) - .5) * proportionsHelper6(.2, .5, ratio6);
          result += .06 + value125;
          z[0] = proportionsHelper5(sine2 * result, value121 + sine2 * value125, value124);
          z[1] = value123;
          z[2] = proportionsHelper5(cosine2 * result - .8, value122 + cosine2 * value125, value124);
        });
        mesh.gridNormals(value6, value2, value, true);
        for (let index = 0; index < (value2 + 1) * (value + 1); index++) {
          const [value7, value8] = apply2((index % (value + 1) / value - .5) * dynamicsValue3, 1);
          const value9 = value8 > value4 ? 8.7 : 9.9;
          const value10 = (value6.v0 + index) * 3;
          const value11 = featuresHelper17([Math.sign(value7) * Math.abs(value7 / value3) ** 2.5 / value3, 0, Math.sign(value8 - value4) * Math.abs((value8 - value4) / value9) ** 2.5 / value9]);
          const value12 = featuresHelper17([proportionsHelper5(mesh.nrm[value10], value11[0], .75), proportionsHelper5(mesh.nrm[value10 + 1], 0, .75), proportionsHelper5(mesh.nrm[value10 + 2], value11[2], .75)]);
          mesh.nrm[value10] = value12[0];
          mesh.nrm[value10 + 1] = value12[1];
          mesh.nrm[value10 + 2] = value12[2];
        }
        builder.naps(value6);
        builder.color(value6, (x, y, z) => {
          const ratio6 = Math.floor((x - value6.v0) / (value + 1)) / value2;
          mesh.srf[x * 3] = 0;
          mesh.ink[x] *= proportionsHelper6(.04, .4, ratio6);
          return [proportionsHelper6(.5, .66, ratio6), proportionsHelper5(.96, 1.02, proportionsHelper6(14, 22, z)) * proportionsHelper5(1, 1.18, proportionsHelper6(.86, 1, ratio6))];
        });
        const value13 = mesh.grid(5, value, (x, y, z) => {
          const value118 = (y / value - .5) * dynamicsValue3;
          const value119 = [1.035, 1, .78, .5, .25, 0][x];
          const [value120, value121] = apply2(value118, value119);
          z[0] = value120;
          z[2] = value121;
          z[1] = apply(value121) + (x === 0 ? -.12 : .12 + (x > 1 ? value5 * 1.6 * (proportionsHelper11(value120 * .8 + 30, 3, value121 * .8 + 30) - .4) : 0));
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
            const value120 = featuresHelper17([mesh.nrm[value119], .9, mesh.nrm[value119 + 2]]);
            mesh.smo[value119] = value120[0];
            mesh.smo[value119 + 1] = value120[1];
            mesh.smo[value119 + 2] = value120[2];
          }
        });
        return;
      }
    case "afro":
      {
        const tips = (x, y, z) => proportionsHelper6(.2, .95, head.cran(x, y, z) / 5.4);
        const value14 = yield* buildCrownCloud(5.4, [34, 2.2, 3.5], [builder.n(64, 30), 1, 1.9], {
          tips,
          rows: 36,
          cols: 44
        });
        builder.whole(mesh.end(value14), (x, y, z) => [x, y - 13, z + 1.2]);
        builder.bounce("crown", value14, [0, 22, -1.4], dynamicsSettings2.afro, distanceWeight(5.4));
        return;
      }
    case "frohawk":
      {
        const lobes = [];
        const value15 = mesh.begin();
        const items = [0, 11.5, -2];
        for (let index2 = 0; index2 < 15; index2++) {
          for (const item of [0, 1, -1]) {
            const value16 = proportionsHelper5(.78, 3.5, (index2 + (item ? .5 : 0) + random.range(-.15, .15)) / 14.5);
            const value17 = value16 < dynamicsValue2 / 2 ? value16 : dynamicsValue2 - value16;
            const value18 = value16 < dynamicsValue2 / 2 ? 0 : dynamicsValue2;
            const value19 = builder.scalp(value18, value17);
            if (builder.hidden(value18, value19.p[1] + 3)) {
              continue;
            }
            const value20 = proportionsHelper6(3.65, 2.75, value16);
            const value21 = 6.6 * (.6 + .44 * Math.sin(dynamicsValue2 * proportionsHelper3((value16 - .35) / 3.3, 0, 1))) * proportionsHelper5(.2, 1, value20);
            const value22 = (item ? 1.75 : 2.2) * random.range(.78, 1.25) * proportionsHelper5(.5, 1, value20);
            lobes.push({
              p: featuresHelper21([item * 1.35, value19.p[1], value19.p[2]], value19.n, item ? value21 * .5 : value21 - value22 * .8),
              r: value22
            });
            if (item) {
              lobes.push({
                p: featuresHelper21([item * 1.6, value19.p[1], value19.p[2]], value19.n, value21 * .2),
                r: 1.6 * proportionsHelper5(.6, 1, value20)
              });
            }
            for (let index3 = 0; index3 < (detail ? 3 : 0); index3++) {
              const value23 = jitterRoot(featuresHelper21([item * 1.35, value19.p[1], value19.p[2]], value19.n, item ? value21 * random.range(.3, .6) : value21 - value22 * .8), value22, [item * .9, value19.n[1], value19.n[2]]);
              lobes.push({
                p: featuresHelper21(value23.p, value23.n, -.5),
                r: random.range(.9, 1.35)
              });
            }
          }
        }
        if (!lobes.length) {
          return;
        }
        const tips2 = (x, y, z) => proportionsHelper6(1.6, 5.6, head.cran(x, y, z));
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
        builder.bounce("crest", value15, [0, 24, -4], dynamicsSettings2.crest, distanceWeight(6.4));
        return;
      }
    case "curly":
      {
        const value24 = [1, .75, .4, 0][detail];
        const value25 = proportionsHelper5(1, 1.6, value24);
        const value26 = proportionsHelper5(.1, .06, value24);
        const value27 = proportionsHelper5(.85, 1.15, value24);
        const value28 = yield* buildCrownCloud(proportionsHelper5(2.3, 3.3, value24), [26, 1.7, 2.7], [builder.n(8, 6), 1.1, 1.6], {
          tips: () => .35 * value24,
          rows: [30, 24, 16, 15][detail],
          cols: [36, 30, 20, 19][detail],
          under: proportionsHelper5(.8, 1, value24)
        });
        for (const item2 of builder.roots([30, 38, 56, 78][detail], {
          inset: .35,
          phMin: -.35
        })) {
          yield;
          const value29 = builder.press(item2.th, item2.y);
          const value30 = proportionsHelper6(1, .3, Math.abs(item2.th));
          const value31 = proportionsHelper6(.7, .95, item2.n[1]);
          if (value29 < .4) {
            continue;
          }
          const value32 = random.next() * dynamicsValue3;
          const value33 = featuresHelper17([item2.n[0] * .8 + Math.sin(item2.th) * .55 + random.range(-.35, .35) + value31 * Math.sin(value32), (Math.max(item2.n[1], 0) * .5 + .22) * (1 - .8 * value31), (item2.n[2] * .8 + Math.cos(item2.th) * .55) * (1 - .45 * value30) + random.range(-.35, .35) + value31 * Math.cos(value32)]);
          const value34 = builder.fall(featuresHelper21(item2.p, item2.n, proportionsHelper5(1, 1.6, value24) * value29), value33, random.range(6.4, 9.6) * proportionsHelper5(1, .8, value30), 12, {
            g: proportionsHelper5(.26, .48, value30),
            off: proportionsHelper5(2, 2.6, value24) * value29
          });
          builder.clump(curlPath(value34, .62, proportionsHelper5(1.25, 1, value24)), random.range(1, 1.35) * value25, value27, {
            ridges: detail > 2 ? 2 : 1,
            rows: [6, 7, 10, 14][detail],
            roll: featuresHelper19(value34) * value26,
            root: .8,
            tip: proportionsHelper5(.12, .3, value24),
            belly: .4,
            tips: dynamicsHelper20(.3),
            ink: .5,
            light: random.range(.9, 1.1),
            deep: proportionsHelper5(.6, .85, value24)
          });
        }
        builder.bounce("crown", mesh.end(value28), [0, 22, -1.4], dynamicsSettings2.curls, distanceWeight(3.4));
        const length = 5;
        const value35 = Array.from({
          length
        }, () => []);
        for (const item3 of [0, 1]) {
          for (let index4 = 0, index5 = [7, 8, 11, 17][detail]; index4 < index5; index4++) {
            const ratio = (index4 + (item3 ? .5 : 0) + random.range(-.15, .15)) / (index5 - .5);
            const value36 = proportionsHelper5(1.12, dynamicsValue3 - 1.12, proportionsHelper4(ratio));
            const sine = Math.sin(value36);
            const cosine = Math.cos(value36);
            const value37 = proportionsHelper6(1.2, 2.2, Math.min(value36, dynamicsValue3 - value36));
            const minValue = Math.min(proportionsHelper5(14.4, 11.6, item3), lidHeight ? lidHeight(value36) - .4 : 99);
            const value38 = scalpPoint(value36, minValue, item3 ? .4 : 1.4);
            value35[Math.min(length - 1, Math.floor(proportionsHelper4(ratio) * length))].push(curlPath(builder.fall(value38, [sine * .9, -.3, cosine * .9], random.range(12.5, 16.5) * proportionsHelper5(.86, 1.05, value37), 16, {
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
          const chain = chainForPaths(`mane${item4}_`, item5, 2, dynamicsSettings1.curls);
          for (const item6 of item5) {
            yield;
            builder.clump(item6, 1.3 * value25 * random.range(.85, 1.2), value27, {
              ridges: detail > 2 ? 2 : 1,
              rows: [8, 10, 14, 20][detail],
              roll: featuresHelper19(item6) * value26 * .9,
              root: .85,
              tip: proportionsHelper5(.1, .25, value24),
              belly: .4,
              tips: dynamicsHelper20(.35),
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
          const value41 = featuresHelper17(lidHeight ? [item7 * .75, -.05, -.66] : [item7 * .86, .52, -.22]);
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
                p: featuresHelper21(value40, items2, item9 * random.range(.94, 1.08)),
                r: value45
              });
            }
          }
          const tips3 = (x, y, z) => proportionsHelper6(-3.5, 4.5, (x - value40[0]) * value41[0] + (y - value40[1]) * value41[1] + (z - value40[2]) * value41[2]);
          yield;
          yield* builder.cloud({
            c: value40,
            from: featuresHelper17([-value41[0], -value41[1] + .6, -value41[2]]),
            to: featuresHelper17([-value41[0], -value41[1] - .6, -value41[2]]),
            arc: 338,
            reach: [-1.7, 1.7],
            rows: [14, 20, 29, 44][detail],
            cols: [18, 26, 36, 54][detail],
            lobes: lobes2,
            tips: tips3,
            ground: () => [3.6, .4]
          });
          builder.whole(mesh.end(value42), (x, y, z) => [x - value40[0], y - value40[1], z - value40[2]]);
          builder.bounce(`puff${item7}`, value42, value40, dynamicsSettings2.puff, (x, y, z) => proportionsHelper6(-5, 2.5, (x - value40[0]) * value41[0] + (y - value40[1]) * value41[1] + (z - value40[2]) * value41[2]));
          builder.tie(featuresHelper21(value40, value41, -4.1), value41, 1.9, .5, hair.tie ?? "#f7f1e6");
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
          rise: (x, y, z) => proportionsHelper5(.3, 1, proportionsHelper6(0, 3, z)),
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
          const value47 = featuresHelper17([item13.n[0] * 1.1 + random.range(-.25, .25), lidHeight ? -.5 : Math.max(item13.n[1], 0) * .75 + .5, item13.n[2] * 1.05 + random.range(-.25, .25)]);
          const value48 = builder.fall(featuresHelper21(item13.p, item13.n, -.2), value47, random.range(8.2, 11.6), 10, {
            g: lidHeight ? .4 : .17,
            off: .9
          });
          builder.twist(value48, .96 * random.range(.88, 1.12), {
            turn: 3.3,
            flat: .64,
            tips: dynamicsHelper20(.44, .58),
            ink: .5
          });
          addStrandBead(value48, item12, 1.02, undefined, 0, .3);
        }
        builder.bounce("twists", mesh.end(value46), [0, 22, -2], dynamicsSettings2.twists, distanceWeight(5.5));
        return;
      }
    case "locs_long":
      builder.shell({
        rise: (x, y, z) => proportionsHelper5(.3, .8, proportionsHelper6(0, 3, z)),
        grooves: 13,
        depth: .5,
        flow: [0, 22, -5],
        ink: false,
        tone: .7
      });
      yield* buildLongStrands([22, 24, 28, 34][detail], {
        len: [15, 24],
        hang: dynamicsSettings1.locs,
        part: .4,
        w: .95,
        g: .34
      }, (x, y, chain3, from) => {
        const value118 = .95 * random.range(.84, 1.16);
        const value119 = random.next() * dynamicsValue3;
        builder.twist(x, value118, {
          turn: 4.2,
          flat: .78,
          tips: dynamicsHelper20(.7, .88),
          chain: chain3,
          from,
          ink: .5,
          light: random.range(.9, 1.08),
          shape: value120 => (1 + .09 * Math.sin(value120 * 15 + value119) + .06 * Math.sin(value120 * 31 + value119 * 2)) * proportionsHelper5(.9, 1, proportionsHelper6(0, .2, value120)) * proportionsHelper5(1, .84, proportionsHelper6(.7, 1, value120))
        });
        addStrandBead(x, y, value118 * 1.12, chain3, from);
      });
      return;
    case "braids_long":
      builder.shell({
        rise: (x, y, z, w) => proportionsHelper5(.2, .6, proportionsHelper6(0, 3, z)) * proportionsHelper5(.1, 1, proportionsHelper6(.05, .4, Math.abs(w))),
        grooves: 12,
        depth: .5,
        flow: [9, 12, -9],
        sym: true,
        ink: false,
        tone: .7
      });
      yield* buildLongStrands([24, 26, 30, 36][detail], {
        len: [21, 30],
        hang: dynamicsSettings1.braids,
        part: 0,
        w: .72,
        g: .36
      }, (x, y, chain3, from) => {
        builder.braid(x, .72, {
          link: .86,
          tips: dynamicsHelper20(.45, .72),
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
        const value49 = featuresHelper17([0, 1, -.5]);
        const value50 = builder.n(13, 14);
        builder.shell({
          rise: (x, y, z) => .35 * proportionsHelper6(0, 1.5, z),
          flow,
          line: .3,
          tone: .5,
          rows: 10,
          cols: 28,
          shine: 0
        });
        for (let index7 = 0; index7 < value50; index7++) {
          const value51 = (index7 + .5) / value50 * dynamicsValue3 - dynamicsValue2;
          const value52 = featuresHelper3(head, value51) + .4;
          if (builder.hidden(value51, value52)) {
            continue;
          }
          yield;
          const value53 = scalpPoint(value51, value52);
          const value54 = lidHeight ? proportionsHelper4((lidHeight(value51) + .7 - value52) / (flow[1] - value52)) : 1;
          builder.twist(traceScalp(value53, featuresHelper22(value53, flow, value54 * .96), () => .35, 10), 1.12, {
            turn: 3.4,
            flat: .74,
            laid: true,
            ink: .34,
            light: random.range(.95, 1.08),
            shape: value118 => Math.sqrt(proportionsHelper6(0, .12, value118)) * proportionsHelper5(1, .6, proportionsHelper6(.45, 1, value118 * value54))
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
          const value58 = featuresHelper17([Math.cos(value57) * magnitude2 * 1.1, .95, Math.sin(value57) * magnitude2 * 1.1 - .35]);
          const value59 = builder.fall(featuresHelper21(flow, [Math.cos(value57) * magnitude2, .4, Math.sin(value57) * magnitude2], 1), value58, random.range(10.5, 17), 12, {
            g: .19,
            off: 1
          });
          const value60 = .92 * random.range(.85, 1.15);
          const value61 = random.next() * dynamicsValue3;
          builder.twist(value59, value60, {
            turn: 3.8,
            flat: .74,
            tips: dynamicsHelper20(.55, .72),
            ink: .52,
            shape: value118 => 1 + .08 * Math.sin(value118 * 13 + value61)
          });
          addStrandBead(value59, index8, value60 * 1.14, undefined, 0, .42);
        }
        builder.bounce("locs", mesh.end(value55), featuresHelper21(flow, value49, 7), dynamicsSettings2.spray, (x, y, z) => proportionsHelper6(1, 9, Math.hypot(x - flow[0], y - flow[1], z - flow[2])));
        builder.tie(featuresHelper21(flow, value49, .5), value49, 1.95, .8, hair.tie ?? "#c9563a");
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
            const value64 = proportionsHelper5(.4, 3.78, ratio2);
            const value65 = value63 * proportionsHelper5(1.2, 1, proportionsHelper6(.5, 1, ratio2)) + .16 * Math.sin(ratio2 * 7.5) * (1 - .5 * Math.abs(value63));
            const items4 = [Math.sin(value65), Math.cos(value65) * Math.sin(value64), Math.cos(value65) * Math.cos(value64)];
            const value66 = builder.scalp(Math.atan2(items4[0], items4[2]), Math.asin(proportionsHelper3(items4[1], -1, 1)), .24);
            const value67 = skeletonHelper14(value66.p[0], value66.p[2]);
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
              shape: value118 => proportionsHelper5(.35, 1, proportionsHelper6(0, .3, value118))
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
          items5 = featuresHelper21(items5, item14, 1 / values2.length);
        }
        const chain2 = builder.chain("rows", [items5, featuresHelper21(items5, [0, -4.5, -1.2]), featuresHelper21(items5, [0, -11, -1.6])], dynamicsSettings1.cornrows);
        for (const [item15, item16] of values2.entries()) {
          const value68 = featuresHelper22(item16, items5, .25);
          const value69 = builder.fall(item16, featuresHelper17([value68[0] - item16[0], -1, -.55]), random.range(8.5, 12), 9, {
            g: .1,
            off: .7,
            body: true
          });
          builder.braid(value69, .62, {
            link: .8,
            tips: dynamicsHelper20(.3, .5),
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
        const value71 = value70 ? 22 : limitByLid(dynamicsValue2, 15.8) - 1.4;
        yield* buildGatheredHair(value70 ? [0, value71, -6.6] : [0, value71 + .2, -10.6], {
          count: value70 ? 8 : 7
        });
        if (value70) {
          yield* buildPonytail([0, 22.5, -6.4], [0, 1.25, -.72], 38, 14, 2.4, {
            g: .13,
            hang: dynamicsSettings1.high,
            spread: 1.25,
            r: 1.95
          });
        } else {
          yield* buildPonytail([0, value71, -10.2], [0, .3, -1], 18, 9, 1.7, {
            g: .2,
            hang: dynamicsSettings1.tail,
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
        const value72 = limitByLid(dynamicsValue2, 17.8) - 3;
        if (enabled && style === "bun") {
          yield* buildBraidedBun([0, 26.3, -5.4], featuresHelper17([0, 1, -.34]), 4.9);
          return;
        }
        yield* buildGatheredHair(enabled ? [0, 22.6, -4.2] : [0, value72 - .6, -10.4]);
        if (enabled) {
          yield* buildCoiledBun([0, 25.2, -5.4], [0, 1, -.3], 3.5, {
            tall: .9,
            ends: 8,
            turn: 2.3
          });
          builder.tie([0, 22.7, -4.65], featuresHelper17([0, 1, -.3]), 2.3, .7, hair.tie ?? "#f7f1e6");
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
            tips: dynamicsHelper20(.25, .95),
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
              tips: dynamicsHelper20(item22),
              ink: .55,
              deep: .9,
              merge: true
            });
          }
        }
        builder.bounce("front", mesh.end(value74), [0, 8, 8], dynamicsSettings2.sweep, (first, second) => proportionsHelper6(14, 3, second));
        return;
      }
    case "mohawk":
      {
        builder.shell({
          rise: (x, y, z) => .3 + .9 * proportionsHelper6(0, 1.5, z),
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
            const value79 = proportionsHelper5(.92, 2.86, ratio3);
            const value80 = value79 < dynamicsValue2 / 2 ? value79 : dynamicsValue2 - value79;
            const value81 = value79 < dynamicsValue2 / 2 ? 0 : dynamicsValue2;
            const value82 = builder.scalp(value81, value80);
            if (builder.hidden(value81, value82.p[1] + 3)) {
              continue;
            }
            yield;
            const value83 = proportionsHelper5(-.32, .5, ratio3);
            const value84 = featuresHelper17([item23 * .1 + random.range(-.05, .05), value82.n[1] + .25, value82.n[2] - value83 * .6]);
            const value85 = 12.6 * (.62 + .44 * Math.sin(dynamicsValue2 * proportionsHelper3(ratio3 * .9 + .11, 0, 1))) * (index11 % 2 ? .86 : 1.02) * random.range(.94, 1.06);
            const value86 = builder.fall(featuresHelper21([item23 * .55, value82.p[1], value82.p[2]], value82.n, -.3), value84, value85, 8, {
              g: .012 * proportionsHelper5(-1, 2, ratio3),
              off: 0,
              pull: [-item23 * .014, 0, -.012]
            });
            builder.clump(value86, (item23 ? 2.5 : 2.9) * proportionsHelper5(1.05, .8, ratio3), item23 ? 1.15 : 1.3, {
              spike: true,
              merge: true,
              root: 1,
              belly: .05,
              tip: .02,
              rows: [3, 4, 7, 11][detail],
              tips: dynamicsHelper20(.42, .95),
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
          const value88 = proportionsHelper5(14.2, 7.8, ratio4);
          const value89 = scalpPoint(dynamicsValue2, value88, .1);
          if (!builder.hidden(dynamicsValue2, value88 + 2)) {
            yield;
            builder.clump(builder.fall([value87 * .5, value89[1], value89[2]], featuresHelper17([value87 * .1, proportionsHelper5(-.12, -1.5, ratio4), -1]), proportionsHelper5(7.8, 4.6, ratio4) * random.range(.94, 1.06), 7, {
              g: .1,
              off: .3
            }), proportionsHelper5(2.4, 1.5, ratio4), proportionsHelper5(1, .62, ratio4), {
              spike: true,
              merge: true,
              root: 1,
              belly: .05,
              tip: .02,
              rows: [3, 4, 6, 9][detail],
              tips: dynamicsHelper20(.42, .95),
              ink: .55,
              light: random.range(.94, 1.08),
              deep: .75,
              out: [value87, .1, -.35]
            });
          }
        }
        setCrestNormals(mesh.end(value78), 11);
        builder.bounce("crest", value78, [0, 25, -4], dynamicsSettings2.crest, distanceWeight(9));
        return;
      }
    case "spikes":
      {
        builder.shell({
          rise: (x, y, z) => proportionsHelper5(.5, 1.7, proportionsHelper6(0, 3.5, z)),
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
          tips: dynamicsHelper20(.36, .84),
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
            const value92 = proportionsHelper6(2, -8, item25.p[2]);
            const value93 = proportionsHelper5(1.15, 2.15, value91) * random.range(.9, 1.1);
            const value94 = featuresHelper17([item25.n[0] * 1.15 + random.range(-.16, .16), Math.max(item25.n[1], -.1) + .42, item25.n[2] - .15 - value92 * .2 + random.range(-.12, .12)]);
            apply4(builder.fall(featuresHelper21(item25.p, item25.n, .2), value94, 11.6 * value91 * random.range(.88, 1.1) * proportionsHelper5(1, .86, value92), 8, {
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
        builder.bounce("spikes", mesh.end(value90), [0, 23, 0], dynamicsSettings2.spikes, distanceWeight(7.5));
        return;
      }
    case "undercut":
      {
        builder.shell({
          rise: (x, y, z, w) => .3 + 1.5 * proportionsHelper6(15.4, 18.5, y) * proportionsHelper6(-4.8, -2.4, w) * proportionsHelper5(.8, 1, proportionsHelper6(0, 2, z)),
          keep: (first, second) => proportionsHelper5(15.2, featuresHelper7("undercut", first) - .4, proportionsHelper6(-.38, .38, Math.sin(first))) - second,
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
            const value99 = proportionsHelper5(6.9, -7.2, ratio5);
            const value100 = hairHelper4(builder, [proportionsHelper5(-3.4, -1.4, item32), 20, value99], .4);
            const value101 = featuresHelper17([1, .62 - .2 * ratio5 + item32 * .12, .5 - .95 * ratio5]);
            builder.clump(builder.fall(value100, value101, proportionsHelper5(16.5, 11.5, ratio5) * random.range(.9, 1.08) * proportionsHelper5(.86, 1, item32), 11, {
              g: proportionsHelper5(.18, .15, ratio5),
              off: 1 + .7 * item32
            }), 1.75 * random.range(.85, 1.15), .95, {
              root: .55,
              tip: .1,
              belly: .42,
              tips: dynamicsHelper20(.56),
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
            tips: dynamicsHelper20(.5),
            ink: .55,
            deep: .8
          });
        }
        builder.bounce("sweep", mesh.end(value97), [7, 17, 2], dynamicsSettings2.sweep, value118 => proportionsHelper6(-1, 10, value118));
        return;
      }
    case "slick":
      {
        builder.shell({
          rise: (x, y, z) => proportionsHelper5(.35, 1.3, proportionsHelper6(0, 2.4, z)) * proportionsHelper5(.72, 1.4, proportionsHelper6(.9, .2, Math.abs(x)) * proportionsHelper6(16, 19.5, y)),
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
          const value105 = scalpPoint(value104, featuresHelper3(head, value104) + .7, .2);
          const value106 = scalpPoint(Math.sign(value103) * proportionsHelper5(dynamicsValue2 - .15, 2.1, Math.abs(value103)), proportionsHelper5(12, 11, Math.abs(value103)));
          const value107 = hairHelper4(builder, [value103 * 6.6, 21.4 - 3.4 * value103 * value103, -2], 1.2);
          const apply5 = value118 => (.5 + 1.15 * Math.sin(dynamicsValue2 * proportionsHelper5(.12, .8, value118))) * proportionsHelper5(1.1, .75, Math.abs(value103));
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
        builder.bounce("front", mesh.end(value108), [0, 16, 9], dynamicsSettings2.sweep, (first, second) => proportionsHelper6(20, 14, second));
        return;
      }
    case "mullet":
      {
        builder.shell({
          rise: (x, y, z) => proportionsHelper5(.4, 1.2, proportionsHelper6(0, 3, z)),
          grooves: 9,
          depth: .45,
          flow: [0, 10, -12],
          tone: .85
        });
        if (!lidHeight) {
          const value109 = mesh.begin();
          for (const [item37, item38, item39, item40] of [[1.32, 5, 8.4, .34], [1.02, 6, 8.6, .5], [.74, 6, 7.8, .66]]) {
            for (let index16 = 0, index17 = Math.round(item38 * [.7, .8, 1, 1.35][detail]); index16 < index17; index16++) {
              const value110 = proportionsHelper5(-1.05, 1.05, (index16 + random.range(.2, .8)) / index17) * proportionsHelper5(1, 1.6, proportionsHelper6(1, 1.3, item37));
              const value111 = builder.scalp(value110, item37);
              if (!(builder.press(skeletonHelper14(value111.p[0], value111.p[2]), value111.p[1]) < .5)) {
                yield;
                builder.clump(builder.fall(featuresHelper21(value111.p, value111.n, .1), featuresHelper17([value111.n[0] * .55 + random.range(-.18, .18), item40, -.8]), item39 * random.range(.8, 1.2), 8, {
                  g: .1,
                  off: .9
                }), 1.7 * random.range(.8, 1.2), .95, {
                  merge: true,
                  spike: true,
                  root: 1,
                  tip: .04,
                  belly: .25,
                  tips: dynamicsHelper20(.6),
                  ink: .5,
                  light: random.range(.94, 1.1),
                  deep: .8
                });
              }
            }
          }
          builder.bounce("top", mesh.end(value109), [0, 23, 2], dynamicsSettings2.spikes, distanceWeight(6));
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
          hang: dynamicsSettings1.mullet
        });
        return;
      }
    case "shag":
      {
        builder.shell({
          rise: (x, y, z) => proportionsHelper5(.5, 1.6, proportionsHelper6(0, 3, z)),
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
          hang: dynamicsSettings1.shag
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
        const apply7 = value118 => !!band3 && value118[1] < band3(skeletonHelper14(value118[0], value118[2])) + hat2 + .4;
        for (const [item41, [item42, item43, item44, off]] of [[-.12, 11, 8.5, .7], [.26, 12, 9.5, 1], [.68, 11, 10, 1.35], [1.12, 8, 10.5, 1.7]].entries()) {
          for (let index18 = 0, index19 = Math.round(item43 * [.7, .8, 1, 1.5][detail]); index18 < index19; index18++) {
            const value113 = (index18 + item41 % 2 * .5 + random.range(-.15, .15)) / index19 * dynamicsValue3 - dynamicsValue2;
            const value114 = builder.scalp(value113, item42);
            const value115 = skeletonHelper14(value114.p[0], value114.p[2]);
            const value116 = proportionsHelper6(.95, .35, Math.abs(value115));
            if (builder.over(value115, value114.p[1]) < .7) {
              continue;
            }
            yield;
            const value117 = featuresHelper17([value114.n[0] * .9 + Math.sin(value113) * .6 + .5 * value116, Math.max(.05, value114.n[1] * .45), value114.n[2] * .9 + Math.cos(value113) * .6]);
            const values3 = builder.fall(featuresHelper21(value114.p, value114.n, .2), value117, item44 * random.range(.85, 1.15) * proportionsHelper5(1, .74, value116), 10, {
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
                tips: dynamicsHelper20(.55),
                ink: .5,
                light: random.range(.92, 1.1),
                deep: .8
              });
            }
          }
        }
        builder.bounce("shag", mesh.end(value112), [0, 14, 0], dynamicsSettings2.sweep, (x, y, z) => proportionsHelper6(19, 6, y) * proportionsHelper6(.3, 1.5, head.cran(x, y, z)));
        if (band3) {
          yield* apply6([13, 9]);
        }
        return;
      }
    case "long":
      yield* athleteId === "steam" ? hairHelper1(builder) : athleteId === "riptide" ? hairHelper2(builder) : buildLongHair(builder, hair.wave ?? .4);
      return;
    case "bob":
      yield* buildBobHair(builder);
      return;
  }
}
function* hairHelper1(value) {
  const {
    g: value2,
    rnd,
    detail
  } = value;
  const value3 = [12, 15, 19, 28][detail];
  const items = [0, 26.6, -2.2];
  value.shell({
    rise: (x, y, z) => proportionsHelper5(.35, 1, proportionsHelper6(0, 3, z)),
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
    hang: dynamicsSettings1.mullet
  });
  const value4 = value2.begin();
  for (let index = 0, index2 = [6, 7, 9, 12][detail]; index < index2; index++) {
    const value5 = (index + .5) / index2 * dynamicsValue3;
    const value6 = value.scalp(Math.atan2(Math.cos(value5), Math.sin(value5)), .86);
    const items2 = [Math.cos(value5), 0, Math.sin(value5)];
    value.clump(skeletonHelper8([featuresHelper21(value6.p, value6.n, .2), featuresHelper21(featuresHelper21([items[0], 23.4, items[2]], items2, 2.9), [0, .2, 0]), featuresHelper21([items[0], 25.2, items[2]], items2, 1.75), featuresHelper21(items, items2, 1.55)], 10), 1.6 * [1.4, 1.25, 1, .8][detail], .7, {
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
    const items3 = [featuresHelper21(items, [Math.cos(item2), -1.2, Math.sin(item2)], 1)];
    for (let index3 = 1; index3 <= value3; index3++) {
      const ratio2 = index3 / value3;
      const ratio3 = ratio2 * item3 / 21;
      const value7 = 3.9 * proportionsHelper6(item6, 1.04, ratio2) ** 1.15;
      const value8 = featuresHelper17([-.8 * Math.sin(dynamicsValue3 * (ratio3 * .92 + .04)), 1, .4 * Math.sin(dynamicsValue3 * ratio3 * .8 + 1) - .25]);
      const value9 = .32 * proportionsHelper6(.3, 0, ratio2);
      items3.push(featuresHelper21(items3[index3 - 1], featuresHelper21(featuresHelper21(featuresHelper21([0, 0, 0], value8, Math.cos(value7)), wave, Math.sin(value7)), [Math.cos(item2), 0, Math.sin(item2)], value9 + .12), ratio));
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
    const value10 = featuresHelper17(featuresHelper18([0, 1, 0], wave));
    value.clump(items3, item4 * [1.15, 1.08, 1, 1][detail], item4 * .66, {
      rows: [8, 12, 16, 30][detail],
      root: .62,
      belly: .36,
      tip: .05,
      tips: value13 => proportionsHelper6(.1, .62, value13 * (item3 / 21) + .12 * value13),
      chain,
      from: -.04 * item3,
      out: (first, second) => featuresHelper21([Math.cos(item2), .1, Math.sin(item2)], value10, 1.4 * proportionsHelper6(item6 - .2, item6 + .1, second) * (value10[2] * Math.sin(item2) + value10[0] * Math.cos(item2) < 0 ? -1 : 1)),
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
    const value12 = hairHelper4(value, [item7, 19.6, 6.6], .3);
    const items4 = value.fall(value12, [item10 * .6, .62, .5], item8, 14, {
      g: .28,
      off: .7
    });
    value.clump(items4.map((item11, index4) => {
      const ratio4 = index4 / 14;
      return [item11[0] - item10 * 1.1 * Math.sin(ratio4 * 5) * proportionsHelper6(.1, .5, ratio4), item11[1], item11[2] - .8 * ratio4 * ratio4];
    }), item9, item9 * .5, {
      root: .6,
      tip: .04,
      belly: .4,
      tips: dynamicsHelper20(.4, .95),
      ink: .5,
      deep: .85,
      merge: true
    });
  }
  value.bounce("front", value2.end(value11), [0, 14, 8], dynamicsSettings2.sweep, (first, second) => proportionsHelper6(20, 9, second));
}
function* hairHelper2(value) {
  const {
    g: value2,
    rnd,
    detail
  } = value;
  const value3 = [7, 8, 10, 14][detail];
  value.shell({
    rise: (x, y, z) => proportionsHelper5(.4, 1.3, proportionsHelper6(0, 3, z)),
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
    hang: dynamicsSettings1.mane
  });
  const value4 = value2.begin();
  for (let index = 0; index < value3; index++) {
    yield;
    const ratio = index / (value3 - 1);
    const value5 = proportionsHelper5(-7.4, 5.6, ratio);
    const value6 = hairHelper4(value, [0, 22, value5], 0)[1];
    const value7 = (3.2 + 4.9 * Math.sin(dynamicsValue2 * proportionsHelper5(.1, .8, ratio))) * rnd.range(.95, 1.05);
    const value8 = proportionsHelper5(-1.8, 1.6, ratio) + rnd.range(-.4, .4);
    const value9 = rnd.range(.7, 1.15);
    const apply = value13 => value6 + value7 * value13;
    const value10 = hairHelper4(value, [-6.4, 18.4 - 1.5 * ratio, value5 * .92], .2);
    const value11 = hairHelper4(value, [-4.6, 21, value5], 1.5);
    const value12 = skeletonHelper8([value10, [value11[0], value11[1] + .3, value11[2]], [-1, apply(.62), value5 + value8 * .4], [3.4, apply(.98), value5 + value8 * .8], [7.4, apply(.86), value5 + value8], [9.8, apply(.36), value5 + value8], [9.2, apply(-.16 * value9), value5 + value8 * .9], [7.1, apply(-.14 * value9), value5 + value8 * .8]], 26);
    if (index % 2 === 0 || detail > 1) {
      value.clump(skeletonHelper8([hairHelper4(value, [-4.4, 19.6, value5 * .95], .5), hairHelper4(value, [-1.5, 22, value5], 1.4), [2.2, apply(.42), value5 + value8 * .5], [5.4, apply(.4), value5 + value8 * .7], [7.4, apply(.08), value5 + value8 * .7], [7.6, apply(-.35), value5 + value8 * .5]], 14), 17 / value3 * .9, 1.5, {
        rows: [5, 7, 9, 14][detail],
        root: .6,
        belly: .5,
        tip: .3,
        tips: dynamicsHelper20(.55),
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
      tips: value13 => proportionsHelper6(.42, .9, value13),
      out: (first, second) => {
        const value13 = proportionsHelper3(Math.round(second * 26), 1, 25);
        const value14 = featuresHelper21(value12[value13 + 1], value12[value13 - 1], -1);
        return featuresHelper17([-value14[1], value14[0], .12 * (ratio - .5)]);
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
  value.bounce("surf", value4, [-3, 21, 0], dynamicsSettings2.sweep, (first, second) => proportionsHelper6(-5, 8, first) * proportionsHelper6(20, 26, second + .4 * first));
}
function hairHelper3(first, second) {
  let result = 0;
  let result2 = 1e9;
  for (const [item, item2] of first.entries()) {
    const value = (item2[0] - second[0]) ** 2 + (item2[1] - second[1]) ** 2 + (item2[2] - second[2]) ** 2;
    if (value < result2) {
      result2 = value;
      result = item;
    }
  }
  return result;
}
function hairHelper4(x, y, z) {
  for (let index = 0; index < 5; index++) {
    const value = x.cran(...y);
    const value2 = .25;
    const items = [x.cran(y[0] + value2, y[1], y[2]) - value, x.cran(y[0], y[1] + value2, y[2]) - value, x.cran(y[0], y[1], y[2] + value2) - value];
    y = featuresHelper21(y, featuresHelper17(items), z - value);
  }
  return y;
}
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
    const value = proportionsHelper5(options2.a0, dynamicsValue3 - options2.a0, ratio);
    const value2 = value > dynamicsValue2 ? value - dynamicsValue3 : value;
    const value3 = proportionsHelper6(options2.a0, dynamicsValue2 * .8, Math.abs(value2));
    const value4 = proportionsHelper5(options2.y[0], options2.y[1], (index % 2 * .6 + random.next() * .3) * proportionsHelper6(options2.a0, options2.a0 + .5, Math.abs(value2))) + (builder.hat.band ? 1.2 * proportionsHelper6(options2.a0 + .5, options2.a0, Math.abs(value2)) : 0);
    const sine = Math.sin(value2);
    const cosine = Math.cos(value2);
    const value5 = builder.hat.lid?.(value2) ?? 99;
    const value6 = value4 > value5 - 1.6 || value5 < 99 && Math.abs(value2) < 1.7 ? value5 + .6 : value4;
    let result = 8.4;
    for (let index2 = 0; index2 < 6; index2++) {
      result -= builder.cran(sine * result, value6, cosine * result - .8) * .9;
    }
    const items = builder.fall([sine * (result + .1), value6, cosine * (result + .1) - .8], featuresHelper17([sine * (.55 + options2.flare), -.55, cosine * (.55 + options2.flare)]), random.range(...options2.len) * proportionsHelper5(.88, 1, value3), fallSteps, {
      g: .3 - options2.flare * .2,
      off: .9 + index % 2 * .5,
      body: true
    });
    const value7 = random.next() * dynamicsValue3;
    const value8 = random.range(.2, .6);
    sectors[Math.min(4, Math.floor(ratio * 5))].push(items.map((item4, index3) => {
      const ratio2 = index3 / fallSteps;
      const value9 = value8 * Math.sin(ratio2 * 5 + value7) * proportionsHelper6(.2, .6, ratio2) + 1.1 * value8 * proportionsHelper6(.7, 1, ratio2);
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
        items3 = featuresHelper21(items3, item5[index3], 1 / item2.length);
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
        tips: value9 => proportionsHelper6(options2.tip, 1, value9),
        chain,
        from: -featuresHelper19(item3.slice(0, rootStep + 1)),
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
    rise: (x, y, z, w) => proportionsHelper5(.35, 1, proportionsHelper6(0, 3, z)) * proportionsHelper5(.05, 1, proportionsHelper6(.05, .7, Math.abs(w - partX))),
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
        const value = proportionsHelper5(1, 3.1, Math.pow(proportionsHelper4(ratio), .92));
        const value2 = item * value;
        const value3 = proportionsHelper6(1.05, 2.4, value);
        const value4 = proportionsHelper6(2.5, 1.95, value);
        const value5 = hairHelper4(builder, [partX + item * .15, 20, proportionsHelper5(6.9, -9.2, Math.pow(proportionsHelper4(ratio), 1.15))], .35);
        const value6 = lidHeight ? Math.min(12.6, lidHeight(value2) - .6) : 12.6;
        const value7 = scalpPoint(value2, value6);
        const value8 = up ? 1.95 : 1.15;
        const value9 = proportionsHelper5(-3.4, -9.6, value3) - random.range(-1.6, 1.6);
        const value10 = collarHeight ?? proportionsHelper5(value9, Math.max(value9, shoulderHeightAt(value2) + 1.9), value4);
        const value11 = Array.from({
          length: scalpSteps + 1
        }, (first, second) => {
          const ratio2 = second / scalpSteps;
          const value18 = featuresHelper22(lidHeight ? scalpPoint(value2, value6 + 1.2) : value5, value7, ratio2);
          return hairHelper4(builder, value18, value8 * proportionsHelper5(.3, 1, proportionsHelper6(0, .4, ratio2)) * proportionsHelper5(.35, 1, builder.press(skeletonHelper14(value18[0], value18[2]), value18[1])));
        });
        const value12 = value11[scalpSteps];
        const value13 = value11[scalpSteps - 1];
        const values = builder.fall(value12, featuresHelper17([value12[0] - value13[0], value12[1] - value13[1] - 1, value12[2] - value13[2]]), Math.max(3, (value12[1] - value10) * 1.05), fallSteps, {
          g: .34,
          off: 1 + .75 * up,
          body: true
        });
        const value14 = random.next() * dynamicsValue3;
        const items = [...value11, ...values.slice(1)];
        const value15 = featuresHelper19(values);
        const minValue = Math.min(9, value15 * .55);
        const value16 = wave * proportionsHelper6(5, 15, value15);
        for (let index3 = 0; index3 < 4; index3++) {
          for (let index4 = scalpSteps - 2, index5 = items[index4 - 1]; index4 < scalpSteps + 5; index4++) {
            const item2 = items[index4];
            items[index4] = featuresHelper22(item2, featuresHelper22(index5, items[index4 + 1], .5), .6);
            index5 = item2;
          }
        }
        groups[Math.min(groupCount - 1, Math.floor(((item > 0 ? value : dynamicsValue3 - value) - 1) / ((dynamicsValue3 - 2) / groupCount)))].push({
          up,
          p: items.map((item9, index6) => {
            const maxValue = Math.max(0, (index6 - scalpSteps + 2) / (fallSteps + 2));
            const ratio2 = 1 / (Math.hypot(item9[0], item9[2] + 1.2) || 1);
            const value18 = item9[0] * ratio2;
            const value19 = (item9[2] + 1.2) * ratio2;
            const value20 = value16 * Math.sin(maxValue * minValue + value14) * proportionsHelper6(0, .3, maxValue);
            const value21 = .7 * Math.sin(dynamicsValue2 * Math.min(1, maxValue * 1.4)) * (1 - value3 * .4) + .6 * value16 * Math.cos(maxValue * minValue + value14) * proportionsHelper6(0, .3, maxValue);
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
        items2 = featuresHelper21(items2, item10[index6], 1 / item4.length);
      }
      return items2;
    });
    const value17 = proportionsHelper3(26 / featuresHelper19(values2.slice(scalpSteps - 1)), 1, 2.4);
    const chain = builder.chain(`mane${item3}_`, [scalpSteps - 1, scalpSteps + 3, scalpSteps + 7, scalpSteps + fallSteps].map(item9 => values2[item9]), {
      ...dynamicsSettings1.mane,
      stiff: dynamicsSettings1.mane.stiff * value17,
      drag: dynamicsSettings1.mane.drag * Math.sqrt(value17),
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
        tips: dynamicsHelper20(.6),
        chain,
        from: -featuresHelper19(item5.slice(0, scalpSteps)),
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
    builder.clump(builder.fall(hairHelper4(builder, [partX + item6 * .3, 20, 6.9], .4), [item6 * 1.35, .42, .66], item7, 12, {
      g: .21,
      off: .8
    }), item8, item8 * .45, {
      root: .5,
      tip: .04,
      belly: .42,
      tips: dynamicsHelper20(.65),
      ink: .5,
      deep: .9
    });
  }
  builder.bounce("front", mesh.end(frontRange), [0, 14, 8], dynamicsSettings2.sweep, (first, second) => proportionsHelper6(20, 9, second));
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
    return proportionsHelper5(3.2, 1.6, proportionsHelper6(fringeAngle, 2.4, value4));
  };
  const surfacePoint = (x, y, z) => {
    const sine = Math.sin(x);
    const cosine = Math.cos(x);
    const value3 = proportionsHelper4((14 - y) / 12);
    const value4 = proportionsHelper5(-.8, z, builder.press(x, y)) - .5;
    y = Math.min(y, crownY + value4);
    const magnitude = Math.sqrt(Math.max(0, 1 - ((Math.max(y, 14) - 14) / (crownY + value4 - 14)) ** 2));
    const value5 = 9.3 + value4 + .9 * Math.sin(value3 * dynamicsValue2 * .8) - 1.9 * proportionsHelper6(.78, 1, value3);
    const value6 = (cosine > 0 ? 9.7 : 11.2 + .6 * Math.sin(value3 * dynamicsValue2 * .7)) + value4 - 1.6 * proportionsHelper6(.78, 1, value3);
    const ratio2 = magnitude / Math.hypot(sine / value5, cosine / value6);
    const float64Array = new Float64Array([sine * ratio2, y, cosine * ratio2 - .9]);
    builder.tuck(float64Array, x);
    return [float64Array[0], float64Array[1], float64Array[2]];
  };
  const sampleHeight = (first, second) => first > 14 ? 14 + (crownY - 14) * Math.cos(second * Math.acos((first - 14) / (crownY - 14))) : second < .45 ? 14 + (crownY - 14) * Math.cos(second / .45 * dynamicsValue2 * .5) : proportionsHelper5(14, first, (second - .45) / .55);
  const bobRange = mesh.begin();
  const savedHull = mesh.hull;
  const angles = Array.from({
    length: columns + 1
  }, (first, second) => {
    const value3 = second / columns * 2 - 1;
    const value4 = Math.abs(value3);
    return (value4 < .34 ? value4 / .34 * fringeAngle * .97 : proportionsHelper5(fringeAngle * 1.03, dynamicsValue2, (value4 - .34) / .66)) * Math.sign(value3);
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
    return [proportionsHelper6(.7, 1, value4) * .6, .8];
  });
  mesh.map(shell, builder.lock, (item2, index3, item3, item4, item5) => {
    item5[0] = builder.lock.w * .25;
    item5[1] = builder.lock.h * .5 * (1 - Math.floor((item2 - shell.v0) / (columns + 1)) / rows);
  });
  if (lidHeight) {
    const uint8Array = new Uint8Array(shell.v1 - shell.v0);
    mesh.each(shell, (x, y, z, w) => {
      uint8Array[x - shell.v0] = builder.hidden(skeletonHelper14(y, w), z) ? 1 : 0;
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
      const value10 = proportionsHelper5(value9, 1, index3 / 22);
      const value11 = sampleHeight(value8, value10);
      const value12 = value3 + value7 * (1 - value10) * (1 - value10);
      if (!(lidHeight && value11 > lidHeight(value12) + .3)) {
        items.push(surfacePoint(value12, value11, proportionsHelper5(lidHeight ? .2 : -.45, value5, proportionsHelper6(0, .3, value10 - value9))));
      }
    }
    if (items.length > 4) {
      builder.clump(items, value4, .5, {
        rows: (builder.hat.band ? [9, 13, 18, 22] : [5, 7, 10, 15])[detail],
        even: true,
        root: lidHeight ? .9 : .3,
        belly: lidHeight ? .2 : .62,
        tip: .9,
        tips: value13 => proportionsHelper6(.62, 1, value13) * (Math.abs(value3) < fringeAngle ? .55 : 1),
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
      const value = proportionsHelper5(fringeAngle * 1.06, dynamicsValue3 - fringeAngle * 1.06, ratio);
      const value2 = value > dynamicsValue2 ? value - dynamicsValue3 : value;
      addLock(value2, 26 / sideCount * (item ? 1.6 : 1.75), item ? .84 : .6, random.range(-.25, .25), random.range(-.1, .1));
    }
    for (let index2 = item; index2 < fringeCount; index2 += 2) {
      addLock(proportionsHelper5(-fringeAngle, fringeAngle, (index2 + .5) / fringeCount), 8.6 / fringeCount * (item ? 1.15 : 1.3), item ? .85 : .5, random.range(-.2, .25), random.range(-.12, .12));
    }
  }
  mesh.end(bobRange);
  const sideAngle = fringeAngle * 1.04;
  const positiveAngle = value3 => value3 < 0 ? value3 + dynamicsValue3 : value3;
  const signedAngle2 = value3 => value3 > dynamicsValue2 ? value3 - dynamicsValue3 : value3;
  builder.bell("bob", bobRange, [0, 1, 2, 3, 4, 5, 6].map(item2 => proportionsHelper5(sideAngle, dynamicsValue3 - sideAngle, item2 / 6)), 12.5, value3 => hemHeightAt(signedAngle2(value3)), (first, second) => surfacePoint(signedAngle2(first), second, .5), {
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
    const value4 = skeletonHelper14(mesh.pos[value3 * 3], mesh.pos[value3 * 3 + 2]);
    return [proportionsHelper3(positiveAngle(value4), sideAngle, dynamicsValue3 - sideAngle), Math.abs(value4) < fringeAngle && mesh.pos[value3 * 3 + 1] > 13.4 ? 99 : mesh.pos[value3 * 3 + 1]];
  });
}
const hairValue1 = Math.PI * 2;
// Index look.acc by the saved type key so the last item of each type wins.
const indexAccessoriesByType = accessories => {
  const byType = {};
  for (const accessorie of accessories) {
    byType[accessorie.type] = accessorie;
  }
  return byType;
};
const hairHelper5 = value => .5 - .5 * Math.cos(value);
const hairHelper6 = (x, y, z) => value => {
  const value2 = hairHelper5(value);
  if (value2 < .5) {
    return proportionsHelper5(x, y, proportionsHelper6(0, .5, value2));
  }
  return proportionsHelper5(y, z, proportionsHelper6(.5, 1, value2));
};
// Interpolate front, side and back heights in head space by azimuth for the hat rims and bands that also shape the hair.
const headwearHeightByType = {
  headband: hairHelper6(16.7, 15.6, 14),
  bandana: hairHelper6(16.9, 15.4, 13.2),
  visor: hairHelper6(16.5, 15.3, 13.8),
  goggles_up: hairHelper6(18.4, 17, 14.6),
  goggles: hairHelper6(11.3, 11.9, 12.6),
  cap: hairHelper6(15.7, 13.9, 11.4),
  cap_back: hairHelper6(16.3, 14, 11.8),
  beanie: hairHelper6(16.6, 14, 11.4),
  bucket: hairHelper6(16.4, 15, 13.2),
  durag: hairHelper6(16.6, 13.9, 10.8)
};
const hairSettings1 = {
  zero: "trapper",
  tumbleweed: "trucker"
};
const hairTable1 = [[skeletonTable7.indexOf("smileL") * 3, 1.6], [skeletonTable7.indexOf("squint") * 3, 1.3]];
// Use the last matching lid and first matching band in the fixed priority lists, with a scarf setting collar height to 1.5 head units.
function resolveHairClearance(byType) {
  const clearance = {};
  for (const item of ["cap", "cap_back", "beanie", "bucket", "durag"]) {
    if (byType[item]) {
      clearance.lid = headwearHeightByType[item];
    }
  }
  for (const [item2, item3] of [["headband", 1.3], ["bandana", 1.6], ["visor", 1.3], ["goggles_up", 1.5], ["goggles", 1.4]]) {
    if (byType[item2] && !clearance.band) {
      clearance.band = headwearHeightByType[item2];
      clearance.bandH = item3;
    }
  }
  if (byType.scarf) {
    clearance.collar = 1.5;
  }
  return clearance;
}
// Seed headwear details by athlete ID, fit the mask before hair, prefer goggles_up over other eyewear, fit headphones over the hat span and locate earrings from vertices preceding headwear.
class HeadwearBuilder {
  constructor(mesh, head, hairBuilder, atlas, detail, athlete) {
    this.g = mesh;
    this.H = head;
    this.k = hairBuilder;
    this.atlas = atlas;
    this.detail = detail;
    this.def = athlete;
    this.rnd = new AppearanceRandom(featuresHelper57(athlete.id, 997));
  }
  lens = {
    p: [],
    c: [],
    i: []
  };
  rnd;
  R = new Float32Array(1960).fill(NaN);
  touch = [];
  n(baseCount, minimum = 3) {
    return Math.max(minimum, Math.round(baseCount * [.55, .8, 1.3, 2.4][this.detail]));
  }
  dye(color, specular = 0, gloss = .3, ink = .8, material = proportionsSettings2.cotton) {
    const [u, v] = this.atlas.swatch(color);
    Object.assign(this.g.pen, {
      u,
      v,
      r: 1,
      g: 1,
      b: 1,
      spec: specular,
      gloss,
      skin: 0,
      ink,
      bone: facesValue1.head,
      mat: material
    });
  }
  node(angleIndex, heightIndex) {
    const cacheIndex = heightIndex * 49 + angleIndex % 48;
    let radius = this.R[cacheIndex];
    if (Number.isNaN(radius)) {
      const value4 = angleIndex / 48 * hairValue1;
      const sine = Math.sin(value4);
      const cosine = Math.cos(value4);
      radius = 8.4;
      for (let index16 = 0; index16 < 6; index16++) {
        radius -= this.H.cran(sine * radius, heightIndex * .6, cosine * radius - .8) * .9;
      }
      this.R[cacheIndex] = radius;
    }
    return radius;
  }
  rad(angle, height) {
    const column = (angle / hairValue1 % 1 + 1) % 1 * 48;
    const row = proportionsHelper3(height / .6, 0, 38.99);
    const left = Math.floor(column);
    const lower = Math.floor(row);
    const fraction = column - left;
    return proportionsHelper5(proportionsHelper5(this.node(left, lower), this.node(left + 1, lower), fraction), proportionsHelper5(this.node(left, lower + 1), this.node(left + 1, lower + 1), fraction), row - lower);
  }
  side(height, depth) {
    let halfWidth = 8;
    for (let index16 = 0; index16 < 8; index16++) {
      halfWidth -= this.H.skull(halfWidth, height, depth) * .85;
    }
    return halfWidth;
  }
  wrap(rows, columns, sampleProfile, options2 = {}) {
    const {
      g: mesh
    } = this;
    const [startAngle, endAngle] = options2.arc ?? [-Math.PI, Math.PI];
    const profile = new Float64Array(2);
    const width = options2.W ?? 56;
    const height = options2.H ?? 4;
    const patch = options2.paint ? this.atlas.rect(width, height, options2.dens ?? 13, options2.paint) : null;
    const range = mesh.grid(rows, columns, (x, y, z) => {
      const value4 = proportionsHelper5(startAngle, endAngle, y / columns);
      sampleProfile(x / rows, value4, profile, x);
      z[0] = Math.sin(value4) * profile[0];
      z[1] = profile[1];
      z[2] = Math.cos(value4) * profile[0] - .8;
    }, options2.flip);
    mesh.gridNormals(range, rows, columns, !options2.arc, options2.flip);
    if (patch) {
      mesh.map(range, patch, (item28, index16, item29, item30, item31) => {
        const value4 = item28 - range.v0;
        const rounded = Math.floor(value4 / (columns + 1));
        item31[0] = value4 % (columns + 1) / columns * width;
        item31[1] = proportionsHelper3(options2.vs ? options2.vs[rounded] : rounded / rows, .004, .996) * height;
      });
    }
    return range;
  }
  roll(centerHeight, halfHeight, innerOffset, outerOffset, paint, options2 = {}) {
    const {
      g: mesh
    } = this;
    const rows = this.n(options2.rows ?? 5, 3);
    const columns = options2.cols ?? this.n(30, 16);
    const exponent = 2 / (options2.p ?? 3);
    const halfHeightAt = typeof halfHeight == "number" ? () => halfHeight : halfHeight;
    const offsetAt = typeof outerOffset == "number" ? () => outerOffset : outerOffset;
    const section = Array.from({
      length: rows + 1
    }, (first, second) => {
      const value4 = (second / rows - .5) * Math.PI;
      return [Math.sign(value4) * Math.abs(Math.sin(value4)) ** exponent, Math.max(0, Math.cos(value4)) ** exponent];
    });
    const distances = [0];
    const frontHalfHeight = halfHeightAt(0);
    const frontDepth = offsetAt(0, 0) - innerOffset;
    for (let index16 = 1; index16 <= rows; index16++) {
      distances.push(distances[index16 - 1] + Math.hypot((section[index16][0] - section[index16 - 1][0]) * frontHalfHeight, (section[index16][1] - section[index16 - 1][1]) * frontDepth));
    }
    const profileLength = distances[rows];
    const bandRange = this.wrap(rows, columns, (x, y, z, w) => {
      const [value4, value5] = section[w];
      const value6 = centerHeight(y) + value4 * halfHeightAt(y);
      z[0] = this.rad(y, value6) + proportionsHelper5(innerOffset, offsetAt(y, value4), value5);
      z[1] = value6;
    }, {
      arc: options2.arc,
      W: options2.W,
      H: profileLength,
      dens: options2.dens,
      paint,
      vs: distances.map(item28 => item28 / profileLength)
    });
    mesh.tint(bandRange, (x, y, z, w) => proportionsHelper5(.72, 1.05, proportionsHelper6(-.9, .35, mesh.nrm[w * 3 + 1])));
    if (!options2.arc) {
      this.touch.push({
        y: value4 => centerHeight(value4) - halfHeightAt(value4),
        way: -1,
        reach: 1.2,
        k: .55
      }, {
        y: value4 => centerHeight(value4) + halfHeightAt(value4),
        way: 1,
        reach: .9,
        k: .4
      });
    }
    return bandRange;
  }
  get peak() {
    let radius = 11;
    for (let index16 = 0; index16 < 8; index16++) {
      radius -= this.H.cran(0, 11.6 + radius, -.8) * .92;
    }
    return 11.6 + radius;
  }
  dome(rimHeight, offsetAt, options2 = {}) {
    const {
      g: mesh
    } = this;
    const rows = this.n(options2.rows ?? 10, 6);
    const columns = this.n(options2.cols ?? 32, 18);
    const center = [0, 11.6, -.8];
    const width = 56;
    const height = options2.H ?? 20;
    const skullRadius = (x, y, z) => {
      let result3 = 8.8;
      for (let index19 = 0; index19 < 6; index19++) {
        result3 -= this.H.cran(center[0] + x * result3, center[1] + y * result3, center[2] + z * result3) * .92;
      }
      return result3;
    };
    const rimAngles = [];
    for (let index16 = 0; index16 <= columns; index16++) {
      const value4 = (index16 / columns - .5) * hairValue1;
      let result2 = .4;
      for (let index17 = 0; index17 < 6; index17++) {
        const cosine = Math.cos(result2);
        result2 += (rimHeight(value4) - (center[1] + Math.sin(result2) * (skullRadius(Math.sin(value4) * cosine, Math.sin(result2), Math.cos(value4) * cosine) + offsetAt(value4, 0, rimHeight(value4))))) / 11;
      }
      rimAngles.push(result2);
    }
    const patch = options2.paint ? this.atlas.rect(width, height, 11, options2.paint) : null;
    const crown = mesh.grid(rows, columns, (x, y, z) => {
      const value6 = (y / columns - .5) * hairValue1;
      const ratio = x / rows;
      const value7 = proportionsHelper5(rimAngles[y], Math.PI / 2, ratio);
      const cosine2 = Math.cos(value7);
      const value8 = Math.sin(value6) * cosine2;
      const sine = Math.sin(value7);
      const value9 = Math.cos(value6) * cosine2;
      let result3 = skullRadius(value8, sine, value9);
      result3 += offsetAt(value6, ratio, center[1] + sine * result3);
      z[0] = center[0] + value8 * result3;
      z[1] = center[1] + sine * result3;
      z[2] = center[2] + value9 * result3;
      options2.warp?.(z, value6, ratio);
    });
    mesh.gridNormals(crown, rows, columns, true);
    for (let index18 = 0; index18 <= columns; index18++) {
      const value5 = (crown.v0 + rows * (columns + 1) + index18) * 3;
      mesh.nrm[value5] = 0;
      mesh.nrm[value5 + 1] = 1;
      mesh.nrm[value5 + 2] = 0;
    }
    if (patch) {
      mesh.map(crown, patch, (item28, index19, item29, item30, item31) => {
        const value6 = item28 - crown.v0;
        item31[0] = value6 % (columns + 1) / columns * width;
        item31[1] = proportionsHelper3(Math.floor(value6 / (columns + 1)) / rows, .005, .995) * height;
      });
    }
    mesh.tint(crown, (first, second) => proportionsHelper5(.8, 1.04, proportionsHelper6(13, 21, second)));
    return crown;
  }
  board(rimHeight, radialOffset, options2) {
    const {
      g: mesh
    } = this;
    const columns = this.n(14, 8);
    const topRows = this.n(4, 3);
    const bottomRows = this.n(2, 2);
    const width = 24;
    const halfThickness = .24;
    const slope = (options2.rise ?? 0) - .05;
    const sinHeading = Math.sin(options2.to);
    const cosHeading = Math.cos(options2.to);
    const profile = [];
    for (let index16 = 0; index16 <= topRows; index16++) {
      profile.push([index16 / topRows, halfThickness, index16 / topRows * 7.6]);
    }
    profile.push([1.035, halfThickness * .4, 7.9], [1.035, -halfThickness * .5, 8.25], [1, -halfThickness, 8.5]);
    for (let index17 = 1; index17 <= bottomRows; index17++) {
      profile.push([1 - index17 / bottomRows, -halfThickness, 8.5 + index17 / bottomRows * 3.5]);
    }
    const rows = profile.length - 1;
    const height = 12.2;
    const stitchColor = shadeColor(options2.top, .6);
    const patch = this.atlas.rect(width, height, 13, (drawing, y, drawing2) => {
      proportionsHelper1(drawing, y, options2.under);
      drawing.fillStyle = options2.top;
      drawing.fillRect(-1, -1, width + 2, 8.2);
      for (let index18 = 0; index18 < 5; index18++) {
        proportionsHelper30(drawing, drawing2, proportionsHelper24([[-1, 1.5 + index18 * 1.28], [width + 1, 1.5 + index18 * 1.28]]), stitchColor, {
          long: .34,
          gap: .14,
          wide: .1,
          pull: .9
        });
      }
      drawing.fillStyle = options2.binding;
      drawing.fillRect(-1, 7.45, width + 2, 1.05);
      drawing2.fillStyle = proportionsHelper23(.8);
      drawing2.fillRect(-1, 7.45, width + 2, 1.05);
      drawing.fillStyle = featuresHelper40(.45);
      drawing.fillRect(-1, 7.36, width + 2, .1);
      const linearGradient = drawing.createLinearGradient(0, 0, 0, 1.4);
      linearGradient.addColorStop(0, featuresHelper40(.55));
      linearGradient.addColorStop(1, featuresHelper40(0));
      drawing.fillStyle = linearGradient;
      drawing.fillRect(-1, 0, width + 2, 1.4);
      const linearGradient2 = drawing.createLinearGradient(0, 8.5, 0, height);
      linearGradient2.addColorStop(0, featuresHelper40(0));
      linearGradient2.addColorStop(1, featuresHelper40(options2.rise ? .3 : .6));
      drawing.fillStyle = linearGradient2;
      drawing.fillRect(-1, 8.5, width + 2, 5);
      options2.badge?.(drawing, drawing2, y);
    });
    this.dye(options2.top, 0, .3);
    const brim = mesh.grid(rows, columns, (x, y, z) => {
      const [value4, value5] = profile[x];
      const value6 = y / columns * 2 - 1;
      const value7 = options2.to + value6 * options2.wide;
      const value8 = rimHeight(value7);
      const value9 = this.rad(value7, value8) + radialOffset;
      const value10 = options2.len * Math.max(.004, 1 - Math.abs(value6) ** 2.5) ** .52 * value4;
      const value11 = Math.sin(value6 * options2.wide) * value9 * value4 * .05 * (1 - Math.abs(value6));
      z[0] = Math.sin(value7) * value9 + sinHeading * value10 + cosHeading * value11;
      z[1] = value8 - .05 - value6 * value6 * options2.bend * 1.7 * (value10 / options2.len) + slope * value10 - .012 * value10 * value10 + value5 * Math.min(1, .55 + value4);
      z[2] = Math.cos(value7) * value9 - .8 + cosHeading * value10 - sinHeading * value11;
    }, true);
    mesh.gridNormals(brim, rows, columns, false, true);
    mesh.map(brim, patch, (item28, index18, item29, item30, item31) => {
      const value4 = item28 - brim.v0;
      item31[0] = value4 % (columns + 1) / columns * width;
      item31[1] = height - profile[Math.floor(value4 / (columns + 1))][2];
    });
    return brim;
  }
  follow(range, chain, rows, columns) {
    const stride = columns + 1;
    const gridVertices = (rows + 1) * stride;
    const chainLength = chain.at[chain.at.length - 1];
    this.k.hang(range, chain, value4 => {
      const value5 = value4 - range.v0;
      return (value5 < gridVertices ? Math.floor(value5 / stride) / rows : value5 < gridVertices + stride ? 0 : 1) * chainLength;
    });
  }
  sway(name, range, pivot, tip, stiffness = 170) {
    const [bone] = this.k.chain(name, [pivot, tip], {
      stiff: stiffness,
      drag: 3,
      air: .5,
      limit: .55,
      radius: .2
    }).bones;
    const {
      g: mesh
    } = this;
    for (let index16 = range.v0; index16 < range.v1; index16++) {
      mesh.si[index16 * 4] = bone;
      mesh.sw[index16 * 4] = 1;
      for (let index17 = 1; index17 < 4; index17++) {
        mesh.sw[index16 * 4 + index17] = 0;
      }
    }
  }
  knot(height, color, length, halfWidth, fabric, tailScales = [1, .84]) {
    const {
      g: mesh,
      k: hairBuilder
    } = this;
    const backZ = -this.rad(Math.PI, height) - 1.55;
    const columns = this.n(5, 4) + 1;
    const mapUV = (x, y, z) => {
      z[0] = fabric.rect.w * (.5 + .46 * Math.cos(y * hairValue1));
      z[1] = fabric.rect.h * (1 - .98 * x);
    };
    this.dye(color);
    for (const item28 of [1, -1]) {
      const values2 = hairBuilder.fall([item28 * .4, height - .1, backZ - .35], featuresHelper17([item28 * .75, -.5, -.75]), length * tailScales[item28 > 0 ? 0 : 1], this.n(6, 4), {
        g: .2,
        off: .85,
        body: true
      });
      const value4 = values2.length - 1;
      const value5 = hairBuilder.chain(`knot${item28}`, [values2[0], values2[values2.length >> 1], values2[value4]], {
        stiff: 115,
        drag: 2.4,
        air: 3,
        radius: .5,
        limit: 1.5,
        wave: featuresHelper17([item28 * .3, .1, -1])
      });
      const callback = featuresHelper44(1, 1, 2.6);
      this.follow(featuresHelper43(mesh, values2, [featuresHelper17([item28 * .3, .1, -1])], columns, (x, y, z) => {
        callback(y, z);
        const value6 = halfWidth * proportionsHelper5(.42, 1, proportionsHelper6(0, .45, x)) * proportionsHelper5(1, .12, proportionsHelper6(.78, 1, x));
        const value7 = z[0];
        z[0] = value7 * value6;
        z[1] = z[1] * .15 + fabric.fold * halfWidth * (.5 - Math.abs(value7)) * proportionsHelper6(0, .2, x);
      }, {
        skin: {
          rect: fabric.rect,
          uv: mapUV
        }
      }), value5, value4, columns);
    }
    const section = featuresHelper44(1, 1, 2.3);
    const addWrap = (x, y, z) => mesh.tint(featuresHelper43(mesh, x, [[0, 0, -1]], this.n(7, 5), (x2, y2, z2) => {
      section(y2, z2);
      const value6 = 1 - .34 * Math.abs(x2 * 2 - 1) ** 2;
      z2[0] *= y * value6;
      z2[1] *= z * value6;
    }, {
      skin: {
        rect: fabric.rect,
        uv: mapUV
      }
    }), (first, second) => proportionsHelper5(.72, 1.06, proportionsHelper6(height - 1.1, height + .7, second)));
    addWrap(skeletonHelper8([[-1.75, height + .25, backZ + .75], [-.8, height + .2, backZ - .15], [.8, height - .1, backZ - .15], [1.75, height - .15, backZ + .75]], this.n(4, 3)), .95, .62);
    addWrap([[.45, height + 1.05, backZ + .2], [.1, height + .4, backZ - .55], [-.15, height - .45, backZ - .5], [-.35, height - 1, backZ + .25]], .72, .42);
  }
  soft(byType) {
    if (byType.half_mask) {
      const options2 = {
        ...this.g.pen
      };
      this.mask(byType.half_mask);
      Object.assign(this.g.pen, options2);
    }
  }
  build(byType) {
    const {
      g: mesh
    } = this;
    const savedPen = {
      ...mesh.pen
    };
    const headwearStart = mesh.nv;
    if (byType.headband) {
      this.headband(byType.headband);
    }
    if (byType.bandana) {
      this.bandana(byType.bandana);
    }
    if (byType.visor) {
      this.visor(byType.visor);
    }
    const capVariant = hairSettings1[this.def.id];
    if (byType.cap && capVariant) {
      this[capVariant](byType.cap);
    } else {
      if (byType.cap || byType.cap_back) {
        this.cap(byType.cap ?? byType.cap_back, !byType.cap);
      }
    }
    if (byType.beanie) {
      this.beanie(byType.beanie);
    }
    if (byType.durag) {
      this.durag(byType.durag);
    }
    if (byType.bucket) {
      this.bucket(byType.bucket);
    }
    const headwearEnd = mesh.nv;
    this.eyes(byType);
    if (byType.headphones) {
      this.phones(byType.headphones, byType.beanie || byType.bucket || byType.cap || byType.cap_back || byType.durag ? [headwearStart, headwearEnd] : null);
    }
    if (byType.earrings) {
      this.rings(byType.earrings, headwearStart);
    }
    if (byType.flower) {
      this.flower(byType.flower, headwearStart);
    }
    this.keepsake(headwearStart);
    if (this.def.id === "ladeira") {
      this.post();
    } else {
      if (this.def.id === "steam") {
        this.teabag();
      }
    }
    this.shadows(headwearStart);
    Object.assign(mesh.pen, savedPen);
  }
  shadows(vertexLimit) {
    const {
      g: mesh,
      H: head
    } = this;
    const {
      pos: positions2,
      col: colors
    } = mesh;
    if (this.touch.length) {
      for (let index16 = 0; index16 < vertexLimit; index16++) {
        const value4 = positions2[index16 * 3];
        const value5 = positions2[index16 * 3 + 1];
        const value6 = positions2[index16 * 3 + 2];
        if (value5 < 7) {
          continue;
        }
        const angle = Math.atan2(value4, value6 + .8);
        let result2 = 0;
        for (const item28 of this.touch) {
          const value7 = (value5 - item28.y(angle)) * item28.way;
          if (value7 > -.8 && value7 < item28.reach) {
            result2 = Math.max(result2, item28.k * (1 - Math.max(0, value7) / item28.reach) ** 1.4);
          }
        }
        if (!(result2 < .02 || head.cran(value4, value5, value6) > 1.6)) {
          colors[index16 * 3] *= 1 - result2 * .72;
          colors[index16 * 3 + 1] *= 1 - result2;
          colors[index16 * 3 + 2] *= 1 - result2 * .8;
        }
      }
    }
  }
  headband({
    color,
    color2: trim = shadeColor(color, .7)
  }) {
    this.dye(color, 0, .25, .8, proportionsSettings2.terry);
    this.roll(headwearHeightByType.headband, 1.6, .08, value4 => .72 + .05 * Math.sin(value4 * 5 + 1) + .03 * Math.sin(value4 * 13), (x, y, z) => {
      featuresHelper49(x, z, y, this.rnd, color, 1, [[.37, .63, trim]]);
      for (const [item28, item29] of [[x, color], [z, proportionsHelper23(0)]]) {
        item28.fillStyle = item29;
        item28.fillRect(30.6 - 1.75, y.h * .24, 3.5, y.h * .52);
      }
      featuresHelper51(x, z, y, featuresHelper56(this.def.crew, 30.6, y.h * .5, .98), trim, 1, 1.05, 30.6, y.h * .5);
      featuresHelper50(x, z, y, 1.5, 1, color);
    });
  }
  paisley(colorCtx, reliefCtx, patch, top, bottom, base, motif, shift) {
    colorCtx.save();
    colorCtx.beginPath();
    colorCtx.rect(-1, top, patch.w + 2, bottom - top);
    colorCtx.clip();
    colorCtx.fillStyle = base;
    colorCtx.fillRect(-1, top, patch.w + 2, bottom - top);
    const centerY = proportionsHelper5(top, bottom, .5) + shift * .18;
    const spacing = 3.3;
    colorCtx.fillStyle = motif;
    colorCtx.strokeStyle = motif;
    colorCtx.lineWidth = .12;
    for (let index16 = -spacing + shift, index17 = 0; index16 < patch.w + spacing; index16 += spacing, index17++) {
      const value4 = index17 % 2 ? 1 : -1;
      colorCtx.beginPath();
      colorCtx.moveTo(index16 - .62, centerY + value4 * .34);
      colorCtx.bezierCurveTo(index16 - .5, centerY - value4 * .72, index16 + .62, centerY - value4 * .62, index16 + .5, centerY);
      colorCtx.bezierCurveTo(index16 + .42, centerY + value4 * .44, index16 - .1, centerY + value4 * .4, index16 - .62, centerY + value4 * .34);
      colorCtx.fill();
      colorCtx.fillStyle = base;
      colorCtx.beginPath();
      colorCtx.arc(index16 + .12, centerY - value4 * .12, .2, 0, hairValue1);
      colorCtx.fill();
      colorCtx.fillStyle = motif;
      colorCtx.beginPath();
      colorCtx.arc(index16 + spacing * .5, centerY, .23, 0, hairValue1);
      colorCtx.fill();
      for (const [item28, item29] of [[.42, .5], [.62, -.42], [.36, -.5], [.66, .42]]) {
        colorCtx.beginPath();
        colorCtx.arc(index16 + spacing * item28, centerY + item29 * 1.05, .105, 0, hairValue1);
        colorCtx.fill();
      }
    }
    colorCtx.restore();
    const shadow = colorCtx.createLinearGradient(0, top, 0, top + .5);
    shadow.addColorStop(0, featuresHelper40(.5));
    shadow.addColorStop(1, featuresHelper40(0));
    colorCtx.fillStyle = shadow;
    colorCtx.fillRect(-1, top, patch.w + 2, .5);
    reliefCtx.fillStyle = proportionsHelper23(-1.4);
    reliefCtx.fillRect(-1, top - .06, patch.w + 2, .13);
  }
  bandana({
    color,
    color2: printColor = "#ffffff"
  }) {
    this.dye(color, 0, .25);
    const wrinkle = value4 => .09 * Math.sin(value4 * 4 + .6) + .05 * Math.sin(value4 * 9);
    this.roll(headwearHeightByType.bandana, value4 => 1.85 - .45 * proportionsHelper6(2.2, 3.1, Math.abs(value4)), .08, (first, second) => .62 + .16 * Math.abs(Math.sin((second * 1.55 + wrinkle(first) + .42) * 2.1)) + .05 * Math.sin(first * 7 + second * 3), (x, y, z) => {
      const items = [0, .3, .62, 1];
      for (let index16 = 0; index16 < 3; index16++) {
        this.paisley(x, z, y, y.h * items[index16], y.h * items[index16 + 1], index16 === 1 ? shadeColor(color, 1.06) : color, printColor, index16 * 1.25);
      }
      for (let index17 = 0; index17 < 46; index17++) {
        const value4 = this.rnd.next() * y.w;
        const value5 = y.h * items[index17 % 3] + .05;
        featuresHelper46(x, z, value4, value5, value4 + this.rnd.range(-1.3, 1.3), value5 + this.rnd.range(.5, 1.2), .16, shadeColor(color, .6), -1.2);
      }
      for (const item28 of [0, y.w]) {
        for (let index18 = 0; index18 < 6; index18++) {
          featuresHelper46(x, z, item28, y.h * (.12 + index18 * .15), item28 + (item28 ? -1 : 1) * this.rnd.range(1.6, 3.4), y.h * (.1 + index18 * .16), .24, shadeColor(color, .55), -1.6);
        }
      }
      featuresHelper47(x, y, .16);
    }, {
      rows: 7,
      p: 2.6
    });
    const tailPatch = this.atlas.rect(3.2, 9, 13, (x, y, z) => {
      this.paisley(x, z, y, 0, y.h, color, printColor, .4);
      for (let index16 = 1.6; index16 < y.h; index16 += 2.3) {
        this.paisley(x, z, y, index16, index16 + 2.3, color, printColor, index16);
      }
      featuresHelper47(x, y, .12, .5, 0);
    });
    this.knot(headwearHeightByType.bandana(Math.PI), color, 9, 1.35, {
      rect: tailPatch,
      fold: .42
    });
  }
  visor({
    color,
    color2: trim = color
  }) {
    const logoX = 28 + .42 / hairValue1 * 56;
    const frontWeight = value4 => proportionsHelper6(.15, .95, Math.cos(value4 - .42));
    const centerHeight = value4 => headwearHeightByType.visor(value4) + .4 * frontWeight(value4);
    const halfHeight = value4 => proportionsHelper5(1.05, 1.75, frontWeight(value4));
    this.dye(color, 0, .3);
    this.roll(centerHeight, halfHeight, .08, (first, second) => .66 + .16 * frontWeight(first) * (1 - .4 * second), (drawing, y, drawing2) => {
      proportionsHelper1(drawing, y, color);
      for (const [item28, item29] of [[.12, .1], [.78, .1]]) {
        drawing.fillStyle = trim;
        drawing.fillRect(-1, y.h * item28, y.w + 2, y.h * item29);
        drawing2.fillStyle = proportionsHelper23(.9);
        drawing2.fillRect(-1, y.h * item28, y.w + 2, y.h * item29);
        drawing.fillStyle = shadeColor(color, .6);
        drawing.fillRect(-1, y.h * (item28 + item29), y.w + 2, .08);
      }
      for (const item30 of [-1, 1]) {
        proportionsHelper29(drawing, drawing2, proportionsHelper24([[logoX + item30 * 7.4, 0], [logoX + item30 * 7.4, y.h]]), {
          deep: 1.2,
          wide: .26,
          shade: shadeColor(color, .55)
        });
      }
      for (const item31 of [5, 51]) {
        for (let index16 = 0; index16 < 9; index16++) {
          featuresHelper46(drawing, drawing2, item31 + (index16 - 4) * .7, y.h * .24, item31 + (index16 - 4) * .7, y.h * .74, .2, shadeColor(color, .66), -1.2);
        }
      }
      featuresHelper51(drawing, drawing2, y, featuresHelper56(this.def.crew, logoX, y.h * .48, 1.02), trim === color ? shadeColor(color, 1.5) : trim, 1, 1.1, logoX, y.h * .48);
      featuresHelper47(drawing, y, .14);
    }, {
      p: 4.5
    });
    this.strap(value4 => headwearHeightByType.visor(value4), .6, .92, trim);
    this.board(value4 => headwearHeightByType.visor(value4) - .95, .62, {
      len: 6.2,
      wide: .98,
      to: .42,
      rise: .72,
      bend: 2,
      top: color,
      under: trim === color ? shadeColor(color, .72) : trim,
      binding: trim
    });
  }
  strap(centerHeight, halfHeight, offset, color) {
    const {
      g: mesh
    } = this;
    const rearY = centerHeight(Math.PI);
    const rearRadius = this.rad(Math.PI, rearY) + offset;
    this.dye(color, 0, .3, .7, proportionsSettings2.nylon);
    mesh.rim(mesh.rowEdges(this.wrap(2, this.n(7, 5), (x, y, z) => {
      const value4 = centerHeight(y) + (x * 2 - 1) * halfHeight;
      z[0] = this.rad(y, value4) + offset;
      z[1] = value4;
    }, {
      arc: [Math.PI - .5, Math.PI + .5]
    }), this.n(7, 5), 2, true), .3, 0, .7);
    this.dye("#d9dde4", .8, .8, .6, proportionsSettings2.metal);
    mesh.sweep([[-.62, rearY - halfHeight - .12, -rearRadius - 1.02], [.62, rearY - halfHeight - .12, -rearRadius - 1.02], [.62, rearY + halfHeight + .12, -rearRadius - 1.02], [-.62, rearY + halfHeight + .12, -rearRadius - 1.02]], () => [.15, .13], 5, {
      closed: true,
      up: [0, 0, 1]
    });
  }
  cap(item28, backwards) {
    const {
      g: mesh
    } = this;
    const {
      color,
      color2: trim = shadeColor(color, .72)
    } = item28;
    const rimHeight = backwards ? headwearHeightByType.cap_back : headwearHeightByType.cap;
    const seamColor = shadeColor(color, .58);
    const frontWeight = value4 => backwards ? hairHelper5(value4) : 1 - hairHelper5(value4);
    this.dye(color, 0, .3);
    this.dome(rimHeight, (first, second) => .82 + 1.05 * proportionsHelper6(0, 1, second) + (.3 + 1.2 * frontWeight(first) * frontWeight(first)) * Math.sin(Math.PI * second ** .88) ** 1.3 + .16 * Math.abs(Math.sin(first * 3)) ** .7 * Math.sin(Math.PI * second), {
      rows: 11,
      cols: 34,
      H: 21,
      paint: (drawing, y, z) => {
        proportionsHelper1(drawing, y, color);
        const ratio = y.w / 6;
        for (let index16 = 0; index16 <= 6; index16++) {
          const value4 = index16 * ratio;
          proportionsHelper29(drawing, z, proportionsHelper24([[value4, 0], [value4, y.h]]), {
            deep: 1.5,
            wide: .34,
            shade: seamColor
          });
          for (const item29 of [-.42, .42]) {
            proportionsHelper30(drawing, z, proportionsHelper24([[value4 + item29, 0], [value4 + item29, y.h - 1.2]]), seamColor, {
              long: .32,
              gap: .14,
              wide: .085
            });
          }
          const value5 = value4 + ratio / 2;
          const value6 = y.h * .36;
          drawing.fillStyle = shadeColor(color, .36);
          drawing.beginPath();
          drawing.ellipse(value5, value6, .3, .24, 0, 0, hairValue1);
          drawing.fill();
          drawing.strokeStyle = trim;
          drawing.lineWidth = .24;
          drawing.beginPath();
          drawing.ellipse(value5, value6, .46, .36, 0, 0, hairValue1);
          drawing.stroke();
          z.strokeStyle = proportionsHelper23(1.4);
          z.lineWidth = .26;
          z.beginPath();
          z.ellipse(value5, value6, .46, .36, 0, 0, hairValue1);
          z.stroke();
        }
        drawing.fillStyle = trim;
        drawing.fillRect(-1, y.h - 1, y.w + 2, 2);
        proportionsHelper29(drawing, z, proportionsHelper24([[-1, y.h - 1.05], [y.w + 1, y.h - 1.05]]), {
          deep: 1,
          wide: .26,
          shade: shadeColor(trim, .5)
        });
        const linearGradient = drawing.createLinearGradient(0, y.h, 0, y.h - 1.6);
        linearGradient.addColorStop(0, featuresHelper40(.5));
        linearGradient.addColorStop(1, featuresHelper40(0));
        drawing.fillStyle = linearGradient;
        drawing.fillRect(-1, y.h - 1.6, y.w + 2, 1.7);
        const ratio2 = y.w / 2;
        const value7 = y.h * .67;
        if (!backwards) {
          featuresHelper51(drawing, z, y, featuresHelper56(this.def.crew, ratio2, value7, 2.35), trim, 1, 2.5, ratio2, value7);
        }
        for (const item30 of backwards ? [ratio2] : [0, y.w]) {
          for (const [item31, item32] of [[3.5, seamColor], [3, backwards ? shadeColor(this.def.look.skin, .72) : shadeColor(this.def.look.hair.color, .6)]]) {
            drawing.fillStyle = item32;
            drawing.beginPath();
            drawing.ellipse(item30, y.h - 1.5, item31, item31 * .98, 0, Math.PI, 0);
            drawing.fill();
          }
          drawing.fillStyle = featuresHelper40(.4);
          drawing.beginPath();
          drawing.ellipse(item30, y.h - 1.5, 3, 2.95, 0, Math.PI, 0);
          drawing.ellipse(item30, y.h - 1.2, 2.7, 2.3, 0, 0, Math.PI, true);
          drawing.fill();
          proportionsHelper27(z, y, value8 => {
            value8.ellipse(item30, y.h - 1.5, 3.3, 3.25, 0, Math.PI, 0);
          }, .55, 1.2);
        }
      }
    });
    this.touch.push({
      y: rimHeight,
      way: -1,
      reach: 1.3,
      k: .6
    });
    this.dye(trim, 0, .3, .7);
    const buttonY = this.peak + 1.95;
    mesh.sweep([[0, buttonY - .3, -.9], [0, buttonY, -.9], [0, buttonY + .26, -.9]], value4 => value4 < .9 ? [.85, .85] : [.5, .5], this.n(8, 6), {
      up: [0, 0, 1],
      round: "end"
    });
    if (backwards) {
      this.strapFront(rimHeight, trim);
    } else {
      this.strap(value4 => rimHeight(value4) + .75, .55, 1.05, trim);
    }
    this.board(value4 => rimHeight(value4) + .3, .78, {
      len: backwards ? 7.4 : 6.2,
      wide: 1.1,
      to: backwards ? Math.PI : 0,
      rise: backwards ? 0 : .52,
      bend: 2.3,
      top: item28.color2 ?? color,
      under: shadeColor(color, .72),
      binding: color,
      badge: (x, y, z) => {
        const apply3 = value4 => {
          value4.moveTo(17.9, 4.5);
          value4.arc(16.4, 4.5, 1.5, 0, hairValue1);
        };
        x.fillStyle = "#e8c34a";
        x.beginPath();
        apply3(x);
        x.fill();
        proportionsHelper28(y, z, apply3, .7, .05);
        x.strokeStyle = "#8d6a16";
        x.lineWidth = .14;
        x.beginPath();
        x.arc(16.4, 4.5, 1.24, 0, hairValue1);
        x.stroke();
        x.fillStyle = "#8d6a16";
        x.beginPath();
        featuresHelper56(this.def.crew, 16.4, 4.5, .78)(x);
        x.fill("evenodd");
      }
    });
  }
  strapFront(rimHeight, color) {
    const {
      g: mesh
    } = this;
    const buckleY = rimHeight(0) + .65;
    const buckleZ = this.rad(0, buckleY) + .3;
    this.dye(color, 0, .3, .7, proportionsSettings2.nylon);
    const columns = this.n(7, 5);
    const strap = this.wrap(2, columns, (x, y, z) => {
      const value4 = rimHeight(y) + .65 + (x * 2 - 1) * .6;
      z[0] = this.rad(y, value4) + 1;
      z[1] = value4;
    }, {
      arc: [-.42, .42]
    });
    mesh.rim(mesh.rowEdges(strap, columns, 2, true), .3, 0, .7);
    this.dye("#d9dde4", .8, .8, .6, proportionsSettings2.metal);
    mesh.sweep([[-1.6, buckleY - .74, buckleZ], [-.4, buckleY - .74, buckleZ + .05], [-.4, buckleY + .74, buckleZ - .1], [-1.6, buckleY + .74, buckleZ - .15]], () => [.15, .13], 5, {
      closed: true,
      up: [0, 0, 1]
    });
  }
  trapper({
    color,
    color2: trim = shadeColor(color, .6)
  }) {
    const {
      g: mesh,
      k: hairBuilder
    } = this;
    const rimHeight = headwearHeightByType.cap;
    const seamColor = shadeColor(color, .6);
    const furColor = "#fff1d6";
    const ripple = (first, second) => .55 * Math.sin(first * 3.1 + second * 2) + .45 * Math.sin(first * 7.3 - second * 3 + 1);
    const paintFur = (x, y, z) => {
      proportionsHelper1(x, y, furColor);
      for (let index16 = 0, index17 = y.w * y.h * 1.5; index16 < index17; index16++) {
        const value13 = this.rnd.next() * y.w;
        const value14 = this.rnd.next() * y.h;
        const value15 = this.rnd.range(.7, 1.5);
        featuresHelper46(x, z, value13, value14, value13 + this.rnd.range(-.4, .4), value14 + value15, this.rnd.range(.14, .26), shadeColor(furColor, this.rnd.range(.66, .86)), -1);
      }
      featuresHelper47(x, y, .2, .3, .4);
    };
    this.dye(color, .05, .35, .9, proportionsSettings2.nylon);
    this.dome(rimHeight, (first, second) => 1 + 1.1 * proportionsHelper6(0, .9, second) + 1 * Math.sin(Math.PI * second ** .85) ** 1.2 + .28 * Math.abs(Math.sin(first * 2)) ** .5 * Math.sin(Math.PI * second) - .3 * proportionsHelper7(second, .46, .05), {
      rows: 11,
      cols: 34,
      H: 21,
      paint: (x, y, z) => {
        proportionsHelper1(x, y, color);
        for (let index16 = 0; index16 <= 4; index16++) {
          const value13 = index16 / 4 * y.w;
          proportionsHelper29(x, z, proportionsHelper24([[value13, 0], [value13, y.h]]), {
            deep: 2,
            wide: .4,
            shade: seamColor
          });
          for (const item31 of [-.45, .45]) {
            proportionsHelper30(x, z, proportionsHelper24([[value13 + item31, 0], [value13 + item31, y.h]]), seamColor, {
              long: .34,
              gap: .16,
              wide: .1
            });
          }
        }
        proportionsHelper29(x, z, proportionsHelper24([[-1, y.h * .54], [y.w + 1, y.h * .54]]), {
          deep: 2.4,
          wide: .5,
          shade: seamColor
        });
        for (let index17 = 0; index17 < 26; index17++) {
          const value14 = this.rnd.next() * y.w;
          const value15 = this.rnd.next() < .5 ? 1 : -1;
          featuresHelper46(x, z, value14, y.h * .54 + value15 * .2, value14 + this.rnd.range(-.8, .8), y.h * .54 + value15 * this.rnd.range(1.2, 2.6), .3, seamColor, -1.4);
        }
      }
    });
    this.dye(furColor, 0, .2, .9, proportionsSettings2.fleece);
    this.roll(value13 => rimHeight(value13) + .75, 1.15, .2, (first, second) => 1.75 + .2 * ripple(first * 2, second * 2), paintFur, {
      rows: 4
    });
    const flapAngle = 1.02;
    const flapHalfHeight = value13 => 2.95 * Math.sqrt(Math.max(4e-4, 1 - Math.abs(value13 / flapAngle) ** 5)) + .2 * ripple(value13 * 5, 0);
    const flapCenter = value13 => rimHeight(value13) + 3.1 - .5 * (value13 / flapAngle) ** 2;
    const flapDepth = (first, second) => 3.3 + .95 * second + .18 * ripple(first * 3, second * 2);
    this.roll(flapCenter, flapHalfHeight, 1.1, flapDepth, paintFur, {
      rows: 6,
      cols: this.n(24, 14),
      arc: [-flapAngle, flapAngle],
      W: 21,
      p: 3.6
    });
    const flapPoint = (x, y, z = 0) => {
      const value13 = flapCenter(x) + y * flapHalfHeight(x);
      const value14 = this.rad(x, value13) + flapDepth(x, y) + z;
      return [Math.sin(x) * value14, value13, Math.cos(x) * value14 - .8];
    };
    for (const [item28, item29] of [[-.72, 1.7], [-.5, 2.7], [.42, 1.5], [.6, 3.1], [.78, 1.9]]) {
      const value4 = flapPoint(item28, -.9, -.5);
      this.dye("#dff4ff", .9, .95, .75, proportionsSettings2.plain);
      mesh.sweep([featuresHelper21(value4, [0, .4, 0]), featuresHelper21(value4, [0, -item29 * .35, 0]), featuresHelper21(value4, [0, -item29 * .7, 0]), featuresHelper21(value4, [0, -item29, 0])], value13 => {
        const value14 = proportionsHelper5(.4, .05, value13 ** .8);
        return [value14, value14];
      }, this.n(5, 4), {
        up: [0, 0, 1]
      });
    }
    const dialCenter = flapPoint(0, .14, .15);
    const dialNormal = featuresHelper17([0, .08, 1]);
    const dialRadius = 2.45;
    const segments = this.n(13, 9);
    const dialPatch = this.atlas.rect(5, 5, 22, (drawing, second) => {
      const apply5 = (value13, value14, value15, lineWidth, strokeStyle) => {
        drawing.strokeStyle = strokeStyle;
        drawing.lineWidth = lineWidth;
        drawing.beginPath();
        drawing.moveTo(2.5 + Math.sin(value13) * value14, 2.5 - Math.cos(value13) * value14);
        drawing.lineTo(2.5 + Math.sin(value13) * value15, 2.5 - Math.cos(value13) * value15);
        drawing.stroke();
      };
      proportionsHelper1(drawing, second, "#fbfdff");
      for (const [item31, item32, item33] of [[-2.3, 0, "#2f8fd8"], [0, 2.3, "#e8432a"]]) {
        drawing.strokeStyle = item33;
        drawing.lineWidth = .42;
        drawing.beginPath();
        drawing.arc(2.5, 2.5, 1.95, item31 - Math.PI / 2, item32 - Math.PI / 2);
        drawing.stroke();
      }
      for (let index16 = -4; index16 <= 4; index16++) {
        apply5(index16 / 4 * 2.3, index16 % 2 ? 1.62 : 1.45, 2.2, .13, "#1a2740");
      }
      proportionsHelper2(drawing, "0", 2.5, 2.5 + 1.18, 1.25, 1.4, {
        fill: "#1a2740"
      });
      apply5(0, -.5, 1.6, .3, "#ff5a1f");
      drawing.fillStyle = "#1a2740";
      drawing.beginPath();
      drawing.arc(2.5, 2.5, .36, 0, hairValue1);
      drawing.fill();
    });
    this.dye(trim, .7, .85, 1, proportionsSettings2.metal);
    mesh.sweep([featuresHelper21(dialCenter, dialNormal, -.5), featuresHelper21(dialCenter, dialNormal, .45), featuresHelper21(dialCenter, dialNormal, .62)], value13 => [dialRadius * (value13 < .95 ? 1.12 : 1), dialRadius * (value13 < .95 ? 1.12 : 1)], segments, {
      up: [0, 1, 0]
    });
    this.dye("#ffffff", .4, .8, 0, proportionsSettings2.plain);
    mesh.map(mesh.disc(featuresHelper21(dialCenter, dialNormal, .64), dialNormal, dialRadius, dialRadius, segments), dialPatch, (item31, index16, item32, item33, item34) => {
      item34[0] = 2.5 + (index16 - dialCenter[0]) * 1.01;
      item34[1] = 2.5 + (item32 - dialCenter[1] - .08) * 1.01;
    });
    for (const item30 of [1, -1]) {
      const value5 = this.n(6, 4);
      const value6 = this.n(7, 6) + 1;
      const value7 = this.rad(item30 * 1.62, 13.4) + 1.2;
      const values2 = skeletonHelper8([[item30 * value7, 14.7, -1.2], [item30 * (value7 + 1), 11.6, -1.3], [item30 * (value7 + 2), 8, -1.1], [item30 * (value7 + 2.6), 4.2, -.7]], value5);
      const value8 = featuresHelper17([item30, .3, .12]);
      const apply3 = value13 => proportionsHelper5(.84, 1.06, proportionsHelper6(0, .7, value13)) * Math.sqrt(Math.max(.03, 1 - proportionsHelper6(.68, 1.04, value13) ** 2));
      const callback = featuresHelper44(1, 1, 3);
      const value9 = hairBuilder.chain(`flap${item30}`, [values2[0], values2[values2.length >> 1], values2[values2.length - 1]], {
        stiff: 74,
        drag: 4.2,
        air: .5,
        radius: .5,
        limit: .7,
        firm: 4
      });
      const value10 = value9.at[value9.at.length - 1];
      this.dye(furColor, 0, .2, .9, proportionsSettings2.fleece);
      const rect = this.atlas.rect(9, 13, 11, paintFur);
      const apply4 = value13 => (x, y, z) => {
        z[0] = value13 * (.5 + .48 * Math.cos(y * hairValue1));
        z[1] = 13 * proportionsHelper5(.99, .01, x);
      };
      this.follow(featuresHelper43(mesh, values2, [value8], value6, (x, y, z) => {
        callback(y, z);
        const value13 = 4.1 * apply3(x) + .22 * ripple(x * 9, y * 6);
        z[0] *= value13;
        z[1] = z[1] * .85 + (z[1] < 0 ? -.3 * apply3(x) : 0);
      }, {
        skin: {
          rect,
          uv: apply4(9)
        }
      }), value9, values2.length - 1, value6);
      this.dye(color, .05, .35, .9, proportionsSettings2.nylon);
      const rect2 = this.atlas.rect(7, 13, 11, (x, y, z) => {
        proportionsHelper1(x, y, color);
        for (const item31 of [.12, .88]) {
          proportionsHelper30(x, z, proportionsHelper24([[y.w * item31, 0], [y.w * item31, y.h]]), seamColor, {
            long: .36,
            gap: .16,
            wide: .1,
            pull: 1
          });
        }
        proportionsHelper29(x, z, proportionsHelper24([[-1, y.h * .5], [y.w + 1, y.h * .5]]), {
          deep: 1.8,
          wide: .4,
          shade: seamColor
        });
      });
      this.follow(featuresHelper43(mesh, values2.map(item31 => featuresHelper21(item31, value8, .95)), [value8], value6, (x, y, z) => {
        callback(y, z);
        z[0] *= 3.15 * apply3(x);
        z[1] *= .32;
      }, {
        skin: {
          rect: rect2,
          uv: apply4(7)
        }
      }), value9, values2.length - 1, value6);
      const value11 = featuresHelper21(values2[values2.length - 1], value8, .5);
      const value12 = mesh.begin();
      this.dye(trim, .05, .35, .8, proportionsSettings2.rib);
      mesh.sweep([featuresHelper21(value11, [0, .8, 0]), featuresHelper21(value11, [item30 * .15, -1.5, .1]), featuresHelper21(value11, [item30 * .1, -3.2, 0])], () => [.2, .2], 4, {
        up: [0, 0, 1]
      });
      this.dye(furColor, 0, .2, .9, proportionsSettings2.fleece);
      mesh.sweep([featuresHelper21(value11, [item30 * .1, -2.9, 0]), featuresHelper21(value11, [item30 * .1, -3.7, 0]), featuresHelper21(value11, [item30 * .1, -4.5, 0])], () => [.95, .95], this.n(6, 5), {
        up: [0, 0, 1],
        round: true
      });
      hairBuilder.hang(mesh.end(value12), value9, () => value10);
    }
    this.touch.push({
      y: rimHeight,
      way: -1,
      reach: 1.6,
      k: .6
    });
  }
  trucker({
    color,
    color2: panelColor = "#fff3dc"
  }) {
    const {
      g: mesh
    } = this;
    const rimHeight = headwearHeightByType.cap;
    const seamColor = shadeColor(color, .45);
    const pipingColor = "#d8421c";
    const panelAngle = 1.1;
    const panelWeight = value4 => proportionsHelper6(panelAngle + .12, panelAngle - .2, Math.abs(value4));
    this.dye(color, 0, .3);
    this.dome(rimHeight, (first, second) => .85 + 1 * proportionsHelper6(0, 1, second) + proportionsHelper5(.5, 3, panelWeight(first)) * Math.sin(Math.PI * second ** proportionsHelper5(.9, .7, panelWeight(first))) ** 1.1, {
      rows: 12,
      cols: 38,
      H: 21,
      paint: (drawing, y, z) => {
        proportionsHelper1(drawing, y, color);
        drawing.strokeStyle = seamColor;
        drawing.lineWidth = .2;
        drawing.beginPath();
        for (let index16 = -y.h; index16 < y.w; index16 += .92) {
          drawing.moveTo(index16, 0);
          drawing.lineTo(index16 + y.h, y.h);
          drawing.moveTo(index16, y.h);
          drawing.lineTo(index16 + y.h, 0);
        }
        drawing.stroke();
        for (const item28 of [0, y.w]) {
          drawing.fillStyle = shadeColor(color, .8);
          drawing.fillRect(item28 - .6, 0, 1.2, y.h);
        }
        const ratio = y.w / 2;
        const value4 = panelAngle / hairValue1 * y.w;
        drawing.fillStyle = panelColor;
        drawing.fillRect(ratio - value4, -1, 2 * value4, y.h + 2);
        for (const item29 of [-1, 1]) {
          proportionsHelper29(drawing, z, proportionsHelper24([[ratio + item29 * value4, 0], [ratio + item29 * value4, y.h]]), {
            deep: 2,
            wide: .4,
            shade: seamColor
          });
          proportionsHelper30(drawing, z, proportionsHelper24([[ratio + item29 * (value4 - .55), 0], [ratio + item29 * (value4 - .55), y.h]]), pipingColor, {
            long: .34,
            gap: .16,
            wide: .11
          });
        }
        drawing.save();
        drawing.translate(ratio, y.h * .615);
        drawing.scale(1, 1.62);
        drawing.fillStyle = pipingColor;
        drawing.fillRect(-9, 2.35, 18, .42);
        drawing.fillRect(-9, 3, 18, .22);
        proportionsHelper2(drawing, "MABEL", 0, 1.65, 2.75, 10.6, {
          fill: pipingColor,
          stroke: "#4a1a12",
          line: .36,
          stretch: 110
        });
        drawing.translate(0, -.5);
        drawing.fillStyle = "#4a1a12";
        drawing.fillRect(-3.9, -3.7, 4.7, 1.9);
        drawing.beginPath();
        drawing.moveTo(1.05, -1.8);
        drawing.lineTo(1.05, -3.6);
        drawing.lineTo(2.5, -3.6);
        drawing.lineTo(3, -2.8);
        drawing.lineTo(3.9, -2.6);
        drawing.lineTo(3.9, -1.8);
        drawing.fill();
        drawing.fillStyle = panelColor;
        drawing.fillRect(1.5, -3.3, .85, .6);
        for (const [item30, item31] of [[.66, panelColor], [.46, "#4a1a12"]]) {
          drawing.fillStyle = item31;
          for (const item32 of [-3, -1.8, 1.6, 3.1]) {
            drawing.beginPath();
            drawing.arc(item32, -1.7, item30, 0, hairValue1);
            drawing.fill();
          }
        }
        drawing.restore();
        const linearGradient = drawing.createLinearGradient(0, y.h, 0, y.h - 3.6);
        linearGradient.addColorStop(0, featuresHelper40(.42));
        linearGradient.addColorStop(.5, "rgba(150,96,40,.28)");
        linearGradient.addColorStop(1, "rgba(150,96,40,0)");
        drawing.fillStyle = linearGradient;
        drawing.fillRect(-1, y.h - 3.6, y.w + 2, 3.7);
        drawing.fillStyle = shadeColor(this.def.look.hair.color, .6);
        for (const item33 of [0, y.w]) {
          drawing.beginPath();
          drawing.ellipse(item33, y.h - 1.5, 3, 2.9, 0, Math.PI, 0);
          drawing.fill();
        }
      }
    });
    this.touch.push({
      y: rimHeight,
      way: -1,
      reach: 1.3,
      k: .6
    });
    this.dye(panelColor, 0, .3, .8);
    const buttonY = this.peak + 2;
    mesh.sweep([[0, buttonY - .3, -.9], [0, buttonY, -.9], [0, buttonY + .26, -.9]], value4 => value4 < .9 ? [.85, .85] : [.5, .5], this.n(8, 6), {
      up: [0, 0, 1],
      round: "end"
    });
    this.strap(value4 => rimHeight(value4) + .75, .55, 1.05, seamColor);
    this.board(value4 => rimHeight(value4) + .3, .78, {
      len: 6.9,
      wide: 1.12,
      to: 0,
      rise: .5,
      bend: 3.4,
      top: color,
      under: shadeColor(color, .66),
      binding: seamColor
    });
    const segments = this.n(16, 9);
    const pipingPath = Array.from({
      length: segments + 1
    }, (first, second) => {
      const value4 = proportionsHelper5(-panelAngle, panelAngle, second / segments);
      const value5 = rimHeight(value4) + .95;
      const value6 = this.rad(value4, value5) + 1.75;
      return [Math.sin(value4) * value6, value5, Math.cos(value4) * value6 - .8];
    });
    this.dye(pipingColor, .1, .4, .9, proportionsSettings2.rib);
    mesh.sweep(pipingPath, () => [.42, .42], this.n(5, 4), {
      up: [0, 1, 0]
    });
  }
  beanie({
    color,
    color2: cuffColor = color
  }) {
    const rimHeight = headwearHeightByType.beanie;
    const ribCount = 44;
    const sculptRibs = this.detail === 3;
    const lean = featuresHelper57(this.def.id, 2) ? 1 : -1;
    this.dye(color, 0, .2, .85, proportionsSettings2.knit);
    this.dome(value4 => rimHeight(value4) + 1.2, (x, y, z) => .7 + 1.5 * Math.sin(Math.PI * Math.min(1, y * .9 + .1)) ** .75 * proportionsHelper6(2.6, 4.9, z - rimHeight(x)) - .3 * Math.abs(Math.cos(x * 4 + .4)) ** 3 * proportionsHelper6(.5, .92, y), {
      rows: 9,
      cols: 34,
      H: 19,
      paint: (drawing, y, z) => {
        proportionsHelper1(drawing, y, color);
        featuresHelper48(drawing, z, y, y.w / ribCount, 2.2, shadeColor(color, .6), 0, y.h, .5);
        for (let index16 = 0; index16 <= 8; index16++) {
          featuresHelper46(drawing, z, (index16 + .37) / 8 * y.w, -.2, (index16 + .37) / 8 * y.w, y.h * .42, .7, shadeColor(color, .55), -2);
        }
        const linearGradient = drawing.createLinearGradient(0, y.h * .86, 0, y.h * .7);
        linearGradient.addColorStop(0, featuresHelper40(.5));
        linearGradient.addColorStop(1, featuresHelper40(0));
        drawing.fillStyle = linearGradient;
        drawing.fillRect(-1, y.h * .6, y.w + 2, y.h);
      },
      warp: (x, y, z) => {
        const value4 = proportionsHelper6(.15, .95, z);
        x[2] -= 2.1 * value4 * value4;
        x[0] += lean * .55 * value4 * value4;
        x[1] += .9 * value4 - .7 * value4 * hairHelper5(y) - .22 * Math.sin(z * 9 + y) * hairHelper5(y) * Math.sin(Math.PI * z);
      }
    });
    this.dye(cuffColor, 0, .2, .9, proportionsSettings2.knit);
    const badgeX = 28 + lean * 5.6;
    const crew = this.def.crew;
    this.roll(value4 => rimHeight(value4) + 1.75 + .12 * Math.sin(value4 * 2 + 1), 2.05, .3, (first, second) => 1.42 + .14 * second + .06 * Math.sin(first * 3 + 1) - (sculptRibs ? .13 * Math.abs(Math.cos(first * ribCount / 2)) : 0), (drawing, y, drawing2) => {
      proportionsHelper1(drawing, y, cuffColor);
      featuresHelper48(drawing, drawing2, y, y.w / ribCount, 2.4, shadeColor(cuffColor, .6));
      featuresHelper47(drawing, y, .12, .3, .5);
      const value4 = 1.9;
      const value5 = y.h * .24;
      const value6 = y.h * .76;
      const apply3 = value7 => {
        value7.rect(badgeX - value4, value5, value4 * 2, value6 - value5);
      };
      drawing.fillStyle = featuresHelper40(.45);
      drawing.fillRect(badgeX - value4 + .12, value5 + .16, value4 * 2 + .06, value6 - value5);
      drawing.fillStyle = color === cuffColor ? shadeColor(color, .5) : color;
      drawing.beginPath();
      apply3(drawing);
      drawing.fill();
      drawing2.fillStyle = proportionsHelper23(0);
      drawing2.fillRect(badgeX - value4, value5, value4 * 2, value6 - value5);
      proportionsHelper28(drawing2, y, apply3, 1.8, .05);
      featuresHelper51(drawing, drawing2, y, featuresHelper56(crew, badgeX, (value5 + value6) / 2, .92), color === cuffColor ? "#f5efe2" : cuffColor, 1, 1, badgeX, (value5 + value6) / 2);
      for (const item28 of [-1, 1]) {
        proportionsHelper30(drawing, drawing2, proportionsHelper24([[badgeX + item28 * (value4 - .24), value5], [badgeX + item28 * (value4 - .24), value6]]), "#f5efe2", {
          long: .2,
          gap: .1,
          wide: .08
        });
      }
    }, {
      rows: 3,
      p: 4.2,
      cols: sculptRibs ? ribCount * 3 : this.n(32, 18)
    });
  }
  durag({
    color,
    color2: trim = shadeColor(color, 1.4)
  }) {
    const rimHeight = headwearHeightByType.durag;
    const seamColor = shadeColor(color, .6);
    this.dye(color, .08, .2, .8, proportionsSettings2.satin);
    this.dome(rimHeight, (first, second) => .42 + .14 * proportionsHelper7(Math.sin(first), 0, .06) * proportionsHelper6(.02, .2, second) + .1 * Math.abs(Math.sin(first * 7)) * proportionsHelper6(.55, 0, second) * hairHelper5(first), {
      H: 21,
      paint: (drawing, y, z) => {
        proportionsHelper1(drawing, y, color);
        const linearGradient = drawing.createLinearGradient(0, y.h * .18, 0, y.h * .62);
        for (const [item28, item29] of [[0, 0], [.4, .34], [.55, .34], [1, 0]]) {
          linearGradient.addColorStop(item28, `rgba(255,255,255,${item29})`);
        }
        drawing.fillStyle = linearGradient;
        drawing.fillRect(-1, y.h * .18, y.w + 2, y.h * .44);
        for (const item30 of [y.w / 2, 0, y.w]) {
          proportionsHelper29(drawing, z, proportionsHelper24([[item30, 0], [item30, y.h]]), {
            deep: 1.8,
            wide: .4,
            shade: seamColor
          });
          for (const item31 of [-.4, .4]) {
            proportionsHelper30(drawing, z, proportionsHelper24([[item30 + item31, 0], [item30 + item31, y.h]]), trim, {
              long: .3,
              gap: .14,
              wide: .08
            });
          }
        }
        for (const item32 of [-1, 1]) {
          for (let index16 = 0; index16 < 9; index16++) {
            const value4 = y.w / 2 + item32 * (27 - index16 * 1.1);
            const value5 = y.h - .6 - index16 * .5;
            featuresHelper46(drawing, z, value4, value5, value4 - item32 * (6 + index16 * 1.5), value5 - 2.5 - index16 * 1.1, .42, seamColor, -1.8);
          }
        }
        for (const item33 of [-1, 1]) {
          for (const [item34, item35] of [[8, 1.6], [15, 1.2]]) {
            proportionsHelper27(z, y, value6 => {
              value6.moveTo(y.w / 2 + item33 * item34, y.h);
              value6.quadraticCurveTo(y.w / 2 + item33 * (item34 + 5), y.h * .55, y.w / 2 + item33 * (item34 + 11), y.h * .2);
            }, .9, item35);
          }
        }
      }
    });
    const paintBand = (drawing, y, z) => {
      proportionsHelper1(drawing, y, color);
      drawing.fillStyle = trim;
      drawing.fillRect(-1, y.h * .44, y.w + 2, y.h * .12);
      for (let index16 = 0; index16 < 40; index16++) {
        const value4 = this.rnd.next() * y.w;
        featuresHelper46(drawing, z, value4, y.h * this.rnd.range(.1, .9), value4 + this.rnd.range(-3, 3), y.h * this.rnd.range(.2, .8), .16, seamColor, -1);
      }
      featuresHelper47(drawing, y, .2);
    };
    this.roll(value4 => rimHeight(value4) + 1.05 + .5 * Math.sin(value4), .85, .42, .95, paintBand, {
      rows: 4
    });
    this.roll(value4 => rimHeight(value4) + 1.05 - .5 * Math.sin(value4), .85, .42, 1.12, paintBand, {
      rows: 4
    });
    const tiePatch = this.atlas.rect(3.2, 13, 11, (x, y, z) => {
      proportionsHelper1(x, y, color);
      for (const item28 of [.5, y.w - .5]) {
        proportionsHelper30(x, z, proportionsHelper24([[item28, 0], [item28, y.h]]), trim, {
          long: .3,
          gap: .14,
          wide: .09
        });
      }
      for (let index16 = 0; index16 < 9; index16++) {
        featuresHelper46(x, z, y.w * this.rnd.next(), 0, y.w * this.rnd.next(), this.rnd.range(3, 8), .3, seamColor, -1.4);
      }
    });
    this.knot(rimHeight(Math.PI) + 1.05, color, 14, 1.5, {
      rect: tiePatch,
      fold: .3
    });
    const backY = rimHeight(Math.PI);
    const tailPath = this.k.fall([0, backY + .8, -this.rad(Math.PI, backY) - 1.1], [0, -.9, -.42], 8.5, this.n(5, 4), {
      g: .25,
      off: .6,
      body: true
    });
    const rows = tailPath.length - 1;
    const columns = this.n(9, 7);
    const section = featuresHelper44(1, 1, 2.6);
    const chain = this.k.chain("tail", [tailPath[0], tailPath[rows >> 1], tailPath[rows]], {
      stiff: 120,
      drag: 2.5,
      air: 2.4,
      radius: .6,
      limit: 1.3,
      wave: [0, .1, -1]
    });
    this.dye(color, .2, .55, .8, proportionsSettings2.satin);
    this.follow(featuresHelper43(this.g, tailPath, [[0, .3, -1]], columns, (x, y, z) => {
      section(y, z);
      const value4 = z[0];
      z[0] = value4 * proportionsHelper5(4.3, 3, x);
      z[1] = z[1] * .13 + .34 * Math.sin(value4 * 6.2) * proportionsHelper5(.4, 1, x) - .9 * value4 * value4;
    }, {
      skin: {
        rect: tiePatch,
        uv: (x, y, z) => {
          z[0] = 1.6 + 1.5 * Math.cos(y * hairValue1);
          z[1] = 13 * proportionsHelper5(.98, .3, x);
        }
      }
    }), chain, rows, columns);
  }
  bucket({
    color,
    color2: trim = shadeColor(color, .7)
  }) {
    const {
      g: mesh
    } = this;
    const rimHeight = headwearHeightByType.bucket;
    const seamColor = shadeColor(color, .6);
    const topY = this.peak + 1.35;
    const phase = featuresHelper57(this.def.id, 7);
    const baseRadius = value4 => this.rad(value4, rimHeight(value4)) + .62;
    const crease = (first, second) => .34 * proportionsHelper7(first, .9, .5) * proportionsHelper7(second, .42, .14) + .4 * proportionsHelper7(first, -2.3, .6) * proportionsHelper7(second, .36, .16) + .06 * Math.sin(first * 5 + phase + second * 6);
    const rows = this.n(9, 6);
    const width = 56;
    const height = 17;
    const wallEnd = .6;
    const lipEnd = .68;
    const rowFractions = Array.from({
      length: rows + 1
    }, (first, second) => {
      const ratio = second / rows;
      if (ratio < .62) {
        return ratio / .62 * wallEnd;
      }
      if (ratio < .78) {
        return proportionsHelper5(wallEnd, lipEnd, (ratio - .62) / .16);
      }
      return proportionsHelper5(lipEnd, 1, (ratio - .78) / .22);
    });
    this.dye(color, 0, .3, .9, proportionsSettings2.denim);
    const topRadius = value4 => baseRadius(value4) * .86 + .5;
    const crown = this.wrap(rows, this.n(34, 18), (x, y, z, w) => {
      const rowFraction = rowFractions[w];
      const value4 = baseRadius(y);
      const value5 = topRadius(y);
      const value6 = topY - .55 * hairHelper5(y) - .3;
      if (rowFraction <= wallEnd) {
        const ratio = rowFraction / wallEnd;
        z[0] = proportionsHelper5(value4, value5, ratio ** 1.3) + .3 * Math.sin(Math.PI * ratio) - crease(y, rowFraction);
        z[1] = proportionsHelper5(rimHeight(y) - .1, value6, ratio);
      } else if (rowFraction <= lipEnd) {
        const ratio2 = (rowFraction - wallEnd) / (lipEnd - wallEnd);
        z[0] = value5 + .2 * Math.sin(ratio2 * Math.PI) - .5 * ratio2 * ratio2;
        z[1] = value6 + .5 * ratio2;
      } else {
        const ratio3 = (rowFraction - lipEnd) / (1 - lipEnd);
        z[0] = (value5 - .5) * (1 - ratio3);
        z[1] = value6 + .5 - .35 * Math.sin(ratio3 * Math.PI) + .25 * ratio3;
      }
    }, {
      W: width,
      H: height,
      dens: 12,
      vs: rowFractions,
      paint: (drawing, y, z) => {
        proportionsHelper1(drawing, y, color);
        const apply3 = value9 => height * (1 - value9);
        const value4 = apply3(wallEnd + .035);
        drawing.fillStyle = trim;
        drawing.fillRect(-1, apply3(.235), width + 2, apply3(.05) - apply3(.235));
        proportionsHelper28(z, y, value9 => {
          value9.rect(-1, apply3(.235), width + 2, apply3(.05) - apply3(.235));
        }, 1.1, .05);
        for (const item28 of [.225, .06]) {
          proportionsHelper30(drawing, z, proportionsHelper24([[-1, apply3(item28)], [width + 1, apply3(item28)]]), shadeColor(trim, 1.5), {
            long: .36,
            gap: .18,
            wide: .1
          });
        }
        proportionsHelper29(drawing, z, proportionsHelper24([[-1, value4], [width + 1, value4]]), {
          deep: 2.2,
          wide: .42,
          shade: seamColor
        });
        for (const item29 of [-.55, .6]) {
          proportionsHelper30(drawing, z, proportionsHelper24([[-1, value4 + item29], [width + 1, value4 + item29]]), seamColor, {
            long: .36,
            gap: .16,
            wide: .1
          });
        }
        for (const item30 of [14, 42]) {
          proportionsHelper29(drawing, z, proportionsHelper24([[item30, value4], [item30, height]]), {
            deep: 1.4,
            wide: .3,
            shade: seamColor
          });
          for (const item31 of [-1, 1]) {
            const value5 = item30 + item31 * 2.2;
            const value6 = apply3(.44);
            drawing.strokeStyle = "#cfd6dc";
            drawing.lineWidth = .26;
            drawing.beginPath();
            drawing.arc(value5, value6, .42, 0, hairValue1);
            drawing.stroke();
            drawing.fillStyle = shadeColor(color, .3);
            drawing.beginPath();
            drawing.arc(value5, value6, .3, 0, hairValue1);
            drawing.fill();
            z.strokeStyle = proportionsHelper23(1.4);
            z.lineWidth = .28;
            z.beginPath();
            z.arc(value5, value6, .42, 0, hairValue1);
            z.stroke();
          }
        }
        const value7 = 41;
        const value8 = apply3(.26);
        const apply4 = value9 => {
          value9.moveTo(value7 + 2.1, value8);
          value9.arc(value7, value8, 2.1, 0, hairValue1);
        };
        drawing.fillStyle = featuresHelper40(.4);
        drawing.beginPath();
        drawing.arc(value7 + .12, value8 + .2, 2.16, 0, hairValue1);
        drawing.fill();
        drawing.fillStyle = "#fbf6ea";
        drawing.beginPath();
        apply4(drawing);
        drawing.fill();
        proportionsHelper28(z, y, apply4, 1.7, .05);
        drawing.strokeStyle = trim;
        drawing.lineWidth = .3;
        drawing.beginPath();
        drawing.arc(value7, value8, 1.82, 0, hairValue1);
        drawing.stroke();
        featuresHelper51(drawing, z, y, featuresHelper56(this.def.crew, value7, value8, 1.22), trim, 1, 1.3, value7, value8);
        for (const [item32, item33, item34] of [[36, .47, 5], [6, .4, 5.5], [48, .33, -4.6]]) {
          proportionsHelper27(z, y, value9 => {
            value9.moveTo(item32, apply3(item33));
            value9.quadraticCurveTo(item32 + item34 * .5, apply3(item33) + .9, item32 + item34, apply3(item33) + .3);
          }, 1.1, -2.2);
        }
        const linearGradient = drawing.createLinearGradient(0, height, 0, height - 1.6);
        linearGradient.addColorStop(0, featuresHelper40(.5));
        linearGradient.addColorStop(1, featuresHelper40(0));
        drawing.fillStyle = linearGradient;
        drawing.fillRect(-1, height - 1.6, width + 2, 1.7);
      }
    });
    mesh.tint(crown, (first, second) => proportionsHelper5(.86, 1.04, proportionsHelper6(14, 23, second)));
    const frontWeight = value4 => proportionsHelper6(.36, .84, Math.cos(value4 + .12));
    const brimRange = mesh.begin();
    const topRows = this.n(3, 2);
    const bottomRows = this.n(2, 1);
    const halfThickness = .2;
    const profile = [];
    for (let index16 = 0; index16 <= topRows; index16++) {
      profile.push([index16 / topRows, halfThickness, index16 / topRows * 5]);
    }
    profile.push([1.03, 0, 5.4], [1, -halfThickness, 5.8]);
    for (let index17 = 1; index17 <= bottomRows; index17++) {
      profile.push([1 - index17 / bottomRows, -halfThickness, 5.8 + index17 / bottomRows * 2.4]);
    }
    const brimTextureHeight = 8.4;
    this.dye(color, 0, .3, .9, proportionsSettings2.denim);
    this.wrap(profile.length - 1, this.n(36, 20), (x, y, z, w) => {
      const [value4, value5] = profile[w];
      const value6 = 5.1 + .5 * Math.cos(y * 2) - .3 * Math.cos(y);
      const value7 = .42 * Math.sin(y * 3 + phase) + .24 * Math.sin(y * 5 + 2);
      const value8 = frontWeight(y);
      const value9 = 1 - (1 - Math.min(1, value4 * 1.5)) ** 2;
      const value10 = proportionsHelper5(1, .3, value8);
      z[0] = baseRadius(y) - .12 + proportionsHelper5(value4 * value6, 1.5 * value9 + .5 * value4, value8) - value5 * value8;
      z[1] = rimHeight(y) + .3 + proportionsHelper5(-3.1 * value4 + .85 * value4 * value4, 4.7 * value4 ** 1.35, value8) + value7 * value4 * value4 * value10 + value5 * value10;
    }, {
      flip: true,
      W: width,
      H: brimTextureHeight,
      dens: 12,
      vs: profile.map(item28 => 1 - item28[2] / brimTextureHeight),
      paint: (drawing, y, drawing2) => {
        proportionsHelper1(drawing, y, color);
        for (let index18 = 0; index18 < 5; index18++) {
          proportionsHelper30(drawing, drawing2, proportionsHelper24([[-1, .75 + index18 * .86], [width + 1, .75 + index18 * .86]]), seamColor, {
            long: .36,
            gap: .16,
            wide: .1,
            pull: 1
          });
        }
        drawing.fillStyle = trim;
        drawing.fillRect(-1, 4.65, width + 2, 1.35);
        drawing2.fillStyle = proportionsHelper23(.9);
        drawing2.fillRect(-1, 4.65, width + 2, 1.35);
        drawing.fillStyle = featuresHelper40(.4);
        drawing.fillRect(-1, 4.57, width + 2, .1);
        drawing.fillStyle = shadeColor(trim, .94);
        drawing.fillRect(-1, 5.9, width + 2, 3);
        for (let index19 = 0; index19 < 3; index19++) {
          proportionsHelper30(drawing, drawing2, proportionsHelper24([[-1, 6.35 + index19 * .6], [width + 1, 6.35 + index19 * .6]]), shadeColor(trim, 1.45), {
            long: .4,
            gap: .24,
            wide: .09
          });
        }
        for (const [item28, item29, item30] of [[0, 1.3, .5], [brimTextureHeight, 7.2, .6]]) {
          const linearGradient = drawing.createLinearGradient(0, item28, 0, item29);
          linearGradient.addColorStop(0, featuresHelper40(item30));
          linearGradient.addColorStop(1, featuresHelper40(0));
          drawing.fillStyle = linearGradient;
          drawing.fillRect(-1, Math.min(item28, item29), width + 2, Math.abs(item28 - item29));
        }
      }
    });
    this.touch.push({
      y: rimHeight,
      way: -1,
      reach: 1.6,
      k: .6
    });
    this.k.bounce("brim", mesh.end(brimRange), [0, 14, 0], {
      stiff: 520,
      damp: 6,
      most: .018
    }, (x, y, z) => proportionsHelper6(.2, 2.6, rimHeight(skeletonHelper14(x, z)) + .35 - y));
  }
  eyes(byType) {
    const {
      g: mesh,
      H: head
    } = this;
    const raisedGoggles = byType.goggles_up;
    const item28 = raisedGoggles ?? byType.goggles ?? byType.shades ?? byType.glasses ?? byType.round_glasses;
    if (!item28) {
      return;
    }
    const style = raisedGoggles ?? byType.goggles ? "goggles" : byType.shades ? "shades" : byType.glasses ? "glasses" : "round";
    const isGoggles = style === "goggles";
    const isRound = style === "round";
    const isShades = style === "shades";
    const rimSteps = this.n(15, 11);
    const sectionSteps = this.n(3, 4);
    if (isGoggles) {
      this.strapped(item28, !!raisedGoggles);
    }
    const centerY = raisedGoggles ? headwearHeightByType.goggles_up(0) + .15 : head.eye.y - (isShades ? .35 : .12);
    const centerX = isGoggles ? Math.max(3.1, head.eye.x - .05) : head.eye.x + (isRound ? .05 : .1);
    const cheekClearance = isRound ? Math.max(...[3.35, 3.7, 4.05].map(item35 => head.z(centerX + 2.5 * Math.cos(item35), centerY + 2.42 * Math.sin(item35)))) - .95 : 0;
    let baseZ = raisedGoggles ? this.rad(.3, centerY) + .35 : Math.max(head.z(centerX, head.eye.y), head.z(1.2, head.eye.y) - .6, cheekClearance) + (isGoggles ? .75 : .9);
    const curvature = isGoggles ? .055 : isShades ? .036 : .026;
    const lensDepth = (first, second) => baseZ + .25 - curvature * first * first - (raisedGoggles ? (second - centerY) * .42 : (second - centerY) * -.03);
    const shape = isRound ? [2.5, 2.42, 2] : isGoggles ? [2.8, 2.05, 2.5] : isShades ? [2.95, 2.25, 2.9] : [2.75, 1.95, 3.6];
    if (!raisedGoggles) {
      for (let index16 = 0, index17 = new Float64Array(skeletonTable7.length * 3); index16 < 30; index16++) {
        const items = [centerX - 1.2 + index16 % 5 * .9, centerY - shape[1] - 2.2 + Math.floor(index16 / 5) * .8, 0];
        items[2] = head.z(items[0], items[1]);
        sampleFacialExpressionDeltas(head, ...items, index17);
        for (const [item29, item30] of hairTable1) {
          for (let index18 = 0; index18 < 3; index18++) {
            items[index18] += index17[item29 + index18] * item30;
          }
        }
        if ((Math.abs(items[0] - centerX) / shape[0]) ** shape[2] + (Math.abs(items[1] - centerY) / shape[1]) ** shape[2] < 1.2) {
          baseZ += Math.max(0, items[2] + .15 - lensDepth(items[0], items[1]));
        }
      }
    }
    const rimOffset = value15 => {
      const cosine = Math.cos(value15);
      const sine = Math.sin(value15);
      const value16 = shape[2];
      const value17 = Math.pow(Math.abs(cosine) ** value16 + Math.abs(sine) ** value16, -1 / value16);
      const value18 = cosine * value17 * shape[0];
      const value19 = sine * value17 * shape[1];
      if (isRound) {
        return [value18, value19];
      }
      if (isShades) {
        return [value18 * (1 + .055 * value19), value19 + .13 * value18 + .05 * value18 * Math.max(0, value19)];
      }
      return [value18 * (1 + (isGoggles ? 0 : .035) * value19), value19 + (isGoggles ? -.04 : .03) * value18];
    };
    const frameColor = isGoggles ? item28.color2 ?? shadeColor(item28.color, .7) : item28.color;
    const lensColor = isGoggles ? item28.color : item28.color2 ?? (isShades ? "#14121f" : "#dff3ff");
    const tinted = !isShades && !isGoggles && !!item28.color2 && colorBrightness(lensColor) < .86;
    const rimWidth = isRound ? .17 : isGoggles ? .36 : isShades ? .44 : .38;
    const rimDepth = isRound ? .2 : isGoggles ? .5 : .34;
    const material = isRound ? proportionsSettings2.metal : proportionsSettings2.plain;
    const dyeFrame = () => this.dye(frameColor, isRound ? .9 : isGoggles ? .25 : .4, isRound ? .85 : .6, isRound ? .45 : .6, material);
    for (const item31 of [1, -1]) {
      const apply3 = (x, y, z = 0) => [item31 * (centerX + x), centerY + y, lensDepth(centerX + x, centerY + y) + z];
      const items2 = Array.from({
        length: rimSteps
      }, (first, second) => rimOffset(second / rimSteps * hairValue1));
      const items3 = items2.map(([item35, item36]) => apply3(item35, item36));
      const callback = featuresHelper44(1, 1, isRound ? 2 : 3.4);
      if (isGoggles) {
        this.cup(items3, items2, apply3, frameColor, raisedGoggles ? .16 : .3, centerX);
      }
      dyeFrame();
      const value4 = featuresHelper43(mesh, items3, [[0, 0, 1]], sectionSteps + (isRound ? 0 : 2), (x, y, z) => {
        callback(y, z);
        const value15 = 1 + (isRound || isGoggles ? 0 : .42) * Math.max(0, Math.sin(x * hairValue1)) ** .7;
        z[0] *= rimWidth * value15;
        z[1] *= rimDepth;
      }, {
        closed: true
      });
      if (!isRound) {
        mesh.tint(value4, (x, y, z, w) => proportionsHelper5(.8, 1.08, proportionsHelper6(-.5, .75, mesh.nrm[w * 3 + 1] * .7 + mesh.nrm[w * 3 + 2] * .5)));
      }
      this.pane(item31, items2, apply3, isShades && colorBrightness(lensColor) > .6 ? shadeColor(frameColor, .62) : lensColor, isGoggles ? .86 : isShades ? .95 : tinted ? .52 : .07, isShades ? "#150d24" : tinted ? shadeColor(lensColor, .55) : null);
      if (isGoggles) {
        continue;
      }
      const [value5, value6] = rimOffset(isRound ? .2 : .52);
      const value7 = apply3(value5, value6);
      const value8 = 12.55;
      const apply4 = (first, second) => this.side(first, second) + .2;
      const value9 = isShades ? .5 : isRound ? .13 : .4;
      const value10 = isRound ? .13 : .17;
      const items4 = [item31 * Math.max(Math.abs(value7[0]) + .35, apply4(centerY, 5.2) + .15), value7[1] + .05, value7[2] - 1];
      dyeFrame();
      if (isRound) {
        mesh.sweep([apply3(value5 - .1, value6, 0), apply3(value5 + .3, value6, -.05), items4], () => [.15, .15], sectionSteps, {
          up: [0, 1, 0]
        });
        this.dye("#e9edf0", .9, .85, .3, proportionsSettings2.metal);
        mesh.sweep([featuresHelper21(items4, [0, -.3, .1]), featuresHelper21(items4, [0, .3, .1])], () => [.2, .2], this.n(5, 5), {
          up: [0, 0, 1],
          round: true
        });
      } else {
        featuresHelper43(mesh, [apply3(value5 - .35, value6, .02), apply3(value5 + .32, value6, -.02), items4], [[0, 1, 0]], sectionSteps + 2, (x, y, z) => {
          callback(y, z);
          z[0] *= proportionsHelper5(rimDepth, value10, x);
          z[1] *= proportionsHelper5(.62, value9, x);
        });
        this.dye("#e9edf0", .9, .85, 0, proportionsSettings2.metal);
        for (const item32 of [-.24, .12]) {
          mesh.disc(apply3(value5 + item32 - .1, value6, rimDepth + .045), featuresHelper17([item31 * .12, 0, 1]), .12, .12, this.n(5, 5));
        }
      }
      dyeFrame();
      const value11 = skeletonHelper8([items4, [item31 * apply4(proportionsHelper5(value7[1], value8, .4), 3.2), proportionsHelper5(value7[1], value8, .4), 3.2], [item31 * (apply4(value8, .4) + .05), value8, .2], [item31 * (apply4(value8 - .4, -1.8) + .12), value8 - .35, -1.8], [item31 * apply4(10.4, -3.2), 10.3, -3.1]], this.n(6, 5));
      featuresHelper43(mesh, value11, [[0, 1, 0]], sectionSteps, (x, y, z) => {
        callback(y, z);
        z[0] *= value10;
        z[1] *= isRound ? value9 : proportionsHelper5(value9, .26, proportionsHelper6(0, .75, x)) * proportionsHelper5(1, 1.35, proportionsHelper6(.8, 1, x));
      });
      if (isRound) {
        mesh.sweep([apply3(-2.2, .35), apply3(-2.45, -.1, -.7), [item31 * 1.02, centerY - .5, head.z(1.02, centerY - .5) + .35]], () => [.075, .075], 4, {
          up: [0, 1, 0]
        });
        this.dye("#f0dccb", .4, .8, .35, proportionsSettings2.rubber);
        const value12 = centerY - .5;
        const apply5 = value15 => head.z(1, value15) + .16;
        mesh.sweep([[item31 * 1.05, value12 + .42, apply5(value12 + .42)], [item31 * 1.12, value12 - .42, apply5(value12 - .42)]], () => [.26, .13], this.n(4, 4), {
          up: featuresHelper17([-item31 * .6, 0, 1]),
          round: true
        });
      }
    }
    dyeFrame();
    const bridgeOffset = rimOffset(Math.PI - (isRound ? .18 : .42));
    const bridgeX = centerX + bridgeOffset[0];
    const bridgeY = centerY + bridgeOffset[1];
    if (isGoggles) {
      this.dye(frameColor, .25, .6, .6, proportionsSettings2.plain);
      const [value13] = rimOffset(Math.PI);
      const value14 = skeletonHelper8([[centerX + value13 + .1, centerY + .1, lensDepth(centerX + value13, centerY)], [.35, centerY + .42, lensDepth(0, centerY) + .12], [-.35, centerY + .42, lensDepth(0, centerY) + .12], [-(centerX + value13 + .1), centerY + .1, lensDepth(centerX + value13, centerY)]], this.n(6, 5));
      featuresHelper43(mesh, value14, [[0, 0, 1]], sectionSteps, (x, y, z) => {
        const value15 = .3 + .1 * Math.abs(x * 2 - 1) + .05 * Math.sin(x * 40);
        z[0] = Math.cos(y * hairValue1) * value15;
        z[1] = Math.sin(y * hairValue1) * .2;
      });
      return;
    }
    const archHeight = isRound ? .45 : .3;
    const bridgePath = skeletonHelper8([[bridgeX - .05, bridgeY, lensDepth(bridgeX, bridgeY)], [bridgeX * .45, bridgeY + archHeight, lensDepth(0, bridgeY) + .12], [-bridgeX * .45, bridgeY + archHeight, lensDepth(0, bridgeY) + .12], [-bridgeX + .05, bridgeY, lensDepth(bridgeX, bridgeY)]], this.n(5, 4));
    const bridgeSection = featuresHelper44(1, 1, isRound ? 2 : 3);
    featuresHelper43(mesh, bridgePath, [[0, 0, 1]], sectionSteps, (x, y, z) => {
      bridgeSection(y, z);
      z[0] *= isRound ? .15 : rimWidth * .95;
      z[1] *= isRound ? .15 : rimDepth * .9;
    });
    if (item28.kind === "taped") {
      this.dye("#fbf7ee", 0, .3, .5, proportionsSettings2.tape);
      for (const [item33, item34] of [[-.24, 1], [.05, 1.1], [.32, .96]]) {
        mesh.sweep([[item33 - .2, bridgeY + archHeight * .84 + item33 * .1, lensDepth(0, bridgeY) + .1], [item33 + .2, bridgeY + archHeight * .84 - item33 * .12, lensDepth(0, bridgeY) + .1]], () => [.32 * item34, .32 * item34], this.n(6, 5), {
          up: [0, 1, 0]
        });
      }
    }
  }
  cup(rim, outline, project, color, clearance, centerX) {
    const {
      g: mesh,
      H: head
    } = this;
    const side = Math.sign(rim[0][0]);
    const columns = rim.length;
    const rows = this.n(3, 2);
    this.dye(shadeColor(color, .62), .05, .35, .7, proportionsSettings2.rubber);
    const innerRim = rim.map((item28, index16) => {
      const value4 = project(outline[index16][0] * .9, outline[index16][1] * .86);
      let result2 = item28[2];
      for (let index17 = 0; index17 < 6; index17++) {
        result2 -= (head.cran(value4[0], value4[1], result2) - clearance) * .8;
      }
      return [value4[0], value4[1], Math.min(result2, item28[2] - .3)];
    });
    const gasket = mesh.grid(rows, columns, (x, y, z) => {
      const value4 = side > 0 ? y % columns : (columns - y) % columns;
      const ratio = x / rows;
      const value5 = innerRim[value4];
      const value6 = rim[value4];
      const value7 = 1 + .05 * Math.sin(ratio * Math.PI * 3);
      for (let index16 = 0; index16 < 3; index16++) {
        z[index16] = proportionsHelper5(value5[index16], value6[index16], ratio);
      }
      z[0] = (z[0] - side * centerX) * value7 + side * centerX;
    });
    mesh.gridNormals(gasket, rows, columns, true);
    this.dye(color, .1, .5, .7, proportionsSettings2.rubber);
    const [outerX, tabY] = [Math.max(...outline.map(item28 => item28[0])), 0];
    featuresHelper43(mesh, [project(outerX - .1, tabY, -.1), project(outerX + .55, tabY, -.35), project(outerX + .95, tabY, -.8)], [[0, 1, 0]], 6, (x, y, z) => {
      featuresHelper44(.22, .62, 4)(y, z);
    });
  }
  pane(side, outline, project, color, opacity, topColor) {
    const lens = this.lens;
    const count = outline.length;
    const baseTint = new Color(color);
    const upperTint = new Color(topColor ?? color);
    const white = new Color("#ffffff");
    const centerIndex = lens.p.length / 3;
    const top = Math.max(...outline.map(item45 => item45[1]));
    const bottom = Math.min(...outline.map(item45 => item45[1]));
    const strongTint = opacity > .5;
    const addVertex = (value17, value18, value19, color2, value20, value21 = 1) => {
      lens.p.push(...project(value17, value18, value19));
      lens.c.push(color2.r * value21, color2.g * value21, color2.b * value21, Math.min(1, value20));
    };
    const addTriangle = (x, y, z) => {
      if (side > 0) {
        lens.i.push(x, y, z);
      } else {
        lens.i.push(x, z, y);
      }
    };
    const addPaneVertex = (x, y, z) => {
      const ratio5 = (y - bottom) / (top - bottom);
      if (topColor) {
        const value17 = upperTint.clone().lerp(baseTint, (1 - ratio5) ** 1.2);
        addVertex(x, y, z, value17, opacity);
      } else {
        addVertex(x, y, z, baseTint, opacity * proportionsHelper5(.72, 1.3, ratio5), proportionsHelper5(1.2, .5, ratio5));
      }
    };
    addPaneVertex(0, (top + bottom) * .5, .14);
    for (const [item28, item29] of outline) {
      addPaneVertex(item28 * .96, item29 * .96, 0);
    }
    for (let index16 = 0; index16 < count; index16++) {
      addTriangle(centerIndex, centerIndex + 1 + index16, centerIndex + 1 + (index16 + 1) % count);
    }
    if (!strongTint) {
      for (const [item30, item31, item32, item33] of [[2.42, .62, .86, .66], [1.52, .13, .85, .71]]) {
        const ratio = lens.p.length / 3;
        for (let index17 = 0; index17 <= 7; index17++) {
          const value4 = index17 / 7 * 2 - 1;
          const value5 = item30 + value4 * item31;
          const value6 = side < 0 ? value5 : Math.PI - value5;
          const value7 = item31 < .3 ? 1 : Math.sqrt(1 - value4 * value4 * .97);
          let result2 = 9;
          for (let index18 = 0; index18 < count; index18++) {
            const value8 = outline[index18];
            const value9 = outline[(index18 + 1) % count];
            const value10 = value8[0] * value9[1] - value8[1] * value9[0];
            const value11 = Math.cos(value6) * (value9[1] - value8[1]) - Math.sin(value6) * (value9[0] - value8[0]);
            const ratio2 = value10 / value11;
            if (ratio2 > 0 && Number.isFinite(ratio2)) {
              const value12 = Math.cos(value6) * ratio2 - value8[0];
              const value13 = Math.sin(value6) * ratio2 - value8[1];
              const value14 = value9[0] - value8[0];
              const value15 = value9[1] - value8[1];
              const ratio3 = (value12 * value14 + value13 * value15) / (value14 * value14 + value15 * value15);
              if (ratio3 >= -.001 && ratio3 <= 1.001) {
                result2 = Math.min(result2, ratio2);
              }
            }
          }
          for (const item34 of [item32, proportionsHelper5(item32, item33, value7)]) {
            addVertex(Math.cos(value6) * result2 * item34, Math.sin(value6) * result2 * item34, .2, white, .78);
          }
        }
        for (let index19 = 0; index19 < 7; index19++) {
          const value16 = ratio + index19 * 2;
          for (const [item35, item36, item37] of [[value16, value16 + 1, value16 + 3], [value16, value16 + 3, value16 + 2]]) {
            lens.i.push(item35, item36, item37);
          }
        }
      }
      return;
    }
    const inset = outline.map(([item45, item46]) => [item45 * .86, item46 * .84]);
    const reflectionAxis = [.86, -.5];
    for (const [item38, item39, item40] of topColor ? [[-1.7, -.7, .92], [-.44, -.22, .92]] : [[-1.95, -1.05, .7], [-.8, -.58, .56]]) {
      let values2 = inset;
      for (const [item41, item42] of [[1, item38], [-1, -item39]]) {
        values2 = values2.flatMap((first, second) => {
          const value17 = values2[(second + 1) % values2.length];
          const apply3 = value20 => item41 * (value20[0] * side * reflectionAxis[0] + value20[1] * reflectionAxis[1]) - item42;
          const value18 = apply3(first);
          const value19 = apply3(value17);
          const items = value18 >= 0 ? [first] : [];
          if (value18 * value19 < 0) {
            const ratio5 = value18 / (value18 - value19);
            items.push([proportionsHelper5(first[0], value17[0], ratio5), proportionsHelper5(first[1], value17[1], ratio5)]);
          }
          return items;
        });
      }
      if (values2.length < 3) {
        continue;
      }
      const ratio4 = lens.p.length / 3;
      for (const [item43, item44] of values2) {
        addVertex(item43, item44, .2, white, item40 * proportionsHelper5(topColor ? 0 : .12, 1, proportionsHelper6(-top * .7, top * .8, item44)));
      }
      for (let index20 = 1; index20 + 1 < values2.length; index20++) {
        addTriangle(ratio4, ratio4 + index20, ratio4 + index20 + 1);
      }
    }
  }
  strapped(item28, raised) {
    const {
      g: mesh
    } = this;
    const strapColor = item28.color2 ?? shadeColor(item28.color, .6);
    const bandHeight = raised ? headwearHeightByType.goggles_up : headwearHeightByType.goggles;
    const startAngle = raised ? .66 : .72;
    for (const item29 of [1, -1]) {
      this.dye(strapColor, .05, .4, .75, proportionsSettings2.rubber);
      const apply3 = value7 => bandHeight(value7) + item29 * proportionsHelper5(.32, 1.15, proportionsHelper6(1.3, 2.7, Math.abs(Math.abs(value7) > Math.PI ? hairValue1 - Math.abs(value7) : value7)));
      const value4 = .42;
      this.roll(apply3, value4, .1, .42, (drawing, y, drawing2) => {
        proportionsHelper1(drawing, y, strapColor);
        drawing.fillStyle = item28.color;
        drawing.fillRect(-1, y.h * .4, y.w + 2, y.h * .2);
        drawing2.fillStyle = proportionsHelper23(-.8);
        drawing2.fillRect(-1, y.h * .36, y.w + 2, y.h * .28);
        featuresHelper47(drawing, y, .2, .2, .4);
      }, {
        rows: 2,
        cols: this.n(20, 12),
        arc: [startAngle, hairValue1 - startAngle],
        p: 4,
        W: 44
      });
      this.touch.push({
        y: value7 => apply3(value7) - value4,
        way: -1,
        reach: .6,
        k: .4
      });
    }
    this.dye(colorBrightness(strapColor) > .5 ? shadeColor(item28.color, .85) : shadeColor(strapColor, 1.6), .25, .6, .6, proportionsSettings2.plain);
    for (const item30 of [1.28, -1.28]) {
      const value5 = bandHeight(item30);
      const value6 = this.rad(item30, value5) + .5;
      const items = [Math.cos(item30), 0, -Math.sin(item30)];
      const items2 = [Math.sin(item30) * value6, value5, Math.cos(item30) * value6 - .8];
      featuresHelper43(mesh, [featuresHelper21(items2, items, -.42), featuresHelper21(items2, items, .42)], [[0, 1, 0]], 6, (x, y, z) => {
        featuresHelper44(.2, .95, 4)(y, z);
      });
    }
  }
  mask(item28) {
    const {
      g: mesh,
      H: head
    } = this;
    const columns = this.n(24, 16);
    const rows = this.n(10, 8);
    const center = [0, 5.6, .4];
    const panelColor = item28.color2 ?? shadeColor(item28.color, .7);
    const seamColor = shadeColor(item28.color, .52);
    const foldColor = shadeColor(panelColor, .55);
    const upperEdge = value5 => proportionsHelper5(9.9, 8.3, proportionsHelper6(.12, .5, value5)) + proportionsHelper5(0, 1.6, proportionsHelper6(.6, 1.35, value5));
    const lowerEdge = value5 => proportionsHelper5(-1.6, 1.3, proportionsHelper6(.45, 1.3, value5));
    const sampleRay = (x, y, z) => {
      const value5 = (y / columns - .5) * 3.3;
      const value6 = proportionsHelper5(-1.25, .62, x / rows);
      const cosine = Math.cos(value6);
      z[0] = 0;
      z[1] = center[1];
      z[2] = center[2];
      z[3] = Math.sin(value5) * cosine;
      z[4] = Math.sin(value6);
      z[5] = Math.cos(value5) * cosine;
    };
    const skullRadii = proportionsHelper12(head.skull, rows * 2, columns * 2, (x, y, z) => sampleRay(x / 2, y / 2, z), 8, 15, .01);
    const radii = new Float32Array((rows + 1) * (columns + 1));
    const ray = new Float64Array(6);
    const stride = columns + 1;
    for (let index16 = 0; index16 <= rows; index16++) {
      for (let index17 = 0; index17 <= columns; index17++) {
        for (let index18 = -1; index18 < 2; index18++) {
          for (let index19 = -1; index19 < 2; index19++) {
            radii[index16 * stride + index17] = Math.max(radii[index16 * stride + index17], skullRadii[proportionsHelper3(index16 * 2 + index18, 0, rows * 2) * (columns * 2 + 1) + proportionsHelper3(index17 * 2 + index19, 0, columns * 2)]);
          }
        }
      }
    }
    const noseVector = [0, head.nose[0] - center[1], head.z(0, head.nose[0]) - center[2]];
    const noseRadius = Math.hypot(...noseVector);
    for (let index20 = 0; index20 <= rows; index20++) {
      for (let index21 = 0; index21 <= columns; index21++) {
        sampleRay(index20, index21, ray);
        radii[index20 * stride + index21] = Math.max(radii[index20 * stride + index21], noseRadius + .3 - 20 * (1 - (ray[4] * noseVector[1] + ray[5] * noseVector[2]) / noseRadius));
      }
    }
    for (let index22 = 0; index22 < 3; index22++) {
      for (let index23 = 1; index23 < rows; index23++) {
        for (let index24 = 1; index24 < columns; index24++) {
          const value4 = index23 * stride + index24;
          radii[value4] = Math.max(radii[value4], (radii[value4 - 1] + radii[value4 + 1] + radii[value4 - stride] + radii[value4 + stride]) / 4);
        }
      }
    }
    const patch = this.atlas.rect(28, 13, 15, (drawing, y, drawing2) => {
      const ratio = y.w / 2;
      const apply4 = value5 => value6 => {
        value6.moveTo(ratio + value5 * 4.6, -.5);
        value6.bezierCurveTo(ratio + value5 * 3.4, 3.2, ratio + value5 * 3.4, 8, ratio + value5 * 5.6, y.h + .5);
      };
      proportionsHelper1(drawing, y, panelColor);
      drawing.fillStyle = item28.color;
      for (const item33 of [-1, 1]) {
        drawing.beginPath();
        apply4(item33)(drawing);
        drawing.lineTo(ratio + item33 * 15, y.h + 1);
        drawing.lineTo(ratio + item33 * 15, -1);
        drawing.fill();
      }
      for (const item34 of [-1, 1]) {
        proportionsHelper29(drawing, drawing2, apply4(item34), {
          deep: 2,
          wide: .34,
          shade: seamColor
        });
        drawing.save();
        drawing.translate(item34 * .42, 0);
        drawing2.save();
        drawing2.translate(item34 * .42, 0);
        proportionsHelper30(drawing, drawing2, apply4(item34), seamColor, {
          long: .32,
          gap: .14,
          wide: .09
        });
        drawing.restore();
        drawing2.restore();
      }
      for (const [item35, item36] of [[4.4, .7], [6.6, .9], [8.8, .6]]) {
        const apply5 = value5 => {
          value5.moveTo(ratio - 4, item35 - item36);
          value5.quadraticCurveTo(ratio, item35 + item36, ratio + 4, item35 - item36);
        };
        proportionsHelper27(drawing2, y, apply5, .7, 1.7);
        drawing.save();
        drawing.translate(0, .26);
        proportionsHelper29(drawing, drawing2, apply5, {
          deep: 1.2,
          wide: .2,
          shade: foldColor
        });
        drawing.restore();
      }
      proportionsHelper29(drawing, drawing2, proportionsHelper24([[ratio, 0], [ratio, y.h]]), {
        deep: 2.2,
        wide: .36,
        shade: foldColor
      });
      for (const item37 of [-1, 1]) {
        for (const [item38, item39] of [[6.4, 6.3], [7.4, 5.9], [6.9, 7.3], [7.9, 6.9], [8.6, 6.2]]) {
          drawing.fillStyle = seamColor;
          drawing.beginPath();
          drawing.arc(ratio + item37 * item38, item39, .25, 0, hairValue1);
          drawing.fill();
          drawing2.fillStyle = proportionsHelper23(-2);
          drawing2.beginPath();
          drawing2.arc(ratio + item37 * item38, item39, .25, 0, hairValue1);
          drawing2.fill();
        }
      }
      const linearGradient = drawing.createLinearGradient(0, y.h, 0, y.h - 3.4);
      linearGradient.addColorStop(0, featuresHelper40(.4));
      linearGradient.addColorStop(1, featuresHelper40(0));
      drawing.fillStyle = linearGradient;
      drawing.fillRect(-1, y.h - 3.4, y.w + 2, 4);
    });
    this.dye(item28.color, .06, .4, .7);
    const panel = mesh.grid(rows, columns, (x, y, z) => {
      sampleRay(x, y, ray);
      const value5 = Math.abs((y / columns - .5) * 3.3);
      const value6 = radii[x * stride + y] + .36 + .42 * proportionsHelper7(value5, 0, .09) * proportionsHelper6(.02, .2, 1 - x / rows);
      z[0] = ray[0] + ray[3] * value6;
      z[1] = ray[1] + ray[4] * value6;
      z[2] = ray[2] + ray[5] * value6;
    });
    mesh.gridNormals(panel, rows, columns, false);
    mesh.map(panel, patch, (item33, index25, item34, item35, item36) => {
      item36[0] = proportionsHelper3(14 + skeletonHelper14(index25, item35) * 8.4, .05, 27.95);
      item36[1] = proportionsHelper3(item34 + 2, .05, 12.95);
    });
    const boundary = mesh.clip(panel, (x, y, z) => {
      const value5 = Math.abs(skeletonHelper14(x, z));
      return Math.max(y - upperEdge(value5), lowerEdge(value5) - y, (value5 - 1.42) * 7);
    });
    mesh.rim(boundary, .42, 0, .6);
    const edgePoint = value5 => {
      const value52 = value5;
      const value6 = upperEdge(Math.abs(value5));
      let result2 = 9;
      for (let index25 = 0; index25 < 8; index25++) {
        result2 -= head.skull(Math.sin(value52) * result2, value6, center[2] + Math.cos(value52) * result2) * .85;
      }
      return [Math.sin(value52) * (result2 + .5), value6 - .12, center[2] + Math.cos(value52) * (result2 + .5)];
    };
    this.dye(seamColor, 0, .3, .45);
    const edgeSteps = this.n(14, 8);
    const edgePath = Array.from({
      length: edgeSteps + 1
    }, (first, second) => edgePoint(proportionsHelper5(-1.36, 1.36, second / edgeSteps)));
    mesh.sweep(edgePath, () => [.17, .24], 5, {
      ups: edgePath.map(item33 => featuresHelper17([item33[0], 0, item33[2]]))
    });
    this.dye(shadeColor(panelColor, .82), .05, .4, .3);
    const noseSteps = this.n(7, 5);
    const nosePath = Array.from({
      length: noseSteps + 1
    }, (first, second) => featuresHelper21(edgePoint(proportionsHelper5(-.34, .34, second / noseSteps)), [0, -.66, -.06]));
    mesh.sweep(nosePath, value5 => [.3 * Math.sqrt(Math.max(.05, 1 - (value5 * 2 - 1) ** 4)), .16], 5, {
      ups: nosePath.map(item33 => featuresHelper17([item33[0], .2, item33[2]])),
      round: true
    });
    this.dye(shadeColor(panelColor, 1.25), 0, .3, .45);
    for (const item29 of [1, -1]) {
      const apply3 = (first, second) => item29 * (this.side(first, second) + .12);
      for (const [item30, item31, item32] of [[9.7, 12.2, 12.9], [3, 5.6, 7.2]]) {
        mesh.sweep(skeletonHelper8([[apply3(item30, 2.2) + item29 * .2, item30, 2], [apply3(item31, .4), item31, .3], [apply3(item32, -1.6) + item29 * .25, item32, -1.6], [apply3(10, -3), item32 > 10 ? 11 : 8.6, -2.9]], this.n(5, 4)), () => [.13, .13], 5, {
          up: [0, 1, 0]
        });
      }
    }
  }
  phones(item28, hatSpan) {
    const {
      g: mesh
    } = this;
    const trim = item28.color2 ?? shadeColor(item28.color, .6);
    const archSteps = this.n(13, 9);
    const archZ = -1.5;
    const metal = "#c9d1dc";
    const seamColor = shadeColor(trim, .45);
    const samples = 13;
    const requiredRadii = new Float32Array(samples).fill(0);
    const cupSteps = this.n(11, 9);
    const sectionSteps = this.n(4, 5);
    if (hatSpan) {
      for (let index16 = hatSpan[0]; index16 < hatSpan[1]; index16++) {
        const value4 = mesh.pos[index16 * 3];
        const value5 = mesh.pos[index16 * 3 + 1] - 11.4;
        if (value5 < 0 || Math.abs(mesh.pos[index16 * 3 + 2] - archZ) > 1.5) {
          continue;
        }
        const rounded = Math.round(Math.atan2(value5, value4) / Math.PI * (samples - 1));
        requiredRadii[rounded] = Math.max(requiredRadii[rounded], Math.hypot(value4, value5));
      }
    }
    for (let index17 = 0; index17 < samples; index17++) {
      const value6 = index17 / (samples - 1) * Math.PI;
      const cosine = Math.cos(value6);
      const sine = Math.sin(value6);
      let result2 = 9;
      for (let index18 = 0; index18 < 7; index18++) {
        result2 -= this.H.cran(cosine * result2, 11.4 + sine * result2, archZ) * .9;
      }
      requiredRadii[index17] = Math.max(requiredRadii[index17], result2 + (hatSpan ? .2 : .95));
    }
    const halfWidth = this.rad(Math.PI / 2, 12.4) + 1.35;
    let archHeight = requiredRadii[samples >> 1] + .35;
    let exponent = 2;
    const radiusAt = value14 => Math.pow((Math.abs(Math.cos(value14)) / halfWidth) ** exponent + (Math.abs(Math.sin(value14)) / archHeight) ** exponent, -1 / exponent);
    for (let index19 = 0; index19 < 14 && requiredRadii.some((item31, index20) => index20 > 1 && index20 < samples - 2 && radiusAt(index20 / (samples - 1) * Math.PI) < item31 + .25); index19++) {
      exponent += .1;
      archHeight += .05;
    }
    const range = mesh.begin();
    const endAngle = .34;
    const arch = Array.from({
      length: archSteps + 1
    }, (first, second) => {
      const value14 = proportionsHelper5(endAngle, Math.PI - endAngle, second / archSteps);
      const value15 = radiusAt(value14);
      return [Math.cos(value14) * value15, 11.4 + Math.sin(value14) * value15, archZ];
    });
    const normals = arch.map((item31, index20) => {
      const value14 = arch[Math.max(0, index20 - 1)];
      const value15 = arch[Math.min(archSteps, index20 + 1)];
      return featuresHelper17([value15[1] - value14[1], value14[0] - value15[0], 0]);
    });
    this.dye(item28.color, .35, .65, .85, proportionsSettings2.plain);
    featuresHelper43(mesh, arch, normals, sectionSteps + 2, (x, y, z) => {
      featuresHelper44(1.45 - .45 * Math.abs(x * 2 - 1) ** 2.4, .3, 3.4)(y, z);
    });
    const padPatch = this.atlas.rect(4, 20, 11, (x, y, z) => {
      proportionsHelper1(x, y, trim);
      for (let index20 = 1; index20 < 9; index20++) {
        proportionsHelper29(x, z, proportionsHelper24([[-1, index20 / 9 * y.h], [y.w + 1, index20 / 9 * y.h]]), {
          deep: 2.4,
          wide: .5,
          shade: seamColor
        });
      }
      featuresHelper47(x, y, .03);
    });
    this.dye(trim, .06, .35, .8, proportionsSettings2.leather);
    const padInset = Math.round(archSteps * .12);
    const padPath = arch.slice(padInset, archSteps - padInset + 1).map((item31, index20) => featuresHelper21(item31, normals[index20 + padInset], -.5));
    featuresHelper43(mesh, padPath, normals.slice(padInset, archSteps - padInset + 1), sectionSteps, (x, y, z) => {
      featuresHelper44(1.18, .34 + .1 * Math.abs(Math.sin(x * Math.PI * 9)) ** .5, 2.6)(y, z);
    }, {
      skin: {
        rect: padPatch,
        uv: (x, y, z) => {
          z[0] = 2 + 1.9 * Math.cos(y * hairValue1);
          z[1] = 20 * proportionsHelper3(x, .01, .99);
        }
      }
    });
    const badgePatch = this.atlas.rect(5, 5, 15, (x, y, z) => {
      proportionsHelper1(x, y, item28.color);
      x.strokeStyle = shadeColor(item28.color, .72);
      x.lineWidth = .12;
      x.beginPath();
      x.arc(2.5, 2.5, 1.95, 0, hairValue1);
      x.stroke();
      const callback = featuresHelper56(this.def.crew, 2.5, 2.5, 1.15);
      x.fillStyle = trim;
      x.beginPath();
      callback(x);
      x.fill("evenodd");
      proportionsHelper28(z, y, callback, 1.2, .05);
    });
    for (const item29 of [1, -1]) {
      const value7 = this.rad(Math.PI / 2, 10) + .35;
      const items = [item29 * value7, 9.95, -1.05];
      const up = featuresHelper17([item29, .03, .05]);
      const up2 = [0, 1, 0];
      const value8 = arch[item29 > 0 ? 0 : archSteps];
      const apply3 = items2 => mesh.sweep(items2.map(([, item31]) => featuresHelper21(items, up, item31)), (first, second) => [2.95 * items2[second][0], 3.4 * items2[second][0]], cupSteps, {
        up: up2
      });
      this.dye(metal, .85, .8, .6, proportionsSettings2.metal);
      mesh.sweep([featuresHelper21(value8, [0, .6, 0]), [value8[0] * 1.005, 14.2, archZ]], () => [.42, .13], 4, {
        up: [1, 0, 0],
        sq: .8
      });
      this.dye(item28.color, .35, .65, .8, proportionsSettings2.plain);
      const value9 = this.n(6, 5);
      const value10 = Array.from({
        length: value9 + 1
      }, (first, second) => {
        const value14 = proportionsHelper5(-1.75, 1.75, second / value9);
        return featuresHelper21([items[0], items[1] + Math.cos(value14) * 3.95, items[2] + Math.sin(value14) * 3.4], up, 1.35);
      });
      featuresHelper43(mesh, value10, [up], sectionSteps, (x, y, z) => {
        featuresHelper44(.2, .4 + .15 * proportionsHelper7(x, .5, .2), 3)(y, z);
      });
      this.dye(trim, .06, .35, .8, proportionsSettings2.leather);
      const value11 = Array.from({
        length: cupSteps
      }, (first, second) => {
        const value14 = second / cupSteps * hairValue1;
        return featuresHelper21([items[0], items[1] + Math.cos(value14) * 2.6, items[2] + Math.sin(value14) * 2.15], up, .4 + .08 * Math.sin(second * 2.1));
      });
      mesh.tint(mesh.sweep(value11, () => [.86, .82], sectionSteps, {
        closed: true,
        up
      }), (x, y, z, w) => proportionsHelper5(.74, 1.04, proportionsHelper6(-.7, .4, mesh.nrm[w * 3 + 1])));
      this.dye(item28.color, .4, .7, .85, proportionsSettings2.plain);
      apply3([[.96, .75], [1.05, .95], [1.06, 1.5], [1, 1.85], [.86, 2], [.82, 2.01]]);
      this.dye(shadeColor(trim, 1.25), 0, .2, .3, proportionsSettings2.plain);
      apply3([[.83, 1.96], [.8, 2.08], [.72, 2.1]]);
      this.dye(item28.color, .4, .7, .5, proportionsSettings2.plain);
      apply3([[.72, 2], [.71, 2.3], [.66, 2.42]]);
      const value12 = mesh.disc(featuresHelper21(items, up, 2.42), up, 2.95 * .66, 3.4 * .66, cupSteps);
      mesh.map(value12, badgePatch, (item31, index20, item32, item33, item34) => {
        item34[0] = 2.5 - item29 * (item33 - items[2]) * 1.05;
        item34[1] = 2.5 + (item32 - items[1]) * 1.05;
      });
      this.dye(metal, .85, .8, .5, proportionsSettings2.metal);
      for (const item30 of [-1.75, 1.75]) {
        const value13 = featuresHelper21([items[0], items[1] + Math.cos(item30) * 3.95, items[2] + Math.sin(item30) * 3.4], up, 1.62);
        mesh.sweep([value13, featuresHelper21(value13, up, .16)], () => [.4, .4], this.n(6, 5), {
          up: up2,
          round: "end"
        });
      }
    }
    this.k.bounce("phones", mesh.end(range), [0, 20, 0], {
      stiff: 760,
      damp: 6.5,
      most: .011
    }, () => 1);
    if (item28.kind !== "aerial") {
      return;
    }
    const antennaX = -(this.rad(Math.PI / 2, 10) + 2.1);
    const base = [antennaX, 12.4, -2.4];
    const antennaRange = mesh.begin();
    const tip = [antennaX - 1.1, 19.6, -4.2];
    this.dye(metal, .85, .8, .5, proportionsSettings2.metal);
    mesh.sweep([base, featuresHelper22(base, tip, .12), featuresHelper22(base, tip, .14), tip], value14 => value14 < .4 ? [.3, .3] : [.1, .1], this.n(5, 4), {
      up: [0, 0, 1]
    });
    this.dye(trim, .4, .7, .6, proportionsSettings2.plain);
    mesh.sweep([featuresHelper21(tip, [.02, -.12, 0]), featuresHelper21(tip, [-.02, .12, 0])], () => [.38, .38], this.n(6, 5), {
      round: true,
      up: [0, 0, 1]
    });
    this.sway("aerial", mesh.end(antennaRange), base, tip, 420);
  }
  lobe(side, vertexLimit) {
    const {
      g: mesh
    } = this;
    const positions2 = mesh.pos;
    const sum = [0, 0, 0];
    let lowestY = 9;
    let count = 0;
    const isLobeVertex = value4 => {
      const value5 = positions2[value4 * 3] * side;
      const value6 = positions2[value4 * 3 + 1];
      const value7 = positions2[value4 * 3 + 2];
      return value6 > 5.5 && value6 < 9 && value7 > -3 && value7 < 1 && value5 > 5.5 && mesh.srf[value4 * 3 + 2] > .5 && value5 > this.rad(Math.PI / 2 + .08, value6) + .35;
    };
    for (let index16 = 0; index16 < vertexLimit; index16++) {
      if (positions2[index16 * 3 + 1] < lowestY && isLobeVertex(index16)) {
        lowestY = positions2[index16 * 3 + 1];
      }
    }
    for (let index17 = 0; index17 < vertexLimit; index17++) {
      if (positions2[index17 * 3 + 1] < lowestY + .45 && isLobeVertex(index17)) {
        for (let index18 = 0; index18 < 3; index18++) {
          sum[index18] += positions2[index17 * 3 + index18];
        }
        count++;
      }
    }
    if (count) {
      return [sum[0] / count, lowestY + .3, sum[2] / count];
    }
    return [side * (this.rad(Math.PI / 2, 7.4) + .6), 7.3, -.6];
  }
  rings(item28, vertexLimit) {
    const {
      g: mesh,
      H: head
    } = this;
    const kind = item28.kind ?? (head.fem > .4 ? "big" : featuresHelper57(this.def.id, 2) ? "hoop" : "stud");
    const dyeMetal = () => this.dye(item28.color, .92, .88, .5, proportionsSettings2.metal);
    const hoopSteps = this.n(13, 8);
    const tubeSteps = this.n(4, 4);
    const addHoop = (value13, value14, value15, value16, value17, value18) => {
      const items3 = [value13[0] + value14 * .16, value13[1] - value15 + .2, value13[2]];
      const value19 = Array.from({
        length: hoopSteps
      }, (first, second) => {
        const value20 = second / hoopSteps * hairValue1;
        return [items3[0] + value14 * (Math.sin(value20) * value15 * .22 + .1 * (1 - Math.cos(value20))), items3[1] + Math.cos(value20) * value15, items3[2] + Math.sin(value20) * value15];
      });
      const callback = featuresHelper44(1, 1, 2.6);
      this.sway(value18, featuresHelper43(mesh, value19, [[1, 0, 0]], tubeSteps + 1, (x, y, z) => {
        callback(y, z);
        const value20 = .62 + .38 * Math.sin(Math.PI * x);
        z[0] *= value17 * value20;
        z[1] *= value16 * value20;
      }, {
        closed: true
      }), value13, [items3[0], items3[1] - value15, items3[2]]);
    };
    const addStud = (x, y, z, w = .7) => mesh.sweep([featuresHelper21(x, y, -z * .2), featuresHelper21(x, y, z * .2)], () => [z, z * w], this.n(5, 5), {
      round: true,
      up: [0, 1, 0]
    });
    for (const item29 of [1, -1]) {
      const value4 = this.lobe(item29, vertexLimit);
      const value5 = featuresHelper17([item29, 0, .25]);
      const value6 = featuresHelper21(value4, value5, .3);
      const apply3 = value13 => featuresHelper21(value6, [item29 * .05, -value13, 0]);
      dyeMetal();
      if (kind === "big") {
        addHoop(value4, item29, 1.95, .32, .18, `ear${item29}`);
      } else if (kind === "hoop") {
        addHoop(value4, item29, 1.1, .28, .2, `ear${item29}`);
      } else if (kind === "cuff") {
        addHoop(value4, item29, 1, .22, .17, `ear${item29}`);
        for (const [item30, item31] of [[3.1, -1.55], [3.75, -1.45]]) {
          featuresHelper45(mesh, [value4[0] + item29 * .32, value4[1] + item30, value4[2] + item31], featuresHelper17([item29 * .9, 0, -.45]), [0, .45, 1].map(item34 => item34 / 1.1), .36, .28, .12, 1, 7, 4);
        }
      } else if (kind === "stud") {
        addStud(value6, value5, .42, 1);
        this.dye(shadeColor(item28.color, 1.6), .6, .9, 0, proportionsSettings2.metal);
        mesh.disc(featuresHelper21(value6, value5, .47), value5, .2, .2, 6);
      } else {
        addStud(value6, value5, .24, 1);
        const value7 = mesh.begin();
        const value8 = apply3(.75);
        const value9 = featuresHelper17([-item29 * .25, 0, item29]);
        const items = [0, 1, 0];
        mesh.sweep([value6, featuresHelper21(value6, [item29 * .05, -.4, 0]), value8], () => [.07, .07], 4, {
          up: [0, 0, 1]
        });
        if (kind === "moon") {
          const items2 = [];
          const value10 = this.n(7, 5);
          for (let index16 = 0; index16 <= value10; index16++) {
            const value11 = proportionsHelper5(-2.35, 2.35, index16 / value10) - Math.PI / 2;
            items2.push([Math.cos(value11) * 1.05, Math.sin(value11) * 1.05]);
          }
          for (let index17 = value10 - 1; index17 > 0; index17--) {
            const value12 = proportionsHelper5(-2.05, 2.05, index17 / value10) - Math.PI / 2;
            items2.push([Math.cos(value12) * .8, Math.sin(value12) * .8 + .33]);
          }
          featuresHelper58(mesh, apply3(1.8), value9, items, items2, .14, .1);
          featuresHelper58(mesh, apply3(1.55), value9, items, Array.from({
            length: 10
          }, (first, second) => {
            const value13 = second / 10 * hairValue1 + Math.PI / 2;
            const value14 = second % 2 ? .17 : .4;
            return [Math.cos(value13) * value14, Math.sin(value13) * value14];
          }), .1, .05);
        } else if (kind === "pepper") {
          this.dye("#e2231f", .55, .85, .6, proportionsSettings2.plain);
          mesh.sweep(skeletonHelper8([apply3(.95), apply3(1.4), featuresHelper21(apply3(2.1), [0, 0, .12]), featuresHelper21(apply3(2.75), [0, 0, .55])], this.n(5, 5)), value13 => {
            const value14 = .36 * Math.sqrt(Math.max(.02, 1 - value13 * value13 * .98)) * proportionsHelper6(-.25, .25, value13);
            return [value14, value14];
          }, this.n(6, 5), {
            up: [0, 0, 1],
            round: true
          });
          this.dye("#3f9a3a", .2, .5, .5, proportionsSettings2.plain);
          mesh.sweep([apply3(.6), apply3(.85), apply3(1.08)], value13 => [proportionsHelper5(.09, .34, value13), proportionsHelper5(.09, .34, value13)], this.n(6, 5), {
            up: [0, 0, 1],
            round: "end"
          });
        } else if (kind === "leaf") {
          for (const [item32, item33] of [[1.75, 1], [3.05, .74]]) {
            featuresHelper58(mesh, apply3(item32), value9, items, [[0, 1], [.34, .45], [.42, -.1], [.24, -.65], [0, -1], [-.24, -.65], [-.42, -.1], [-.34, .45]].map(([item34, item35]) => [item34 * item33, item35 * item33]), .13, .12);
          }
        } else {
          for (let index18 = 0; index18 < 3; index18++) {
            featuresHelper45(mesh, apply3(.95 + index18 * .42), items, index18 % 2 ? value9 : featuresHelper17([item29, 0, .25]), .28, .16, .06, 1, 7, 4);
          }
          featuresHelper58(mesh, apply3(2.95), value9, items, [[-.15, -.95], [.15, -.95], [.15, .85], [0, 1], [-.15, .85]], .13, .05);
        }
        this.sway(`ear${item29}`, mesh.end(value7), value6, apply3(2.4), 140);
      }
    }
  }
  post() {
    const {
      g: mesh,
      k: hairBuilder,
      atlas
    } = this;
    const makeCard = (x, y, callback) => atlas.rect(x, y, 26, drawing => {
      drawing.fillStyle = "#fff9ea";
      drawing.fillRect(-1, -1, x + 2, y + 2);
      callback(drawing);
    });
    const postcard = makeCard(7.6, 5.4, drawing => {
      drawing.fillStyle = "#2aa7e8";
      drawing.fillRect(.5, .5, 6.6, 4.4);
      drawing.fillStyle = "#ffd21f";
      drawing.beginPath();
      drawing.arc(5.5, 1.7, .85, 0, hairValue1);
      drawing.fill();
      drawing.fillStyle = "#1aa85f";
      drawing.beginPath();
      drawing.moveTo(.5, 4.9);
      drawing.lineTo(.5, 3.6);
      drawing.quadraticCurveTo(3, .2, 5.2, 3.4);
      drawing.quadraticCurveTo(6.2, 2.7, 7.1, 3.8);
      drawing.lineTo(7.1, 4.9);
      drawing.fill();
      drawing.fillStyle = "#fff9ea";
      for (let index16 = 0; index16 < 7; index16++) {
        drawing.fillRect(2.5 + index16 % 2 * .35, 4.5 - index16 * .42, 1.1 - index16 * .07, .24);
      }
    });
    const envelope = makeCard(7.6, 5.4, drawing => {
      for (let index16 = 0; index16 < 9; index16++) {
        drawing.fillStyle = index16 % 2 ? "#e6262f" : "#224a84";
        for (const item37 of [0, 4.7]) {
          drawing.beginPath();
          drawing.moveTo(index16 * .95, item37);
          drawing.lineTo(index16 * .95 + .55, item37);
          drawing.lineTo(index16 * .95 + .9, item37 + .7);
          drawing.lineTo(index16 * .95 + .35, item37 + .7);
          drawing.fill();
        }
      }
      drawing.fillStyle = "#f73c85";
      drawing.fillRect(5.2, 1.2, 1.5, 1.8);
      drawing.fillStyle = "#224a84";
      for (const item38 of [2.2, 3.1]) {
        drawing.fillRect(1, item38, 3.2, .32);
      }
    });
    const corners = [[-3.6, -2.7], [3.6, -2.7], [3.8, -2.5], [3.8, 2.5], [3.6, 2.7], [-3.6, 2.7], [-3.8, 2.5], [-3.8, -2.5]];
    for (const [item28, item29, item30, item31, item32] of [[-.98, 19.7, .34, 1, envelope], [-.72, 19.9, -.12, 1.55, postcard]]) {
      const value4 = this.rad(item28, item29 - 2) + item31;
      const value5 = featuresHelper17([Math.sin(item28), .1, Math.cos(item28)]);
      const value6 = featuresHelper17(featuresHelper18([0, 1, 0], value5));
      const value7 = featuresHelper18(value5, value6);
      const cosine = Math.cos(item30);
      const sine = Math.sin(item30);
      this.dye("#fff9ea", .1, .4, .8, proportionsSettings2.plain);
      const {
        h: item322
      } = item32;
      const value8 = featuresHelper58(mesh, [Math.sin(item28) * value4, item29, Math.cos(item28) * value4 - .8], featuresHelper21(featuresHelper21([0, 0, 0], value6, cosine), value7, sine), featuresHelper21(featuresHelper21([0, 0, 0], value6, -sine), value7, cosine), corners, .09, .05);
      mesh.map(value8, item32, (item37, index16, item38, item39, item40) => {
        const items = [index16 - Math.sin(item28) * value4, item38 - item29, item39 - Math.cos(item28) * value4 + .8];
        const value11 = items[0] * value6[0] + items[1] * value6[1] + items[2] * value6[2];
        const value12 = items[0] * value7[0] + items[1] * value7[1] + items[2] * value7[2];
        item40[0] = proportionsHelper3(3.8 + value11 * cosine + value12 * sine, .02, 7.58);
        item40[1] = proportionsHelper3(item322 / 2 - value11 * sine + value12 * cosine, .02, item322 - .02);
      });
    }
    const ribbonSteps = this.n(9, 6);
    const ribbonSides = this.n(4, 4);
    const section = featuresHelper44(1, 1, 3);
    for (const [item33, [item34, item35, item36]] of [[1, 33, "#f73c85"], [-1, 29, "#ffd21f"], [.25, 37, "#1b9fe4"]].entries()) {
      const value9 = hairBuilder.fall([item34 * 1.6, 23.4, -8.4], featuresHelper17([item34 * .7, .75, -.9]), item35, ribbonSteps, {
        g: .17,
        off: 3.4,
        body: true
      });
      const wave = featuresHelper17([item34 * .4, .3, -1]);
      const value10 = hairBuilder.chain(`ribbon${item33}`, [0, .25, .5, .75, 1].map(item37 => value9[Math.round(item37 * ribbonSteps)]), {
        stiff: 26,
        drag: 1.7,
        air: 3.2,
        radius: .5,
        limit: 1.4,
        wave
      });
      this.dye(item36, .15, .5, .9, proportionsSettings2.satin);
      this.follow(featuresHelper43(mesh, value9, [wave], ribbonSides, (x, y, z) => {
        section(y, z);
        z[0] *= 1.25 * proportionsHelper5(.5, 1, proportionsHelper6(0, .1, x));
        z[1] = z[1] * .1 + .35 * Math.sin(x * 11 + item33 * 2) * z[0];
      }), value10, ribbonSteps, ribbonSides);
    }
  }
  teabag() {
    const {
      g: mesh,
      k: hairBuilder
    } = this;
    const cord = skeletonHelper8([[2.2, 26.6, -1.4], [4.6, 26.2, -.3], [7.6, 23.6, 1.4], [9, 20.4, 2.2], [9.1, 17.4, 2.5]], this.n(9, 6));
    const end = cord[cord.length - 1];
    const normal = featuresHelper17([1, .05, .62]);
    const right = featuresHelper17(featuresHelper18([0, 1, 0], normal));
    const up = featuresHelper18(normal, right);
    const chain = hairBuilder.chain("tag", [cord[0], cord[cord.length >> 1], end], {
      stiff: 60,
      drag: 2.6,
      air: 1.4,
      radius: .7,
      limit: 1.2
    });
    const length = chain.at[chain.at.length - 1];
    this.dye("#fff6e2", .05, .3, .7);
    hairBuilder.hang(mesh.sweep(cord, () => [.17, .17], 4, {
      up: [0, 0, 1]
    }), chain, value4 => {
      let result2 = 0;
      let result3 = 1e9;
      for (const [item28, item29] of cord.entries()) {
        const value5 = Math.abs(item29[1] - mesh.pos[value4 * 3 + 1]) + Math.abs(item29[0] - mesh.pos[value4 * 3]);
        if (value5 < result3) {
          result3 = value5;
          result2 = item28;
        }
      }
      return result2 / (cord.length - 1) * length;
    });
    this.dye("#ffffff", .1, .4, .8, proportionsSettings2.plain);
    const tagPatch = this.atlas.rect(4, 5, 26, (drawing, second) => {
      proportionsHelper1(drawing, second, "#ffbe2f");
      drawing.fillStyle = "#fff6e2";
      drawing.fillRect(.35, .35, 3.3, 4.3);
      drawing.fillStyle = "#e6262f";
      drawing.beginPath();
      drawing.arc(2, 2, 1.15, 0, hairValue1);
      drawing.fill();
      drawing.strokeStyle = "#fff6e2";
      drawing.lineWidth = .2;
      for (const item28 of [-.42, 0, .42]) {
        drawing.beginPath();
        drawing.moveTo(2 + item28, 2.05);
        drawing.bezierCurveTo(1.75 + item28, 1.75, 2.25 + item28, 1.5, 2 + item28, 1.15);
        drawing.stroke();
      }
      drawing.fillStyle = "#fff6e2";
      drawing.beginPath();
      drawing.arc(2, 2.25, .62, 0, Math.PI);
      drawing.fill();
      proportionsHelper2(drawing, "LATER", 2, 4.25, .72, 2.9, {
        fill: "#642a40"
      });
    });
    hairBuilder.hang(featuresHelper58(mesh, featuresHelper21(end, [0, -2.5, 0]), right, up, [[-2, -2.5], [2, -2.5], [2, 1.7], [1.2, 2.5], [-1.2, 2.5], [-2, 1.7]], .09, .05, tagPatch), chain, () => length);
  }
  keepsake(vertexLimit) {
    const {
      g: mesh
    } = this;
    const {
      pin
    } = this.def.look.hair;
    const addTube = (x, callback4, z = 6, round = "end") => mesh.sweep(x, value6 => [callback4(value6), callback4(value6)], this.n(z, 5), {
      up: [0, 1, 0],
      round
    });
    const pointOnLine = (first, second) => value6 => featuresHelper21(first, featuresHelper21(second, first, -1), value6);
    if (pin === "pencil") {
      const value4 = this.lobe(-1, vertexLimit)[1] + 5.9;
      let result2 = 0;
      for (let index16 = -7; index16 < 6; index16 += .5) {
        result2 = Math.max(result2, this.side(value4, index16));
      }
      const callback = hairSettings1[this.def.id] === "trapper" ? pointOnLine([-8.6, 27.4, 4.4], [-5.3, 16.4, 7.4]) : pointOnLine([-result2 - .1, value4 + .8, -13.2], [-result2 - .4, value4 - .4, 2.2]);
      this.dye("#ff8fa3", .05, .3, .8, proportionsSettings2.rubber);
      addTube([callback(0), callback(.06)], () => .5, 6, true);
      this.dye("#dfe6ee", .9, .86, .6, proportionsSettings2.metal);
      addTube([callback(.05), callback(.11)], () => .56);
      this.dye("#ffc62e", .3, .75, .9, proportionsSettings2.plain);
      addTube([callback(.1), callback(.86)], () => .52);
      this.dye("#f2dfb0", .05, .3, .8, proportionsSettings2.plain);
      addTube([callback(.86), callback(.97)], value6 => proportionsHelper5(.52, .15, value6));
      this.dye("#2b2733", .2, .6, .5, proportionsSettings2.plain);
      addTube([callback(.96), callback(1)], value6 => proportionsHelper5(.17, .02, value6));
    } else if (pin === "aerial") {
      const callback2 = pointOnLine([-7.2, 22.6, -3.2], [9.6, 31.4, -9.6]);
      this.dye("#7b41f0", .3, .7, .9, proportionsSettings2.rubber);
      addTube([callback2(0), callback2(.09)], () => .72, 7, true);
      this.dye("#e6edf4", .95, .9, .8, proportionsSettings2.metal);
      for (const [item28, item29, item30] of [[.08, .34, .46], [.33, .58, .37], [.57, .8, .29], [.79, .97, .21]]) {
        addTube([callback2(item28), callback2(item29)], () => item30, 5);
      }
      this.dye("#ff62a8", .5, .9, .9, proportionsSettings2.plain);
      addTube([callback2(.985), callback2(1)], () => .72, 7, true);
    } else if (pin === "feathers") {
      for (const [item31, item32, item33, item34, item35, item36, item37] of [[[-4.2, 19.8, -2.2], [-.8, .62, .12], [-.3, -.55, .1], 13.5, 1.9, "#36a9e0", "#1d3f8f"], [[-3.4, 20.9, -1.6], [-.5, .92, .2], [-.5, -.1, .1], 11.5, 1.7, "#fff0d2", "#a0522d"]]) {
        const value5 = this.n(6, 5);
        const callback3 = featuresHelper44(1, 1, 6);
        const rect = this.atlas.rect(item35 * 2, item34, 14, (drawing, second) => {
          proportionsHelper1(drawing, second, item36);
          const ratio = second.w / 2;
          drawing.fillStyle = item37;
          for (const [item38, item39] of [[-.6, 3.4], [4.3, 1.1], [6.9, 1.1], [9.5, 1.1]]) {
            drawing.beginPath();
            drawing.moveTo(-.1, item38 - 1.1);
            drawing.lineTo(ratio, item38);
            drawing.lineTo(second.w + .1, item38 - 1.1);
            drawing.lineTo(second.w + .1, item38 - 1.1 + item39);
            drawing.lineTo(ratio, item38 + item39);
            drawing.lineTo(-.1, item38 - 1.1 + item39);
            drawing.fill();
          }
          drawing.strokeStyle = shadeColor(item36, .62);
          drawing.lineWidth = .1;
          for (let index17 = .4; index17 < second.h; index17 += .62) {
            for (const item40 of [-1, 1]) {
              drawing.beginPath();
              drawing.moveTo(ratio, index17 + 1);
              drawing.lineTo(ratio + item40 * item35, index17);
              drawing.stroke();
            }
          }
          drawing.fillStyle = "#fffaf0";
          drawing.beginPath();
          drawing.moveTo(ratio - .06, .4);
          drawing.lineTo(ratio + .06, .4);
          drawing.lineTo(ratio + .2, second.h);
          drawing.lineTo(ratio - .2, second.h);
          drawing.fill();
        });
        this.dye(item36, .1, .4, .8, proportionsSettings2.plain);
        featuresHelper43(mesh, Array.from({
          length: value5 + 1
        }, (first, second) => {
          const ratio = second / value5;
          return featuresHelper21(featuresHelper21(item31, item32, item34 * ratio), item33, item34 * .42 * ratio * ratio);
        }), [featuresHelper17([-.25, .1, 1])], this.n(4, 4), (x, y, z) => {
          callback3(y, z);
          const value6 = item35 * proportionsHelper5(.12, 1, proportionsHelper6(.08, .32, x)) * Math.sqrt(1 - proportionsHelper6(.62, 1.02, x));
          z[0] *= value6;
          z[1] = z[1] * .1 + .16 * Math.abs(z[0]);
        }, {
          skin: {
            rect,
            uv: (x, y, z) => {
              z[0] = item35 * (1 + .97 * Math.cos(y * hairValue1));
              z[1] = item34 * proportionsHelper5(.01, .99, x);
            }
          }
        });
      }
    }
  }
  flower(item28, vertexLimit) {
    const {
      g: mesh
    } = this;
    const {
      color: petalColor,
      color2: accent = "#ffd766"
    } = item28;
    const normal = featuresHelper17([-.44, .5, .75]);
    const tangent = featuresHelper17(featuresHelper18(normal, [0, 1, 0]));
    const up = featuresHelper18(tangent, normal);
    const height = 17.2;
    const angle = -.92;
    const radius = this.rad(angle, height);
    const anchor = [Math.sin(angle) * radius, height, Math.cos(angle) * radius - .8];
    let clearance = .6;
    for (let index16 = 0; index16 < vertexLimit; index16++) {
      const items = [mesh.pos[index16 * 3] - anchor[0], mesh.pos[index16 * 3 + 1] - anchor[1], mesh.pos[index16 * 3 + 2] - anchor[2]];
      const value4 = items[0] * normal[0] + items[1] * normal[1] + items[2] * normal[2];
      if (value4 > clearance && Math.hypot(items[0] - normal[0] * value4, items[1] - normal[1] * value4, items[2] - normal[2] * value4) < 1.5) {
        clearance = value4;
      }
    }
    const scale = 1.28;
    const center = featuresHelper21(anchor, normal, Math.min(clearance, 9) + .1);
    const rows = this.n(4, 3);
    const columns = this.n(5, 5) + 1;
    const radial = value5 => featuresHelper21(featuresHelper21([0, 0, 0], tangent, Math.cos(value5)), up, Math.sin(value5));
    const makePetalPatch = (x, fillStyle, z) => this.atlas.rect(3.6, 3.6, 16, (drawing, y, z2) => {
      const linearGradient = drawing.createLinearGradient(0, y.h, 0, 0);
      linearGradient.addColorStop(0, fillStyle);
      linearGradient.addColorStop(.32, x);
      linearGradient.addColorStop(.8, x);
      linearGradient.addColorStop(1, z);
      drawing.fillStyle = linearGradient;
      drawing.fillRect(-1, -1, y.w + 2, y.h + 2);
      for (let index17 = -4; index17 <= 4; index17++) {
        const apply3 = value5 => {
          value5.moveTo(y.w / 2 + index17 * .06, y.h);
          value5.quadraticCurveTo(y.w / 2 + index17 * .36, y.h * .6, y.w / 2 + index17 * .44, y.h * (.1 + .03 * index17 * index17));
        };
        drawing.strokeStyle = shadeColor(x, .72);
        drawing.lineWidth = index17 ? .06 : .12;
        drawing.beginPath();
        apply3(drawing);
        drawing.stroke();
        proportionsHelper27(z2, y, apply3, .2, index17 ? .8 : -1.6);
      }
      drawing.fillStyle = fillStyle;
      for (let index18 = 0; index18 < 11; index18++) {
        drawing.beginPath();
        drawing.arc(y.w * this.rnd.range(.3, .7), y.h * this.rnd.range(.62, .92), this.rnd.range(.05, .11), 0, hairValue1);
        drawing.fill();
      }
    });
    const addPetal = (value5, value6, value7, value8, value9, value10, value11, rect, value12) => {
      const value13 = radial(value6);
      const value14 = Array.from({
        length: rows + 1
      }, (first, second) => {
        const ratio = second / rows;
        return featuresHelper21(featuresHelper21(value5, value13, (.2 + value7 * ratio) * scale), normal, (value9 + value7 * (.34 * ratio - value11 * ratio * ratio)) * scale);
      });
      const callback = featuresHelper44(1, 1, 2.2);
      const value15 = featuresHelper43(mesh, value14, [normal], columns, (x, y, z) => {
        callback(y, z);
        const value16 = value8 * scale * Math.pow(Math.sin(Math.PI * proportionsHelper3(.1 + x * value12, 0, .97)), .75);
        const value17 = z[0];
        z[0] = value17 * value16;
        z[1] = z[1] * .07 + value10 * value17 * value17 * value16 + .05 * Math.sin(value17 * 5 + value6 * 3) * x;
      }, {
        skin: {
          rect,
          uv: (x, y, z) => {
            z[0] = 1.8 + 1.7 * Math.cos(y * hairValue1);
            z[1] = .05 + 3.5 * x;
          }
        }
      });
      mesh.tint(value15, (x, y, z, w) => proportionsHelper5(.7, 1.05, proportionsHelper6(-.4, .8, mesh.nrm[w * 3] * normal[0] + mesh.nrm[w * 3 + 1] * normal[1] + mesh.nrm[w * 3 + 2] * normal[2])));
    };
    const range = mesh.begin();
    this.dye("#2f8f4a", .15, .5, .6, proportionsSettings2.leather);
    const leafPatch = this.atlas.rect(3.6, 3.6, 12, (x, y, z) => {
      proportionsHelper1(x, y, "#2f8f4a");
      const callback = proportionsHelper24([[1.8, 0], [1.8, 3.6]]);
      x.strokeStyle = "#7fd07c";
      x.lineWidth = .16;
      x.beginPath();
      callback(x);
      x.stroke();
      proportionsHelper27(z, y, callback, .4, -2);
      for (let index17 = 0; index17 < 7; index17++) {
        for (const item32 of [-1, 1]) {
          featuresHelper46(x, z, 1.8, 3.4 - index17 * .46, 1.8 + item32 * 1.6, 2.9 - index17 * .46, .12, "#1f6b38", -1);
        }
      }
    });
    addPetal(center, -2.62, 4.6, .95, -.55, .3, .28, leafPatch, .9);
    addPetal(center, 2.3, 3.7, .85, -.55, .3, .3, leafPatch, .9);
    this.dye(petalColor, .05, .4, .6, proportionsSettings2.plain);
    const lightPatch = makePetalPatch(shadeColor(petalColor, 1.18), shadeColor(petalColor, .7), shadeColor(petalColor, 1.4));
    const mainPatch = makePetalPatch(petalColor, accent, shadeColor(petalColor, 1.32));
    const darkPatch = makePetalPatch(shadeColor(petalColor, .62), accent, shadeColor(petalColor, .8));
    for (const item29 of [1.57, -2.3, -.84]) {
      addPetal(center, item29, 3.1, .98, 0, .16, .36, lightPatch, .88);
    }
    for (const item30 of [.32, Math.PI - .32]) {
      addPetal(center, item30, 3.2, 1.85, .28, .13, .3, mainPatch, .8);
    }
    addPetal(center, -1.57, 2.2, 1.05, .55, -.5, .62, darkPatch, .72);
    for (const item31 of [-1, 1]) {
      addPetal(center, -1.57 + item31 * .95, 1.15, .6, .6, .7, -.1, darkPatch, .8);
    }
    this.dye(accent, .15, .5, .5, proportionsSettings2.plain);
    mesh.sweep([featuresHelper21(featuresHelper21(center, up, .4), normal, .6), featuresHelper21(featuresHelper21(center, up, .12), normal, 1.45), featuresHelper21(featuresHelper21(center, up, -.3), normal, 1.7)], value5 => [.42 - .08 * value5, .45 - .08 * value5], this.n(6, 5), {
      round: true
    });
    const leafTip = featuresHelper21(featuresHelper21(center, radial(2.62), 4.7), normal, -.2);
    this.dye(shadeColor(petalColor, .86), .05, .4, .6, proportionsSettings2.plain);
    mesh.sweep([featuresHelper21(leafTip, radial(2.62), -.7), leafTip, featuresHelper21(leafTip, radial(2.62), .8), featuresHelper21(leafTip, radial(2.62), 1.15)], value5 => {
      const value6 = .74 * Math.sin(Math.PI * proportionsHelper5(.2, .92, value5));
      return [value6, value6];
    }, this.n(6, 5), {
      up: normal,
      round: true
    });
    mesh.end(range);
  }
}

export { HeadwearBuilder, buildAndTuckHair, indexAccessoriesByType, resolveHairClearance }
