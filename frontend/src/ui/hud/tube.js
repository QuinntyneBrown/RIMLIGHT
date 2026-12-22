// HUD elements, team score and marker positions. See issues 092.

import { damp, saturate } from '../../match/math.js'
import { mixHex, rgbaCss } from './palette.js'

const surgeLayer = 3;
const tubeSegments = 4;
const tubeWidth = 11;
const brushWidth = 96;
const tubeStep = 1 / 60;
const tubeCanvas = (width, height) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));
  return [canvas, canvas.getContext("2d")];
};
// Ease the banked fill and pending charge separately, substitute the remaining time fraction during a special and suppress turnover sparks in calm mode.
class VoltageTube {
  constructor(geometry, seed) {
    this.geo = geometry;
    [this.node, this.g] = tubeCanvas(1, 1);
    this.seed = seed;
    const pathPoints = geometry.path;
    this.line.moveTo(pathPoints[0][0], pathPoints[0][1]);
    this.pts.push([pathPoints[0][0], pathPoints[0][1]]);
    for (let index16 = 1; index16 < pathPoints.length; index16++) {
      if (index16 === pathPoints.length - 1) {
        this.line.lineTo(pathPoints[index16][0], pathPoints[index16][1]);
        this.pts.push([pathPoints[index16][0], pathPoints[index16][1]]);
        break;
      }
      const [pathPoint, pathPoint2] = pathPoints[index16 - 1];
      const [pathPoint3, pathPoint4] = pathPoints[index16];
      const [pathPoint5, pathPoint6] = pathPoints[index16 + 1];
      const distance = Math.hypot(pathPoint - pathPoint3, pathPoint2 - pathPoint4);
      const distance2 = Math.hypot(pathPoint5 - pathPoint3, pathPoint6 - pathPoint4);
      const bend = geometry.bend;
      const items = [pathPoint3 + (pathPoint - pathPoint3) / distance * bend, pathPoint4 + (pathPoint2 - pathPoint4) / distance * bend];
      const items2 = [pathPoint3 + (pathPoint5 - pathPoint3) / distance2 * bend, pathPoint4 + (pathPoint6 - pathPoint4) / distance2 * bend];
      this.line.lineTo(items[0], items[1]);
      this.line.quadraticCurveTo(pathPoint3, pathPoint4, items2[0], items2[1]);
      for (let index17 = 0; index17 <= 8; index17++) {
        const ratio = index17 / 8;
        const value4 = 1 - ratio;
        this.pts.push([value4 * value4 * items[0] + 2 * value4 * ratio * pathPoint3 + ratio * ratio * items2[0], value4 * value4 * items[1] + 2 * value4 * ratio * pathPoint4 + ratio * ratio * items2[1]]);
      }
    }
    for (let index18 = 1; index18 < this.pts.length; index18++) {
      this.cum.push(this.cum[index18 - 1] + Math.hypot(this.pts[index18][0] - this.pts[index18 - 1][0], this.pts[index18][1] - this.pts[index18 - 1][1]));
    }
    this.len = this.cum[this.cum.length - 1];
  }
  node;
  g;
  pieces = [];
  glass;
  lit;
  risk;
  front;
  line = new Path2D();
  pts = [];
  cum = [0];
  len;
  px = 0;
  color = "";
  volt = 0;
  charge = 0;
  t = 0;
  level = 1;
  head = 0;
  fizz = 0;
  fizzLen = 0;
  surge = 0;
  sparks = [];
  sig = "";
  due = 0;
  seed;
  at(fraction) {
    const distanceAlongPath = saturate(fraction) * this.len;
    let segmentEnd = 1;
    for (; segmentEnd < this.cum.length - 1 && this.cum[segmentEnd] < distanceAlongPath;) {
      segmentEnd++;
    }
    const segmentFraction = (distanceAlongPath - this.cum[segmentEnd - 1]) / Math.max(1e-6, this.cum[segmentEnd] - this.cum[segmentEnd - 1]);
    return [this.pts[segmentEnd - 1][0] + (this.pts[segmentEnd][0] - this.pts[segmentEnd - 1][0]) * segmentFraction, this.pts[segmentEnd - 1][1] + (this.pts[segmentEnd][1] - this.pts[segmentEnd - 1][1]) * segmentFraction];
  }
  paint(pixelScale, teamColor) {
    if (pixelScale === this.px && teamColor === this.color) {
      return;
    }
    this.px = pixelScale;
    this.color = teamColor;
    this.sig = "";
    const {
      w: width,
      h: height
    } = this.geo;
    this.node.width = Math.ceil(width * pixelScale);
    this.node.height = Math.ceil(height * pixelScale);
    this.pieces = Array.from({
      length: tubeSegments + 1
    }, () => {
      const [value4, value5] = tubeCanvas(width * pixelScale, height * pixelScale);
      return {
        c: value4,
        g: value5,
        of: null,
        to: -1
      };
    });
    const paintLayer = callback => {
      const [value4, value5] = tubeCanvas(width * pixelScale, height * pixelScale);
      value5.scale(pixelScale, pixelScale);
      value5.lineCap = "butt";
      value5.lineJoin = "round";
      callback(value5);
      return value4;
    };
    const strokeTube = (drawing, lineWidth, strokeStyle, value4 = 0, value5 = 0, value6 = 0) => {
      drawing.save();
      if (value4) {
        drawing.filter = `blur(${(value4 * pixelScale).toFixed(2)}px)`;
      }
      drawing.translate(value5, value6);
      drawing.lineWidth = lineWidth;
      drawing.strokeStyle = strokeStyle;
      drawing.stroke(this.line);
      drawing.restore();
    };
    const highlightColor = mixHex(teamColor, "#ffffff", .88);
    this.glass = paintLayer(value4 => {
      strokeTube(value4, tubeWidth + 3.4, "rgba(6,5,11,0.92)");
      strokeTube(value4, tubeWidth, "#1c1a28");
      strokeTube(value4, tubeWidth - 3, mixHex("#262436", teamColor, .12), 0, 0, .6);
      strokeTube(value4, tubeWidth - 7.5, "rgba(9,8,15,0.75)", .8, 0, .4);
      value4.setLineDash([74, 7, 21, 9]);
      strokeTube(value4, 1.3, "rgba(255,255,255,0.34)", 0, -.5, -tubeWidth * .27);
      value4.setLineDash([30, 42]);
      strokeTube(value4, .9, "rgba(255,255,255,0.13)", 0, .6, tubeWidth * .3);
      value4.setLineDash([]);
    });
    this.lit = paintLayer(value4 => {
      this.spill(value4, teamColor, 1);
      strokeTube(value4, tubeWidth + 9, rgbaCss(teamColor, .42), 15);
      strokeTube(value4, tubeWidth + 3, rgbaCss(teamColor, .75), 6);
      strokeTube(value4, tubeWidth, mixHex(teamColor, "#1a0a00", .16));
      strokeTube(value4, tubeWidth - 1.8, teamColor);
      strokeTube(value4, tubeWidth - 4.4, mixHex(teamColor, "#ffffff", .5), 1);
      strokeTube(value4, 4.2, highlightColor, .7);
      strokeTube(value4, 2.6, "#fffdf6");
    });
    this.risk = paintLayer(value4 => {
      this.spill(value4, teamColor, .45);
      strokeTube(value4, tubeWidth + 2, rgbaCss(teamColor, .42), 7);
      strokeTube(value4, tubeWidth - 1.4, rgbaCss(mixHex(teamColor, "#1a0a00", .3), .85));
      strokeTube(value4, tubeWidth - 5, teamColor, .8);
      strokeTube(value4, 1.7, mixHex(teamColor, "#ffffff", .6), .4);
    });
    this.front = paintLayer(value4 => {
      for (const item26 of [.25, .5, .75]) {
        this.clip(value4, item26);
      }
      this.boot(value4, 0);
      this.boot(value4, 1);
    });
  }
  spill(context, color, intensity2) {
    const {
      panel,
      w: width,
      h: height
    } = this.geo;
    context.save();
    context.beginPath();
    panel.forEach(([item26, item27], index18) => index18 ? context.lineTo(item26, item27) : context.moveTo(item26, item27));
    context.closePath();
    context.clip();
    context.fillStyle = rgbaCss(color, .95 * intensity2);
    const dotSpacing2 = 4.1;
    for (let index16 = 0; index16 * dotSpacing2 * .5 < height; index16++) {
      const value4 = index16 * dotSpacing2 * .5;
      for (let index17 = 0; index17 * dotSpacing2 < width; index17++) {
        const value5 = index17 * dotSpacing2 + (index16 % 2 ? dotSpacing2 / 2 : 0);
        const value6 = this.distance(value5, value4) - tubeWidth * .5;
        const value7 = 1.75 * Math.pow(saturate(1 - value6 / 38), 1.7);
        if (value7 > .16) {
          context.beginPath();
          context.arc(value5, value4, value7, 0, 6.283);
          context.fill();
        }
      }
    }
    context.restore();
  }
  distance(x, y) {
    let nearestDistance = 1e9;
    for (let index16 = 1; index16 < this.pts.length; index16++) {
      const [value4, value5] = this.pts[index16 - 1];
      const [value6, value7] = this.pts[index16];
      const value8 = value6 - value4;
      const value9 = value7 - value5;
      const value10 = saturate(((x - value4) * value8 + (y - value5) * value9) / Math.max(1e-6, value8 * value8 + value9 * value9));
      nearestDistance = Math.min(nearestDistance, Math.hypot(x - value4 - value8 * value10, y - value5 - value9 * value10));
    }
    return nearestDistance;
  }
  frameAt(context, fraction) {
    const [x, y] = this.at(fraction);
    const before = this.at(Math.max(0, fraction - .01));
    const after = this.at(Math.min(1, fraction + .01));
    context.translate(x, y);
    context.rotate(Math.atan2(after[1] - before[1], after[0] - before[0]));
  }
  clip(context, fraction) {
    context.save();
    this.frameAt(context, fraction);
    context.fillStyle = "#07060c";
    context.fillRect(-2.6, -tubeWidth / 2 - 3, 5.2, tubeWidth + 5.4);
    context.fillStyle = "#3a3748";
    context.fillRect(-1.6, -tubeWidth / 2 - 2, 3.2, tubeWidth + 3.4);
    context.fillStyle = "rgba(255,255,255,0.42)";
    context.fillRect(-1.6, -tubeWidth / 2 - 2, 1, tubeWidth + 3.4);
    context.restore();
  }
  boot(context, fraction) {
    context.save();
    this.frameAt(context, fraction);
    if (fraction === 1) {
      context.scale(-1, 1);
    }
    const halfHeight = tubeWidth / 2 + 1.6;
    context.fillStyle = "#07060c";
    context.fillRect(-9, -halfHeight - 1, 21, halfHeight * 2 + 2);
    context.fillStyle = "#24212f";
    context.fillRect(-8, -halfHeight, 15, halfHeight * 2);
    context.fillStyle = "rgba(255,255,255,0.18)";
    context.fillRect(-8, -halfHeight + 1, 15, 1.6);
    context.fillStyle = "#8f8b9c";
    context.fillRect(7, -halfHeight, 3.4, halfHeight * 2);
    context.fillStyle = "rgba(255,255,255,0.75)";
    context.fillRect(7, -halfHeight + 1.2, 3.4, 1.8);
    context.fillStyle = "rgba(0,0,0,0.45)";
    context.fillRect(7, halfHeight - 3, 3.4, 3);
    context.restore();
  }
  bank() {
    this.surge = 1;
  }
  lose(lostCharge, calm) {
    this.fizz = 1;
    this.fizzLen = Math.max(.04, lostCharge);
    if (!calm) {
      this.burst(saturate(this.volt + lostCharge * .6), 12, lostCharge);
    }
  }
  burst(centerFraction, sparkCount, spread) {
    for (let index16 = 0; index16 < sparkCount && this.sparks.length < 28; index16++) {
      const [value4, value5] = this.at(centerFraction + (Math.random() - .5) * spread);
      this.sparks.push({
        x: value4,
        y: value5,
        vx: (Math.random() - .5) * 150,
        vy: -30 - Math.random() * 90,
        t: 0,
        life: .28 + Math.random() * .34,
        white: Math.random() < .4
      });
    }
  }
  reset(bankedFill) {
    this.volt = bankedFill;
    this.charge = 0;
    this.fizz = 0;
    this.surge = 0;
    this.sparks.length = 0;
    this.sig = "";
  }
  noise(channel, frequency) {
    const phase = this.t * frequency + this.seed * 7.3 + channel * 2.1;
    return .5 + .5 * Math.sin(phase) * Math.sin(phase * 1.63 + 1.7);
  }
  update(deltaSeconds, meter) {
    if (!this.px) {
      return;
    }
    this.t += deltaSeconds;
    const showTimer = meter.lights >= 0;
    const targetFill = showTimer ? meter.lights : meter.volt;
    const previousFill = this.volt;
    this.volt = damp(this.volt, targetFill, showTimer ? 14 : targetFill > this.volt ? 8 : 12, deltaSeconds);
    if (Math.abs(this.volt - targetFill) < .0015) {
      this.volt = targetFill;
    }
    const targetCharge = showTimer ? 0 : Math.min(meter.charge, 1 - this.volt);
    this.charge = damp(this.charge, targetCharge, targetCharge > this.charge ? 16 : 9, deltaSeconds);
    if (this.charge < .002) {
      this.charge = targetCharge > .002 ? this.charge : 0;
    }
    this.head = damp(this.head, this.volt - previousFill > 6e-4 && !showTimer ? 1 : 0, this.volt - previousFill > 6e-4 ? 30 : 7, deltaSeconds);
    this.surge = Math.max(0, this.surge - deltaSeconds * 1.9);
    this.fizz = Math.max(0, this.fizz - deltaSeconds * 2.6);
    this.level = damp(this.level, meter.dim ? .3 : 1, 9, deltaSeconds);
    const isFull = !showTimer && meter.volt >= .999;
    let brightness = this.level;
    if (isFull) {
      if (meter.calm) {
        brightness *= .94 + .06 * Math.sin(this.t * 2.2);
      } else {
        brightness *= .93 + .07 * Math.sin(this.t * 46);
        if ((this.t * .55 + this.seed) % 1 > .955) {
          brightness *= .62;
        }
      }
    }
    if (showTimer && meter.lights < .25 && !meter.calm) {
      brightness *= .72 + .28 * this.noise(3, 34);
    }
    for (const spark of this.sparks) {
      spark.t += deltaSeconds;
      spark.vy += 620 * deltaSeconds;
      spark.x += spark.vx * deltaSeconds;
      spark.y += spark.vy * deltaSeconds;
    }
    if (this.sparks.length) {
      this.sparks = this.sparks.filter(item26 => item26.t < item26.life);
    }
    const idleSignature = this.charge > 0 || this.fizz > 0 || this.surge > 0 || this.head > .01 || isFull || showTimer || this.sparks.length > 0 ? "" : `${this.volt.toFixed(4)}|${this.level.toFixed(3)}`;
    this.due = Math.max(-tubeStep, this.due - deltaSeconds);
    if (!(idleSignature ? idleSignature === this.sig : this.due > 0)) {
      this.due += tubeStep;
      this.sig = idleSignature;
      this.draw(brightness, isFull, showTimer, meter.calm);
    }
  }
  draw(brightness, isFull, showTimer, calm) {
    const {
      g: context,
      px: pixelScale
    } = this;
    const canvasWidth = this.node.width;
    const canvasHeight = this.node.height;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalCompositeOperation = "source-over";
    context.globalAlpha = 1;
    context.clearRect(0, 0, canvasWidth, canvasHeight);
    context.drawImage(this.glass, 0, 0);
    const pendingCharge = Math.max(this.charge, 0);
    if (pendingCharge > .002) {
      for (let index16 = 0; index16 < 3; index16++) {
        const value4 = this.volt + pendingCharge * [1, .72, .42][index16];
        const value5 = calm ? .36 + .04 * Math.sin(this.t * 3 + index16) : .18 + .46 * this.noise(index16, [31, 23, 17][index16]) * (this.noise(index16 + 5, 5.1) > .2 ? 1 : .25);
        this.print(index16, this.risk, value4, value5 * this.level, 8);
      }
    }
    if (this.fizz > 0) {
      this.print(surgeLayer, this.risk, this.volt + this.fizzLen, this.fizz * (calm ? .6 : .25 + .75 * this.noise(1, 60)), 8);
    }
    if (this.volt > .002) {
      this.print(tubeSegments, this.lit, this.volt, brightness, 10);
      if (isFull || showTimer || this.surge > 0) {
        context.globalCompositeOperation = "lighter";
        this.print(tubeSegments, this.lit, this.volt, (showTimer ? .42 : isFull ? .26 : .5 * this.surge) * brightness, 10);
        context.globalCompositeOperation = "source-over";
      }
    }
    context.drawImage(this.front, 0, 0);
    context.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
    if (this.head > .02 || showTimer && this.volt > .01) {
      const [value6, value7] = this.at(this.volt);
      const value8 = showTimer ? .6 : this.head;
      const value9 = 13 + 8 * value8;
      const radialGradient = context.createRadialGradient(value6, value7, 0, value6, value7, value9);
      radialGradient.addColorStop(0, `rgba(255,255,255,${.95 * value8})`);
      radialGradient.addColorStop(.22, rgbaCss(mixHex(this.color, "#ffffff", .55), .8 * value8));
      radialGradient.addColorStop(1, rgbaCss(this.color, 0));
      context.fillStyle = radialGradient;
      context.fillRect(value6 - value9, value7 - value9, value9 * 2, value9 * 2);
    }
    if (this.surge > 0 && !calm) {
      const value10 = (1 - this.surge) * 1.25 * Math.max(.2, this.volt);
      if (value10 < this.volt) {
        const [value11, value12] = this.at(value10);
        const radialGradient2 = context.createRadialGradient(value11, value12, 0, value11, value12, 22);
        radialGradient2.addColorStop(0, `rgba(255,255,255,${.9 * this.surge})`);
        radialGradient2.addColorStop(1, rgbaCss(this.color, 0));
        context.fillStyle = radialGradient2;
        context.fillRect(value11 - 22, value12 - 22, 44, 44);
      }
    }
    for (const spark of this.sparks) {
      context.globalAlpha = 1 - spark.t / spark.life;
      context.strokeStyle = spark.white ? "#fffaf0" : this.color;
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(spark.x, spark.y);
      context.lineTo(spark.x - spark.vx * .022, spark.y - spark.vy * .022);
      context.stroke();
    }
    context.globalAlpha = 1;
  }
  print(pieceIndex, layer, fraction, opacity, feather) {
    const piece = this.pieces[pieceIndex];
    const litLength = saturate(fraction) * this.len;
    if (!(litLength < .3 || opacity <= .004)) {
      if (piece.of !== layer || Math.abs(piece.to - litLength) * this.px > .1) {
        this.cut(piece, layer, litLength, feather);
      }
      this.g.globalAlpha = Math.min(1, opacity);
      this.g.drawImage(piece.c, 0, 0);
      this.g.globalAlpha = 1;
    }
  }
  cut(piece, layer, litLength, feather) {
    const {
      px: pixelScale,
      len: pathLength
    } = this;
    const {
      g: context
    } = piece;
    piece.of = layer;
    piece.to = litLength;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalCompositeOperation = "source-over";
    context.clearRect(0, 0, piece.c.width, piece.c.height);
    context.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
    context.lineWidth = brushWidth;
    context.lineCap = "butt";
    context.lineJoin = "round";
    const strokeCount = feather && litLength < pathLength - 1 ? 3 : 1;
    context.strokeStyle = strokeCount === 3 ? "rgba(255,255,255,0.45)" : "#fff";
    for (let index16 = 0; index16 < strokeCount; index16++) {
      const value4 = litLength - feather / 2 * index16;
      if (value4 <= 0) {
        break;
      }
      context.setLineDash([value4, pathLength * 2]);
      context.stroke(this.line);
    }
    if (strokeCount === 3) {
      context.strokeStyle = "#fff";
      context.setLineDash([Math.max(0, litLength - feather), pathLength * 2]);
      context.stroke(this.line);
    }
    context.setLineDash([]);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalCompositeOperation = "source-in";
    context.drawImage(layer, 0, 0);
  }
}

export { VoltageTube }
