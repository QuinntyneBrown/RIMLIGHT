// Fit the cut and hem to the lower body. See issues 075.

import { AppearanceRandom, mixBodyValue, smoothBodyFalloff, smoothBodyStep, unitBodyValue } from './fields.js'
import { fabricByGarment, garmentDynamics, waistLevelForBody } from './fabric.js'
import { ankleFolds, backKneeFolds, diagonalLegFold, frontTrouserFolds, garmentHalfTurn, hemFolds, hipFolds, legFitAtAngle, openLegFolds, pairedLegFolds, sideKneeFolds, varyFold } from './trouser-folds.js'
import { colorBrightness, shadeColor } from './atlas.js'
import { fabricIndex } from './weave.js'
import { buildBottomMesh } from './trousers.js'
import { paintGarmentPattern, paintGarmentTrim, paintHemStitch } from './lettering.js'
import { buildCargoPockets, buildDrawstring, buildTights, buildTrackSnaps, paintElasticBand, paintGatherShadows, paintLegCrest, paintLegNumber, paintSideSeams, paintTrackSlit } from './pockets.js'
import { sockOverlapFactor, sockStartDistance } from './footwear.js'
import { applySleeveDepthBias } from './arm-depth.js'
import { athleteBoneIndex } from './skeleton.js'

