// Canvas paths for relief, hems, stitches and gathered cloth. See issues 075.

import { clampBodyValue } from './fields.js'
import { reliefRangeMm } from './weave.js'

const reliefColor = (heightMm, opacity = 1) => {
  const intensity2 = Math.round(255 * clampBodyValue(.5 + heightMm / reliefRangeMm, 0, 1));
  return `rgba(${intensity2},${intensity2},${intensity2},${opacity})`;
};
const polylinePath = (points, closed = false) => drawing => {
  points.forEach(([item, item2], index) => {
    if (index) {
      drawing.lineTo(item, item2);
    } else {
      drawing.moveTo(item, item2);
    }
  });
  if (closed) {
    drawing.closePath();
  }
};
const quadraticPath = points => drawing => {
  drawing.moveTo(points[0][0], points[0][1]);
  for (let index = 1; index < points.length - 1; index++) {
    drawing.quadraticCurveTo(points[index][0], points[index][1], (points[index][0] + points[index + 1][0]) / 2, (points[index][1] + points[index + 1][1]) / 2);
  }
  drawing.lineTo(points[points.length - 1][0], points[points.length - 1][1]);
};
function strokeRoundedPath(ctx, path, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  path(ctx);
  ctx.stroke();
}
function blurReliefStroke(ctx, patch, path, width, heightMm) {
  ctx.save();
  const offset = 2e4;
  ctx.shadowColor = reliefColor(heightMm);
  ctx.shadowBlur = width * patch.k * .55;
  ctx.shadowOffsetX = offset;
  ctx.translate(-offset / patch.k, 0);
  strokeRoundedPath(ctx, path, "#000", width * .5);
  ctx.restore();
}
function blurReliefFill(ctx, patch, path, heightMm, blur = 8e-4) {
  ctx.save();
  const offset = 2e4;
  ctx.shadowColor = reliefColor(heightMm);
  ctx.shadowBlur = blur * patch.k * 2;
  ctx.shadowOffsetX = offset;
  ctx.translate(-offset / patch.k, 0);
  ctx.fillStyle = "#000";
  ctx.beginPath();
  path(ctx);
  ctx.fill("evenodd");
  ctx.restore();
}
function paintClothSeam(colorCtx, reliefCtx, path, style = {}) {
  const {
    deep: depth = .6,
    wide: width = .0022
  } = style;
  strokeRoundedPath(reliefCtx, path, reliefColor(depth * .45, .6), width * 3.2);
  strokeRoundedPath(reliefCtx, path, reliefColor(depth * .7, .8), width * 2);
  strokeRoundedPath(reliefCtx, path, reliefColor(-depth), width * .55);
  if (style.shade) {
    strokeRoundedPath(colorCtx, path, style.shade, width * .5);
  }
}
function paintClothStitches(colorCtx, reliefCtx, path, color, style = {}) {
  const {
    long: length = .0032,
    gap = .0014,
    wide: width = 9e-4,
    high: height = .35,
    pull = .35
  } = style;
  if (pull) {
    strokeRoundedPath(reliefCtx, path, reliefColor(-pull, .8), width * 3);
  }
  for (const [item, item2] of [[colorCtx, color], [reliefCtx, reliefColor(height)]]) {
    item.save();
    item.setLineDash([Math.max(1e-5, length - width), gap + width]);
    strokeRoundedPath(item, path, item2, width);
    item.restore();
  }
}
function paintGatheredFolds(reliefCtx, patch, random, startX, endX, y, height, depth = .7, spacing = .007) {
  for (let index = startX; index < endX; index += spacing * random.range(.7, 1.3)) {
    const value = height * random.range(.4, 1);
    const value2 = random.range(-.12, .12) * value;
    blurReliefStroke(reliefCtx, patch, value3 => {
      value3.moveTo(index, y);
      value3.quadraticCurveTo(index + value2, y + value * .5, index + value2 * 2.4, y + value);
    }, spacing * .8, random.next() < .5 ? depth : -depth);
  }
}

export { blurReliefFill, blurReliefStroke, paintClothSeam, paintClothStitches, paintGatheredFolds, polylinePath, quadraticPath, reliefColor }
