// Sleeves, wraps, gloves, watches and bracelets. See issues 077.

import { LimbBandBuilder, accessorySides, bandAccent, bandBackAngle, bandFrontAngle, bandInnerAngle, bandOuterAngle, bandPattern, braceletSets, contrastTrim, forMatchingSides, gloveCuffStyles, paintBandNumber, paintPadShadow, patchFullTurn, polygonBandRadius } from './bands.js'
import { clampBodyValue, mixBodyValue, smoothBodyFalloff, smoothBodyStep } from './fields.js'
import { crewCrestPath, embroiderPatch, paintRibs, paintSideSeam, paintStripedBand, paintThread, shadeFabricEdges, variantFromId } from './trim.js'
import { fabricIndex } from './weave.js'
import { colorBrightness, fillAtlasPatch, shadeColor } from './atlas.js'
import { blurReliefFill, blurReliefStroke, paintClothSeam, paintClothStitches, polylinePath, reliefColor } from './seams.js'
import { fingerAttachmentPaths } from './fingers.js'
import { clothShadow, superellipseProfile, sweepProfile } from './sweep.js'
import { sampleCatmullRom } from './head.js'
import { addScaledPoint } from './vectors.js'

function buildArmAccessories(outfit, accessories, coverage, athlete) {
  const {
    b: body,
    g: mesh
  } = outfit;
  const value = body.h;
  const upperArm = body.d.upperArm;
  const value2 = upperArm + body.d.foreArm;
  const {
    id,
    crew
  } = athlete;
  const value3 = .01;
  const value4 = coverage.arm >= 0 ? coverage.arm + .03 * value : -1;
  const limbBandBuilder = new LimbBandBuilder(outfit, false, value5 => .0065 * value * smoothBodyStep(value4 + .012 * value, value4 - .006 * value, value5));
  const limbBandBuilder2 = new LimbBandBuilder(outfit, false, () => 0);
  forMatchingSides(undefined, accessories.sleeve_l, accessories.sleeve_r, (first, side) => {
    const value5 = bandAccent(first);
    const maxValue = Math.max(upperArm * .34, value4 - .035 * value);
    const value6 = value2 - .005 * value;
    const value7 = mesh.begin();
    const value8 = .013 * value;
    const value9 = variantFromId(id, 6);
    outfit.dye(first.color, .12, .45, .8, fabricIndex.satin);
    limbBandBuilder.tube({
      side,
      rows: outfit.n(9, 6),
      H: value6 - maxValue,
      dens: 520,
      worn: [maxValue, value6],
      edge: .0022,
      at: (x, y, z) => {
        z[0] = mixBodyValue(value6, maxValue, x);
        const value10 = smoothBodyFalloff(z[0], upperArm, .05 * value) * Math.max(0, Math.cos(y - .3));
        z[1] = value * mixBodyValue(.2, 1, smoothBodyStep(value4 - .012 * value, value4 + .012 * value, z[0])) * (.0024 + .0013 * smoothBodyStep(maxValue + value8 * 1.15, maxValue + value8 * .9, z[0]) + 8e-4 * smoothBodyStep(value6 - .012 * value, value6 - .008 * value, z[0]) - .0011 * value10 * (.5 + .5 * Math.sin(z[0] / value * 420 + value9)));
      },
      paint: (drawing, y, z, callback) => {
        const apply = value13 => value13 - maxValue;
        const value10 = shadeColor(first.color, .6);
        const apply2 = value13 => {
          value13.moveTo(0, 0);
          value13.bezierCurveTo(.012, y.h * .35, -.008, y.h * .65, 0, y.h);
        };
        fillAtlasPatch(drawing, y, first.color);
        paintSleevePattern(drawing, z, y, bandPattern(first), callback(bandOuterAngle), apply(maxValue + value8 * 1.5), apply(value6 - .02 * value), apply(upperArm), value5, first.color);
        for (const item2 of [bandInnerAngle + .55, bandFrontAngle + .35]) {
          paintBandSeam(drawing, z, callback(item2), apply2, value10);
        }
        const value11 = callback(bandFrontAngle + .2);
        for (const [item3, item4, item5] of [[-1, -.03, .03], [1, -.012, .034], [-1, .008, .03], [1, .026, .026]]) {
          paintThread(drawing, z, value11 + item3 * .003, apply(upperArm + item4 * value), value11 + item3 * item5, apply(upperArm + item4 * 1.7 * value), .0055, value10, -1.4);
        }
        drawing.fillStyle = value5;
        drawing.fillRect(-.01, -.01, y.w + .02, value8 + .01);
        drawing.fillStyle = shadeColor(value5, .62);
        drawing.fillRect(-.01, value8, y.w + .02, .0016);
        const value12 = callback(bandOuterAngle);
        const callback2 = crewCrestPath(crew, value12, value8 * .5, value8 * .36);
        drawing.fillStyle = contrastTrim(value5, .5);
        for (let index = .006; index < y.w; index += .012) {
          if (Math.abs(index - value12) > .013) {
            for (const item6 of [drawing, z]) {
              if (item6 === z) {
                z.fillStyle = reliefColor(.8);
              }
              item6.beginPath();
              item6.arc(index, value8 * .5, .0016, 0, patchFullTurn);
              item6.fill();
            }
          }
        }
        drawing.beginPath();
        callback2(drawing);
        drawing.fill("evenodd");
        blurReliefFill(z, y, callback2, .7);
        paintBandEdge(drawing, z, y, value5, .012);
      }
    });
    limbBandBuilder.wear(value7, side);
  });
  forMatchingSides(undefined, accessories.elbow_l, accessories.elbow_r, (first, side) => {
    const value5 = bandAccent(first, .66);
    const value6 = upperArm - .05 * value;
    const value7 = upperArm + .05 * value;
    const value8 = mesh.begin();
    const value9 = 2.5;
    const value10 = .026 * value;
    const value11 = .036 * value;
    const edge = polygonBandRadius(6, Math.PI / 6, .12);
    outfit.dye(first.color, 0, .3, .8, fabricIndex.rib);
    limbBandBuilder.tube({
      side,
      rows: outfit.n(6, 5),
      H: value7 - value6,
      dens: 560,
      worn: [value6, value7],
      at: (x, y, z) => {
        z[0] = mixBodyValue(value7, value6, x);
        z[1] = value * bandThickness(x, .0034, .0024);
      },
      paint: (drawing, y, z, callback) => {
        fillAtlasPatch(drawing, y, first.color);
        paintRibs(drawing, z, y, .0062, .9, shadeColor(first.color, .68));
        paintPadShadow(drawing, callback(value9), y.h / 2, value10, value11, edge);
        for (const item2 of [.12, .88]) {
          drawing.fillStyle = value5;
          drawing.fillRect(-.01, y.h * item2 - .0035, y.w + .02, .007);
        }
        for (const [item3, item4] of [[-1, -.012], [1, 0], [-1, .012]]) {
          paintThread(drawing, z, callback(bandFrontAngle) + item3 * .002, y.h / 2 + item4 * value, callback(bandFrontAngle) + item3 * .024, y.h / 2 + item4 * 1.5 * value, .005, shadeColor(first.color, .5), -1.6);
        }
        shadeFabricEdges(drawing, y, .07);
      }
    });
    outfit.dye(value5, .05, .4, .7, fabricIndex.rubber);
    limbBandBuilder.pad({
      s: upperArm + .001 * value,
      a: value9,
      w: value10,
      d: value11,
      edge,
      lift: .0105 * value,
      dome: .003 * value,
      base: .002 * value,
      dens: 900,
      paint: (x, y, z) => paintPadPatch(x, y, z, value5, first.color, .0165, crew)
    });
    limbBandBuilder.wear(value8, side);
  });
  forMatchingSides(accessories.wrists, accessories.wrist_l, accessories.wrist_r, (first, side) => {
    const value5 = value2 - .05 * value;
    const value6 = value2 - .0045 * value;
    const value7 = bandAccent(first, .66);
    const value8 = mesh.begin();
    const value9 = variantFromId(id, 3);
    outfit.dye(first.color, 0, .25, .8, fabricIndex.terry);
    limbBandBuilder.band({
      side,
      mid: (value5 + value6) / 2,
      half: (value6 - value5) / 2,
      p: 3.6,
      dens: 620,
      cols: outfit.n(13, 9),
      high: (first2, second) => (.0066 + 5e-4 * Math.sin(first2 * 5 + 1) + 35e-5 * Math.sin(first2 * 11 + second * 7)) * value,
      paint: (x, y, z, callback) => {
        const value10 = callback(.72);
        const value11 = y.h * .33;
        paintStripedBand(x, z, y, outfit.rnd, first.color, value3, value9 === 0 ? [[.32, .68, value7]] : value9 === 1 ? [[.25, .36, value7], [.64, .75, value7]] : [[.27, .42, value7], [.48, .52, value7]]);
        for (const [item2, item3] of [[x, first.color], [z, reliefColor(0)]]) {
          item2.fillStyle = item3;
          item2.fillRect(value10 - value11, y.h * .23, value11 * 2, y.h * .54);
        }
        embroiderPatch(x, z, y, crewCrestPath(crew, value10, y.h * .5, y.h * .2), value7, value3, y.h * .22, value10, y.h * .5);
        paintSideSeam(x, z, y, callback(bandBackAngle + .9), value3, first.color);
      }
    });
    limbBandBuilder.wear(value8, side);
  });
  forMatchingSides(undefined, accessories.tape_l, accessories.tape_r, (first, second) => buildHandTape(limbBandBuilder, first, second, accessories.wrists || (second === -1 ? accessories.wrist_r : accessories.wrist_l) ? 0 : 4));
  forMatchingSides(accessories.gloves, accessories.glove_l, accessories.glove_r, (first, second) => buildGlove(limbBandBuilder2, first, second, athlete, value4));
  if (accessories.watch) {
    buildWatch(limbBandBuilder, accessories.watch, accessories.wrist_l || accessories.sleeve_l || accessories.glove_l || accessories.wrists || accessories.gloves || accessories.tape_l ? -1 : 1, accessories.watch.kind ?? "sport");
  }
  if (accessories.bracelets) {
    for (const item of accessorySides(accessories.wrist_r || accessories.sleeve_r || accessories.tape_r ? 1 : accessories.tape_l || accessories.sleeve_l || accessories.wrist_l ? -1 : undefined)) {
      buildBracelets(limbBandBuilder, accessories.bracelets, item, braceletSets[accessories.bracelets.kind ?? "rubber"], value2);
    }
  }
}
const bandThickness = (t, height, bulge) => {
  const edge = Math.min(t, 1 - t);
  return height * smoothBodyStep(-.004, .03, edge) + bulge * smoothBodyFalloff(edge, .055, .032) - 2e-4 * smoothBodyStep(0, .012, .012 - edge);
};
function paintBandSeam(ctx, reliefCtx, x, path, shade) {
  for (const item of [ctx, reliefCtx]) {
    item.save();
    item.translate(x, 0);
  }
  paintClothSeam(ctx, reliefCtx, path, {
    shade
  });
  for (const item2 of [ctx, reliefCtx]) {
    item2.translate(.0036, 0);
  }
  paintClothStitches(ctx, reliefCtx, path, shade);
  ctx.restore();
  reliefCtx.restore();
}
function paintBandEdge(ctx, reliefCtx, patch, color, width) {
  ctx.fillStyle = color;
  ctx.fillRect(-.01, patch.h - width, patch.w + .02, width + .02);
  paintClothSeam(ctx, reliefCtx, polylinePath([[-.01, patch.h - width], [patch.w + .01, patch.h - width]]), {
    shade: shadeColor(color, .55)
  });
}
function paintPadPatch(ctx, patch, reliefCtx, base, color, size, crew) {
  const centerX = patch.w / 2;
  const centerY = patch.h / 2;
  const value = size / Math.sqrt(3) * .86;
  const value2 = colorBrightness(color) - colorBrightness(base);
  fillAtlasPatch(ctx, patch, base);
  ctx.strokeStyle = shadeColor(base, colorBrightness(base) > .25 ? .6 : .3);
  ctx.lineWidth = .0022;
  ctx.lineJoin = "round";
  for (let index = -4; index <= 4; index++) {
    for (let index2 = -3; index2 <= 3; index2++) {
      const value3 = centerX + index2 * size * .866;
      const value4 = centerY + (index + (index2 % 2 ? .5 : 0)) * size;
      if (value3 < -size || value3 > patch.w + size || value4 < -size || value4 > patch.h + size) {
        continue;
      }
      const callback = polylinePath([0, 1, 2, 3, 4, 5].map(item => [value3 + Math.cos(item * Math.PI / 3) * value, value4 + Math.sin(item * Math.PI / 3) * value]), true);
      ctx.beginPath();
      callback(ctx);
      ctx.stroke();
      blurReliefFill(reliefCtx, patch, callback, 1.8, .0014);
    }
  }
  ctx.fillStyle = Math.abs(value2) > .12 ? color : contrastTrim(base, .45);
  ctx.beginPath();
  crewCrestPath(crew, centerX, centerY, size * .36)(ctx);
  ctx.fill("evenodd");
}
function paintSleevePattern(ctx, reliefCtx, patch, pattern, x, start, end, value, value2, fillStyle) {
  const value3 = end - start;
  const value4 = shadeColor(value2, 1.35);
  if (value3 < .04) {
    return;
  }
  const apply = (callback2, fillStyle2 = value2, z = .45) => {
    ctx.fillStyle = fillStyle2;
    ctx.beginPath();
    callback2(ctx);
    ctx.fill("evenodd");
    blurReliefFill(reliefCtx, patch, callback2, z);
  };
  const apply2 = (x2, y, z) => value21 => {
    value21.moveTo(x2 + z, y);
    value21.arc(x2, y, z, 0, patchFullTurn);
    value21.closePath();
  };
  const apply3 = (x2, y, z) => polylinePath([0, 1, 2, 3, 4, 5, 6, 7].map(item15 => {
    const ratio3 = item15 * Math.PI / 4;
    const value21 = item15 % 2 ? .32 : 1;
    return [x2 + Math.sin(ratio3) * z * value21, y - Math.cos(ratio3) * z * value21];
  }), true);
  if (pattern === "moons") {
    const ratio = value3 / 5;
    const minValue = Math.min(.021, ratio * .42);
    for (let index = 0; index < 5; index++) {
      const value5 = start + ratio * (index + .5);
      const value6 = 1 - index / 4 * .86;
      if (index) {
        apply(value21 => {
          value21.moveTo(x, value5 - minValue);
          value21.arc(x, value5, minValue, -Math.PI / 2, Math.PI / 2);
          value21.ellipse(x, value5, minValue * Math.abs(value6 * 2 - 1), minValue, 0, Math.PI / 2, -Math.PI / 2, value6 < .5);
          value21.closePath();
        });
        ctx.strokeStyle = value2;
        ctx.lineWidth = .0014;
        ctx.beginPath();
        ctx.arc(x, value5, minValue, 0, patchFullTurn);
        ctx.stroke();
      } else {
        apply(apply2(x, value5, minValue));
        for (const [item, item2, item3] of [[-.3, -.2, .24], [.35, .3, .17], [-.15, .45, .13]]) {
          apply(apply2(x + item * minValue, value5 + item2 * minValue, item3 * minValue), shadeColor(value2, .72), .2);
        }
      }
      for (const [item4, item5, item6] of [[-1.75, .55, .3], [1.7, -.5, .36]]) {
        apply(apply3(x + item4 * minValue, value5 + item5 * ratio * .8, item6 * minValue), value4);
      }
    }
  } else if (pattern === "vine") {
    const apply4 = value21 => [x + Math.sin(value21 * 9.4) * .018, mixBodyValue(start, end, value21)];
    const callback = polylinePath(Array.from({
      length: 25
    }, (first, second) => apply4(second / 24)));
    ctx.strokeStyle = value2;
    ctx.lineWidth = .0036;
    ctx.lineCap = "round";
    ctx.beginPath();
    callback(ctx);
    ctx.stroke();
    blurReliefStroke(reliefCtx, patch, callback, .005, .8);
    for (let index2 = 0; index2 < 13; index2++) {
      const [value7, value8] = apply4((index2 + .5) / 13);
      const value9 = .026 - index2 % 3 * .003;
      const value10 = index2 % 2 ? value9 : -value9;
      const value11 = -value9 * .55;
      apply(value21 => {
        value21.moveTo(value7, value8);
        value21.quadraticCurveTo(value7 + value10 * .25, value8 + value11 * 1.5, value7 + value10, value8 + value11);
        value21.quadraticCurveTo(value7 + value10 * .7, value8 + value11 * .1, value7, value8);
        value21.closePath();
      }, index2 % 3 ? value2 : value4);
      ctx.strokeStyle = shadeColor(value2, .6);
      ctx.lineWidth = .001;
      ctx.beginPath();
      ctx.moveTo(value7, value8);
      ctx.lineTo(value7 + value10 * .8, value8 + value11 * .8);
      ctx.stroke();
    }
  } else if (pattern === "steps") {
    const ratio2 = value3 / 6;
    const value12 = .0165;
    const value13 = ratio2 * .42;
    for (let index3 = 0; index3 < 6; index3++) {
      const value14 = index3 % 2 ? 1 : -1;
      const value15 = x + value14 * .0115;
      const value16 = start + (index3 + .82) * ratio2;
      apply(value21 => value21.rect(value15 - value12, value16 - value13, value12 * 2, value13), ["#f73c85", "#fff4de", "#2fa8d8"][index3 % 3]);
      apply(polylinePath([[value15 - value12 * 1.3, value16 - value13], [value15, value16 - value13 - ratio2 * .3], [value15 + value12 * 1.3, value16 - value13]], true));
      ctx.fillStyle = value2;
      ctx.fillRect(value15 - value14 * value12 * .45 - value12 * .25, value16 - value13 * .62, value12 * .5, value13 * .62);
      ctx.fillRect(value15 + value14 * value12 * .45 - value12 * .3, value16 - value13 * .74, value12 * .6, value13 * .42);
      ctx.fillStyle = fillStyle;
      ctx.fillRect(value15 + value14 * value12 * .45 - value12 * .2, value16 - value13 * .67, value12 * .4, value13 * .28);
      ctx.fillStyle = value2;
      for (let index4 = 0; index4 < 3 && index3 < 5; index4++) {
        ctx.fillRect(value15 - value14 * (value12 * .45 + index4 * .0042) - .0055, value16 + ratio2 * (.05 + index4 * .085), .011, ratio2 * .045);
      }
    }
  } else if (pattern === "rays") {
    for (let index5 = -6; index5 <= 6; index5++) {
      for (const item7 of [-1, 1]) {
        const value17 = index5 * .235;
        const value18 = .034;
        const value19 = value18 + (item7 < 0 ? value - start : end - value) * .92 * (index5 % 2 ? .75 : 1);
        apply(polylinePath([[x + Math.sin(value17 - .055) * value18, value + item7 * Math.cos(value17 - .055) * value18], [x + Math.sin(value17) * value19 * .62, value + item7 * Math.cos(value17) * value19], [x + Math.sin(value17 + .055) * value18, value + item7 * Math.cos(value17 + .055) * value18]], true), index5 % 2 ? shadeColor(value2, .86) : value2);
      }
    }
    apply(apply2(x, value, .027));
    apply(apply2(x, value, .017), fillStyle, .2);
    apply(apply2(x, value, .01));
  } else if (pattern === "bolts") {
    apply(polylinePath([[x + .021, start], [x - .021, start + value3 * .36], [x - .021 * .15, start + value3 * .35], [x - .021 * .7, end - value3 * .24], [x + .021 * 1.05, start + value3 * .27], [x + .021 * .15, start + value3 * .28], [x + .021 * 1.5, start]], true));
    ctx.save();
    ctx.beginPath();
    ctx.rect(-.01, end - value3 * .17, patch.w + .02, value3 * .13);
    ctx.clip();
    ctx.fillStyle = value2;
    ctx.fillRect(-.01, start, patch.w + .02, value3 + .05);
    ctx.fillStyle = fillStyle;
    for (let index6 = -.05; index6 < patch.w + .05; index6 += .024) {
      ctx.beginPath();
      polylinePath([[index6, end], [index6 + .012, end], [index6 + .012 + value3 * .17, end - value3 * .17], [index6 + value3 * .17, end - value3 * .17]], true)(ctx);
      ctx.fill();
    }
    ctx.restore();
  } else if (pattern === "floats") {
    for (const [item8, item9] of [[x - .024, .0085], [x + .02, .0125]]) {
      ctx.strokeStyle = shadeColor(value2, .7);
      ctx.lineWidth = .0022;
      ctx.beginPath();
      ctx.moveTo(item8, start);
      ctx.lineTo(item8, end);
      ctx.stroke();
      for (let index7 = start + item9, index8 = 0; index7 < end; index7 += item9 * 1.7, index8++) {
        apply(value21 => {
          value21.rect(item8 - item9, index7 - item9 * .55, item9 * 2, item9 * 1.1);
        }, index8 % 5 === 2 ? "#ffffff" : index8 % 2 ? value2 : shadeColor(value2, .82));
      }
    }
  } else if (pattern === "shards") {
    for (const [item10, item11, item12, item13, item14] of [[0, .02, .02, .42, .12], [.022, .2, .014, .4, -.1], [-.021, .3, .013, .36, .2], [.004, .5, .019, .46, -.14], [-.018, .72, .01, .25, .1]]) {
      const value20 = item13 * value3;
      const apply5 = (first, second) => [x + item10 + first * item12 + second * value20 * item14, start + item11 * value3 + second * value20];
      apply(polylinePath([apply5(0, 0), apply5(1, .34), apply5(.2, 1), apply5(-1, .42)], true));
      ctx.fillStyle = shadeColor(value2, 1.45);
      ctx.beginPath();
      polylinePath([apply5(0, 0), apply5(-1, .42), apply5(.2, 1), apply5(-.12, .4)], true)(ctx);
      ctx.fill();
    }
  } else {
    const apply6 = (first, second) => [x + first, start + second * value3];
    apply(polylinePath([apply6(-.023, .02), apply6(.02, .02), apply6(.011, .44), apply6(.03, .48), apply6(-.008, .98), apply6(0, .57), apply6(-.02, .53)], true));
    apply(polylinePath([apply6(.027, .02), apply6(.036, .02), apply6(.026, .4), apply6(.018, .4)], true), value4);
  }
}
function buildHandTape(band, tape, side, covered) {
  const {
    t: outfit,
    h: height
  } = band;
  const {
    g: mesh,
    b: body,
    detail
  } = outfit;
  const wrist = body.d.upperArm + body.d.foreArm;
  const palm = body.d.palm;
  const value = mesh.begin();
  const value2 = shadeColor(tape.color, .6);
  const value3 = .0013 * height;
  const value4 = fingerAttachmentPaths(body);
  const apply = (value10, value11, value12, callback, value13) => {
    for (let index = 0; index < value13; index++) {
      const value14 = outfit.rnd.next() * value11.w;
      paintThread(value10, value12, value14, callback(value14), value14 + outfit.rnd.range(-.007, .007), callback(value14) + outfit.rnd.range(.004, .011), .0022, value2, -.8);
    }
  };
  outfit.dye(tape.color, 0, .25, .7, fabricIndex.tape);
  if (covered) {
    const value5 = .0118 * height;
    const value6 = wrist + .004 * height;
    const value7 = value6 - value5 * (covered + 1);
    const matches = detail > 0;
    const rows = matches ? covered * 2 + 1 : 2;
    band.tube({
      side,
      rows,
      H: value6 - value7,
      dens: 640,
      worn: [value7 + value5, value6],
      at: (x, y, z) => {
        const rounded = Math.round(x * rows);
        const rounded2 = Math.floor((rounded + 1) / 2);
        const ratio = (y - bandInnerAngle) / patchFullTurn;
        z[0] = matches ? value6 - value5 * (rounded ? rounded2 - ratio : -ratio * .3) : mixBodyValue(value6, value7, x);
        z[1] = height * .0012 + value3 * (matches ? rounded % 2 ? .35 : 1.7 : 1);
      },
      paint: (x, y, z) => {
        fillAtlasPatch(x, y, tape.color);
        for (let index = -1; index <= covered + 1; index++) {
          const apply2 = value10 => (index + value10 / y.w) * value5;
          const apply3 = (drawing, y2, strokeStyle, lineWidth) => {
            drawing.strokeStyle = strokeStyle;
            drawing.lineWidth = lineWidth;
            drawing.beginPath();
            drawing.moveTo(-.01, apply2(-.01) + y2);
            drawing.lineTo(y.w + .01, apply2(y.w + .01) + y2);
            drawing.stroke();
          };
          apply3(x, .0034, clothShadow(.16), .0056);
          apply3(x, .0016, clothShadow(.26), .0028);
          apply3(x, 0, value2, .0013);
          apply3(z, -.0014, reliefColor(1.1), .002);
          apply3(z, .0011, reliefColor(-1.3), .0016);
          apply(x, y, z, apply2, 9);
        }
        shadeFabricEdges(x, y, .05, .2, .3);
      }
    });
  }
  const items = [[wrist - .008 * height, -.15], [wrist + .3 * palm, bandOuterAngle - .2], [wrist + .62 * palm, bandBackAngle - .35], [wrist + .7 * palm, bandBackAngle + .9], [wrist + .72 * palm, bandInnerAngle + patchFullTurn], [wrist + .72 * palm, patchFullTurn - .35], [wrist + .62 * palm, patchFullTurn + .45], [wrist + .34 * palm, patchFullTurn + bandOuterAngle + .15], [wrist, patchFullTurn + bandBackAngle - .2]];
  band.ribbon(items, .0088 * height, value3 * 1.3, {
    cols: outfit.n(16, 10),
    base: 9e-4 * height,
    dens: 560,
    paint: (x, y, z) => {
      fillAtlasPatch(x, y, tape.color);
      apply(x, y, z, () => .001, 26);
      apply(x, y, z, () => y.h * .55, 20);
      shadeFabricEdges(x, y, .16, .3, .42);
    }
  });
  band.wear(value, side);
  if (tape.text && detail > 0) {
    for (const item of accessorySides(side)) {
      const value8 = mesh.begin();
      const value9 = wrist - .027 * height;
      band.ribbon([[value9, bandOuterAngle - .98], [value9 - .001 * height, bandOuterAngle], [value9 + .001 * height, bandOuterAngle + .9]], .0125 * height, value3, {
        cols: outfit.n(5, 4),
        base: .0042 * height,
        dens: 900,
        paint: (drawing, y, z) => {
          fillAtlasPatch(drawing, y, shadeColor(tape.color, 1.12));
          paintBandNumber(drawing, item, tape.text, y.w / 2, y.h * .52, y.h * .52, y.w * .78, "#232031", true);
          apply(drawing, y, z, () => y.h * .1, 8);
          shadeFabricEdges(drawing, y, .1, .24, .36);
          for (const item7 of [0, y.w]) {
            drawing.fillStyle = clothShadow(.5);
            drawing.beginPath();
            drawing.moveTo(item7, 0);
            for (let index = 0; index <= 9; index++) {
              drawing.lineTo(item7 + (item7 ? -1 : 1) * (index % 2 ? .0024 : 5e-4), index / 9 * y.h);
            }
            drawing.lineTo(item7, y.h);
            drawing.fill();
          }
        }
      });
      band.wear(value8, item);
    }
  }
  for (const [item2, item3, item4, item5, item6] of [[1, 1.7, 2.35, 1.2, .95], [1, 2.2, 2.8, 1.15, 1.04], [2, 1.7, 2.7, 1.2, .95]]) {
    wrapFinger(band, value4[item2], item3, item4, item5, side, shadeColor(tape.color, item6), fabricIndex.tape);
  }
}
function wrapFinger(band, finger, start, end, value, side, color, fabric, value2 = false) {
  const {
    t: outfit,
    h: height
  } = band;
  const {
    g: mesh
  } = outfit;
  const value3 = finger.path.length - 1;
  const value4 = sampleCatmullRom(finger.path, 24);
  const value5 = outfit.n(value2 ? 4 : 3, 3);
  const items = [];
  const items2 = [];
  const apply = value9 => {
    const value10 = clampBodyValue(value9 / value3 * 24, 0, 24);
    const minValue = Math.min(23, Math.floor(value10));
    const value11 = value10 - minValue;
    const value12 = value4[minValue];
    const value13 = value4[minValue + 1];
    return [mixBodyValue(value12[0], value13[0], value11), mixBodyValue(value12[1], value13[1], value11), mixBodyValue(value12[2], value13[2], value11)];
  };
  for (let index = 0; index <= value5; index++) {
    const value6 = mixBodyValue(start, end, index / value5);
    items.push(apply(value6));
    items2.push((mixBodyValue(finger.ra, finger.rb, value6 / value3) * value + 4e-4 * height) * (1 - .06 * smoothBodyFalloff(value6, 1.55, .3) + (value2 ? .05 * smoothBodyFalloff(value6, 2, .25) : .05 * smoothBodyFalloff(index / value5, .93, .1))));
  }
  if (!value2) {
    const value7 = apply(end + .05);
    items.push(value7, addScaledPoint(value7, [0, 1e-4 * height, 0]));
    items2.push(items2[value5] * .96, items2[value5] * .78);
  }
  outfit.dye(color, .08, .35, .6, fabric);
  const value8 = mesh.sweep(items, (first, second) => [items2[second], items2[second] * .96], outfit.n(5, 6), {
    up: [1, 0, 0],
    round: value2 ? "end" : false
  });
  mesh.each(value8, (x, y, z) => {
    const value9 = finger.bones(z);
    for (let index2 = 0; index2 < 3; index2++) {
      mesh.si[x * 4 + index2] = value9[index2 * 2];
      mesh.sw[x * 4 + index2] = value9[index2 * 2 + 1];
    }
    mesh.si[x * 4 + 3] = 0;
    mesh.sw[x * 4 + 3] = 0;
  });
  band.place(value8, side);
}
function buildGlove(band, glove, side, athlete, value) {
  const {
    t: outfit,
    h: height
  } = band;
  const {
    g: mesh,
    b: body
  } = outfit;
  const wrist = body.d.upperArm + body.d.foreArm;
  const palm = body.d.palm;
  const style = glove.kind ?? "padded";
  const value2 = gloveCuffStyles.has(style);
  const matches = style === "dipped";
  const matches2 = style === "work";
  const value3 = bandAccent(glove, .6);
  const shade = shadeColor(glove.color, .56);
  const maxValue = Math.max(wrist - (matches2 ? .052 : matches ? .044 : .027) * height, value + .004 * height);
  const value4 = wrist + palm * .94;
  const value5 = mesh.begin();
  const value6 = matches2 ? .0085 : matches ? .0012 : 0;
  const value7 = matches ? fabricIndex.rubber : fabricIndex.leather;
  outfit.dye(glove.color, matches ? .3 : .12, matches ? .7 : .4, .8, value7);
  band.tube({
    side,
    rows: outfit.n(7, 6),
    cols: outfit.n(11, 9),
    H: value4 - maxValue,
    dens: 760,
    worn: [maxValue, value4],
    edge: .0032,
    at: (x, y, z) => {
      const ratio = ((z[0] = mixBodyValue(value4, maxValue, x)) - wrist) / height;
      z[1] = height * (.0025 + .0012 * smoothBodyFalloff(ratio, -.012, .006) + value6 * smoothBodyStep(-.014, -.05, ratio) + .0011 * smoothBodyStep(.4, 1, Math.sin(y)) * smoothBodyStep(.2 * palm, .7 * palm, z[0] - wrist));
    },
    paint: (drawing, y, z, callback) => {
      const apply2 = value18 => value18 - maxValue;
      const value9 = callback(bandOuterAngle);
      const value10 = y.w;
      const value11 = apply2(wrist - .004 * height);
      const apply3 = value18 => polylinePath([[-.01, value18], [value10 + .01, value18]]);
      if (matches) {
        const apply4 = drawing2 => {
          drawing2.moveTo(-.01, y.h + .01);
          for (let index5 = 0; index5 <= 24; index5++) {
            const value18 = index5 / 24 * value10;
            drawing2.lineTo(value18, apply2(wrist + palm * (.42 - .26 * Math.cos((value18 - callback(bandInnerAngle)) / value10 * patchFullTurn)) + .0022 * height * Math.sin(index5 * 1.9)));
          }
          drawing2.lineTo(value10 + .01, y.h + .01);
          drawing2.closePath();
        };
        fillAtlasPatch(drawing, y, value3);
        drawing.save();
        drawing.beginPath();
        drawing.rect(-.01, -.01, value10 + .02, value11 + .01);
        drawing.clip();
        fillAtlasPatch(drawing, y, glove.color);
        paintRibs(drawing, z, y, .0055, .9, shadeColor(glove.color, .64), 0, value11);
        drawing.restore();
        drawing.fillStyle = glove.color;
        drawing.beginPath();
        apply4(drawing);
        drawing.fill();
        blurReliefFill(z, y, apply4, 1.1);
        drawing.strokeStyle = shadeColor(glove.color, .62);
        drawing.lineWidth = .0014;
        drawing.beginPath();
        apply4(drawing);
        drawing.stroke();
        drawing.fillStyle = shadeColor(glove.color, .8);
        for (let index = 0; index < 70; index++) {
          const value12 = outfit.rnd.next() * value10;
          const value13 = outfit.rnd.range(.55, 1) * y.h;
          if (Math.abs(value12 - value9) > value10 * .16) {
            drawing.beginPath();
            drawing.arc(value12, value13, .0014, 0, patchFullTurn);
            drawing.fill();
          }
        }
        drawing.fillStyle = glove.color;
        drawing.beginPath();
        crewCrestPath(athlete.crew, value9, apply2(wrist + palm * .24), .0105)(drawing);
        drawing.fill("evenodd");
      } else {
        fillAtlasPatch(drawing, y, glove.color);
        drawing.fillStyle = matches2 ? shadeColor(glove.color, .78) : shadeColor(value3, .86);
        drawing.fillRect(-.01, value11, callback(bandInnerAngle + 1.22) + .01, y.h);
        drawing.fillRect(callback(bandInnerAngle - 1.22), value11, value10, y.h);
        for (const item2 of [bandInnerAngle - 1.22, bandInnerAngle + 1.22]) {
          const value14 = callback(item2);
          paintClothSeam(drawing, z, polylinePath([[value14, value11], [value14, y.h + .01]]), {
            shade
          });
          paintClothStitches(drawing, z, polylinePath([[value14 + .003, value11], [value14 + .003, y.h]]), shadeColor(glove.color, 1.4));
        }
        for (const item3 of [-1, 0, 1]) {
          const value15 = value9 + item3 * .0119 * height;
          blurReliefStroke(z, y, polylinePath([[value15, y.h], [mixBodyValue(value15, value9, .35), apply2(wrist + palm * .32)]]), .004, -1.4);
          paintThread(drawing, z, value15, y.h, mixBodyValue(value15, value9, .35), apply2(wrist + palm * .3), .0026, shade, -1);
        }
        if (style === "holes") {
          for (let index2 = 0; index2 < 4; index2++) {
            for (let index3 = -2; index3 <= 2; index3++) {
              const value16 = value9 + (index3 + index2 % 2 * .5 - .25) * .0053 * height;
              const value17 = apply2(wrist + palm * (.24 + index2 * .1));
              drawing.fillStyle = shadeColor(glove.color, .3);
              z.fillStyle = reliefColor(-1.6);
              for (const item4 of [drawing, z]) {
                item4.beginPath();
                item4.arc(value16, value17, .0017, 0, patchFullTurn);
                item4.fill();
              }
            }
          }
        } else {
          embroiderPatch(drawing, z, y, crewCrestPath(athlete.crew, value9, apply2(wrist + palm * .36), .0115), Math.abs(colorBrightness(value3) - colorBrightness(glove.color)) > .1 ? value3 : shadeColor(glove.color, 1.5), .01, .0125, value9, apply2(wrist + palm * .36));
        }
        drawing.fillStyle = value3;
        if (matches2) {
          drawing.fillRect(-.01, -.01, value10 + .02, value11 + .01);
          for (const item5 of [.008, .013]) {
            paintClothStitches(drawing, z, apply3(item5), shadeColor(value3, 1.6));
          }
          for (let index4 = .012; index4 < value10; index4 += .034) {
            paintClothSeam(drawing, z, polylinePath([[index4, .016], [index4 + .004, value11]]), {
              shade: shadeColor(value3, .6)
            });
          }
        } else {
          drawing.fillRect(-.01, -.01, value10 + .02, .0075);
          paintClothStitches(drawing, z, apply3(.0095), shadeColor(glove.color, 1.4));
        }
      }
      drawing.fillStyle = clothShadow(.3);
      drawing.fillRect(-.01, value11 - 5e-4, value10 + .02, .002);
    }
  });
  if (!matches) {
    const maxValue2 = Math.max(wrist - .0075 * height, value + .0052 * height);
    const value8 = shadeColor(value3, colorBrightness(value3) > .3 ? .6 : 1.5);
    outfit.dye(value3, .05, .4, .7, fabricIndex.nylon);
    band.ribbon([[maxValue2 + .002 * height, bandInnerAngle - .5], [maxValue2, bandInnerAngle + .6], [maxValue2, bandFrontAngle], [maxValue2 - 5e-4 * height, bandOuterAngle], [maxValue2 + .002 * height, bandBackAngle - .55]], .0068 * height, .0022 * height, {
      cols: outfit.n(7, 6),
      base: (.003 + value6 * .1) * height,
      dens: 800,
      paint: (drawing, y, z) => {
        const value9 = y.w * .8;
        fillAtlasPatch(drawing, y, value3);
        for (const item2 of [.14, .86]) {
          paintClothStitches(drawing, z, polylinePath([[0, y.h * item2], [y.w, y.h * item2]]), value8);
        }
        drawing.fillStyle = value8;
        drawing.fillRect(value9, -.01, y.w, y.h + .02);
        blurReliefFill(z, y, value10 => {
          value10.rect(value9, 0, y.w, y.h);
        }, 1.2);
        drawing.fillStyle = value3;
        for (let index = 0; index < 4; index++) {
          drawing.fillRect(value9 + .003 + index * .0032, y.h * .25, .0014, y.h * .5);
        }
        shadeFabricEdges(drawing, y, .14, .2, .34);
      }
    });
    if (style !== "holes") {
      const items = body.hand.slice(0, 4).map(item2 => [-item2.o[1] - .0035 * height, Math.atan2(item2.o[0] + item2.r, item2.o[2])]);
      const apply = (first, second) => [items[first][0] * 1.45 - items[second][0] * .45, items[first][1] * 1.45 - items[second][1] * .45];
      outfit.dye(value3, .08, .45, .7, fabricIndex.rubber);
      band.ribbon([apply(0, 1), ...items, apply(3, 2)], .0076 * height, .0046 * height, {
        cols: outfit.n(7, 6),
        base: .0034 * height,
        dens: 900,
        end: value9 => {
          const value10 = value9 * 3.9 - .45;
          const minValue = Math.min(1, value9 * 7, (1 - value9) * 7);
          return Math.max(.12, (.62 + .38 * Math.cos(value10 * patchFullTurn)) * minValue);
        },
        paint: (x, y, z) => {
          fillAtlasPatch(x, y, value3);
          shadeFabricEdges(x, y, .2, .2, .36);
          x.fillStyle = value8;
          z.fillStyle = reliefColor(-1.6);
          for (let index = 0; index < 4; index++) {
            for (const item2 of [.34, .5, .66]) {
              for (const item3 of [x, z]) {
                item3.fillRect(y.w * (.115 + .256 * index) - .0042, y.h * item2 - 6e-4, .0084, .0012);
              }
            }
          }
          for (let index2 = 0; index2 < 3; index2++) {
            paintThread(x, z, y.w * (.243 + .256 * index2), y.h, y.w * (.243 + .256 * index2), y.h * .1, .0026, value8, -1.6);
          }
        }
      });
    }
  }
  band.wear(value5, side);
  for (const item of fingerAttachmentPaths(body)) {
    wrapFinger(band, item, item.path.length < 5 ? .8 : .5, value2 ? item.path.length - 1 : item.path.length < 5 ? 2.15 : 2.22, value2 ? 1.24 : 1.2, side, glove.color, value7, value2);
  }
}
function buildWatch(band, watch, side, w) {
  const {
    t: outfit,
    h: height
  } = band;
  const {
    g: mesh,
    b: body
  } = outfit;
  const wrist = body.d.upperArm + body.d.foreArm - .019 * height;
  const value = mesh.begin();
  const value2 = watch.color2 ?? "#2b2733";
  const value3 = shadeColor(value2, .55);
  const value4 = w === "west" || w === "diver";
  const value5 = value4 ? .92 : .35;
  outfit.dye(value2, .08, .35, .7, w === "west" ? fabricIndex.leather : fabricIndex.rubber);
  band.band({
    side,
    mid: wrist,
    half: .0072 * height,
    high: value10 => (.0031 + .0012 * Math.max(0, Math.sin(value10)) ** 3) * height,
    p: 5,
    rows: outfit.n(3, 4),
    dens: 700,
    worn: false,
    paint: (x, y, z, callback) => {
      fillAtlasPatch(x, y, value2);
      shadeFabricEdges(x, y, .2, .3, .4);
      for (const item3 of [.24, .76]) {
        paintClothStitches(x, z, polylinePath([[-.01, y.h * item3], [y.w + .01, y.h * item3]]), contrastTrim(value2, .6, 1.7));
      }
      x.fillStyle = shadeColor(value2, .32);
      z.fillStyle = reliefColor(-1.8);
      for (let index = -4; index <= 4; index++) {
        for (const item4 of [x, z]) {
          item4.beginPath();
          item4.arc(callback(bandInnerAngle) + index * .0085, y.h * .5, .0015, 0, patchFullTurn);
          item4.fill();
        }
      }
      x.fillStyle = value3;
      z.fillStyle = reliefColor(1.4);
      for (const item5 of [x, z]) {
        item5.fillRect(callback(bandFrontAngle - .35), -.01, .0048, y.h + .02);
      }
      if (w === "west") {
        for (const item6 of [bandOuterAngle - .95, bandOuterAngle + .95]) {
          const value10 = callback(item6);
          const apply2 = value11 => value12 => {
            value12.moveTo(value10 + .0058 * value11, y.h * .5);
            value12.ellipse(value10, y.h * .5, .0058 * value11, .0078 * value11, 0, 0, patchFullTurn);
          };
          x.fillStyle = watch.color;
          x.beginPath();
          apply2(1)(x);
          x.fill();
          blurReliefFill(z, y, apply2(1), 1.8);
          x.fillStyle = "#1fbdb4";
          x.beginPath();
          apply2(.54)(x);
          x.fill();
        }
      }
    }
  });
  const value6 = band.p(wrist, bandOuterAngle, .0026 * height);
  const items = [1, 0, 0];
  const value7 = .0126 * height;
  const value8 = outfit.n(12, 9);
  const sq = w === "square" ? .5 : w === "sport" ? .18 : 0;
  const apply = items2 => mesh.sweep(items2.map(([, item3]) => addScaledPoint(value6, items, item3 * height)), (first, second) => [value7 * items2[second][0], value7 * items2[second][0]], value8, {
    up: [0, 1, 0],
    sq
  });
  outfit.dye(watch.color, value5, .85, .7, value4 ? fabricIndex.metal : fabricIndex.plain);
  for (const item of [1, -1]) {
    for (const item2 of [-.6, .6]) {
      sweepProfile(mesh, [addScaledPoint(value6, [5e-4 * height, item * value7 * .72, item2 * value7]), addScaledPoint(value6, [-6e-4 * height, item * value7 * 1.22, item2 * value7])], [[1, 0, 0]], 5, (x, y, z) => {
        superellipseProfile(.0022 * height, mixBodyValue(.0034, .0018, x) * height, 4)(y, z);
      });
    }
  }
  apply([[.86, -.003], [1, 2e-4], [1.03, .0026], [.98, .0052], [.92, .0062]]);
  outfit.dye(w === "diver" ? "#1d2b3f" : shadeColor(watch.color, w === "west" ? .9 : .7), value5, .85, .5, fabricIndex.metal);
  apply([[.95, .0054], [.94, .0072], [.8, .0078]]);
  outfit.dye(watch.color, .9, .85, .5, fabricIndex.metal);
  mesh.sweep([addScaledPoint(value6, [.0026 * height, 0, -value7]), addScaledPoint(value6, [.0026 * height, 0, -value7 * 1.2])], () => [.0026 * height, .0026 * height], outfit.n(5, 5), {
    up: [0, 1, 0],
    round: "end"
  });
  outfit.dye("#101018", .5, .9, 0, fabricIndex.plain);
  const value9 = mesh.disc(addScaledPoint(value6, items, .0076 * height), items, value7 * .83, value7 * .83, value8, [0, 0, -1]);
  mesh.map(value9, outfit.atlas.rect(.05, .05, 1e3, (first, second) => paintWatchDial(first, second, watch, w, side)), (item3, index, item4, item5, item6) => {
    item6[0] = .025 - (item5 - value6[2]) / value7 * .0285;
    item6[1] = .025 + (item4 - value6[1]) / value7 * .0285;
  });
  band.wear(value, side, wrist);
}
function paintWatchDial(ctx, patch, watch, value, side) {
  const ratio = patch.w / 2;
  const value2 = watch.color2 ?? "#ff8a1f";
  const apply = (x, y, lineWidth, strokeStyle) => {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(ratio, ratio);
    ctx.lineTo(ratio + x, ratio + y);
    ctx.stroke();
  };
  if (value === "square") {
    fillAtlasPatch(ctx, patch, "#1b2a2e");
    ctx.fillStyle = "#c8e6b0";
    ctx.fillRect(ratio - .0165, ratio - .0095, .033, .019);
    paintBandNumber(ctx, side, "24:7", ratio, ratio + 2e-4, .0112, .03, "#17301f");
    ctx.fillStyle = value2;
    ctx.fillRect(ratio - .0165, ratio + .0125, .033, .0024);
  } else {
    const value3 = value === "west" ? "#1fbdb4" : value === "diver" ? "#12324f" : "#201c2b";
    const text = "#fff6e4";
    fillAtlasPatch(ctx, patch, value3);
    ctx.strokeStyle = shadeColor(value3, 1.4);
    ctx.lineWidth = .0012;
    ctx.beginPath();
    ctx.arc(ratio, ratio, .0205, 0, patchFullTurn);
    ctx.stroke();
    ctx.fillStyle = text;
    for (let index = 0; index < 12; index++) {
      ctx.save();
      ctx.translate(ratio, ratio);
      ctx.rotate(index * patchFullTurn / 12);
      ctx.fillRect(-9e-4, -.0198, index % 3 ? .0016 : .0026, index % 3 ? .003 : .0052);
      ctx.restore();
    }
    ctx.lineCap = "round";
    apply(.0085, -.0062, .003, text);
    apply(-.0045, -.0148, .0022, text);
    apply(.012, .0095, .001, value2);
    ctx.fillStyle = value2;
    ctx.beginPath();
    ctx.arc(ratio, ratio, .0019, 0, patchFullTurn);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,.3)";
  ctx.beginPath();
  polylinePath([[ratio - .019, ratio + .004], [ratio + .004, ratio - .019], [ratio + .011, ratio - .016], [ratio - .016, ratio + .011]], true)(ctx);
  ctx.fill();
}
const braceletWidths = {
  rubber: .0098,
  beads: .0092,
  wood: .0125,
  cord: .0064,
  weave: .0092,
  ticket: .0125,
  cuff: .0145,
  ward: .0145
};
function buildBracelets(band, bracelets, side, types, value) {
  const {
    t: outfit,
    h: height
  } = band;
  const {
    g: mesh,
    detail
  } = outfit;
  const accent = bandAccent(bracelets, 1.3);
  const part = mesh.begin();
  const cols = outfit.n(12, 9);
  let result = .004;
  types.forEach((item, index) => {
    const value2 = value - (result + braceletWidths[item] / 2) * height;
    const value3 = (index % 2 ? 1 : -1) * .0012 * height;
    const value4 = index % 2 ? accent : bracelets.color;
    const value5 = index % 2 ? bracelets.color : accent;
    const apply = value12 => value2 + value3 * Math.sin(value12 + index);
    const value6 = braceletWidths[item] * .46 * height;
    result += braceletWidths[item];
    const apply2 = (length, second) => Array.from({
      length
    }, (first, second2) => {
      const value12 = second2 / length * patchFullTurn;
      return band.p(apply(value12), value12, second);
    });
    const apply3 = (value12, value13, value14, dens, paint) => {
      outfit.dye(value14, .15, .5, .6, item === "weave" ? fabricIndex.cotton : fabricIndex.rubber);
      band.tube({
        side,
        rows: outfit.n(2, 3),
        cols,
        H: value6 * 2.4,
        dens,
        paint,
        at: (x, y, z) => {
          const value15 = Math.PI * x;
          const cosine = Math.cos(value15);
          z[0] = apply(y) + Math.sign(cosine) * Math.abs(cosine) ** (2 / value13) * value6;
          z[1] = value12 * height * Math.max(0, Math.sin(value15)) ** (2 / value13);
        }
      });
    };
    if (item === "rubber") {
      apply3(.0042, 3, value4, 700, (x, y, z, callback) => {
        fillAtlasPatch(x, y, value4);
        paintBandNumber(x, side, index % 2 ? "NO SEATS" : "LAST TRAIN", callback(bandOuterAngle * .8), y.h * .5, y.h * .42, y.w * .4, contrastTrim(value4, .45, 1.7));
        shadeFabricEdges(x, y, .2, .2, .36);
      });
    } else if (item === "weave") {
      apply3(.0026, 4, value4, 900, (x, y, drawing) => {
        fillAtlasPatch(x, y, value4);
        const rounded = Math.round(y.w / .0075);
        const ratio = y.w / rounded;
        for (let index3 = 0; index3 < rounded; index3++) {
          x.fillStyle = index3 % 3 === 1 ? "#ffffff" : index3 % 3 ? value5 : shadeColor(value4, .7);
          x.beginPath();
          polylinePath([[index3 * ratio, 0], [(index3 + .5) * ratio, 0], [(index3 + 1) * ratio, y.h / 2], [(index3 + .5) * ratio, y.h], [index3 * ratio, y.h], [(index3 + .5) * ratio, y.h / 2]], true)(x);
          x.fill();
          drawing.fillStyle = reliefColor(.7);
          drawing.fillRect(index3 * ratio, 0, ratio * .5, y.h);
        }
        shadeFabricEdges(x, y, .16);
      });
      const value7 = band.p(value2, .95, .003 * height);
      outfit.dye(value4, 0, .3, .4, fabricIndex.cotton);
      mesh.sweep([addScaledPoint(value7, [-.002 * height, .001 * height, 0]), addScaledPoint(value7, [.0018 * height, 0, 0])], () => [.0034 * height, .0034 * height], outfit.n(5, 5), {
        up: [0, 1, 0],
        round: true
      });
      for (const item2 of [-1, 1]) {
        mesh.sweep(sampleCatmullRom([value7, addScaledPoint(value7, [.003 * height, -.007 * height, item2 * .003 * height]), addScaledPoint(value7, [.002 * height, -.018 * height, item2 * .0055 * height])], outfit.n(3, 3)), value12 => [.0013 * height * (1 + .5 * smoothBodyFalloff(value12, .86, .1)), .0013 * height], 4, {
          up: [1, 0, 0]
        });
      }
    } else if (item === "cord") {
      outfit.dye(value4, .05, .4, .5, fabricIndex.rib);
      const items = apply2(outfit.n(16, 10), .0022 * height);
      const rect = outfit.atlas.rect(.012, .2, 900, (first, second) => {
        fillAtlasPatch(first, second, value4);
        for (let index3 = -2; index3 < 32; index3++) {
          first.fillStyle = index3 % 2 ? shadeColor(value4, .62) : value5;
          first.beginPath();
          polylinePath([[0, index3 * .0066], [second.w, index3 * .0066 + .006], [second.w, index3 * .0066 + .008], [0, index3 * .0066 + .002]], true)(first);
          first.fill();
        }
      });
      sweepProfile(mesh, items, items.map(item4 => [item4[0], 0, item4[2]]), outfit.n(3, 4), (x, y, z) => {
        z[0] = Math.cos(y * patchFullTurn) * .0028 * height;
        z[1] = Math.sin(y * patchFullTurn) * .0028 * height;
      }, {
        closed: true,
        skin: {
          rect,
          uv: (x, y, z) => {
            z[0] = .006 + .0055 * Math.cos(y * patchFullTurn);
            z[1] = .2 * clampBodyValue(x, .005, .995);
          }
        }
      });
    } else if (item === "beads" || item === "wood") {
      const matches = item === "wood";
      const value8 = (matches ? .0056 : .0042) * height;
      const values = closedPathSampler(apply2(24, value8 * .86));
      const maxValue = Math.max(6, Math.round(values.length / (value8 * 1.96)));
      if (detail < 2) {
        outfit.dye(value4, .3, .6, .6, fabricIndex.plain);
        mesh.sweep(apply2(cols, value8 * .8), (first, second) => [value8 * (second % 2 ? 1 : .72), value8 * (second % 2 ? 1 : .72)], 4, {
          closed: true,
          up: [0, 1, 0]
        });
      } else {
        for (let index2 = 0; index2 < maxValue; index2++) {
          const [value9, up] = values.point((index2 + .5) / maxValue);
          const value10 = (matches ? 1.02 : index2 % 6 === 2 ? 1.16 : 1) * value8;
          outfit.dye(matches ? index2 % 4 === 1 ? shadeColor(bracelets.color, .6) : bracelets.color : index2 % 5 === 3 ? "#ffffff" : index2 % 5 === 1 ? value5 : value4, matches ? .25 : .45, .75, .45, fabricIndex.plain);
          mesh.sweep([addScaledPoint(value9, [0, value10 * .24, 0]), addScaledPoint(value9, [0, -value10 * .24, 0])], () => [value10 * .98, value10 * .98], detail > 2 ? 7 : 5, {
            up,
            round: true
          });
        }
      }
    } else if (item === "cuff") {
      outfit.dye("#d98a4e", .92, .86, .7, fabricIndex.metal);
      const value11 = outfit.n(12, 8);
      const items2 = Array.from({
        length: value11 + 1
      }, (first, second) => {
        const value12 = mixBodyValue(-.95, patchFullTurn - 1.75, second / value11);
        return band.p(apply(value12), value12, .0024 * height);
      });
      sweepProfile(mesh, items2, items2.map(item4 => [item4[0], 0, item4[2]]), outfit.n(3, 5), (x, y, z) => {
        const cosine = Math.cos(y * patchFullTurn);
        superellipseProfile(value6 * (1 - .3 * smoothBodyFalloff(x, 0, .05) - .3 * smoothBodyFalloff(x, 1, .05)), .0017 * height * (1 + .8 * cosine * cosine), 3)(y, z);
      });
      for (const item3 of [items2[0], items2[value11]]) {
        mesh.sweep([addScaledPoint(item3, [0, value6 * .5, 0]), addScaledPoint(item3, [0, -value6 * .5, 0])], () => [.0034 * height, .0034 * height], outfit.n(5, 5), {
          up: [1, 0, 0],
          round: true
        });
      }
    } else {
      apply3(.0022, 5, "#fbfaf4", 1e3, (drawing, y, z, callback) => {
        const value12 = callback(bandOuterAngle * .75);
        const matches2 = item === "ticket";
        const value13 = matches2 ? "#3d4887" : "#2b3a55";
        const value14 = callback(bandBackAngle + .4);
        const apply4 = value16 => {
          value16.moveTo(value14 + .0042, y.h / 2);
          value16.arc(value14, y.h / 2, .0042, 0, patchFullTurn);
        };
        fillAtlasPatch(drawing, y, matches2 ? "#fff3c9" : "#f7fbff");
        shadeFabricEdges(drawing, y, .12, .2, .3);
        drawing.fillStyle = value13;
        for (let index3 = 0, index4 = value12 - .022; index3 < 15; index3++) {
          const value15 = 6e-4 + index3 * 7 % 5 * 3e-4;
          drawing.fillRect(index4, y.h * .24, value15, y.h * .52);
          index4 += value15 + 8e-4;
        }
        drawing.fillRect(value12 + .003, y.h * .62, .022, y.h * .06);
        drawing.fillRect(value12 + .003, y.h * .72, .015, y.h * .06);
        paintBandNumber(drawing, side, matches2 ? "DAY PASS" : "WARD 9", value12 + .014, y.h * .4, y.h * .26, .026, value13);
        drawing.fillStyle = matches2 ? "#e23b5a" : "#7fc4ff";
        drawing.beginPath();
        apply4(drawing);
        drawing.fill();
        blurReliefFill(z, y, apply4, 1.5);
      });
    }
  });
  band.wear(part, side);
}
function closedPathSampler(points) {
  const count = points.length;
  const distances = [0];
  for (let index = 0; index < count; index++) {
    const point = points[index];
    const point2 = points[(index + 1) % count];
    distances.push(distances[index] + Math.hypot(point[0] - point2[0], point[1] - point2[1], point[2] - point2[2]));
  }
  return {
    length: distances[count],
    point: value => {
      let result = 0;
      for (; result < count - 1 && distances[result + 1] < value * distances[count];) {
        result++;
      }
      const ratio = (value * distances[count] - distances[result]) / (distances[result + 1] - distances[result]);
      const point3 = points[result];
      const point4 = points[(result + 1) % count];
      const items = [mixBodyValue(point3[0], point4[0], ratio), mixBodyValue(point3[1], point4[1], ratio), mixBodyValue(point3[2], point4[2], ratio)];
      return [items, [items[0], 0, items[2]]];
    }
  };
}

export { bandThickness, buildArmAccessories, paintBandEdge, paintBandSeam, paintPadPatch, paintSleevePattern }
