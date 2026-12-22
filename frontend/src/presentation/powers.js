// Ball, marks, action indicators, particles and effect controller. See issues 090.

import { Color } from 'three'
import { athleteActions, attackSign, ballModes, courtDimensions, teamOf, teamSize } from '../catalog/rules.js'
import { specialKinds } from '../catalog/lookups.js'
import { particleKinds } from './particles.js'
import { effectClock, paperColor, randomBetween } from './effect-pool.js'
import { faceStamp, floorStamp, stampKinds } from './stamps.js'
import { damp, lengthXZ, saturate } from '../match/math.js'

const freezeColor = new Color(.62, .9, 1);
const frostColor = new Color(.86, .95, 1);
class PowerEffects {
  constructor(tools) {
    this.t = tools;
  }
  air = {
    amount: 0,
    color: new Color(),
    rise: 1,
    x: 0,
    z: 0
  };
  team = -1;
  kind = 0;
  shed = 0;
  beat = 0;
  tone = 1;
  frost = new Float32Array(6);
  wears = new Uint8Array(6);
  n(value4) {
    return Math.max(1, Math.round(value4 * (.35 + .65 * this.t.density())));
  }
  onEvent(event, scene) {
    const state = scene.view;
    const {
      stamps,
      bits,
      punch
    } = this.t;
    if (event.type === "special") {
      const value4 = event.k === 1 ? 1 : 0;
      const point = state.athletes[event.a] ?? state.athletes[value4 * teamSize];
      const value5 = this.t.light[value4];
      if (event.v === specialKinds.Quake) {
        this.quake(point, value4);
        return;
      }
      this.t.field.ignite(point.x, point.z, event.v === specialKinds.Freeze ? freezeColor : value5);
      punch.at(point.x, 1.2, point.z).shake(.5).lens(1.1).radial(.16, .04, .24).hush();
      for (let index16 = 0; index16 < teamSize; index16++) {
        const point2 = state.athletes[value4 * teamSize + index16];
        const point3 = state.athletes[(1 - value4) * teamSize + index16];
        if (event.v === specialKinds.Fire) {
          this.blaze(point2.x, point2.z, value4, 26, 5.5);
        } else {
          if (event.v === specialKinds.Air) {
            this.gust(point2.x, point2.z, value4, 1.6);
          } else {
            this.freeze(point3.x, point3.y, point3.z);
          }
        }
      }
      return;
    }
    if (event.type === "specialEnd") {
      const value6 = event.k === 1 ? 1 : 0;
      if (event.a >= 0) {
        const point4 = state.athletes[event.a];
        this.t.field.shatter(point4.x, point4.z, event.v === specialKinds.Freeze ? freezeColor : this.t.light[value6]);
        punch.at(point4.x, point4.y + 1.2, point4.z).shake(.45).lens(-.8);
      }
      if (event.v === specialKinds.Freeze) {
        for (let index17 = 0; index17 < teamSize; index17++) {
          const point5 = state.athletes[(1 - value6) * teamSize + index17];
          this.shards(point5.x, point5.y + .9, point5.z, 9);
        }
      }
      return;
    }
    if (state.powTeam < 0) {
      return;
    }
    const point6 = event.a >= 0 ? state.athletes[event.a] : null;
    const value7 = point6 ? teamOf(event.a) : -1;
    const value8 = this.t.light[state.powTeam];
    if (state.powKind === specialKinds.Fire && value7 === state.powTeam && point6) {
      const point7 = scene.ballPos;
      if (event.type === "release" || event.type === "layup") {
        for (let index18 = this.n(22); index18 > 0; index18--) {
          bits.add(particleKinds.Spark, point7.x, point7.y, point7.z, randomBetween(-2, 2), randomBetween(-.5, 3.4), randomBetween(-2, 2), randomBetween(.35, .7), randomBetween(.012, .022), index18 % 3 ? value8 : this.t.hot[value7], 2.4, -2, 2.4);
        }
        for (let index19 = this.n(7); index19 > 0; index19--) {
          this.flame(point7.x + randomBetween(-.12, .12), point7.y - .1, point7.z + randomBetween(-.12, .12), randomBetween(-.7, .7), randomBetween(.6, 2.2), randomBetween(-.7, .7), randomBetween(.25, .5), randomBetween(.08, .16), value7);
        }
        stamps.add(stampKinds.Shock, faceStamp, point7.x, point7.y, point7.z, .4, .15, .95, this.t.hot[value7], 1.7, .08);
      } else if (event.type === "score") {
        const value9 = attackSign(value7) * courtDimensions.hoopX;
        for (let index20 = this.n(46); index20 > 0; index20--) {
          const value10 = randomBetween(0, 6.283);
          if (index20 % 3 === 0) {
            this.flame(value9 + Math.cos(value10) * courtDimensions.rimR, courtDimensions.rimY, Math.sin(value10) * courtDimensions.rimR, Math.cos(value10) * .4, randomBetween(.8, 2.6), Math.sin(value10) * .4, randomBetween(.35, .8), randomBetween(.12, .26), value7);
            continue;
          }
          bits.add(particleKinds.Spark, value9 + Math.cos(value10) * courtDimensions.rimR, courtDimensions.rimY, Math.sin(value10) * courtDimensions.rimR, Math.cos(value10) * randomBetween(.2, 1.4), randomBetween(1.5, 5.4), Math.sin(value10) * randomBetween(.2, 1.4), randomBetween(.4, .95), randomBetween(.014, .03), index20 % 3 ? value8 : this.t.hot[value7], 2.6, -1.5, 1.6);
        }
        stamps.add(stampKinds.Glow, faceStamp, value9, courtDimensions.rimY + .4, 0, .8, 1.2, 2.2, value8, .7, 2.2, 0, 3, 0, -.6);
      }
    } else {
      if (state.powKind === specialKinds.Air && value7 === state.powTeam && point6) {
        if (event.type === "dunkStart" || event.type === "jump" || event.type === "layup") {
          this.gust(point6.x, point6.z, value7, event.type === "dunkStart" ? 2.4 : 1.2);
        } else {
          if (event.type === "land" && event.v > .3) {
            stamps.add(stampKinds.Shock, floorStamp, point6.x, 0, point6.z, .6, .3, 2, value8, 1.3, .06, 0, 2);
          }
        }
      } else {
        if (state.powKind === specialKinds.Freeze && value7 === 1 - state.powTeam && point6 && (event.type === "jump" || event.type === "land")) {
          this.shards(point6.x, .1, point6.z, 5);
        }
      }
    }
  }
  flame(value4, value5, value6, value7, value8, value9, value10, value11, value12) {
    this.t.bits.add(particleKinds.Flame, value4, value5, value6, value7, value8, value9, value10, value11, this.t.light[value12], 1.35, -1.2, 2, 0, 0, .45);
  }
  blaze(x, z, team, value4, value5) {
    const {
      bits,
      stamps,
      light,
      hot
    } = this.t;
    stamps.add(stampKinds.Glow, faceStamp, x, .9, z, .7, 1.2, 1.9, light[team], .55, 2.2, 0, 3, 0, -.8);
    stamps.add(stampKinds.Shock, floorStamp, x, 0, z, .6, .3, 1.7, light[team], 1.9, .09, 0, 2);
    for (let index16 = this.n(value4); index16 > 0; index16--) {
      const value6 = randomBetween(0, 6.283);
      const value7 = randomBetween(.1, .55);
      if (index16 % 4) {
        this.flame(x + Math.cos(value6) * value7, .02, z + Math.sin(value6) * value7, -Math.cos(value6) * .4, randomBetween(.1, .5) * value5, -Math.sin(value6) * .4, randomBetween(.35, .8), randomBetween(.13, .3), team);
        continue;
      }
      bits.add(particleKinds.Spark, x + Math.cos(value6) * value7, .05, z + Math.sin(value6) * value7, -Math.cos(value6) * randomBetween(0, .8), randomBetween(.35, 1) * value5, -Math.sin(value6) * randomBetween(0, .8), randomBetween(.35, .85), randomBetween(.014, .03), index16 % 3 ? light[team] : hot[team], 2.4, -1, 1.8);
    }
  }
  gust(x, y, z, w) {
    const {
      bits,
      stamps,
      light
    } = this.t;
    stamps.add(stampKinds.Shock, floorStamp, x, 0, y, .55, .3, 1.1 + .7 * w, light[z], 1.4, .05, 0, 2);
    stamps.add(stampKinds.Dust, floorStamp, x, 0, y, .6, .3, .9 + .5 * w, this.t.soot, 1);
    for (let index16 = this.n(12 * w); index16 > 0; index16--) {
      const value4 = randomBetween(0, 6.283);
      const value5 = randomBetween(.35, .8);
      bits.add(particleKinds.Spark, x + Math.cos(value4) * value5, .05, y + Math.sin(value4) * value5, 0, randomBetween(4, 8.5), 0, randomBetween(.3, .6), randomBetween(.008, .014), index16 % 2 ? paperColor : light[z], index16 % 2 ? .9 : 1.9, -3, 0);
    }
  }
  freeze(x, y, z) {
    const {
      stamps
    } = this.t;
    stamps.add(stampKinds.Crack, floorStamp, x, 0, z, 3, .8, 1.15, freezeColor, 1.7);
    stamps.add(stampKinds.Shock, faceStamp, x, y + 1, z, .45, 1.5, .5, frostColor, 1.5, .05, 0, 2);
    this.shards(x, y + 1, z, 14);
    for (let index16 = this.n(6); index16 > 0; index16--) {
      this.t.bits.add(particleKinds.Puff, x, y + randomBetween(.2, 1.7), z, randomBetween(-1.2, 1.2), randomBetween(-.1, .5), randomBetween(-1.2, 1.2), randomBetween(.5, .9), randomBetween(.1, .18), frostColor, .9, -.2, 2.5, 0, 0, 2);
    }
  }
  shards(x, y, z, w) {
    for (let index16 = this.n(w); index16 > 0; index16--) {
      const value4 = randomBetween(0, 6.283);
      this.t.bits.add(particleKinds.Shard, x + Math.cos(value4) * .2, Math.max(.05, y + randomBetween(-.5, .5)), z + Math.sin(value4) * .2, Math.cos(value4) * randomBetween(.5, 2.6), randomBetween(.8, 3.2), Math.sin(value4) * randomBetween(.5, 2.6), randomBetween(.6, 1.2), randomBetween(.03, .075), index16 % 2 ? freezeColor : frostColor, 1.4, 9.8, 0, randomBetween(-12, 12), .3);
    }
  }
  quake(point, team) {
    const {
      stamps,
      bits,
      field,
      punch,
      light,
      soot,
      paint
    } = this.t;
    const value4 = light[team];
    field.shatter(point.x, point.z, value4);
    stamps.add(stampKinds.Crack, floorStamp, point.x, 0, point.z, 6, 2.2, 3.4, value4, 2.2);
    for (let index16 = 0; index16 < 3; index16++) {
      stamps.add(stampKinds.Shock, floorStamp, point.x, 0, point.z, .9, .6, 7.5 + index16 * 1.5, index16 ? paperColor : value4, index16 ? .7 : 2, .05, 0, 2, index16 * .11);
    }
    for (let index17 = this.n(70); index17 > 0; index17--) {
      const value5 = randomBetween(0, 6.283);
      const value6 = Math.sqrt(Math.random()) * 7.5;
      const value7 = point.x + Math.cos(value5) * value6;
      const value8 = point.z + Math.sin(value5) * value6;
      bits.add(particleKinds.Chip, value7, .05, value8, Math.cos(value5) * randomBetween(0, 1.6), randomBetween(1.6, 6), Math.sin(value5) * randomBetween(0, 1.6), randomBetween(.9, 1.8), randomBetween(.04, .11), paint[index17 & 1], 1, 9.8, 0, randomBetween(-13, 13), .32);
      if (index17 % 3 === 0) {
        bits.add(particleKinds.Puff, value7, .06, value8, Math.cos(value5) * 1.6, randomBetween(.4, 1.4), Math.sin(value5) * 1.6, randomBetween(.5, 1), randomBetween(.14, .3), soot, .8, -.2, 2.4, 0, 0, 1.4);
      }
    }
    punch.at(point.x, .4, point.z).shake(1).shove(0, -2.6, .5).aberration(.6, .4).radial(.22, .05, .3).impact(value4, point.id, -1, 1);
  }
  update(dt, scene) {
    const state = scene.view;
    const matches = state.powTeam >= 0;
    if (matches) {
      this.team = state.powTeam;
      this.kind = state.powKind;
    }
    const {
      air
    } = this;
    const {
      bits,
      light,
      hot
    } = this.t;
    air.amount = damp(air.amount, matches ? (.35 + .65 * this.t.density()) * (this.kind === specialKinds.Air ? .8 : 1) : 0, matches ? 1.8 : 3.5, dt);
    if (air.amount < .01) {
      air.amount = 0;
    }
    if (this.team >= 0) {
      air.color.copy(this.kind === specialKinds.Freeze ? frostColor : this.kind === specialKinds.Air ? paperColor : light[this.team]);
      air.rise = this.kind === specialKinds.Freeze ? -1 : this.kind === specialKinds.Air ? 2.6 : 1.25;
      const owner = state.ball.owner;
      const value4 = owner >= 0 && teamOf(owner) === this.team ? owner : this.team * teamSize;
      const point = state.athletes[this.kind === specialKinds.Freeze ? (1 - this.team) * teamSize + 1 : value4];
      air.x = point.x;
      air.z = point.z;
    }
    for (let index16 = 0; index16 < 6; index16++) {
      const value5 = matches && state.powKind === specialKinds.Freeze && teamOf(index16) !== state.powTeam;
      const value6 = this.frost[index16] = damp(this.frost[index16], value5 ? 1 : 0, value5 ? 9 : 4, dt);
      if (value6 < .01) {
        if (this.wears[index16]) {
          this.thaw(index16);
        }
        continue;
      }
      const value7 = this.t.lamp(index16);
      if (value7) {
        value7.uFrost.value = value6;
        this.wears[index16] = 1;
      }
    }
    this.tone = damp(this.tone, matches ? state.powKind === specialKinds.Freeze ? .78 : state.powKind === specialKinds.Fire ? 1.12 : 1 : 1, 4, dt);
    if (!(!matches || dt <= 0)) {
      this.beat += dt * 3;
      if (this.beat >= 1) {
        this.beat = Math.min(.5, this.beat - 1);
        const value8 = Math.floor(effectClock.uT.value * 3) % teamSize;
        if (this.kind === specialKinds.Freeze) {
          const point2 = state.athletes[(1 - this.team) * teamSize + value8];
          if (point2.y < .1) {
            this.t.stamps.add(stampKinds.Crack, floorStamp, point2.x, 0, point2.z, 1.3, .3, .62, freezeColor, 1.1);
          }
        } else {
          const point3 = state.athletes[this.team * teamSize + value8];
          if (point3.y < .1) {
            this.t.stamps.add(stampKinds.Shock, floorStamp, point3.x, 0, point3.z, this.kind === specialKinds.Air ? .9 : .6, .35, this.kind === specialKinds.Air ? 1.35 : .85, light[this.team], this.kind === specialKinds.Air ? 1.1 : 1.5, .05, 0, 2);
          }
        }
      }
      for (this.shed += dt * 170 * (.35 + .65 * this.t.density()); this.shed >= 1; this.shed--) {
        const value9 = Math.random() * teamSize | 0;
        const athlete = state.athletes[this.team * teamSize + value9];
        const athlete2 = state.athletes[(1 - this.team) * teamSize + value9];
        if (this.kind === specialKinds.Fire) {
          if (Math.random() < .3) {
            const height = scene.cfg.athletes[this.team * teamSize + value9].body.height;
            bits.add(particleKinds.Spark, athlete.x - Math.sin(athlete.yaw) * .16 + randomBetween(-.2, .2), athlete.y + height * randomBetween(.55, .85), athlete.z - Math.cos(athlete.yaw) * .16 + randomBetween(-.2, .2), athlete.vx * .5, randomBetween(1.4, 3), athlete.vz * .5, randomBetween(.2, .45), randomBetween(.012, .024), Math.random() < .6 ? light[this.team] : hot[this.team], 1.9, -1, 2);
            continue;
          }
          const value10 = saturate(lengthXZ(athlete.vx, athlete.vz) / 5);
          const value11 = randomBetween(0, 6.283);
          this.flame(athlete.x + Math.cos(value11) * .2, athlete.y + .02, athlete.z + Math.sin(value11) * .2, athlete.vx * .35, randomBetween(.5, 1.2 + value10), athlete.vz * .35, randomBetween(.2, .42), randomBetween(.06, .12 + .05 * value10), this.team);
          const ball = state.ball;
          if (ball.mode === ballModes.Held && teamOf(ball.owner) === this.team || ball.mode === ballModes.Shot && ball.from >= 0 && teamOf(ball.from) === this.team) {
            const point4 = scene.ballPos;
            this.flame(point4.x + randomBetween(-.07, .07), point4.y - .04, point4.z + randomBetween(-.07, .07), randomBetween(-.3, .3), randomBetween(.4, 1.3), randomBetween(-.3, .3), randomBetween(.18, .38), randomBetween(.06, .12), this.team);
          }
        } else if (this.kind === specialKinds.Air) {
          if (Math.random() > .5) {
            continue;
          }
          const value12 = randomBetween(0, 6.283);
          const value13 = athlete.act === athleteActions.Dunk || athlete.act === athleteActions.Oop;
          bits.add(particleKinds.Spark, athlete.x + Math.cos(value12) * .45, Math.max(.05, athlete.y - .1), athlete.z + Math.sin(value12) * .45, 0, randomBetween(2.4, 5) * (value13 ? 1.5 : 1), 0, randomBetween(.3, .65), randomBetween(.008, .015), Math.random() < .4 ? paperColor : light[this.team], 1.7, -2, 0);
        } else if (Math.random() < .045) {
          const sine = Math.sin(athlete2.yaw);
          const cosine = Math.cos(athlete2.yaw);
          const value14 = scene.cfg.athletes[(1 - this.team) * teamSize + value9].body.height * .92;
          bits.add(particleKinds.Puff, athlete2.x + sine * .22, athlete2.y + value14, athlete2.z + cosine * .22, sine * .6 + athlete2.vx * .6, randomBetween(.1, .35), cosine * .6 + athlete2.vz * .6, randomBetween(.45, .8), randomBetween(.05, .08), frostColor, .75, -.3, 2.2, 0, 0, 2.2);
        }
      }
    }
  }
  thaw(value4) {
    const value5 = this.t.lamp(value4);
    if (value5) {
      value5.uFrost.value = 0;
    }
    this.wears[value4] = 0;
    this.frost[value4] = 0;
  }
  clear() {
    for (let index16 = 0; index16 < 6; index16++) {
      if (this.wears[index16]) {
        this.thaw(index16);
      }
    }
    this.air.amount = 0;
    this.team = -1;
    this.shed = this.beat = 0;
    this.tone = 1;
  }
}

export { PowerEffects }
