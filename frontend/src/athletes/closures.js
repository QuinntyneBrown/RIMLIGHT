// Studs, pockets, collars, zips and overall straps. See issues 075.

import { colorBrightness, fillAtlasPatch, paintAthleteNumber, shadeColor } from './atlas.js'
import { fabricIndex } from './weave.js'
import { addScaledPoint, crossPoints, normalizePoint, polylineLength } from './vectors.js'
import { extrudeOutline } from './attachments.js'
import { paintGarmentSeam } from './lettering.js'
import { blurReliefFill, paintClothStitches, polylinePath, reliefColor } from './seams.js'
import { mixBodyValue, smoothBodyFalloff, smoothBodyStep } from './fields.js'
import { athleteBoneIndex } from './skeleton.js'
import { singleBoneSampler } from './weights.js'
import { buildTrimStrip, sampleTrimPath } from './edging.js'
import { torsoLevel } from './fabric.js'
import { superellipseProfile, sweepProfile } from './sweep.js'
import { sampleCatmullRom } from './head.js'

const trimFullTurn = Math.PI * 2;
const silverStud = "#dfe6ea";
const goldStud = "#e6b552";
const pocketContrast = color => shadeColor(color, colorBrightness(color) > .5 ? .72 : 1.4);
const dyeFastener = (outfit, color) => outfit.dye(color, .85, .85, .7, fabricIndex.metal);
function sampleGarmentFrame(layer, level, angle) {
  const scratch = new Float64Array(3);
  const pointAt = (first, second) => {
    layer.at(first, second, scratch);
    return [scratch[0], scratch[1], scratch[2]];
  };
  const value = pointAt(level, angle);
  const value2 = normalizePoint(addScaledPoint(pointAt(level, angle + .03), pointAt(level, angle - .03), -1));
  const value3 = normalizePoint(crossPoints(value2, addScaledPoint(pointAt(level + .012, angle), pointAt(level - .012, angle), -1)));
  return {
    P: value,
    X: value2,
    Y: crossPoints(value3, value2),
    N: value3
  };
}
const angleForWidth = (layer, level, width) => {
  const point = new Float64Array(3);
  let angle = width / layer.r0(level, 0);
  for (let index = 0; index < 4; index++) {
    layer.at(level, angle, point);
    angle *= width / (point[0] || width);
  }
  return angle;
};
const scaleOutline = (points, scale) => points.map(([item, item2]) => [item * scale, item2 * scale]);
function buildStud(outfit, layer, level, angle, radius, color, lift = 8e-4) {
  const {
    P: origin,
    X: axisX,
    Y: axisY,
    N: normal
  } = sampleGarmentFrame(layer, level, angle);
  const length = outfit.n(4, 6);
  dyeFastener(outfit, color);
  layer.cling(extrudeOutline(outfit.g, addScaledPoint(origin, normal, lift + radius * .2), axisX, axisY, Array.from({
    length
  }, (first, second) => [Math.cos(second / length * trimFullTurn) * radius, Math.sin(second / length * trimFullTurn) * radius]), radius * .3, radius * .4));
}
function buildStudRows(outfit, layer, levels, widthAt, radius, color) {
  for (const level of levels) {
    for (const item of [1, -1]) {
      buildStud(outfit, layer, level, item * angleForWidth(layer, level, widthAt(level)), radius, color, .0036);
    }
  }
}
function buildVestPocket(outfit, layer, side, options2) {
  const height = outfit.b.h;
  const scale = height / 1.93;
  const [value, value2] = options2.q;
  const [value3, value4] = options2.a;
  const value5 = Math.abs(layer.u(value4) - layer.u(value3));
  const value6 = layer.v(value2) - layer.v(value);
  const flip = side < 0;
  const value7 = .42;
  const lift = .0032 * height;
  const value8 = pocketContrast(options2.base);
  const weigh = value12 => layer.cling(value12);
  outfit.patch(layer.at, [value, value2], [side * value3, side * value4], {
    lift,
    puff: .0044 * height,
    rows: 3,
    cols: 4,
    flip,
    weigh,
    size: [value5, value6],
    dens: 760,
    paint: (drawing, y, z) => {
      fillAtlasPatch(drawing, y, options2.base);
      if (options2.pleat) {
        for (const item of [-1, 1]) {
          paintGarmentSeam(drawing, z, polylinePath([[y.w / 2 + item * .011 * scale, 0], [y.w / 2 + item * .011 * scale, y.h]]), options2.base);
        }
        drawing.fillStyle = "rgba(58,36,92,.16)";
        drawing.fillRect(y.w / 2 - .011 * scale, 0, .022 * scale, y.h);
      }
      for (const item2 of [.0045, .0092]) {
        paintClothStitches(drawing, z, polylinePath([[item2, 0], [item2, y.h - item2], [y.w - item2, y.h - item2], [y.w - item2, 0]]), value8);
      }
      drawing.fillStyle = "rgba(58,36,92,.4)";
      drawing.fillRect(0, 0, y.w, y.h * (value7 + .07));
    }
  });
  const apply = value12 => options2.pointed ? .42 * Math.abs(value12) : .36 * smoothBodyStep(.6, 1, Math.abs(value12));
  const value9 = value2 + .007;
  const value10 = mixBodyValue(value2, value, value7);
  const value11 = .024;
  outfit.patch(layer.at, [value10, value9], [side * (value3 - value11), side * (value4 + value11)], {
    lift: lift + .0042 * height,
    puff: .0014 * height,
    rows: 3,
    cols: 7,
    flip,
    weigh,
    shape: (first, second) => apply(second * 2 - 1) - first,
    size: [value5 * (1 + 2 * value11 / (value4 - value3)), layer.v(value9) - layer.v(value10)],
    dens: 760,
    paint: (drawing, y, drawing2) => {
      fillAtlasPatch(drawing, y, options2.flap);
      for (const item of [.0045, .0092]) {
        paintClothStitches(drawing, drawing2, polylinePath(Array.from({
          length: 17
        }, (first, second) => {
          const value12 = second / 8 - 1;
          return [y.w * (.5 + value12 / 2) - value12 * item, y.h * (1 - apply(value12)) - item];
        })), pocketContrast(options2.flap));
      }
      drawing2.fillStyle = reliefColor(-.8);
      drawing2.fillRect(0, .004, y.w, .002);
      drawing.fillStyle = "rgba(58,36,92,.3)";
      drawing.fillRect(0, 0, y.w, .0035);
    }
  });
  buildStud(outfit, layer, mixBodyValue(value10, value9, options2.pointed ? .27 : .3), side * mixBodyValue(value3, value4, .5), .0062 * scale, options2.stud, lift + .0068 * height);
}
function paintChestBand(ctx, reliefCtx, patch, x, y, width, height, color) {
  const rect = value2 => value2.rect(x, y, width, height);
  const matches = height > width;
  const value = shadeColor(color, .7);
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  rect(ctx);
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = shadeColor(color, .86);
  ctx.lineWidth = .0016;
  ctx.beginPath();
  for (let index = -height; index < width; index += .0075) {
    ctx.moveTo(x + index, y + height);
    ctx.lineTo(x + index + height, y);
    ctx.moveTo(x + index, y);
    ctx.lineTo(x + index + height, y + height);
  }
  ctx.stroke();
  ctx.restore();
  blurReliefFill(reliefCtx, patch, rect, .8, .001);
  for (const item of [.0045, (matches ? width : height) - .0045]) {
    paintClothStitches(ctx, reliefCtx, polylinePath(matches ? [[x + item, y], [x + item, y + height]] : [[x, y + item], [x + width, y + item]]), value);
  }
}
function buildJacketZip(outfit, layer, palette, start, end) {
  const {
    g: mesh
  } = outfit;
  const height = outfit.b.h;
  const scale = height / 1.93;
  const rows = outfit.n(16, 8);
  const value = layer.v(end) - layer.v(start);
  const values = [-.024, -.0225, -.009, -.005, 0, .005, .009, .0225, .024];
  const items = [3e-4, .0032, .0046, .0012, .0026, .0012, .0046, .0032, 3e-4];
  const value2 = values.length - 1;
  const value3 = value2 + 1;
  const value4 = .048 * scale;
  const value5 = outfit.atlas.rect(value4, value, 900, (drawing, y, z) => {
    const ratio = y.w / 2;
    const value14 = .0098 * scale;
    fillAtlasPatch(drawing, y, palette.trim);
    drawing.fillStyle = shadeColor(palette.trim, .45);
    drawing.fillRect(ratio - value14 / 2, 0, value14, y.h);
    for (let index = 0, index2 = 0; index < y.h; index += .0029, index2++) {
      for (const [item, item2] of [[drawing, silverStud], [z, reliefColor(1)]]) {
        item.fillStyle = item2;
        item.fillRect(ratio - (index2 % 2 ? .0036 : -2e-4), index, .0034, .0021);
      }
    }
    for (const item3 of [-1, 1]) {
      for (const item4 of [.0068, .0185]) {
        paintClothStitches(drawing, z, polylinePath([[ratio + item3 * item4 * scale, 0], [ratio + item3 * item4 * scale, y.h]]), pocketContrast(palette.trim));
      }
    }
  });
  outfit.dye(palette.trim, 0, .3, 1, fabricIndex.nylon);
  const value6 = Array.from({
    length: rows + 1
  }, (first, second) => {
    const value14 = mixBodyValue(start, end, second / rows);
    return {
      q: value14,
      n: sampleGarmentFrame(layer, value14, 0).N,
      r: layer.r0(value14, 0)
    };
  });
  const float64Array = new Float64Array(3);
  const value7 = mesh.grid(rows, value2, (x, y, z) => {
    const value14 = value6[x];
    layer.at(value14.q, values[y] * scale / value14.r, float64Array);
    for (let index = 0; index < 3; index++) {
      z[index] = float64Array[index] + value14.n[index] * items[y] * scale;
    }
  });
  mesh.gridNormals(value7, rows, value2, false);
  mesh.map(value7, value5, (item, index, item2, item3, item4) => {
    const value14 = item - value7.v0;
    item4[0] = value4 / 2 + values[value14 % value3] * scale * .98;
    item4[1] = Math.floor(value14 / value3) / rows * value;
  });
  layer.cling(value7);
  const value8 = sampleGarmentFrame(layer, end - .006, 0);
  const value9 = addScaledPoint(value8.P, value8.N, .0052 * scale);
  const value10 = normalizePoint([0, -1, .1]);
  const value11 = addScaledPoint(addScaledPoint(value9, value8.N, .0036 * scale), value10, .0215 * scale);
  const value12 = outfit.skel.add("zip", athleteBoneIndex.chest, addScaledPoint(value9, value8.N, .003 * scale));
  dyeFastener(outfit, silverStud);
  layer.cling(extrudeOutline(mesh, value9, value8.X, value8.Y, scaleOutline([[-.0066, .0095], [.0066, .0095], [.008, .001], [.0048, -.011], [-.0048, -.011], [-.008, .001]], scale), .0024 * scale, .0016 * scale));
  const value13 = extrudeOutline(mesh, value11, value8.X, normalizePoint(addScaledPoint(value8.Y, value8.N, -.1)), scaleOutline([[-.003, .02], [.003, .02], [.0036, .004], [.0056, -.006], [.0056, -.019], [-.0056, -.019], [-.0056, -.006], [-.0036, .004]], scale), .0015 * scale, .001 * scale);
  mesh.weigh(value13, singleBoneSampler(athleteBoneIndex.chest));
  outfit.share(mesh, value13, value12, () => 1);
  outfit.springs.add([value12], addScaledPoint(value11, value10, .02 * scale), {
    stiff: 90,
    drag: 1.8,
    air: .7,
    radius: .003 * height,
    limit: 1.2,
    wall: [0, 0, 1]
  });
}
function buildJacketCollar(outfit, layer, palette) {
  const scale = outfit.b.h / 1.93;
  const path = sampleTrimPath(outfit, layer.open.neck[0], (outfit.detail > 2 ? .014 : .024) * scale, true);
  const value = path.P.length - 1;
  const value2 = .0032 * scale;
  const items = [[-.12, -1, .42], [.3, -1, .6], [.72, -1.1, .78], [.96, -.9, .95], [1.02, 0], [.97, 1], [.7, 1.25], [.36, 1.35], [.06, 1, .94], [-.09, .1, .72]];
  outfit.dye(palette.trim, 0, .3, 1, fabricIndex.nylon);
  buildTrimStrip(outfit, layer, path, value3 => {
    const ratio = Math.min(value3, value - value3) / value;
    const angle = Math.atan2(path.N[value3][1], Math.max(.15, -path.I[value3][1]));
    const value4 = mixBodyValue(.7, angle, smoothBodyStep(.08, .34, ratio));
    const value5 = .05 * scale * mixBodyValue(.26, 1, smoothBodyStep(0, .13, ratio));
    const cosine = Math.cos(value4);
    const sine = Math.sin(value4);
    return items.map(([item, item2, item3]) => [-cosine * value5 * item + sine * item2 * value2, sine * value5 * item + cosine * item2 * value2, item3]);
  }, {
    from: 0,
    paint: (drawing, y, drawing2) => {
      const value3 = y.h * .46;
      fillAtlasPatch(drawing, y, palette.trim);
      drawing.fillStyle = shadeColor(palette.accent, .92);
      drawing.fillRect(0, value3 + .006, y.w, y.h);
      drawing.fillStyle = palette.base;
      drawing.fillRect(0, value3 - .0125, y.w, .0055);
      for (const item of [.006, value3 - .0165]) {
        paintClothStitches(drawing, drawing2, polylinePath([[0, item], [y.w, item]]), pocketContrast(palette.trim));
      }
      drawing2.fillStyle = reliefColor(-.9);
      drawing2.fillRect(0, value3 + .005, y.w, .002);
    }
  });
}
function buildOverallBib(outfit, layer, palette, name, number) {
  const height = outfit.b.h;
  const scale = height / 1.93;
  const items = [torsoLevel(.632), torsoLevel(.708)];
  const value = .5;
  const value2 = layer.u(value) - layer.u(-value);
  const value3 = layer.v(items[1]) - layer.v(items[0]);
  const value4 = shadeColor(palette.trim, 1.7);
  outfit.patch(layer.at, items, [-value, value], {
    lift: .0034 * height,
    puff: .0036 * height,
    rows: 4,
    cols: 8,
    weigh: value5 => layer.cling(value5),
    size: [value2, value3],
    dens: 900,
    paint: (x, y, drawing) => {
      fillAtlasPatch(x, y, palette.trim);
      for (const item2 of [.0155, .0115]) {
        paintClothStitches(x, drawing, polylinePath([[0, item2], [y.w, item2]]), value4);
      }
      drawing.fillStyle = reliefColor(-.8);
      drawing.fillRect(0, .019, y.w, .0016);
      const value5 = y.w * .83;
      for (const item3 of [0, .0042]) {
        paintClothStitches(x, drawing, polylinePath([[value5 - item3, .0155], [value5 - item3, y.h]]), value4);
      }
      for (const item4 of [.0045, .0092]) {
        paintClothStitches(x, drawing, polylinePath([[item4, 0], [item4, y.h - item4], [y.w - item4, y.h - item4], [y.w - item4, 0]]), value4);
      }
      for (const [item5, item6, item7, item8, fill] of [[name, .4, .25, .8, palette.accent], [number, .72, .2, .5, palette.base]]) {
        paintAthleteNumber(x, item5, value5 / 2, y.h * item6, y.h * item7, value5 * item8, {
          fill
        });
        paintAthleteNumber(drawing, item5, value5 / 2, y.h * item6, y.h * item7, value5 * item8, {
          fill: reliefColor(.9)
        });
      }
    }
  });
  for (const item of [1, -1]) {
    buildStud(outfit, layer, mixBodyValue(items[0], items[1], .94), item * value * .94, .0042 * scale, goldStud, .0044 * height);
  }
}
function buildOverallStraps(outfit, layer, color, level, width) {
  const {
    g: mesh,
    b: body
  } = outfit;
  const height = body.h;
  const callback = body.y;
  const ratio = height / 1.93;
  const value = .0128 * height;
  const value2 = .0021 * height;
  const value3 = outfit.n(13, 8);
  const value4 = callback(.715);
  const apply = value16 => layer.cling(value16);
  const callback2 = superellipseProfile(value, value2, 5);
  for (const item of [1, -1]) {
    const items = [];
    const items2 = [];
    for (let index = 0; index <= value3; index++) {
      const ratio2 = index / value3;
      const value5 = mixBodyValue(.24, Math.PI + .62, ratio2);
      const value6 = item * (mixBodyValue(.05, .03, smoothBodyStep(.5, 1, ratio2)) + .029 * smoothBodyFalloff(ratio2, .38, .26)) * height;
      const sine = Math.sin(value5);
      const cosine = Math.cos(value5);
      let result = .24 * height;
      for (let index2 = 0; index2 < 10; index2++) {
        result -= (body.drape(value6, value4 + sine * result, cosine * result) - width) * .9;
      }
      items.push([value6, value4 + sine * result, cosine * result]);
      items2.push([0, sine, cosine]);
    }
    const value7 = polylineLength(items);
    const value8 = pocketContrast(color);
    outfit.dye(color, 0, .3, .8, fabricIndex.denim);
    const rect = outfit.atlas.rect(value7, value * 2, 760, (x, y, z) => {
      fillAtlasPatch(x, y, color);
      for (const item5 of [.0045, y.h - .0045]) {
        paintClothStitches(x, z, polylinePath([[0, item5], [y.w, item5]]), value8);
      }
      const value16 = y.w - .052 * ratio;
      const value17 = y.w - .012 * ratio;
      const value18 = .008;
      const value19 = y.h - .008;
      paintClothStitches(x, z, polylinePath([[value16, value18], [value17, value19], [value17, value18], [value16, value19], [value16, value18], [value17, value18]]), value8);
      paintClothStitches(x, z, polylinePath([[value16, value19], [value17, value19]]), value8);
    });
    apply(sweepProfile(mesh, items, items2, outfit.n(5, 6), (x, y, z) => callback2(y, z), {
      skin: {
        rect,
        uv: (x, y, z) => {
          z[0] = x * value7;
          z[1] = value + Math.cos(y * trimFullTurn) * value;
        }
      }
    }));
    dyeFastener(outfit, silverStud);
    const maxValue = Math.max(1, Math.round(value3 * .13));
    const value9 = normalizePoint(addScaledPoint(items[maxValue + 1], items[maxValue - 1], -1));
    const items3 = [1, 0, 0];
    const value10 = items2[maxValue];
    const apply2 = (first, second) => addScaledPoint(addScaledPoint(addScaledPoint(items[maxValue], items3, first * (value + .003 * ratio)), value9, second * .0115 * ratio), value10, value2 + .0012 * ratio);
    outfit.cord([apply2(-1, -1), apply2(1, -1), apply2(1, 1), apply2(-1, 1)], .0026 * ratio, .0022 * ratio, outfit.n(3, 4), apply, {
      closed: true
    });
    const value11 = items[0][0];
    const value12 = level - .02;
    const value13 = sampleGarmentFrame(layer, value12, angleForWidth(layer, value12, value11));
    const item2 = items[0];
    const value14 = value + .002 * ratio;
    const apply3 = (first, second) => addScaledPoint(addScaledPoint(addScaledPoint(value13.P, value13.N, .0075 * ratio), value13.X, first * ratio), value13.Y, second * ratio);
    const value15 = sampleCatmullRom([[item2[0] - value14, item2[1] + .004 * ratio, item2[2] + value2 + .003 * ratio], [item2[0] + value14, item2[1] + .004 * ratio, item2[2] + value2 + .003 * ratio], apply3(.0125, .012), apply3(.0105, -.005), apply3(0, -.0125), apply3(-.0105, -.005), apply3(-.0125, .012)], outfit.n(10, 9), true);
    outfit.cord(value15, .0023 * ratio, .0023 * ratio, outfit.n(3, 4), apply, {
      closed: true,
      up: value13.N
    });
    buildStud(outfit, layer, value12, angleForWidth(layer, value12, value11), .0092 * ratio, goldStud, .007 * ratio);
  }
  for (const item3 of [1, -1]) {
    for (const item4 of [.567, .545]) {
      buildStud(outfit, layer, torsoLevel(item4), item3 * 1.32, .0076 * ratio, goldStud, .002);
    }
  }
}

export { buildJacketCollar, buildJacketZip, buildOverallBib, buildOverallStraps, buildStudRows, buildVestPocket, goldStud, paintChestBand, silverStud }
