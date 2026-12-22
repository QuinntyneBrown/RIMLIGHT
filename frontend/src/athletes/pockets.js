// Paint seams and attach snaps, drawstrings, pockets and tights. See issues 075.

import { colorBrightness, fillAtlasPatch, paintAthleteNumber, shadeColor } from './atlas.js'
import { ankleFolds, garmentHalfTurn, hardwareTint, varyFold } from './trouser-folds.js'
import { blurReliefFill, paintClothSeam, paintClothStitches, polylinePath, quadraticPath, reliefColor } from './seams.js'
import { crewCrestPath, embroiderPatch } from './trim.js'
import { paintGarmentTrim, strokeGarmentEdges } from './lettering.js'
import { fabricIndex } from './weave.js'
import { mixBodyValue, smoothBodyStep, unitBodyValue } from './fields.js'
import { sampleCatmullRom } from './head.js'
import { athleteBoneIndex } from './skeleton.js'
import { hipFlex, rightFlexFlag } from './flex.js'
import { LegFoldField, buildLegWrap, legWrapAngle } from './trousers.js'

const bottomEmblemColor = bottom => Math.abs(colorBrightness(bottom.trim) - colorBrightness(bottom.base)) + .05 > Math.abs(colorBrightness(bottom.accent) - colorBrightness(bottom.base)) ? bottom.trim : bottom.accent;
function paintLegCrest(colorCtx, reliefCtx, patch, crew, x, y, size, bottom, busy) {
  const value = bottomEmblemColor(bottom);
  const apply = value2 => {
    value2.moveTo(x + size * 1.5, y);
    value2.arc(x, y, size * 1.5, 0, garmentHalfTurn * 2);
    value2.closePath();
  };
  if (busy) {
    colorCtx.fillStyle = value;
    colorCtx.beginPath();
    apply(colorCtx);
    colorCtx.fill();
    blurReliefFill(reliefCtx, patch, apply, .9, .0012);
    paintClothStitches(colorCtx, reliefCtx, value2 => value2.arc(x, y, size * 1.36, 0, garmentHalfTurn * 2), shadeColor(value, .6), {
      long: .0026,
      gap: .0014
    });
  }
  embroiderPatch(colorCtx, reliefCtx, patch, crewCrestPath(crew, x, y, size), busy ? bottom.base : value, .01, size * 1.1, x, y);
}
function paintLegNumber(colorCtx, reliefCtx, digits, x, y, size, bottom) {
  const fill = bottomEmblemColor(bottom);
  const value = shadeColor(bottom.base, colorBrightness(bottom.base) > .35 ? .5 : .35);
  const stretch = digits.length > 1 ? 84 : 116;
  for (const [item, item2] of [[colorCtx, {
    fill: value,
    stroke: value,
    line: size * .07
  }], [colorCtx, {
    fill
  }], [reliefCtx, {
    fill: reliefColor(.7),
    stroke: reliefColor(.35),
    line: size * .07
  }]]) {
    item.save();
    item.translate(x, 0);
    item.scale(-1, 1);
    paintAthleteNumber(item, digits, 0, y, size, size * 1.7, {
      ...item2,
      stretch,
      tall: .9
    });
    item.restore();
  }
}
function paintSideSeams(colorCtx, reliefCtx, patch, layout, shade, stripes) {
  const items = [[0, 0], [patch.w, patch.w]];
  if (stripes) {
    for (const item of [1, -1]) {
      for (const item2 of [.008, .024]) {
        items.push([patch.w / 2 + item * (.058 + item2), patch.w / 2 + item * (.1015 + item2)]);
      }
    }
  } else {
    items.push([patch.w / 2, patch.w / 2]);
  }
  for (const [item3, item4] of items) {
    paintClothSeam(colorCtx, reliefCtx, polylinePath([[item3, -.01], [item4, patch.h + .01]]), {
      shade
    });
  }
  strokeGarmentEdges(colorCtx, patch, layout.middle, 9e-4, shade);
  strokeGarmentEdges(reliefCtx, patch, layout.middle, .0022, reliefColor(.5));
  strokeGarmentEdges(reliefCtx, patch, layout.middle, 8e-4, reliefColor(-.8));
}
function paintElasticBand(colorCtx, reliefCtx, patch, start, end, color) {
  const matches = start < .01;
  const value = shadeColor(color, .66);
  const ratio = (start + end) / 2;
  const rounded = Math.round(patch.w / .008);
  const ratio2 = patch.w / rounded;
  colorCtx.fillStyle = color;
  colorCtx.fillRect(-.01, matches ? -.01 : start, patch.w + .02, end - start + .014);
  const apply = (drawing, y, z, fillStyle) => {
    drawing.fillStyle = fillStyle;
    drawing.beginPath();
    drawing.moveTo(y, start + .001);
    drawing.quadraticCurveTo(y + z * 2, ratio, y, end - .001);
    drawing.quadraticCurveTo(y - z * 2, ratio, y, start + .001);
    drawing.fill();
  };
  for (let index = 0; index <= rounded; index++) {
    apply(reliefCtx, (index + .5) * ratio2, .0021, reliefColor(.8));
    apply(reliefCtx, index * ratio2, .0013, reliefColor(-.9));
    apply(colorCtx, index * ratio2, .0013, value);
  }
  const value2 = matches ? end : start;
  colorCtx.fillStyle = shadeColor(color, .42);
  colorCtx.fillRect(-.01, value2 - .0011, patch.w + .02, .0022);
  paintClothSeam(colorCtx, reliefCtx, polylinePath([[-.01, value2], [patch.w + .01, value2]]), {
    deep: 1,
    wide: .0032
  });
}
function paintGatherShadows(colorCtx, reliefCtx, patch, value, y, depth) {
  colorCtx.save();
  colorCtx.globalCompositeOperation = "multiply";
  colorCtx.fillStyle = "rgba(70,48,104,0.45)";
  for (let index = value.range(0, .012); index < patch.w; index += value.range(.011, .024)) {
    const value2 = depth * value.range(.35, 1);
    const value3 = value.range(-.18, .18) * value2;
    const value4 = value.range(.0016, .0034);
    colorCtx.beginPath();
    colorCtx.moveTo(index - value4, y);
    colorCtx.quadraticCurveTo(index + value3 * .4, y + value2 * .4, index + value3, y + value2);
    colorCtx.quadraticCurveTo(index + value3 * .4 + value4 * .5, y + value2 * .4, index + value4, y);
    colorCtx.fill();
    reliefCtx.lineWidth = value4 * 1.3;
    reliefCtx.strokeStyle = reliefColor(-1.3, .8);
    reliefCtx.beginPath();
    reliefCtx.moveTo(index, y);
    reliefCtx.quadraticCurveTo(index + value3 * .4, y + value2 * .4, index + value3 * .8, y + value2 * .8);
    reliefCtx.stroke();
    reliefCtx.strokeStyle = reliefColor(.9, .6);
    reliefCtx.beginPath();
    reliefCtx.moveTo(index + value4 * 2.2, y);
    reliefCtx.quadraticCurveTo(index + value4 * 2 + value3 * .4, y + value2 * .35, index + value4 * 1.6 + value3 * .7, y + value2 * .7);
    reliefCtx.stroke();
  }
  colorCtx.restore();
}
function paintTrackSlit(colorCtx, reliefCtx, patch, layout, surface, slitLength, end) {
  const shade = "#2b2836";
  const [value, value2] = surface.xy(garmentHalfTurn / 2, end);
  if (layout.slit.length) {
    paintGarmentTrim(colorCtx, reliefCtx, patch, layout.slit, .0035, slitLength === null ? shade : "#cfd8de");
  }
  if (slitLength === null) {
    paintClothSeam(colorCtx, reliefCtx, polylinePath([[value + .012, -.01], [value + .012, value2 + .01]]), {
      deep: 1.2,
      wide: .003,
      shade
    });
    return;
  }
  if (layout.slit.length) {
    return;
  }
  const value3 = value2 - slitLength;
  colorCtx.fillStyle = shade;
  colorCtx.fillRect(value - .006, value3, .012, slitLength + .01);
  reliefCtx.fillStyle = reliefColor(-.5);
  reliefCtx.fillRect(value - .006, value3, .012, slitLength + .01);
  paintClothStitches(colorCtx, reliefCtx, polylinePath([[value, value3 + .004], [value, value2 + .004]]), "#cfd8de", {
    long: .0024,
    gap: .0013,
    wide: .0044,
    high: .6,
    pull: 0
  });
  for (const item of [-1, 1]) {
    paintClothSeam(colorCtx, reliefCtx, polylinePath([[value + item * .0075, value3 - .004], [value + item * .0075, value2 + .01]]), {
      shade
    });
  }
}
function buildSnapDisc(mesh, center, z, w) {
  const value = mesh.disc(center, [1, 0, 0], z, z, w);
  for (let index = value.v0 + 1; index < value.v1; index++) {
    const value2 = index * 3;
    mesh.pos[value2] -= .3 * z;
    for (const item of [1, 2]) {
      mesh.nrm[value2 + item] = .8 * (mesh.pos[value2 + item] - center[item]) / z;
    }
    mesh.nrm[value2] = .6;
  }
  return value;
}
function buildTrackSnaps(outfit, layer, end, opening, color) {
  const {
    g: mesh,
    b: body
  } = outfit;
  const height = body.h;
  const point = new Float64Array(3);
  const value = 13;
  outfit.dye(color ?? hardwareTint, .8, .85, .5, fabricIndex.metal);
  layer.both((callback, second) => {
    const value2 = mesh.begin();
    if (color) {
      for (let index = 0; index < value; index++) {
        const value3 = mixBodyValue(-.01 * height, end - .012 * height, index / (value - 1));
        const value4 = value3 > end - opening(second) ? .36 * (1 - (end - value3) / opening(second)) : 0;
        callback(value3, garmentHalfTurn / 2 + .03 + value4, point);
        buildSnapDisc(mesh, [point[0] + .0022 * height, point[1], point[2]], .0042 * height, outfit.n(4, 9));
      }
    } else {
      callback(end - Math.max(opening(second), .06 * height), garmentHalfTurn / 2, point);
      mesh.block([point[0] + .0022 * height, point[1] - .007 * height, point[2]], [.0013 * height, .0085 * height, .0032 * height], .7);
    }
    layer.cling(mesh.end(value2));
    return value2;
  });
}
function buildDrawstring(outfit, layer, y, style, value, value2) {
  const {
    g: mesh,
    b: body
  } = outfit;
  const height = body.h;
  const value3 = .0024 * height;
  const value4 = outfit.n(3, 4);
  const value5 = (value ? .0035 : .003) * height;
  const matches = style === "bow";
  const apply = (x, y2, z = 0) => [x, y - y2, Math.max(layer.front(y - y2), layer.front(y - y2 * .5) - .004 * height) + value5 + z];
  if (value) {
    outfit.dye(hardwareTint, .8, .85, .5, fabricIndex.metal);
    for (const item of [1, -1]) {
      const value6 = apply(item * .011 * height, 0, -.0015 * height);
      outfit.cord(Array.from({
        length: 7
      }, (first, second) => {
        const value17 = second / 7 * garmentHalfTurn * 2;
        return [value6[0] + Math.cos(value17) * .0036 * height, value6[1] + Math.sin(value17) * .0036 * height, value6[2]];
      }), .0013 * height, .0013 * height, 4, layer.cling, {
        closed: true
      });
    }
  }
  const value7 = apply(0, .022 * height, .003 * height);
  const value8 = matches ? [.075, .088] : style;
  for (const [item2, item3] of [[0, 1], [1, -1]]) {
    const value9 = value8[item2] * height;
    const value10 = item3 * .011 * height;
    const value11 = matches ? 2 : 0;
    const values = matches ? [apply(value10, 0), apply(item3 * .007 * height, .012 * height, .001 * height), value7, apply(item3 * .008 * height, .034 * height, .002 * height), apply(item3 * (.016 + .004 * item2) * height, value9 * .75), apply(item3 * .016 * height, value9)] : [apply(value10, 0), apply(value10 * 1.02, value9 * .22), apply(value10 * (1.25 + .3 * item2), value9 * .5), apply(value10 * (1.1 + .5 * item2), value9 * .78), apply(value10 * (1.3 + .2 * item2), value9)];
    outfit.dye(value2, 0, .3, .7, fabricIndex.knit);
    const value12 = outfit.cord(sampleCatmullRom(values, outfit.n(7, 5)), value3, value3, value4, layer.cling);
    const value13 = values[values.length - 1];
    const items = [value13[0], value13[1] - .009 * height, value13[2]];
    const value14 = outfit.skel.add("lace", athleteBoneIndex.hips, values[value11]);
    if (matches) {
      outfit.cord(sampleCatmullRom([value7, [item3 * .014 * height, value7[1] + .009 * height, value7[2] + .004 * height], [item3 * .027 * height, value7[1] + .001 * height, value7[2] + .003 * height], [item3 * .016 * height, value7[1] - .008 * height, value7[2] + .003 * height], value7], outfit.n(6, 5)), value3 * .9, value3 * .9, value4, layer.cling);
    }
    outfit.dye(shadeColor(value2, .55), .2, .6, .7, fabricIndex.rubber);
    const value15 = outfit.cord([[value13[0], value13[1] + .004 * height, value13[2]], items], value3 * 1.25, value3 * 1.25, value4, layer.cling, {
      round: true
    });
    outfit.springs.add([value14], items, {
      stiff: 80,
      drag: 1.9,
      air: .9,
      radius: .004 * height,
      limit: 1.2,
      wall: [0, 0, 1]
    });
    for (const item4 of [value12, value15]) {
      for (let index = item4.v0; index < item4.v1; index++) {
        const value16 = smoothBodyStep(y - .012 * height, y - .05 * height, mesh.pos[index * 3 + 1]);
        mesh.gives.set(index, [0, .008 * height * value16, .036 * height * value16, item3 > 0 ? hipFlex : hipFlex + rightFlexFlag, 0, 0, 0]);
      }
    }
    for (const item5 of [value12, value15]) {
      outfit.share(mesh, item5, value14, value17 => smoothBodyStep(values[value11][1], values[value11][1] - .02 * height, mesh.pos[value17 * 3 + 1]));
    }
  }
}
function buildCargoPockets(outfit, layer, base, trim, accent, stitch, flap) {
  const {
    g: mesh,
    b: body
  } = outfit;
  const height = body.h;
  const thigh = body.d.thigh;
  const weigh = layer.cling;
  const value = thigh * .545;
  const value2 = thigh * .345;
  const lift = .0145 * height;
  layer.both(value3 => outfit.patch(value3, [thigh * .88, thigh * .4], [.9, 2.24], {
    lift: .0095 * height,
    puff: .0065 * height,
    rows: 6,
    cols: 7,
    weigh,
    shape: (first, second) => Math.abs(second - .5) * 2 - 1 + .22 * unitBodyValue(1 - first / .17),
    size: [.19, .2],
    dens: 560,
    paint: (drawing, y, z) => {
      fillAtlasPatch(drawing, y, shadeColor(base, .96));
      drawing.save();
      drawing.globalCompositeOperation = "multiply";
      drawing.fillStyle = "rgba(70,48,104,0.5)";
      for (const item of [-1, 1]) {
        const value4 = y.w / 2 + item * .017;
        drawing.beginPath();
        drawing.moveTo(value4, .03);
        drawing.quadraticCurveTo(value4 + item * .002, y.h * .6, value4 + item * .005, y.h + .01);
        drawing.lineTo(value4 - item * .007, y.h + .01);
        drawing.quadraticCurveTo(value4 - item * .001, y.h * .6, value4, .03);
        drawing.fill();
      }
      drawing.fillRect(-.01, -.01, y.w + .02, .055);
      drawing.restore();
      for (const item2 of [-1, 1]) {
        paintClothSeam(drawing, z, polylinePath([[y.w / 2 + item2 * .017, 0], [y.w / 2 + item2 * .02, y.h + .01]]), {
          deep: 1.6,
          wide: .004,
          shade: shadeColor(base, .45)
        });
      }
      paintClothStitches(drawing, z, polylinePath([[.008, .03], [.008, y.h - .034], [.026, y.h - .008], [y.w - .026, y.h - .008], [y.w - .008, y.h - .034], [y.w - .008, .03]]), stitch);
      blurReliefFill(z, y, polylinePath([[-.01, y.h - .026], [y.w + .01, y.h - .026], [y.w + .01, y.h + .01], [-.01, y.h + .01]], true), .5);
    }
  }));
  layer.both((callback, second) => outfit.patch((x, y, z) => {
    callback(x, y, z);
    const ratio = (y - .85) / 1.44;
    const value3 = (second === flap ? .0095 : .005) * height * Math.pow(unitBodyValue((x - value2) / (value - value2)), 1.5) * (second === flap ? 1.1 - .5 * (2 * ratio - 1) ** 2 : 1 + .4 * Math.sin(ratio * 7 + second * 2) + .5 * (2 * ratio - 1) ** 2);
    z[0] += Math.sin(y) * value3;
    z[2] += Math.cos(y) * value3;
    if (second === flap) {
      z[1] += value3 * .9;
    }
  }, [value, value2], [.85, 2.29], {
    lift,
    puff: .0045 * height,
    rows: outfit.detail > 2 ? 7 : 4,
    cols: outfit.detail > 2 ? 11 : 7,
    weigh,
    shape: (first, second2) => Math.abs(second2 - .5) * 2 - 1 + .26 * (1 - Math.sqrt(1 - unitBodyValue(1 - first / .5) ** 2)),
    size: [.2, .09],
    dens: 620,
    paint: (drawing, y, drawing2) => {
      const value3 = shadeColor(base, colorBrightness(base) < .3 ? 1.12 : .9);
      const value4 = shadeColor(value3, colorBrightness(value3) < .35 ? 1.5 : .62);
      const apply = value5 => quadraticPath([[value5, -.02], [value5, y.h * .5], [.004 + value5, y.h * .74], [.02 + value5 * .8, y.h - value5 - .003], [.04, y.h - value5], [y.w - .04, y.h - value5], [y.w - .02 - value5 * .8, y.h - value5 - .003], [y.w - .004 - value5, y.h * .74], [y.w - value5, y.h * .5], [y.w - value5, -.02]]);
      fillAtlasPatch(drawing, y, value3);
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
          drawing2.strokeStyle = reliefColor(item4);
          drawing2.lineWidth = item3;
          drawing2.beginPath();
          drawing2.moveTo(y.w / 2 + item2 * .01, y.h * .57);
          drawing2.quadraticCurveTo(y.w / 2 + item2 * .042, y.h * .42, y.w / 2 + item2 * .07, .012);
          drawing2.stroke();
        }
      }
      for (const [item5, item6, item7] of [[drawing, trim, .021], [drawing2, reliefColor(.7), .019]]) {
        item5.strokeStyle = item6;
        item5.lineWidth = item7;
        item5.lineJoin = "round";
        item5.beginPath();
        apply(0)(item5);
        item5.stroke();
      }
      paintClothSeam(drawing, drawing2, apply(.0112), {
        deep: .8,
        shade: shadeColor(value3, .6)
      });
      paintClothStitches(drawing, drawing2, apply(.015), value4);
      paintClothStitches(drawing, drawing2, polylinePath([[0, .008], [y.w, .008]]), value4);
      for (const item8 of [.012, y.w - .012]) {
        drawing.fillStyle = accent;
        drawing.fillRect(item8 - .002, .004, .004, .014);
        drawing2.fillStyle = reliefColor(1);
        drawing2.fillRect(item8 - .002, .004, .004, .014);
      }
    }
  }));
  if (outfit.detail < 2) {
    return;
  }
  outfit.dye(hardwareTint, .8, .85, .5, fabricIndex.metal);
  const float64Array = new Float64Array(3);
  layer.both((callback, second) => {
    callback(thigh * .5, garmentHalfTurn / 2, float64Array);
    const snapDisc = buildSnapDisc(mesh, [float64Array[0] + lift + (second === flap ? .0095 : .0068) * height, float64Array[1] + (second === flap ? .01 * height : 0), float64Array[2]], .005 * height, outfit.n(5, 9));
    weigh(snapDisc);
    return snapDisc;
  });
}
function buildTights(outfit, from, to, color, trim, random, ease) {
  const {
    b: body
  } = outfit;
  const height = body.h;
  const thigh = body.d.thigh;
  const shin = body.d.shin;
  const ratio = thigh / height;
  const matches = colorBrightness(color) < .25;
  const drape = new LegFoldField([{
    from: [2.2, varyFold(random, ratio - .006, .003)],
    to: [4.1, varyFold(random, ratio - .002, .004)],
    w: .009,
    d: 1,
    bow: .003,
    kind: "even"
  }, {
    from: [2.4, varyFold(random, ratio + .012, .003)],
    to: [3.9, varyFold(random, ratio + .01, .004)],
    w: .008,
    d: .8,
    bow: .003,
    kind: "even"
  }, {
    from: [2.6, ratio - .02],
    to: [varyFold(random, 1.3, .2), ratio - .045],
    w: .01,
    d: .7,
    bow: -.004
  }, {
    from: [3.7, ratio - .02],
    to: [varyFold(random, 5, .2), ratio - .04],
    w: .01,
    d: .6,
    bow: .004
  }, ...ankleFolds(random, to / height - .018, .013, 3, .008)], legWrapAngle * height, height, .002 - from, 1.6);
  outfit.dye(color, .16, .55, 1, fabricIndex.satin);
  buildLegWrap(outfit, {
    from,
    to,
    ease,
    rows: 14,
    dens: 460,
    top: false,
    wrinkles: {
      drape,
      deep: .0028 * height
    },
    paint: (drawing, y, z) => {
      fillAtlasPatch(drawing, y, color);
      const apply = items6 => items6.map(([item8, item9]) => drape.xy(item8, item9));
      const value = shadeColor(color, matches ? 1.18 : .84);
      const shade = shadeColor(color, matches ? 1.4 : .6);
      const apply2 = (x, y2, fillStyle) => {
        drawing.fillStyle = fillStyle;
        drawing.beginPath();
        quadraticPath(apply(x))(drawing);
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
      apply2(items, [[-1.8, thigh * .98], [-1.8, 0]], value);
      apply2(items2, [[4.8, thigh], [4.8, 0]], value);
      apply2(items3, [...items4].reverse(), trim);
      drawing.fillStyle = shadeColor(color, matches ? 1.3 : 1.22);
      for (const [item, item2, item3, item4] of [[.35, thigh * .42, thigh * .86, .011], [.1, thigh + shin * .1, thigh + shin * .7, .0065], [2.75, thigh + shin * .12, thigh + shin * .46, .009]]) {
        const [value2, value3] = drape.xy(item, item2);
        const value4 = value3 + item3 - item2;
        drawing.beginPath();
        drawing.moveTo(value2, value3);
        drawing.quadraticCurveTo(value2 + item4, mixBodyValue(value3, value4, .35), value2 + item4 * .4, value4);
        drawing.quadraticCurveTo(value2 - item4 * .5, mixBodyValue(value3, value4, .4), value2, value3);
        drawing.fill();
      }
      for (const item5 of [items3, items4, items, items2, items5]) {
        paintClothSeam(drawing, z, quadraticPath(apply(item5)), {
          deep: .55,
          wide: .003,
          shade
        });
      }
      drape.draw(drawing, z, y, color, .34);
      const value5 = y.h - .016;
      for (const [item6, item7] of [[drawing, trim], [z, reliefColor(.6)]]) {
        item6.fillStyle = item7;
        item6.fillRect(-.01, value5, y.w + .02, .03);
      }
      paintClothSeam(drawing, z, polylinePath([[-.01, value5], [y.w + .01, value5]]), {
        shade
      });
    }
  });
}

export { buildCargoPockets, buildDrawstring, buildTights, buildTrackSnaps, paintElasticBand, paintGatherShadows, paintLegCrest, paintLegNumber, paintSideSeams, paintTrackSlit }
