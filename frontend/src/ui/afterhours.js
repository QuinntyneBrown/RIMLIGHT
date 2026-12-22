// City map, challenge, recruitment and ending. See issues 107, 108.

import { hashText } from '../match/math.js'
import { MenuFocusLayer, focusHelper11, useGameApp, useGameUiContext, useMenuViewport } from './navigation/focus.js'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { jsx } from 'preact/jsx-runtime'
import { classNames, cssVariables } from './shared/styles.js'
import { seasonHelper1, seasonHelper10, seasonHelper11, seasonHelper12, seasonHelper13, seasonHelper15, seasonHelper2, seasonHelper4, seasonHelper5, seasonHelper6, seasonHelper8, seasonHelper9, seasonSettings1, seasonTable1, seasonTable4, seasonTable5 } from '../campaign/season.js'
import { athleteAccent, crewForAthlete } from './shared/ratings.js'
import { Fragment } from 'preact'
import { MenuSlab } from './shared/slab.js'
import { FittedMenuText } from './loading.js'
import { AthletePortrait } from './shared/athletes.js'
import { difficultyNames } from '../catalog/rules.js'
import { ConfirmDialog } from './shared/confirmation.js'
import { RosterWall, athleteFocusId, athleteIdFromFocus } from './shared/roster-wall.js'
import { MenuButton } from './shared/controls.js'
import { iconsHelper1 } from './icons.js'
import { OptionRow } from './shared/options.js'
import { AthleteSheet, NicknameCard } from './shared/player.js'
import { launchSetup } from '../modes/pickup/setup.js'
import { CompareRatings } from './shared/compare.js'
import { WordMenu } from './shared/words.js'

