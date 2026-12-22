// Ball, marks, action indicators, particles and effect controller. See issues 090.

import { HighlightArtist } from './highlights.js'
import { PowerEffects } from './powers.js'
import { Color, Group, Vector3 } from 'three'
import { Stamps, faceStamp, floorStamp, stampKinds } from './stamps.js'
import { Ribbons, ribbonKinds } from './ribbons.js'
import { Particles, particleKinds } from './particles.js'
import { Bolts } from './bolts.js'
import { PowerField } from './field.js'
import { PlayerMarkers } from './markers.js'
import { ScreenImpact } from './impact.js'
import { ChalkMarks } from './chalk.js'
import { WallPrints } from './prints.js'
import { effectClock, inkColor, paperColor, randomBetween } from './effect-pool.js'
import { athleteActions, athleteCount, attackSign, ballModes, courtDimensions, matchPhases, teamOf } from '../catalog/rules.js'
import { getCourt } from '../catalog/lookups.js'
import { clamp, damp, lengthXZ, lerp, saturate } from '../match/math.js'
import { alleyOops, dunks } from '../catalog/moves.js'
import { sharedSceneUniforms } from '../render/graphics.js'

const trailJoints = ["handR", "handL", "footR", "footL"];
class MatchEffects {
  constructor(scene, options2) {
    this.opts = options2;
    this.kick = this.punch.kick;
    this.artist = new HighlightArtist(scene);
    this.powers = new PowerEffects({
      stamps: this.stamps,
      bits: this.bits,
      field: this.field,
      punch: this.punch,
      light: this.light,
      hot: this.hot,
      soot: this.soot,
      paint: this.paint,
      lamp: value4 => value4 === this.spotOn ? null : this.artist.lamp(value4),
      density: () => this.opts.density
    });
    this.root.name = "vfx";
    this.root.add(this.chalk.group, this.prints.group, this.field.group, this.stamps.floor, this.markers.mesh, this.stamps.face, this.ribbons.mesh, this.bits.mesh, this.bolts.mesh);
    this.root.traverse(value4 => {
      value4.matrixAutoUpdate = false;
    });
    for (let index16 = 0; index16 < 12; index16++) {
      this.limbs.push({
        ribbon: null,
        athlete: -1,
        bone: "handR",
        act: 0,
        seq: -1,
        rise: false
      });
    }
    scene.add(this.root);
  }
  root = new Group();
  kick;
  stamps = new Stamps();
  ribbons = new Ribbons();
  bits = new Particles();
  bolts = new Bolts();
  field = new PowerField();
  markers = new PlayerMarkers();
  punch = new ScreenImpact();
  chalk = new ChalkMarks();
  prints = new WallPrints();
  artist;
  powers;
  drawn = -1;
  light = [new Color(), new Color()];
  hot = [new Color(), new Color()];
  paint = [new Color(), new Color()];
  soot = paperColor.clone().multiplyScalar(.55);
  slamAt = -1;
  court = "";
  fuse = 0;
  fuseId = 0;
  trail = 0;
  comet = 0;
  brush = null;
  hitUntil = -1;
  hitTeam = 0;
  wisps = new Array(athleteCount).fill(null);
  limbs = [];
  felled = Array.from({
    length: athleteCount
  }, () => ({
    k: .4,
    team: -1
  }));
  flyer = -1;
  veil = 0;
  spot = 0;
  spotOn = -1;
  spotWas = 0;
  shed = 0;
  lastTime = -1;
  rate = 1;
  embers = 0;
  emberTeam = 0;
  rain = 0;
  shown = 1;
  a = new Vector3();
  b = new Vector3();
  c = new Color();
  n(count) {
    return Math.max(1, Math.round(count * (.35 + .65 * this.opts.density)));
  }
  colors(scene) {
    for (let index16 = 0; index16 < 2; index16++) {
      this.light[index16].copy(scene.teamLight(index16));
      const matches = this.light[index16].r > this.light[index16].b;
      this.hot[index16].copy(this.light[index16]).lerp(this.c.setRGB(matches ? 1 : .8, matches ? .86 : .95, matches ? .62 : 1), .7);
    }
    if (scene.cfg.court !== this.court) {
      this.court = scene.cfg.court;
      const palette = getCourt(scene.cfg.court)?.palette;
      this.paint[0].set(palette?.a ?? "#ffb233");
      this.paint[1].set(palette?.b ?? "#2fd3c6");
    }
  }
  sparks(value4, value5, value6, value7, value8, value9, value10, value11 = .45, value12 = 0, value13 = 0, value14 = 1, value15 = 0, value16 = .011) {
    for (let index16 = this.n(value4); index16 > 0; index16--) {
      const value17 = randomBetween(-1, 1);
      const value18 = randomBetween(0, 6.283);
      const magnitude = Math.sqrt(1 - value17 * value17);
      const value19 = value8 * randomBetween(.35, 1.15);
      let result2 = magnitude * Math.cos(value18);
      let value172 = value17;
      let result3 = magnitude * Math.sin(value18);
      if (value12 > 0) {
        result2 = lerp(result2, value13, value12);
        value172 = lerp(value172, value14, value12);
        result3 = lerp(result3, value15, value12);
      }
      this.bits.add(particleKinds.Spark, value5, value6, value7, result2 * value19, value172 * value19, result3 * value19, value11 * randomBetween(.6, 1.25), value16 * randomBetween(.7, 1.4), value9, value10, 9, 2.2);
    }
  }
  stars(value4, value5, value6, value7, value8, value9, value10, value11 = .09) {
    for (let index16 = this.n(value4), index17 = index16; index16 > 0; index16--) {
      const value12 = index16 / index17 * 6.283 + randomBetween(-.3, .3);
      const value13 = value8 * randomBetween(.6, 1.2);
      this.bits.add(particleKinds.Star, value5, value6, value7, Math.cos(value12) * value13, randomBetween(1.2, 3.6), Math.sin(value12) * value13, randomBetween(.55, .95), value11 * randomBetween(.6, 1.35), index16 % 3 ? value9 : paperColor, index16 % 3 ? value10 : 1.1, 7, 1.1, randomBetween(-9, 9), .3, .6);
    }
  }
  dust(value4, value5, value6, value7, value8, value9 = .06, value10 = 0, value11 = 0) {
    for (let index16 = this.n(value4), index17 = index16; index16 > 0; index16--) {
      const value12 = index16 / index17 * 6.283 + randomBetween(-.4, .4);
      const value13 = value7 * randomBetween(.6, 1.2);
      this.bits.add(particleKinds.Puff, value5 + Math.cos(value12) * .12, value9, value6 + Math.sin(value12) * .12, Math.cos(value12) * value13 + value10, randomBetween(.2, .9), Math.sin(value12) * value13 + value11, randomBetween(.35, .7), value8 * randomBetween(.6, 1.2), this.soot, .8, -.4, 4.5, randomBetween(-1.5, 1.5), 0, 1.9);
    }
  }
  chips(x, y, z, w) {
    for (let index16 = this.n(x); index16 > 0; index16--) {
      const value4 = randomBetween(0, 6.283);
      const value5 = w * randomBetween(.3, 1);
      this.bits.add(particleKinds.Chip, y + Math.cos(value4) * .3, .05, z + Math.sin(value4) * .3, Math.cos(value4) * value5, randomBetween(2, 5.6), Math.sin(value4) * value5, randomBetween(1, 1.9), randomBetween(.03, .075), this.paint[index16 & 1], 1, 9.8, 0, randomBetween(-13, 13), .32);
    }
  }
  arc(value4, athlete, bone, value5, value6, value7, value8, value9, value10, value11, value12, value13, value14) {
    value4.bone(athlete, bone, this.a);
    const value15 = this.bolts.add(this.a.x, this.a.y, this.a.z, value5, value6, value7, value8, value9, this.light[value10], value11, value12, value13, value14);
    value15.athlete = athlete;
    value15.bone = bone;
  }
  limbLight(x, athlete, z) {
    const athlete2 = x.view.athletes[athlete];
    const value4 = this.light[teamOf(athlete)];
    const value5 = z >= 3 ? 0 : 2;
    for (let index16 = value5; index16 < 4; index16++) {
      const athlete3 = this.limbs.find(item29 => !item29.ribbon);
      const value6 = athlete3 && this.ribbons.open(ribbonKinds.Line, value4, .024 + z * .0055, .26 + z * .055, (.9 + z * .27) * (x.view.lightsTeam === teamOf(athlete) ? .62 : 1));
      if (!athlete3 || !value6) {
        return;
      }
      athlete3.rise = z >= 3;
      athlete3.ribbon = value6;
      athlete3.athlete = athlete;
      athlete3.bone = trailJoints[index16];
      athlete3.act = athlete2.act;
      athlete3.seq = athlete2.actSeq;
    }
  }
  onEvent(event, scene) {
    this.colors(scene);
    this.powers.onEvent(event, scene);
    this.markers.onEvent(event);
    const state = scene.view;
    const group = this.stamps;
    const {
      x: event2,
      y: event3,
      z: event4
    } = event;
    const athlete = event.a >= 0 ? state.athletes[event.a] : null;
    const hitTeam = event.a >= 0 ? teamOf(event.a) : event.k === 1 ? 1 : 0;
    const value4 = this.light[hitTeam];
    const value5 = this.hot[hitTeam];
    const matches = state.lightsTeam >= 0;
    const value6 = event.a >= 0 && scene.localAthletes.includes(event.a);
    switch (event.type) {
      case "trick":
        {
          if (!athlete) {
            break;
          }
          const maxValue = Math.max(1, event.v);
          const point = scene.ballPos;
          group.add(stampKinds.Glint, faceStamp, point.x, point.y, point.z, .26, .08, .14 + Math.min(maxValue, 6) * .045, value4, 1.1 + maxValue * .12, 0, randomBetween(-.5, .5));
          if (maxValue >= 2) {
            group.add(stampKinds.Shock, floorStamp, athlete.x, 0, athlete.z, .42, .35, .65 + maxValue * .12, value4, .8 + maxValue * .14, .07);
          }
          if (maxValue >= 3) {
            this.sparks(3 + maxValue * 2, point.x, point.y, point.z, 2.6 + maxValue * .3, value4, 1.2 + maxValue * .2, .35);
          }
          if (maxValue >= 4) {
            group.add(stampKinds.Arc, floorStamp, athlete.x, 0, athlete.z, .4, .4, .8 + maxValue * .09, value4, 1.2 + maxValue * .16, 5);
          }
          if (maxValue >= 5) {
            group.add(stampKinds.Shock, floorStamp, athlete.x, 0, athlete.z, .6, .5, 1.5 + (maxValue - 5) * .4, value4, 1.4, .05, 0, 2, .04);
            this.punch.at(athlete.x, 1.1, athlete.z).shake(.1 + (maxValue - 5) * .06);
          }
          if (maxValue === 7) {
            group.add(stampKinds.Burst, floorStamp, athlete.x, 0, athlete.z, .7, .8, 2.6, value4, 1.5, 15, randomBetween(0, 6.283), 2, 0);
            group.add(stampKinds.Shock, floorStamp, athlete.x, 0, athlete.z, .9, .7, 4.4, value4, 1.7, .05, 0, 3, .1);
            group.add(stampKinds.Shock, faceStamp, athlete.x, athlete.y + 1, athlete.z, .5, .5, 2, value4, 1.5, .07, randomBetween(0, 6.283), 3, 0, this.behind(scene, event.a, athlete));
            this.dust(10, athlete.x, athlete.z, 3, .14, .05, 0);
            this.stars(10, athlete.x, .6, athlete.z, 3.6, value4, 1.8, .09);
            this.punch.shake(.34).lens(-.8).radial(.1, .03, .16).speedLines(.35, .06, .18);
          }
          this.scuff(athlete.x, athlete.z, Math.atan2(athlete.vz, athlete.vx), .26);
          break;
        }
      case "ankles":
        {
          const athlete2 = event.b >= 0 ? state.athletes[event.b] : athlete;
          if (!athlete2) {
            break;
          }
          const value7 = saturate(event.v || .7);
          const value8 = this.felled[athlete2.id];
          value8.k = .4 + .6 * value7;
          value8.team = hitTeam;
          group.add(stampKinds.Splat, floorStamp, athlete2.x, 0, athlete2.z, .7, .4, 1.2 + value7 * .4, value4, 1.5, 0, randomBetween(0, 6.283), 4);
          group.add(stampKinds.Burst, faceStamp, athlete2.x, .55, athlete2.z, .34, .45, 1.15 + value7 * .35, value4, 1.5, 11, randomBetween(-.2, .2), 3, 0, -.8);
          this.stars(12, athlete2.x, .5, athlete2.z, 3.4, value4, 1.8, .1);
          this.sparks(14, athlete2.x, .25, athlete2.z, 5.5, value4, 1.8, .5, .35, 0, 1, 0);
          this.scuff(athlete2.x, athlete2.z, Math.atan2(athlete2.vz, athlete2.vx), .6);
          this.punch.at(athlete2.x, .6, athlete2.z).shake(.3 + .15 * value7).shove(randomBetween(-1, 1) * .7, -1.2, randomBetween(-.25, .25)).radial(.16, .03, .17).aberration(.28, .25).drain(.75, .1, .22).lens(-.9).speedLines(.55, .06, .2);
          this.punch.impact(value4, event.a, athlete2.id, 1);
          break;
        }
      case "stumble":
        {
          const athlete3 = event.b >= 0 ? state.athletes[event.b] : athlete;
          if (!athlete3) {
            break;
          }
          this.stars(4, athlete3.x, .4, athlete3.z, 1.8, value4, 1.3, .06);
          this.scuff(athlete3.x, athlete3.z, Math.atan2(athlete3.vz, athlete3.vx), .42);
          this.dust(3, athlete3.x, athlete3.z, 1.3, .1);
          break;
        }
      case "steal":
      case "intercept":
        {
          const point2 = scene.ballPos;
          const value9 = event.b >= 0 ? state.athletes[event.b] : null;
          const enabled2 = !!(value9 && athlete && (value9.x - athlete.x) * scene.camera.matrixWorldInverse.elements[0] < 0);
          group.add(stampKinds.Slash, faceStamp, point2.x, point2.y + .12, point2.z, .42, 1.05, 1.4, value4, 2, 0, enabled2 ? Math.PI + randomBetween(.2, .6) : -randomBetween(.2, .6), 3, 0, .9);
          group.add(stampKinds.Glint, faceStamp, point2.x, point2.y, point2.z, .28, .1, .42, value4, 2, 0, randomBetween(-.4, .4));
          this.sparks(14, point2.x, point2.y, point2.z, 5, value4, 1.8, .4);
          this.punch.at(point2.x, point2.y, point2.z).shake(.26).shove(enabled2 ? 1.1 : -1.1, .2).aberration(.18, .2).lens(-.5);
          this.hitUntil = effectClock.uT.value + .35;
          this.hitTeam = hitTeam;
          break;
        }
      case "stealMiss":
        {
          if (!athlete) {
            break;
          }
          scene.bone(event.a, athlete.actDir >= 0 ? "handL" : "handR", this.a);
          const matches2 = Math.sin(athlete.yaw) * scene.camera.matrixWorldInverse.elements[0] < 0;
          group.add(stampKinds.Slash, faceStamp, this.a.x, this.a.y, this.a.z, .26, .5, .65, paperColor, .45, 0, matches2 ? Math.PI + randomBetween(0, .5) : -randomBetween(0, .5), 2);
          break;
        }
      case "shove":
        {
          if (!athlete || event.b < 0) {
            break;
          }
          const point3 = state.athletes[event.b];
          this.a.set((athlete.x + point3.x) / 2, 1.15, (athlete.z + point3.z) / 2);
          group.add(stampKinds.Burst, faceStamp, this.a.x, this.a.y, this.a.z, .26, .25, .7, value4, 1.4, 9, randomBetween(-.3, .3), 3, 0, -.5);
          group.add(stampKinds.Hatch, faceStamp, this.a.x, this.a.y, this.a.z, .3, .2, .9, value4, 1, 0, 0, 3, 0, -.5);
          this.sparks(8, this.a.x, this.a.y, this.a.z, 4, value4, 1.4, .35);
          this.punch.at(this.a.x, 1.1, this.a.z).shake(.24).shove(Math.sign(point3.x - athlete.x) * 1.2, 0, .1);
          break;
        }
      case "knocked":
        {
          const point4 = event.b >= 0 ? state.athletes[event.b] : null;
          if (!point4) {
            break;
          }
          const value10 = this.felled[point4.id];
          value10.k = .3 + .7 * saturate(event.v);
          value10.team = hitTeam;
          this.stars(6, point4.x, point4.y + 1.2, point4.z, 2.2, value4, 1.4, .07);
          break;
        }
      case "block":
        {
          const point5 = scene.ballPos;
          const value11 = saturate(event.v || .6);
          const value12 = this.behind(scene, event.a, point5);
          const value13 = event.k === 1 ? .67 : 1;
          if (event.k === 1) {
            group.add(stampKinds.Shock, faceStamp, point5.x, point5.y, point5.z, .6, .3, 1.95, value4, 1.8, .09, randomBetween(0, 6.283), 2, .03, value12);
            group.add(stampKinds.Burst, faceStamp, point5.x, point5.y, point5.z, .42, .3, 1.27, value4, 1.9, 17, randomBetween(-.3, .3), 2, 0, value12);
            this.sparks(30, point5.x, point5.y, point5.z, 11, paperColor, 2, .6);
            if (athlete) {
              group.add(stampKinds.Shock, floorStamp, athlete.x, 0, athlete.z, .8, .4, 3.2, value4, 1.3, .05, 0, 2, .05);
              this.dust(9, athlete.x, athlete.z, 2.6, .14, .05, 0);
            }
            this.punch.drain(.7, .05, .22);
          }
          group.add(stampKinds.Splat, faceStamp, point5.x, point5.y, point5.z, .5, .5 * value13, (1.1 + value11 * .5) * value13, value4, 1.7, 0, randomBetween(0, 6.283), 4, 0, value12);
          group.add(stampKinds.Hatch, faceStamp, point5.x, point5.y, point5.z, .42, .7 * value13, (1.8 + value11 * .9) * value13, value4, 1.7, 0, 0, 3, 0, value12);
          group.add(stampKinds.Burst, faceStamp, point5.x, point5.y, point5.z, .32, .3 * value13, (.75 + value11 * .4) * value13, value4, 1.9, 13, randomBetween(-.3, .3), 3, 0, value12);
          group.add(stampKinds.Shock, faceStamp, point5.x, point5.y, point5.z, .32, .25 * value13, (1.1 + value11 * .4) * value13, value4, 2, .17, randomBetween(0, 6.283), 3, 0, value12);
          group.add(stampKinds.Glow, faceStamp, point5.x, point5.y, point5.z, .35, 1.4 * value13, 1.9 * value13, value4, .6, 2.4, 0, 3, 0, value12);
          this.sparks(26, point5.x, point5.y, point5.z, 7.5, value4, 2.2, .5);
          this.stars(5, point5.x, point5.y, point5.z, 3, value4, 1.7, .07);
          if (athlete) {
            group.add(stampKinds.Dust, floorStamp, athlete.x, 0, athlete.z, .6, .3, 1.2, this.soot, 1);
          }
          this.punch.at(point5.x, point5.y, point5.z).shake((event.k === 1 ? .55 : .4) + .25 * value11).shove((event.x > 0 ? -1 : 1) * 1.8, -.7, (event.x > 0 ? 1 : -1) * .3).radial(.12 + .12 * value11, .02, .15).aberration(.35, .25).lens(-.9).flash(.12, .1).speedLines(.5 * value11 + .2, .05, .18);
          if (event.k === 1) {
            this.punch.impact(value4, event.a, event.b);
            if (!scene.replaying) {
              this.prints.want();
            }
          }
          this.hitUntil = effectClock.uT.value + .7;
          this.hitTeam = hitTeam;
          break;
        }
      case "dunkStart":
      case "layup":
        {
          if (!athlete) {
            break;
          }
          const value14 = event.type === "dunkStart" ? Math.min(5, Math.max(1, Math.round(event.v * 5))) : 0;
          const value15 = attackSign(hitTeam);
          if (value14) {
            this.limbLight(scene, event.a, value14);
          }
          group.add(stampKinds.Dust, floorStamp, athlete.x, 0, athlete.z, .5 + value14 * .05, .2, .75 + value14 * .16, this.soot, 1);
          this.dust(3 + value14, athlete.x, athlete.z, 1.3 + value14 * .2, .1, .05, -value15 * 1.2);
          if (value14 >= 2) {
            group.add(stampKinds.Shock, floorStamp, athlete.x, 0, athlete.z, .42, .25, .8 + value14 * .22, value4, .9 + value14 * .22, .09);
          }
          if (value14 >= 4) {
            group.add(stampKinds.Crack, floorStamp, athlete.x, 0, athlete.z, 2.6, .55, .75, value4, 1.7);
            this.sparks(12, athlete.x, .1, athlete.z, 4.5, value4, 1.8, .5, .5, 0, 1, 0);
            this.punch.shake(.18);
          }
          break;
        }
      case "dunk":
        this.slam(scene, event, dunks[event.k]?.tier ?? 1, event.v || .6, hitTeam);
        break;
      case "oop":
        this.slam(scene, event, 3 + ((alleyOops[event.k]?.need ?? 0) > 60 ? 1 : 0), Math.max(.75, event.v), hitTeam);
        break;
      case "poster":
        {
          const point6 = event.b >= 0 ? state.athletes[event.b] : null;
          if (point6) {
            group.add(stampKinds.Hatch, faceStamp, point6.x, point6.y + 1.2, point6.z, .45, .4, 2, value4, 1.2);
            this.stars(8, point6.x, point6.y + 1.3, point6.z, 3, value4, 1.7, .08);
          }
          this.punch.at(attackSign(hitTeam) * courtDimensions.hoopX, courtDimensions.rimY, 0).shake(.85).aberration(.6, .35).speedLines(1, .16, .3).drain(1, .12, .3).impact(value4, event.a, event.b, 2);
          if (!scene.replaying) {
            this.prints.want();
          }
          break;
        }
      case "dunkMiss":
        {
          const value16 = attackSign(hitTeam) * courtDimensions.hoopX;
          group.add(stampKinds.Burst, faceStamp, value16, courtDimensions.rimY, 0, .26, .2, .55, paperColor, .8, 9);
          this.sparks(12, value16, courtDimensions.rimY, 0, 4, this.c.set("#ffb070"), 1.5, .4);
          this.punch.at(value16, courtDimensions.rimY, 0).shake(.35).shove(0, .9);
          break;
        }
      case "release":
        {
          const point7 = scene.ballPos;
          if (athlete?.act === athleteActions.Shot && athlete.big) {
            group.add(stampKinds.Shock, faceStamp, point7.x, point7.y, point7.z, .6, .2, .9 + .5 * athlete.big, value4, 1.6, .06);
            this.sparks(10 + 14 * athlete.big, point7.x, point7.y, point7.z, 3.6, value4, 1.8, .5);
          }
          if (event.k !== 0) {
            break;
          }
          group.add(stampKinds.Glint, faceStamp, point7.x, point7.y, point7.z, .42, .18, .62, value4, 2.4, 0, randomBetween(-.2, .2));
          group.add(stampKinds.Shock, faceStamp, point7.x, point7.y, point7.z, .3, .12, .5, value5, 1.4, .1);
          this.sparks(12, point7.x, point7.y, point7.z, 3.2, value5, 1.7, .4);
          if (value6) {
            this.punch.at(point7.x, point7.y, point7.z).lens(-.35);
          }
          break;
        }
      case "net":
        {
          const value17 = (event.k < 0 ? -1 : 1) * courtDimensions.hoopX;
          const value18 = saturate(state.ball.quality);
          const value19 = event.k < 0 ? 1 : 0;
          const value20 = this.light[value19];
          const matches3 = value18 > .95;
          if (effectClock.uT.value - this.slamAt < .3 && this.slamAt >= 0) {
            break;
          }
          group.add(stampKinds.Net, faceStamp, value17, courtDimensions.rimY - .12, 0, .62, .55, 1 + value18 * .75, value20, 1.2 + value18 * .9, 0, 0, 2);
          group.add(stampKinds.Glow, faceStamp, value17, courtDimensions.rimY - .2, 0, .4, .8, 1.2, value20, .35 + value18 * .4, 2.2);
          this.sparks(6 + 14 * value18, value17, courtDimensions.rimY - .25, 0, 3.2, value20, 1.5, .5, .45, 0, -1, 0);
          if (matches3) {
            group.add(stampKinds.Glint, faceStamp, value17, courtDimensions.rimY - .05, 0, .5, .3, .85, value20, 2.4, 0, .1);
            this.stars(7, value17, courtDimensions.rimY - .2, 0, 2, value20, 1.7, .06);
            this.punch.at(value17, courtDimensions.rimY, 0).shake(.16).lens(-.4);
          }
          break;
        }
      case "score":
        {
          if (effectClock.uT.value - this.slamAt < .3 && this.slamAt >= 0) {
            break;
          }
          const value21 = attackSign(hitTeam) * courtDimensions.hoopX;
          group.add(stampKinds.Shock, floorStamp, value21, 0, 0, .7, .4, 1.7 + event.v * .7, value4, 1.2 + event.v * .25, .07);
          break;
        }
      case "rim":
        {
          const value22 = saturate(event.v / 7);
          this.sparks(3 + 7 * value22, event2, event3, event4, 2 + 3 * value22, this.c.set("#ffb070"), 1.4, .32);
          if (value22 > .35) {
            group.add(stampKinds.Burst, faceStamp, event2, event3, event4, .2, .08, .2 + .2 * value22, paperColor, .7, 8);
          }
          break;
        }
      case "board":
        {
          group.add(stampKinds.Shock, faceStamp, event2, event3, event4, .26, .08, .3 + saturate(event.v / 9) * .35, paperColor, .55, .1);
          break;
        }
      case "fence":
        {
          this.sparks(3, event2, event3, event4, 2, paperColor, .8, .3);
          break;
        }
      case "bounce":
        {
          if (event.v > 3.2) {
            group.add(stampKinds.Dust, floorStamp, event2, 0, event4, .36, .1, .24 + event.v * .028, this.soot, .8);
          }
          if (matches) {
            group.add(stampKinds.Shock, floorStamp, event2, 0, event4, .4, .1, .35 + event.v * .05, this.light[state.lightsTeam], 1.2, .1);
          }
          break;
        }
      case "dribble":
        {
          if (matches && athlete) {
            group.add(stampKinds.Shock, floorStamp, scene.ballPos.x, 0, scene.ballPos.z, .36, .1, .3 + event.v * .25, value4, 1 + event.v, .1);
          } else {
            if (event.v > .6) {
              group.add(stampKinds.Shock, floorStamp, scene.ballPos.x, 0, scene.ballPos.z, .2, .08, .2, paperColor, .35, .08);
            }
          }
          break;
        }
      case "jump":
        {
          if (athlete && event.v > .3) {
            this.dust(2 + event.v * 3, athlete.x, athlete.z, .9, .075);
          }
          if (athlete?.act === athleteActions.Shot && athlete.big) {
            group.add(stampKinds.Shock, floorStamp, athlete.x, 0, athlete.z, .5, .25, .9 + .7 * athlete.big, value4, 1.2 + .5 * athlete.big, .07);
            this.dust(5, athlete.x, athlete.z, 1.8, .09);
          }
          break;
        }
      case "land":
        {
          if (!athlete) {
            break;
          }
          const value23 = saturate(event.v);
          if (value23 > .18) {
            group.add(stampKinds.Dust, floorStamp, athlete.x, 0, athlete.z, .36 + value23 * .3, .2, .42 + value23 * .7, this.soot, 1);
          }
          this.dust(2 + value23 * 6, athlete.x, athlete.z, 1 + value23 * 1.4, .07 + value23 * .06);
          if (matches && teamOf(event.a) === state.lightsTeam) {
            group.add(stampKinds.Shock, floorStamp, athlete.x, 0, athlete.z, .45, .2, .7 + value23 * .8, value4, 1.3, .08);
          }
          if (value23 > .75) {
            this.punch.shake(.12 + .12 * value23).shove(0, -.5);
          }
          const value24 = athlete.act === athleteActions.Dunk ? athlete.big ?? 0 : 0;
          if (value24 > .7 && value23 > .5) {
            group.add(stampKinds.Shock, floorStamp, athlete.x, 0, athlete.z, .5, .3, 1 + 1.3 * value24, value4, 1.1 + .6 * value24, .07);
            if (value24 > .9) {
              group.add(stampKinds.Crack, floorStamp, athlete.x, 0, athlete.z, 2.2, .4, .62, value4, 1.3);
            }
            this.dust(5 + 5 * value24, athlete.x, athlete.z, 2.2, .12, .05, 0);
            this.punch.shake(.3 * value24).shove(0, -1.3 * value24);
          }
          break;
        }
      case "squeak":
        {
          if (athlete) {
            this.scuff(athlete.x, athlete.z, Math.atan2(athlete.vz, athlete.vx), .2 + .2 * saturate(event.v));
          }
          break;
        }
      case "step":
        {
          if (matches && athlete && athlete.sprinting) {
            group.add(stampKinds.Shock, floorStamp, event2, 0, event4, .32, .06, .26, value4, .8, .12);
          }
          break;
        }
      case "catch":
        {
          const point8 = scene.ballPos;
          group.add(stampKinds.Glint, faceStamp, point8.x, point8.y, point8.z, .2, .08, .2, value4, .9, 0, randomBetween(-.4, .4));
          break;
        }
      case "pass":
      case "lob":
        {
          const point9 = scene.ballPos;
          group.add(stampKinds.Shock, faceStamp, point9.x, point9.y, point9.z, .22, .08, event.type === "lob" ? .45 : .32, value4, .9, .12);
          break;
        }
      case "rebound":
        {
          const point10 = scene.ballPos;
          group.add(stampKinds.Shock, faceStamp, point10.x, point10.y, point10.z, .32, .15, .7, value4, 1.4, .1);
          group.add(stampKinds.Glint, faceStamp, point10.x, point10.y, point10.z, .3, .1, .35, value4, 1.7, 0, randomBetween(-.3, .3));
          if (value6) {
            this.punch.shake(.12);
          }
          break;
        }
      case "dive":
        {
          if (!athlete) {
            break;
          }
          const angle = Math.atan2(Math.cos(athlete.yaw), Math.sin(athlete.yaw));
          this.scuff(athlete.x, athlete.z, angle, .7);
          this.dust(8, athlete.x, athlete.z, 1.2, .14, .06, Math.sin(athlete.yaw) * 1.6, Math.cos(athlete.yaw) * 1.6);
          break;
        }
      case "switch":
        {
          if (athlete && value6) {
            group.add(stampKinds.Shock, floorStamp, athlete.x, 0, athlete.z, .34, 1.25, .5, value4, 1.6, .05, 0, 2);
          }
          break;
        }
      case "tip":
        {
          const point11 = scene.ballPos;
          group.add(stampKinds.Burst, faceStamp, point11.x, point11.y, point11.z, .3, .25, .7, value4, 1.5, 11);
          this.sparks(12, point11.x, point11.y, point11.z, 4.5, value4, 1.7);
          this.punch.at(point11.x, point11.y, point11.z).shake(.28);
          break;
        }
      case "chargeBank":
        this.discharge(scene, event.k === 1 ? 1 : 0, saturate(event.v));
        break;
      case "voltFull":
        {
          const value25 = (event.k === 1 ? 1 : 0) * 3;
          const value26 = this.light[event.k === 1 ? 1 : 0];
          for (let index16 = value25; index16 < value25 + 3; index16++) {
            const point12 = state.athletes[index16];
            group.add(stampKinds.Arc, floorStamp, point12.x, 0, point12.z, .7, .4, 1.15, value26, 2, 7);
            group.add(stampKinds.Shock, floorStamp, point12.x, 0, point12.z, .5, 1, .48, value26, 1.8, .06, 0, 2);
          }
          break;
        }
      case "lightsOut":
        {
          const value27 = event.k === 1 ? 1 : 0;
          const point13 = athlete ?? state.athletes[value27 * 3];
          this.fuse = .42;
          this.fuseId = point13.id;
          this.punch.at(point13.x, 1.2, point13.z).shake(.34).shove(0, -1).drain(.9, .38, .2).blackout(this.light[value27], point13.id);
          break;
        }
      case "lightsOn":
        {
          const value28 = event.k === 1 ? 1 : 0;
          const point14 = athlete ?? null;
          const value29 = point14?.x ?? scene.ballPos.x;
          const value30 = point14?.z ?? scene.ballPos.z;
          if (event.v > 0) {
            this.field.shatter(value29, value30, this.light[value28]);
            for (let index17 = this.n(46); index17 > 0; index17--) {
              const value31 = randomBetween(0, 6.283);
              const value32 = Math.sqrt(Math.random()) * 7;
              this.bits.add(particleKinds.Shard, value29 + Math.cos(value31) * value32, .05, value30 + Math.sin(value31) * value32, Math.cos(value31) * randomBetween(.5, 3), randomBetween(2.5, 6.5), Math.sin(value31) * randomBetween(.5, 3), randomBetween(.8, 1.5), randomBetween(.05, .14), this.light[value28], 2, 9.8, 0, randomBetween(-10, 10), .25, 1, value32 * .045);
            }
            this.sparks(24, value29, 1, value30, 7, this.light[value28], 2.2, .6);
            this.punch.at(value29, (point14?.y ?? 0) + 1.2, value30).shake(.6).aberration(.7, .4).flash(.3, .2).radial(.2, .03, .2).lens(-1).impact(this.light[1 - value28], event.a);
          } else {
            group.add(stampKinds.Shock, floorStamp, value29, 0, value30, 1.1, .5, 9, this.light[value28], 1.3, .02, 0, 2);
          }
          break;
        }
      case "gamePoint":
        {
          const value33 = (event.k === 1 ? 1 : 0) * 3;
          const value34 = this.light[event.k === 1 ? 1 : 0];
          for (let index18 = value33; index18 < value33 + 3; index18++) {
            group.add(stampKinds.Shock, floorStamp, state.athletes[index18].x, 0, state.athletes[index18].z, .8, .5, 1.5, value34, 1.7, .05, 0, 2);
          }
          break;
        }
      case "heat":
        {
          if (!athlete) {
            break;
          }
          group.add(stampKinds.Arc, floorStamp, athlete.x, 0, athlete.z, .5, .35, .85, value4, 1.6, 6);
          group.add(stampKinds.Glint, faceStamp, athlete.x, athlete.y + 1.2, athlete.z, .35, .2, .6, value4, 1.5, 0, .2);
          break;
        }
      case "win":
        {
          const value35 = event.k === 1 ? 1 : 0;
          this.punch.shake(.4).flash(.3, .3).lens(-.8);
          for (let index19 = value35 * 3; index19 < value35 * 3 + 3; index19++) {
            group.add(stampKinds.Shock, floorStamp, state.athletes[index19].x, 0, state.athletes[index19].z, .9, .5, 2.4, this.light[value35], 1.9, .06, 0, 2);
          }
          break;
        }
    }
  }
  onBeat(event, scene) {
    const group = this.stamps;
    const {
      x: event2,
      y: event3,
      z: event4
    } = event;
    const value4 = this.light[teamOf(event.a)];
    const angle = Math.atan2(Math.cos(event.yaw), Math.sin(event.yaw));
    switch (event.type) {
      case "skid":
        this.scuff(event2, event4, angle, .14 + .2 * event.v);
        if (event.v > .4) {
          this.dust(1 + 2 * event.v, event2, event4, .8, .05 + .04 * event.v, .04, Math.cos(angle) * .9, Math.sin(angle) * .9);
        }
        break;
      case "foot":
        if (scene.view.athletes[event.a].sprinting) {
          this.dust(event.v > .72 ? 2 : 1, event2, event4, .45, .05, .04, -Math.cos(angle) * 1.1, -Math.sin(angle) * 1.1);
        } else {
          if (event.v > .72) {
            this.dust(1, event2, event4, .5, .045, .03);
          }
        }
        break;
      case "dash":
        this.dash(event, scene, Math.cos(angle), Math.sin(angle), angle);
        break;
      case "slap":
        if (event.v < .3) {
          break;
        }
        group.add(stampKinds.Glint, faceStamp, event2, event3, event4, .22, .1, .24 + .2 * event.v, value4, 1.2 + event.v, 0, randomBetween(-.4, .4));
        if (event.v > .6) {
          group.add(stampKinds.Burst, faceStamp, event2, event3, event4, .2, .1, .3, paperColor, .8, 8, randomBetween(-.3, .3));
          this.sparks(5, event2, event3, event4, 2.4, value4, 1.4, .3);
        }
        break;
      case "down":
        {
          const value5 = this.felled[event.a];
          const value6 = value5.k;
          const value7 = value5.team < 0 ? paperColor : this.light[value5.team];
          const matches = scene.view.athletes[event.a].act === athleteActions.Ankles;
          group.add(stampKinds.Dust, floorStamp, event2, 0, event4, .7 + .2 * value6, .35, 1.3 + value6 * .7, this.soot, 1, 0, randomBetween(0, 6));
          group.add(stampKinds.Shock, floorStamp, event2, 0, event4, .5, .3, 1.5 + value6, value7, .8 + .8 * value6, .09);
          this.dust(5 + 5 * value6, event2, event4, 1.6 + 1.2 * value6, .13 + .04 * value6);
          if (matches || value6 > .8) {
            group.add(stampKinds.Crack, floorStamp, event2, 0, event4, matches ? 1.3 : 3.4, .8 + value6 * .6, .9 + value6 * .8, value7, 1.9);
            this.chips(3 + 5 * value6, event2, event4, 1.4);
            this.sparks(8 * value6, event2, .1, event4, 4, value7, 1.6, .45, .4, 0, 1, 0);
          }
          this.punch.at(event2, .2, event4).shake(.14 + .24 * value6).shove(0, -.5 - 1.1 * value6).lens(-.25 * value6);
          if (matches) {
            this.chalk.add(event.a, event2, event4, scene);
          }
          value5.k = .4;
          value5.team = -1;
          break;
        }
    }
  }
  dash(point, value4, value5, value6, value7) {
    const group = this.stamps;
    const value8 = value4.localAthletes.includes(point.a);
    const value9 = point.v * (value8 ? 1 : .6);
    const value10 = point.x - value5 * .4;
    const value11 = point.z - value6 * .4;
    group.add(stampKinds.Dust, floorStamp, value10, 0, value11, .42, .22, .45 + .4 * value9, this.soot, 1);
    this.dust(3 + 5 * value9, value10, value11, .9, .06 + .05 * value9, .05, -value5 * 2.1, -value6 * 2.1);
    this.scuff(value10, value11, value7, .24 + .1 * value9);
    group.add(stampKinds.Shock, floorStamp, value10, 0, value11, .32, .15, .4 + .5 * value9, this.light[teamOf(point.a)], .5 + .9 * value9, .07);
    if (value8 && this.rate > .8) {
      this.punch.rush(point.x + value5 * 7, 1.1, point.z + value6 * 7, point.v / value4.localAthletes.length);
    }
  }
  scuff(x, y, z, w) {
    this.stamps.add(stampKinds.Scuff, floorStamp, x + randomBetween(-.08, .08), 0, y + randomBetween(-.08, .08), 4.5, w, w * 1.05, inkColor, 0, randomBetween(-.35, .35), z + randomBetween(-.25, .25));
  }
  slam(scene, event, tier, intensity2, team) {
    const view = scene.view;
    const group = this.stamps;
    const value4 = this.light[team];
    this.hot[team];
    const value5 = attackSign(team) * courtDimensions.hoopX;
    const rimY = courtDimensions.rimY;
    const value6 = tier + intensity2 - .5;
    const matches = view.lightsTeam === team;
    const value7 = matches ? .8 : 1;
    const value8 = -1.2;
    this.slamAt = effectClock.uT.value;
    const value9 = tier >= 3 ? .05 : 0;
    group.add(stampKinds.Splat, faceStamp, value5, rimY, 0, .4 + tier * .04, .6, .95 + value6 * .3, value4, 1.5 * value7, 0, randomBetween(0, 6.283), 4, 0, value8);
    if (tier >= 3) {
      group.add(stampKinds.Hatch, faceStamp, value5, rimY, 0, .4 + tier * .02, 1, 1.7 + value6 * .4, value4, 1.6 * value7, 0, 0, 3, 0, value8);
    }
    group.add(stampKinds.Shock, faceStamp, value5, rimY, 0, .34 + tier * .03, .35, .95 + value6 * .34, value4, (1.4 + value6 * .2) * value7, .15, randomBetween(0, 6.283), 3, value9, value8);
    group.add(stampKinds.Burst, faceStamp, value5, rimY, 0, .22 + tier * .02, .35, .62 + value6 * .19, value4, matches ? 1.1 : 1.8, 9 + tier * 2, randomBetween(-.3, .3), 3, 0, value8);
    group.add(stampKinds.Net, faceStamp, value5, rimY - .1, 0, .5, .7, 1.1 + value6 * .26, value4, 1.5 * value7, 0, 0, 2, value9, value8);
    group.add(stampKinds.Glow, faceStamp, value5, rimY, 0, .3 + tier * .03, 1.2 + value6 * .25, 1.6 + value6 * .35, value4, .35 + value6 * .08, 2.6, 0, 3, value9 + .02, value8);
    this.sparks(14 + tier * 9, value5, rimY - .05, 0, 4.5 + value6 * .9, value4, (1.7 + value6 * .2) * value7, .5 + tier * .06, .25, 0, -.6, 0, .01 + tier * .001);
    const value10 = value5 - Math.sign(value5) * .25;
    group.add(stampKinds.Dust, floorStamp, value10, 0, 0, .8 + tier * .06, .5, 1.3 + value6 * .42, this.soot, 1, 0, randomBetween(0, 6), 3, .05);
    group.add(stampKinds.Shock, floorStamp, value10, 0, 0, .5 + tier * .05, .4, 1.8 + value6 * .62, value4, (1.1 + value6 * .16) * value7, .1, randomBetween(0, 6.283), 3, value9);
    this.dust(4 + tier * 2, value10, 0, 1.6 + tier * .4, .14);
    if (tier >= 3) {
      group.add(stampKinds.Crack, floorStamp, value10, 0, 0, 3.4, 1 + value6 * .22, 1.15 + value6 * .28, value4, 1.9 * value7, 0, 0, 3, .02);
      this.chips(8 + tier * 5, value10, 0, 1.6 + tier * .45);
      this.stars(4 + tier, value5, rimY, 0, 3, value4, 1.8, .075);
    }
    if (matches || tier >= 5) {
      const boardY0 = courtDimensions.boardY0;
      const value11 = Math.sign(value5) * courtDimensions.boardX;
      for (let index16 = 0; index16 < 5; index16++) {
        const value12 = index16 & 1 ? 1 : -1;
        if (index16 < 2) {
          this.bolts.add(value5, rimY, 0, value11, boardY0 + randomBetween(.3, 1), value12 * courtDimensions.boardHalfW, randomBetween(.25, .5), .045, value4, 2.2, .3, 0, randomBetween(0, .12));
        } else {
          this.bolts.add(value5, rimY, 0, value10 + value12 * randomBetween(1.1, 2.4), .02, -randomBetween(.5, 1.9), randomBetween(.3, .6), .05, value4, 2.3, .24, 0, randomBetween(0, .2));
        }
      }
      group.add(stampKinds.Arc, floorStamp, value10, 0, 0, .7, .8, 2.4, value4, 2.6, 9, 0, 3, .05);
    }
    const value13 = this.punch.at(value5, rimY, 0);
    value13.shake(.26 + tier * .11 + intensity2 * .08).shove(0, -.8 - tier * .32, randomBetween(-.1, .1) * tier).lens(-.4 - tier * .16).radial(.09 + tier * .045, .02, .13 + tier * .018).aberration(.08 + tier * .08, .25);
    if (tier >= 3) {
      value13.speedLines(.35 + (tier - 3) * .3, .05, .2).flash(.05 * tier, .12).impact(value4, event.a, -1, tier === 3 ? 0 : tier === 4 ? 1 : 2);
    }
    if (tier >= 5 && !scene.replaying) {
      this.prints.want();
    }
  }
  ignite(first, second) {
    const group = this.stamps;
    const emberTeam = teamOf(second);
    const value4 = this.light[emberTeam];
    const point = first.view.athletes[second];
    this.emberTeam = emberTeam;
    this.field.ignite(point.x, point.z, value4);
    group.add(stampKinds.Arc, floorStamp, point.x, 0, point.z, 1, .8, 2.6, value4, 2.6, 9);
    group.add(stampKinds.Crack, floorStamp, point.x, 0, point.z, 3.2, 1.3, 1.7, value4, 2.6);
    group.add(stampKinds.Shock, faceStamp, point.x, point.y + 1.1, point.z, .55, .3, 3.4, value4, 2.2, .07, randomBetween(0, 6.283), 3, 0, -1);
    group.add(stampKinds.Glow, faceStamp, point.x, point.y + 1.1, point.z, .8, 2.4, 3.4, value4, .42, 2, 0, 3, 0, -1);
    for (let index16 = 0; index16 < 6; index16++) {
      const value5 = index16 / 6 * 6.283 + randomBetween(0, .8);
      const value6 = randomBetween(1.4, 2.8);
      this.arc(first, second, index16 & 1 ? "handR" : "handL", point.x + Math.cos(value5) * value6, index16 < 2 ? randomBetween(4.5, 6) : .03, point.z + Math.sin(value5) * value6, randomBetween(.45, .85), .045, emberTeam, 2.2, .26, .2, randomBetween(0, .3));
    }
    this.sparks(40, point.x, point.y + 1.1, point.z, 8, value4, 2.4, .8, .25, 0, 1, 0, .013);
    this.punch.at(point.x, 1.2, point.z).shake(.65).shove(0, -1.2).lens(1.3).radial(.2, .04, .24).aberration(.5, .4).hush();
  }
  discharge(x, y, z) {
    const state = x.view;
    const value4 = state.scorer >= 0 && teamOf(state.scorer) === y ? state.scorer : y * 3;
    const point = state.athletes[value4];
    const value5 = this.light[y];
    const value6 = attackSign(y) * courtDimensions.hoopX;
    const rounded = Math.round(2 + saturate(z * 3) * 5);
    for (let index16 = 0; index16 < rounded; index16++) {
      const value7 = randomBetween(0, 6.283);
      this.arc(x, value4, index16 & 1 ? "handL" : index16 % 4 ? "chest" : "handR", value6 + Math.cos(value7) * courtDimensions.rimR, courtDimensions.rimY, Math.sin(value7) * courtDimensions.rimR, randomBetween(.22, .42), .035 + z * .05, y, 1.9 + z, .1, randomBetween(.1, .7), index16 * .07);
    }
    this.stamps.add(stampKinds.Arc, floorStamp, point.x, 0, point.z, .6 + z * .3, .45, 1.1 + z * 1.2, value5, 1.8 + z, 6);
    this.stamps.add(stampKinds.Arc, faceStamp, value6, courtDimensions.rimY, 0, .55, .3, .75 + z * .8, value5, 1.8 + z, 7);
    this.stamps.add(stampKinds.Glow, faceStamp, value6, courtDimensions.rimY, 0, .6, .9, 1.3, value5, .5 + z * .5, 2.2);
    this.sparks(8 + z * 20, value6, courtDimensions.rimY, 0, 4, value5, 1.8, .5);
    if (z > .25) {
      this.punch.at(value6, courtDimensions.rimY, 0).shake(.15 + z * .3).aberration(.4 * z + .2, .3);
    }
  }
  update(dt, scene, post) {
    this.colors(scene);
    const state = scene.view;
    const value4 = state.time - this.lastTime;
    if (this.lastTime >= 0 && (value4 < -1e-4 || value4 > .6)) {
      this.reset();
    }
    this.lastTime = state.time;
    if (dt > 0) {
      this.rate = damp(this.rate, clamp(value4 / dt, 0, 1.25), 30, dt);
    }
    const value5 = dt * this.rate;
    effectClock.uT.value += value5;
    if (this.fuse > 0 && (this.fuse -= dt) <= 0) {
      this.ignite(scene, this.fuseId);
    }
    this.follow(scene);
    this.runners(scene);
    this.wires(scene);
    this.leak(value5, scene);
    const matches = state.lightsTeam >= 0;
    if (matches) {
      this.emberTeam = state.lightsTeam;
    }
    this.embers = damp(this.embers, matches && this.fuse <= 0 ? .35 + .65 * this.opts.density : 0, matches ? 1.6 : 5, value5);
    const matches2 = state.phase === matchPhases.GameOver;
    this.rain = damp(this.rain, matches2 && state.winner >= 0 ? .3 + .7 * this.opts.density : 0, matches2 ? 1.1 : 6, dt);
    this.powers.update(value5, scene);
    const {
      air
    } = this.powers;
    const matches3 = this.embers >= air.amount;
    const point = matches3 ? this.markOf(scene) : air;
    this.field.update(matches3 ? this.embers < .01 ? 0 : this.embers : air.amount, matches3 ? this.light[this.emberTeam] : air.color, point.x, point.z, this.rain < .01 ? 0 : this.rain, this.light[state.winner === 1 ? 1 : 0], matches3 ? 1 : air.rise);
    this.shown = damp(this.shown, matches2 || state.phase === matchPhases.Intro && state.phaseT < 2.6 ? 0 : 1, 6, dt);
    this.markers.update(value5, scene, this.opts, this.shown < .01 ? 0 : this.shown);
    const athlete = state.ball.owner >= 0 ? state.athletes[state.ball.owner] : null;
    if (athlete && athlete.act === athleteActions.Dunk && athlete.actT > .3 && athlete.actK === 0) {
      const dunk = dunks[athlete.actVar];
      if (dunk && dunk.tier >= 4) {
        this.punch.at(attackSign(teamOf(athlete.id)) * courtDimensions.hoopX, courtDimensions.rimY, 0).strain(saturate((athlete.actT - .3) / (dunk.contact - .3)) * (dunk.tier === 5 ? 1 : .7));
      }
    }
    this.star(dt, scene);
    this.chalk.update(scene);
    this.prints.update(scene);
    this.stamps.update();
    this.bits.update();
    this.ribbons.update(!!scene.replaying);
    this.bolts.update();
    this.punch.update(dt, scene.camera, this.opts, post, state.phase === matchPhases.Intro ? .085 : matches2 && state.phaseT > 1.2 ? .07 : 0);
    post.saturation *= this.powers.tone;
    if (this.punch.fresh && this.punch.now) {
      const {
        star: drawn,
        other,
        at,
        negative
      } = this.punch.now;
      this.artist.compose(post.panel, scene, drawn, other, at, drawn === this.drawn);
      this.drawn = drawn;
      post.panel.no++;
      if (!negative) {
        post.print = this.prints.take(scene, post.panel, this.artist.span);
      }
    } else {
      if (!this.punch.now) {
        this.drawn = -1;
      }
    }
  }
  star(first, second) {
    const state = second.view;
    let result2 = -1;
    for (const athlete of state.athletes) {
      if ((athlete.act === athleteActions.Dunk || athlete.act === athleteActions.Oop) && athlete.y > .12 && (result2 = athlete.id, athlete.id === state.ball.owner)) {
        break;
      }
    }
    if (result2 >= 0 && result2 !== this.flyer) {
      this.flyer = result2;
      this.veil = 0;
    }
    this.veil = damp(this.veil, result2 >= 0 ? second.replaying ? 1 : .5 : 0, result2 >= 0 ? 14 : 5, first);
    const {
      head,
      feet
    } = this.ribbons;
    if (this.veil < .02) {
      head.w = 0;
    } else {
      second.bone(this.flyer, "head", this.a);
      head.set(this.a.x, this.a.y + .1, this.a.z, this.veil);
      second.bone(this.flyer, "footL", this.a);
      second.bone(this.flyer, "footR", this.b);
      feet.addVectors(this.a, this.b).multiplyScalar(.5);
    }
    const point = result2 >= 0 ? state.athletes[result2] : null;
    const value4 = !!point && point.actK === 0 && (point.act === athleteActions.Oop || (point.big ?? 0) > (state.lightsTeam >= 0 ? .7 : .5));
    if (value4) {
      sharedSceneUniforms.uFlightFar.value = Math.hypot(second.camera.position.x - point.x, second.camera.position.z - point.z);
    }
    if (value4 && this.spotOn !== result2) {
      this.lampBack();
      this.spotOn = result2;
      this.spotWas = this.artist.lamp(result2)?.uTeamRimStrength.value ?? 0;
    }
    this.spot = value4 ? damp(this.spot, 1, 9, first) : 0;
    sharedSceneUniforms.uFlight.value = !this.opts.flash || second.replaying && state.lightsTeam < 0 ? 0 : this.spot;
    if (this.spotOn < 0) {
      return;
    }
    if (!value4) {
      this.lampBack();
      return;
    }
    const value5 = this.artist.lamp(result2);
    const value6 = teamOf(result2);
    const spot = this.spot;
    if (value5) {
      value5.uTeamRim.value.copy(this.light[value6]).lerp(this.hot[value6], .75 * spot);
      value5.uTeamRimStrength.value = this.spotWas * (1 + .6 * spot);
      value5.uFlashColor.value.copy(this.light[value6]);
      value5.uFlash.value = .09 * spot;
    }
  }
  lampBack() {
    const value4 = this.spotOn >= 0 ? this.artist.lamp(this.spotOn) : null;
    if (value4) {
      value4.uTeamRim.value.copy(this.light[teamOf(this.spotOn)]);
      value4.uTeamRimStrength.value = this.spotWas;
      value4.uFlash.value = 0;
    }
    this.spotOn = -1;
  }
  behind(x, y, point) {
    if (y < 0) {
      return -.8;
    }
    const elements = x.camera.matrixWorld.elements;
    x.bone(y, "chest", this.a);
    return -clamp((point.x - this.a.x) * elements[8] + (point.y - this.a.y) * elements[9] + (point.z - this.a.z) * elements[10] + .55, .8, 2.2);
  }
  markOf(value4) {
    const state = value4.view;
    const owner = state.ball.owner;
    if (owner >= 0 && teamOf(owner) === this.emberTeam) {
      return state.athletes[owner];
    }
    return state.athletes[this.emberTeam * 3];
  }
  follow(scene) {
    const state = scene.view;
    const ball = state.ball;
    const point = scene.ballPos;
    const athlete = ball.owner >= 0 ? state.athletes[ball.owner] : null;
    let trail = 0;
    if (ball.mode === ballModes.Held && athlete) {
      if (athlete.act === athleteActions.Trick) {
        trail = 1;
      } else {
        if ((athlete.act === athleteActions.Dunk || athlete.act === athleteActions.Oop || athlete.act === athleteActions.Layup) && athlete.y > .1) {
          trail = 2;
        } else {
          if (state.lightsTeam >= 0 && state.lightsTeam === teamOf(ball.owner)) {
            trail = 5;
          }
        }
      }
    } else {
      if (ball.mode === ballModes.Shot) {
        trail = effectClock.uT.value < this.hitUntil ? 6 : 3;
      } else {
        if (ball.mode === ballModes.Pass) {
          trail = 4;
        } else {
          if (ball.mode === ballModes.Loose || ball.mode === ballModes.Scored) {
            trail = effectClock.uT.value < this.hitUntil ? 6 : state.lightsTeam >= 0 ? 5 : 0;
          }
        }
      }
    }
    if (trail !== this.trail || trail !== 0 && !this.brush) {
      this.brush?.end();
      this.brush = null;
      this.trail = trail;
      const value4 = athlete ? ball.owner : ball.from >= 0 ? ball.from : ball.last;
      const value5 = trail === 6 ? this.hitTeam : value4 >= 0 ? teamOf(value4) : 0;
      const value6 = this.light[value5];
      const matches = state.lightsTeam === value5;
      const value7 = matches ? 1.35 : 1;
      const value8 = value4 >= 0 ? saturate(state.athletes[value4].heat / 12) : 0;
      switch (trail) {
        case 1:
          {
            const minValue = Math.min(athlete?.chain ?? 1, 7);
            this.brush = this.ribbons.open(ribbonKinds.Trick, value6, (.055 + minValue * .014) * value7, .34 + minValue * .035, (1 + minValue * .22) * value7);
            break;
          }
        case 2:
          this.brush = this.ribbons.open(ribbonKinds.Stroke, value6, .1, .42, matches ? 1.15 : 1.5);
          break;
        case 3:
          {
            const value9 = saturate(ball.quality);
            const athlete2 = value4 >= 0 ? state.athletes[value4] : null;
            const value10 = this.comet = athlete2 && athlete2.act === athleteActions.Shot ? athlete2.big ?? 0 : 0;
            const value11 = value10 ? 1 : value9;
            this.brush = this.ribbons.open(ribbonKinds.Stroke, value6, (.055 + value11 * .05 + value8 * .03 + value10 * .05) * value7, .24 + value11 * .2 + value8 * .1 + value10 * .45, (.75 + value11 * .95 + value8 * .7 + value10 * .5) * value7);
            break;
          }
        case 4:
          {
            const value12 = ball.from >= 0 && ball.to >= 0 ? saturate((lengthXZ(state.athletes[ball.to].x - state.athletes[ball.from].x, state.athletes[ball.to].z - state.athletes[ball.from].z) - 8) / 9) : 0;
            this.brush = this.ribbons.open(ribbonKinds.Stroke, value6, ((ball.hoop ? .085 : .06) + .03 * value12) * value7, (ball.hoop ? .5 : .22) + .3 * value12, ((ball.hoop ? 1.4 : .85) + .5 * value12) * value7);
            break;
          }
        case 5:
          this.brush = this.ribbons.open(ribbonKinds.Line, this.light[state.lightsTeam < 0 ? value5 : state.lightsTeam], .055, .34, 1.3);
          break;
        case 6:
          this.brush = this.ribbons.open(ribbonKinds.Stroke, value6, .12, .42, 2);
          break;
      }
    }
    if (this.brush) {
      if (trail === 1 && athlete) {
        const minValue2 = Math.min(athlete.chain, 7);
        this.brush.width = damp(this.brush.width, .055 + minValue2 * .014, .4, 1);
        this.brush.glow = damp(this.brush.glow, 1 + minValue2 * .22, .4, 1);
      }
      this.ribbons.push(this.brush, point.x, point.y, point.z);
    }
  }
  runners(scene) {
    const state = scene.view;
    for (const limb of this.limbs) {
      if (!limb.ribbon) {
        continue;
      }
      const athlete = state.athletes[limb.athlete];
      if (!(athlete.actSeq === limb.seq && (athlete.act === athleteActions.Dunk || athlete.act === athleteActions.Oop) && (athlete.y > .12 || athlete.actT < .3) && !(limb.rise && athlete.vy < -.8))) {
        limb.ribbon.end();
        limb.ribbon = null;
        continue;
      }
      scene.bone(limb.athlete, limb.bone, this.a);
      this.ribbons.push(limb.ribbon, this.a.x, this.a.y, this.a.z);
    }
    for (let index16 = 0; index16 < athleteCount; index16++) {
      const athlete2 = state.athletes[index16];
      const value4 = lengthXZ(athlete2.vx, athlete2.vz);
      const value5 = athlete2.sprinting && value4 > 5.2 && athlete2.y < .4;
      let wisp = this.wisps[index16];
      if (value5 && !wisp) {
        wisp = this.wisps[index16] = this.ribbons.open(ribbonKinds.Wisp, this.light[teamOf(index16)], .4, .34, .95);
        if (wisp) {
          wisp.fade = 0;
        }
      }
      if (!!wisp) {
        if (!value5) {
          wisp.end();
          this.wisps[index16] = null;
          continue;
        }
        wisp.fade = damp(wisp.fade, saturate((value4 - 5) / 2) * (state.lightsTeam === teamOf(index16) ? 1.2 : .85), .2, 1);
        this.ribbons.push(wisp, athlete2.x, athlete2.y + scene.cfg.athletes[index16].body.height * .42, athlete2.z);
      }
    }
  }
  wires(value4) {
    for (const item29 of this.bolts.list) {
      if (item29.athlete >= 0 && item29.until > effectClock.uT.value) {
        value4.bone(item29.athlete, item29.bone, item29.from);
      }
    }
  }
  leak(first, second) {
    const state = second.view;
    const ball = state.ball;
    const athlete = ball.owner >= 0 ? state.athletes[ball.owner] : null;
    const value4 = athlete ? teamOf(ball.owner) : ball.from >= 0 ? teamOf(ball.from) : 0;
    let result2 = 0;
    for (athlete && athlete.act === athleteActions.Trick && athlete.chain >= 3 && (result2 += (athlete.chain - 2) * 9), state.lightsTeam >= 0 && (athlete ? value4 === state.lightsTeam : ball.mode === ballModes.Shot) && (result2 += 26), this.trail === 2 && athlete && athlete.act === athleteActions.Dunk && (dunks[athlete.actVar]?.tier ?? 1) >= 4 && (result2 += 55), this.trail === 3 && (result2 += 60 * this.comet), this.shed += first * result2 * (.35 + .65 * this.opts.density); this.shed >= 1;) {
      this.shed--;
      const point = second.ballPos;
      this.bits.add(particleKinds.Spark, point.x, point.y, point.z, randomBetween(-1.4, 1.4), randomBetween(-.6, 1.6), randomBetween(-1.4, 1.4), randomBetween(.25, .6), randomBetween(.007, .012), this.light[value4], 2, 6, 1.5);
    }
    const lobMask = this.markers.lobMask;
    if (lobMask && Math.random() < first * 16) {
      for (let index16 = 0; index16 < athleteCount; index16++) {
        if (!(lobMask >> index16 & 1)) {
          continue;
        }
        const point2 = state.athletes[index16];
        const value5 = randomBetween(0, 6.283);
        this.bits.add(particleKinds.Spark, point2.x + Math.cos(value5) * .48, .05, point2.z + Math.sin(value5) * .48, Math.cos(value5) * .5, randomBetween(1.4, 2.8), Math.sin(value5) * .5, .35, .009, this.light[teamOf(index16)], 2.2, 4, 2);
      }
    }
  }
  reset() {
    this.stamps.clear();
    this.bits.clear();
    this.ribbons.clear();
    this.bolts.clear();
    this.field.clear();
    this.markers.clear();
    this.punch.clear();
    this.brush = null;
    this.trail = 0;
    this.hitUntil = -1;
    this.fuse = 0;
    this.slamAt = -1;
    this.wisps.fill(null);
    for (const limb of this.limbs) {
      limb.ribbon = null;
    }
    this.powers.clear();
    this.flyer = -1;
    this.veil = this.spot = sharedSceneUniforms.uFlight.value = 0;
    this.lampBack();
    for (const item29 of this.felled) {
      item29.k = .4;
      item29.team = -1;
    }
  }
  dispose() {
    this.powers.clear();
    sharedSceneUniforms.uFlight.value = 0;
    this.root.removeFromParent();
    this.chalk.dispose();
    this.prints.dispose();
    this.stamps.dispose();
    this.bits.dispose();
    this.ribbons.dispose();
    this.bolts.dispose();
    this.field.dispose();
    this.markers.dispose();
  }
}
function createMatchEffects(scene, options2) {
  return new MatchEffects(scene, options2);
}

export { createMatchEffects }
