// City map, challenge, recruitment and ending. See issues 107, 108.

import { blockPositions, blockStepX, blockStepY, blockStyles, connections, hexChannels, houseColors, mixMapColor, raisedBlocks, shippingContainerColors, streetOrange } from './layout.js'
import { hashText } from '../../../match/math.js'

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
    const apply3 = value4 => {
      if (this.alive) {
        this.raf = requestAnimationFrame(apply3);
        this.t = value4 / 1e3;
        this.live();
      }
    };
    this.raf = requestAnimationFrame(apply3);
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
  resize(value4, value5, value6, value7, left) {
    this.k = value6 * value7;
    this.w = value4 * value7;
    this.h = value5 * value7;
    this.left = left;
    for (const item29 of [this.base, this.top]) {
      item29.width = Math.round(this.w);
      item29.height = Math.round(this.h);
    }
    this.draw();
  }
  ignite(first, second) {
    const value4 = this.calm ? [[0, 0], [260, .5], [520, 1]] : [[0, 0], [90, .55], [170, 0], [420, .85], [500, .12], [640, .3], [760, 1]];
    this.power[first] = 0;
    for (const [item29, item30] of value4) {
      setTimeout(() => {
        if (this.alive) {
          this.power[first] = item30;
          this.draw();
        }
      }, item29);
    }
    setTimeout(() => {
      if (this.alive) {
        second?.();
      }
    }, value4.at(-1)[0] + 100);
  }
  lay() {
    const items = this.courts.map(record => record.id);
    for (let index16 = -70; index16 < 90; index16++) {
      for (let index17 = -70; index17 < 90; index17++) {
        const value4 = 675 + (index17 - index16) * blockStepX;
        const value5 = 560 + (index17 + index16) * blockStepY;
        if (value4 < -1300 || value4 > 2700 || value5 < 40 || value5 > 1700) {
          continue;
        }
        const ratio = hashText(`${index17},${index16}`) % 1e3 / 1e3;
        const ratio2 = hashText(`${index16}:${index17}`) % 1e3 / 1e3;
        const values2 = items.map(item29 => ({
          d: item29,
          k: Math.hypot((value4 - blockPositions[item29].x) * .62, value5 - blockPositions[item29].y),
          dx: blockPositions[item29].x - value4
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
        const minValue2 = Math.min(...items.map(item29 => {
          const value9 = value5 - (blockPositions[item29].y - (raisedBlocks[item29] ?? 0));
          if (value9 > 0 && Math.abs(value4 - blockPositions[item29].x) < 88) {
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
  sea(first, second) {
    return 300 - first * .5 + (first < 330 ? 175 : 0) - (second - 60);
  }
  draw() {
    const {
      g: drawing,
      k: value4
    } = this;
    drawing.setTransform(1, 0, 0, 1, 0, 0);
    drawing.fillStyle = "#08070d";
    drawing.fillRect(0, 0, this.w, this.h);
    drawing.setTransform(value4, 0, 0, value4, this.left * value4, 0);
    this.water(drawing);
    drawing.globalCompositeOperation = "lighter";
    for (const court of this.courts) {
      const value5 = this.power[court.id];
      if (value5 <= 0) {
        continue;
      }
      const point = blockPositions[court.id];
      const value6 = hexChannels(mixMapColor(streetOrange, court.palette.a, .3).replace(/^rgb\((\d+),(\d+),(\d+)\)$/, (x, y, z, w) => `#${[y, z, w].map(item29 => Number(item29).toString(16).padStart(2, "0")).join("")}`));
      drawing.save();
      drawing.translate(point.x, point.y);
      drawing.scale(1, .56);
      const radialGradient = drawing.createRadialGradient(0, 0, 0, 0, 0, 330);
      radialGradient.addColorStop(0, `rgba(${value6.join(",")},${.62 * value5})`);
      radialGradient.addColorStop(.35, `rgba(${value6.join(",")},${.3 * value5})`);
      radialGradient.addColorStop(1, `rgba(${value6.join(",")},0)`);
      drawing.fillStyle = radialGradient;
      drawing.fillRect(-340, -340, 680, 680);
      drawing.restore();
    }
    drawing.globalCompositeOperation = "source-over";
    for (const lamp of this.lamps) {
      const value7 = this.power[lamp.d];
      drawing.fillStyle = value7 > .05 ? `rgba(255,196,120,${.85 * value7})` : "rgba(120,120,170,0.13)";
      drawing.fillRect(lamp.x - 1.3, lamp.y - 1.3, 2.6, 2.6);
    }
    let result2 = 0;
    const values2 = this.courts.filter(record => record.id !== "crown").map(record => ({
      y: blockPositions[record.id].y,
      c: record
    })).sort((left, right) => left.y - right.y);
    for (const boxe of this.boxes) {
      for (; result2 < values2.length && values2[result2].y < boxe.y;) {
        this.court(drawing, values2[result2++].c);
      }
      this.box(drawing, boxe);
    }
    for (; result2 < values2.length;) {
      this.court(drawing, values2[result2++].c);
    }
    const linearGradient = drawing.createLinearGradient(0, 40, 0, 330);
    linearGradient.addColorStop(0, "#08070d");
    linearGradient.addColorStop(1, "rgba(8,7,13,0)");
    drawing.fillStyle = linearGradient;
    drawing.fillRect(-this.left - 10, 0, this.w / value4 + 20, 330);
    this.court(drawing, this.courts.find(record => record.id === "crown"));
    this.wires(drawing);
  }
  water(drawing) {
    for (let index16 = 0; index16 < 420; index16++) {
      const value4 = hashText(`w${index16}`);
      const value5 = -this.left + value4 % 9973 / 9973 * (900 + this.left);
      const value6 = 60 + (value4 >> 7) % 997 / 997 * 560;
      if (!(this.sea(value5, value6) < 16)) {
        drawing.fillStyle = `rgba(122,150,205,${.05 + (value4 >> 3) % 10 / 90})`;
        drawing.fillRect(value5, value6, 8 + value4 % 26, 1.3);
      }
    }
    drawing.strokeStyle = this.power.pier > .4 ? "rgba(255,190,110,0.75)" : "rgba(120,130,170,0.28)";
    drawing.lineWidth = 3;
    drawing.beginPath();
    drawing.moveTo(130, 590);
    drawing.lineTo(-10, 520);
    drawing.stroke();
  }
  box(drawing, second) {
    const value4 = this.power[second.d];
    const value5 = blockStepX * second.s;
    const value6 = blockStepY * second.s;
    const {
      x: second2
    } = second;
    const value7 = second.y - second.base;
    const value8 = second.h;
    if (second.kind === "tree") {
      this.tree(drawing, second, value4);
      return;
    }
    const apply3 = (fillStyle, fillStyle2, fillStyle3) => {
      drawing.fillStyle = fillStyle;
      drawing.beginPath();
      drawing.moveTo(second2 - value5, value7 - value8);
      drawing.lineTo(second2, value7 - value8 + value6);
      drawing.lineTo(second2, value7 + value6);
      drawing.lineTo(second2 - value5, value7);
      drawing.fill();
      drawing.fillStyle = fillStyle2;
      drawing.beginPath();
      drawing.moveTo(second2 + value5, value7 - value8);
      drawing.lineTo(second2, value7 - value8 + value6);
      drawing.lineTo(second2, value7 + value6);
      drawing.lineTo(second2 + value5, value7);
      drawing.fill();
      drawing.fillStyle = fillStyle3;
      drawing.beginPath();
      drawing.moveTo(second2, value7 - value8 - value6);
      drawing.lineTo(second2 + value5, value7 - value8);
      drawing.lineTo(second2, value7 - value8 + value6);
      drawing.lineTo(second2 - value5, value7 - value8);
      drawing.fill();
    };
    const value9 = second.kind === "crate" || second.kind === "house" ? second.tint : "#6a5a70";
    const value10 = .86 + second.r * .3;
    apply3(mixMapColor("#0b0a12", value9, .42 * value4 * value10), mixMapColor("#0e0c16", value9, .24 * value4 * value10), mixMapColor("#100e1a", value9, .34 * value4 * value10));
    let result2 = .055;
    let result3 = .03;
    for (const item29 of second.near) {
      const value11 = this.power[item29.d];
      if (!value11) {
        continue;
      }
      const value12 = value11 * Math.max(0, 1 - item29.k / 270) ** 1.5;
      if (item29.dx < 0) {
        result2 += value12;
        result3 += value12 * .25;
      } else {
        result3 += value12;
        result2 += value12 * .25;
      }
    }
    drawing.lineWidth = 1.15;
    drawing.lineCap = "round";
    const apply4 = value13 => value13 < .1 ? `rgba(150,150,205,${.1 + value13 * 2.2})` : `rgba(255,${150 + Math.round(value13 * 60)},${64 + Math.round(value13 * 90)},${Math.min(1, .25 + value13 * 1.25)})`;
    drawing.strokeStyle = apply4(result2);
    drawing.beginPath();
    drawing.moveTo(second2 - value5, value7 - value8 + (value8 > 24 ? value8 * .75 : value8));
    drawing.lineTo(second2 - value5, value7 - value8);
    drawing.lineTo(second2, value7 - value8 - value6);
    drawing.stroke();
    drawing.strokeStyle = apply4(result3);
    drawing.beginPath();
    drawing.moveTo(second2 + value5, value7 - value8 + (value8 > 24 ? value8 * .75 : value8));
    drawing.lineTo(second2 + value5, value7 - value8);
    drawing.lineTo(second2, value7 - value8 - value6);
    drawing.stroke();
    if (value4 > .1 && second.kind !== "crate") {
      this.windows(drawing, second, value4, value5, value6, value7);
    }
    if (second.kind === "shop" && value4 > .1) {
      drawing.fillStyle = second.r > .5 ? `rgba(255,70,50,${value4})` : `rgba(255,190,70,${value4})`;
      for (let index16 = 0; index16 < 4; index16++) {
        drawing.beginPath();
        drawing.arc(second2 - value5 * .8 + index16 * value5 * .5, value7 - value8 + value6 * .5 + index16 % 2 * 3, 1.9, 0, 7);
        drawing.fill();
      }
    }
  }
  windows(drawing, point, value4, value5, value6, value7) {
    const maxValue = Math.max(1, Math.floor(point.h / 7.5));
    const value8 = point.kind === "house" ? 2 : 4;
    let result2 = hashText(`${point.x}|${point.y}`);
    for (let index16 = 0; index16 < maxValue; index16++) {
      for (let index17 = 0; index17 < value8 * 2; index17++) {
        result2 = Math.imul(result2, 1664525) + 1013904223 >>> 0;
        if (result2 % 100 > 52) {
          continue;
        }
        const matches = index17 < value8;
        const ratio = (index17 % value8 + .5) / value8;
        const value9 = matches ? point.x - value5 + ratio * value5 : point.x + ratio * value5;
        const value10 = value7 - point.h + (matches ? ratio * value6 : value6 - ratio * value6) + 4.5 + index16 * 7.5;
        const value11 = result2 % 7;
        drawing.fillStyle = value11 === 0 ? `rgba(190,226,255,${.9 * value4})` : value11 < 3 ? `rgba(255,226,170,${value4})` : `rgba(255,176,86,${(matches ? .95 : .7) * value4})`;
        drawing.fillRect(value9 - 1.7, value10, 3.2, 3.7);
      }
    }
  }
  tree(x, point, z) {
    const value4 = point.y - 6;
    const value5 = 8 + point.r * 7;
    x.fillStyle = mixMapColor("#0b0c12", "#2f7d4c", .75 * z);
    x.beginPath();
    x.ellipse(point.x, value4, value5, value5 * .86, 0, 0, 7);
    x.fill();
    x.strokeStyle = z > .3 ? `rgba(190,255,180,${.55 * z})` : "rgba(150,170,205,0.2)";
    x.lineWidth = 1.1;
    x.beginPath();
    x.arc(point.x, value4, value5 * .95, Math.PI * 1.08, Math.PI * 1.7);
    x.stroke();
  }
  court(drawing, record) {
    const point = blockPositions[record.id];
    const value4 = this.power[record.id];
    const apply3 = (first, second) => [point.x + (first - second) * blockStepX, point.y + (first + second) * blockStepY];
    const apply4 = (x, y, z, w) => {
      drawing.beginPath();
      drawing.moveTo(...apply3(x, y));
      drawing.lineTo(...apply3(z, y));
      drawing.lineTo(...apply3(z, w));
      drawing.lineTo(...apply3(x, w));
      drawing.closePath();
    };
    const value5 = 1.5;
    const value6 = .86;
    if (record.id === "crown") {
      this.tower(drawing, point, value4, record.palette.a);
    }
    const value7 = raisedBlocks[record.id] ?? 0;
    drawing.save();
    drawing.translate(0, -value7);
    if (value7 && record.id === "nineclouds") {
      drawing.fillStyle = mixMapColor("#0e0c16", "#6a5a70", .3 * value4);
      const [value8, value9] = apply3(-value5, value6);
      const [value10, value11] = apply3(value5, value6);
      const [value12, value13] = apply3(value5, -value6);
      drawing.beginPath();
      drawing.moveTo(value8, value9);
      drawing.lineTo(value10, value11);
      drawing.lineTo(value12, value13);
      drawing.lineTo(value12, value13 + value7);
      drawing.lineTo(value10, value11 + value7);
      drawing.lineTo(value8, value9 + value7);
      drawing.fill();
    }
    if (value4 > .05) {
      drawing.shadowColor = record.palette.a;
      drawing.shadowBlur = 26 * this.k * value4;
    }
    apply4(-value5, -value6, value5, value6);
    drawing.fillStyle = mixMapColor("#15131f", record.palette.a, .95 * value4);
    drawing.fill();
    drawing.shadowBlur = 0;
    drawing.lineWidth = 1.6;
    drawing.strokeStyle = value4 > .05 ? `rgba(255,250,238,${.35 + .65 * value4})` : "rgba(170,170,215,0.42)";
    apply4(-value5 + .12, -value6 + .12, value5 - .12, value6 - .12);
    drawing.stroke();
    drawing.beginPath();
    drawing.moveTo(...apply3(0, -value6 + .12));
    drawing.lineTo(...apply3(0, value6 - .12));
    drawing.stroke();
    for (const item29 of [-1, 1]) {
      drawing.beginPath();
      for (let index16 = 0; index16 <= 8; index16++) {
        const value14 = -Math.PI / 2 + index16 / 8 * Math.PI;
        const value15 = apply3(item29 * (value5 - .12) - item29 * Math.cos(value14) * .62, Math.sin(value14) * .6);
        if (index16) {
          drawing.lineTo(...value15);
        } else {
          drawing.moveTo(...value15);
        }
      }
      drawing.stroke();
    }
    for (const [item30, item31] of [[-value5, -value6], [value5, -value6], [value5, value6], [-value5, value6]]) {
      const [value16, value17] = apply3(item30, item31);
      drawing.strokeStyle = value4 > .05 ? "#caa27a" : "rgba(150,150,205,0.4)";
      drawing.lineWidth = 1.5;
      drawing.beginPath();
      drawing.moveTo(value16, value17);
      drawing.lineTo(value16, value17 - 30);
      drawing.stroke();
      if (value4 > .05) {
        drawing.fillStyle = `rgba(255,246,228,${value4})`;
        drawing.shadowColor = streetOrange;
        drawing.shadowBlur = 14 * this.k;
        drawing.fillRect(value16 - 4, value17 - 33, 8, 4.4);
        drawing.shadowBlur = 0;
      }
    }
    drawing.restore();
  }
  tower(drawing, point, z, w) {
    const value4 = blockStepX * 1.7;
    const value5 = blockStepY * 1.7;
    const value6 = point.y + 10;
    const value7 = 102;
    drawing.fillStyle = mixMapColor("#0b0a12", w, .2 * z);
    drawing.beginPath();
    drawing.moveTo(point.x - value4, value6 - value7);
    drawing.lineTo(point.x, value6 - value7 + value5);
    drawing.lineTo(point.x, value6 + value5);
    drawing.lineTo(point.x - value4, value6);
    drawing.fill();
    drawing.fillStyle = mixMapColor("#0e0c16", w, .1 * z);
    drawing.beginPath();
    drawing.moveTo(point.x + value4, value6 - value7);
    drawing.lineTo(point.x, value6 - value7 + value5);
    drawing.lineTo(point.x, value6 + value5);
    drawing.lineTo(point.x + value4, value6);
    drawing.fill();
    for (let index16 = 0; index16 < 11; index16++) {
      for (let index17 = 0; index17 < 9; index17++) {
        const ratio = (index17 + .5) / 9;
        if (hashText(`${index17}/${index16}`) % 10 < 6) {
          drawing.fillStyle = `rgba(255,214,120,${.42 + .5 * z})`;
          drawing.fillRect(point.x - value4 + ratio * value4 - 1.6, value6 - value7 + ratio * value5 + 7 + index16 * 8.4, 3.2, 4);
          drawing.fillStyle = `rgba(255,196,90,${.26 + .5 * z})`;
          drawing.fillRect(point.x + ratio * value4 - 1.6, value6 - value7 + value5 - ratio * value5 + 7 + index16 * 8.4, 3.2, 4);
        }
      }
    }
    drawing.strokeStyle = "rgba(255,205,96,0.85)";
    drawing.lineWidth = 1.7;
    drawing.beginPath();
    drawing.moveTo(point.x - value4, value6);
    drawing.lineTo(point.x - value4, value6 - value7);
    drawing.lineTo(point.x, value6 - value7 - value5);
    drawing.lineTo(point.x + value4, value6 - value7);
    drawing.lineTo(point.x + value4, value6);
    drawing.stroke();
  }
  wires(value4) {
    for (const [connection, connection2] of connections) {
      const value5 = this.power[connection] > .5 && this.power[connection2] > .5;
      const value6 = this.power[connection] > .5 || this.power[connection2] > .5;
      value4.strokeStyle = value5 ? "rgba(255,196,120,0.95)" : value6 ? "rgba(255,150,60,0.42)" : "rgba(150,150,205,0.2)";
      value4.lineWidth = value5 ? 2 : 1.4;
      value4.setLineDash(value5 ? [] : [3, 7]);
      value4.beginPath();
      this.wire(value4, connection, connection2, 1);
      value4.stroke();
    }
    value4.setLineDash([]);
  }
  wire(drawing, y, z, w) {
    const apply3 = value5 => ({
      x: blockPositions[value5].x,
      y: blockPositions[value5].y - (raisedBlocks[value5] ?? 0) - 28
    });
    const point = apply3(y);
    const point2 = apply3(z);
    const point3 = {
      x: (point.x + point2.x) / 2,
      y: (point.y + point2.y) / 2 + 34
    };
    let point4 = point;
    for (let index16 = 0; index16 <= 18; index16++) {
      const value4 = index16 / 18 * w;
      point4 = {
        x: (1 - value4) ** 2 * point.x + 2 * value4 * (1 - value4) * point3.x + value4 * value4 * point2.x,
        y: (1 - value4) ** 2 * point.y + 2 * value4 * (1 - value4) * point3.y + value4 * value4 * point2.y
      };
      if (drawing) {
        if (index16) {
          drawing.lineTo(point4.x, point4.y);
        } else {
          drawing.moveTo(point4.x, point4.y);
        }
      }
    }
    return point4;
  }
  live() {
    const drawing = this.over;
    const {
      k: value4,
      t: value5
    } = this;
    drawing.setTransform(1, 0, 0, 1, 0, 0);
    drawing.clearRect(0, 0, this.w, this.h);
    drawing.setTransform(value4, 0, 0, value4, this.left * value4, 0);
    connections.forEach(([item29, item30], index18) => {
      if (this.power[item29] < 1 || this.power[item30] < 1) {
        return;
      }
      const point = this.wire(null, item29, item30, (value5 * .32 + index18 * .37) % 1);
      drawing.fillStyle = "#fff6e4";
      drawing.shadowColor = streetOrange;
      drawing.shadowBlur = 10 * value4;
      drawing.beginPath();
      drawing.arc(point.x, point.y, 2.6, 0, 7);
      drawing.fill();
      drawing.shadowBlur = 0;
    });
    const pier = this.power.pier;
    drawing.save();
    drawing.translate(18, 500);
    drawing.strokeStyle = pier > .5 ? "rgba(255,200,120,0.95)" : "rgba(140,150,200,0.36)";
    drawing.lineWidth = 1.5;
    drawing.beginPath();
    drawing.arc(0, 0, 42, 0, 7);
    drawing.moveTo(-15, 56);
    drawing.lineTo(0, 0);
    drawing.lineTo(15, 56);
    drawing.stroke();
    for (let index16 = 0; index16 < 10; index16++) {
      const value6 = value5 * .16 + index16 / 10 * Math.PI * 2;
      const value7 = Math.cos(value6) * 42;
      const value8 = Math.sin(value6) * 42;
      drawing.beginPath();
      drawing.moveTo(0, 0);
      drawing.lineTo(value7, value8);
      drawing.stroke();
      drawing.fillStyle = pier > .5 ? index16 % 2 ? "#ff6350" : "#ffe2a8" : "#2a2840";
      drawing.beginPath();
      drawing.arc(value7, value8, 3.4, 0, 7);
      drawing.fill();
    }
    drawing.restore();
    for (let index17 = 0; index17 < 26; index17++) {
      const value9 = (-40 + index17 * 4) * 6;
      const value10 = (value5 * (.9 + index17 % 5 * .16) + index17 * 7.3) % 60 - 30;
      const value11 = index17 % 2 ? 1 : -1;
      const value12 = value10 * value11;
      const value13 = 675 + (value12 - value9 / 4) * blockStepX;
      const value14 = 560 + (value12 + value9 / 4) * blockStepY;
      if (!(this.sea(value13, value14) > -14 || value14 < 330)) {
        drawing.fillStyle = value11 > 0 ? "rgba(255,92,70,0.85)" : "rgba(255,240,206,0.9)";
        drawing.fillRect(value13, value14, 3.4, 1.8);
        drawing.fillRect(value13 + 4.6 * value11, value14 + 2.3, 2.4, 1.5);
      }
    }
    if (this.calm || Math.sin(value5 * 2.4) > 0) {
      drawing.fillStyle = "#ff3d5a";
      drawing.shadowColor = "#ff3d5a";
      drawing.shadowBlur = 9 * value4;
      drawing.beginPath();
      drawing.arc(blockPositions.crown.x, blockPositions.crown.y - 146, 2.4, 0, 7);
      drawing.fill();
      drawing.shadowBlur = 0;
    }
  }
}

export { CityRenderer }