const afterhoursLimit1 = 33;
const afterhoursLimit2 = 16.5;
const afterhoursHelper1 = value => afterhoursSettings2[value] ?? 0;
const afterhoursSettings1 = {
  deepend: {
    x: 232,
    y: 880
  },
  underline: {
    x: 640,
    y: 905
  },
  nineclouds: {
    x: 1040,
    y: 850
  },
  pier: {
    x: 150,
    y: 590
  },
  morro: {
    x: 588,
    y: 640
  },
  mirage: {
    x: 1092,
    y: 575
  },
  icebox: {
    x: 402,
    y: 388
  },
  lantern: {
    x: 800,
    y: 452
  },
  glasshouse: {
    x: 1128,
    y: 318
  },
  crown: {
    x: 770,
    y: 236
  }
};
const afterhoursTable1 = [["deepend", "pier"], ["deepend", "underline"], ["underline", "nineclouds"], ["underline", "morro"], ["nineclouds", "mirage"], ["pier", "icebox"], ["morro", "lantern"], ["mirage", "glasshouse"], ["icebox", "crown"], ["lantern", "crown"], ["glasshouse", "crown"]];
const afterhoursSettings2 = {
  crown: 92,
  nineclouds: 58
};
const afterhoursSettings3 = {
  deepend: {
    kind: "block",
    h: [12, 34],
    fill: .72
  },
  underline: {
    kind: "block",
    h: [22, 62],
    fill: .86
  },
  nineclouds: {
    kind: "tower",
    h: [60, 178],
    fill: .8
  },
  pier: {
    kind: "shed",
    h: [8, 18],
    fill: .5
  },
  morro: {
    kind: "house",
    h: [9, 20],
    fill: .95
  },
  mirage: {
    kind: "shed",
    h: [6, 16],
    fill: .24
  },
  icebox: {
    kind: "crate",
    h: [8, 30],
    fill: .8
  },
  lantern: {
    kind: "shop",
    h: [12, 26],
    fill: .94
  },
  glasshouse: {
    kind: "tree",
    h: [8, 20],
    fill: .62
  },
  crown: {
    kind: "tower",
    h: [70, 200],
    fill: .86
  }
};
const afterhoursTable2 = ["#ff701d", "#3f8fb0", "#b8453a", "#d9c24a", "#4e6a86"];
const afterhoursTable3 = ["#ffd21f", "#1b9fe4", "#ff6f91", "#54c06a", "#ff8c42", "#efe6d2"];
const afterhoursHelper2 = values => [1, 3, 5].map(item => parseInt(values.slice(item, item + 2), 16));
const afterhoursHelper3 = (x, y, z) => {
  const items = afterhoursHelper2(x);
  const value = afterhoursHelper2(y);
  return `rgb(${items.map((item, index) => Math.round(item + (value[index] - item) * z)).join(",")})`;
};
const afterhoursText1 = "#ff8a1f";
class AfterhoursController1 {
  constructor(base, top, courts2, value4, calm) {
    this.base = base;
    this.top = top;
    this.courts = courts2;
    this.calm = calm;
    this.g = base.getContext("2d");
    this.over = top.getContext("2d");
    this.power = Object.fromEntries(courts2.map(record => [record.id, value4.includes(record.id) ? 1 : 0]));
    this.lay();
    const apply3 = value5 => {
      if (this.alive) {
        this.raf = requestAnimationFrame(apply3);
        this.t = value5 / 1e3;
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
        const value4 = 675 + (index17 - index16) * afterhoursLimit1;
        const value5 = 560 + (index17 + index16) * afterhoursLimit2;
        if (value4 < -1300 || value4 > 2700 || value5 < 40 || value5 > 1700) {
          continue;
        }
        const ratio = hashText(`${index17},${index16}`) % 1e3 / 1e3;
        const ratio2 = hashText(`${index16}:${index17}`) % 1e3 / 1e3;
        const values2 = items.map(item29 => ({
          d: item29,
          k: Math.hypot((value4 - afterhoursSettings1[item29].x) * .62, value5 - afterhoursSettings1[item29].y),
          dx: afterhoursSettings1[item29].x - value4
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
        const value7 = afterhoursSettings3[value6];
        const minValue = Math.min(1, values2[0].k / 190);
        if (ratio2 > value7.fill * (.62 + .38 * minValue)) {
          continue;
        }
        const value8 = value6 === "crown" || value6 === "nineclouds" ? Math.max(.28, 1 - values2[0].k / 260) : 1;
        const minValue2 = Math.min(...items.map(item29 => {
          const value10 = value5 - (afterhoursSettings1[item29].y - (afterhoursSettings2[item29] ?? 0));
          if (value10 > 0 && Math.abs(value4 - afterhoursSettings1[item29].x) < 88) {
            return value10 - 34;
          }
          return 999;
        }));
        const maxValue = Math.max(5, Math.min(minValue2, value7.h[0] + (value7.h[1] - value7.h[0]) * ratio * value8));
        const value9 = Math.max(0, 1 - Math.hypot((value4 - afterhoursSettings1.morro.x) * .6, value5 - afterhoursSettings1.morro.y) / 170) * 46;
        this.boxes.push({
          x: value4,
          y: value5,
          s: value7.kind === "house" ? .74 : value7.kind === "crate" ? .82 : .86,
          h: maxValue,
          kind: value7.kind,
          r: ratio,
          d: value6,
          base: value6 === "morro" ? value9 : 0,
          tint: value7.kind === "crate" ? afterhoursTable2[Math.floor(ratio2 * 97) % afterhoursTable2.length] : value7.kind === "house" ? afterhoursTable3[Math.floor(ratio2 * 97) % afterhoursTable3.length] : "#ffffff",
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
      const point = afterhoursSettings1[court.id];
      const value6 = afterhoursHelper2(afterhoursHelper3(afterhoursText1, court.palette.a, .3).replace(/^rgb\((\d+),(\d+),(\d+)\)$/, (x, y, z, w) => `#${[y, z, w].map(item29 => Number(item29).toString(16).padStart(2, "0")).join("")}`));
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
      y: afterhoursSettings1[record.id].y,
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
    const value5 = afterhoursLimit1 * second.s;
    const value6 = afterhoursLimit2 * second.s;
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
    apply3(afterhoursHelper3("#0b0a12", value9, .42 * value4 * value10), afterhoursHelper3("#0e0c16", value9, .24 * value4 * value10), afterhoursHelper3("#100e1a", value9, .34 * value4 * value10));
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
    x.fillStyle = afterhoursHelper3("#0b0c12", "#2f7d4c", .75 * z);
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
    const point = afterhoursSettings1[record.id];
    const value4 = this.power[record.id];
    const apply3 = (first, second) => [point.x + (first - second) * afterhoursLimit1, point.y + (first + second) * afterhoursLimit2];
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
    const value7 = afterhoursSettings2[record.id] ?? 0;
    drawing.save();
    drawing.translate(0, -value7);
    if (value7 && record.id === "nineclouds") {
      drawing.fillStyle = afterhoursHelper3("#0e0c16", "#6a5a70", .3 * value4);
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
    drawing.fillStyle = afterhoursHelper3("#15131f", record.palette.a, .95 * value4);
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
        drawing.shadowColor = afterhoursText1;
        drawing.shadowBlur = 14 * this.k;
        drawing.fillRect(value16 - 4, value17 - 33, 8, 4.4);
        drawing.shadowBlur = 0;
      }
    }
    drawing.restore();
  }
  tower(drawing, point, z, w) {
    const value4 = afterhoursLimit1 * 1.7;
    const value5 = afterhoursLimit2 * 1.7;
    const value6 = point.y + 10;
    const value7 = 102;
    drawing.fillStyle = afterhoursHelper3("#0b0a12", w, .2 * z);
    drawing.beginPath();
    drawing.moveTo(point.x - value4, value6 - value7);
    drawing.lineTo(point.x, value6 - value7 + value5);
    drawing.lineTo(point.x, value6 + value5);
    drawing.lineTo(point.x - value4, value6);
    drawing.fill();
    drawing.fillStyle = afterhoursHelper3("#0e0c16", w, .1 * z);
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
    for (const [item29, item30] of afterhoursTable1) {
      const value5 = this.power[item29] > .5 && this.power[item30] > .5;
      const value6 = this.power[item29] > .5 || this.power[item30] > .5;
      value4.strokeStyle = value5 ? "rgba(255,196,120,0.95)" : value6 ? "rgba(255,150,60,0.42)" : "rgba(150,150,205,0.2)";
      value4.lineWidth = value5 ? 2 : 1.4;
      value4.setLineDash(value5 ? [] : [3, 7]);
      value4.beginPath();
      this.wire(value4, item29, item30, 1);
      value4.stroke();
    }
    value4.setLineDash([]);
  }
  wire(drawing, y, z, w) {
    const apply3 = value5 => ({
      x: afterhoursSettings1[value5].x,
      y: afterhoursSettings1[value5].y - (afterhoursSettings2[value5] ?? 0) - 28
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
    afterhoursTable1.forEach(([item29, item30], index18) => {
      if (this.power[item29] < 1 || this.power[item30] < 1) {
        return;
      }
      const point = this.wire(null, item29, item30, (value5 * .32 + index18 * .37) % 1);
      drawing.fillStyle = "#fff6e4";
      drawing.shadowColor = afterhoursText1;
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
      const value13 = 675 + (value12 - value9 / 4) * afterhoursLimit1;
      const value14 = 560 + (value12 + value9 / 4) * afterhoursLimit2;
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
      drawing.arc(afterhoursSettings1.crown.x, afterhoursSettings1.crown.y - 146, 2.4, 0, 7);
      drawing.fill();
      drawing.shadowBlur = 0;
    }
  }
}
const afterhoursLimit3 = 610;
const afterhoursLimit4 = 1350;
const afterhoursLimit5 = 1500;
const afterhoursLimit6 = 720;
const afterhoursLimit7 = 1150;
function afterhoursHelper4(value) {
  const app = useGameApp();
  const value2 = useMenuViewport();
  const ref = useRef(null);
  const ref2 = useRef(null);
  const ref3 = useRef(null);
  const maxValue = Math.max(.5 * Math.min(value2.u, value2.h / 1080), Math.min(value2.u, value2.h / 1080, (value2.w - (value.wide ? 0 : afterhoursLimit6) * value2.u) / afterhoursLimit7));
  const maxValue2 = Math.max(value.wide ? -200 : -30, ((value2.w - (value.wide ? 0 : afterhoursLimit3) * value2.u) / maxValue - afterhoursLimit4) / 2);
  useEffect(() => {
    const afterhoursController1 = new AfterhoursController1(ref.current, ref2.current, app.courts, value.lit.filter(item => item !== value.fresh), app.profile.settings.reduceFlashing);
    ref3.current = afterhoursController1;
    const value3 = value.fresh ? setTimeout(() => {
      app.audio.ui("breaker");
      afterhoursController1.ignite(value.fresh, value.onLit);
    }, 620) : 0;
    return () => {
      clearTimeout(value3);
      afterhoursController1.dispose();
    };
  }, []);
  useEffect(() => {
    ref3.current?.resize(value2.w, value2.h, maxValue, Math.min(2, devicePixelRatio || 1), maxValue2);
  }, [value2.w, value2.h, maxValue, maxValue2]);
  return jsx("div", {
    class: "city",
    style: cssVariables({
      "--k": `${maxValue}px`,
      "--left": `${maxValue2 * maxValue}px`
    }),
    children: [jsx("canvas", {
      ref
    }), jsx("canvas", {
      ref: ref2
    }), value.children]
  });
}
function afterhoursHelper5() {
  const {
    nav,
    flow
  } = useGameUiContext();
  const app = useGameApp();
  const circuit = app.profile.circuit;
  const ref = useRef(flow.lit);
  const ref2 = useRef(null);
  const ref3 = useRef(0);
  const ref4 = useRef(false);
  const [court, setValue] = useState(flow.circuitCourt ?? (circuit ? seasonHelper5(circuit) : "deepend"));
  const [value, setValue2] = useState(false);
  const [value2, setValue3] = useState(flow.say);
  focusHelper11("none");
  useEffect(() => {
    flow.lit = null;
    flow.say = null;
    if (!circuit) {
      nav.replace({
        name: "circuitStart"
      });
    }
    return () => clearTimeout(ref3.current);
  }, []);
  if (!circuit) {
    return jsx("div", {
      class: "circuit"
    });
  }
  const entry = app.courts.find(record => record.id === court);
  const entry2 = crewForAthlete(app.crews, {
    crew: entry.crew
  });
  const value3 = seasonHelper4(circuit, court);
  const value4 = seasonHelper2(circuit, court);
  const rules = seasonHelper6(circuit, court);
  const apply = court2 => {
    if (!seasonHelper4(circuit, court2)) {
      app.audio.ui("error");
      return;
    }
    app.audio.ui("confirm");
    nav.go({
      name: "block",
      court: court2
    });
  };
  const acts = [{
    a: "back",
    label: "Menu",
    run: () => nav.back()
  }, {
    a: "alt2",
    label: "Start over",
    run: () => {
      ref4.current = true;
      setValue2(true);
    }
  }, ...(seasonHelper12(app, circuit, court) ? [{
    a: "alt",
    label: "Recruit",
    run: () => nav.go({
      name: "recruit",
      court
    })
  }] : []), {
    a: "confirm",
    label: value3 ? value4 ? "Run it back" : "Walk over" : "No power"
  }];
  const children = value2 ?? (value4 ? seasonSettings1[court].bow : value3 ? entry2.tagline : null);
  const onLit = () => {
    ref3.current = window.setTimeout(() => {
      if (!ref4.current) {
        ref2.current?.focus(`b:${seasonHelper5(circuit)}`);
      }
    }, afterhoursLimit5);
  };
  return jsx(Fragment, {
    children: [jsx(MenuFocusLayer, {
      class: "circuit",
      initial: `b:${court}`,
      acts,
      onBack: () => nav.back(),
      handle: current => {
        ref2.current = current;
        current.focus(`b:${court}`);
      },
      onFocus: values => {
        const value5 = values.slice(2);
        if (value5 !== court) {
          ref4.current = true;
          setValue(value5);
          setValue3(null);
          flow.circuitCourt = value5;
        }
      },
      children: [jsx(afterhoursHelper4, {
        lit: circuit.beaten,
        fresh: ref.current,
        onLit,
        children: jsx("div", {
          class: "city-pins",
          "data-look": true,
          children: app.courts.map(record => jsx("button", {
            type: "button",
            tabIndex: -1,
            "data-f": `b:${record.id}`,
            "data-snd": "none",
            class: classNames("pin", seasonHelper2(circuit, record.id) && "lit", !seasonHelper4(circuit, record.id) && "shut"),
            "aria-disabled": seasonHelper4(circuit, record.id) ? undefined : "true",
            style: cssVariables({
              "--x": afterhoursSettings1[record.id].x,
              "--y": afterhoursSettings1[record.id].y,
              "--lift": afterhoursHelper1(record.id)
            }),
            onClick: () => apply(record.id),
            children: [jsx("i", {}), jsx("b", {
              children: record.name
            })]
          }, record.id))
        })
      }), jsx("div", {
        class: "city-foot"
      }), jsx(MenuSlab, {
        side: "r",
        w: afterhoursLimit3,
        children: [jsx("div", {
          class: "block",
          style: cssVariables({
            "--c": entry2.colors.primary
          }),
          children: [jsx("p", {
            class: "block-state",
            children: value4 ? "Power on" : value3 ? "Dark" : "Dark, and no line out here yet"
          }), jsx("div", {
            class: "block-crew",
            children: jsx(FittedMenuText, {
              text: entry2.name,
              max: 132,
              width: 440
            })
          }), jsx("div", {
            class: "block-faces",
            children: (value3 ? seasonHelper9(app, circuit, court) : entry2.members).map(item => jsx(AthletePortrait, {
              c: app.character(item),
              class: value3 ? "" : "dim"
            }, item))
          }), children && jsx("q", {
            class: "block-say",
            children
          }), jsx("h3", {
            children: entry.name
          }), jsx("p", {
            class: "m-copy",
            children: [entry.time, ". ", entry.place, "."]
          }), jsx("p", {
            class: "m-copy",
            children: value3 ? jsx(Fragment, {
              children: ["First to ", rules.target, ". ", difficultyNames[rules.difficulty], " crew. ", jsx("b", {
                children: [entry.rule.name, ":"]
              }), " ", entry.rule.text]
            }) : afterhoursHelper6(app.courts, court)
          })]
        }, court), jsx("div", {
          class: "block-squad",
          children: [circuit.active.map(item => jsx(AthletePortrait, {
            c: app.character(item)
          }, item)), jsx("span", {
            children: [circuit.beaten.length, " of 10 lit"]
          })]
        })]
      })]
    }), value && jsx(ConfirmDialog, {
      title: "Everything off?",
      text: "Ten blocks go dark and your crew goes home. There is no way back to this city.",
      yes: "Pull the plug",
      no: "Leave it on",
      onNo: () => setValue2(false),
      onYes: () => {
        app.updateProfile({
          circuit: null
        });
        flow.circuitCourt = null;
        nav.replace({
          name: "circuitStart"
        });
      }
    })]
  });
}
function afterhoursHelper6(first, second) {
  const value = seasonHelper1(second);
  if (value === 3) {
    return "The top floor only opens when the other nine are lit.";
  }
  const values = seasonTable1[value - 1].map(item => first.find(record => record.id === item).name);
  return `Win two of these first: ${values.slice(0, -1).join(", ")} or ${values.at(-1)}.`;
}
let afterhoursTable4 = [];
function afterhoursHelper7() {
  const {
    nav,
    flow
  } = useGameUiContext();
  const app = useGameApp();
  const [value, setValue] = useState(() => afterhoursTable4.filter(item => app.character(item).id === item));
  const [value2, setValue2] = useState(app.crews.find(record => record.id === seasonTable4[1]).members[0]);
  const [value3, onChange] = useState(1);
  const ref = useRef(null);
  useLayoutEffect(() => {
    afterhoursTable4 = value;
    if (value.length === 3) {
      ref.current?.focus("go");
    }
  }, [value]);
  const focus = app.character(value2);
  focusHelper11("select", {
    focus,
    clip: value.at(-1) === value2 ? "picked" : undefined,
    padL: 934,
    padR: 546,
    padB: 326
  });
  const onPick = record => {
    if (value.includes(record.id)) {
      app.audio.ui("back");
      setValue(value.filter(item => item !== record.id));
      return;
    }
    if (!seasonHelper10(app, value, record)) {
      app.audio.ui("error");
      return;
    }
    app.audio.ui("pick");
    setValue([...value, record.id]);
  };
  const onClick = () => {
    app.updateProfile({
      circuit: seasonHelper11(value, value3)
    });
    flow.circuitCourt = "deepend";
    afterhoursTable4 = [];
    app.audio.ui("start");
    nav.replace({
      name: "circuit"
    });
  };
  const apply = () => {
    const value4 = value.at(-1);
    if (!value4) {
      nav.back();
      return;
    }
    setValue(value.slice(0, -1));
    ref.current?.focus(athleteFocusId(value4));
  };
  return jsx(MenuFocusLayer, {
    class: "start",
    acts: [{
      a: "back",
      label: value.length ? "Take it back" : "Back",
      run: apply
    }, {
      a: "confirm",
      label: "Select"
    }],
    onBack: apply,
    initial: athleteFocusId(value2),
    handle: current => {
      ref.current = current;
    },
    onFocus: value4 => {
      const value5 = athleteIdFromFocus(value4);
      if (value5) {
        setValue2(value5);
      }
    },
    children: [jsx(MenuSlab, {
      side: "l",
      w: 1010
    }), jsx(MenuSlab, {
      side: "r",
      w: 470
    }), jsx("h1", {
      class: "m-title start-title",
      children: "Afterhours"
    }), jsx("p", {
      class: "start-text",
      children: "The city cuts the court lights at ten. Ten blocks, ten crews, one breaker. Bring three. One from each crew at most, or they start talking."
    }), jsx(RosterWall, {
      class: classNames("start-wall", app.profile.customs.length < 3 && "even"),
      crews: app.crews.filter(record => seasonTable4.includes(record.id)),
      customs: app.profile.customs,
      onPick,
      extra: app.profile.customs.length < 3 && jsx(MenuButton, {
        id: "make",
        class: "wall-new",
        onClick: () => nav.go({
          name: "creator",
          id: null
        }),
        children: [jsx(iconsHelper1, {
          n: "plus"
        }), jsx("span", {
          children: "Somebody new"
        })]
      }),
      taken: value4 => value.includes(value4) ? 0 : null,
      dark: record => !value.includes(record.id) && !seasonHelper10(app, value.length === 3 ? value.slice(0, 2) : value, record)
    }), jsx("div", {
      class: "start-foot",
      children: [jsx(OptionRow, {
        id: "hard",
        label: "City",
        note: seasonTable5[value3],
        value: value3,
        options: difficultyNames.map((label, index) => ({
          v: index,
          label
        })),
        onChange
      }), jsx(MenuButton, {
        id: "go",
        class: "m-cta",
        off: value.length < 3,
        snd: "none",
        onClick,
        children: value.length < 3 ? `${["Three", "Two", "One"][value.length]} to go` : "Hit the street"
      })]
    }), jsx(AthleteSheet, {
      c: focus,
      class: "side-sheet hot"
    }), jsx("div", {
      class: "foot-nick",
      style: cssVariables({
        "--c": athleteAccent(app.crews, focus)
      }),
      children: jsx(NicknameCard, {
        c: focus
      })
    })]
  });
}
function afterhoursHelper8(value) {
  const {
    nav,
    flow
  } = useGameUiContext();
  const app = useGameApp();
  const circuit = app.profile.circuit;
  const [value2, setValue] = useState(null);
  const away = seasonHelper9(app, circuit, value.court);
  const value3 = app.courts.find(record => record.id === value.court);
  const entry = crewForAthlete(app.crews, {
    crew: value3.crew
  });
  const value4 = seasonSettings1[value.court];
  const hot = circuit.active.map(item => app.character(item));
  const cold = away.map(item => app.character(item));
  focusHelper11("select", {
    hot,
    cold,
    cast: [...hot, ...cold],
    focus: null,
    padL: 150,
    padR: 150
  });
  const onClick = () => {
    app.audio.ui("start");
    flow.circuitCourt = value.court;
    launchSetup(app, flow, {
      mode: "circuit",
      court: value.court,
      rules: seasonHelper6(circuit, value.court),
      home: circuit.active,
      away,
      humans: [{
        device: app.input.active.id,
        team: 0,
        name: app.profile.name
      }]
    });
  };
  const apply = () => {
    if (value2) {
      setValue(null);
    } else {
      nav.back();
    }
  };
  const apply2 = value5 => {
    if (!value2) {
      app.audio.ui("toggle");
      setValue(value5);
      return;
    }
    app.audio.ui("pick");
    app.updateProfile({
      circuit: seasonHelper15(circuit, value5, value2)
    });
    setValue(null);
  };
  const values = circuit.squad.filter(item => !circuit.active.includes(item));
  return jsx(MenuFocusLayer, {
    class: "set corner",
    initial: "go",
    onBack: apply,
    acts: [{
      a: "back",
      label: value2 ? "Never mind" : "Map",
      run: apply
    }, {
      a: "confirm",
      label: value2 ? "Sit down" : "Select"
    }],
    children: [jsx("div", {
      class: "set-names hot",
      children: [jsx("p", {
        children: "Your three"
      }), jsx("ul", {
        children: hot.map(record => jsx("li", {
          children: record.nick
        }, record.id))
      })]
    }), jsx("div", {
      class: "set-names cold",
      children: [jsx("p", {
        children: entry.name
      }), jsx("ul", {
        children: cold.map(record => jsx("li", {
          children: record.nick
        }, record.id))
      })]
    }), jsx("figure", {
      class: "corner-say",
      children: jsx("q", {
        children: seasonHelper2(circuit, value.court) ? "Again? You already have the lights. This is just rude." : value4.intro
      })
    }), jsx(CompareRatings, {
      hot,
      cold
    }), values.length > 0 && jsx("div", {
      class: "bench",
      children: [jsx("p", {
        children: value2 ? `Who sits down for ${app.character(value2).nick}?` : "On the bench"
      }), jsx("div", {
        children: (value2 ? circuit.active : values).map(item => jsx(MenuButton, {
          id: `s:${item}`,
          class: "bench-seat",
          snd: "none",
          label: app.character(item).nick,
          onClick: () => apply2(item),
          children: [jsx(AthletePortrait, {
            c: app.character(item)
          }), jsx("b", {
            children: app.character(item).nick
          })]
        }, item))
      })]
    }), jsx("div", {
      class: "set-go",
      children: jsx(MenuButton, {
        id: "go",
        class: "m-cta",
        snd: "none",
        onClick,
        children: "Tip off"
      })
    })]
  });
}
function afterhoursHelper9(value) {
  const {
    nav,
    flow
  } = useGameUiContext();
  const app = useGameApp();
  const circuit = app.profile.circuit;
  const items = seasonHelper8(app, circuit, value.court);
  const [value2, onFocus] = useState(items[0] ?? "nobody");
  const focus = items.includes(value2) ? app.character(value2) : null;
  const value3 = focus ?? app.character(items[0]);
  focusHelper11("select", {
    focus,
    padL: 700,
    padR: 546
  });
  const apply = () => {
    flow.say = seasonSettings1[value.court].bow;
    nav.to("circuit");
  };
  return jsx(MenuFocusLayer, {
    class: "recruit",
    initial: value2,
    onFocus,
    onBack: apply,
    acts: [{
      a: "back",
      label: "Nobody",
      run: apply
    }, {
      a: "confirm",
      label: focus ? "Bring them along" : "Walk alone"
    }],
    children: [jsx("div", {
      class: "menu-shade"
    }), jsx("h1", {
      class: "recruit-head",
      children: "That block is lit. One of them would rather win with you than lose to you twice."
    }), jsx(WordMenu, {
      class: "recruit-list",
      look: true,
      size: 128,
      at: value2,
      onPick: value4 => {
        if (value4 !== "nobody") {
          app.audio.ui("unlock");
          app.updateProfile({
            circuit: seasonHelper13(circuit, value4)
          });
        }
        apply();
      },
      items: [...items.map(id => ({
        id,
        word: app.character(id).nick
      })), {
        id: "nobody",
        word: "Nobody"
      }]
    }), focus && jsx(Fragment, {
      children: [jsx(MenuSlab, {
        side: "r",
        w: 470
      }), jsx(AthleteSheet, {
        c: value3,
        class: "side-sheet hot"
      })]
    }), focus && jsx("q", {
      class: "recruit-say",
      children: value3.quote
    }, value2)]
  });
}
const afterhoursTable5 = ["He takes the chain off over his head. It's a small key for such a big switch.", "At ten o'clock that night nothing happened. People came out to look at it."];
function afterhoursHelper10() {
  const {
    nav
  } = useGameUiContext();
  const app = useGameApp();
  const circuit = app.profile.circuit;
  const [value, setValue] = useState(0);
  focusHelper11("none");
  const values = circuit.active.map(item => app.character(item).nick);
  const apply = () => {
    if (value < 2) {
      app.audio.ui(value === 0 ? "breaker" : "confirm");
      setValue(value + 1);
    } else {
      nav.to("circuit");
    }
  };
  return jsx(MenuFocusLayer, {
    class: `ending e${value}`,
    onBack: apply,
    acts: [{
      a: "confirm",
      label: value < 2 ? "Go on" : "Back to the city",
      run: apply
    }],
    children: [jsx(afterhoursHelper4, {
      wide: true,
      lit: value > 0 ? app.courts.map(record => record.id) : app.courts.map(record => record.id).filter(item => item !== "crown"),
      fresh: null
    }, value > 0 ? "on" : "off"), jsx("div", {
      class: "ending-shade"
    }), value === 0 && jsx("figure", {
      class: "ending-say",
      children: [jsx("q", {
        children: seasonSettings1.crown.bow
      }), jsx("p", {
        children: afterhoursTable5[0]
      })]
    }, "a"), value === 1 && jsx("p", {
      class: "ending-text",
      children: afterhoursTable5[1]
    }, "b"), value === 2 && jsx("div", {
      class: "ending-card",
      children: [jsx("h1", {
        children: ["The lights", jsx("br", {}), "stay on"]
      }), jsx("p", {
        children: [values.slice(0, 2).join(", "), " and ", values[2], ". ", circuit.squad.length, " in the crew, ", app.profile.records.points, " points, ", app.profile.records.dunks, " dunks, one electricity bill."]
      })]
    }, "c"), jsx("button", {
      type: "button",
      tabIndex: -1,
      class: "ending-next",
      "aria-label": "Go on",
      onClick: apply
    })]
  });
}

export { afterhoursHelper10, afterhoursHelper5, afterhoursHelper7, afterhoursHelper8, afterhoursHelper9 }