// Fit bottoms under overlapping tops and return the leg skin start, hem, opening depth and radial inset, accounting for tights and open cuffs.
function* buildBottomLayers(outfitBuilder, athlete, topLayers, maxHangY) {
  const {
    b: body
  } = outfitBuilder;
  const {
    top,
    bottom
  } = athlete.look;
  const height = body.h;
  body.spec.belly;
  const kneeClearanceRatio = Math.max(0, ...athlete.look.acc.map(event => event.type.startsWith("knee") ? .0155 : event.type.startsWith("legsleeve") ? .0085 : 0));
  const wear = bottom.wear ?? {};
  const {
    thigh: thighLength,
    shin: shinLength
  } = body.d;
  const palette = {
    base: bottom.base,
    trim: bottom.trim,
    accent: bottom.accent
  };
  const thighRatio = thighLength / height;
  const shinRatio = shinLength / height;
  const trackPantsRatio = thighRatio + shinRatio * .965;
  const seed = Math.floor(outfitBuilder.rnd.next() * 1e9);
  const wearRandom = new AppearanceRandom(seed + 5);
  const bottomCut = {
    shorts: {
      to: thighLength * .92,
      wide: {
        inn: .008,
        out: .027,
        front: .018,
        back: .017,
        edge: .005
      },
      deep: .0155,
      crisp: 1.7,
      rows: 18,
      from: .28,
      o: garmentDynamics.shorts,
      folds: value4 => [...openLegFolds(value4, thighRatio * .92, .038), ...hemFolds(value4, thighRatio * .92, .018, 4), ...hipFolds(value4, .015), diagonalLegFold(value4, .095, .018, value4.range(.3, .8))]
    },
    long_shorts: {
      to: thighLength + shinLength * .17,
      wide: {
        inn: .01,
        out: .034,
        front: .023,
        back: .022,
        edge: .007
      },
      deep: .0195,
      crisp: 1.6,
      rows: 20,
      from: .34,
      o: garmentDynamics.shorts,
      folds: value4 => [...openLegFolds(value4, thighRatio + shinRatio * .17, .045), ...hemFolds(value4, thighRatio + shinRatio * .17, .022, 4), ...hipFolds(value4, .017), diagonalLegFold(value4, .1, .022, value4.range(.5, .9)), diagonalLegFold(value4, .185, .022, value4.range(.4, .8)), {
        from: [-1.1, varyFold(value4, thighRatio - .03, .01)],
        to: [varyFold(value4, .9, .2), varyFold(value4, thighRatio - .012, .01)],
        w: .018,
        d: .7,
        bow: -.01
      }]
    },
    short_shorts: {
      to: thighLength * .6,
      wide: {
        inn: .004,
        out: .017,
        front: .014,
        back: .012,
        edge: .005
      },
      deep: .0115,
      crisp: 1.5,
      rows: 15,
      from: .24,
      o: {
        ...garmentDynamics.shorts,
        give: .006,
        stiff: 110,
        flare: .36
      },
      folds: value4 => [...openLegFolds(value4, thighRatio * .6, .032), ...hemFolds(value4, thighRatio * .6, .018, 2), ...hipFolds(value4, .013)]
    },
    tights_shorts: {
      to: thighLength * .62,
      wide: {
        inn: .004,
        out: .017,
        front: .0145,
        back: .012,
        edge: .005
      },
      deep: .0105,
      crisp: 1.5,
      rows: 13,
      from: .24,
      o: {
        ...garmentDynamics.shorts,
        give: .006,
        stiff: 110,
        flare: .3
      },
      folds: value4 => [...openLegFolds(value4, thighRatio * .62, .032), ...hemFolds(value4, thighRatio * .62, .018, 2), ...hipFolds(value4, .013)]
    },
    cargo_shorts: {
      to: thighLength * 1.08,
      wide: {
        inn: .009,
        out: .029,
        front: .02,
        back: .02,
        edge: .009
      },
      deep: .0155,
      crisp: 2,
      rows: 18,
      from: .34,
      o: garmentDynamics.canvas,
      folds: value4 => [...openLegFolds(value4, thighRatio * 1.08, .042).filter((item, index2) => index2 !== 2), ...hipFolds(value4, .015), {
        from: [-1.2, varyFold(value4, thighRatio * .86, .01)],
        to: [varyFold(value4, .7, .2), varyFold(value4, thighRatio * .94, .01)],
        w: .017,
        d: .9,
        bow: -.006
      }, {
        from: [4.4, varyFold(value4, thighRatio * .88, .01)],
        to: [varyFold(value4, 2.5, .2), varyFold(value4, thighRatio * .97, .01)],
        w: .017,
        d: .9,
        bow: .006
      }]
    },
    joggers: {
      to: thighLength + shinLength * .93,
      wide: {
        inn: .009,
        out: .02,
        front: .015,
        back: .015,
        edge: .004
      },
      deep: .0155,
      crisp: 1.45,
      rows: 22,
      from: 0,
      o: null,
      folds: value4 => [...hipFolds(value4, .018), {
        from: [varyFold(value4, 1.1, .1), .045],
        to: [varyFold(value4, -.6, .2), varyFold(value4, thighRatio * .86, .015)],
        w: .034,
        d: .85,
        bow: .016
      }, {
        from: [2.4, .08],
        to: [varyFold(value4, 3.9, .2), varyFold(value4, thighRatio * .8, .015)],
        w: .034,
        d: .75,
        bow: -.012
      }, ...sideKneeFolds(value4, thighRatio, .014), {
        from: [varyFold(value4, 1.1, .15), thighRatio + shinRatio * .16],
        to: [varyFold(value4, .1, .2), thighRatio + shinRatio * .72],
        w: .026,
        d: .8,
        bow: .01
      }, ...ankleFolds(value4, thighRatio + shinRatio * .93 - .047, .02, 5, .0155)]
    },
    track_pants: {
      to: thighLength + shinLength * .965,
      wide: {
        inn: .0095,
        out: .021,
        front: .016,
        back: .016,
        edge: .004
      },
      deep: .0145,
      crisp: 2.2,
      rows: 22,
      from: .5,
      o: {
        ...garmentDynamics.legs,
        stiff: 230,
        puff: .2,
        flare: .13,
        wide: 1.06
      },
      folds: value4 => [...hipFolds(value4, .016), {
        from: [varyFold(value4, 1.1, .1), .045],
        to: [varyFold(value4, -.6, .2), varyFold(value4, thighRatio * .92, .015)],
        w: .03,
        d: .95,
        bow: .018
      }, {
        from: [2.4, .08],
        to: [varyFold(value4, 3.9, .2), varyFold(value4, thighRatio * .84, .015)],
        w: .03,
        d: .8,
        bow: -.014
      }, ...sideKneeFolds(value4, thighRatio, .013), {
        from: [varyFold(value4, 1.3, .15), thighRatio + shinRatio * .1],
        to: [varyFold(value4, .2, .2), thighRatio + shinRatio * .76],
        w: .024,
        d: .95,
        bow: .014
      }, {
        from: [varyFold(value4, 2.3, .15), thighRatio + shinRatio * .22],
        to: [varyFold(value4, 3.5, .2), thighRatio + shinRatio * .84],
        w: .024,
        d: .8,
        bow: -.012
      }, {
        from: [-1.4, trackPantsRatio - .026],
        to: [varyFold(value4, 1.2, .2), trackPantsRatio - .02],
        w: .014,
        d: 1.1,
        bow: -.014,
        kind: "even"
      }, {
        from: [varyFold(value4, 1.6, .2), trackPantsRatio - .06],
        to: [varyFold(value4, -1.1, .2), trackPantsRatio - .05],
        w: .015,
        d: .9,
        bow: -.012
      }]
    }
  }[bottom.type];
  const swingStart = bottomCut.to * bottomCut.from;
  const longPants = bottomCut.to > thighLength * 1.5;
  const isJoggers = bottom.type === "joggers";
  const isTrackPants = bottom.type === "track_pants";
  const isCargo = bottom.type === "cargo_shorts";
  const shortCut = bottom.type === "short_shorts" || bottom.type === "tights_shorts";
  const cuffHeight = isJoggers ? .032 * height : 0;
  const waistLevel = waistLevelForBody(body);
  const waistbandHeight = .023 * height;
  const waistbandEndDistance = body.d.hipsY - body.d.hipDrop - body.y(waistLevel) + waistbandHeight;
  const hemTug = wear.tug ?? [wearRandom.next() < .5 ? 0 : 1, wearRandom.range(.002, .012)];
  const overlappingTops = top.type === "overalls" ? topLayers.slice(1) : topLayers.filter(item => Math.min(item.tuck(0), item.tuck(garmentHalfTurn)) < .5);
  const lowestFrontHemY = Math.min(9, ...overlappingTops.map(item => body.y(.5) + item.hemAt(0) * outfitBuilder.trunk.unit));
  const waistExposed = lowestFrontHemY > body.y(waistLevel) || overlappingTops.every(item => item.tuck(0) > .5);
  const waistEaseRatio = topLayers.some(item => item.tuck(0) + item.tuck(garmentHalfTurn / 2) + item.tuck(-garmentHalfTurn / 2) > .5) ? .0085 : .0065;
  const seamColor = shadeColor(bottom.base, colorBrightness(bottom.base) < .2 ? 1.35 : .62);
  const stitchColor = shadeColor(bottom.base, colorBrightness(bottom.base) < .35 ? 1.5 : .7);
  const trimColor = bottom.trim === bottom.base ? shadeColor(bottom.base, .75) : bottom.trim;
  const cuffOpening = value4 => isTrackPants ? (wear.open?.[value4] ?? 0) * height : 0;
  const fabric = wear.satin ? fabricIndex.satin : fabricByGarment[bottom.type];
  const complexPattern = !["solid", "sides", "fade", "pinstripes"].includes(bottom.pattern);
  const badgePlacement = outfitBuilder.detail < 2 || isCargo ? null : [longPants ? .11 * height : bottomCut.to - (shortCut ? .034 : .05) * height, longPants ? .0095 * height : (shortCut ? .0085 : .0125) * height];
  if (fabric === fabricIndex.satin) {
    outfitBuilder.dye(bottom.base, .45, .4, 1, fabric);
  } else {
    outfitBuilder.dye(bottom.base, 0, .3, 1, fabric);
  }
  const firstVertex = outfitBuilder.g.nv;
  const bottomLayer = yield* buildBottomMesh(outfitBuilder, {
    under: overlappingTops,
    bare: maxHangY,
    to: bottomCut.to,
    waist: waistLevel,
    crotch: longPants ? .058 : shortCut ? .057 : .064,
    deep: bottomCut.deep * height,
    crisp: bottomCut.crisp,
    rows: bottomCut.rows,
    dens: longPants ? 480 : 620,
    cuff: cuffHeight,
    lining: .05,
    folds: [0, 1].map(item => {
      const appearanceRandom = new AppearanceRandom(seed + item * 77);
      const items = bottomCut.folds(appearanceRandom);
      if (item === hemTug[0] && hemTug[1] > .01 && !longPants) {
        items.push(...pairedLegFolds(appearanceRandom, .128));
      }
      if (waistExposed) {
        items.push({
          from: [1.02, -.05],
          to: [1.5, .012],
          w: .012,
          d: .7,
          bow: .004,
          kind: "even"
        });
      }
      return items;
    }),
    bends: outfitBuilder.detail ? [0, 1].map(item => {
      const appearanceRandom = new AppearanceRandom(seed + 9 + item * 77);
      return [...frontTrouserFolds(appearanceRandom, longPants ? .017 : shortCut ? .013 : .016, !shortCut), ...(longPants ? backKneeFolds(appearanceRandom, thighRatio, .014) : [])];
    }) : undefined,
    calm: isCargo ? (first, second) => 1 - .8 * smoothBodyStep(.72, .95, second) * smoothBodyStep(2.42, 2.2, second) * smoothBodyStep(thighLength * .3, thighLength * .38, first) * smoothBodyStep(thighLength * .96, thighLength * .86, first) : undefined,
    swing: bottomCut.o ? {
      from: swingStart,
      o: kneeClearanceRatio ? {
        ...bottomCut.o,
        give: .002
      } : bottomCut.o
    } : undefined,
    over: kneeClearanceRatio && !longPants ? (first, second) => kneeClearanceRatio * height * smoothBodyStep(.058 * height, .032 * height, Math.abs(first - thighLength)) * smoothBodyStep(.3, .75, Math.cos(second)) : undefined,
    slope: value4 => {
      const sine = Math.sin(value4);
      const cosine = Math.cos(value4);
      return sine * sine * (sine > 0 ? longPants ? .12 : .03 : .3) + cosine * cosine * (cosine > 0 ? longPants ? .1 : .05 : longPants ? .2 : .14);
    },
    ease: (first, second) => {
      const value4 = legFitAtAngle(bottomCut.wide, second);
      const value5 = .0045 * smoothBodyFalloff(first, waistbandEndDistance + .022 * height, .03 * height) - .002 * smoothBodyStep(waistbandEndDistance, waistbandEndDistance - .004 * height, first);
      if (!longPants) {
        return height * (mixBodyValue(waistEaseRatio, value4, Math.pow(unitBodyValue((first - .03 * height) / (bottomCut.to - .03 * height)), .8)) + value5);
      }
      const value6 = mixBodyValue(value4, .0115, smoothBodyStep(thighLength * .7, thighLength + shinLength * .25, first));
      return height * (mixBodyValue(waistEaseRatio, value6 + (isJoggers ? .012 * smoothBodyStep(bottomCut.to - .12 * height, bottomCut.to - cuffHeight - .012 * height, first) : .004 * smoothBodyStep(thighLength + shinLength * .5, bottomCut.to, first) + .013 * Math.max(0, Math.cos(second)) * smoothBodyStep(thighLength + shinLength * .75, bottomCut.to, first)), smoothBodyStep(-.03 * height, thighLength * .7, first)) + value5);
    },
    lift: longPants ? undefined : (first, second) => height * (.004 + .0045 * Math.cos(second) - .003 * Math.sin(second + first * .8) + (first === hemTug[0] ? hemTug[1] : 0) + (shortCut ? .013 * smoothBodyFalloff(second, garmentHalfTurn / 2, .8) + .029 * smoothBodyFalloff(second, -garmentHalfTurn / 2, .7) : 0)),
    slit: outfitBuilder.detail < 2 || isJoggers || shortCut || isCargo ? undefined : value4 => isTrackPants ? cuffOpening(value4) ? [garmentHalfTurn / 2, .018 * height, cuffOpening(value4)] : null : [garmentHalfTurn / 2, .0085 * height, .036 * height],
    paint: (value4, value5, value6, value7, value8, value9) => {
      const options2 = {
        front: value5.w * .25,
        back: value5.w * .75,
        sides: [value5.w * .5],
        chest: value5.h * .4,
        hem: value5.h - .004,
        panel: value5.w * .4,
        bottom: true
      };
      const value10 = outfitBuilder.press(5);
      paintGarmentPattern(value4, value5, bottom.pattern, palette, options2, value10);
      paintSideSeams(value4, value6, value5, value7, seamColor, bottom.pattern === "sides");
      if (longPants) {
        if (isTrackPants) {
          paintHemStitch(value4, value5, value5.h - .022, stitchColor, value6);
        }
      } else {
        const value11 = bottom.pattern === "waves" || bottom.pattern === "fade" || isCargo;
        const value12 = isCargo ? .014 : shortCut ? .0075 : .011;
        for (const item of [value7.hem, value7.slit]) {
          paintGarmentTrim(value4, value6, value5, item, value12, value11 ? shadeColor(bottom.base, .9) : bottom.trim);
        }
        paintHemStitch(value4, value5, value5.h - .004 - value12 * 1.5 - (isCargo ? -.004 : .0075), stitchColor, value6);
      }
      if (badgePlacement) {
        const [value13, value14] = value8.xy(bottom.pattern === "sides" && !longPants ? .12 : .5, badgePlacement[0]);
        const value15 = badgePlacement[1];
        if (longPants || shortCut || !value9) {
          paintLegCrest(value4, value6, value5, athlete.crew, value13, value14, value15, bottom, complexPattern);
        } else {
          if (!complexPattern && athlete.look.top.number) {
            paintLegNumber(value4, value6, athlete.look.top.number, value13, value14, .03 * height, bottom);
          }
        }
      }
      value8.draw(value4, value6, value5, bottom.base);
      if (isTrackPants) {
        paintTrackSlit(value4, value6, value5, value7, value8, wear.snaps ? null : .062 * height, bottomCut.to);
      }
      if (isJoggers) {
        paintElasticBand(value4, value6, value5, value5.h - .004 - cuffHeight, value5.h - .004, trimColor);
        paintGatherShadows(value4, value6, value5, value10, value5.h - .004 - cuffHeight, -.026);
      }
      if (waistExposed) {
        paintGatherShadows(value4, value6, value5, value10, waistbandHeight + .004, .05);
      }
      paintElasticBand(value4, value6, value5, .004, .004 + waistbandHeight, trimColor);
    }
  });
  if (fabric === fabricIndex.satin) {
    const {
      srf,
      pos,
      nv
    } = outfitBuilder.g;
    const value = body.d.hipsY - body.d.hipDrop;
    for (let index = firstVertex; index < nv; index++) {
      srf[index * 3] *= 1 - smoothBodyStep(0, -.03 * height, pos[index * 3 + 2]) * smoothBodyStep(value - .13 * height, value - .08 * height, pos[index * 3 + 1]);
    }
  }
  if (isCargo) {
    yield;
    buildCargoPockets(outfitBuilder, bottomLayer, bottom.base, trimColor, bottom.accent, stitchColor, wear.flap);
    yield;
  }
  if (isTrackPants && outfitBuilder.detail > 1) {
    buildTrackSnaps(outfitBuilder, bottomLayer, bottomCut.to, cuffOpening, wear.snaps ? bottom.trim : null);
  }
  if (outfitBuilder.detail && (waistExposed || wear.lace) && !athlete.look.acc.some(event => event.type === "apron")) {
    buildDrawstring(outfitBuilder, bottomLayer, waistExposed ? body.y(waistLevel) - waistbandHeight * .5 : lowestFrontHemY + .008 * height, wear.lace ?? (waistExposed ? [.05, .065] : [.034, .045]), waistExposed, colorBrightness(bottom.trim) > .5 || bottom.trim === bottom.base ? "#f6efe0" : bottom.trim);
  }
  yield;
  const openingDepth = longPants ? 0 : .05 * height;
  const hemDistance = longPants ? bottomCut.to : bottomCut.to - (.0075 + hemTug[1] + .3 * bottomCut.deep + (shortCut ? .013 : 0)) * height;
  const legInset = (first, second) => longPants ? 0 : .02 * height * smoothBodyStep(hemDistance - openingDepth - .02 * height, hemDistance - openingDepth - .06 * height, first) * mixBodyValue(.6, 1, smoothBodyStep(-.5, .4, Math.cos(second)));
  let legSkinStart = longPants ? bottomCut.to - .035 * height - Math.max(cuffOpening(0), cuffOpening(1)) : Math.max(bottomCut.to - .11 * height, swingStart + .035 * height);
  if (bottom.type === "tights_shorts") {
    const minValue = Math.min(thighLength + shinLength * .93, sockStartDistance(outfitBuilder, athlete.look.shoes, bottomCut.to) + sockOverlapFactor * height);
    const value2 = bottom.under ?? shadeColor(bottom.base, .6);
    const value3 = outfitBuilder.g.begin();
    buildTights(outfitBuilder, legSkinStart, minValue, value2, bottom.trim === value2 ? bottom.base : bottom.trim, new AppearanceRandom(seed + 9), (first, second) => height * (.0022 - .018 * smoothBodyStep(hemDistance - openingDepth, hemDistance - openingDepth - .03 * height, first)) - legInset(first, second));
    applySleeveDepthBias(outfitBuilder.g, outfitBuilder.g.end(value3), outfitBuilder.skel.bind[athleteBoneIndex.thighL], hemDistance);
    legSkinStart = minValue - .02 * height;
  }
  return {
    leg: legSkinStart,
    hem: hemDistance,
    open: openingDepth,
    lap: legInset
  };
}

export { buildBottomLayers }
