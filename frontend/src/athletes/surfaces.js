// Cut, paint and combine top layers and collect coverage for skin and attachments. See issues 075.

import { mixBodyValue, smoothBodyFalloff, smoothBodyStep, unitBodyValue } from './fields.js'
import { crewCrestPath, variantFromId } from './trim.js'
import { baseHangLevel, fabricByGarment, foldStyleForFabric, garmentDynamics, hemAngles, paintRibbedCuff, shirtClearanceFactor, sleeveArcAngles, torsoLevel, waistLevelForBody } from './fabric.js'
import { fabricIndex } from './weave.js'
import { colorBrightness, fillAtlasPatch, paintAthleteNumber, shadeColor } from './atlas.js'
import { shirtBends, shirtFolds, sleeveBends, sleeveFolds } from './shirt-folds.js'
import { createOffsetSeamPath, paintFabricLabel, paintGarmentPattern, paintGarmentSeam, paintGarmentTrim, paintJerseyLettering, strokeGarmentEdges } from './lettering.js'
import { paintClothStitches, polylinePath, quadraticPath, reliefColor } from './seams.js'
import { buildTornEdge, buildTrimStrip, sampleTrimPath, trimProfile } from './edging.js'
import { buildHood, buildKangarooPocket } from './hood.js'
import { buildJacketCollar, buildJacketZip, buildOverallBib, buildOverallStraps, buildStudRows, buildVestPocket, goldStud, paintChestBand, silverStud } from './closures.js'
import { buildBottomLayers } from './bottoms.js'

