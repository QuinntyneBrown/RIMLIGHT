// Drape the hood and front pocket over the outer layer. See issues 075.

import { mixBodyValue, smoothBodyFalloff, smoothBodyStep } from './fields.js'
import { twoBoneSampler } from './weights.js'
import { athleteBoneIndex } from './skeleton.js'
import { foldStyles, torsoLevel } from './fabric.js'
import { addScaledPoint, normalizePoint } from './vectors.js'
import { GarmentFoldField, applyGarmentFolds, makeFoldLayout, paintFoldShadows } from './folds.js'
import { colorBrightness, fillAtlasPatch, shadeColor } from './atlas.js'
import { paintGarmentSeam } from './lettering.js'
import { paintClothStitches, polylinePath, quadraticPath, reliefColor } from './seams.js'
import { fabricIndex } from './weave.js'
import { sampleCatmullRom } from './head.js'

const hoodHalfTurn = Math.PI;
const hoodFullTurn = hoodHalfTurn * 2;
function buildHood(outfit, layer, palette, lace) {
  const {
    b: body,
    g: mesh
  } = outfit;
  const height = body.h;
  const callback = body.y;
  const value = mixBodyValue(.92, 1.12, body.spec.bulk);
  const value2 = Math.round(outfit.n(28, 16) / 2) * 2;
  const value3 = outfit.n(5, 4);
  const value4 = 5 + value3;
  const length = value2 + 1;
  const value5 = twoBoneSampler(athleteBoneIndex.chest, athleteBoneIndex.neck, (first, second) => .35 * smoothBodyStep(callback(.82), callback(.86), second));
  const apply = value15 => mesh.weigh(value15, value5);
  const float64Array = new Float64Array(3);
  const float64Array2 = new Float64Array(3);
  const iterator = outfit.dice();
  const apply2 = value15 => smoothBodyStep(.85, 2.5, hoodHalfTurn - Math.abs(hoodHalfTurn - value15));
  const apply3 = value15 => hoodHalfTurn - Math.abs(hoodHalfTurn - value15);
  const apply4 = value15 => {
    const value16 = apply3(value15);
    return mixBodyValue(mixBodyValue(.798, .842, smoothBodyStep(0, 1.5, value16)), .83, smoothBodyStep(1.5, hoodHalfTurn, value16));
  };
  const apply5 = value15 => body.neckR + mixBodyValue(.0165, .043 * value, apply2(value15)) * height;
  const apply6 = value15 => {
    const value16 = apply2(value15);
    const sine = Math.sin(value15);
    const cosine = Math.cos(value15);
    const value17 = mixBodyValue(.012, -.012, value16) * height;
    const value18 = callback(apply4(value15));
    const value19 = apply5(value15);
    const apply10 = (first, second) => [sine * first * mixBodyValue(1.1, 1.18, value16), second, cosine * first + value17];
    const value20 = hoodHalfTurn - apply3(value15);
    layer.at(mixBodyValue(torsoLevel(.704), .79, smoothBodyStep(0, 1.45, value20) ** .85), value15, float64Array);
    const items2 = [float64Array[0], float64Array[1], float64Array[2]];
    const value21 = normalizePoint([items2[0], .012 * height, items2[2] - value17]);
    const value22 = mixBodyValue(.012, .05 * value, value16) * height;
    const value23 = apply10(value19 + .0115 * height, value18 - .017 * height);
    const value24 = addScaledPoint(value23, [sine * .013 * height, -mixBodyValue(.004, .03, value16) * height, cosine * .013 * height]);
    const value25 = addScaledPoint(addScaledPoint(items2, value21, value22), [0, mixBodyValue(.004, -.014, value16) * height, 0]);
    const items3 = [apply10(mixBodyValue(value19 - .006 * height, body.neckR + .002 * height, value16), value18 - mixBodyValue(.036, .034, value16) * height), apply10(value19 - .0085 * height, value18 - .008 * height), apply10(value19 - .005 * height, value18 + .0022 * height), apply10(value19 + .0055 * height, value18 + .0028 * height), apply10(value19 + .0108 * height, value18 - .006 * height)];
    for (let index2 = 0; index2 <= value3; index2++) {
      const ratio = index2 / value3;
      const value26 = 1 - ratio;
      items3.push([0, 1, 2].map(item3 => value23[item3] * value26 * value26 * value26 + 3 * value24[item3] * value26 * value26 * ratio + 3 * value25[item3] * value26 * ratio * ratio + items2[item3] * ratio * ratio * ratio));
    }
    return items3;
  };
  const value6 = Array.from({
    length
  }, (first, second) => apply6(second / value2 * hoodFullTurn));
  const value7 = value6[value2 >> 1];
  const items = [0];
  for (let index = 1; index <= value4; index++) {
    items.push(items[index - 1] + Math.hypot(...addScaledPoint(value7[index], value7[index - 1], -1)));
  }
  const value8 = .44 * height;
  const item = items[value4];
  const apply7 = (first, second) => [first / hoodFullTurn * value8, item - mixBodyValue(items[5], item, second)];
  const {
    folds,
    draw
  } = makeFoldLayout(apply7, {
    ...foldStyles.fleece,
    wide: .03
  }, iterator, height / 1.93);
  for (const item2 of [1, -1]) {
    const apply8 = value15 => item2 > 0 ? value15 : hoodFullTurn - value15;
    const value9 = item2 > 0 ? 1 : .75;
    draw([apply8(.7), .2], [apply8(2.62), .5], {
      w: [.7, 1],
      h: .8 * value9,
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
      h: .55 * value9,
      drop: [item2, 0],
      top: .7,
      line: .6
    });
  }
  draw([hoodHalfTurn - .75, .16], [hoodHalfTurn + .65, .2], {
    w: [.8, .8],
    h: .7,
    bow: .12,
    top: .5,
    line: .7
  });
  const garmentFoldField = new GarmentFoldField(folds, value8, .9 * Math.max(value8 / value2, item / value4));
  const value10 = shadeColor(palette.trim, .8);
  shadeColor(palette.base, colorBrightness(palette.base) > .5 ? .74 : 1.35);
  const value11 = outfit.atlas.rect(value8, item, 620, (drawing, y, z) => {
    fillAtlasPatch(drawing, y, palette.base);
    drawing.fillStyle = value10;
    drawing.fillRect(-.01, -.01, y.w + .02, items[2] + .01);
    paintGarmentSeam(drawing, z, polylinePath([[-.01, items[5]], [y.w + .01, items[5]]]), palette.base, [polylinePath([[-.01, items[5] - .005], [y.w + .01, items[5] - .005]])]);
    paintGarmentSeam(drawing, z, polylinePath([[y.w / 2, items[2]], [y.w / 2, y.h]]), palette.base, [-1, 1].map(item3 => polylinePath([[y.w / 2 + item3 * .006, items[2]], [y.w / 2 + item3 * .006, y.h]])));
    paintFoldShadows(drawing, z, y, folds);
  });
  outfit.dye(palette.base, 0, .3, 1, fabricIndex.fleece);
  const value12 = mesh.grid(value4, value2, (x, y, z) => {
    const value15 = value6[y][x];
    z[0] = value15[0];
    z[1] = value15[1];
    z[2] = value15[2];
  }, true);
  mesh.gridNormals(value12, value4, value2, true, true);
  const apply9 = (first, second) => {
    second[0] = first % length / value2 * value8;
    second[1] = item - items[Math.floor(first / length)];
  };
  mesh.map(value12, value11, (item3, index2, item4, item5, item6) => apply9(item3 - value12.v0, item6));
  mesh.tint(value12, (x, y, z, w) => {
    const value15 = w - value12.v0;
    const value16 = apply2(value15 % length / value2 * hoodFullTurn);
    return [mixBodyValue(.62, .34, value16), mixBodyValue(.8, .62, value16), .92][Math.floor(value15 / length)] ?? 1;
  });
  applyGarmentFolds(mesh, value12, value4, value2, value8, garmentFoldField, apply9, value15 => smoothBodyStep(3.4, 5.4, Math.floor(value15 / length)) * smoothBodyStep(0, .5, apply3(value15 % length / value2 * hoodFullTurn)));
  mesh.tint(value12, (x, y, z, w) => mixBodyValue(.72, 1, smoothBodyStep(-.75, .05, mesh.nrm[w * 3 + 1])) * mixBodyValue(.9, 1, smoothBodyStep(callback(.7), callback(.76), y)));
  mesh.each(value12, value15 => {
    const value16 = value15 - value12.v0;
    if (value16 >= 4 * length) {
      mesh.ink[value15] *= smoothBodyStep(.86, .99, apply2(value16 % length / value2 * hoodFullTurn));
    }
  });
  apply(value12);
  const value13 = outfit.skel.add("hood", athleteBoneIndex.chest, [0, callback(.78), value7[5][2]]);
  outfit.springs.mass(value13, {
    stiff: 250,
    damp: 4.6,
    most: .034
  });
  outfit.share(mesh, value12, value13, value15 => smoothBodyStep(-.03 * height, -.085 * height, mesh.pos[value15 * 3 + 2]) * mixBodyValue(1, .35, smoothBodyStep(callback(.8), callback(.84), mesh.pos[value15 * 3 + 1])));
  const float64Array3 = new Float64Array(3);
  const value14 = [.739, .731].sort(() => iterator.next() - .5);
  [1, -1].forEach((item3, index2) => {
    const value15 = apply6(item3 > 0 ? .34 : hoodFullTurn - .34)[4];
    const up = normalizePoint([Math.sin(.34) * item3, .15, Math.cos(.34)]);
    outfit.dye("#d9dde2", .85, .85, .6, fabricIndex.metal);
    const value16 = addScaledPoint(value15, up, .0012 * height);
    const items2 = [Math.cos(.34), 0, -Math.sin(.34) * item3];
    apply(mesh.sweep(Array.from({
      length: 8
    }, (first, second) => {
      const value24 = second / 8 * hoodFullTurn;
      return addScaledPoint(addScaledPoint(value16, items2, Math.cos(value24) * .0034 * height), [0, 1, 0], Math.sin(value24) * .0034 * height);
    }), () => [.0011 * height, .0011 * height], 5, {
      closed: true,
      up
    }));
    const items3 = [value15, addScaledPoint(addScaledPoint(value15, up, .0075 * height), [0, -.003 * height, 0])];
    const value17 = value14[index2];
    for (let index3 = 1; index3 <= 4; index3++) {
      const ratio = index3 / 4;
      const value18 = item3 * (mixBodyValue(.25, .2, ratio) + .035 * Math.sin(ratio * 5 + index2 * 2.4));
      layer.at(torsoLevel(mixBodyValue(.768, value17, ratio)), value18, float64Array3);
      layer.at(torsoLevel(mixBodyValue(.768, value17, ratio)), value18 + .05, float64Array2);
      const value19 = normalizePoint([float64Array3[0], 0, float64Array3[2]]);
      items3.push([float64Array3[0] + value19[0] * .0055 * height, float64Array3[1], float64Array3[2] + value19[2] * .0055 * height]);
    }
    outfit.dye(palette.trim, .05, .3, .8, fabricIndex.knit);
    const values = sampleCatmullRom(items3, outfit.n(8, 6));
    const value20 = values.length - 1;
    const value21 = outfit.skel.add("cord", athleteBoneIndex.chest, values[1]);
    const items4 = [outfit.cord(values, .0028 * height, .0028 * height, outfit.n(3, 5), apply, {
      round: true
    })];
    const value22 = values[value20];
    const value23 = normalizePoint(addScaledPoint(value22, values[value20 - 1], -1));
    if (lace === "knot") {
      items4.push(outfit.cord([addScaledPoint(value22, value23, -.004 * height), value22, addScaledPoint(value22, value23, .004 * height)], .0056 * height, .0054 * height, 7, apply, {
        round: true
      }));
      items4.push(outfit.cord([addScaledPoint(value22, value23, .006 * height), addScaledPoint(value22, value23, .017 * height)], .0034 * height, .0034 * height, 5, apply));
    } else {
      outfit.dye("#d9dde2", .85, .85, .8, fabricIndex.metal);
      items4.push(outfit.cord([addScaledPoint(value22, value23, -.002 * height), addScaledPoint(value22, value23, .015 * height)], .0034 * height, .0034 * height, 7, apply, {
        round: true
      }));
    }
    outfit.springs.add([value21], addScaledPoint(value22, value23, .014 * height), {
      stiff: 95,
      drag: 1.9,
      air: .9,
      radius: .004 * height,
      limit: 1.3,
      wall: [0, 0, 1]
    });
    for (const item4 of items4) {
      outfit.share(mesh, item4, value21, value24 => smoothBodyStep(values[1][1], values[1][1] - .025 * height, mesh.pos[value24 * 3 + 1]));
    }
  });
  outfit.dye(palette.base, 0, .3, 1, fabricIndex.fleece);
}
function buildKangarooPocket(outfit, layer, palette) {
  const {
    g: mesh,
    b: body
  } = outfit;
  const height = body.h;
  const scale = height / 1.93;
  const value = outfit.n(6, 4);
  const value2 = outfit.n(13, 8);
  const value3 = value2 + 1;
  const value4 = torsoLevel(.499);
  const value5 = torsoLevel(.588);
  const value6 = .96;
  const value7 = outfit.dice();
  const value8 = Math.abs(layer.u(value6) - layer.u(-value6));
  const value9 = layer.v(value5) - layer.v(value4);
  const float64Array = new Float64Array(3);
  const float64Array2 = new Float64Array(3);
  const float64Array3 = new Float64Array(3);
  const apply = value14 => 1 - .44 * smoothBodyStep(.22, .98, value14);
  const apply2 = (first, second) => [(.5 + first / 2) * value8, second * value9];
  const {
    folds,
    draw
  } = makeFoldLayout(apply2, {
    ...foldStyles.fleece,
    wide: .022,
    high: .0075
  }, value7, scale);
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
  const garmentFoldField = new GarmentFoldField(folds, 0, .9 * Math.max(value8 / value2, value9 / value));
  const value10 = shadeColor(palette.base, colorBrightness(palette.base) > .5 ? .72 : 1.35);
  outfit.dye(palette.base, 0, .3, 1, fabricIndex.fleece);
  const value11 = outfit.atlas.rect(value8, value9, 640, (drawing, y, drawing2) => {
    fillAtlasPatch(drawing, y, shadeColor(palette.base, .97));
    const apply4 = (first, second) => quadraticPath(Array.from({
      length: 9
    }, (first2, second2) => {
      const value16 = mixBodyValue(.2, 1.03, second2 / 8);
      return [y.w * (.5 + first * apply(value16) / 2) - first * second, y.h * (1 - value16)];
    }));
    for (const item2 of [1, -1]) {
      drawing.strokeStyle = palette.trim;
      drawing.lineWidth = .034;
      drawing.beginPath();
      apply4(item2, 0)(drawing);
      drawing.stroke();
      paintGarmentSeam(drawing, drawing2, apply4(item2, .018), palette.base, [apply4(item2, .0225)]);
      for (const item3 of [.004, .0085]) {
        paintClothStitches(drawing, drawing2, polylinePath([[y.w / 2 + item2 * (y.w / 2 - item3), y.h * .82], [y.w / 2 + item2 * (y.w / 2 - item3), y.h]]), value10);
      }
    }
    for (const item4 of [.004, .0085, y.h - .004, y.h - .0085]) {
      paintClothStitches(drawing, drawing2, polylinePath([[0, item4], [y.w, item4]]), value10);
    }
    paintFoldShadows(drawing, drawing2, y, folds);
    for (const item5 of [1, -1]) {
      for (const [item6, item7] of [[.955, .012], [.235, .012]]) {
        const value14 = y.w * (.5 + item5 * apply(item6) / 2) - item5 * item7;
        const value15 = y.h * (1 - item6);
        drawing.fillStyle = palette.trim;
        drawing.fillRect(value14 - .0075, value15 - .0022, .015, .0044);
        drawing2.fillStyle = reliefColor(1);
        drawing2.fillRect(value14 - .0075, value15 - .0022, .015, .0044);
      }
    }
  });
  const value12 = mesh.grid(value, value2, (x, y, z) => {
    const ratio = x / value;
    const value14 = y / value2 * 2 - 1;
    const value15 = mixBodyValue(value4, value5, ratio);
    const value16 = value14 * value6;
    layer.at(value15, value16, float64Array);
    layer.at(value15, value16 + .02, float64Array2);
    layer.at(value15 + .01, value16, float64Array3);
    const value17 = normalizePoint([(float64Array2[1] - float64Array[1]) * (float64Array3[2] - float64Array[2]) - (float64Array2[2] - float64Array[2]) * (float64Array3[1] - float64Array[1]), (float64Array2[2] - float64Array[2]) * (float64Array3[0] - float64Array[0]) - (float64Array2[0] - float64Array[0]) * (float64Array3[2] - float64Array[2]), (float64Array2[0] - float64Array[0]) * (float64Array3[1] - float64Array[1]) - (float64Array2[1] - float64Array[1]) * (float64Array3[0] - float64Array[0])]);
    const value18 = apply(ratio) - Math.abs(value14);
    const value19 = smoothBodyFalloff(value18, 0, .2) * smoothBodyStep(.2, .42, ratio) * smoothBodyStep(1.02, .86, ratio);
    const value20 = height * (.0028 + .006 * Math.sin(hoodHalfTurn * ratio) * Math.cos(value14 * hoodHalfTurn / 2) + .0085 * value19);
    for (let index = 0; index < 3; index++) {
      z[index] = float64Array[index] + value17[index] * value20;
    }
  });
  mesh.gridNormals(value12, value, value2, false);
  const apply3 = (first, second) => {
    second[0] = first % value3 / value2 * value8;
    second[1] = Math.floor(first / value3) / value * value9;
  };
  mesh.map(value12, value11, (item2, index, item3, item4, item5) => apply3(item2 - value12.v0, item5));
  applyGarmentFolds(mesh, value12, value, value2, 0, garmentFoldField, apply3, value14 => {
    const ratio = Math.floor(value14 / value3) / value;
    return smoothBodyStep(0, .14, ratio) * smoothBodyStep(1, .9, ratio);
  });
  const value13 = mesh.clip(value12, (x, y, z, w) => {
    const value14 = w - value12.v0;
    return Math.abs(value14 % value3 / value2 * 2 - 1) - apply(Math.floor(value14 / value3) / value);
  });
  mesh.rim(value13, .004 * height, .03, .55);
  mesh.end(value12);
  layer.cling(value12);
}

export { buildHood, buildKangarooPocket }
