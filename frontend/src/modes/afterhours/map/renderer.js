// City map, challenge, recruitment and ending. See issues 107, 108.

import { blockPositions, blockStepX, blockStepY, blockStyles, connections, hexChannels, houseColors, mixMapColor, raisedBlocks, shippingContainerColors, streetOrange } from './layout.js'
import { hashText } from '../../../match/math.js'

// Draw the isometric city from saved lights on the base canvas, animate traffic and wire pulses on the overlay and signal a new light 100 ms after its final brightness step.
class CityRenderer {
  constructor(base, top, courts2, lit, calm) {
    this.base = base;
    this.top = top;
    this.courts = courts2;
    this.calm = calm;
    this.g = base.getContext("2d");
    this.over = top.getContext("2d");
    this.power = Object.fromEntries(courts2.map(record => [record.id, lit.includes(record.id) ? 1 : 0]));
    this.lay();
    const animateOverlay = value4 => {
      if (this.alive) {
        this.raf = requestAnimationFrame(animateOverlay);
        this.t = value4 / 1e3;
        this.live();
      }
    };
    this.raf = requestAnimationFrame(animateOverlay);
  }
  boxes = [];
  lamps = [];
  g;
  over;
  power;
  raf = 0;
  k = 1;
  w = 0;
  h = 0;
  left = 0;
  t = 0;
  alive = true;
  dispose() {
    this.alive = false;
    cancelAnimationFrame(this.raf);
  }
  resize(viewportWidth, viewportHeight, mapScale, pixelRatio, leftOffset) {
    this.k = mapScale * pixelRatio;
    this.w = viewportWidth * pixelRatio;
    this.h = viewportHeight * pixelRatio;
    this.left = leftOffset;
    for (const item26 of [this.base, this.top]) {
      item26.width = Math.round(this.w);
      item26.height = Math.round(this.h);
    }
    this.draw();
  }
  ignite(courtId, onLit) {
    const brightnessSteps = this.calm ? [[0, 0], [260, .5], [520, 1]] : [[0, 0], [90, .55], [170, 0], [420, .85], [500, .12], [640, .3], [760, 1]];
    this.power[courtId] = 0;
    for (const [brightnessStep, brightnessStep2] of brightnessSteps) {
      setTimeout(() => {
        if (this.alive) {
          this.power[courtId] = brightnessStep2;
          this.draw();
        }
      }, brightnessStep);
    }
    setTimeout(() => {
      if (this.alive) {
        onLit?.();
      }
    }, brightnessSteps.at(-1)[0] + 100);
  }
  lay() {
    const mapCourtIds = this.courts.map(record => record.id);
    for (let index16 = -70; index16 < 90; index16++) {
      for (let index17 = -70; index17 < 90; index17++) {
        const value4 = 675 + (index17 - index16) * blockStepX;
        const value5 = 560 + (index17 + index16) * blockStepY;
        if (value4 < -1300 || value4 > 2700 || value5 < 40 || value5 > 1700) {
          continue;
        }
        const ratio = hashText(`${index17},${index16}`) % 1e3 / 1e3;
        const ratio2 = hashText(`${index16}:${index17}`) % 1e3 / 1e3;
        const values2 = mapCourtIds.map(item26 => ({
          d: item26,
          k: Math.hypot((value4 - blockPositions[item26].x) * .62, value5 - blockPositions[item26].y),
          dx: blockPositions[item26].x - value4
        })).sort((left, right) => left.k - right.k);
        const value6 = values2[0].d;
        if (values2[0].k < 44 || this.sea(value4, value5) > 0) {
          continue;
        }
        if (index17 % 5 === 0 || index16 % 6 === 0) {
          if (values2[0].k < 240) {
            this.lamps.push({
              x: value4,
              y: value5,
              d: value6
            });
          }
          continue;
        }
        const blockStyle = blockStyles[value6];
        const minValue = Math.min(1, values2[0].k / 190);
        if (ratio2 > blockStyle.fill * (.62 + .38 * minValue)) {
          continue;
        }
        const value7 = value6 === "crown" || value6 === "nineclouds" ? Math.max(.28, 1 - values2[0].k / 260) : 1;
        const minValue2 = Math.min(...mapCourtIds.map(item26 => {
          const value9 = value5 - (blockPositions[item26].y - (raisedBlocks[item26] ?? 0));
          if (value9 > 0 && Math.abs(value4 - blockPositions[item26].x) < 88) {
            return value9 - 34;
          }
          return 999;
        }));
        const maxValue = Math.max(5, Math.min(minValue2, blockStyle.h[0] + (blockStyle.h[1] - blockStyle.h[0]) * ratio * value7));
        const value8 = Math.max(0, 1 - Math.hypot((value4 - blockPositions.morro.x) * .6, value5 - blockPositions.morro.y) / 170) * 46;
        this.boxes.push({
          x: value4,
          y: value5,
          s: blockStyle.kind === "house" ? .74 : blockStyle.kind === "crate" ? .82 : .86,
          h: maxValue,
          kind: blockStyle.kind,
          r: ratio,
          d: value6,
          base: value6 === "morro" ? value8 : 0,
          tint: blockStyle.kind === "crate" ? shippingContainerColors[Math.floor(ratio2 * 97) % shippingContainerColors.length] : blockStyle.kind === "house" ? houseColors[Math.floor(ratio2 * 97) % houseColors.length] : "#ffffff",
          near: values2.slice(0, 4)
        });
      }
    }
    this.boxes.sort((point, point2) => point.y - point2.y || point.x - point2.x);
  }
  sea(mapX, mapY) {
    return 300 - mapX * .5 + (mapX < 330 ? 175 : 0) - (mapY - 60);
  }
  draw() {
    const {
      g: baseContext,
      k: pixelsPerMapUnit
    } = this;
    baseContext.setTransform(1, 0, 0, 1, 0, 0);
    baseContext.fillStyle = "#08070d";
    baseContext.fillRect(0, 0, this.w, this.h);
    baseContext.setTransform(pixelsPerMapUnit, 0, 0, pixelsPerMapUnit, this.left * pixelsPerMapUnit, 0);
    this.water(baseContext);
    baseContext.globalCompositeOperation = "lighter";
    for (const court of this.courts) {
      const value4 = this.power[court.id];
      if (value4 <= 0) {
        continue;
      }
      const point = blockPositions[court.id];
      const value5 = hexChannels(mixMapColor(streetOrange, court.palette.a, .3).replace(/^rgb\((\d+),(\d+),(\d+)\)$/, (x, y, z, w) => `#${[y, z, w].map(item26 => Number(item26).toString(16).padStart(2, "0")).join("")}`));
      baseContext.save();
      baseContext.translate(point.x, point.y);
      baseContext.scale(1, .56);
      const radialGradient = baseContext.createRadialGradient(0, 0, 0, 0, 0, 330);
      radialGradient.addColorStop(0, `rgba(${value5.join(",")},${.62 * value4})`);
      radialGradient.addColorStop(.35, `rgba(${value5.join(",")},${.3 * value4})`);
      radialGradient.addColorStop(1, `rgba(${value5.join(",")},0)`);
      baseContext.fillStyle = radialGradient;
      baseContext.fillRect(-340, -340, 680, 680);
      baseContext.restore();
    }
    baseContext.globalCompositeOperation = "source-over";
    for (const lamp of this.lamps) {
      const value6 = this.power[lamp.d];
      baseContext.fillStyle = value6 > .05 ? `rgba(255,196,120,${.85 * value6})` : "rgba(120,120,170,0.13)";
      baseContext.fillRect(lamp.x - 1.3, lamp.y - 1.3, 2.6, 2.6);
    }
    let nextCourtIndex = 0;
    const courtsByDepth = this.courts.filter(record => record.id !== "crown").map(record => ({
      y: blockPositions[record.id].y,
      c: record
    })).sort((left, right) => left.y - right.y);
    for (const box of this.boxes) {
      for (; nextCourtIndex < courtsByDepth.length && courtsByDepth[nextCourtIndex].y < box.y;) {
        this.court(baseContext, courtsByDepth[nextCourtIndex++].c);
      }
      this.box(baseContext, box);
    }
    for (; nextCourtIndex < courtsByDepth.length;) {
      this.court(baseContext, courtsByDepth[nextCourtIndex++].c);
    }
    const skyFade = baseContext.createLinearGradient(0, 40, 0, 330);
    skyFade.addColorStop(0, "#08070d");
    skyFade.addColorStop(1, "rgba(8,7,13,0)");
    baseContext.fillStyle = skyFade;
    baseContext.fillRect(-this.left - 10, 0, this.w / pixelsPerMapUnit + 20, 330);
    this.court(baseContext, this.courts.find(record => record.id === "crown"));
    this.wires(baseContext);
  }
  water(context) {
    for (let index16 = 0; index16 < 420; index16++) {
      const value4 = hashText(`w${index16}`);
      const value5 = -this.left + value4 % 9973 / 9973 * (900 + this.left);
      const value6 = 60 + (value4 >> 7) % 997 / 997 * 560;
      if (!(this.sea(value5, value6) < 16)) {
        context.fillStyle = `rgba(122,150,205,${.05 + (value4 >> 3) % 10 / 90})`;
        context.fillRect(value5, value6, 8 + value4 % 26, 1.3);
      }
    }
    context.strokeStyle = this.power.pier > .4 ? "rgba(255,190,110,0.75)" : "rgba(120,130,170,0.28)";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(130, 590);
    context.lineTo(-10, 520);
    context.stroke();
  }
  box(context, building) {
    const blockPower = this.power[building.d];
    const halfWidth = blockStepX * building.s;
    const halfDepth = blockStepY * building.s;
    const {
      x: centerX
    } = building;
    const baseY = building.y - building.base;
    const buildingHeight = building.h;
    if (building.kind === "tree") {
      this.tree(context, building, blockPower);
      return;
    }
    const drawFaces = (fillStyle, fillStyle2, fillStyle3) => {
      context.fillStyle = fillStyle;
      context.beginPath();
      context.moveTo(centerX - halfWidth, baseY - buildingHeight);
      context.lineTo(centerX, baseY - buildingHeight + halfDepth);
      context.lineTo(centerX, baseY + halfDepth);
      context.lineTo(centerX - halfWidth, baseY);
      context.fill();
      context.fillStyle = fillStyle2;
      context.beginPath();
      context.moveTo(centerX + halfWidth, baseY - buildingHeight);
      context.lineTo(centerX, baseY - buildingHeight + halfDepth);
      context.lineTo(centerX, baseY + halfDepth);
      context.lineTo(centerX + halfWidth, baseY);
      context.fill();
      context.fillStyle = fillStyle3;
      context.beginPath();
      context.moveTo(centerX, baseY - buildingHeight - halfDepth);
      context.lineTo(centerX + halfWidth, baseY - buildingHeight);
      context.lineTo(centerX, baseY - buildingHeight + halfDepth);
      context.lineTo(centerX - halfWidth, baseY - buildingHeight);
      context.fill();
    };
    const baseTint = building.kind === "crate" || building.kind === "house" ? building.tint : "#6a5a70";
    const shadeFactor = .86 + building.r * .3;
    drawFaces(mixMapColor("#0b0a12", baseTint, .42 * blockPower * shadeFactor), mixMapColor("#0e0c16", baseTint, .24 * blockPower * shadeFactor), mixMapColor("#100e1a", baseTint, .34 * blockPower * shadeFactor));
    let leftEdgeLight = .055;
    let rightEdgeLight = .03;
    for (const item26 of building.near) {
      const value4 = this.power[item26.d];
      if (!value4) {
        continue;
      }
      const value5 = value4 * Math.max(0, 1 - item26.k / 270) ** 1.5;
      if (item26.dx < 0) {
        leftEdgeLight += value5;
        rightEdgeLight += value5 * .25;
      } else {
        rightEdgeLight += value5;
        leftEdgeLight += value5 * .25;
      }
    }
    context.lineWidth = 1.15;
    context.lineCap = "round";
    const edgeColor = value6 => value6 < .1 ? `rgba(150,150,205,${.1 + value6 * 2.2})` : `rgba(255,${150 + Math.round(value6 * 60)},${64 + Math.round(value6 * 90)},${Math.min(1, .25 + value6 * 1.25)})`;
    context.strokeStyle = edgeColor(leftEdgeLight);
    context.beginPath();
    context.moveTo(centerX - halfWidth, baseY - buildingHeight + (buildingHeight > 24 ? buildingHeight * .75 : buildingHeight));
    context.lineTo(centerX - halfWidth, baseY - buildingHeight);
    context.lineTo(centerX, baseY - buildingHeight - halfDepth);
    context.stroke();
    context.strokeStyle = edgeColor(rightEdgeLight);
    context.beginPath();
    context.moveTo(centerX + halfWidth, baseY - buildingHeight + (buildingHeight > 24 ? buildingHeight * .75 : buildingHeight));
    context.lineTo(centerX + halfWidth, baseY - buildingHeight);
    context.lineTo(centerX, baseY - buildingHeight - halfDepth);
    context.stroke();
    if (blockPower > .1 && building.kind !== "crate") {
      this.windows(context, building, blockPower, halfWidth, halfDepth, baseY);
    }
    if (building.kind === "shop" && blockPower > .1) {
      context.fillStyle = building.r > .5 ? `rgba(255,70,50,${blockPower})` : `rgba(255,190,70,${blockPower})`;
      for (let index16 = 0; index16 < 4; index16++) {
        context.beginPath();
        context.arc(centerX - halfWidth * .8 + index16 * halfWidth * .5, baseY - buildingHeight + halfDepth * .5 + index16 % 2 * 3, 1.9, 0, 7);
        context.fill();
      }
    }
  }
  windows(context, building, blockPower, halfWidth, halfDepth, baseY) {
    const floorCount = Math.max(1, Math.floor(building.h / 7.5));
    const columnsPerFace = building.kind === "house" ? 2 : 4;
    let windowSeed = hashText(`${building.x}|${building.y}`);
    for (let index16 = 0; index16 < floorCount; index16++) {
      for (let index17 = 0; index17 < columnsPerFace * 2; index17++) {
        windowSeed = Math.imul(windowSeed, 1664525) + 1013904223 >>> 0;
        if (windowSeed % 100 > 52) {
          continue;
        }
        const matches = index17 < columnsPerFace;
        const ratio = (index17 % columnsPerFace + .5) / columnsPerFace;
        const value4 = matches ? building.x - halfWidth + ratio * halfWidth : building.x + ratio * halfWidth;
        const value5 = baseY - building.h + (matches ? ratio * halfDepth : halfDepth - ratio * halfDepth) + 4.5 + index16 * 7.5;
        const value6 = windowSeed % 7;
        context.fillStyle = value6 === 0 ? `rgba(190,226,255,${.9 * blockPower})` : value6 < 3 ? `rgba(255,226,170,${blockPower})` : `rgba(255,176,86,${(matches ? .95 : .7) * blockPower})`;
        context.fillRect(value4 - 1.7, value5, 3.2, 3.7);
      }
    }
  }
  tree(context, treeSite, blockPower) {
    const canopyY = treeSite.y - 6;
    const canopyRadius = 8 + treeSite.r * 7;
    context.fillStyle = mixMapColor("#0b0c12", "#2f7d4c", .75 * blockPower);
    context.beginPath();
    context.ellipse(treeSite.x, canopyY, canopyRadius, canopyRadius * .86, 0, 0, 7);
    context.fill();
    context.strokeStyle = blockPower > .3 ? `rgba(190,255,180,${.55 * blockPower})` : "rgba(150,170,205,0.2)";
    context.lineWidth = 1.1;
    context.beginPath();
    context.arc(treeSite.x, canopyY, canopyRadius * .95, Math.PI * 1.08, Math.PI * 1.7);
    context.stroke();
  }
  court(context, court) {
    const courtCenter = blockPositions[court.id];
    const blockPower = this.power[court.id];
    const projectCourtPoint = (first, second) => [courtCenter.x + (first - second) * blockStepX, courtCenter.y + (first + second) * blockStepY];
    const traceCourtRect = (x, y, z, w) => {
      context.beginPath();
      context.moveTo(...projectCourtPoint(x, y));
      context.lineTo(...projectCourtPoint(z, y));
      context.lineTo(...projectCourtPoint(z, w));
      context.lineTo(...projectCourtPoint(x, w));
      context.closePath();
    };
    const halfLength = 1.5;
    const halfWidth = .86;
    if (court.id === "crown") {
      this.tower(context, courtCenter, blockPower, court.palette.a);
    }
    const rooftopLift = raisedBlocks[court.id] ?? 0;
    context.save();
    context.translate(0, -rooftopLift);
    if (rooftopLift && court.id === "nineclouds") {
      context.fillStyle = mixMapColor("#0e0c16", "#6a5a70", .3 * blockPower);
      const [value4, value5] = projectCourtPoint(-halfLength, halfWidth);
      const [value6, value7] = projectCourtPoint(halfLength, halfWidth);
      const [value8, value9] = projectCourtPoint(halfLength, -halfWidth);
      context.beginPath();
      context.moveTo(value4, value5);
      context.lineTo(value6, value7);
      context.lineTo(value8, value9);
      context.lineTo(value8, value9 + rooftopLift);
      context.lineTo(value6, value7 + rooftopLift);
      context.lineTo(value4, value5 + rooftopLift);
      context.fill();
    }
    if (blockPower > .05) {
      context.shadowColor = court.palette.a;
      context.shadowBlur = 26 * this.k * blockPower;
    }
    traceCourtRect(-halfLength, -halfWidth, halfLength, halfWidth);
    context.fillStyle = mixMapColor("#15131f", court.palette.a, .95 * blockPower);
    context.fill();
    context.shadowBlur = 0;
    context.lineWidth = 1.6;
    context.strokeStyle = blockPower > .05 ? `rgba(255,250,238,${.35 + .65 * blockPower})` : "rgba(170,170,215,0.42)";
    traceCourtRect(-halfLength + .12, -halfWidth + .12, halfLength - .12, halfWidth - .12);
    context.stroke();
    context.beginPath();
    context.moveTo(...projectCourtPoint(0, -halfWidth + .12));
    context.lineTo(...projectCourtPoint(0, halfWidth - .12));
    context.stroke();
    for (const item26 of [-1, 1]) {
      context.beginPath();
      for (let index16 = 0; index16 <= 8; index16++) {
        const value10 = -Math.PI / 2 + index16 / 8 * Math.PI;
        const value11 = projectCourtPoint(item26 * (halfLength - .12) - item26 * Math.cos(value10) * .62, Math.sin(value10) * .6);
        if (index16) {
          context.lineTo(...value11);
        } else {
          context.moveTo(...value11);
        }
      }
      context.stroke();
    }
    for (const [item27, item28] of [[-halfLength, -halfWidth], [halfLength, -halfWidth], [halfLength, halfWidth], [-halfLength, halfWidth]]) {
      const [value12, value13] = projectCourtPoint(item27, item28);
      context.strokeStyle = blockPower > .05 ? "#caa27a" : "rgba(150,150,205,0.4)";
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(value12, value13);
      context.lineTo(value12, value13 - 30);
      context.stroke();
      if (blockPower > .05) {
        context.fillStyle = `rgba(255,246,228,${blockPower})`;
        context.shadowColor = streetOrange;
        context.shadowBlur = 14 * this.k;
        context.fillRect(value12 - 4, value13 - 33, 8, 4.4);
        context.shadowBlur = 0;
      }
    }
    context.restore();
  }
  tower(context, courtCenter, blockPower, courtColor) {
    const halfWidth = blockStepX * 1.7;
    const halfDepth = blockStepY * 1.7;
    const baseY = courtCenter.y + 10;
    const towerHeight = 102;
    context.fillStyle = mixMapColor("#0b0a12", courtColor, .2 * blockPower);
    context.beginPath();
    context.moveTo(courtCenter.x - halfWidth, baseY - towerHeight);
    context.lineTo(courtCenter.x, baseY - towerHeight + halfDepth);
    context.lineTo(courtCenter.x, baseY + halfDepth);
    context.lineTo(courtCenter.x - halfWidth, baseY);
    context.fill();
    context.fillStyle = mixMapColor("#0e0c16", courtColor, .1 * blockPower);
    context.beginPath();
    context.moveTo(courtCenter.x + halfWidth, baseY - towerHeight);
    context.lineTo(courtCenter.x, baseY - towerHeight + halfDepth);
    context.lineTo(courtCenter.x, baseY + halfDepth);
    context.lineTo(courtCenter.x + halfWidth, baseY);
    context.fill();
    for (let index16 = 0; index16 < 11; index16++) {
      for (let index17 = 0; index17 < 9; index17++) {
        const ratio = (index17 + .5) / 9;
        if (hashText(`${index17}/${index16}`) % 10 < 6) {
          context.fillStyle = `rgba(255,214,120,${.42 + .5 * blockPower})`;
          context.fillRect(courtCenter.x - halfWidth + ratio * halfWidth - 1.6, baseY - towerHeight + ratio * halfDepth + 7 + index16 * 8.4, 3.2, 4);
          context.fillStyle = `rgba(255,196,90,${.26 + .5 * blockPower})`;
          context.fillRect(courtCenter.x + ratio * halfWidth - 1.6, baseY - towerHeight + halfDepth - ratio * halfDepth + 7 + index16 * 8.4, 3.2, 4);
        }
      }
    }
    context.strokeStyle = "rgba(255,205,96,0.85)";
    context.lineWidth = 1.7;
    context.beginPath();
    context.moveTo(courtCenter.x - halfWidth, baseY);
    context.lineTo(courtCenter.x - halfWidth, baseY - towerHeight);
    context.lineTo(courtCenter.x, baseY - towerHeight - halfDepth);
    context.lineTo(courtCenter.x + halfWidth, baseY - towerHeight);
    context.lineTo(courtCenter.x + halfWidth, baseY);
    context.stroke();
  }
  wires(context) {
    for (const [connection, connection2] of connections) {
      const value4 = this.power[connection] > .5 && this.power[connection2] > .5;
      const value5 = this.power[connection] > .5 || this.power[connection2] > .5;
      context.strokeStyle = value4 ? "rgba(255,196,120,0.95)" : value5 ? "rgba(255,150,60,0.42)" : "rgba(150,150,205,0.2)";
      context.lineWidth = value4 ? 2 : 1.4;
      context.setLineDash(value4 ? [] : [3, 7]);
      context.beginPath();
      this.wire(context, connection, connection2, 1);
      context.stroke();
    }
    context.setLineDash([]);
  }
  wire(context, fromCourtId, toCourtId, progress) {
    const wireAnchor = value5 => ({
      x: blockPositions[value5].x,
      y: blockPositions[value5].y - (raisedBlocks[value5] ?? 0) - 28
    });
    const startPoint = wireAnchor(fromCourtId);
    const endPoint = wireAnchor(toCourtId);
    const controlPoint = {
      x: (startPoint.x + endPoint.x) / 2,
      y: (startPoint.y + endPoint.y) / 2 + 34
    };
    let pointOnWire = startPoint;
    for (let index16 = 0; index16 <= 18; index16++) {
      const value4 = index16 / 18 * progress;
      pointOnWire = {
        x: (1 - value4) ** 2 * startPoint.x + 2 * value4 * (1 - value4) * controlPoint.x + value4 * value4 * endPoint.x,
        y: (1 - value4) ** 2 * startPoint.y + 2 * value4 * (1 - value4) * controlPoint.y + value4 * value4 * endPoint.y
      };
      if (context) {
        if (index16) {
          context.lineTo(pointOnWire.x, pointOnWire.y);
        } else {
          context.moveTo(pointOnWire.x, pointOnWire.y);
        }
      }
    }
    return pointOnWire;
  }
  live() {
    const overlayContext = this.over;
    const {
      k: pixelsPerMapUnit,
      t: frameTimeSeconds
    } = this;
    overlayContext.setTransform(1, 0, 0, 1, 0, 0);
    overlayContext.clearRect(0, 0, this.w, this.h);
    overlayContext.setTransform(pixelsPerMapUnit, 0, 0, pixelsPerMapUnit, this.left * pixelsPerMapUnit, 0);
    connections.forEach(([item26, item27], index18) => {
      if (this.power[item26] < 1 || this.power[item27] < 1) {
        return;
      }
      const point = this.wire(null, item26, item27, (frameTimeSeconds * .32 + index18 * .37) % 1);
      overlayContext.fillStyle = "#fff6e4";
      overlayContext.shadowColor = streetOrange;
      overlayContext.shadowBlur = 10 * pixelsPerMapUnit;
      overlayContext.beginPath();
      overlayContext.arc(point.x, point.y, 2.6, 0, 7);
      overlayContext.fill();
      overlayContext.shadowBlur = 0;
    });
    const pierPower = this.power.pier;
    overlayContext.save();
    overlayContext.translate(18, 500);
    overlayContext.strokeStyle = pierPower > .5 ? "rgba(255,200,120,0.95)" : "rgba(140,150,200,0.36)";
    overlayContext.lineWidth = 1.5;
    overlayContext.beginPath();
    overlayContext.arc(0, 0, 42, 0, 7);
    overlayContext.moveTo(-15, 56);
    overlayContext.lineTo(0, 0);
    overlayContext.lineTo(15, 56);
    overlayContext.stroke();
    for (let index16 = 0; index16 < 10; index16++) {
      const value4 = frameTimeSeconds * .16 + index16 / 10 * Math.PI * 2;
      const value5 = Math.cos(value4) * 42;
      const value6 = Math.sin(value4) * 42;
      overlayContext.beginPath();
      overlayContext.moveTo(0, 0);
      overlayContext.lineTo(value5, value6);
      overlayContext.stroke();
      overlayContext.fillStyle = pierPower > .5 ? index16 % 2 ? "#ff6350" : "#ffe2a8" : "#2a2840";
      overlayContext.beginPath();
      overlayContext.arc(value5, value6, 3.4, 0, 7);
      overlayContext.fill();
    }
    overlayContext.restore();
    for (let index17 = 0; index17 < 26; index17++) {
      const value7 = (-40 + index17 * 4) * 6;
      const value8 = (frameTimeSeconds * (.9 + index17 % 5 * .16) + index17 * 7.3) % 60 - 30;
      const value9 = index17 % 2 ? 1 : -1;
      const value10 = value8 * value9;
      const value11 = 675 + (value10 - value7 / 4) * blockStepX;
      const value12 = 560 + (value10 + value7 / 4) * blockStepY;
      if (!(this.sea(value11, value12) > -14 || value12 < 330)) {
        overlayContext.fillStyle = value9 > 0 ? "rgba(255,92,70,0.85)" : "rgba(255,240,206,0.9)";
        overlayContext.fillRect(value11, value12, 3.4, 1.8);
        overlayContext.fillRect(value11 + 4.6 * value9, value12 + 2.3, 2.4, 1.5);
      }
    }
    if (this.calm || Math.sin(frameTimeSeconds * 2.4) > 0) {
      overlayContext.fillStyle = "#ff3d5a";
      overlayContext.shadowColor = "#ff3d5a";
      overlayContext.shadowBlur = 9 * pixelsPerMapUnit;
      overlayContext.beginPath();
      overlayContext.arc(blockPositions.crown.x, blockPositions.crown.y - 146, 2.4, 0, 7);
      overlayContext.fill();
      overlayContext.shadowBlur = 0;
    }
  }
}

export { CityRenderer }