const topFitVariants = [{
  wide: 1
}, {
  long: -.03,
  wide: 1.25,
  arm: [1.25, 1.35],
  seam: "drop"
}, {
  wide: .5,
  tuck: true
}, {
  long: .02,
  wide: 1.3,
  arm: [1.35, 1.4]
}, {
  long: -.03,
  wide: .6,
  arm: [.75, .7],
  hole: [-.05, .02]
}, {
  tuck: [.25, .26],
  arm: [1, 1.1]
}, {
  long: -.01,
  tail: .035,
  rolled: true,
  hole: [.04, 0]
}];
const garmentPressBase = 2.004;
// Accumulate coverage and skin inset around the openings of successive layers and return the arm skin start in metres from the shoulder or -1 when exposed.
function* buildTopLayers(outfitBuilder, athlete) {
  const {
    b: body
  } = outfitBuilder;
  const {
    top
  } = athlete.look;
  const height = body.h;
  const bodyY = body.y;
  const halfShoulderWidth = body.d.shoulderHalf;
  const femininity = body.fem;
  const slope = mixBodyValue(.13, .34, femininity);
  const sizeScale = height / 1.93;
  const trimThickness = .0042 * (height / 1.9);
  const detailedTrim = outfitBuilder.detail > 1;
  const topCut = top.cut ?? {
    seam: ["set", "raglan", "drop"][variantFromId(`${athlete.id}s`, 3)],
    vee: variantFromId(`${athlete.id}v`, 3) === 0,
    rolled: variantFromId(`${athlete.id}r`, 4) === 0,
    ...topFitVariants[variantFromId(`${athlete.id}c`, topFitVariants.length)],
    hem: ["level", "round", "slit"][variantFromId(athlete.id, 3)]
  };
  const belly = body.spec.belly;
  const hangFrom = mixBodyValue(baseHangLevel, .68, smoothBodyStep(.4, .9, belly));
  const hasToolBelt = athlete.look.acc.some(event => event.type === "tool_belt");
  const hasWaistShirt = athlete.look.acc.some(event => event.type === "waist_shirt");
  const hasApron = athlete.look.acc.some(event => event.type === "apron");
  const waistLevel = waistLevelForBody(body);
  const tuck = !hasWaistShirt && !hasToolBelt && !hasApron ? topCut.tuck : undefined;
  const fullyTucked = tuck === true;
  const partialTuck = tuck && tuck !== true ? tuck : undefined;
  const apronFlare = value => ({
    flare: mixBodyValue(.15, 1, smoothBodyStep(.9, 1.5, Math.min(value, 2 * Math.PI - value)))
  });
  const tuckAt = tuck ? partialTuck ? value => smoothBodyStep(partialTuck[1] + .9, partialTuck[1], Math.abs(Math.atan2(Math.sin(value - partialTuck[0]), Math.cos(value - partialTuck[0])))) : () => 1 : undefined;
  const makeArmholeField = (first, second) => {
    const value = halfShoulderWidth * 1.04;
    const value2 = value - first * halfShoulderWidth;
    const value3 = bodyY(.775);
    const value4 = value3 - bodyY(second);
    return (first2, second2) => {
      const minValue = Math.min(0, Math.abs(first2) - value);
      const minValue2 = Math.min(0, second2 - value3);
      const distance = Math.hypot(minValue / value2, minValue2 / value4);
      if (distance < .01) {
        return Math.min(value2, value4);
      }
      return (1 - distance) * distance / Math.hypot(minValue / (value2 * value2), minValue2 / (value4 * value4));
    };
  };
  const sleeveLength = value => value <= 1 ? value * body.d.upperArm : body.d.upperArm + (value - 1) * body.d.foreArm;
  const makeSleeveEase = value => {
    const value2 = sleeveLength(value.to);
    const value3 = value.loose * (value.to > 1 ? .8 : 1);
    return (first, second = 0) => {
      const sine = Math.sin(second);
      const value4 = mixBodyValue(1, sine > 0 ? .22 : .95, sine * sine);
      if (value.cuff) {
        return height * mixBodyValue(.006 + value.loose * value4 * (smoothBodyStep(0, value2 * .45, first) + .55 * smoothBodyFalloff(first, value2 - .055 * height, .05 * height)), .0022, smoothBodyStep(value2 - .034 * height, value2 - .02 * height, first));
      }
      return height * (.006 + value3 * value4 * smoothBodyStep(0, value2 * .9, first));
    };
  };
  const fabric = top.type === "vest" && top.pattern === "solid" ? fabricIndex.denim : fabricByGarment[top.type];
  const foldContrast = value => mixBodyValue(1, .6, smoothBodyStep(.5, .85, colorBrightness(value)));
  const makeFoldProfile = (first, second = fabric) => {
    const value = foldStyleForFabric(second);
    return {
      ...value,
      high: value.high * first
    };
  };
  const makeFoldMask = (x, y, z, w) => (first, second) => {
    const value = Math.abs(second);
    return 1 - .9 * smoothBodyStep(torsoLevel(x - .014), torsoLevel(x), first) * smoothBodyStep(torsoLevel(y + .014), torsoLevel(y), first) * smoothBodyStep(z - .12, z, value) * smoothBodyStep(w + .12, w, value);
  };
  let coversTorso = () => false;
  let insetFactor = () => 0;
  const patternLayout = (first, second) => ({
    front: first.front,
    back: first.back,
    sides: [0, first.left],
    chest: second.h - first.v(torsoLevel(.738)),
    hem: second.h - first.v(torsoLevel(hemLevel)),
    panel: Math.min(2 * halfShoulderWidth * panelWidthScale, first.W * .27),
    flank: first.flank || undefined
  });
  let hemLevel = .47;
  let panelWidthScale = .72;
  const isFleeceOrVest = fabric === fabricIndex.fleece || top.type === "vest";
  const buildLayer = function* (first, callback) {
    const value = first.layer ?? 0;
    coatClearance = Math.max(coatClearance, (.0048 + .15 * first.loose + value) * height + .0042 * (height / 1.9));
    const value2 = first.side ?? .852;
    const value3 = torsoLevel(first.hem);
    const callback2 = first.over && makeSleeveEase(first.over);
    const ease = (first2, second) => height * (.0048 + value + first.loose * mixBodyValue(1, .85, femininity) * mixBodyValue(smoothBodyStep(.72, .12, first2), smoothBodyStep(.62, .36, first2), Math.sin(second) ** 2) * mixBodyValue(.88, 1, smoothBodyStep(-.12, .14, first2)) + (first.tuck ? .011 * first.tuck(second) * smoothBodyFalloff(first2, torsoLevel(waistLevel + .03), .13) : 0));
    const ratio = Math.min(...[.72, .73, .74, .75].map(item4 => outfitBuilder.trunk.r(torsoLevel(item4), Math.PI / 2) + ease(torsoLevel(item4), Math.PI / 2))) / halfShoulderWidth;
    const value4 = first.hole ? Math.min(first.hole[0] + (topCut.hole?.[0] ?? 0), ratio - .045) : 0;
    const value5 = first.hole ? first.hole[1] - (topCut.hole?.[1] ?? 0) : 0;
    const callback3 = first.hole ? makeArmholeField(value4, value5) : undefined;
    const value6 = first.neck ?? .0185;
    const value7 = first.sleeve ? 0 : first.arms ?? .0175;
    const value8 = first.dye ?? palette;
    const value9 = !!first.tuck && first.tuck(0) + first.tuck(Math.PI) > 1.9;
    const value10 = first.hem < .5 && !first.rib && !first.open && !first.inner && !value9;
    const value11 = first.vee ?? (!!topCut.vee && !first.inner && value6 > 0);
    const value12 = value10 && topCut.hem === "slit" && detailedTrim && !hasWaistShirt;
    const value13 = .098 * sizeScale;
    const apply3 = (x, y, z) => {
      const value22 = body.y(.5) + (value3 + .012) * outfitBuilder.trunk.unit + value13 - y;
      if (Math.abs(x) < .05 * height) {
        return -1;
      }
      return Math.min(.019 * sizeScale * Math.max(0, value22 / value13) ** .8 - Math.abs(z), value22);
    };
    outfitBuilder.dye(value8.base, 0, .3, 1, first.inner ? fabricIndex.cotton : fabric);
    const apply4 = value22 => ({
      ...value22,
      hand: makeFoldProfile(first.folds, first.inner ? fabricIndex.cotton : fabric),
      scale: sizeScale * mixBodyValue(1, 1.35, unitBodyValue(belly)),
      belly,
      fem: femininity,
      end: value9 ? "tuck" : first.rib ? "band" : hasToolBelt || hasWaistShirt ? "belt" : first.hem > .6 ? "short" : "free",
      pull: value10 && first.tuck ? partialTuck : undefined,
      sleeved: !!first.sleeve
    });
    const options2 = {
      drawn: foldContrast(value8.base) * (first.inner ? .8 : 1),
      hem: value22 => {
        const value23 = value3 + (value10 && topCut.hem === "round" ? .066 * Math.abs(Math.sin(value22)) ** 2.6 - .012 : .016 * Math.sin(value22) ** 2) + (value10 ? 1.11 * (topCut.tail ?? 0) * Math.cos(value22) : 0);
        if (first.tuck) {
          return mixBodyValue(value23, torsoLevel(waistLevel - .014), first.tuck(value22));
        }
        return value23;
      },
      tuck: first.tuck,
      weigh: first.tuck && ((x, y, z, w) => weighTorso(x, y - .03 * height * first.tuck(Math.atan2(x, z)) * smoothBodyStep(body.y(.63), body.y(.59), y), z, w)),
      top: value22 => {
        const value23 = Math.abs(Math.sin(value22));
        const matches4 = Math.cos(value22) > 0;
        const value24 = first.vee || value11 && matches4 ? unitBodyValue(value23 / .86) : Math.pow(smoothBodyStep(.06, .97, value23), 1.3);
        return mixBodyValue(matches4 ? first.front - (value11 && !first.vee ? .045 : 0) : first.back, value2, value24);
      },
      ease,
      belt: hasToolBelt ? {
        t: torsoLevel(.55),
        ease: (.0055 + value * .75) * height
      } : undefined,
      slope: first.slope,
      drape: first.drape ?? mixBodyValue(.8, .45, femininity),
      rib: first.rib,
      calm: first.calm,
      bound: detailedTrim ? {
        neck: value6 > 0,
        cut: value7 !== 0
      } : undefined,
      folds: value22 => shirtFolds(apply4(value22)),
      bends: outfitBuilder.detail && !first.inner ? value22 => shirtBends(apply4(value22)) : undefined,
      into: first.hole && !first.over ? torsoLevel(value5) - .2 : undefined,
      hole: value12 ? callback3 ? (x, y, z) => Math.max(callback3(x, y, z), apply3(x, y, z)) : apply3 : callback3,
      open: first.open,
      hang: value9 ? undefined : first.hang && {
        at: hemAngles,
        shape: first.tuck && (value22 => {
          const value23 = 1 - first.tuck(value22);
          return {
            flare: value23,
            give: value23
          };
        }),
        ...first.hang,
        ...(hasApron && first.hem < .53 && {
          shape: apronFlare
        }),
        from: torsoLevel((hasApron || hasToolBelt) && first.hem < .53 ? Math.min(first.hang.from, .55) : first.hang.from)
      },
      lining: value9 ? 0 : .045,
      cols: first.inner ? 22 : isFleeceOrVest ? 42 : top.type === "track_jacket" ? 46 : undefined,
      rows: first.inner ? 11 : first.hem > .6 ? 14 : isFleeceOrVest ? 21 : undefined,
      arm: first.sleeve ? {
        ease: makeSleeveEase(first.sleeve),
        sewn: true
      } : {
        ease: callback2 ? value22 => callback2(value22) + value * height * .75 : () => .0045 * height,
        sewn: false
      }
    };
    const value14 = first.hole ? Math.min(.72, value4 - .02) : .74;
    const value15 = value8.accent !== value8.trim && Math.abs(colorBrightness(value8.accent) - colorBrightness(value8.base)) > .08 ? value8.accent : shadeColor(value8.base, .8);
    const value16 = shadeColor(value8.base, colorBrightness(value8.base) > .5 ? .78 : 1.3);
    const value17 = yield* outfitBuilder.shirtSoon(options2, first.dens ?? 780, (x, y, z, w) => {
      hemLevel = first.hem;
      panelWidthScale = value14;
      callback(x, y, z, patternLayout(z, y), w);
      for (const [item4, item5] of [[z.neck, value6], [z.cut, value7]]) {
        if (!item5 || !item4.length) {
          continue;
        }
        if (!detailedTrim && item5 !== "torn") {
          paintGarmentTrim(x, w, y, item4, item5 / 1.5, value8.trim, value15);
          continue;
        }
        const value22 = item5 === "torn" ? 0 : item5;
        strokeGarmentEdges(x, y, item4, (value22 + .004) / 1.5, "rgba(62,38,96,.3)");
        for (const item6 of item5 === "torn" ? [.013] : [.0042, .0084]) {
          paintClothStitches(x, w, createOffsetSeamPath(y, item4, value22 + item6), value16);
        }
      }
    });
    yield;
    if (detailedTrim) {
      const matches3 = outfitBuilder.detail > 2;
      const value18 = (matches3 ? .0125 : .021) * sizeScale;
      const value19 = first.tape ?? (first.inner || fabric !== fabricIndex.mesh ? "rib" : "pipe");
      const apply5 = value22 => value22.every(item4 => outfitBuilder.g.pos[item4[0] * 3 + 1] < body.y(.55));
      const apply6 = (x, y, z, w) => {
        outfitBuilder.dye(value8.trim, 0, .3, 1, value19 === "rib" ? fabricIndex.rib : value19 === "fold" ? fabric : fabricIndex.cotton);
        buildTrimStrip(outfitBuilder, value17, sampleTrimPath(outfitBuilder, x, value18, w), () => trimProfile(y * sizeScale, trimThickness, z, matches3), {
          paint: (x2, y2, z2) => paintNeckTrim(x2, y2, z2, value8.trim, value15, value19)
        });
      };
      if (value6) {
        for (const item2 of value17.open.neck) {
          apply6(item2, value6, value6 * .7, value11);
        }
      }
      for (const item3 of value17.open.cut) {
        if (apply5(item3)) {
          outfitBuilder.dye(value8.base, 0, .3, 1, first.inner ? fabricIndex.cotton : fabric);
          value17.cling(outfitBuilder.g.rim(item3.flat(), trimThickness, .03, .72));
        } else {
          if (value7 === "torn") {
            buildTornEdge(outfitBuilder, value17, sampleTrimPath(outfitBuilder, item3, value18), outfitBuilder.rnd, trimThickness, {
              cloth: shadeColor(value8.base, 1.08),
              thread: shadeColor(value8.base, 1.45, "#fff6e6")
            });
          } else {
            if (value7) {
              apply6(item3, value7, .036, false);
            }
          }
        }
      }
      outfitBuilder.dye(top.base, 0, .3, 1, fabric);
    }
    const value20 = .02 * height;
    const coversTorso2 = coversTorso;
    const float64Array = new Float64Array(3);
    const apply7 = (value22, value23, value24, value25, value26) => {
      value17.at(value22, value23, float64Array);
      return callback3(float64Array[0], float64Array[1], float64Array[2]) - Math.hypot(float64Array[0] - value24, float64Array[1] - value25, float64Array[2] - value26);
    };
    const value21 = first.hang && first.hang.from !== hangFrom && !value9 ? torsoLevel(first.hang.from) - .02 : -9;
    const apply8 = (value22, value23, value24, value25, value26) => value22 > Math.max(options2.hem(value23) + mixBodyValue(.05, 0, first.tuck?.(value23) ?? 0), value21) && value22 < options2.top(value23) - .075 && (!callback3 || apply7(value22, value23, value24, value25, value26) < -value20) && (!first.open || first.open(value24, value25, value26) < -value20);
    coversTorso = (value22, value23, value24, value25, value26) => coversTorso2(value22, value23, value24, value25, value26) || apply8(value22, value23, value24, value25, value26);
    const apply9 = (value22, value23, value24, value25, value26) => Math.min(unitBodyValue((value22 - options2.hem(value23)) / .04), unitBodyValue((options2.top(value23) - value22) / .05), callback3 ? unitBodyValue(-apply7(value22, value23, value24, value25, value26) / (.6 * value20)) : 1, first.open ? unitBodyValue(-first.open(value24, value25, value26) / (.6 * value20)) : 1);
    const insetFactor2 = insetFactor;
    insetFactor = (value22, value23, value24, value25, value26) => Math.max(insetFactor2(value22, value23, value24, value25, value26), apply9(value22, value23, value24, value25, value26));
    if (previousLayerRange) {
      const pos = outfitBuilder.g.pos;
      const nrm = outfitBuilder.g.nrm;
      outfitBuilder.g.drop(previousLayerRange, value22 => {
        const value23 = value22 * 3;
        const [value24, value25] = outfitBuilder.trunk.where(pos[value23], pos[value23 + 1], pos[value23 + 2]);
        return apply8(value24, value25, pos[value23], pos[value23 + 1], pos[value23 + 2]);
      });
      outfitBuilder.g.each(previousLayerRange, (x, y, z, w) => {
        const [value22, value23] = outfitBuilder.trunk.where(y, z, w);
        const value24 = shirtClearanceFactor * height * apply9(value22, value23, y, z, w);
        const value25 = x * 3;
        for (let index = 0; index < 3; index++) {
          pos[value25 + index] -= nrm[value25 + index] * value24;
        }
        outfitBuilder.g.lie[x] = 4 * value24;
      });
    }
    previousLayerRange = value17.r;
    maxHangY = Math.max(maxHangY, first.hang && !value9 ? bodyY(first.hang.from) : 0);
    layers.push(value17);
    return value17;
  };
  let previousLayerRange = null;
  let coatClearance = 0;
  let maxHangY = 0;
  const weighTorso = outfitBuilder.w.torso(1);
  const layers = [];
  const buildSleeves = function* (on, y, z) {
    const to = sleeveLength(y.to);
    const matches3 = y.to > 1;
    const value = topCut.rolled && !matches3;
    const wide = .027 * sizeScale;
    const apply3 = (at, rnd) => ({
      at,
      rnd,
      hand: makeFoldProfile(z.folds ?? 1, z.mat),
      scale: sizeScale,
      to,
      elbow: body.d.upperArm,
      cuff: !!y.cuff
    });
    const apply4 = (first, side) => outfitBuilder.sleeve({
      on,
      drawn: foldContrast(first),
      to,
      side,
      rows: matches3 ? 20 : 9,
      cols: 15,
      dens: z.dens ?? (matches3 ? 520 : 700),
      lining: matches3 ? .03 : .05,
      swing: matches3 ? undefined : garmentDynamics.sleeve,
      ease: makeSleeveEase(y),
      slope: value2 => mixBodyValue(matches3 ? .3 : .18, Math.sin(value2) > 0 ? .5 : .08, Math.sin(value2) ** 2),
      slant: matches3 ? 0 : .007 * height,
      cuff: y.cuff ? to - .034 * height : undefined,
      folds: (first2, second) => sleeveFolds(apply3(first2, second)),
      bends: matches3 && outfitBuilder.detail ? (first2, second) => sleeveBends(apply3(first2, second)) : undefined,
      roll: value && detailedTrim ? {
        wide,
        dye: () => outfitBuilder.dye(shadeColor(first, 1.12), 0, .3, 1, z.mat ?? fabric)
      } : undefined,
      paint: (drawing, y2, z2, drawing2) => {
        const options2 = {
          front: y2.w * .5,
          back: y2.w,
          sides: [y2.w * .5],
          chest: y2.h * .45,
          hem: y2.h,
          panel: y2.w * .4,
          bottom: true
        };
        const pattern = z.pattern;
        if (pattern && !["solid", "sides", "halves", "chestband", "sash", "rays", "bolts"].includes(pattern)) {
          paintGarmentPattern(drawing, y2, pattern, z.dye, options2, outfitBuilder.press(garmentPressBase + 3 + (side ?? 0)));
        } else {
          fillAtlasPatch(drawing, y2, first);
        }
        if (z.stripe) {
          drawing.fillStyle = z.stripe;
          for (const item2 of [-1, 1]) {
            drawing.fillRect(y2.w * .5 + item2 * .013 - .0055, 0, .011, y2.h);
          }
        }
        paintGarmentSeam(drawing, drawing2, polylinePath([[0, -.01], [0, y2.h], [y2.w, y2.h + .01], [y2.w, -.01]]), first);
        const value2 = y2.h - to + .3 * body.d.upperArm;
        if (topCut.seam === "drop" && value2 > .02) {
          paintGarmentSeam(drawing, drawing2, polylinePath([[-.01, value2], [y2.w + .01, value2]]), first, [polylinePath([[-.01, value2 - .0055], [y2.w + .01, value2 - .0055]])]);
        } else {
          if (topCut.seam !== "raglan") {
            paintGarmentSeam(drawing, drawing2, createOffsetSeamPath(y2, z2), first, [createOffsetSeamPath(y2, z2, .0055)]);
          }
        }
        if (y.cuff) {
          paintRibbedCuff(drawing, y2, y2.h - .034 * height, y2.h, z.dye.trim, drawing2);
          return;
        }
        const value3 = value && !detailedTrim;
        const value4 = y2.h - (value3 ? wide : .0195);
        const value5 = value3 ? shadeColor(first, 1.12) : z.band;
        const value6 = value5 ?? first;
        if (value3) {
          drawing.fillStyle = shadeColor(first, .55);
          drawing.fillRect(-.01, value4 - .0045, y2.w + .02, .01);
        }
        if (value5) {
          drawing.fillStyle = value5;
          drawing.fillRect(-.01, value4, y2.w + .02, .04);
        }
        drawing2.fillStyle = reliefColor(-.8);
        drawing2.fillRect(-.01, value4 - .0014, y2.w + .02, .0018);
        for (const item3 of [.0045, .0088]) {
          paintClothStitches(drawing, drawing2, polylinePath([[-.01, value4 + item3], [y2.w + .01, value4 + item3]]), shadeColor(value6, colorBrightness(value6) > .5 ? .76 : 1.35));
        }
      }
    });
    outfitBuilder.dye(z.dye.base, 0, .3, 1, z.mat ?? fabric);
    if (z.pattern === "halves" || outfitBuilder.detail > 2) {
      yield* apply4(z.pattern === "halves" ? z.dye.accent : z.dye.base, 1);
      yield;
      yield* apply4(z.dye.base, -1);
    } else {
      yield* apply4(z.dye.base);
      for (let index = 0; index < 2; index++) {
        outfitBuilder.rnd.next();
      }
    }
    outfitBuilder.dye(top.base, 0, .3, 1, fabric);
    return to;
  };
  const palette = {
    base: top.base,
    trim: top.trim,
    accent: top.accent
  };
  const printableName = athlete.nick.length <= 12 ? athlete.nick : undefined;
  const makePainter = entry => (value, value2, value3, value4, value5) => {
    paintGarmentPattern(value, value2, top.pattern, palette, value4, outfitBuilder.press(garmentPressBase), value5);
    paintSeams(value, value5, value2, value3);
    if (entry.number !== undefined) {
      paintJerseyLettering(value, value4, {
        text: entry.text,
        number: entry.number,
        name: entry.name,
        hood: entry.hood,
        low: topCut.low,
        dye: palette,
        pattern: top.pattern,
        size: (entry.size ?? 1) * sizeScale,
        base: letteringBackground(top),
        e: value5,
        worn: topCut.worn ? outfitBuilder.rnd : undefined
      });
    }
    const value6 = (entry.hem ?? .011) * (topCut.edge ?? 1);
    const value7 = value6 ? top.trim : top.base;
    if (value6) {
      paintGarmentTrim(value, value5, value2, value3.hem, value6, top.trim);
    }
    if (value4.hem < value2.h + .03 && !entry.hood) {
      for (const item2 of [.0052, .0096]) {
        paintClothStitches(value, value5, createOffsetSeamPath(value2, value3.hem, value6 * 1.5 + (value6 ? -.0125 : .009) + item2), shadeColor(value7, colorBrightness(value7) > .5 ? .76 : 1.35));
      }
    }
    if (!entry.hood && !fullyTucked && top.type !== "crop") {
      paintFabricLabel(value, value5, value2, value4.front + .105 * sizeScale, value4.hem - .066 * sizeScale, .03 * sizeScale, .038 * sizeScale, top.trim === top.base ? top.accent : top.trim, top.base, crewCrestPath(athlete.crew, value4.front + .105 * sizeScale, value4.hem - .066 * sizeScale, .0098 * sizeScale));
    }
  };
  const paintSeams = (x, y, z, w) => {
    const apply3 = (first, second) => [w.u(first), z.h - w.v(second)];
    const apply4 = items => quadraticPath(items.map(([item5, item6]) => apply3(item5, item6)));
    for (const item2 of [0, z.w, w.left]) {
      paintGarmentSeam(x, y, polylinePath([[item2, -.01], [item2, z.h + .01]]), top.base);
    }
    if (topCut.seam === "raglan" && w.joint?.sewn) {
      for (const item3 of [0, Math.PI]) {
        for (const item4 of [1, -1]) {
          paintGarmentSeam(x, y, apply4([[item3 + item4 * 1.32, torsoLevel(.7)], [item3 + item4 * 1.12, torsoLevel(.722)], [item3 + item4 * .92, torsoLevel(.748)], [item3 + item4 * .78, .7], [item3 + item4 * .6, .92]]), top.base);
        }
      }
    } else {
      if (top.type !== "tank" && top.type !== "cutoff" && top.type !== "tank_over_tee") {
        paintGarmentSeam(x, y, apply4([-1.3, -.9, -.45, 0, .45, .9, 1.3].map(item5 => [Math.PI + item5, torsoLevel(.739) - .022 * Math.cos(item5)])), top.base);
      }
    }
  };
  outfitBuilder.dye(top.base, 0, .3, 1, fabric);
  const hemMotion = hasWaistShirt ? {
    from: .54,
    o: {
      ...garmentDynamics.jersey,
      stiff: 110,
      bunch: .25,
      bend: {
        at: .5,
        keep: .4,
        most: .8
      }
    },
    shape: value => {
      const value2 = smoothBodyStep(1.25, .7, Math.min(value, 2 * Math.PI - value));
      return {
        flare: value2,
        give: value2
      };
    }
  } : {
    from: hangFrom,
    o: top.type === "tank" && (topCut.long ?? 0) > .01 ? {
      ...garmentDynamics.jersey,
      flare: .34,
      wide: 1.1,
      puff: .2
    } : garmentDynamics.jersey
  };
  let outerLayer = null;
  let sleeveEnd = 0;
  let sleeve;
  const innerPalette = {
    base: top.under ?? shadeColor(top.base, .7),
    trim: top.under ?? top.base,
    accent: top.trim
  };
  const [armLengthScale, sleeveEaseScale] = topCut.arm ?? [1, 1];
  const widthScale = topCut.wide ?? 1;
  const extraLength = topCut.long ?? 0;
  const makeSleeve = (x, y, cuff = false) => ({
    to: Math.min(x * armLengthScale, x > 1 ? 2 : .95),
    loose: y * sleeveEaseScale,
    cuff
  });
  const innerSleeve = makeSleeve(.62, .0125);
  const buildUndershirt = function* (value) {
    const value2 = yield* buildLayer({
      hem: value.hem ?? .47,
      tuck: value.tuck ? () => 1 : undefined,
      front: torsoLevel(.79),
      back: .84,
      sleeve: innerSleeve,
      loose: value.loose ?? .007,
      folds: .35,
      slope: .6,
      dens: 420,
      inner: true,
      dye: {
        ...innerPalette,
        trim: shadeColor(innerPalette.base, .9),
        accent: shadeColor(innerPalette.base, .9)
      }
    }, (x, y, z, w) => {
      fillAtlasPatch(x, y, innerPalette.base);
      value.print?.(x, y, z, w);
    });
    yield;
    sleeveEnd = yield* buildSleeves(value2, innerSleeve, {
      dye: {
        ...innerPalette,
        trim: shadeColor(innerPalette.base, .84)
      },
      band: shadeColor(innerPalette.base, .84),
      folds: .8,
      mat: fabricIndex.cotton
    });
  };
  switch (top.type) {
    case "tank":
      outerLayer = yield* buildLayer({
        hem: .448 - extraLength,
        front: torsoLevel(.772),
        back: .8,
        hole: [mixBodyValue(.67, .62, femininity), .697],
        loose: .0185 * widthScale,
        folds: 1,
        slope,
        tuck: tuckAt,
        hang: hemMotion
      }, makePainter({
        text: top.text,
        number: top.number,
        name: printableName
      }));
      break;
    case "crop":
      sleeve = makeSleeve(.46, .022);
      outerLayer = yield* buildLayer({
        hem: .64 - extraLength,
        front: torsoLevel(.782),
        back: .82,
        sleeve,
        loose: .03 * widthScale,
        folds: .9,
        slope: .12,
        hang: {
          from: .73,
          o: {
            ...garmentDynamics.jersey,
            stiff: 100,
            flare: .9
          }
        },
        side: .846
      }, makePainter({
        text: top.text,
        number: top.number,
        name: printableName,
        size: .72,
        hem: .014
      }));
      yield;
      sleeveEnd = yield* buildSleeves(outerLayer, sleeve, {
        dye: palette,
        pattern: top.pattern,
        band: top.trim
      });
      break;
    case "tee":
      sleeve = makeSleeve(.66, .0175);
      outerLayer = yield* buildLayer({
        hem: .45 - extraLength,
        front: .8,
        back: .842,
        sleeve,
        loose: .0215 * widthScale,
        folds: 1,
        slope,
        tuck: tuckAt,
        hang: hemMotion
      }, makePainter({
        text: top.text,
        number: top.number,
        name: printableName,
        size: .96
      }));
      yield;
      sleeveEnd = yield* buildSleeves(outerLayer, sleeve, {
        dye: palette,
        pattern: top.pattern,
        band: top.trim
      });
      break;
    case "cutoff":
      outerLayer = yield* buildLayer({
        hem: .45 - extraLength,
        front: torsoLevel(.79),
        back: .83,
        hole: [.885, .672],
        arms: "torn",
        loose: .022 * widthScale,
        folds: 1.1,
        slope: .22,
        tuck: tuckAt,
        hang: hemMotion
      }, makePainter({
        text: top.text,
        number: top.number,
        name: printableName,
        hem: 0,
        size: .98
      }));
      break;
    case "longsleeve":
      sleeve = makeSleeve(1.96, .0085, true);
      outerLayer = yield* buildLayer({
        hem: .456 - extraLength,
        front: .815,
        back: .845,
        sleeve,
        loose: .0175 * widthScale,
        folds: 1.1,
        slope,
        tuck: tuckAt,
        hang: hemMotion
      }, makePainter({
        text: top.text,
        number: top.number,
        name: printableName
      }));
      yield;
      sleeveEnd = yield* buildSleeves(outerLayer, sleeve, {
        dye: palette,
        pattern: top.pattern,
        stripe: top.pattern === "sides" ? top.accent : undefined
      });
      break;
    case "tank_over_tee":
      yield* buildUndershirt({
        tuck: !!tuck,
        hem: extraLength < -.02 ? .45 : .47,
        loose: extraLength < -.02 ? .011 : undefined
      });
      yield;
      outerLayer = yield* buildLayer({
        hem: .445 - extraLength,
        front: torsoLevel(.762),
        back: .79,
        hole: [.66, .692],
        over: innerSleeve,
        loose: .017 * widthScale,
        layer: .0072,
        folds: .95,
        slope,
        tuck: tuckAt,
        hang: hemMotion
      }, makePainter({
        text: top.text,
        number: top.number,
        name: printableName
      }));
      break;
    case "hoodie":
    case "hoodie_sl":
      {
        const matches = top.type === "hoodie";
        sleeve = makeSleeve(1.97, .0165, true);
        outerLayer = yield* buildLayer({
          hem: .452 - extraLength,
          front: torsoLevel(.764),
          back: .806,
          side: .8,
          sleeve: matches ? sleeve : undefined,
          hole: matches ? undefined : [.9, .682],
          neck: 0,
          arms: .021,
          loose: .029 * widthScale,
          layer: .003,
          folds: 1.15,
          slope: .16,
          rib: .1,
          calm: makeFoldMask(.5, .585, -1, .95),
          hang: {
            from: hangFrom,
            o: garmentDynamics.fleece
          }
        }, (value, value2, value3, value4, value5) => {
          makePainter({
            text: top.text,
            number: top.number,
            name: printableName,
            hood: true,
            hem: 0,
            size: .92
          })(value, value2, value3, value4, value5);
          paintRibbedCuff(value, value2, value4.hem - .055 * (height / 1.9), value2.h, top.trim, value5);
        });
        yield;
        if (matches) {
          sleeveEnd = yield* buildSleeves(outerLayer, sleeve, {
            dye: palette,
            pattern: top.pattern
          });
        }
        yield;
        buildHood(outfitBuilder, outerLayer, palette, variantFromId(athlete.id, 2) ? "knot" : "tip");
        buildKangarooPocket(outfitBuilder, outerLayer, palette);
        break;
      }
    case "track_jacket":
      {
        sleeve = makeSleeve(1.97, .0125, true);
        outerLayer = yield* buildLayer({
          hem: .459 - extraLength,
          front: .79,
          back: .85,
          sleeve,
          vee: true,
          neck: 0,
          loose: .0215 * widthScale,
          layer: .002,
          folds: .9,
          slope: .2,
          rib: .075,
          hang: {
            from: hangFrom,
            o: garmentDynamics.nylon
          }
        }, (value, value2, value3, value4, value5) => {
          paintGarmentPattern(value, value2, top.pattern, palette, value4, outfitBuilder.press(garmentPressBase), value5);
          paintSeams(value, value5, value2, value3);
          paintJerseyLettering(value, {
            ...value4,
            front: value4.front + .085
          }, {
            number: top.number,
            name: printableName,
            dye: palette,
            pattern: top.pattern,
            size: sizeScale,
            small: .5,
            low: topCut.low,
            base: letteringBackground(top),
            e: value5
          });
          paintRibbedCuff(value, value2, value4.hem - .042 * (height / 1.9), value2.h, top.trim, value5);
        });
        yield;
        sleeveEnd = yield* buildSleeves(outerLayer, sleeve, {
          dye: palette,
          pattern: top.pattern,
          stripe: top.trim
        });
        yield;
        buildJacketZip(outfitBuilder, outerLayer, palette, torsoLevel(.463 - extraLength), .79);
        buildJacketCollar(outfitBuilder, outerLayer, palette);
        outfitBuilder.dye(top.base, 0, .3, 1, fabric);
        break;
      }
    case "vest":
      {
        yield* buildUndershirt({
          loose: .0125,
          hem: .454,
          tuck: fullyTucked,
          print: (x, y, z, w) => {
            if (top.text && top.text.length <= 6 && top.pattern === "solid") {
              paintAthleteNumber(x, top.text, w.front, w.chest + .03, .05 * (height / 1.93), .064 * height, {
                fill: top.trim
              });
            }
          }
        });
        yield;
        const open = (x, y, z) => z > 0 ? mixBodyValue(.02, .05, smoothBodyStep(bodyY(.55), bodyY(.79), y)) * height - Math.abs(x) : -.05 * height;
        const apply = value => value + Math.max(0, -extraLength) * unitBodyValue((.75 - value) / .16);
        outerLayer = yield* buildLayer({
          hem: .478 - extraLength,
          front: .83,
          back: .848,
          hole: [.86, .68],
          over: innerSleeve,
          open,
          neck: .016,
          arms: .016,
          tape: "fold",
          calm: (first, second) => makeFoldMask(.672, .728, .56, 1.02)(first, second) * makeFoldMask(apply(.512), apply(.588), .5, 1.06)(first, second),
          loose: .0165,
          layer: .0085,
          folds: .6,
          slope: .12,
          hang: {
            from: .65,
            o: {
              ...garmentDynamics.nylon,
              stiff: 70,
              flare: .9,
              twist: .35,
              bunch: .85
            },
            at: sleeveArcAngles,
            shape: value => ({
              flare: mixBodyValue(.6, 1, smoothBodyStep(1.6, .6, Math.min(value, 2 * Math.PI - value)))
            })
          }
        }, (drawing, value, value2, value3, value4) => {
          paintGarmentPattern(drawing, value, top.pattern, palette, value3, outfitBuilder.press(garmentPressBase), value4);
          const size = sizeScale;
          paintSeams(drawing, value4, value, value2);
          if (top.pattern === "chestband") {
            paintChestBand(drawing, value4, value, -.01, value3.chest - .08, value.w + .02, .092 * size, top.accent);
            for (const item2 of [value3.front, value3.back]) {
              for (const item3 of [-1, 1]) {
                const value5 = item2 + item3 * .105 * size;
                drawing.fillStyle = top.trim;
                drawing.fillRect(value5 - .026, -.01, .052, value3.chest - .05);
                paintChestBand(drawing, value4, value, value5 - .017, -.01, .034, value3.chest - .05, top.accent);
              }
            }
          }
          paintJerseyLettering(drawing, {
            ...value3,
            front: -9
          }, {
            text: undefined,
            number: top.number,
            name: top.text,
            dye: palette,
            pattern: top.pattern,
            size,
            base: letteringBackground(top),
            e: value4
          });
          if (top.pattern === "chestband") {
            paintChestBand(drawing, value4, value, -.01, value3.hem - .13, value.w + .02, .06, top.accent);
          }
          paintGarmentTrim(drawing, value4, value, value2.hem, .0105, top.trim);
        });
        yield;
        const outerLayer2 = outerLayer;
        outerLayer2.cling(layers[0].all, value => .45 * smoothBodyStep(.5, 1.3, Math.min(value < 0 ? -value : value, 2 * Math.PI - value)));
        const matches2 = top.pattern === "chestband";
        const apply2 = value => mixBodyValue(.02, .05, smoothBodyStep(torsoLevel(.55), torsoLevel(.79), value)) * height + .0085 * sizeScale;
        for (const item of [1, -1]) {
          buildVestPocket(outfitBuilder, outerLayer2, item, {
            q: [torsoLevel(.672), torsoLevel(.728)],
            a: [.56, 1.02],
            base: shadeColor(top.base, .95),
            flap: matches2 ? top.trim : shadeColor(top.base, .95),
            stud: matches2 ? silverStud : goldStud,
            pointed: !matches2,
            pleat: !matches2
          });
          buildVestPocket(outfitBuilder, outerLayer2, item, {
            q: [torsoLevel(apply(.512)), torsoLevel(apply(.588))],
            a: [.5, 1.06],
            base: shadeColor(top.base, .95),
            flap: shadeColor(top.base, .95),
            stud: matches2 ? silverStud : goldStud
          });
        }
        buildStudRows(outfitBuilder, outerLayer2, [.5, .56, .62, .68, .735].map(item2 => torsoLevel(apply(item2))), apply2, .0058 * sizeScale, matches2 ? silverStud : goldStud);
        outfitBuilder.dye(top.base, 0, .3, 1, fabric);
        break;
      }
    case "overalls":
      {
        yield* buildUndershirt({
          loose: .011,
          hem: .55
        });
        yield;
        outerLayer = yield* buildLayer({
          hem: .535,
          front: .9,
          back: .9,
          side: .9,
          open: (x, y, z) => {
            const value = Math.abs(x);
            if (z > 0) {
              return Math.min(Math.max(value - .068 * height - .02 * height * smoothBodyStep(bodyY(.62), bodyY(.56), y), y - bodyY(.732)), y - bodyY(.575) - .02 * height * smoothBodyFalloff(value, .1 * height, .05 * height));
            }
            return Math.min(Math.max(value - .075 * height + (y - bodyY(.58)) * .42, y - bodyY(.67)), y - bodyY(.58));
          },
          neck: 0,
          arms: .0135,
          tape: "fold",
          dye: {
            base: top.base,
            trim: shadeColor(top.base, .94),
            accent: shadeColor(top.base, 1.3)
          },
          calm: makeFoldMask(.635, .713, -1, .52),
          loose: .0145,
          layer: .0085,
          folds: .35,
          slope: .3
        }, (value, value2, value3, value4, value5) => {
          paintGarmentPattern(value, value2, top.pattern, palette, value4, outfitBuilder.press(garmentPressBase), value5);
        });
        yield;
        outfitBuilder.dye(top.trim, 0, .3, 1, fabric);
        buildOverallBib(outfitBuilder, outerLayer, palette, top.text ?? "", top.number);
        buildOverallStraps(outfitBuilder, outerLayer, top.base, torsoLevel(.732), .0165 * height);
        outfitBuilder.dye(top.base, 0, .3, 1, fabricIndex.denim);
        break;
      }
  }
  return {
    worn: layers,
    bare: maxHangY,
    coat: coatClearance,
    cover: coversTorso,
    under: insetFactor,
    arm: sleeveEnd ? sleeveEnd - (sleeveEnd > body.d.upperArm ? .03 : .055) * height : -1
  };
}
function letteringBackground(top) {
  if (top.pattern === "chestband") {
    return top.accent;
  }
  return top.base;
}
function paintNeckTrim(ctx, patch, reliefCtx, color, trim, style) {
  fillAtlasPatch(ctx, patch, color);
  if (style === "rib") {
    ctx.fillStyle = shadeColor(color, .8);
    for (let index = 0; index < patch.w; index += .0062) {
      ctx.fillRect(index, 0, .0019, patch.h);
      for (const [item, item2] of [[.0036, -.3], [.0018, -.8]]) {
        reliefCtx.fillStyle = reliefColor(item2);
        reliefCtx.fillRect(index + 95e-5 - item / 2, 0, item, patch.h);
      }
    }
  } else {
    if (style === "pipe") {
      ctx.fillStyle = trim;
      ctx.fillRect(-.01, 8e-4, patch.w + .02, .0046);
      reliefCtx.fillStyle = reliefColor(.7);
      reliefCtx.fillRect(-.01, 8e-4, patch.w + .02, .0046);
    }
  }
  paintGarmentSeam(ctx, reliefCtx, polylinePath([[0, -.01], [0, patch.h], [patch.w, patch.h + .01], [patch.w, -.01]]), color);
  for (const item3 of style === "fold" ? [.0028, .0112] : [style === "rib" ? .0026 : .0082]) {
    paintClothStitches(ctx, reliefCtx, polylinePath([[0, item3], [patch.w, item3]]), shadeColor(color, colorBrightness(color) > .5 ? .74 : 1.35));
  }
}
// Build tops before bottoms, mask torso skin under a top or more than 3% of body height below the waist, and take the larger inset where layers overlap.
function* buildGarmentCoverage(outfitBuilder, athlete) {
  const {
    b: body
  } = outfitBuilder;
  const height = body.h;
  const topCoverage = yield* buildTopLayers(outfitBuilder, athlete);
  yield;
  const bottomCoverage = yield* buildBottomLayers(outfitBuilder, athlete, topCoverage.worn, topCoverage.bare);
  const waistY = body.y(waistLevelForBody(body));
  const torsoCutoffY = waistY - .03 * height;
  return {
    ...bottomCoverage,
    coat: topCoverage.coat,
    arm: topCoverage.arm,
    under: (value, value2, value3, value4, value5) => Math.max(topCoverage.under(value, value2, value3, value4, value5), 2 * unitBodyValue((waistY - .004 * height - value4) / (.02 * height))),
    torso: (value, value2, value3, value4, value5) => value4 < torsoCutoffY || topCoverage.cover(value, value2, value3, value4, value5),
    over: (first, second) => topCoverage.worn.reduce((first2, second2) => Math.max(first2, second2.r0(first, second)), 0)
  };
}

export { buildGarmentCoverage }
