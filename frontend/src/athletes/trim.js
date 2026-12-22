// Cloth detail, embroidery paths and crew crests. See issues 075.

import { blurReliefFill, paintClothSeam, paintClothStitches, polylinePath, reliefColor } from './seams.js'
import { accessoryFullTurn, clothShadow } from './sweep.js'
import { fillAtlasPatch, shadeColor } from './atlas.js'

function paintThread(colorCtx, reliefCtx, startX, startY, endX, endY, width, color, depth = -1) {
  const dx = endX - startX;
  const dy = endY - startY;
  const value = Math.hypot(dx, dy) || 1;
  const value2 = -dy / value * width * .5;
  const value3 = dx / value * width * .5;
  const ratio = (startX + endX) / 2;
  const ratio2 = (startY + endY) / 2;
  for (const [item, item2] of [[colorCtx, color], [reliefCtx, reliefColor(depth)]]) {
    item.fillStyle = item2;
    item.beginPath();
    item.moveTo(startX + value2, startY + value3);
    item.quadraticCurveTo(ratio + value2 * .8, ratio2 + value3 * .8, endX, endY);
    item.quadraticCurveTo(ratio - value2 * .8, ratio2 - value3 * .8, startX - value2, startY - value3);
    item.fill();
  }
}
function shadeFabricEdges(ctx, patch, fade, topOpacity = .34, bottomOpacity = .46) {
  const gradient = ctx.createLinearGradient(0, 0, 0, patch.h);
  gradient.addColorStop(0, clothShadow(topOpacity));
  gradient.addColorStop(fade, clothShadow(0));
  gradient.addColorStop(1 - fade, clothShadow(0));
  gradient.addColorStop(1, clothShadow(bottomOpacity));
  ctx.fillStyle = gradient;
  ctx.fillRect(-patch.w, -patch.h, patch.w * 3, patch.h * 3);
}
function paintRibs(ctx, reliefCtx, patch, spacing, depth, color, startY = 0, endY = patch.h, taper = 0) {
  const count = Math.max(1, Math.round(patch.w / spacing));
  const width = patch.w / count;
  ctx.fillStyle = color;
  for (let index = 0; index <= count; index++) {
    const value = index * width;
    const linearGradient = reliefCtx.createLinearGradient(value, 0, value + width, 0);
    linearGradient.addColorStop(0, reliefColor(-depth));
    linearGradient.addColorStop(.22, reliefColor(depth * .55));
    linearGradient.addColorStop(.5, reliefColor(depth));
    linearGradient.addColorStop(.78, reliefColor(depth * .55));
    linearGradient.addColorStop(1, reliefColor(-depth));
    reliefCtx.fillStyle = linearGradient;
    reliefCtx.fillRect(value, startY, width * 1.02, endY - startY);
    ctx.beginPath();
    ctx.moveTo(value - width * .11, endY);
    ctx.lineTo(value + width * .11, endY);
    ctx.lineTo(value + width * .11 * (1 - taper), startY);
    ctx.lineTo(value - width * .11 * (1 - taper), startY);
    ctx.fill();
  }
}
function paintStripedBand(ctx, reliefCtx, patch, random, color, scale, stripes = [], inset = .17) {
  const shade = shadeColor(color, .58);
  const value = patch.w + scale;
  fillAtlasPatch(ctx, patch, color);
  for (const [stripe, stripe2, stripe3] of stripes) {
    ctx.fillStyle = stripe3;
    ctx.fillRect(-scale, patch.h * stripe, value + scale, patch.h * (stripe2 - stripe));
    reliefCtx.fillStyle = reliefColor(.7);
    reliefCtx.fillRect(-scale, patch.h * stripe, value + scale, patch.h * (stripe2 - stripe));
    ctx.fillStyle = shadeColor(color, .66);
    for (const item of [stripe, stripe2]) {
      ctx.fillRect(-scale, patch.h * item - scale * .035, value + scale, scale * .07);
    }
  }
  for (const [item2, item3] of [[patch.h * inset, 1], [patch.h * (1 - inset), -1]]) {
    paintClothSeam(ctx, reliefCtx, polylinePath([[-scale, item2], [value, item2]]), {
      deep: 1.3,
      wide: .3 * scale,
      shade
    });
    for (let index = 0; index < patch.w; index += scale * random.range(.7, 1.5)) {
      paintThread(ctx, reliefCtx, index, item2, index + scale * random.range(-.12, .12), item2 + item3 * scale * random.range(.35, .8), .13 * scale, shade, -1.1);
    }
  }
  shadeFabricEdges(ctx, patch, inset * .95);
}
function paintSideSeam(ctx, reliefCtx, patch, x, scale, color) {
  ctx.fillStyle = clothShadow(.3);
  ctx.fillRect(x, 0, .16 * scale, patch.h);
  reliefCtx.fillStyle = reliefColor(.8);
  reliefCtx.fillRect(x - 1.1 * scale, 0, 1.1 * scale, patch.h);
  for (const item of [-.25, -.95]) {
    paintClothStitches(ctx, reliefCtx, polylinePath([[x + item * scale, 0], [x + item * scale, patch.h]]), shadeColor(color, 1.35), {
      long: .26 * scale,
      gap: .1 * scale,
      wide: .075 * scale
    });
  }
}
function embroiderPatch(ctx, reliefCtx, patch, path, color, scale, value, value2, value3) {
  ctx.save();
  ctx.beginPath();
  path(ctx);
  ctx.fillStyle = color;
  ctx.fill("evenodd");
  ctx.clip("evenodd");
  ctx.fillStyle = shadeColor(color, .82);
  for (let index = -value * 2; index < value * 2; index += .16 * scale) {
    ctx.beginPath();
    ctx.moveTo(value2 + index, value3 - value);
    ctx.lineTo(value2 + index + .06 * scale, value3 - value);
    ctx.lineTo(value2 + index + value + .06 * scale, value3 + value);
    ctx.lineTo(value2 + index + value, value3 + value);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = shadeColor(color, .5);
  ctx.lineWidth = .07 * scale;
  ctx.lineJoin = "round";
  ctx.beginPath();
  path(ctx);
  ctx.stroke();
  blurReliefFill(reliefCtx, patch, path, 1.4, .06 * scale);
}
const polygonPath = (...points) => polylinePath(points, true);
const combinePaths = (...paths) => value => {
  for (const path of paths) {
    path(value);
  }
};
const circlePath = (x, y, radius) => value => {
  value.moveTo(x + radius, y);
  value.arc(x, y, radius, 0, accessoryFullTurn);
  value.closePath();
};
const annulusSectorPath = (x, y, innerRadius, outerRadius, start, end) => value => {
  value.moveTo(x + Math.cos(start) * outerRadius, y + Math.sin(start) * outerRadius);
  value.arc(x, y, outerRadius, start, end);
  value.arc(x, y, innerRadius, end, start, true);
  value.closePath();
};
const crestByCrew = {
  lifeguards: combinePaths(...[0, 1, 2, 3].map(item => annulusSectorPath(0, 0, .46, 1, item * 1.571 + .98, item * 1.571 + 2.16)), ...[0, 1, 2, 3].map(item => annulusSectorPath(0, 0, .52, .94, item * 1.571 + .66, item * 1.571 + .91))),
  "third-rail": combinePaths(polygonPath([-.62, -1], [.62, -1], [.84, -.6], [.84, .5], [.6, .68], [-.6, .68], [-.84, .5], [-.84, -.6]), polygonPath([-.56, -.62], [.56, -.62], [.56, -.05], [-.56, -.05]), circlePath(-.46, .3, .16), circlePath(.46, .3, .16), polygonPath([-.95, .82], [.95, .82], [.95, 1], [-.95, 1])),
  "roof-rats": combinePaths(polygonPath([0, -.12], [.52, 1], [.28, 1], [0, .36], [-.28, 1], [-.52, 1]), circlePath(0, -.42, .2), ...[0, Math.PI].flatMap(value => [annulusSectorPath(0, -.42, .42, .6, value - .8, value + .8), annulusSectorPath(0, -.42, .8, 1, value - .72, value + .72)])),
  "high-tide": drawing => {
    drawing.moveTo(-1, .62);
    drawing.bezierCurveTo(-.62, .55, -.6, -.78, .22, -.82);
    drawing.bezierCurveTo(.9, -.82, 1.04, -.1, .6, .06);
    drawing.bezierCurveTo(.72, -.28, .42, -.42, .18, -.28);
    drawing.bezierCurveTo(-.14, -.08, .06, .52, 1, .56);
    drawing.lineTo(1, .86);
    drawing.lineTo(-1, .86);
    drawing.closePath();
  },
  "kite-club": combinePaths(polygonPath([-.06, -1], [-.06, -.3], [-.6, -.3]), polygonPath([.06, -1], [.6, -.3], [.06, -.3]), polygonPath([-.6, -.18], [-.06, -.18], [-.06, .46]), polygonPath([.06, -.18], [.6, -.18], [.06, .46]), polygonPath([-.02, .62], [.3, .5], [.3, .76]), polygonPath([-.1, .62], [-.38, .5], [-.38, .76]), polygonPath([.08, .92], [.34, .82], [.34, 1.04])),
  "dust-devils": combinePaths(...[[0, -.8, .95, .19], [-.12, -.36, .7, .17], [.1, .05, .48, .15], [-.04, .44, .3, .14], [.08, .82, .14, .13]].map(([item, item2, item3, item4]) => value => {
    value.moveTo(item + item3, item2);
    value.ellipse(item, item2, item3, item4, 0, 0, accessoryFullTurn);
    value.closePath();
  })),
  "cold-storage": combinePaths(circlePath(0, 0, .17), ...[0, 1, 2, 3, 4, 5].flatMap(value => {
    const ratio = value * Math.PI / 3;
    const items = [Math.sin(ratio), -Math.cos(ratio)];
    const items2 = [Math.cos(ratio), Math.sin(ratio)];
    const apply = (first, second) => [items2[0] * first + items[0] * second, items2[1] * first + items[1] * second];
    return [polygonPath(apply(-.09, .26), apply(-.09, .5), apply(-.36, .72), apply(-.28, .86), apply(-.09, .72), apply(-.09, 1), apply(.09, 1), apply(.09, .72), apply(.28, .86), apply(.36, .72), apply(.09, .5), apply(.09, .26))];
  })),
  "midnight-snack": combinePaths(drawing => {
    drawing.moveTo(-1, 0);
    drawing.lineTo(1, 0);
    drawing.bezierCurveTo(.95, .6, .6, .82, .42, .84);
    drawing.lineTo(.42, 1);
    drawing.lineTo(-.42, 1);
    drawing.lineTo(-.42, .84);
    drawing.bezierCurveTo(-.6, .82, -.95, .6, -1, 0);
    drawing.closePath();
  }, ...[-.36, .3].map(item => value => {
    value.moveTo(item - .1, -.16);
    value.bezierCurveTo(item - .42, -.5, item + .2, -.6, item - .02, -1);
    value.bezierCurveTo(item + .42, -.66, item - .12, -.5, item + .12, -.16);
    value.closePath();
  })),
  nightshade: combinePaths(value => {
    for (let index = 0; index < 10; index++) {
      const value2 = index / 10 * accessoryFullTurn - Math.PI / 2;
      const value3 = index % 2 ? .4 : 1.02;
      if (index) {
        value.quadraticCurveTo(Math.cos(value2 - (index % 2 ? .12 : .5)) * .62, Math.sin(value2 - (index % 2 ? .12 : .5)) * .62, Math.cos(value2) * value3, Math.sin(value2) * value3);
      } else {
        value.moveTo(Math.cos(value2) * value3, Math.sin(value2) * value3);
      }
    }
    value.closePath();
  }, circlePath(0, 0, .22)),
  kilowatt: polygonPath([.2, -1], [-.62, .16], [-.08, .16], [-.26, 1], [.62, -.26], [.06, -.26], [.52, -1])
};
const fallbackCrownPath = combinePaths(polygonPath([-1, .52], [-.92, -.6], [-.46, -.02], [0, -.92], [.46, -.02], [.92, -.6], [1, .52]), polygonPath([-.98, .66], [.98, .66], [.98, .9], [-.98, .9]));
const crewCrestPath = (crew, x, y, radius) => drawing => {
  drawing.save();
  drawing.translate(x, y);
  drawing.scale(radius, radius);
  (crestByCrew[crew] ?? fallbackCrownPath)(drawing);
  drawing.restore();
};
const variantFromId = (id, count) => {
  let hash = 11;
  for (const item of id) {
    hash = (hash * 37 + item.charCodeAt(0)) % 8191;
  }
  return hash % count;
};

export { crewCrestPath, embroiderPatch, paintRibs, paintSideSeam, paintStripedBand, paintThread, shadeFabricEdges, variantFromId }
