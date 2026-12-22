// Blade profile, woven texture and lower leg attachment. See issues 077.

import { colorBrightness, fillAtlasPatch, shadeColor } from './atlas.js'
import { blurReliefFill, polylinePath, reliefColor } from './seams.js'
import { clampBodyValue, mixBodyValue, smoothBodyFalloff, smoothBodyStep } from './fields.js'
import { singleBoneSampler } from './weights.js'
import { athleteBoneIndex, helperBoneIndex } from './skeleton.js'
import { fabricIndex } from './weave.js'
import { buildLegWrap } from './trousers.js'
import { crewCrestPath } from './trim.js'
import { bindSpacePoint } from './clothing.js'
import { sampleCatmullRom } from './head.js'

const bladeFullTurn = Math.PI * 2;
const bladeWeaveColor = "#33323e";
const bladeDarkTrim = "#1c1a25";
const bladeStartDistance = outfit => outfit.b.d.thigh + .034 * outfit.b.h;
function paintBladeWeave(ctx, reliefCtx, x, y, width, height, spacing = .0055) {
  ctx.fillStyle = bladeWeaveColor;
  ctx.fillRect(x, y, width, height);
  const value = shadeColor(bladeWeaveColor, 1.38);
  const value2 = shadeColor(bladeWeaveColor, 1.16);
  for (let index = 0, index2 = y; index2 < y + height; index2 += spacing * .5, index++) {
    for (let index3 = -1, index4 = x + index * .5 % 2 * spacing; index4 < x + width; index4 += spacing * 2, index3++) {
      ctx.fillStyle = (index3 + index) % 3 ? value : value2;
      ctx.beginPath();
      ctx.moveTo(index4, index2);
      ctx.lineTo(index4 + spacing, index2);
      ctx.lineTo(index4 + spacing * 1.3, index2 + spacing * .42);
      ctx.lineTo(index4 + spacing * .3, index2 + spacing * .42);
      ctx.fill();
    }
  }
  reliefCtx.fillStyle = reliefColor(0);
  reliefCtx.fillRect(x, y, width, height);
}
function strokeBladePanel(ctx, reliefCtx, path, fill, stroke) {
  for (const [item, item2, item3] of [[ctx, fill, stroke], [reliefCtx, reliefColor(.6), reliefColor(.6)]]) {
    item.fillStyle = item2;
    item.strokeStyle = item3;
    item.lineWidth = .002;
    item.lineJoin = "round";
    item.beginPath();
    path(item);
    item.fill();
    item.stroke();
  }
}
const bladeProfile = [[1, -.5, 1, -.3, 0], [1, .5, 1, .3, .07], [.88, 1, .15, 1, .09], [0, 1, 0, 1, .29], [-.88, 1, -.15, 1, .49], [-1, .5, -1, .3, .51], [-1, -.5, -1, -.3, .58], [-.88, -1, -.15, -1, .6], [0, -1, 0, -1, .79], [.88, -1, .15, -1, .98], [1, -.5, 1, -.3, 1]];
const bladeFirstMark = [.08, .42];
const bladeSecondMark = [.58, .42];
function sweepBlade(outfit, section) {
  const {
    g: mesh
  } = outfit;
  const segments = section.path.length - 1;
  const columns = bladeProfile.length - 1;
  const distances = [0];
  for (let index = 1; index <= segments; index++) {
    distances.push(distances[index - 1] + Math.hypot(section.path[index][1] - section.path[index - 1][1], section.path[index][2] - section.path[index - 1][2]));
  }
  const distance = distances[segments];
  const items = [];
  const value = outfit.atlas.rect(section.W, distance, section.dens, section.paint);
  const value2 = segments + 4;
  const value3 = mesh.grid(value2, columns, (x, y, z) => {
    const value4 = x < 2 ? -1 : x > segments + 2 ? 1 : 0;
    const value5 = x % value2 ? value4 ? .6 : 1 : 0;
    const value6 = segments - clampBodyValue(x - 2, 0, segments);
    const ratio = value6 / segments;
    const value7 = section.path[Math.max(0, value6 - 1)];
    const value8 = section.path[Math.min(segments, value6 + 1)];
    const distance2 = Math.hypot(value8[1] - value7[1], value8[2] - value7[2]);
    const ratio2 = (value8[1] - value7[1]) / distance2;
    const ratio3 = (value8[2] - value7[2]) / distance2;
    const [value9, value10, value11, value12] = bladeProfile[y];
    const value13 = section.w(ratio) * value5;
    const value14 = value10 > 0 ? 1 : 1 - (section.cut?.(value6) ?? 0);
    const value15 = section.th(ratio) * value5;
    const value16 = (section.off?.(ratio, value6) ?? 0) + value10 * value15 * value14;
    const value17 = -value4 * section.th(ratio) * .5;
    const value18 = section.path[value6];
    z[0] = value18[0] + value9 * value13;
    z[1] = value18[1] + ratio3 * value16 + ratio2 * value17;
    z[2] = value18[2] - ratio2 * value16 + ratio3 * value17;
    const value19 = value5 ? 1 : 0;
    const ratio4 = 1 / Math.hypot(value11 * value19, value12 * value19, value4);
    items.push(value11 * value19 * ratio4, (ratio3 * value12 * value19 - ratio2 * value4) * ratio4, (-ratio2 * value12 * value19 - ratio3 * value4) * ratio4);
  }, true);
  mesh.nrm.set(items, value3.v0 * 3);
  mesh.map(value3, value, (item, index2, item2, item3, item4) => {
    const value4 = item - value3.v0;
    const rounded = Math.floor(value4 / (columns + 1));
    item4[0] = section.W * clampBodyValue(bladeProfile[value4 % (columns + 1)][4], .004, .996);
    item4[1] = clampBodyValue(distance - distances[segments - clampBodyValue(rounded - 2, 0, segments)], .001, distance - .001);
  });
  mesh.each(value3, value4 => section.bend((segments - clampBodyValue(Math.floor((value4 - value3.v0) / (columns + 1)) - 2, 0, segments)) / segments, value4));
  return value3;
}
function buildRunningBlade(outfit, blade) {
  const {
    b: body,
    g: mesh,
    skel,
    atlas
  } = outfit;
  const value = body.h;
  const value2 = body.d;
  const thigh = value2.thigh;
  const shin = value2.shin;
  const ratio = .01 * value / 1.9;
  const value3 = blade.color2 ?? "#e8b93c";
  const value4 = colorBrightness(value3) > .45 ? bladeDarkTrim : "#f4efe6";
  const value5 = singleBoneSampler(athleteBoneIndex.shinL);
  const options2 = {
    ...mesh.pen
  };
  const value6 = thigh + .03 * value;
  const value7 = thigh + shin * .47;
  const apply = (first, second) => {
    let result = .03 * value;
    for (let index2 = 0; index2 < 8; index2++) {
      result -= body.leg(first * result, -(value6 + .012 * value), second * result) * .9;
    }
    return result + .0085 * value;
  };
  const value8 = apply(0, 1);
  const value9 = apply(0, -1);
  const ratio2 = (value8 - value9) / 2;
  const ratio3 = (apply(1, 0) + apply(-1, 0)) / 2;
  const ratio4 = (value8 + value9) / 2;
  const apply2 = value33 => {
    mesh.weigh(value33, value5);
    mesh.move(value33, skel.bind[athleteBoneIndex.thighL]);
    outfit.flip(value33);
  };
  outfit.dye("#34303f", .02, .3, .9, fabricIndex.rib);
  buildLegWrap(outfit, {
    from: thigh - .012 * value,
    to: value6 + .026 * value,
    side: -1,
    rows: 4,
    ease: value33 => (.0024 + .0016 * smoothBodyFalloff(value33, thigh - .006 * value, .005 * value)) * value,
    thick: .004
  });
  const apply3 = (x, y, z, w) => {
    const cosine = Math.cos(y);
    const sine = Math.sin(y);
    const value33 = thigh + value * (.026 - .026 * sine * sine + .026 * smoothBodyStep(-.35, -1, cosine));
    const value34 = mixBodyValue(value33, value7, x);
    const ratio6 = (value34 - value6) / (value7 - value6);
    const value35 = (mixBodyValue(1.03, .55, smoothBodyStep(.02, .95, ratio6)) + .05 * smoothBodyFalloff(ratio6, .3, .2)) * Math.sqrt(Math.max(0, 1 - clampBodyValue((x - .8) / .2, 0, 1) ** 2.4)) * (1 + .03 * smoothBodyStep(.1, 0, x));
    const value36 = sine * (ratio3 * value35 + z);
    const value37 = cosine * (ratio4 * value35 + z) + .09 * ratio4 * value35 * Math.max(0, cosine) ** 5 * smoothBodyStep(0, .25, ratio6);
    w[0] = value36;
    w[1] = -value34;
    w[2] = ratio2 * (1 - ratio6) - .004 * value + Math.max(value37, -(ratio4 * value35 * mixBodyValue(1, .84, smoothBodyStep(.1, .35, ratio6)) + z));
  };
  outfit.dye(blade.color, .3, .6, 1, fabricIndex.plain);
  const value10 = outfit.n(6, 5);
  const value11 = outfit.n(13, 10);
  const value12 = .32;
  const value13 = .22;
  const value14 = Array.from({
    length: value10 + 1
  }, (first, second) => 1 - (second / value10) ** .8);
  const float64Array = new Float64Array(3);
  const value15 = mesh.grid(value10, value11, (x, y, z) => apply3(value14[x], y / value11 * bladeFullTurn - Math.PI, 0, z));
  mesh.gridNormals(value15, value10, value11, true);
  mesh.each(value15, value33 => {
    if (value33 - value15.v0 <= value11) {
      mesh.nrm[value33 * 3] = mesh.nrm[value33 * 3 + 2] = 0;
      mesh.nrm[value33 * 3 + 1] = -1;
    }
  });
  mesh.map(value15, atlas.rect(value12, value13, 560, (drawing, y, z) => {
    fillAtlasPatch(drawing, y, blade.color);
    const items3 = [[-.01, .15], [.04, .15], [.07, .115], [.115, .115], [.14, .085], [.18, .085], [.205, .115], [.25, .115], [.28, .15], [.33, .15]];
    drawing.save();
    drawing.beginPath();
    polylinePath([...items3, [.33, .24], [-.01, .24]], true)(drawing);
    drawing.clip();
    paintBladeWeave(drawing, z, -.01, .07, value12 + .02, .16, .0055);
    drawing.restore();
    blurReliefFill(z, y, polylinePath([...items3, [.33, .24], [-.01, .24]], true), -.7);
    for (const [item4, item5, item6] of [[-.0045, .0075, value3], [.0012, .0022, shadeColor(bladeWeaveColor, .4)], [-.0095, .0018, shadeColor(blade.color, .5)]]) {
      drawing.strokeStyle = item6;
      drawing.lineWidth = item5;
      drawing.lineJoin = "miter";
      drawing.beginPath();
      polylinePath(items3.map(([item11, item12]) => [item11, item12 + item4]))(drawing);
      drawing.stroke();
    }
    for (const [item7, item8] of [[drawing, shadeColor(blade.color, .62)], [z, reliefColor(-1)]]) {
      item7.fillStyle = item8;
      item7.fillRect(-.01, .021, value12 + .02, .0024);
    }
    for (let index2 = 0; index2 < 9; index2++) {
      for (const [item9, item10] of [[drawing, shadeColor(blade.color, .5)], [z, reliefColor(1.6)]]) {
        item9.fillStyle = item10;
        item9.beginPath();
        item9.arc((index2 + .5) / 9 * value12, .012, .0026, 0, 7);
        item9.fill();
      }
    }
    const callback = crewCrestPath("third-rail", .24, .083, .017);
    drawing.fillStyle = value4;
    drawing.beginPath();
    callback(drawing);
    drawing.fill("evenodd");
    blurReliefFill(z, y, callback, .8);
    drawing.fillStyle = shadeColor(blade.color, .7);
    drawing.fillRect(.062, .074, .038, .016);
    drawing.fillStyle = shadeColor(blade.color, .4);
    for (let index3 = 0; index3 < 3; index3++) {
      drawing.fillRect(.066, .0772 + index3 * .0038, .03 - index3 * .007, .0014);
    }
  }), (item4, index2, item5, item6, item7) => {
    const value33 = item4 - value15.v0;
    const value34 = value14[Math.floor(value33 / (value11 + 1))];
    item7[0] = value33 % (value11 + 1) / value11 * value12;
    item7[1] = clampBodyValue(value13 - value34 * .2, .001, value13 - .001);
  });
  const value16 = mesh.rowEdges(value15, value11, value10, true);
  mesh.rim(value16, .55 * ratio, .03, .5);
  value15.v1 = mesh.nv;
  value15.i1 = mesh.ni;
  apply2(value15);
  outfit.dye(value3, .05, .4, .8, fabricIndex.rubber);
  const length = outfit.n(14, 10);
  apply2(mesh.sweep(Array.from({
    length
  }, (first, second) => {
    apply3(0, second / length * bladeFullTurn, -.2 * ratio, float64Array);
    return [float64Array[0], float64Array[1] + .12 * ratio, float64Array[2]];
  }), () => [.46 * ratio, .46 * ratio], outfit.n(2.6, 4), {
    closed: true
  }));
  outfit.dye("#3a3547", 0, .3, 1, fabricIndex.nylon);
  const value17 = outfit.n(12, 10);
  const items = [];
  const ups = [];
  const value18 = .36;
  for (let index = 0; index < value17; index++) {
    const value19 = index / value17 * bladeFullTurn;
    apply3(value18 + .05 * Math.cos(value19), value19, .2 * ratio, float64Array);
    items.push([float64Array[0], float64Array[1], float64Array[2]]);
    ups.push([Math.sin(value19), 0, Math.cos(value19)]);
  }
  apply2(mesh.sweep(items, () => [1.05 * ratio, .2 * ratio], 6, {
    ups,
    closed: true,
    sq: .5
  }));
  outfit.dye("#cfd6de", .6, .75, .8, fabricIndex.metal);
  const value20 = mesh.begin();
  const apply4 = (x, y, z) => {
    apply3(y, x, z, float64Array);
    return [float64Array[0], float64Array[1], float64Array[2]];
  };
  const value21 = .62;
  const value22 = value18 + .05 * Math.cos(value21);
  const value23 = apply4(value21 - .32, value22, .42 * ratio);
  const value24 = apply4(value21 + .3, value22, .42 * ratio);
  mesh.sweep([value23, apply4(value21, value22, .5 * ratio), value24], () => [1.3 * ratio, .24 * ratio], 8, {
    up: [Math.sin(value21), 0, Math.cos(value21)],
    sq: .8,
    round: "end"
  });
  outfit.dye(value3, .2, .6, .8, fabricIndex.plain);
  mesh.sweep([apply4(value21 - .24, value22, .85 * ratio), apply4(value21 + .24, value22, .85 * ratio)], () => [.62 * ratio, .24 * ratio], 8, {
    up: [Math.sin(value21), 0, Math.cos(value21)],
    sq: .6,
    round: true
  });
  outfit.dye(bladeDarkTrim, .15, .5, .8, fabricIndex.rubber);
  const apply5 = value33 => apply4(2.1, .62, value33);
  mesh.sweep([apply5(-.2 * ratio), apply5(.35 * ratio), apply5(.42 * ratio)], value33 => {
    const value34 = value33 > .99 ? .8 : 1;
    return [1.05 * ratio * value34, 1.05 * ratio * value34];
  }, outfit.n(5, 7));
  mesh.disc(apply5(.42 * ratio), [Math.sin(2.1), 0, Math.cos(2.1)], .85 * ratio, .85 * ratio, outfit.n(5, 7));
  outfit.dye(value3, .2, .6, .6, fabricIndex.plain);
  mesh.sweep([apply5(.4 * ratio), apply5(.75 * ratio)], () => [.42 * ratio, .42 * ratio], 6, {
    round: true
  });
  apply2(mesh.end(value20));
  const apply6 = (first, second) => bindSpacePoint(skel, athleteBoneIndex.thighL, 0, -(thigh + shin * first), second * value);
  const value25 = bindSpacePoint(skel, athleteBoneIndex.thighL, 0, -(thigh + shin));
  const value26 = value25[1] - value2.ankleH;
  const apply7 = (first, second) => [value25[0], value26 + first * value, second * value];
  const ratio5 = -(ratio4 * .92 + .004 * value) / value;
  const path = sampleCatmullRom([apply6(.15, ratio5 - .006), apply6(.3, ratio5 - .003), apply6(.45, ratio5 - .0045), apply6(.62, ratio5 - .013), apply6(.8, ratio5 - .021), apply7(.06, -.061), apply7(.025, -.045), apply7(.0135, -.012), apply7(.0122, .03), apply7(.0135, .068), apply7(.0225, .104)], outfit.n(26, 16));
  const apply8 = value33 => value * mixBodyValue(.0158, .0192, smoothBodyStep(.25, .95, value33));
  const th = value33 => value * (.0044 + .0016 * smoothBodyFalloff(value33, .58, .2) - .0014 * smoothBodyStep(.75, 1, value33));
  outfit.dye(bladeWeaveColor, .35, .62, 1, fabricIndex.plain);
  const paint = (drawing, y, z) => {
    const value33 = y.w;
    const value34 = y.h;
    const items3 = [bladeFirstMark, bladeSecondMark];
    fillAtlasPatch(drawing, y, bladeWeaveColor);
    for (const [item4, item5] of items3) {
      paintBladeWeave(drawing, z, item4 * value33, 0, item5 * value33, value34);
    }
    for (const item6 of [0, .5]) {
      for (let index2 = 0; index2 < 5; index2++) {
        drawing.fillStyle = index2 % 2 ? "#7a788e" : index2 === 2 ? value3 : "#1b1924";
        drawing.fillRect((item6 + .004 + index2 * .0148) * value33, 0, .0128 * value33, value34);
      }
    }
    for (const [item7, item8] of items3) {
      drawing.fillStyle = value3;
      for (const [item9, item10] of [[.4, .52], [.535, .59], [.605, .638], [.653, .67]]) {
        drawing.fillRect(item7 * value33, item9 * value34, item8 * value33, (item10 - item9) * value34);
      }
      for (const item11 of [.005, item8 - .017]) {
        drawing.fillRect((item7 + item11) * value33, .68 * value34, .012 * value33, value34);
      }
      for (let index3 = 0; index3 < 4; index3++) {
        const value35 = (.715 + index3 * .038) * value34;
        const value36 = .014 - index3 * .002;
        const value37 = (item7 + item8 / 2) * value33;
        const value38 = item8 * value33 * .34;
        drawing.beginPath();
        polylinePath([[value37 - value38, value35], [value37, value35 + .012], [value37 + value38, value35], [value37 + value38, value35 + value36], [value37, value35 + .012 + value36], [value37 - value38, value35 + value36]], true)(drawing);
        drawing.fill();
      }
    }
    const apply12 = (x, y2, z2, callback2) => drawing2 => {
      drawing2.save();
      drawing2.translate(x * value33, y2 * value34);
      drawing2.rotate(z2);
      callback2(drawing2);
      drawing2.restore();
    };
    for (const [item12, item13] of items3) {
      const callback = apply12(item12 + item13 / 2, .46, 0, crewCrestPath("third-rail", 0, 0, .0155));
      drawing.fillStyle = value4;
      drawing.beginPath();
      callback(drawing);
      drawing.fill("evenodd");
    }
    strokeBladePanel(drawing, z, apply12(.23, .3, -.24, value43 => value43.rect(-.014, -.0085, .028, .017)), "#e2452f", "#f4efe6");
    strokeBladePanel(drawing, z, apply12(.36, .35, .1, value43 => {
      value43.moveTo(.0105, 0);
      value43.arc(0, 0, .0105, 0, 7);
    }), "#2aa7b8", "#f4efe6");
    strokeBladePanel(drawing, z, apply12(.72, .345, .3, value43 => value43.rect(-.011, -.0075, .022, .015)), "#f4efe6", value3);
    drawing.save();
    drawing.translate(.23 * value33, .3 * value34);
    drawing.rotate(-.24);
    drawing.fillStyle = "#f4efe6";
    for (let index4 = 0; index4 < 3; index4++) {
      drawing.fillRect(-.0085 + index4 * .0066, -.0035, .0038, .007);
    }
    drawing.restore();
    for (let index5 = 0; index5 < 30; index5++) {
      const value39 = (index5 % 2 ? outfit.rnd.range(.1, .48) : outfit.rnd.range(.6, .98)) * value33;
      const value40 = mixBodyValue(.62, .95, outfit.rnd.next() ** .7) * value34;
      const value41 = outfit.rnd.range(.003, .012);
      const value42 = outfit.rnd.range(-.5, .5);
      drawing.strokeStyle = `rgba(214,212,226,${outfit.rnd.range(.25, .7)})`;
      drawing.lineWidth = outfit.rnd.range(4e-4, 9e-4);
      drawing.beginPath();
      drawing.moveTo(value39, value40);
      drawing.lineTo(value39 + value42 * value41, value40 + value41);
      drawing.stroke();
    }
  };
  const bend = (first, second) => {
    const value33 = smoothBodyStep(.2, .74, first);
    const value34 = second * 4;
    mesh.si[value34] = athleteBoneIndex.shinL;
    mesh.si[value34 + 1] = helperBoneIndex.sprL;
    mesh.si[value34 + 2] = mesh.si[value34 + 3] = 0;
    mesh.sw[value34] = 1 - value33;
    mesh.sw[value34 + 1] = value33;
    mesh.sw[value34 + 2] = mesh.sw[value34 + 3] = 0;
  };
  const value27 = sweepBlade(outfit, {
    path,
    w: apply8,
    th,
    W: .15,
    dens: 520,
    paint,
    bend
  });
  const rounded = Math.round(path.length * .66);
  const values = path.slice(rounded);
  const value28 = values[values.length - 1];
  const value29 = values[values.length - 2];
  const distance = Math.hypot(value28[1] - value29[1], value28[2] - value29[2]);
  const items2 = [value28[0], value28[1] + (value28[1] - value29[1]) / distance * .9 * ratio, value28[2] + (value28[2] - value29[2]) / distance * .9 * ratio];
  const length2 = values.length;
  const apply9 = value33 => Math.min(1, (rounded + value33 * length2) / (path.length - 1));
  outfit.dye(bladeDarkTrim, .02, .3, 1, fabricIndex.rubber);
  const apply10 = value33 => smoothBodyStep(.8, .9, value33);
  const th2 = value33 => mixBodyValue(.62 * ratio * mixBodyValue(.35, 1, smoothBodyStep(0, .16, value33)), th(1) + .62 * ratio, apply10(value33));
  const value30 = sweepBlade(outfit, {
    path: [...values, items2],
    w: value33 => apply8(apply9(value33)) + mixBodyValue(.12, .42, apply10(value33)) * ratio,
    th: th2,
    off: value33 => mixBodyValue(-(th(apply9(value33)) + th2(value33) - .06 * ratio), -.3 * ratio, apply10(value33)),
    cut: value33 => outfit.detail > 1 && value33 % 2 && value33 > 1 && value33 < length2 * .76 ? .55 : 0,
    W: .15,
    dens: 420,
    bend: (first, second) => bend(apply9(first), second),
    paint: (drawing, y, z) => {
      fillAtlasPatch(drawing, y, bladeDarkTrim);
      const value33 = y.h * .76;
      drawing.fillStyle = value3;
      drawing.fillRect(-.01, value33, y.w + .02, y.h);
      drawing.fillStyle = shadeColor(value3, .4);
      drawing.fillRect(-.01, value33 - .001, y.w + .02, .0022);
      for (let index2 = .008; index2 < y.h; index2 += .0125) {
        for (const [item4, item5] of [[drawing, index2 > value33 ? shadeColor(value3, .55) : "#0c0a13"], [z, reliefColor(-2)]]) {
          item4.fillStyle = item5;
          item4.fillRect(bladeSecondMark[0] * y.w, index2, bladeSecondMark[1] * y.w, .0042);
        }
      }
      for (const [item6, item7] of [[drawing, shadeColor(value3, .5)], [z, reliefColor(-1)]]) {
        item6.strokeStyle = item7;
        item6.lineWidth = .0016;
        for (let index3 = 0; index3 < 3; index3++) {
          item6.beginPath();
          item6.moveTo(y.w * .13, value33 + .008 + index3 * .006);
          item6.lineTo(y.w * .29, value33 + .013 + index3 * .006);
          item6.lineTo(y.w * .45, value33 + .008 + index3 * .006);
          item6.stroke();
        }
      }
    }
  });
  outfit.dye("#aeb6c2", .55, .7, 1, fabricIndex.metal);
  const value31 = mesh.begin();
  const apply11 = (x, y, z = 0) => {
    const value33 = apply6(x, y);
    return [value33[0] + z * ratio, value33[1], value33[2]];
  };
  const value32 = ratio5 - .0035;
  mesh.sweep([apply11(.17, value32 + .0065), apply11(.41, value32 + .0085)], value33 => [mixBodyValue(2.7, 2.2, value33) * ratio, .42 * ratio], 8, {
    up: [0, 0, 1],
    sq: 1,
    round: "end"
  });
  mesh.sweep([apply11(.19, value32 - .0058), apply11(.38, value32 - .0048)], () => [2.1 * ratio, .24 * ratio], 8, {
    up: [0, 0, -1],
    sq: 1,
    round: "end"
  });
  outfit.dye("#e6ebf0", .8, .8, .8, fabricIndex.metal);
  for (const item of [.225, .345]) {
    for (const item2 of [-1.1, 1.1]) {
      mesh.sweep([apply11(item, value32 - .004, item2), apply11(item, value32 - .0098, item2)], () => [.78 * ratio, .78 * ratio], 6);
      mesh.disc(apply11(item, value32 - .0098, item2), [0, 0, -1], .78 * ratio, .78 * ratio, 6);
    }
  }
  mesh.end(value31);
  mesh.weigh(value31, value5);
  for (const item3 of [value27, value30, value31]) {
    outfit.flip(item3);
  }
  Object.assign(mesh.pen, options2);
}

export { bladeStartDistance, buildRunningBlade }
