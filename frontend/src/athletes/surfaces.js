// Body surfaces and garment coverage. See issues 074, 075.

import { AppearanceRandom, colorBrightness, proportionsHelper1, proportionsHelper2, proportionsHelper23, proportionsHelper24, proportionsHelper25, proportionsHelper28, proportionsHelper29, proportionsHelper30, proportionsHelper4, proportionsHelper5, proportionsHelper6, proportionsHelper7, proportionsLimit16, proportionsLimit19, proportionsSettings2, shadeColor } from './proportions.js'
import { FeaturesController3, featuresHelper17, featuresHelper18, featuresHelper19, featuresHelper21, featuresHelper43, featuresHelper44, featuresHelper51, featuresHelper56, featuresHelper57, featuresHelper58, featuresHelper59, featuresHelper60, featuresHelper61, featuresHelper62, featuresHelper69, featuresHelper75, featuresHelper77, featuresHelper78, featuresHelper79, featuresHelper82, featuresHelper83, featuresLimit4, featuresLimit5, featuresResult2, featuresResult3, featuresSettings6, featuresSettings7, featuresSettings8 } from './features.js'
import { ClothingController1, buildBottomMesh, clothingHelper16, clothingHelper19, clothingHelper20, clothingHelper51, clothingHelper55, clothingHelper56, clothingHelper57, clothingHelper58, clothingHelper59, clothingHelper60, clothingHelper61, clothingHelper62, clothingHelper63, clothingHelper64, clothingHelper65, clothingLimit11, clothingText6, clothingValue4, clothingValue7, createOffsetSeamPath, paintGarmentPattern, paintGarmentSeam, paintGarmentTrim, paintJerseyLettering, strokeGarmentEdges } from './clothing.js'
import { skeletonHelper1, skeletonHelper2, skeletonHelper4, skeletonHelper8 } from './skeleton.js'
import { facesValue1 } from './faces.js'
import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three'
import { floorOverlays } from '../presentation/floor-overlays.js'
import surfacesSource2 from '../shaders/surfacesSource2.glsl?raw'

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
      o: featuresSettings8.shorts,
      folds: value4 => [...clothingHelper57(value4, thighRatio * .92, .038), ...clothingHelper60(value4, thighRatio * .92, .018, 4), ...clothingHelper61(value4, .015), clothingHelper58(value4, .095, .018, value4.range(.3, .8))]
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
      o: featuresSettings8.shorts,
      folds: value4 => [...clothingHelper57(value4, thighRatio + shinRatio * .17, .045), ...clothingHelper60(value4, thighRatio + shinRatio * .17, .022, 4), ...clothingHelper61(value4, .017), clothingHelper58(value4, .1, .022, value4.range(.5, .9)), clothingHelper58(value4, .185, .022, value4.range(.4, .8)), {
        from: [-1.1, clothingHelper56(value4, thighRatio - .03, .01)],
        to: [clothingHelper56(value4, .9, .2), clothingHelper56(value4, thighRatio - .012, .01)],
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
        ...featuresSettings8.shorts,
        give: .006,
        stiff: 110,
        flare: .36
      },
      folds: value4 => [...clothingHelper57(value4, thighRatio * .6, .032), ...clothingHelper60(value4, thighRatio * .6, .018, 2), ...clothingHelper61(value4, .013)]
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
        ...featuresSettings8.shorts,
        give: .006,
        stiff: 110,
        flare: .3
      },
      folds: value4 => [...clothingHelper57(value4, thighRatio * .62, .032), ...clothingHelper60(value4, thighRatio * .62, .018, 2), ...clothingHelper61(value4, .013)]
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
      o: featuresSettings8.canvas,
      folds: value4 => [...clothingHelper57(value4, thighRatio * 1.08, .042).filter((item, index2) => index2 !== 2), ...clothingHelper61(value4, .015), {
        from: [-1.2, clothingHelper56(value4, thighRatio * .86, .01)],
        to: [clothingHelper56(value4, .7, .2), clothingHelper56(value4, thighRatio * .94, .01)],
        w: .017,
        d: .9,
        bow: -.006
      }, {
        from: [4.4, clothingHelper56(value4, thighRatio * .88, .01)],
        to: [clothingHelper56(value4, 2.5, .2), clothingHelper56(value4, thighRatio * .97, .01)],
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
      folds: value4 => [...clothingHelper61(value4, .018), {
        from: [clothingHelper56(value4, 1.1, .1), .045],
        to: [clothingHelper56(value4, -.6, .2), clothingHelper56(value4, thighRatio * .86, .015)],
        w: .034,
        d: .85,
        bow: .016
      }, {
        from: [2.4, .08],
        to: [clothingHelper56(value4, 3.9, .2), clothingHelper56(value4, thighRatio * .8, .015)],
        w: .034,
        d: .75,
        bow: -.012
      }, ...clothingHelper64(value4, thighRatio, .014), {
        from: [clothingHelper56(value4, 1.1, .15), thighRatio + shinRatio * .16],
        to: [clothingHelper56(value4, .1, .2), thighRatio + shinRatio * .72],
        w: .026,
        d: .8,
        bow: .01
      }, ...clothingHelper65(value4, thighRatio + shinRatio * .93 - .047, .02, 5, .0155)]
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
        ...featuresSettings8.legs,
        stiff: 230,
        puff: .2,
        flare: .13,
        wide: 1.06
      },
      folds: value4 => [...clothingHelper61(value4, .016), {
        from: [clothingHelper56(value4, 1.1, .1), .045],
        to: [clothingHelper56(value4, -.6, .2), clothingHelper56(value4, thighRatio * .92, .015)],
        w: .03,
        d: .95,
        bow: .018
      }, {
        from: [2.4, .08],
        to: [clothingHelper56(value4, 3.9, .2), clothingHelper56(value4, thighRatio * .84, .015)],
        w: .03,
        d: .8,
        bow: -.014
      }, ...clothingHelper64(value4, thighRatio, .013), {
        from: [clothingHelper56(value4, 1.3, .15), thighRatio + shinRatio * .1],
        to: [clothingHelper56(value4, .2, .2), thighRatio + shinRatio * .76],
        w: .024,
        d: .95,
        bow: .014
      }, {
        from: [clothingHelper56(value4, 2.3, .15), thighRatio + shinRatio * .22],
        to: [clothingHelper56(value4, 3.5, .2), thighRatio + shinRatio * .84],
        w: .024,
        d: .8,
        bow: -.012
      }, {
        from: [-1.4, trackPantsRatio - .026],
        to: [clothingHelper56(value4, 1.2, .2), trackPantsRatio - .02],
        w: .014,
        d: 1.1,
        bow: -.014,
        kind: "even"
      }, {
        from: [clothingHelper56(value4, 1.6, .2), trackPantsRatio - .06],
        to: [clothingHelper56(value4, -1.1, .2), trackPantsRatio - .05],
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
  const waistLevel = featuresHelper60(body);
  const waistbandHeight = .023 * height;
  const waistbandEndDistance = body.d.hipsY - body.d.hipDrop - body.y(waistLevel) + waistbandHeight;
  const hemTug = wear.tug ?? [wearRandom.next() < .5 ? 0 : 1, wearRandom.range(.002, .012)];
  const overlappingTops = top.type === "overalls" ? topLayers.slice(1) : topLayers.filter(item => Math.min(item.tuck(0), item.tuck(clothingValue7)) < .5);
  const lowestFrontHemY = Math.min(9, ...overlappingTops.map(item => body.y(.5) + item.hemAt(0) * outfitBuilder.trunk.unit));
  const waistExposed = lowestFrontHemY > body.y(waistLevel) || overlappingTops.every(item => item.tuck(0) > .5);
  const waistEaseRatio = topLayers.some(item => item.tuck(0) + item.tuck(clothingValue7 / 2) + item.tuck(-clothingValue7 / 2) > .5) ? .0085 : .0065;
  const seamColor = shadeColor(bottom.base, colorBrightness(bottom.base) < .2 ? 1.35 : .62);
  const stitchColor = shadeColor(bottom.base, colorBrightness(bottom.base) < .35 ? 1.5 : .7);
  const trimColor = bottom.trim === bottom.base ? shadeColor(bottom.base, .75) : bottom.trim;
  const cuffOpening = value4 => isTrackPants ? (wear.open?.[value4] ?? 0) * height : 0;
  const fabric = wear.satin ? proportionsSettings2.satin : featuresSettings6[bottom.type];
  const complexPattern = !["solid", "sides", "fade", "pinstripes"].includes(bottom.pattern);
  const badgePlacement = outfitBuilder.detail < 2 || isCargo ? null : [longPants ? .11 * height : bottomCut.to - (shortCut ? .034 : .05) * height, longPants ? .0095 * height : (shortCut ? .0085 : .0125) * height];
  if (fabric === proportionsSettings2.satin) {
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
        items.push(...clothingHelper59(appearanceRandom, .128));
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
      return [...clothingHelper62(appearanceRandom, longPants ? .017 : shortCut ? .013 : .016, !shortCut), ...(longPants ? clothingHelper63(appearanceRandom, thighRatio, .014) : [])];
    }) : undefined,
    calm: isCargo ? (first, second) => 1 - .8 * proportionsHelper6(.72, .95, second) * proportionsHelper6(2.42, 2.2, second) * proportionsHelper6(thighLength * .3, thighLength * .38, first) * proportionsHelper6(thighLength * .96, thighLength * .86, first) : undefined,
    swing: bottomCut.o ? {
      from: swingStart,
      o: kneeClearanceRatio ? {
        ...bottomCut.o,
        give: .002
      } : bottomCut.o
    } : undefined,
    over: kneeClearanceRatio && !longPants ? (first, second) => kneeClearanceRatio * height * proportionsHelper6(.058 * height, .032 * height, Math.abs(first - thighLength)) * proportionsHelper6(.3, .75, Math.cos(second)) : undefined,
    slope: value4 => {
      const sine = Math.sin(value4);
      const cosine = Math.cos(value4);
      return sine * sine * (sine > 0 ? longPants ? .12 : .03 : .3) + cosine * cosine * (cosine > 0 ? longPants ? .1 : .05 : longPants ? .2 : .14);
    },
    ease: (first, second) => {
      const value4 = clothingHelper55(bottomCut.wide, second);
      const value5 = .0045 * proportionsHelper7(first, waistbandEndDistance + .022 * height, .03 * height) - .002 * proportionsHelper6(waistbandEndDistance, waistbandEndDistance - .004 * height, first);
      if (!longPants) {
        return height * (proportionsHelper5(waistEaseRatio, value4, Math.pow(proportionsHelper4((first - .03 * height) / (bottomCut.to - .03 * height)), .8)) + value5);
      }
      const value6 = proportionsHelper5(value4, .0115, proportionsHelper6(thighLength * .7, thighLength + shinLength * .25, first));
      return height * (proportionsHelper5(waistEaseRatio, value6 + (isJoggers ? .012 * proportionsHelper6(bottomCut.to - .12 * height, bottomCut.to - cuffHeight - .012 * height, first) : .004 * proportionsHelper6(thighLength + shinLength * .5, bottomCut.to, first) + .013 * Math.max(0, Math.cos(second)) * proportionsHelper6(thighLength + shinLength * .75, bottomCut.to, first)), proportionsHelper6(-.03 * height, thighLength * .7, first)) + value5);
    },
    lift: longPants ? undefined : (first, second) => height * (.004 + .0045 * Math.cos(second) - .003 * Math.sin(second + first * .8) + (first === hemTug[0] ? hemTug[1] : 0) + (shortCut ? .013 * proportionsHelper7(second, clothingValue7 / 2, .8) + .029 * proportionsHelper7(second, -clothingValue7 / 2, .7) : 0)),
    slit: outfitBuilder.detail < 2 || isJoggers || shortCut || isCargo ? undefined : value4 => isTrackPants ? cuffOpening(value4) ? [clothingValue7 / 2, .018 * height, cuffOpening(value4)] : null : [clothingValue7 / 2, .0085 * height, .036 * height],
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
      surfacesHelper4(value4, value6, value5, value7, seamColor, bottom.pattern === "sides");
      if (longPants) {
        if (isTrackPants) {
          clothingHelper20(value4, value5, value5.h - .022, stitchColor, value6);
        }
      } else {
        const value11 = bottom.pattern === "waves" || bottom.pattern === "fade" || isCargo;
        const value12 = isCargo ? .014 : shortCut ? .0075 : .011;
        for (const item of [value7.hem, value7.slit]) {
          paintGarmentTrim(value4, value6, value5, item, value12, value11 ? shadeColor(bottom.base, .9) : bottom.trim);
        }
        clothingHelper20(value4, value5, value5.h - .004 - value12 * 1.5 - (isCargo ? -.004 : .0075), stitchColor, value6);
      }
      if (badgePlacement) {
        const [value13, value14] = value8.xy(bottom.pattern === "sides" && !longPants ? .12 : .5, badgePlacement[0]);
        const value15 = badgePlacement[1];
        if (longPants || shortCut || !value9) {
          surfacesHelper2(value4, value6, value5, athlete.crew, value13, value14, value15, bottom, complexPattern);
        } else {
          if (!complexPattern && athlete.look.top.number) {
            surfacesHelper3(value4, value6, athlete.look.top.number, value13, value14, .03 * height, bottom);
          }
        }
      }
      value8.draw(value4, value6, value5, bottom.base);
      if (isTrackPants) {
        surfacesHelper7(value4, value6, value5, value7, value8, wear.snaps ? null : .062 * height, bottomCut.to);
      }
      if (isJoggers) {
        surfacesHelper5(value4, value6, value5, value5.h - .004 - cuffHeight, value5.h - .004, trimColor);
        surfacesHelper6(value4, value6, value5, value10, value5.h - .004 - cuffHeight, -.026);
      }
      if (waistExposed) {
        surfacesHelper6(value4, value6, value5, value10, waistbandHeight + .004, .05);
      }
      surfacesHelper5(value4, value6, value5, .004, .004 + waistbandHeight, trimColor);
    }
  });
  if (fabric === proportionsSettings2.satin) {
    const {
      srf,
      pos,
      nv
    } = outfitBuilder.g;
    const value = body.d.hipsY - body.d.hipDrop;
    for (let index = firstVertex; index < nv; index++) {
      srf[index * 3] *= 1 - proportionsHelper6(0, -.03 * height, pos[index * 3 + 2]) * proportionsHelper6(value - .13 * height, value - .08 * height, pos[index * 3 + 1]);
    }
  }
  if (isCargo) {
    yield;
    surfacesHelper11(outfitBuilder, bottomLayer, bottom.base, trimColor, bottom.accent, stitchColor, wear.flap);
    yield;
  }
  if (isTrackPants && outfitBuilder.detail > 1) {
    surfacesHelper9(outfitBuilder, bottomLayer, bottomCut.to, cuffOpening, wear.snaps ? bottom.trim : null);
  }
  if (outfitBuilder.detail && (waistExposed || wear.lace) && !athlete.look.acc.some(event => event.type === "apron")) {
    surfacesHelper10(outfitBuilder, bottomLayer, waistExposed ? body.y(waistLevel) - waistbandHeight * .5 : lowestFrontHemY + .008 * height, wear.lace ?? (waistExposed ? [.05, .065] : [.034, .045]), waistExposed, colorBrightness(bottom.trim) > .5 || bottom.trim === bottom.base ? "#f6efe0" : bottom.trim);
  }
  yield;
  const openingDepth = longPants ? 0 : .05 * height;
  const hemDistance = longPants ? bottomCut.to : bottomCut.to - (.0075 + hemTug[1] + .3 * bottomCut.deep + (shortCut ? .013 : 0)) * height;
  const legInset = (first, second) => longPants ? 0 : .02 * height * proportionsHelper6(hemDistance - openingDepth - .02 * height, hemDistance - openingDepth - .06 * height, first) * proportionsHelper5(.6, 1, proportionsHelper6(-.5, .4, Math.cos(second)));
  let legSkinStart = longPants ? bottomCut.to - .035 * height - Math.max(cuffOpening(0), cuffOpening(1)) : Math.max(bottomCut.to - .11 * height, swingStart + .035 * height);
  if (bottom.type === "tights_shorts") {
    const minValue = Math.min(thighLength + shinLength * .93, clothingHelper51(outfitBuilder, athlete.look.shoes, bottomCut.to) + clothingLimit11 * height);
    const value2 = bottom.under ?? shadeColor(bottom.base, .6);
    const value3 = outfitBuilder.g.begin();
    surfacesHelper12(outfitBuilder, legSkinStart, minValue, value2, bottom.trim === value2 ? bottom.base : bottom.trim, new AppearanceRandom(seed + 9), (first, second) => height * (.0022 - .018 * proportionsHelper6(hemDistance - openingDepth, hemDistance - openingDepth - .03 * height, first)) - legInset(first, second));
    skeletonHelper4(outfitBuilder.g, outfitBuilder.g.end(value3), outfitBuilder.skel.bind[facesValue1.thighL], hemDistance);
    legSkinStart = minValue - .02 * height;
  }
  return {
    leg: legSkinStart,
    hem: hemDistance,
    open: openingDepth,
    lap: legInset
  };
}
const surfacesHelper1 = value => Math.abs(colorBrightness(value.trim) - colorBrightness(value.base)) + .05 > Math.abs(colorBrightness(value.accent) - colorBrightness(value.base)) ? value.trim : value.accent;
function surfacesHelper2(value, value2, value3, value4, value5, value6, value7, value8, value9) {
  const value10 = surfacesHelper1(value8);
  const apply = value11 => {
    value11.moveTo(value5 + value7 * 1.5, value6);
    value11.arc(value5, value6, value7 * 1.5, 0, clothingValue7 * 2);
    value11.closePath();
  };
  if (value9) {
    value.fillStyle = value10;
    value.beginPath();
    apply(value);
    value.fill();
    proportionsHelper28(value2, value3, apply, .9, .0012);
    proportionsHelper30(value, value2, value11 => value11.arc(value5, value6, value7 * 1.36, 0, clothingValue7 * 2), shadeColor(value10, .6), {
      long: .0026,
      gap: .0014
    });
  }
  featuresHelper51(value, value2, value3, featuresHelper56(value4, value5, value6, value7), value9 ? value8.base : value10, .01, value7 * 1.1, value5, value6);
}
function surfacesHelper3(value, value2, values, value3, value4, value5, value6) {
  const fill = surfacesHelper1(value6);
  const value7 = shadeColor(value6.base, colorBrightness(value6.base) > .35 ? .5 : .35);
  const stretch = values.length > 1 ? 84 : 116;
  for (const [item, item2] of [[value, {
    fill: value7,
    stroke: value7,
    line: value5 * .07
  }], [value, {
    fill
  }], [value2, {
    fill: proportionsHelper23(.7),
    stroke: proportionsHelper23(.35),
    line: value5 * .07
  }]]) {
    item.save();
    item.translate(value3, 0);
    item.scale(-1, 1);
    proportionsHelper2(item, values, 0, value4, value5, value5 * 1.7, {
      ...item2,
      stretch,
      tall: .9
    });
    item.restore();
  }
}
function surfacesHelper4(value, value2, value3, value4, shade, value5) {
  const items = [[0, 0], [value3.w, value3.w]];
  if (value5) {
    for (const item of [1, -1]) {
      for (const item2 of [.008, .024]) {
        items.push([value3.w / 2 + item * (.058 + item2), value3.w / 2 + item * (.1015 + item2)]);
      }
    }
  } else {
    items.push([value3.w / 2, value3.w / 2]);
  }
  for (const [item3, item4] of items) {
    proportionsHelper29(value, value2, proportionsHelper24([[item3, -.01], [item4, value3.h + .01]]), {
      shade
    });
  }
  strokeGarmentEdges(value, value3, value4.middle, 9e-4, shade);
  strokeGarmentEdges(value2, value3, value4.middle, .0022, proportionsHelper23(.5));
  strokeGarmentEdges(value2, value3, value4.middle, 8e-4, proportionsHelper23(-.8));
}
function surfacesHelper5(drawing, value, value2, value3, value4, fillStyle) {
  const matches = value3 < .01;
  const value5 = shadeColor(fillStyle, .66);
  const ratio = (value3 + value4) / 2;
  const rounded = Math.round(value2.w / .008);
  const ratio2 = value2.w / rounded;
  drawing.fillStyle = fillStyle;
  drawing.fillRect(-.01, matches ? -.01 : value3, value2.w + .02, value4 - value3 + .014);
  const apply = (drawing2, y, z, fillStyle2) => {
    drawing2.fillStyle = fillStyle2;
    drawing2.beginPath();
    drawing2.moveTo(y, value3 + .001);
    drawing2.quadraticCurveTo(y + z * 2, ratio, y, value4 - .001);
    drawing2.quadraticCurveTo(y - z * 2, ratio, y, value3 + .001);
    drawing2.fill();
  };
  for (let index = 0; index <= rounded; index++) {
    apply(value, (index + .5) * ratio2, .0021, proportionsHelper23(.8));
    apply(value, index * ratio2, .0013, proportionsHelper23(-.9));
    apply(drawing, index * ratio2, .0013, value5);
  }
  const value6 = matches ? value4 : value3;
  drawing.fillStyle = shadeColor(fillStyle, .42);
  drawing.fillRect(-.01, value6 - .0011, value2.w + .02, .0022);
  proportionsHelper29(drawing, value, proportionsHelper24([[-.01, value6], [value2.w + .01, value6]]), {
    deep: 1,
    wide: .0032
  });
}
function surfacesHelper6(drawing, value, value2, value3, value4, value5) {
  drawing.save();
  drawing.globalCompositeOperation = "multiply";
  drawing.fillStyle = "rgba(70,48,104,0.45)";
  for (let index = value3.range(0, .012); index < value2.w; index += value3.range(.011, .024)) {
    const value6 = value5 * value3.range(.35, 1);
    const value7 = value3.range(-.18, .18) * value6;
    const value8 = value3.range(.0016, .0034);
    drawing.beginPath();
    drawing.moveTo(index - value8, value4);
    drawing.quadraticCurveTo(index + value7 * .4, value4 + value6 * .4, index + value7, value4 + value6);
    drawing.quadraticCurveTo(index + value7 * .4 + value8 * .5, value4 + value6 * .4, index + value8, value4);
    drawing.fill();
    value.lineWidth = value8 * 1.3;
    value.strokeStyle = proportionsHelper23(-1.3, .8);
    value.beginPath();
    value.moveTo(index, value4);
    value.quadraticCurveTo(index + value7 * .4, value4 + value6 * .4, index + value7 * .8, value4 + value6 * .8);
    value.stroke();
    value.strokeStyle = proportionsHelper23(.9, .6);
    value.beginPath();
    value.moveTo(index + value8 * 2.2, value4);
    value.quadraticCurveTo(index + value8 * 2 + value7 * .4, value4 + value6 * .35, index + value8 * 1.6 + value7 * .7, value4 + value6 * .7);
    value.stroke();
  }
  drawing.restore();
}
function surfacesHelper7(drawing, drawing2, value, value2, value3, value4, value5) {
  const shade = "#2b2836";
  const [value6, value7] = value3.xy(clothingValue7 / 2, value5);
  if (value2.slit.length) {
    paintGarmentTrim(drawing, drawing2, value, value2.slit, .0035, value4 === null ? shade : "#cfd8de");
  }
  if (value4 === null) {
    proportionsHelper29(drawing, drawing2, proportionsHelper24([[value6 + .012, -.01], [value6 + .012, value7 + .01]]), {
      deep: 1.2,
      wide: .003,
      shade
    });
    return;
  }
  if (value2.slit.length) {
    return;
  }
  const value8 = value7 - value4;
  drawing.fillStyle = shade;
  drawing.fillRect(value6 - .006, value8, .012, value4 + .01);
  drawing2.fillStyle = proportionsHelper23(-.5);
  drawing2.fillRect(value6 - .006, value8, .012, value4 + .01);
  proportionsHelper30(drawing, drawing2, proportionsHelper24([[value6, value8 + .004], [value6, value7 + .004]]), "#cfd8de", {
    long: .0024,
    gap: .0013,
    wide: .0044,
    high: .6,
    pull: 0
  });
  for (const item of [-1, 1]) {
    proportionsHelper29(drawing, drawing2, proportionsHelper24([[value6 + item * .0075, value8 - .004], [value6 + item * .0075, value7 + .01]]), {
      shade
    });
  }
}
function surfacesHelper8(x, y, z, w) {
  const value = x.disc(y, [1, 0, 0], z, z, w);
  for (let index = value.v0 + 1; index < value.v1; index++) {
    const value2 = index * 3;
    x.pos[value2] -= .3 * z;
    for (const item of [1, 2]) {
      x.nrm[value2 + item] = .8 * (x.pos[value2 + item] - y[item]) / z;
    }
    x.nrm[value2] = .6;
  }
  return value;
}
function surfacesHelper9(value, value2, value3, callback, value4) {
  const {
    g: value5,
    b: value6
  } = value;
  const value7 = value6.h;
  const float64Array = new Float64Array(3);
  const value8 = 13;
  value.dye(value4 ?? clothingText6, .8, .85, .5, proportionsSettings2.metal);
  value2.both((callback2, second) => {
    const value9 = value5.begin();
    if (value4) {
      for (let index = 0; index < value8; index++) {
        const value10 = proportionsHelper5(-.01 * value7, value3 - .012 * value7, index / (value8 - 1));
        const value11 = value10 > value3 - callback(second) ? .36 * (1 - (value3 - value10) / callback(second)) : 0;
        callback2(value10, clothingValue7 / 2 + .03 + value11, float64Array);
        surfacesHelper8(value5, [float64Array[0] + .0022 * value7, float64Array[1], float64Array[2]], .0042 * value7, value.n(4, 9));
      }
    } else {
      callback2(value3 - Math.max(callback(second), .06 * value7), clothingValue7 / 2, float64Array);
      value5.block([float64Array[0] + .0022 * value7, float64Array[1] - .007 * value7, float64Array[2]], [.0013 * value7, .0085 * value7, .0032 * value7], .7);
    }
    value2.cling(value5.end(value9));
    return value9;
  });
}
function surfacesHelper10(value, value2, value3, value4, value5, value6) {
  const {
    g: value7,
    b: value8
  } = value;
  const value9 = value8.h;
  const value10 = .0024 * value9;
  const value11 = value.n(3, 4);
  const value12 = (value5 ? .0035 : .003) * value9;
  const matches = value4 === "bow";
  const apply = (x, y, z = 0) => [x, value3 - y, Math.max(value2.front(value3 - y), value2.front(value3 - y * .5) - .004 * value9) + value12 + z];
  if (value5) {
    value.dye(clothingText6, .8, .85, .5, proportionsSettings2.metal);
    for (const item of [1, -1]) {
      const value13 = apply(item * .011 * value9, 0, -.0015 * value9);
      value.cord(Array.from({
        length: 7
      }, (first, second) => {
        const value24 = second / 7 * clothingValue7 * 2;
        return [value13[0] + Math.cos(value24) * .0036 * value9, value13[1] + Math.sin(value24) * .0036 * value9, value13[2]];
      }), .0013 * value9, .0013 * value9, 4, value2.cling, {
        closed: true
      });
    }
  }
  const value14 = apply(0, .022 * value9, .003 * value9);
  const value15 = matches ? [.075, .088] : value4;
  for (const [item2, item3] of [[0, 1], [1, -1]]) {
    const value16 = value15[item2] * value9;
    const value17 = item3 * .011 * value9;
    const value18 = matches ? 2 : 0;
    const values = matches ? [apply(value17, 0), apply(item3 * .007 * value9, .012 * value9, .001 * value9), value14, apply(item3 * .008 * value9, .034 * value9, .002 * value9), apply(item3 * (.016 + .004 * item2) * value9, value16 * .75), apply(item3 * .016 * value9, value16)] : [apply(value17, 0), apply(value17 * 1.02, value16 * .22), apply(value17 * (1.25 + .3 * item2), value16 * .5), apply(value17 * (1.1 + .5 * item2), value16 * .78), apply(value17 * (1.3 + .2 * item2), value16)];
    value.dye(value6, 0, .3, .7, proportionsSettings2.knit);
    const value19 = value.cord(skeletonHelper8(values, value.n(7, 5)), value10, value10, value11, value2.cling);
    const value20 = values[values.length - 1];
    const items = [value20[0], value20[1] - .009 * value9, value20[2]];
    const value21 = value.skel.add("lace", facesValue1.hips, values[value18]);
    if (matches) {
      value.cord(skeletonHelper8([value14, [item3 * .014 * value9, value14[1] + .009 * value9, value14[2] + .004 * value9], [item3 * .027 * value9, value14[1] + .001 * value9, value14[2] + .003 * value9], [item3 * .016 * value9, value14[1] - .008 * value9, value14[2] + .003 * value9], value14], value.n(6, 5)), value10 * .9, value10 * .9, value11, value2.cling);
    }
    value.dye(shadeColor(value6, .55), .2, .6, .7, proportionsSettings2.rubber);
    const value22 = value.cord([[value20[0], value20[1] + .004 * value9, value20[2]], items], value10 * 1.25, value10 * 1.25, value11, value2.cling, {
      round: true
    });
    value.springs.add([value21], items, {
      stiff: 80,
      drag: 1.9,
      air: .9,
      radius: .004 * value9,
      limit: 1.2,
      wall: [0, 0, 1]
    });
    for (const item4 of [value19, value22]) {
      for (let index = item4.v0; index < item4.v1; index++) {
        const value23 = proportionsHelper6(value3 - .012 * value9, value3 - .05 * value9, value7.pos[index * 3 + 1]);
        value7.gives.set(index, [0, .008 * value9 * value23, .036 * value9 * value23, item3 > 0 ? proportionsLimit16 : proportionsLimit16 + proportionsLimit19, 0, 0, 0]);
      }
    }
    for (const item5 of [value19, value22]) {
      value.share(value7, item5, value21, value24 => proportionsHelper6(values[value18][1], values[value18][1] - .02 * value9, value7.pos[value24 * 3 + 1]));
    }
  }
}
function surfacesHelper11(value, value2, value3, value4, fillStyle, value5, value6) {
  const {
    g: value7,
    b: value8
  } = value;
  const value9 = value8.h;
  const thigh = value8.d.thigh;
  const weigh = value2.cling;
  const value10 = thigh * .545;
  const value11 = thigh * .345;
  const lift = .0145 * value9;
  value2.both(value12 => value.patch(value12, [thigh * .88, thigh * .4], [.9, 2.24], {
    lift: .0095 * value9,
    puff: .0065 * value9,
    rows: 6,
    cols: 7,
    weigh,
    shape: (first, second) => Math.abs(second - .5) * 2 - 1 + .22 * proportionsHelper4(1 - first / .17),
    size: [.19, .2],
    dens: 560,
    paint: (drawing, y, z) => {
      proportionsHelper1(drawing, y, shadeColor(value3, .96));
      drawing.save();
      drawing.globalCompositeOperation = "multiply";
      drawing.fillStyle = "rgba(70,48,104,0.5)";
      for (const item of [-1, 1]) {
        const value13 = y.w / 2 + item * .017;
        drawing.beginPath();
        drawing.moveTo(value13, .03);
        drawing.quadraticCurveTo(value13 + item * .002, y.h * .6, value13 + item * .005, y.h + .01);
        drawing.lineTo(value13 - item * .007, y.h + .01);
        drawing.quadraticCurveTo(value13 - item * .001, y.h * .6, value13, .03);
        drawing.fill();
      }
      drawing.fillRect(-.01, -.01, y.w + .02, .055);
      drawing.restore();
      for (const item2 of [-1, 1]) {
        proportionsHelper29(drawing, z, proportionsHelper24([[y.w / 2 + item2 * .017, 0], [y.w / 2 + item2 * .02, y.h + .01]]), {
          deep: 1.6,
          wide: .004,
          shade: shadeColor(value3, .45)
        });
      }
      proportionsHelper30(drawing, z, proportionsHelper24([[.008, .03], [.008, y.h - .034], [.026, y.h - .008], [y.w - .026, y.h - .008], [y.w - .008, y.h - .034], [y.w - .008, .03]]), value5);
      proportionsHelper28(z, y, proportionsHelper24([[-.01, y.h - .026], [y.w + .01, y.h - .026], [y.w + .01, y.h + .01], [-.01, y.h + .01]], true), .5);
    }
  }));
  value2.both((callback, second) => value.patch((x, y, z) => {
    callback(x, y, z);
    const ratio = (y - .85) / 1.44;
    const value12 = (second === value6 ? .0095 : .005) * value9 * Math.pow(proportionsHelper4((x - value11) / (value10 - value11)), 1.5) * (second === value6 ? 1.1 - .5 * (2 * ratio - 1) ** 2 : 1 + .4 * Math.sin(ratio * 7 + second * 2) + .5 * (2 * ratio - 1) ** 2);
    z[0] += Math.sin(y) * value12;
    z[2] += Math.cos(y) * value12;
    if (second === value6) {
      z[1] += value12 * .9;
    }
  }, [value10, value11], [.85, 2.29], {
    lift,
    puff: .0045 * value9,
    rows: value.detail > 2 ? 7 : 4,
    cols: value.detail > 2 ? 11 : 7,
    weigh,
    shape: (first, second2) => Math.abs(second2 - .5) * 2 - 1 + .26 * (1 - Math.sqrt(1 - proportionsHelper4(1 - first / .5) ** 2)),
    size: [.2, .09],
    dens: 620,
    paint: (drawing, y, drawing2) => {
      const value12 = shadeColor(value3, colorBrightness(value3) < .3 ? 1.12 : .9);
      const value13 = shadeColor(value12, colorBrightness(value12) < .35 ? 1.5 : .62);
      const apply = value14 => proportionsHelper25([[value14, -.02], [value14, y.h * .5], [.004 + value14, y.h * .74], [.02 + value14 * .8, y.h - value14 - .003], [.04, y.h - value14], [y.w - .04, y.h - value14], [y.w - .02 - value14 * .8, y.h - value14 - .003], [y.w - .004 - value14, y.h * .74], [y.w - value14, y.h * .5], [y.w - value14, -.02]]);
      proportionsHelper1(drawing, y, value12);
      drawing.save();
      drawing.globalCompositeOperation = "multiply";
      drawing.fillStyle = "rgba(70,48,104,0.32)";
      for (const item of [-1, 1]) {
        drawing.beginPath();
        drawing.moveTo(y.w / 2 + item * .006, y.h * .6);
        drawing.quadraticCurveTo(y.w / 2 + item * .04, y.h * .42, y.w / 2 + item * .075, .004);
        drawing.quadraticCurveTo(y.w / 2 + item * .05, y.h * .5, y.w / 2 + item * .006, y.h * .6);
        drawing.fill();
      }
      drawing.restore();
      for (const item2 of [-1, 1]) {
        for (const [item3, item4] of [[.009, -.5], [.004, -.6]]) {
          drawing2.strokeStyle = proportionsHelper23(item4);
          drawing2.lineWidth = item3;
          drawing2.beginPath();
          drawing2.moveTo(y.w / 2 + item2 * .01, y.h * .57);
          drawing2.quadraticCurveTo(y.w / 2 + item2 * .042, y.h * .42, y.w / 2 + item2 * .07, .012);
          drawing2.stroke();
        }
      }
      for (const [item5, item6, item7] of [[drawing, value4, .021], [drawing2, proportionsHelper23(.7), .019]]) {
        item5.strokeStyle = item6;
        item5.lineWidth = item7;
        item5.lineJoin = "round";
        item5.beginPath();
        apply(0)(item5);
        item5.stroke();
      }
      proportionsHelper29(drawing, drawing2, apply(.0112), {
        deep: .8,
        shade: shadeColor(value12, .6)
      });
      proportionsHelper30(drawing, drawing2, apply(.015), value13);
      proportionsHelper30(drawing, drawing2, proportionsHelper24([[0, .008], [y.w, .008]]), value13);
      for (const item8 of [.012, y.w - .012]) {
        drawing.fillStyle = fillStyle;
        drawing.fillRect(item8 - .002, .004, .004, .014);
        drawing2.fillStyle = proportionsHelper23(1);
        drawing2.fillRect(item8 - .002, .004, .004, .014);
      }
    }
  }));
  if (value.detail < 2) {
    return;
  }
  value.dye(clothingText6, .8, .85, .5, proportionsSettings2.metal);
  const float64Array = new Float64Array(3);
  value2.both((callback, second) => {
    callback(thigh * .5, clothingValue7 / 2, float64Array);
    const value12 = surfacesHelper8(value7, [float64Array[0] + lift + (second === value6 ? .0095 : .0068) * value9, float64Array[1] + (second === value6 ? .01 * value9 : 0), float64Array[2]], .005 * value9, value.n(5, 9));
    weigh(value12);
    return value12;
  });
}
function surfacesHelper12(value, from, to, value2, value3, value4, ease) {
  const {
    b: value5
  } = value;
  const value6 = value5.h;
  const thigh = value5.d.thigh;
  const shin = value5.d.shin;
  const ratio = thigh / value6;
  const matches = colorBrightness(value2) < .25;
  const drape = new ClothingController1([{
    from: [2.2, clothingHelper56(value4, ratio - .006, .003)],
    to: [4.1, clothingHelper56(value4, ratio - .002, .004)],
    w: .009,
    d: 1,
    bow: .003,
    kind: "even"
  }, {
    from: [2.4, clothingHelper56(value4, ratio + .012, .003)],
    to: [3.9, clothingHelper56(value4, ratio + .01, .004)],
    w: .008,
    d: .8,
    bow: .003,
    kind: "even"
  }, {
    from: [2.6, ratio - .02],
    to: [clothingHelper56(value4, 1.3, .2), ratio - .045],
    w: .01,
    d: .7,
    bow: -.004
  }, {
    from: [3.7, ratio - .02],
    to: [clothingHelper56(value4, 5, .2), ratio - .04],
    w: .01,
    d: .6,
    bow: .004
  }, ...clothingHelper65(value4, to / value6 - .018, .013, 3, .008)], clothingValue4 * value6, value6, .002 - from, 1.6);
  value.dye(value2, .16, .55, 1, proportionsSettings2.satin);
  clothingHelper16(value, {
    from,
    to,
    ease,
    rows: 14,
    dens: 460,
    top: false,
    wrinkles: {
      drape,
      deep: .0028 * value6
    },
    paint: (drawing, y, z) => {
      proportionsHelper1(drawing, y, value2);
      const apply = items6 => items6.map(([item8, item9]) => drape.xy(item8, item9));
      const value7 = shadeColor(value2, matches ? 1.18 : .84);
      const shade = shadeColor(value2, matches ? 1.4 : .6);
      const apply2 = (x, y2, fillStyle) => {
        drawing.fillStyle = fillStyle;
        drawing.beginPath();
        proportionsHelper25(apply(x))(drawing);
        for (const [item8, item9] of apply(y2)) {
          drawing.lineTo(item8, item9);
        }
        drawing.closePath();
        drawing.fill();
      };
      const items = [[-1.2, 0], [-.75, thigh * .45], [-.95, thigh * .85], [-1.65, thigh * .98]];
      const items2 = [[4.6, 0], [4.1, thigh * .5], [4.2, thigh * .9], [4.72, thigh]];
      const items3 = [[1, 0], [1.15, thigh * .6], [1.75, thigh * .92], [1.9, thigh + shin * .1], [1.45, thigh + shin * .4], [1.5, thigh + shin * .97]];
      const items4 = [[2.2, 0], [2.15, thigh * .6], [2.35, thigh * .92], [2.3, thigh + shin * .1], [2.05, thigh + shin * .4], [1.7, thigh + shin * .97]];
      const items5 = [[-.62, thigh * .86], [-.2, thigh * .8], [.35, thigh * .83], [.75, thigh * .95], [.5, thigh + shin * .09], [0, thigh + shin * .13], [-.5, thigh + shin * .08], [-.68, thigh * .95], [-.62, thigh * .86]];
      apply2(items, [[-1.8, thigh * .98], [-1.8, 0]], value7);
      apply2(items2, [[4.8, thigh], [4.8, 0]], value7);
      apply2(items3, [...items4].reverse(), value3);
      drawing.fillStyle = shadeColor(value2, matches ? 1.3 : 1.22);
      for (const [item, item2, item3, item4] of [[.35, thigh * .42, thigh * .86, .011], [.1, thigh + shin * .1, thigh + shin * .7, .0065], [2.75, thigh + shin * .12, thigh + shin * .46, .009]]) {
        const [value8, value9] = drape.xy(item, item2);
        const value10 = value9 + item3 - item2;
        drawing.beginPath();
        drawing.moveTo(value8, value9);
        drawing.quadraticCurveTo(value8 + item4, proportionsHelper5(value9, value10, .35), value8 + item4 * .4, value10);
        drawing.quadraticCurveTo(value8 - item4 * .5, proportionsHelper5(value9, value10, .4), value8, value9);
        drawing.fill();
      }
      for (const item5 of [items3, items4, items, items2, items5]) {
        proportionsHelper29(drawing, z, proportionsHelper25(apply(item5)), {
          deep: .55,
          wide: .003,
          shade
        });
      }
      drape.draw(drawing, z, y, value2, .34);
      const value11 = y.h - .016;
      for (const [item6, item7] of [[drawing, value3], [z, proportionsHelper23(.6)]]) {
        item6.fillStyle = item7;
        item6.fillRect(-.01, value11, y.w + .02, .03);
      }
      proportionsHelper29(drawing, z, proportionsHelper24([[-.01, value11], [y.w + .01, value11]]), {
        shade
      });
    }
  });
}
const surfacesHelper13 = (first, second) => first[0] * second[0] + first[1] * second[1] + first[2] * second[2];
function surfacesHelper14(entry, values, z, w = false) {
  const {
    g: entry2
  } = entry;
  const length = values.length;
  const apply = (first, second) => [first[second * 3], first[second * 3 + 1], first[second * 3 + 2]];
  let values2 = [values[0][0], ...values.map(item2 => item2[1])];
  const closed = entry.name(values2[0]) === entry.name(values2[length]);
  if (closed) {
    let result = 0;
    for (let index = 1; index < length; index++) {
      if (entry2.pos[values2[index] * 3 + 2] > 0 && entry2.pos[values2[index] * 3 + 1] < entry2.pos[values2[result] * 3 + 1]) {
        result = index;
      }
    }
    values2 = [...values2.slice(result, length), ...values2.slice(0, result + 1)];
  }
  const items = [0];
  for (let index2 = 1; index2 <= length; index2++) {
    items.push(items[index2 - 1] + Math.hypot(...featuresHelper21(apply(entry2.pos, values2[index2]), apply(entry2.pos, values2[index2 - 1]), -1)));
  }
  const item = items[length];
  const maxValue = Math.max(6, Math.round(item / z));
  const items2 = [];
  const items3 = [];
  for (let index3 = 0, index4 = 0; index3 <= maxValue; index3++) {
    const value = index3 / maxValue * item;
    for (; index4 < length - 1 && items[index4 + 1] < value;) {
      index4++;
    }
    const ratio = (value - items[index4]) / (items[index4 + 1] - items[index4] || 1);
    const value2 = values2[index4];
    const value3 = values2[index4 + 1];
    const apply2 = value10 => {
      const value11 = apply(entry2.smo, value10);
      if (surfacesHelper13(value11, value11) > .1) {
        return value11;
      }
      return apply(entry2.nrm, value10);
    };
    items2.push(featuresHelper21(featuresHelper21([0, 0, 0], apply(entry2.pos, value2), 1 - ratio), apply(entry2.pos, value3), ratio));
    items3.push(featuresHelper21(featuresHelper21([0, 0, 0], apply2(value2), 1 - ratio), apply2(value3), ratio));
  }
  const apply3 = (first, second) => closed ? ((first + second) % maxValue + maxValue) % maxValue : Math.min(maxValue, Math.max(0, first + second));
  const items4 = items2.map((item2, index6) => featuresHelper17(featuresHelper21(featuresHelper21(items3[index6], items3[apply3(index6, 1)]), items3[apply3(index6, -1)])));
  const items5 = [];
  const items6 = [];
  for (let index5 = 0; index5 <= maxValue; index5++) {
    const value4 = featuresHelper17(featuresHelper21(items2[index5], items2[apply3(index5, -1)], -1));
    const value5 = featuresHelper17(featuresHelper21(items2[apply3(index5, 1)], items2[index5], -1));
    const value6 = !closed && (index5 === 0 || index5 === maxValue);
    const value7 = value6 ? index5 ? value4 : value5 : featuresHelper17(featuresHelper21(value4, value5));
    const value8 = w && (index5 === 0 || index5 === maxValue) ? 1 / Math.max(.5, Math.sqrt((1 + surfacesHelper13(value4, value5)) / 2)) : 1;
    const value9 = featuresHelper17(featuresHelper18(items4[index5], value7));
    items5.push(value7);
    items6.push([value9[0] * value8, value9[1] * value8, value9[2] * value8]);
  }
  return {
    P: items2,
    N: items4,
    I: items6,
    D: items5,
    L: item,
    closed
  };
}
function surfacesHelper15(value, value2, value3, callback, value4 = {}) {
  const {
    g: items
  } = value;
  const value5 = value3.P.length - 1;
  const values = callback(value5 >> 1);
  const value6 = values.length - 1;
  const value7 = value4.from ?? 1;
  const float64Array = new Float64Array(3);
  const float64Array2 = new Float64Array(3);
  const items2 = [0];
  for (let index = 1; index <= value6; index++) {
    items2.push(items2[index - 1] + (index > value7 ? Math.hypot(values[index][0] - values[index - 1][0], values[index][1] - values[index - 1][1]) : 0));
  }
  const items3 = value3.P.map((item, index2) => callback(index2));
  const value8 = value4.paint ? value.atlas.rect(value3.L, items2[value6], value4.dens ?? 900, value4.paint) : null;
  const value9 = items.grid(value6, value5, (x, y, z) => {
    const [value10, value11] = items3[y][x];
    const value12 = value3.P[y];
    const value13 = value3.I[y];
    const value14 = value3.N[y];
    let result = value13[0] * value10;
    let result2 = value13[1] * value10;
    let result3 = value13[2] * value10;
    if (value10 > .002) {
      value2.at(...value.trunk.where(value12[0], value12[1], value12[2]), float64Array);
      value2.at(...value.trunk.where(value12[0] + result, value12[1] + result2, value12[2] + result3), float64Array2);
      result = float64Array2[0] - float64Array[0];
      result2 = float64Array2[1] - float64Array[1];
      result3 = float64Array2[2] - float64Array[2];
    }
    z[0] = value12[0] + result + value14[0] * value11;
    z[1] = value12[1] + result2 + value14[1] * value11;
    z[2] = value12[2] + result3 + value14[2] * value11;
  });
  items.gridNormals(value9, value6, value5, value3.closed);
  if (value8) {
    items.map(value9, value8, (item, index2, item2, item3, item4) => {
      const value10 = item - value9.v0;
      item4[0] = value10 % (value5 + 1) / value5 * value3.L;
      item4[1] = items2[Math.floor(value10 / (value5 + 1))];
    });
  }
  items.tint(value9, (x, y, z, w) => values[Math.floor((w - value9.v0) / (value5 + 1))][2] ?? 1);
  value2.cling(value9);
  return value9;
}
const surfacesHelper16 = (x, y, z = x * .7, w = true) => w ? [[z, -y * 1.1 - z * .25, .4], [.001, -y * 1.1, .66], [-.0024, -y * .4, .84], [-.0014, .0022], [x * .38, .0036], [x * .86, .0028, .96], [x, 3e-4, .7]] : [[z, -y * 1.1 - z * .25, .4], [.001, -y * 1.1, .66], [-.0022, 4e-4], [x * .4, .0036], [x, 3e-4, .8]];
function surfacesHelper17(value, value2, value3, iterator, value4, value5) {
  const {
    g: value6
  } = value;
  const value7 = value3.P.length - 1;
  const items = [0, 1, 2].map(() => iterator.range(0, 6.28));
  const items2 = value3.P.map((item, index2) => {
    const value17 = index2 / value7 * Math.PI * 2;
    return .0036 * (1 + .32 * Math.sin(value17 * 3 + items[0]) + .26 * Math.sin(value17 * 7 + items[1]) + .2 * Math.sin(value17 * 13 + items[2]));
  });
  value.dye(value5.cloth, 0, .3, .9);
  surfacesHelper15(value, value2, value3, value17 => {
    const value18 = items2[value17 % value7 || 0];
    return [[.034, -value4 - .01, .4], [.002, -value4, .6], [-value18 * 1.1, -value4 * .3, .8], [-value18 * 1.7, value18 * .7], [-value18 * .9, value18 * 1.7, 1.04], [value18 * .4, value18 * 1.7, 1.02], [value18 * 1.1, value18 * .8, .82], [value18 * .8, 3e-4, .6]];
  });
  if (value.detail < 2) {
    return;
  }
  const hull = value6.hull;
  const callback = value.swell(value2.weigh);
  const float64Array = new Float64Array(6);
  value6.hull = false;
  value.dye(value5.thread, 0, .3, 0);
  for (let index = 0; index < value3.L;) {
    index += iterator.range(.004, .022) * (value.detail > 2 ? 1 : 2);
    const minValue = Math.min(value7, Math.round(index / value3.L * value7));
    const value8 = iterator.next() < .14 ? iterator.range(.022, .04) : iterator.range(.006, .017);
    const value9 = featuresHelper21(value3.P[minValue], value3.I[minValue], -items2[minValue] * 1.2);
    const value10 = iterator.range(-.8, .8);
    const value11 = iterator.range(.05, .7);
    const value12 = featuresHelper17(featuresHelper21(featuresHelper21(featuresHelper21([0, 0, 0], value3.I[minValue], -1), value3.D[minValue], value10), value3.N[minValue], value11));
    const value13 = featuresHelper21(value9, value12, value8 * .55);
    const value14 = featuresHelper21(featuresHelper21(value9, value12, value8 * .8), [0, -1, 0], value8 * proportionsHelper5(.25, .7, iterator.next()));
    const value15 = value6.sweep([value9, value13, value14], value17 => [proportionsHelper5(85e-5, 4e-4, value17), proportionsHelper5(85e-5, 4e-4, value17)], 3, {});
    const value16 = callback(value9[0], value9[1], value9[2], float64Array);
    value2.cling(value15);
    value6.each(value15, value17 => {
      for (let index2 = 0; index2 < 4; index2++) {
        value6.si[value17 * 4 + index2] = value6.si[value15.v0 * 4 + index2];
        value6.sw[value17 * 4 + index2] = value6.sw[value15.v0 * 4 + index2];
      }
      if (value16) {
        value6.gives.set(value17, [float64Array[0] * value16, float64Array[1] * value16, float64Array[2] * value16, float64Array[3], 0, 0, 0]);
      }
    });
  }
  value6.hull = hull;
}
const surfacesValue1 = Math.PI * 2;
const surfacesText1 = "#dfe6ea";
const surfacesText2 = "#e6b552";
const surfacesHelper18 = value => shadeColor(value, colorBrightness(value) > .5 ? .72 : 1.4);
const surfacesHelper19 = (first, second) => first.dye(second, .85, .85, .7, proportionsSettings2.metal);
function surfacesHelper20(x, y, z) {
  const float64Array = new Float64Array(3);
  const apply = (first, second) => {
    x.at(first, second, float64Array);
    return [float64Array[0], float64Array[1], float64Array[2]];
  };
  const value = apply(y, z);
  const value2 = featuresHelper17(featuresHelper21(apply(y, z + .03), apply(y, z - .03), -1));
  const value3 = featuresHelper17(featuresHelper18(value2, featuresHelper21(apply(y + .012, z), apply(y - .012, z), -1)));
  return {
    P: value,
    X: value2,
    Y: featuresHelper18(value3, value2),
    N: value3
  };
}
const surfacesHelper21 = (x, y, z) => {
  const float64Array = new Float64Array(3);
  let ratio = z / x.r0(y, 0);
  for (let index = 0; index < 4; index++) {
    x.at(y, ratio, float64Array);
    ratio *= z / (float64Array[0] || z);
  }
  return ratio;
};
const surfacesHelper22 = (items, second) => items.map(([item, item2]) => [item * second, item2 * second]);
function surfacesHelper23(value, value2, value3, value4, value5, value6, value7 = 8e-4) {
  const {
    P: value8,
    X: value9,
    Y: value10,
    N: value11
  } = surfacesHelper20(value2, value3, value4);
  const length = value.n(4, 6);
  surfacesHelper19(value, value6);
  value2.cling(featuresHelper58(value.g, featuresHelper21(value8, value11, value7 + value5 * .2), value9, value10, Array.from({
    length
  }, (first, second) => [Math.cos(second / length * surfacesValue1) * value5, Math.sin(second / length * surfacesValue1) * value5]), value5 * .3, value5 * .4));
}
function surfacesHelper24(value, value2, value3, callback, value4, value5) {
  for (const item of value3) {
    for (const item2 of [1, -1]) {
      surfacesHelper23(value, value2, item, item2 * surfacesHelper21(value2, item, callback(item)), value4, value5, .0036);
    }
  }
}
function surfacesHelper25(x, y, z, w) {
  const value = x.b.h;
  const ratio = value / 1.93;
  const [value2, value3] = w.q;
  const [value4, value5] = w.a;
  const value6 = Math.abs(y.u(value5) - y.u(value4));
  const value7 = y.v(value3) - y.v(value2);
  const flip = z < 0;
  const value8 = .42;
  const lift = .0032 * value;
  const value9 = surfacesHelper18(w.base);
  const weigh = value13 => y.cling(value13);
  x.patch(y.at, [value2, value3], [z * value4, z * value5], {
    lift,
    puff: .0044 * value,
    rows: 3,
    cols: 4,
    flip,
    weigh,
    size: [value6, value7],
    dens: 760,
    paint: (drawing, y2, z2) => {
      proportionsHelper1(drawing, y2, w.base);
      if (w.pleat) {
        for (const item of [-1, 1]) {
          paintGarmentSeam(drawing, z2, proportionsHelper24([[y2.w / 2 + item * .011 * ratio, 0], [y2.w / 2 + item * .011 * ratio, y2.h]]), w.base);
        }
        drawing.fillStyle = "rgba(58,36,92,.16)";
        drawing.fillRect(y2.w / 2 - .011 * ratio, 0, .022 * ratio, y2.h);
      }
      for (const item2 of [.0045, .0092]) {
        proportionsHelper30(drawing, z2, proportionsHelper24([[item2, 0], [item2, y2.h - item2], [y2.w - item2, y2.h - item2], [y2.w - item2, 0]]), value9);
      }
      drawing.fillStyle = "rgba(58,36,92,.4)";
      drawing.fillRect(0, 0, y2.w, y2.h * (value8 + .07));
    }
  });
  const apply = value13 => w.pointed ? .42 * Math.abs(value13) : .36 * proportionsHelper6(.6, 1, Math.abs(value13));
  const value10 = value3 + .007;
  const value11 = proportionsHelper5(value3, value2, value8);
  const value12 = .024;
  x.patch(y.at, [value11, value10], [z * (value4 - value12), z * (value5 + value12)], {
    lift: lift + .0042 * value,
    puff: .0014 * value,
    rows: 3,
    cols: 7,
    flip,
    weigh,
    shape: (first, second) => apply(second * 2 - 1) - first,
    size: [value6 * (1 + 2 * value12 / (value5 - value4)), y.v(value10) - y.v(value11)],
    dens: 760,
    paint: (drawing, y2, drawing2) => {
      proportionsHelper1(drawing, y2, w.flap);
      for (const item of [.0045, .0092]) {
        proportionsHelper30(drawing, drawing2, proportionsHelper24(Array.from({
          length: 17
        }, (first, second) => {
          const value13 = second / 8 - 1;
          return [y2.w * (.5 + value13 / 2) - value13 * item, y2.h * (1 - apply(value13)) - item];
        })), surfacesHelper18(w.flap));
      }
      drawing2.fillStyle = proportionsHelper23(-.8);
      drawing2.fillRect(0, .004, y2.w, .002);
      drawing.fillStyle = "rgba(58,36,92,.3)";
      drawing.fillRect(0, 0, y2.w, .0035);
    }
  });
  surfacesHelper23(x, y, proportionsHelper5(value11, value10, w.pointed ? .27 : .3), z * proportionsHelper5(value4, value5, .5), .0062 * ratio, w.stud, lift + .0068 * value);
}
function surfacesHelper26(drawing, value, value2, value3, value4, value5, value6, fillStyle) {
  const apply = value8 => value8.rect(value3, value4, value5, value6);
  const matches = value6 > value5;
  const value7 = shadeColor(fillStyle, .7);
  drawing.save();
  drawing.fillStyle = fillStyle;
  drawing.beginPath();
  apply(drawing);
  drawing.fill();
  drawing.clip();
  drawing.strokeStyle = shadeColor(fillStyle, .86);
  drawing.lineWidth = .0016;
  drawing.beginPath();
  for (let index = -value6; index < value5; index += .0075) {
    drawing.moveTo(value3 + index, value4 + value6);
    drawing.lineTo(value3 + index + value6, value4);
    drawing.moveTo(value3 + index, value4);
    drawing.lineTo(value3 + index + value6, value4 + value6);
  }
  drawing.stroke();
  drawing.restore();
  proportionsHelper28(value, value2, apply, .8, .001);
  for (const item of [.0045, (matches ? value5 : value6) - .0045]) {
    proportionsHelper30(drawing, value, proportionsHelper24(matches ? [[value3 + item, value4], [value3 + item, value4 + value6]] : [[value3, value4 + item], [value3 + value5, value4 + item]]), value7);
  }
}
function surfacesHelper27(value, value2, value3, value4, value5) {
  const {
    g: items
  } = value;
  const value6 = value.b.h;
  const ratio = value6 / 1.93;
  const value7 = value.n(16, 8);
  const value8 = value2.v(value5) - value2.v(value4);
  const values = [-.024, -.0225, -.009, -.005, 0, .005, .009, .0225, .024];
  const items2 = [3e-4, .0032, .0046, .0012, .0026, .0012, .0046, .0032, 3e-4];
  const value9 = values.length - 1;
  const value10 = value9 + 1;
  const value11 = .048 * ratio;
  const value12 = value.atlas.rect(value11, value8, 900, (drawing, y, z) => {
    const ratio2 = y.w / 2;
    const value21 = .0098 * ratio;
    proportionsHelper1(drawing, y, value3.trim);
    drawing.fillStyle = shadeColor(value3.trim, .45);
    drawing.fillRect(ratio2 - value21 / 2, 0, value21, y.h);
    for (let index = 0, index2 = 0; index < y.h; index += .0029, index2++) {
      for (const [item, item2] of [[drawing, surfacesText1], [z, proportionsHelper23(1)]]) {
        item.fillStyle = item2;
        item.fillRect(ratio2 - (index2 % 2 ? .0036 : -2e-4), index, .0034, .0021);
      }
    }
    for (const item3 of [-1, 1]) {
      for (const item4 of [.0068, .0185]) {
        proportionsHelper30(drawing, z, proportionsHelper24([[ratio2 + item3 * item4 * ratio, 0], [ratio2 + item3 * item4 * ratio, y.h]]), surfacesHelper18(value3.trim));
      }
    }
  });
  value.dye(value3.trim, 0, .3, 1, proportionsSettings2.nylon);
  const value13 = Array.from({
    length: value7 + 1
  }, (first, second) => {
    const value21 = proportionsHelper5(value4, value5, second / value7);
    return {
      q: value21,
      n: surfacesHelper20(value2, value21, 0).N,
      r: value2.r0(value21, 0)
    };
  });
  const float64Array = new Float64Array(3);
  const value14 = items.grid(value7, value9, (x, y, z) => {
    const value21 = value13[x];
    value2.at(value21.q, values[y] * ratio / value21.r, float64Array);
    for (let index = 0; index < 3; index++) {
      z[index] = float64Array[index] + value21.n[index] * items2[y] * ratio;
    }
  });
  items.gridNormals(value14, value7, value9, false);
  items.map(value14, value12, (item, index, item2, item3, item4) => {
    const value21 = item - value14.v0;
    item4[0] = value11 / 2 + values[value21 % value10] * ratio * .98;
    item4[1] = Math.floor(value21 / value10) / value7 * value8;
  });
  value2.cling(value14);
  const value15 = surfacesHelper20(value2, value5 - .006, 0);
  const value16 = featuresHelper21(value15.P, value15.N, .0052 * ratio);
  const value17 = featuresHelper17([0, -1, .1]);
  const value18 = featuresHelper21(featuresHelper21(value16, value15.N, .0036 * ratio), value17, .0215 * ratio);
  const value19 = value.skel.add("zip", facesValue1.chest, featuresHelper21(value16, value15.N, .003 * ratio));
  surfacesHelper19(value, surfacesText1);
  value2.cling(featuresHelper58(items, value16, value15.X, value15.Y, surfacesHelper22([[-.0066, .0095], [.0066, .0095], [.008, .001], [.0048, -.011], [-.0048, -.011], [-.008, .001]], ratio), .0024 * ratio, .0016 * ratio));
  const value20 = featuresHelper58(items, value18, value15.X, featuresHelper17(featuresHelper21(value15.Y, value15.N, -.1)), surfacesHelper22([[-.003, .02], [.003, .02], [.0036, .004], [.0056, -.006], [.0056, -.019], [-.0056, -.019], [-.0056, -.006], [-.0036, .004]], ratio), .0015 * ratio, .001 * ratio);
  items.weigh(value20, skeletonHelper1(facesValue1.chest));
  value.share(items, value20, value19, () => 1);
  value.springs.add([value19], featuresHelper21(value18, value17, .02 * ratio), {
    stiff: 90,
    drag: 1.8,
    air: .7,
    radius: .003 * value6,
    limit: 1.2,
    wall: [0, 0, 1]
  });
}
function surfacesHelper28(x, y, z) {
  const ratio = x.b.h / 1.93;
  const value = surfacesHelper14(x, y.open.neck[0], (x.detail > 2 ? .014 : .024) * ratio, true);
  const value2 = value.P.length - 1;
  const value3 = .0032 * ratio;
  const items = [[-.12, -1, .42], [.3, -1, .6], [.72, -1.1, .78], [.96, -.9, .95], [1.02, 0], [.97, 1], [.7, 1.25], [.36, 1.35], [.06, 1, .94], [-.09, .1, .72]];
  x.dye(z.trim, 0, .3, 1, proportionsSettings2.nylon);
  surfacesHelper15(x, y, value, value4 => {
    const ratio2 = Math.min(value4, value2 - value4) / value2;
    const angle = Math.atan2(value.N[value4][1], Math.max(.15, -value.I[value4][1]));
    const value5 = proportionsHelper5(.7, angle, proportionsHelper6(.08, .34, ratio2));
    const value6 = .05 * ratio * proportionsHelper5(.26, 1, proportionsHelper6(0, .13, ratio2));
    const cosine = Math.cos(value5);
    const sine = Math.sin(value5);
    return items.map(([item, item2, item3]) => [-cosine * value6 * item + sine * item2 * value3, sine * value6 * item + cosine * item2 * value3, item3]);
  }, {
    from: 0,
    paint: (drawing, y2, drawing2) => {
      const value4 = y2.h * .46;
      proportionsHelper1(drawing, y2, z.trim);
      drawing.fillStyle = shadeColor(z.accent, .92);
      drawing.fillRect(0, value4 + .006, y2.w, y2.h);
      drawing.fillStyle = z.base;
      drawing.fillRect(0, value4 - .0125, y2.w, .0055);
      for (const item of [.006, value4 - .0165]) {
        proportionsHelper30(drawing, drawing2, proportionsHelper24([[0, item], [y2.w, item]]), surfacesHelper18(z.trim));
      }
      drawing2.fillStyle = proportionsHelper23(-.9);
      drawing2.fillRect(0, value4 + .005, y2.w, .002);
    }
  });
}
function surfacesHelper29(value, value2, value3, value4, value5) {
  const value6 = value.b.h;
  const ratio = value6 / 1.93;
  const items = [featuresHelper61(.632), featuresHelper61(.708)];
  const value7 = .5;
  const value8 = value2.u(value7) - value2.u(-value7);
  const value9 = value2.v(items[1]) - value2.v(items[0]);
  const value10 = shadeColor(value3.trim, 1.7);
  value.patch(value2.at, items, [-value7, value7], {
    lift: .0034 * value6,
    puff: .0036 * value6,
    rows: 4,
    cols: 8,
    weigh: value11 => value2.cling(value11),
    size: [value8, value9],
    dens: 900,
    paint: (x, y, drawing) => {
      proportionsHelper1(x, y, value3.trim);
      for (const item2 of [.0155, .0115]) {
        proportionsHelper30(x, drawing, proportionsHelper24([[0, item2], [y.w, item2]]), value10);
      }
      drawing.fillStyle = proportionsHelper23(-.8);
      drawing.fillRect(0, .019, y.w, .0016);
      const value11 = y.w * .83;
      for (const item3 of [0, .0042]) {
        proportionsHelper30(x, drawing, proportionsHelper24([[value11 - item3, .0155], [value11 - item3, y.h]]), value10);
      }
      for (const item4 of [.0045, .0092]) {
        proportionsHelper30(x, drawing, proportionsHelper24([[item4, 0], [item4, y.h - item4], [y.w - item4, y.h - item4], [y.w - item4, 0]]), value10);
      }
      for (const [item5, item6, item7, item8, fill] of [[value4, .4, .25, .8, value3.accent], [value5, .72, .2, .5, value3.base]]) {
        proportionsHelper2(x, item5, value11 / 2, y.h * item6, y.h * item7, value11 * item8, {
          fill
        });
        proportionsHelper2(drawing, item5, value11 / 2, y.h * item6, y.h * item7, value11 * item8, {
          fill: proportionsHelper23(.9)
        });
      }
    }
  });
  for (const item of [1, -1]) {
    surfacesHelper23(value, value2, proportionsHelper5(items[0], items[1], .94), item * value7 * .94, .0042 * ratio, surfacesText2, .0044 * value6);
  }
}
function surfacesHelper30(value, value2, value3, value4, value5) {
  const {
    g: value6,
    b: value7
  } = value;
  const value8 = value7.h;
  const callback = value7.y;
  const ratio = value8 / 1.93;
  const value9 = .0128 * value8;
  const value10 = .0021 * value8;
  const value11 = value.n(13, 8);
  const value12 = callback(.715);
  const apply = value24 => value2.cling(value24);
  const callback2 = featuresHelper44(value9, value10, 5);
  for (const item of [1, -1]) {
    const items = [];
    const items2 = [];
    for (let index = 0; index <= value11; index++) {
      const ratio2 = index / value11;
      const value13 = proportionsHelper5(.24, Math.PI + .62, ratio2);
      const value14 = item * (proportionsHelper5(.05, .03, proportionsHelper6(.5, 1, ratio2)) + .029 * proportionsHelper7(ratio2, .38, .26)) * value8;
      const sine = Math.sin(value13);
      const cosine = Math.cos(value13);
      let result = .24 * value8;
      for (let index2 = 0; index2 < 10; index2++) {
        result -= (value7.drape(value14, value12 + sine * result, cosine * result) - value5) * .9;
      }
      items.push([value14, value12 + sine * result, cosine * result]);
      items2.push([0, sine, cosine]);
    }
    const value15 = featuresHelper19(items);
    const value16 = surfacesHelper18(value3);
    value.dye(value3, 0, .3, .8, proportionsSettings2.denim);
    const rect = value.atlas.rect(value15, value9 * 2, 760, (x, y, z) => {
      proportionsHelper1(x, y, value3);
      for (const item5 of [.0045, y.h - .0045]) {
        proportionsHelper30(x, z, proportionsHelper24([[0, item5], [y.w, item5]]), value16);
      }
      const value24 = y.w - .052 * ratio;
      const value25 = y.w - .012 * ratio;
      const value26 = .008;
      const value27 = y.h - .008;
      proportionsHelper30(x, z, proportionsHelper24([[value24, value26], [value25, value27], [value25, value26], [value24, value27], [value24, value26], [value25, value26]]), value16);
      proportionsHelper30(x, z, proportionsHelper24([[value24, value27], [value25, value27]]), value16);
    });
    apply(featuresHelper43(value6, items, items2, value.n(5, 6), (x, y, z) => callback2(y, z), {
      skin: {
        rect,
        uv: (x, y, z) => {
          z[0] = x * value15;
          z[1] = value9 + Math.cos(y * surfacesValue1) * value9;
        }
      }
    }));
    surfacesHelper19(value, surfacesText1);
    const maxValue = Math.max(1, Math.round(value11 * .13));
    const value17 = featuresHelper17(featuresHelper21(items[maxValue + 1], items[maxValue - 1], -1));
    const items3 = [1, 0, 0];
    const value18 = items2[maxValue];
    const apply2 = (first, second) => featuresHelper21(featuresHelper21(featuresHelper21(items[maxValue], items3, first * (value9 + .003 * ratio)), value17, second * .0115 * ratio), value18, value10 + .0012 * ratio);
    value.cord([apply2(-1, -1), apply2(1, -1), apply2(1, 1), apply2(-1, 1)], .0026 * ratio, .0022 * ratio, value.n(3, 4), apply, {
      closed: true
    });
    const value19 = items[0][0];
    const value20 = value4 - .02;
    const value21 = surfacesHelper20(value2, value20, surfacesHelper21(value2, value20, value19));
    const item2 = items[0];
    const value22 = value9 + .002 * ratio;
    const apply3 = (first, second) => featuresHelper21(featuresHelper21(featuresHelper21(value21.P, value21.N, .0075 * ratio), value21.X, first * ratio), value21.Y, second * ratio);
    const value23 = skeletonHelper8([[item2[0] - value22, item2[1] + .004 * ratio, item2[2] + value10 + .003 * ratio], [item2[0] + value22, item2[1] + .004 * ratio, item2[2] + value10 + .003 * ratio], apply3(.0125, .012), apply3(.0105, -.005), apply3(0, -.0125), apply3(-.0105, -.005), apply3(-.0125, .012)], value.n(10, 9), true);
    value.cord(value23, .0023 * ratio, .0023 * ratio, value.n(3, 4), apply, {
      closed: true,
      up: value21.N
    });
    surfacesHelper23(value, value2, value20, surfacesHelper21(value2, value20, value19), .0092 * ratio, surfacesText2, .007 * ratio);
  }
  for (const item3 of [1, -1]) {
    for (const item4 of [.567, .545]) {
      surfacesHelper23(value, value2, featuresHelper61(item4), item3 * 1.32, .0076 * ratio, surfacesText2, .002);
    }
  }
}
const surfacesValue2 = Math.PI;
const surfacesValue3 = surfacesValue2 * 2;
function surfacesHelper31(x, y, z, w) {
  const {
    b: value,
    g: items
  } = x;
  const value2 = value.h;
  const callback = value.y;
  const value3 = proportionsHelper5(.92, 1.12, value.spec.bulk);
  const value4 = Math.round(x.n(28, 16) / 2) * 2;
  const value5 = x.n(5, 4);
  const value6 = 5 + value5;
  const length = value4 + 1;
  const value7 = skeletonHelper2(facesValue1.chest, facesValue1.neck, (first, second) => .35 * proportionsHelper6(callback(.82), callback(.86), second));
  const apply = value18 => items.weigh(value18, value7);
  const float64Array = new Float64Array(3);
  const float64Array2 = new Float64Array(3);
  const iterator = x.dice();
  const apply2 = value18 => proportionsHelper6(.85, 2.5, surfacesValue2 - Math.abs(surfacesValue2 - value18));
  const apply3 = value18 => surfacesValue2 - Math.abs(surfacesValue2 - value18);
  const apply4 = value18 => {
    const value19 = apply3(value18);
    return proportionsHelper5(proportionsHelper5(.798, .842, proportionsHelper6(0, 1.5, value19)), .83, proportionsHelper6(1.5, surfacesValue2, value19));
  };
  const apply5 = value18 => value.neckR + proportionsHelper5(.0165, .043 * value3, apply2(value18)) * value2;
  const apply6 = value18 => {
    const value19 = apply2(value18);
    const sine = Math.sin(value18);
    const cosine = Math.cos(value18);
    const value20 = proportionsHelper5(.012, -.012, value19) * value2;
    const value21 = callback(apply4(value18));
    const value22 = apply5(value18);
    const apply10 = (first, second) => [sine * first * proportionsHelper5(1.1, 1.18, value19), second, cosine * first + value20];
    const value23 = surfacesValue2 - apply3(value18);
    y.at(proportionsHelper5(featuresHelper61(.704), .79, proportionsHelper6(0, 1.45, value23) ** .85), value18, float64Array);
    const items3 = [float64Array[0], float64Array[1], float64Array[2]];
    const value24 = featuresHelper17([items3[0], .012 * value2, items3[2] - value20]);
    const value25 = proportionsHelper5(.012, .05 * value3, value19) * value2;
    const value26 = apply10(value22 + .0115 * value2, value21 - .017 * value2);
    const value27 = featuresHelper21(value26, [sine * .013 * value2, -proportionsHelper5(.004, .03, value19) * value2, cosine * .013 * value2]);
    const value28 = featuresHelper21(featuresHelper21(items3, value24, value25), [0, proportionsHelper5(.004, -.014, value19) * value2, 0]);
    const items4 = [apply10(proportionsHelper5(value22 - .006 * value2, value.neckR + .002 * value2, value19), value21 - proportionsHelper5(.036, .034, value19) * value2), apply10(value22 - .0085 * value2, value21 - .008 * value2), apply10(value22 - .005 * value2, value21 + .0022 * value2), apply10(value22 + .0055 * value2, value21 + .0028 * value2), apply10(value22 + .0108 * value2, value21 - .006 * value2)];
    for (let index2 = 0; index2 <= value5; index2++) {
      const ratio = index2 / value5;
      const value29 = 1 - ratio;
      items4.push([0, 1, 2].map(item2 => value26[item2] * value29 * value29 * value29 + 3 * value27[item2] * value29 * value29 * ratio + 3 * value28[item2] * value29 * ratio * ratio + items3[item2] * ratio * ratio * ratio));
    }
    return items4;
  };
  const value8 = Array.from({
    length
  }, (first, second) => apply6(second / value4 * surfacesValue3));
  const value9 = value8[value4 >> 1];
  const items2 = [0];
  for (let index = 1; index <= value6; index++) {
    items2.push(items2[index - 1] + Math.hypot(...featuresHelper21(value9[index], value9[index - 1], -1)));
  }
  const value10 = .44 * value2;
  const value11 = items2[value6];
  const apply7 = (first, second) => [first / surfacesValue3 * value10, value11 - proportionsHelper5(items2[5], value11, second)];
  const {
    folds,
    draw
  } = featuresHelper77(apply7, {
    ...featuresSettings7.fleece,
    wide: .03
  }, iterator, value2 / 1.93);
  for (const item of [1, -1]) {
    const apply8 = value18 => item > 0 ? value18 : surfacesValue3 - value18;
    const value12 = item > 0 ? 1 : .75;
    draw([apply8(.7), .2], [apply8(2.62), .5], {
      w: [.7, 1],
      h: .8 * value12,
      bow: .1,
      from: .2,
      top: .6,
      line: .9
    });
    draw([apply8(1.1), .66], [apply8(2.84), .8], {
      w: [.7, .9],
      h: .75,
      bow: .08,
      from: .3,
      top: .55,
      line: .8
    });
    draw([apply8(2.45), .12], [apply8(2.95), .62], {
      w: [.5, .9],
      h: .55 * value12,
      drop: [item, 0],
      top: .7,
      line: .6
    });
  }
  draw([surfacesValue2 - .75, .16], [surfacesValue2 + .65, .2], {
    w: [.8, .8],
    h: .7,
    bow: .12,
    top: .5,
    line: .7
  });
  const featuresController3 = new FeaturesController3(folds, value10, .9 * Math.max(value10 / value4, value11 / value6));
  const value13 = shadeColor(z.trim, .8);
  shadeColor(z.base, colorBrightness(z.base) > .5 ? .74 : 1.35);
  const value14 = x.atlas.rect(value10, value11, 620, (drawing, y2, z2) => {
    proportionsHelper1(drawing, y2, z.base);
    drawing.fillStyle = value13;
    drawing.fillRect(-.01, -.01, y2.w + .02, items2[2] + .01);
    paintGarmentSeam(drawing, z2, proportionsHelper24([[-.01, items2[5]], [y2.w + .01, items2[5]]]), z.base, [proportionsHelper24([[-.01, items2[5] - .005], [y2.w + .01, items2[5] - .005]])]);
    paintGarmentSeam(drawing, z2, proportionsHelper24([[y2.w / 2, items2[2]], [y2.w / 2, y2.h]]), z.base, [-1, 1].map(item2 => proportionsHelper24([[y2.w / 2 + item2 * .006, items2[2]], [y2.w / 2 + item2 * .006, y2.h]])));
    featuresHelper75(drawing, z2, y2, folds);
  });
  x.dye(z.base, 0, .3, 1, proportionsSettings2.fleece);
  const value15 = items.grid(value6, value4, (x2, y2, z2) => {
    const value18 = value8[y2][x2];
    z2[0] = value18[0];
    z2[1] = value18[1];
    z2[2] = value18[2];
  }, true);
  items.gridNormals(value15, value6, value4, true, true);
  const apply9 = (first, second) => {
    second[0] = first % length / value4 * value10;
    second[1] = value11 - items2[Math.floor(first / length)];
  };
  items.map(value15, value14, (item2, index2, item3, item4, item5) => apply9(item2 - value15.v0, item5));
  items.tint(value15, (x2, y2, z2, w2) => {
    const value18 = w2 - value15.v0;
    const value19 = apply2(value18 % length / value4 * surfacesValue3);
    return [proportionsHelper5(.62, .34, value19), proportionsHelper5(.8, .62, value19), .92][Math.floor(value18 / length)] ?? 1;
  });
  featuresHelper69(items, value15, value6, value4, value10, featuresController3, apply9, value18 => proportionsHelper6(3.4, 5.4, Math.floor(value18 / length)) * proportionsHelper6(0, .5, apply3(value18 % length / value4 * surfacesValue3)));
  items.tint(value15, (x2, y2, z2, w2) => proportionsHelper5(.72, 1, proportionsHelper6(-.75, .05, items.nrm[w2 * 3 + 1])) * proportionsHelper5(.9, 1, proportionsHelper6(callback(.7), callback(.76), y2)));
  items.each(value15, value18 => {
    const value19 = value18 - value15.v0;
    if (value19 >= 4 * length) {
      items.ink[value18] *= proportionsHelper6(.86, .99, apply2(value19 % length / value4 * surfacesValue3));
    }
  });
  apply(value15);
  const value16 = x.skel.add("hood", facesValue1.chest, [0, callback(.78), value9[5][2]]);
  x.springs.mass(value16, {
    stiff: 250,
    damp: 4.6,
    most: .034
  });
  x.share(items, value15, value16, value18 => proportionsHelper6(-.03 * value2, -.085 * value2, items.pos[value18 * 3 + 2]) * proportionsHelper5(1, .35, proportionsHelper6(callback(.8), callback(.84), items.pos[value18 * 3 + 1])));
  const float64Array3 = new Float64Array(3);
  const value17 = [.739, .731].sort(() => iterator.next() - .5);
  [1, -1].forEach((item2, index2) => {
    const value18 = apply6(item2 > 0 ? .34 : surfacesValue3 - .34)[4];
    const up = featuresHelper17([Math.sin(.34) * item2, .15, Math.cos(.34)]);
    x.dye("#d9dde2", .85, .85, .6, proportionsSettings2.metal);
    const value19 = featuresHelper21(value18, up, .0012 * value2);
    const items3 = [Math.cos(.34), 0, -Math.sin(.34) * item2];
    apply(items.sweep(Array.from({
      length: 8
    }, (first, second) => {
      const value27 = second / 8 * surfacesValue3;
      return featuresHelper21(featuresHelper21(value19, items3, Math.cos(value27) * .0034 * value2), [0, 1, 0], Math.sin(value27) * .0034 * value2);
    }), () => [.0011 * value2, .0011 * value2], 5, {
      closed: true,
      up
    }));
    const items4 = [value18, featuresHelper21(featuresHelper21(value18, up, .0075 * value2), [0, -.003 * value2, 0])];
    const value20 = value17[index2];
    for (let index3 = 1; index3 <= 4; index3++) {
      const ratio = index3 / 4;
      const value21 = item2 * (proportionsHelper5(.25, .2, ratio) + .035 * Math.sin(ratio * 5 + index2 * 2.4));
      y.at(featuresHelper61(proportionsHelper5(.768, value20, ratio)), value21, float64Array3);
      y.at(featuresHelper61(proportionsHelper5(.768, value20, ratio)), value21 + .05, float64Array2);
      const value22 = featuresHelper17([float64Array3[0], 0, float64Array3[2]]);
      items4.push([float64Array3[0] + value22[0] * .0055 * value2, float64Array3[1], float64Array3[2] + value22[2] * .0055 * value2]);
    }
    x.dye(z.trim, .05, .3, .8, proportionsSettings2.knit);
    const values = skeletonHelper8(items4, x.n(8, 6));
    const value23 = values.length - 1;
    const value24 = x.skel.add("cord", facesValue1.chest, values[1]);
    const items5 = [x.cord(values, .0028 * value2, .0028 * value2, x.n(3, 5), apply, {
      round: true
    })];
    const value25 = values[value23];
    const value26 = featuresHelper17(featuresHelper21(value25, values[value23 - 1], -1));
    if (w === "knot") {
      items5.push(x.cord([featuresHelper21(value25, value26, -.004 * value2), value25, featuresHelper21(value25, value26, .004 * value2)], .0056 * value2, .0054 * value2, 7, apply, {
        round: true
      }));
      items5.push(x.cord([featuresHelper21(value25, value26, .006 * value2), featuresHelper21(value25, value26, .017 * value2)], .0034 * value2, .0034 * value2, 5, apply));
    } else {
      x.dye("#d9dde2", .85, .85, .8, proportionsSettings2.metal);
      items5.push(x.cord([featuresHelper21(value25, value26, -.002 * value2), featuresHelper21(value25, value26, .015 * value2)], .0034 * value2, .0034 * value2, 7, apply, {
        round: true
      }));
    }
    x.springs.add([value24], featuresHelper21(value25, value26, .014 * value2), {
      stiff: 95,
      drag: 1.9,
      air: .9,
      radius: .004 * value2,
      limit: 1.3,
      wall: [0, 0, 1]
    });
    for (const item3 of items5) {
      x.share(items, item3, value24, value27 => proportionsHelper6(values[1][1], values[1][1] - .025 * value2, items.pos[value27 * 3 + 1]));
    }
  });
  x.dye(z.base, 0, .3, 1, proportionsSettings2.fleece);
}
function surfacesHelper32(x, y, z) {
  const {
    g: items,
    b: value
  } = x;
  const value2 = value.h;
  const ratio = value2 / 1.93;
  const value3 = x.n(6, 4);
  const value4 = x.n(13, 8);
  const value5 = value4 + 1;
  const value6 = featuresHelper61(.499);
  const value7 = featuresHelper61(.588);
  const value8 = .96;
  const value9 = x.dice();
  const value10 = Math.abs(y.u(value8) - y.u(-value8));
  const value11 = y.v(value7) - y.v(value6);
  const float64Array = new Float64Array(3);
  const float64Array2 = new Float64Array(3);
  const float64Array3 = new Float64Array(3);
  const apply = value16 => 1 - .44 * proportionsHelper6(.22, .98, value16);
  const apply2 = (first, second) => [(.5 + first / 2) * value10, second * value11];
  const {
    folds,
    draw
  } = featuresHelper77(apply2, {
    ...featuresSettings7.fleece,
    wide: .022,
    high: .0075
  }, value9, ratio);
  for (const item of [1, -1]) {
    draw([item * .7, .5], [item * .16, .12], {
      w: [.9, .6],
      h: 1,
      bow: .12,
      from: .5,
      top: .25,
      line: .9
    });
    draw([item * .52, .9], [item * .3, .36], {
      w: [.7, .6],
      h: .7,
      drop: [item, 0],
      from: .4,
      top: .3,
      line: .6
    });
  }
  const featuresController3 = new FeaturesController3(folds, 0, .9 * Math.max(value10 / value4, value11 / value3));
  const value12 = shadeColor(z.base, colorBrightness(z.base) > .5 ? .72 : 1.35);
  x.dye(z.base, 0, .3, 1, proportionsSettings2.fleece);
  const value13 = x.atlas.rect(value10, value11, 640, (drawing, y2, drawing2) => {
    proportionsHelper1(drawing, y2, shadeColor(z.base, .97));
    const apply4 = (first, second) => proportionsHelper25(Array.from({
      length: 9
    }, (first2, second2) => {
      const value18 = proportionsHelper5(.2, 1.03, second2 / 8);
      return [y2.w * (.5 + first * apply(value18) / 2) - first * second, y2.h * (1 - value18)];
    }));
    for (const item2 of [1, -1]) {
      drawing.strokeStyle = z.trim;
      drawing.lineWidth = .034;
      drawing.beginPath();
      apply4(item2, 0)(drawing);
      drawing.stroke();
      paintGarmentSeam(drawing, drawing2, apply4(item2, .018), z.base, [apply4(item2, .0225)]);
      for (const item3 of [.004, .0085]) {
        proportionsHelper30(drawing, drawing2, proportionsHelper24([[y2.w / 2 + item2 * (y2.w / 2 - item3), y2.h * .82], [y2.w / 2 + item2 * (y2.w / 2 - item3), y2.h]]), value12);
      }
    }
    for (const item4 of [.004, .0085, y2.h - .004, y2.h - .0085]) {
      proportionsHelper30(drawing, drawing2, proportionsHelper24([[0, item4], [y2.w, item4]]), value12);
    }
    featuresHelper75(drawing, drawing2, y2, folds);
    for (const item5 of [1, -1]) {
      for (const [item6, item7] of [[.955, .012], [.235, .012]]) {
        const value16 = y2.w * (.5 + item5 * apply(item6) / 2) - item5 * item7;
        const value17 = y2.h * (1 - item6);
        drawing.fillStyle = z.trim;
        drawing.fillRect(value16 - .0075, value17 - .0022, .015, .0044);
        drawing2.fillStyle = proportionsHelper23(1);
        drawing2.fillRect(value16 - .0075, value17 - .0022, .015, .0044);
      }
    }
  });
  const value14 = items.grid(value3, value4, (x2, y2, z2) => {
    const ratio2 = x2 / value3;
    const value16 = y2 / value4 * 2 - 1;
    const value17 = proportionsHelper5(value6, value7, ratio2);
    const value18 = value16 * value8;
    y.at(value17, value18, float64Array);
    y.at(value17, value18 + .02, float64Array2);
    y.at(value17 + .01, value18, float64Array3);
    const value19 = featuresHelper17([(float64Array2[1] - float64Array[1]) * (float64Array3[2] - float64Array[2]) - (float64Array2[2] - float64Array[2]) * (float64Array3[1] - float64Array[1]), (float64Array2[2] - float64Array[2]) * (float64Array3[0] - float64Array[0]) - (float64Array2[0] - float64Array[0]) * (float64Array3[2] - float64Array[2]), (float64Array2[0] - float64Array[0]) * (float64Array3[1] - float64Array[1]) - (float64Array2[1] - float64Array[1]) * (float64Array3[0] - float64Array[0])]);
    const value20 = apply(ratio2) - Math.abs(value16);
    const value21 = proportionsHelper7(value20, 0, .2) * proportionsHelper6(.2, .42, ratio2) * proportionsHelper6(1.02, .86, ratio2);
    const value22 = value2 * (.0028 + .006 * Math.sin(surfacesValue2 * ratio2) * Math.cos(value16 * surfacesValue2 / 2) + .0085 * value21);
    for (let index = 0; index < 3; index++) {
      z2[index] = float64Array[index] + value19[index] * value22;
    }
  });
  items.gridNormals(value14, value3, value4, false);
  const apply3 = (first, second) => {
    second[0] = first % value5 / value4 * value10;
    second[1] = Math.floor(first / value5) / value3 * value11;
  };
  items.map(value14, value13, (item2, index, item3, item4, item5) => apply3(item2 - value14.v0, item5));
  featuresHelper69(items, value14, value3, value4, 0, featuresController3, apply3, value16 => {
    const ratio2 = Math.floor(value16 / value5) / value3;
    return proportionsHelper6(0, .14, ratio2) * proportionsHelper6(1, .9, ratio2);
  });
  const value15 = items.clip(value14, (x2, y2, z2, w) => {
    const value16 = w - value14.v0;
    return Math.abs(value16 % value5 / value4 * 2 - 1) - apply(Math.floor(value16 / value5) / value3);
  });
  items.rim(value15, .004 * value2, .03, .55);
  items.end(value14);
  y.cling(value14);
}
const surfacesTable1 = [{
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
const surfacesLimit1 = 2.004;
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
  const slope = proportionsHelper5(.13, .34, femininity);
  const sizeScale = height / 1.93;
  const trimThickness = .0042 * (height / 1.9);
  const detailedTrim = outfitBuilder.detail > 1;
  const topCut = top.cut ?? {
    seam: ["set", "raglan", "drop"][featuresHelper57(`${athlete.id}s`, 3)],
    vee: featuresHelper57(`${athlete.id}v`, 3) === 0,
    rolled: featuresHelper57(`${athlete.id}r`, 4) === 0,
    ...surfacesTable1[featuresHelper57(`${athlete.id}c`, surfacesTable1.length)],
    hem: ["level", "round", "slit"][featuresHelper57(athlete.id, 3)]
  };
  const belly = body.spec.belly;
  const hangFrom = proportionsHelper5(featuresLimit5, .68, proportionsHelper6(.4, .9, belly));
  const hasToolBelt = athlete.look.acc.some(event => event.type === "tool_belt");
  const hasWaistShirt = athlete.look.acc.some(event => event.type === "waist_shirt");
  const hasApron = athlete.look.acc.some(event => event.type === "apron");
  const waistLevel = featuresHelper60(body);
  const tuck = !hasWaistShirt && !hasToolBelt && !hasApron ? topCut.tuck : undefined;
  const fullyTucked = tuck === true;
  const partialTuck = tuck && tuck !== true ? tuck : undefined;
  const apronFlare = value => ({
    flare: proportionsHelper5(.15, 1, proportionsHelper6(.9, 1.5, Math.min(value, 2 * Math.PI - value)))
  });
  const tuckAt = tuck ? partialTuck ? value => proportionsHelper6(partialTuck[1] + .9, partialTuck[1], Math.abs(Math.atan2(Math.sin(value - partialTuck[0]), Math.cos(value - partialTuck[0])))) : () => 1 : undefined;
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
      const value4 = proportionsHelper5(1, sine > 0 ? .22 : .95, sine * sine);
      if (value.cuff) {
        return height * proportionsHelper5(.006 + value.loose * value4 * (proportionsHelper6(0, value2 * .45, first) + .55 * proportionsHelper7(first, value2 - .055 * height, .05 * height)), .0022, proportionsHelper6(value2 - .034 * height, value2 - .02 * height, first));
      }
      return height * (.006 + value3 * value4 * proportionsHelper6(0, value2 * .9, first));
    };
  };
  const fabric = top.type === "vest" && top.pattern === "solid" ? proportionsSettings2.denim : featuresSettings6[top.type];
  const foldContrast = value => proportionsHelper5(1, .6, proportionsHelper6(.5, .85, colorBrightness(value)));
  const makeFoldProfile = (first, second = fabric) => {
    const value = featuresHelper59(second);
    return {
      ...value,
      high: value.high * first
    };
  };
  const makeFoldMask = (x, y, z, w) => (first, second) => {
    const value = Math.abs(second);
    return 1 - .9 * proportionsHelper6(featuresHelper61(x - .014), featuresHelper61(x), first) * proportionsHelper6(featuresHelper61(y + .014), featuresHelper61(y), first) * proportionsHelper6(z - .12, z, value) * proportionsHelper6(w + .12, w, value);
  };
  let coversTorso = () => false;
  let insetFactor = () => 0;
  const patternLayout = (first, second) => ({
    front: first.front,
    back: first.back,
    sides: [0, first.left],
    chest: second.h - first.v(featuresHelper61(.738)),
    hem: second.h - first.v(featuresHelper61(hemLevel)),
    panel: Math.min(2 * halfShoulderWidth * panelWidthScale, first.W * .27),
    flank: first.flank || undefined
  });
  let hemLevel = .47;
  let panelWidthScale = .72;
  const isFleeceOrVest = fabric === proportionsSettings2.fleece || top.type === "vest";
  const buildLayer = function* (first, callback) {
    const value = first.layer ?? 0;
    coatClearance = Math.max(coatClearance, (.0048 + .15 * first.loose + value) * height + .0042 * (height / 1.9));
    const value2 = first.side ?? .852;
    const value3 = featuresHelper61(first.hem);
    const callback2 = first.over && makeSleeveEase(first.over);
    const ease = (first2, second) => height * (.0048 + value + first.loose * proportionsHelper5(1, .85, femininity) * proportionsHelper5(proportionsHelper6(.72, .12, first2), proportionsHelper6(.62, .36, first2), Math.sin(second) ** 2) * proportionsHelper5(.88, 1, proportionsHelper6(-.12, .14, first2)) + (first.tuck ? .011 * first.tuck(second) * proportionsHelper7(first2, featuresHelper61(waistLevel + .03), .13) : 0));
    const ratio = Math.min(...[.72, .73, .74, .75].map(item4 => outfitBuilder.trunk.r(featuresHelper61(item4), Math.PI / 2) + ease(featuresHelper61(item4), Math.PI / 2))) / halfShoulderWidth;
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
    outfitBuilder.dye(value8.base, 0, .3, 1, first.inner ? proportionsSettings2.cotton : fabric);
    const apply4 = value22 => ({
      ...value22,
      hand: makeFoldProfile(first.folds, first.inner ? proportionsSettings2.cotton : fabric),
      scale: sizeScale * proportionsHelper5(1, 1.35, proportionsHelper4(belly)),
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
          return proportionsHelper5(value23, featuresHelper61(waistLevel - .014), first.tuck(value22));
        }
        return value23;
      },
      tuck: first.tuck,
      weigh: first.tuck && ((x, y, z, w) => weighTorso(x, y - .03 * height * first.tuck(Math.atan2(x, z)) * proportionsHelper6(body.y(.63), body.y(.59), y), z, w)),
      top: value22 => {
        const value23 = Math.abs(Math.sin(value22));
        const matches4 = Math.cos(value22) > 0;
        const value24 = first.vee || value11 && matches4 ? proportionsHelper4(value23 / .86) : Math.pow(proportionsHelper6(.06, .97, value23), 1.3);
        return proportionsHelper5(matches4 ? first.front - (value11 && !first.vee ? .045 : 0) : first.back, value2, value24);
      },
      ease,
      belt: hasToolBelt ? {
        t: featuresHelper61(.55),
        ease: (.0055 + value * .75) * height
      } : undefined,
      slope: first.slope,
      drape: first.drape ?? proportionsHelper5(.8, .45, femininity),
      rib: first.rib,
      calm: first.calm,
      bound: detailedTrim ? {
        neck: value6 > 0,
        cut: value7 !== 0
      } : undefined,
      folds: value22 => featuresHelper78(apply4(value22)),
      bends: outfitBuilder.detail && !first.inner ? value22 => featuresHelper79(apply4(value22)) : undefined,
      into: first.hole && !first.over ? featuresHelper61(value5) - .2 : undefined,
      hole: value12 ? callback3 ? (x, y, z) => Math.max(callback3(x, y, z), apply3(x, y, z)) : apply3 : callback3,
      open: first.open,
      hang: value9 ? undefined : first.hang && {
        at: featuresResult2,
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
        from: featuresHelper61((hasApron || hasToolBelt) && first.hem < .53 ? Math.min(first.hang.from, .55) : first.hang.from)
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
          proportionsHelper30(x, w, createOffsetSeamPath(y, item4, value22 + item6), value16);
        }
      }
    });
    yield;
    if (detailedTrim) {
      const matches3 = outfitBuilder.detail > 2;
      const value18 = (matches3 ? .0125 : .021) * sizeScale;
      const value19 = first.tape ?? (first.inner || fabric !== proportionsSettings2.mesh ? "rib" : "pipe");
      const apply5 = value22 => value22.every(item4 => outfitBuilder.g.pos[item4[0] * 3 + 1] < body.y(.55));
      const apply6 = (x, y, z, w) => {
        outfitBuilder.dye(value8.trim, 0, .3, 1, value19 === "rib" ? proportionsSettings2.rib : value19 === "fold" ? fabric : proportionsSettings2.cotton);
        surfacesHelper15(outfitBuilder, value17, surfacesHelper14(outfitBuilder, x, value18, w), () => surfacesHelper16(y * sizeScale, trimThickness, z, matches3), {
          paint: (x2, y2, z2) => surfacesHelper34(x2, y2, z2, value8.trim, value15, value19)
        });
      };
      if (value6) {
        for (const item2 of value17.open.neck) {
          apply6(item2, value6, value6 * .7, value11);
        }
      }
      for (const item3 of value17.open.cut) {
        if (apply5(item3)) {
          outfitBuilder.dye(value8.base, 0, .3, 1, first.inner ? proportionsSettings2.cotton : fabric);
          value17.cling(outfitBuilder.g.rim(item3.flat(), trimThickness, .03, .72));
        } else {
          if (value7 === "torn") {
            surfacesHelper17(outfitBuilder, value17, surfacesHelper14(outfitBuilder, item3, value18), outfitBuilder.rnd, trimThickness, {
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
    const value21 = first.hang && first.hang.from !== hangFrom && !value9 ? featuresHelper61(first.hang.from) - .02 : -9;
    const apply8 = (value22, value23, value24, value25, value26) => value22 > Math.max(options2.hem(value23) + proportionsHelper5(.05, 0, first.tuck?.(value23) ?? 0), value21) && value22 < options2.top(value23) - .075 && (!callback3 || apply7(value22, value23, value24, value25, value26) < -value20) && (!first.open || first.open(value24, value25, value26) < -value20);
    coversTorso = (value22, value23, value24, value25, value26) => coversTorso2(value22, value23, value24, value25, value26) || apply8(value22, value23, value24, value25, value26);
    const apply9 = (value22, value23, value24, value25, value26) => Math.min(proportionsHelper4((value22 - options2.hem(value23)) / .04), proportionsHelper4((options2.top(value23) - value22) / .05), callback3 ? proportionsHelper4(-apply7(value22, value23, value24, value25, value26) / (.6 * value20)) : 1, first.open ? proportionsHelper4(-first.open(value24, value25, value26) / (.6 * value20)) : 1);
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
        const value24 = featuresLimit4 * height * apply9(value22, value23, y, z, w);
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
      swing: matches3 ? undefined : featuresSettings8.sleeve,
      ease: makeSleeveEase(y),
      slope: value2 => proportionsHelper5(matches3 ? .3 : .18, Math.sin(value2) > 0 ? .5 : .08, Math.sin(value2) ** 2),
      slant: matches3 ? 0 : .007 * height,
      cuff: y.cuff ? to - .034 * height : undefined,
      folds: (first2, second) => featuresHelper82(apply3(first2, second)),
      bends: matches3 && outfitBuilder.detail ? (first2, second) => featuresHelper83(apply3(first2, second)) : undefined,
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
          paintGarmentPattern(drawing, y2, pattern, z.dye, options2, outfitBuilder.press(surfacesLimit1 + 3 + (side ?? 0)));
        } else {
          proportionsHelper1(drawing, y2, first);
        }
        if (z.stripe) {
          drawing.fillStyle = z.stripe;
          for (const item2 of [-1, 1]) {
            drawing.fillRect(y2.w * .5 + item2 * .013 - .0055, 0, .011, y2.h);
          }
        }
        paintGarmentSeam(drawing, drawing2, proportionsHelper24([[0, -.01], [0, y2.h], [y2.w, y2.h + .01], [y2.w, -.01]]), first);
        const value2 = y2.h - to + .3 * body.d.upperArm;
        if (topCut.seam === "drop" && value2 > .02) {
          paintGarmentSeam(drawing, drawing2, proportionsHelper24([[-.01, value2], [y2.w + .01, value2]]), first, [proportionsHelper24([[-.01, value2 - .0055], [y2.w + .01, value2 - .0055]])]);
        } else {
          if (topCut.seam !== "raglan") {
            paintGarmentSeam(drawing, drawing2, createOffsetSeamPath(y2, z2), first, [createOffsetSeamPath(y2, z2, .0055)]);
          }
        }
        if (y.cuff) {
          featuresHelper62(drawing, y2, y2.h - .034 * height, y2.h, z.dye.trim, drawing2);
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
        drawing2.fillStyle = proportionsHelper23(-.8);
        drawing2.fillRect(-.01, value4 - .0014, y2.w + .02, .0018);
        for (const item3 of [.0045, .0088]) {
          proportionsHelper30(drawing, drawing2, proportionsHelper24([[-.01, value4 + item3], [y2.w + .01, value4 + item3]]), shadeColor(value6, colorBrightness(value6) > .5 ? .76 : 1.35));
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
    paintGarmentPattern(value, value2, top.pattern, palette, value4, outfitBuilder.press(surfacesLimit1), value5);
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
        base: surfacesHelper33(top),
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
        proportionsHelper30(value, value5, createOffsetSeamPath(value2, value3.hem, value6 * 1.5 + (value6 ? -.0125 : .009) + item2), shadeColor(value7, colorBrightness(value7) > .5 ? .76 : 1.35));
      }
    }
    if (!entry.hood && !fullyTucked && top.type !== "crop") {
      clothingHelper19(value, value5, value2, value4.front + .105 * sizeScale, value4.hem - .066 * sizeScale, .03 * sizeScale, .038 * sizeScale, top.trim === top.base ? top.accent : top.trim, top.base, featuresHelper56(athlete.crew, value4.front + .105 * sizeScale, value4.hem - .066 * sizeScale, .0098 * sizeScale));
    }
  };
  const paintSeams = (x, y, z, w) => {
    const apply3 = (first, second) => [w.u(first), z.h - w.v(second)];
    const apply4 = items => proportionsHelper25(items.map(([item5, item6]) => apply3(item5, item6)));
    for (const item2 of [0, z.w, w.left]) {
      paintGarmentSeam(x, y, proportionsHelper24([[item2, -.01], [item2, z.h + .01]]), top.base);
    }
    if (topCut.seam === "raglan" && w.joint?.sewn) {
      for (const item3 of [0, Math.PI]) {
        for (const item4 of [1, -1]) {
          paintGarmentSeam(x, y, apply4([[item3 + item4 * 1.32, featuresHelper61(.7)], [item3 + item4 * 1.12, featuresHelper61(.722)], [item3 + item4 * .92, featuresHelper61(.748)], [item3 + item4 * .78, .7], [item3 + item4 * .6, .92]]), top.base);
        }
      }
    } else {
      if (top.type !== "tank" && top.type !== "cutoff" && top.type !== "tank_over_tee") {
        paintGarmentSeam(x, y, apply4([-1.3, -.9, -.45, 0, .45, .9, 1.3].map(item5 => [Math.PI + item5, featuresHelper61(.739) - .022 * Math.cos(item5)])), top.base);
      }
    }
  };
  outfitBuilder.dye(top.base, 0, .3, 1, fabric);
  const hemMotion = hasWaistShirt ? {
    from: .54,
    o: {
      ...featuresSettings8.jersey,
      stiff: 110,
      bunch: .25,
      bend: {
        at: .5,
        keep: .4,
        most: .8
      }
    },
    shape: value => {
      const value2 = proportionsHelper6(1.25, .7, Math.min(value, 2 * Math.PI - value));
      return {
        flare: value2,
        give: value2
      };
    }
  } : {
    from: hangFrom,
    o: top.type === "tank" && (topCut.long ?? 0) > .01 ? {
      ...featuresSettings8.jersey,
      flare: .34,
      wide: 1.1,
      puff: .2
    } : featuresSettings8.jersey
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
      front: featuresHelper61(.79),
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
      proportionsHelper1(x, y, innerPalette.base);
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
      mat: proportionsSettings2.cotton
    });
  };
  switch (top.type) {
    case "tank":
      outerLayer = yield* buildLayer({
        hem: .448 - extraLength,
        front: featuresHelper61(.772),
        back: .8,
        hole: [proportionsHelper5(.67, .62, femininity), .697],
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
        front: featuresHelper61(.782),
        back: .82,
        sleeve,
        loose: .03 * widthScale,
        folds: .9,
        slope: .12,
        hang: {
          from: .73,
          o: {
            ...featuresSettings8.jersey,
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
        front: featuresHelper61(.79),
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
        front: featuresHelper61(.762),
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
          front: featuresHelper61(.764),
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
            o: featuresSettings8.fleece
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
          featuresHelper62(value, value2, value4.hem - .055 * (height / 1.9), value2.h, top.trim, value5);
        });
        yield;
        if (matches) {
          sleeveEnd = yield* buildSleeves(outerLayer, sleeve, {
            dye: palette,
            pattern: top.pattern
          });
        }
        yield;
        surfacesHelper31(outfitBuilder, outerLayer, palette, featuresHelper57(athlete.id, 2) ? "knot" : "tip");
        surfacesHelper32(outfitBuilder, outerLayer, palette);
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
            o: featuresSettings8.nylon
          }
        }, (value, value2, value3, value4, value5) => {
          paintGarmentPattern(value, value2, top.pattern, palette, value4, outfitBuilder.press(surfacesLimit1), value5);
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
            base: surfacesHelper33(top),
            e: value5
          });
          featuresHelper62(value, value2, value4.hem - .042 * (height / 1.9), value2.h, top.trim, value5);
        });
        yield;
        sleeveEnd = yield* buildSleeves(outerLayer, sleeve, {
          dye: palette,
          pattern: top.pattern,
          stripe: top.trim
        });
        yield;
        surfacesHelper27(outfitBuilder, outerLayer, palette, featuresHelper61(.463 - extraLength), .79);
        surfacesHelper28(outfitBuilder, outerLayer, palette);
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
              proportionsHelper2(x, top.text, w.front, w.chest + .03, .05 * (height / 1.93), .064 * height, {
                fill: top.trim
              });
            }
          }
        });
        yield;
        const open = (x, y, z) => z > 0 ? proportionsHelper5(.02, .05, proportionsHelper6(bodyY(.55), bodyY(.79), y)) * height - Math.abs(x) : -.05 * height;
        const apply = value => value + Math.max(0, -extraLength) * proportionsHelper4((.75 - value) / .16);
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
              ...featuresSettings8.nylon,
              stiff: 70,
              flare: .9,
              twist: .35,
              bunch: .85
            },
            at: featuresResult3,
            shape: value => ({
              flare: proportionsHelper5(.6, 1, proportionsHelper6(1.6, .6, Math.min(value, 2 * Math.PI - value)))
            })
          }
        }, (drawing, value, value2, value3, value4) => {
          paintGarmentPattern(drawing, value, top.pattern, palette, value3, outfitBuilder.press(surfacesLimit1), value4);
          const size = sizeScale;
          paintSeams(drawing, value4, value, value2);
          if (top.pattern === "chestband") {
            surfacesHelper26(drawing, value4, value, -.01, value3.chest - .08, value.w + .02, .092 * size, top.accent);
            for (const item2 of [value3.front, value3.back]) {
              for (const item3 of [-1, 1]) {
                const value5 = item2 + item3 * .105 * size;
                drawing.fillStyle = top.trim;
                drawing.fillRect(value5 - .026, -.01, .052, value3.chest - .05);
                surfacesHelper26(drawing, value4, value, value5 - .017, -.01, .034, value3.chest - .05, top.accent);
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
            base: surfacesHelper33(top),
            e: value4
          });
          if (top.pattern === "chestband") {
            surfacesHelper26(drawing, value4, value, -.01, value3.hem - .13, value.w + .02, .06, top.accent);
          }
          paintGarmentTrim(drawing, value4, value, value2.hem, .0105, top.trim);
        });
        yield;
        const outerLayer2 = outerLayer;
        outerLayer2.cling(layers[0].all, value => .45 * proportionsHelper6(.5, 1.3, Math.min(value < 0 ? -value : value, 2 * Math.PI - value)));
        const matches2 = top.pattern === "chestband";
        const apply2 = value => proportionsHelper5(.02, .05, proportionsHelper6(featuresHelper61(.55), featuresHelper61(.79), value)) * height + .0085 * sizeScale;
        for (const item of [1, -1]) {
          surfacesHelper25(outfitBuilder, outerLayer2, item, {
            q: [featuresHelper61(.672), featuresHelper61(.728)],
            a: [.56, 1.02],
            base: shadeColor(top.base, .95),
            flap: matches2 ? top.trim : shadeColor(top.base, .95),
            stud: matches2 ? surfacesText1 : surfacesText2,
            pointed: !matches2,
            pleat: !matches2
          });
          surfacesHelper25(outfitBuilder, outerLayer2, item, {
            q: [featuresHelper61(apply(.512)), featuresHelper61(apply(.588))],
            a: [.5, 1.06],
            base: shadeColor(top.base, .95),
            flap: shadeColor(top.base, .95),
            stud: matches2 ? surfacesText1 : surfacesText2
          });
        }
        surfacesHelper24(outfitBuilder, outerLayer2, [.5, .56, .62, .68, .735].map(item2 => featuresHelper61(apply(item2))), apply2, .0058 * sizeScale, matches2 ? surfacesText1 : surfacesText2);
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
              return Math.min(Math.max(value - .068 * height - .02 * height * proportionsHelper6(bodyY(.62), bodyY(.56), y), y - bodyY(.732)), y - bodyY(.575) - .02 * height * proportionsHelper7(value, .1 * height, .05 * height));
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
          paintGarmentPattern(value, value2, top.pattern, palette, value4, outfitBuilder.press(surfacesLimit1), value5);
        });
        yield;
        outfitBuilder.dye(top.trim, 0, .3, 1, fabric);
        surfacesHelper29(outfitBuilder, outerLayer, palette, top.text ?? "", top.number);
        surfacesHelper30(outfitBuilder, outerLayer, top.base, featuresHelper61(.732), .0165 * height);
        outfitBuilder.dye(top.base, 0, .3, 1, proportionsSettings2.denim);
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
function surfacesHelper33(value) {
  if (value.pattern === "chestband") {
    return value.accent;
  }
  return value.base;
}
function surfacesHelper34(drawing, value, drawing2, value2, fillStyle, value3) {
  proportionsHelper1(drawing, value, value2);
  if (value3 === "rib") {
    drawing.fillStyle = shadeColor(value2, .8);
    for (let index = 0; index < value.w; index += .0062) {
      drawing.fillRect(index, 0, .0019, value.h);
      for (const [item, item2] of [[.0036, -.3], [.0018, -.8]]) {
        drawing2.fillStyle = proportionsHelper23(item2);
        drawing2.fillRect(index + 95e-5 - item / 2, 0, item, value.h);
      }
    }
  } else {
    if (value3 === "pipe") {
      drawing.fillStyle = fillStyle;
      drawing.fillRect(-.01, 8e-4, value.w + .02, .0046);
      drawing2.fillStyle = proportionsHelper23(.7);
      drawing2.fillRect(-.01, 8e-4, value.w + .02, .0046);
    }
  }
  paintGarmentSeam(drawing, drawing2, proportionsHelper24([[0, -.01], [0, value.h], [value.w, value.h + .01], [value.w, -.01]]), value2);
  for (const item3 of value3 === "fold" ? [.0028, .0112] : [value3 === "rib" ? .0026 : .0082]) {
    proportionsHelper30(drawing, drawing2, proportionsHelper24([[0, item3], [value.w, item3]]), shadeColor(value2, colorBrightness(value2) > .5 ? .74 : 1.35));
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
  const waistY = body.y(featuresHelper60(body));
  const torsoCutoffY = waistY - .03 * height;
  return {
    ...bottomCoverage,
    coat: topCoverage.coat,
    arm: topCoverage.arm,
    under: (value, value2, value3, value4, value5) => Math.max(topCoverage.under(value, value2, value3, value4, value5), 2 * proportionsHelper4((waistY - .004 * height - value4) / (.02 * height))),
    torso: (value, value2, value3, value4, value5) => value4 < torsoCutoffY || topCoverage.cover(value, value2, value3, value4, value5),
    over: (first, second) => topCoverage.worn.reduce((first2, second2) => Math.max(first2, second2.r0(first, second)), 0)
  };
}
const surfacesLimit2 = .006;
const surfacesSource1 = `
  uniform vec4 uBox;
  varying vec2 vAt;
  void main() {
    vAt = uBox.xy + position.xz * uBox.zw;
    vec3 w = vec3( vAt.x, ${surfacesLimit2}, vAt.y );
    vec4 near = projectionMatrix * viewMatrix * vec4( w + normalize( cameraPosition - w ) * 0.02, 1.0 );
    gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 );
    gl_Position.z = near.z / near.w * gl_Position.w;
  }`;
class ContactShadow {
  constructor(rig) {
    this.rig = rig;
    const bufferGeometry = new BufferGeometry();
    bufferGeometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1]), 3));
    bufferGeometry.setIndex([0, 2, 1, 1, 2, 3]);
    this.body.x = rig.dims.H / 1.9;
    this.mesh = new Mesh(bufferGeometry, new ShaderMaterial({
      uniforms: {
        uBox: {
          value: this.box
        },
        uSole: {
          value: this.sole
        },
        uRise: {
          value: this.rise
        },
        uMass: {
          value: this.mass
        },
        uBody: {
          value: this.body
        }
      },
      vertexShader: surfacesSource1,
      fragmentShader: surfacesSource2,
      transparent: true,
      depthWrite: false
    }));
    this.mesh.name = "contact";
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    floorOverlays.add(this.mesh);
  }
  mesh;
  box = new Vector4();
  sole = [new Vector4(), new Vector4()];
  rise = new Vector4();
  mass = new Vector4();
  body = new Vector2();
  p = new Vector3();
  update() {
    const {
      rig: {
        bones: value4,
        dims: value5
      },
      p: point,
      box,
      sole,
      rise,
      mass,
      body
    } = this;
    const value6 = body.x;
    let ratio = 1 / 0;
    let ratio2 = -1 / 0;
    let ratio3 = 1 / 0;
    let ratio4 = -1 / 0;
    let ratio5 = 1 / 0;
    for (let index16 = 0; index16 < 2; index16++) {
      const point2 = sole[index16];
      point.set(0, -value5.ankleH, -.049 * value6).applyMatrix4((index16 ? value4.footR : value4.footL).matrixWorld);
      point2.x = point.x;
      point2.y = point.z;
      const value7 = point.y;
      point.set(0, value5.toeDrop - value5.ankleH, .036 * value6).applyMatrix4((index16 ? value4.toeR : value4.toeL).matrixWorld);
      point2.z = point.x;
      point2.w = point.z;
      if (index16) {
        rise.z = value7;
        rise.w = point.y;
      } else {
        rise.x = value7;
        rise.y = point.y;
      }
      ratio5 = Math.min(ratio5, value7, point.y);
      ratio = Math.min(ratio, point2.x, point2.z);
      ratio2 = Math.max(ratio2, point2.x, point2.z);
      ratio3 = Math.min(ratio3, point2.y, point2.w);
      ratio4 = Math.max(ratio4, point2.y, point2.w);
    }
    point.setFromMatrixPosition(value4.hips.matrixWorld);
    mass.set(point.x, point.y / value6, point.z, 0);
    body.y = Math.max(0, Math.min(ratio5, point.y - .35 * value6));
    const value8 = (.62 + .44 * body.y) * value6;
    if (point.y < .75 * value6) {
      ratio = Math.min(ratio, point.x);
      ratio2 = Math.max(ratio2, point.x);
      ratio3 = Math.min(ratio3, point.z);
      ratio4 = Math.max(ratio4, point.z);
    }
    box.set((ratio + ratio2) / 2, (ratio3 + ratio4) / 2, (ratio2 - ratio) / 2 + value8, (ratio4 - ratio3) / 2 + value8);
  }
  dispose() {
    floorOverlays.delete(this.mesh);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
const surfacesLimit3 = 20;
const surfacesValue4 = 15 + surfacesLimit3 / 4;
const surfacesLimit4 = 4;

export { ContactShadow, buildGarmentCoverage, surfacesLimit3, surfacesLimit4, surfacesValue4 }
