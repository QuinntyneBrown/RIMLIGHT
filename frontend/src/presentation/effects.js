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
// Route events and beats into team-colored cues, advancing trails and contacts on scaled time even with flash and shake off.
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
  sparks(baseCount, x, y, z, speed, color, glow, lifeSeconds = .45, directionBias = 0, dirX = 0, dirY = 1, dirZ = 0, size = .011) {
    for (let index16 = this.n(baseCount); index16 > 0; index16--) {
      const value4 = randomBetween(-1, 1);
      const value5 = randomBetween(0, 6.283);
      const magnitude = Math.sqrt(1 - value4 * value4);
      const value6 = speed * randomBetween(.35, 1.15);
      let result2 = magnitude * Math.cos(value5);
      let value42 = value4;
      let result3 = magnitude * Math.sin(value5);
      if (directionBias > 0) {
        result2 = lerp(result2, dirX, directionBias);
        value42 = lerp(value42, dirY, directionBias);
        result3 = lerp(result3, dirZ, directionBias);
      }
      this.bits.add(particleKinds.Spark, x, y, z, result2 * value6, value42 * value6, result3 * value6, lifeSeconds * randomBetween(.6, 1.25), size * randomBetween(.7, 1.4), color, glow, 9, 2.2);
    }
  }
  stars(baseCount, x, y, z, speed, color, glow, size = .09) {
    for (let index16 = this.n(baseCount), index17 = index16; index16 > 0; index16--) {
      const value4 = index16 / index17 * 6.283 + randomBetween(-.3, .3);
      const value5 = speed * randomBetween(.6, 1.2);
      this.bits.add(particleKinds.Star, x, y, z, Math.cos(value4) * value5, randomBetween(1.2, 3.6), Math.sin(value4) * value5, randomBetween(.55, .95), size * randomBetween(.6, 1.35), index16 % 3 ? color : paperColor, index16 % 3 ? glow : 1.1, 7, 1.1, randomBetween(-9, 9), .3, .6);
    }
  }
  dust(baseCount, x, z, speed, size, y = .06, driftX = 0, driftZ = 0) {
    for (let index16 = this.n(baseCount), index17 = index16; index16 > 0; index16--) {
      const value4 = index16 / index17 * 6.283 + randomBetween(-.4, .4);
      const value5 = speed * randomBetween(.6, 1.2);
      this.bits.add(particleKinds.Puff, x + Math.cos(value4) * .12, y, z + Math.sin(value4) * .12, Math.cos(value4) * value5 + driftX, randomBetween(.2, .9), Math.sin(value4) * value5 + driftZ, randomBetween(.35, .7), size * randomBetween(.6, 1.2), this.soot, .8, -.4, 4.5, randomBetween(-1.5, 1.5), 0, 1.9);
    }
  }
  chips(baseCount, x, z, speed) {
    for (let index16 = this.n(baseCount); index16 > 0; index16--) {
      const value4 = randomBetween(0, 6.283);
      const value5 = speed * randomBetween(.3, 1);
      this.bits.add(particleKinds.Chip, x + Math.cos(value4) * .3, .05, z + Math.sin(value4) * .3, Math.cos(value4) * value5, randomBetween(2, 5.6), Math.sin(value4) * value5, randomBetween(1, 1.9), randomBetween(.03, .075), this.paint[index16 & 1], 1, 9.8, 0, randomBetween(-13, 13), .32);
    }
  }
  arc(match, athleteId, bone, toX, toY, toZ, lifeSeconds, width, team, glow, sway, sag, delaySeconds) {
    match.bone(athleteId, bone, this.a);
    const bolt = this.bolts.add(this.a.x, this.a.y, this.a.z, toX, toY, toZ, lifeSeconds, width, this.light[team], glow, sway, sag, delaySeconds);
    bolt.athlete = athleteId;
    bolt.bone = bone;
  }
  limbLight(match, athleteId, tier) {
    const athlete = match.view.athletes[athleteId];
    const teamColor = this.light[teamOf(athleteId)];
    const firstBone = tier >= 3 ? 0 : 2;
    for (let index16 = firstBone; index16 < 4; index16++) {
      const athlete2 = this.limbs.find(item26 => !item26.ribbon);
      const value4 = athlete2 && this.ribbons.open(ribbonKinds.Line, teamColor, .024 + tier * .0055, .26 + tier * .055, (.9 + tier * .27) * (match.view.lightsTeam === teamOf(athleteId) ? .62 : 1));
      if (!athlete2 || !value4) {
        return;
      }
      athlete2.rise = tier >= 3;
      athlete2.ribbon = value4;
      athlete2.athlete = athleteId;
      athlete2.bone = trailJoints[index16];
      athlete2.act = athlete.act;
      athlete2.seq = athlete.actSeq;
    }
  }
  onEvent(event, scene) {
    this.colors(scene);
    this.powers.onEvent(event, scene);
    this.markers.onEvent(event);
    const view = scene.view;
    const stamps = this.stamps;
    const {
      x: eventX,
      y: eventY,
      z: eventZ
    } = event;
    const actor = event.a >= 0 ? view.athletes[event.a] : null;
    const team = event.a >= 0 ? teamOf(event.a) : event.k === 1 ? 1 : 0;
    const teamColor = this.light[team];
    const hotColor = this.hot[team];
    const lightsOut = view.lightsTeam >= 0;
    const isLocal = event.a >= 0 && scene.localAthletes.includes(event.a);
    switch (event.type) {
      case "trick":
        {
          if (!actor) {
            break;
          }
          const maxValue = Math.max(1, event.v);
          const point = scene.ballPos;
          stamps.add(stampKinds.Glint, faceStamp, point.x, point.y, point.z, .26, .08, .14 + Math.min(maxValue, 6) * .045, teamColor, 1.1 + maxValue * .12, 0, randomBetween(-.5, .5));
          if (maxValue >= 2) {
            stamps.add(stampKinds.Shock, floorStamp, actor.x, 0, actor.z, .42, .35, .65 + maxValue * .12, teamColor, .8 + maxValue * .14, .07);
          }
          if (maxValue >= 3) {
            this.sparks(3 + maxValue * 2, point.x, point.y, point.z, 2.6 + maxValue * .3, teamColor, 1.2 + maxValue * .2, .35);
          }
          if (maxValue >= 4) {
            stamps.add(stampKinds.Arc, floorStamp, actor.x, 0, actor.z, .4, .4, .8 + maxValue * .09, teamColor, 1.2 + maxValue * .16, 5);
          }
          if (maxValue >= 5) {
            stamps.add(stampKinds.Shock, floorStamp, actor.x, 0, actor.z, .6, .5, 1.5 + (maxValue - 5) * .4, teamColor, 1.4, .05, 0, 2, .04);
            this.punch.at(actor.x, 1.1, actor.z).shake(.1 + (maxValue - 5) * .06);
          }
          if (maxValue === 7) {
            stamps.add(stampKinds.Burst, floorStamp, actor.x, 0, actor.z, .7, .8, 2.6, teamColor, 1.5, 15, randomBetween(0, 6.283), 2, 0);
            stamps.add(stampKinds.Shock, floorStamp, actor.x, 0, actor.z, .9, .7, 4.4, teamColor, 1.7, .05, 0, 3, .1);
            stamps.add(stampKinds.Shock, faceStamp, actor.x, actor.y + 1, actor.z, .5, .5, 2, teamColor, 1.5, .07, randomBetween(0, 6.283), 3, 0, this.behind(scene, event.a, actor));
            this.dust(10, actor.x, actor.z, 3, .14, .05, 0);
            this.stars(10, actor.x, .6, actor.z, 3.6, teamColor, 1.8, .09);
            this.punch.shake(.34).lens(-.8).radial(.1, .03, .16).speedLines(.35, .06, .18);
          }
          this.scuff(actor.x, actor.z, Math.atan2(actor.vz, actor.vx), .26);
          break;
        }
      case "ankles":
        {
          const athlete = event.b >= 0 ? view.athletes[event.b] : actor;
          if (!athlete) {
            break;
          }
          const value4 = saturate(event.v || .7);
          const value5 = this.felled[athlete.id];
          value5.k = .4 + .6 * value4;
          value5.team = team;
          stamps.add(stampKinds.Splat, floorStamp, athlete.x, 0, athlete.z, .7, .4, 1.2 + value4 * .4, teamColor, 1.5, 0, randomBetween(0, 6.283), 4);
          stamps.add(stampKinds.Burst, faceStamp, athlete.x, .55, athlete.z, .34, .45, 1.15 + value4 * .35, teamColor, 1.5, 11, randomBetween(-.2, .2), 3, 0, -.8);
          this.stars(12, athlete.x, .5, athlete.z, 3.4, teamColor, 1.8, .1);
          this.sparks(14, athlete.x, .25, athlete.z, 5.5, teamColor, 1.8, .5, .35, 0, 1, 0);
          this.scuff(athlete.x, athlete.z, Math.atan2(athlete.vz, athlete.vx), .6);
          this.punch.at(athlete.x, .6, athlete.z).shake(.3 + .15 * value4).shove(randomBetween(-1, 1) * .7, -1.2, randomBetween(-.25, .25)).radial(.16, .03, .17).aberration(.28, .25).drain(.75, .1, .22).lens(-.9).speedLines(.55, .06, .2);
          this.punch.impact(teamColor, event.a, athlete.id, 1);
          break;
        }
      case "stumble":
        {
          const athlete2 = event.b >= 0 ? view.athletes[event.b] : actor;
          if (!athlete2) {
            break;
          }
          this.stars(4, athlete2.x, .4, athlete2.z, 1.8, teamColor, 1.3, .06);
          this.scuff(athlete2.x, athlete2.z, Math.atan2(athlete2.vz, athlete2.vx), .42);
          this.dust(3, athlete2.x, athlete2.z, 1.3, .1);
          break;
        }
      case "steal":
      case "intercept":
        {
          const point2 = scene.ballPos;
          const value6 = event.b >= 0 ? view.athletes[event.b] : null;
          const enabled2 = !!(value6 && actor && (value6.x - actor.x) * scene.camera.matrixWorldInverse.elements[0] < 0);
          stamps.add(stampKinds.Slash, faceStamp, point2.x, point2.y + .12, point2.z, .42, 1.05, 1.4, teamColor, 2, 0, enabled2 ? Math.PI + randomBetween(.2, .6) : -randomBetween(.2, .6), 3, 0, .9);
          stamps.add(stampKinds.Glint, faceStamp, point2.x, point2.y, point2.z, .28, .1, .42, teamColor, 2, 0, randomBetween(-.4, .4));
          this.sparks(14, point2.x, point2.y, point2.z, 5, teamColor, 1.8, .4);
          this.punch.at(point2.x, point2.y, point2.z).shake(.26).shove(enabled2 ? 1.1 : -1.1, .2).aberration(.18, .2).lens(-.5);
          this.hitUntil = effectClock.uT.value + .35;
          this.hitTeam = team;
          break;
        }
      case "stealMiss":
        {
          if (!actor) {
            break;
          }
          scene.bone(event.a, actor.actDir >= 0 ? "handL" : "handR", this.a);
          const matches = Math.sin(actor.yaw) * scene.camera.matrixWorldInverse.elements[0] < 0;
          stamps.add(stampKinds.Slash, faceStamp, this.a.x, this.a.y, this.a.z, .26, .5, .65, paperColor, .45, 0, matches ? Math.PI + randomBetween(0, .5) : -randomBetween(0, .5), 2);
          break;
        }
      case "shove":
        {
          if (!actor || event.b < 0) {
            break;
          }
          const point3 = view.athletes[event.b];
          this.a.set((actor.x + point3.x) / 2, 1.15, (actor.z + point3.z) / 2);
          stamps.add(stampKinds.Burst, faceStamp, this.a.x, this.a.y, this.a.z, .26, .25, .7, teamColor, 1.4, 9, randomBetween(-.3, .3), 3, 0, -.5);
          stamps.add(stampKinds.Hatch, faceStamp, this.a.x, this.a.y, this.a.z, .3, .2, .9, teamColor, 1, 0, 0, 3, 0, -.5);
          this.sparks(8, this.a.x, this.a.y, this.a.z, 4, teamColor, 1.4, .35);
          this.punch.at(this.a.x, 1.1, this.a.z).shake(.24).shove(Math.sign(point3.x - actor.x) * 1.2, 0, .1);
          break;
        }
      case "knocked":
        {
          const point4 = event.b >= 0 ? view.athletes[event.b] : null;
          if (!point4) {
            break;
          }
          const value7 = this.felled[point4.id];
          value7.k = .3 + .7 * saturate(event.v);
          value7.team = team;
          this.stars(6, point4.x, point4.y + 1.2, point4.z, 2.2, teamColor, 1.4, .07);
          break;
        }
      case "block":
        {
          const point5 = scene.ballPos;
          const value8 = saturate(event.v || .6);
          const value9 = this.behind(scene, event.a, point5);
          const value10 = event.k === 1 ? .67 : 1;
          if (event.k === 1) {
            stamps.add(stampKinds.Shock, faceStamp, point5.x, point5.y, point5.z, .6, .3, 1.95, teamColor, 1.8, .09, randomBetween(0, 6.283), 2, .03, value9);
            stamps.add(stampKinds.Burst, faceStamp, point5.x, point5.y, point5.z, .42, .3, 1.27, teamColor, 1.9, 17, randomBetween(-.3, .3), 2, 0, value9);
            this.sparks(30, point5.x, point5.y, point5.z, 11, paperColor, 2, .6);
            if (actor) {
              stamps.add(stampKinds.Shock, floorStamp, actor.x, 0, actor.z, .8, .4, 3.2, teamColor, 1.3, .05, 0, 2, .05);
              this.dust(9, actor.x, actor.z, 2.6, .14, .05, 0);
            }
            this.punch.drain(.7, .05, .22);
          }
          stamps.add(stampKinds.Splat, faceStamp, point5.x, point5.y, point5.z, .5, .5 * value10, (1.1 + value8 * .5) * value10, teamColor, 1.7, 0, randomBetween(0, 6.283), 4, 0, value9);
          stamps.add(stampKinds.Hatch, faceStamp, point5.x, point5.y, point5.z, .42, .7 * value10, (1.8 + value8 * .9) * value10, teamColor, 1.7, 0, 0, 3, 0, value9);
          stamps.add(stampKinds.Burst, faceStamp, point5.x, point5.y, point5.z, .32, .3 * value10, (.75 + value8 * .4) * value10, teamColor, 1.9, 13, randomBetween(-.3, .3), 3, 0, value9);
          stamps.add(stampKinds.Shock, faceStamp, point5.x, point5.y, point5.z, .32, .25 * value10, (1.1 + value8 * .4) * value10, teamColor, 2, .17, randomBetween(0, 6.283), 3, 0, value9);
          stamps.add(stampKinds.Glow, faceStamp, point5.x, point5.y, point5.z, .35, 1.4 * value10, 1.9 * value10, teamColor, .6, 2.4, 0, 3, 0, value9);
          this.sparks(26, point5.x, point5.y, point5.z, 7.5, teamColor, 2.2, .5);
          this.stars(5, point5.x, point5.y, point5.z, 3, teamColor, 1.7, .07);
          if (actor) {
            stamps.add(stampKinds.Dust, floorStamp, actor.x, 0, actor.z, .6, .3, 1.2, this.soot, 1);
          }
          this.punch.at(point5.x, point5.y, point5.z).shake((event.k === 1 ? .55 : .4) + .25 * value8).shove((event.x > 0 ? -1 : 1) * 1.8, -.7, (event.x > 0 ? 1 : -1) * .3).radial(.12 + .12 * value8, .02, .15).aberration(.35, .25).lens(-.9).flash(.12, .1).speedLines(.5 * value8 + .2, .05, .18);
          if (event.k === 1) {
            this.punch.impact(teamColor, event.a, event.b);
            if (!scene.replaying) {
              this.prints.want();
            }
          }
          this.hitUntil = effectClock.uT.value + .7;
          this.hitTeam = team;
          break;
        }
      case "dunkStart":
      case "layup":
        {
          if (!actor) {
            break;
          }
          const value11 = event.type === "dunkStart" ? Math.min(5, Math.max(1, Math.round(event.v * 5))) : 0;
          const value12 = attackSign(team);
          if (value11) {
            this.limbLight(scene, event.a, value11);
          }
          stamps.add(stampKinds.Dust, floorStamp, actor.x, 0, actor.z, .5 + value11 * .05, .2, .75 + value11 * .16, this.soot, 1);
          this.dust(3 + value11, actor.x, actor.z, 1.3 + value11 * .2, .1, .05, -value12 * 1.2);
          if (value11 >= 2) {
            stamps.add(stampKinds.Shock, floorStamp, actor.x, 0, actor.z, .42, .25, .8 + value11 * .22, teamColor, .9 + value11 * .22, .09);
          }
          if (value11 >= 4) {
            stamps.add(stampKinds.Crack, floorStamp, actor.x, 0, actor.z, 2.6, .55, .75, teamColor, 1.7);
            this.sparks(12, actor.x, .1, actor.z, 4.5, teamColor, 1.8, .5, .5, 0, 1, 0);
            this.punch.shake(.18);
          }
          break;
        }
      case "dunk":
        this.slam(scene, event, dunks[event.k]?.tier ?? 1, event.v || .6, team);
        break;
      case "oop":
        this.slam(scene, event, 3 + ((alleyOops[event.k]?.need ?? 0) > 60 ? 1 : 0), Math.max(.75, event.v), team);
        break;
      case "poster":
        {
          const point6 = event.b >= 0 ? view.athletes[event.b] : null;
          if (point6) {
            stamps.add(stampKinds.Hatch, faceStamp, point6.x, point6.y + 1.2, point6.z, .45, .4, 2, teamColor, 1.2);
            this.stars(8, point6.x, point6.y + 1.3, point6.z, 3, teamColor, 1.7, .08);
          }
          this.punch.at(attackSign(team) * courtDimensions.hoopX, courtDimensions.rimY, 0).shake(.85).aberration(.6, .35).speedLines(1, .16, .3).drain(1, .12, .3).impact(teamColor, event.a, event.b, 2);
          if (!scene.replaying) {
            this.prints.want();
          }
          break;
        }
      case "dunkMiss":
        {
          const value13 = attackSign(team) * courtDimensions.hoopX;
          stamps.add(stampKinds.Burst, faceStamp, value13, courtDimensions.rimY, 0, .26, .2, .55, paperColor, .8, 9);
          this.sparks(12, value13, courtDimensions.rimY, 0, 4, this.c.set("#ffb070"), 1.5, .4);
          this.punch.at(value13, courtDimensions.rimY, 0).shake(.35).shove(0, .9);
          break;
        }
      case "release":
        {
          const point7 = scene.ballPos;
          if (actor?.act === athleteActions.Shot && actor.big) {
            stamps.add(stampKinds.Shock, faceStamp, point7.x, point7.y, point7.z, .6, .2, .9 + .5 * actor.big, teamColor, 1.6, .06);
            this.sparks(10 + 14 * actor.big, point7.x, point7.y, point7.z, 3.6, teamColor, 1.8, .5);
          }
          if (event.k !== 0) {
            break;
          }
          stamps.add(stampKinds.Glint, faceStamp, point7.x, point7.y, point7.z, .42, .18, .62, teamColor, 2.4, 0, randomBetween(-.2, .2));
          stamps.add(stampKinds.Shock, faceStamp, point7.x, point7.y, point7.z, .3, .12, .5, hotColor, 1.4, .1);
          this.sparks(12, point7.x, point7.y, point7.z, 3.2, hotColor, 1.7, .4);
          if (isLocal) {
            this.punch.at(point7.x, point7.y, point7.z).lens(-.35);
          }
          break;
        }
      case "net":
        {
          const value14 = (event.k < 0 ? -1 : 1) * courtDimensions.hoopX;
          const value15 = saturate(view.ball.quality);
          const value16 = event.k < 0 ? 1 : 0;
          const value17 = this.light[value16];
          const matches2 = value15 > .95;
          if (effectClock.uT.value - this.slamAt < .3 && this.slamAt >= 0) {
            break;
          }
          stamps.add(stampKinds.Net, faceStamp, value14, courtDimensions.rimY - .12, 0, .62, .55, 1 + value15 * .75, value17, 1.2 + value15 * .9, 0, 0, 2);
          stamps.add(stampKinds.Glow, faceStamp, value14, courtDimensions.rimY - .2, 0, .4, .8, 1.2, value17, .35 + value15 * .4, 2.2);
          this.sparks(6 + 14 * value15, value14, courtDimensions.rimY - .25, 0, 3.2, value17, 1.5, .5, .45, 0, -1, 0);
          if (matches2) {
            stamps.add(stampKinds.Glint, faceStamp, value14, courtDimensions.rimY - .05, 0, .5, .3, .85, value17, 2.4, 0, .1);
            this.stars(7, value14, courtDimensions.rimY - .2, 0, 2, value17, 1.7, .06);
            this.punch.at(value14, courtDimensions.rimY, 0).shake(.16).lens(-.4);
          }
          break;
        }
      case "score":
        {
          if (effectClock.uT.value - this.slamAt < .3 && this.slamAt >= 0) {
            break;
          }
          const value18 = attackSign(team) * courtDimensions.hoopX;
          stamps.add(stampKinds.Shock, floorStamp, value18, 0, 0, .7, .4, 1.7 + event.v * .7, teamColor, 1.2 + event.v * .25, .07);
          break;
        }
      case "rim":
        {
          const value19 = saturate(event.v / 7);
          this.sparks(3 + 7 * value19, eventX, eventY, eventZ, 2 + 3 * value19, this.c.set("#ffb070"), 1.4, .32);
          if (value19 > .35) {
            stamps.add(stampKinds.Burst, faceStamp, eventX, eventY, eventZ, .2, .08, .2 + .2 * value19, paperColor, .7, 8);
          }
          break;
        }
      case "board":
        {
          stamps.add(stampKinds.Shock, faceStamp, eventX, eventY, eventZ, .26, .08, .3 + saturate(event.v / 9) * .35, paperColor, .55, .1);
          break;
        }
      case "fence":
        {
          this.sparks(3, eventX, eventY, eventZ, 2, paperColor, .8, .3);
          break;
        }
      case "bounce":
        {
          if (event.v > 3.2) {
            stamps.add(stampKinds.Dust, floorStamp, eventX, 0, eventZ, .36, .1, .24 + event.v * .028, this.soot, .8);
          }
          if (lightsOut) {
            stamps.add(stampKinds.Shock, floorStamp, eventX, 0, eventZ, .4, .1, .35 + event.v * .05, this.light[view.lightsTeam], 1.2, .1);
          }
          break;
        }
      case "dribble":
        {
          if (lightsOut && actor) {
            stamps.add(stampKinds.Shock, floorStamp, scene.ballPos.x, 0, scene.ballPos.z, .36, .1, .3 + event.v * .25, teamColor, 1 + event.v, .1);
          } else {
            if (event.v > .6) {
              stamps.add(stampKinds.Shock, floorStamp, scene.ballPos.x, 0, scene.ballPos.z, .2, .08, .2, paperColor, .35, .08);
            }
          }
          break;
        }
      case "jump":
        {
          if (actor && event.v > .3) {
            this.dust(2 + event.v * 3, actor.x, actor.z, .9, .075);
          }
          if (actor?.act === athleteActions.Shot && actor.big) {
            stamps.add(stampKinds.Shock, floorStamp, actor.x, 0, actor.z, .5, .25, .9 + .7 * actor.big, teamColor, 1.2 + .5 * actor.big, .07);
            this.dust(5, actor.x, actor.z, 1.8, .09);
          }
          break;
        }
      case "land":
        {
          if (!actor) {
            break;
          }
          const value20 = saturate(event.v);
          if (value20 > .18) {
            stamps.add(stampKinds.Dust, floorStamp, actor.x, 0, actor.z, .36 + value20 * .3, .2, .42 + value20 * .7, this.soot, 1);
          }
          this.dust(2 + value20 * 6, actor.x, actor.z, 1 + value20 * 1.4, .07 + value20 * .06);
          if (lightsOut && teamOf(event.a) === view.lightsTeam) {
            stamps.add(stampKinds.Shock, floorStamp, actor.x, 0, actor.z, .45, .2, .7 + value20 * .8, teamColor, 1.3, .08);
          }
          if (value20 > .75) {
            this.punch.shake(.12 + .12 * value20).shove(0, -.5);
          }
          const value21 = actor.act === athleteActions.Dunk ? actor.big ?? 0 : 0;
          if (value21 > .7 && value20 > .5) {
            stamps.add(stampKinds.Shock, floorStamp, actor.x, 0, actor.z, .5, .3, 1 + 1.3 * value21, teamColor, 1.1 + .6 * value21, .07);
            if (value21 > .9) {
              stamps.add(stampKinds.Crack, floorStamp, actor.x, 0, actor.z, 2.2, .4, .62, teamColor, 1.3);
            }
            this.dust(5 + 5 * value21, actor.x, actor.z, 2.2, .12, .05, 0);
            this.punch.shake(.3 * value21).shove(0, -1.3 * value21);
          }
          break;
        }
      case "squeak":
        {
          if (actor) {
            this.scuff(actor.x, actor.z, Math.atan2(actor.vz, actor.vx), .2 + .2 * saturate(event.v));
          }
          break;
        }
      case "step":
        {
          if (lightsOut && actor && actor.sprinting) {
            stamps.add(stampKinds.Shock, floorStamp, eventX, 0, eventZ, .32, .06, .26, teamColor, .8, .12);
          }
          break;
        }
      case "catch":
        {
          const point8 = scene.ballPos;
          stamps.add(stampKinds.Glint, faceStamp, point8.x, point8.y, point8.z, .2, .08, .2, teamColor, .9, 0, randomBetween(-.4, .4));
          break;
        }
      case "pass":
      case "lob":
        {
          const point9 = scene.ballPos;
          stamps.add(stampKinds.Shock, faceStamp, point9.x, point9.y, point9.z, .22, .08, event.type === "lob" ? .45 : .32, teamColor, .9, .12);
          break;
        }
      case "rebound":
        {
          const point10 = scene.ballPos;
          stamps.add(stampKinds.Shock, faceStamp, point10.x, point10.y, point10.z, .32, .15, .7, teamColor, 1.4, .1);
          stamps.add(stampKinds.Glint, faceStamp, point10.x, point10.y, point10.z, .3, .1, .35, teamColor, 1.7, 0, randomBetween(-.3, .3));
          if (isLocal) {
            this.punch.shake(.12);
          }
          break;
        }
      case "dive":
        {
          if (!actor) {
            break;
          }
          const angle = Math.atan2(Math.cos(actor.yaw), Math.sin(actor.yaw));
          this.scuff(actor.x, actor.z, angle, .7);
          this.dust(8, actor.x, actor.z, 1.2, .14, .06, Math.sin(actor.yaw) * 1.6, Math.cos(actor.yaw) * 1.6);
          break;
        }
      case "switch":
        {
          if (actor && isLocal) {
            stamps.add(stampKinds.Shock, floorStamp, actor.x, 0, actor.z, .34, 1.25, .5, teamColor, 1.6, .05, 0, 2);
          }
          break;
        }
      case "tip":
        {
          const point11 = scene.ballPos;
          stamps.add(stampKinds.Burst, faceStamp, point11.x, point11.y, point11.z, .3, .25, .7, teamColor, 1.5, 11);
          this.sparks(12, point11.x, point11.y, point11.z, 4.5, teamColor, 1.7);
          this.punch.at(point11.x, point11.y, point11.z).shake(.28);
          break;
        }
      case "chargeBank":
        this.discharge(scene, event.k === 1 ? 1 : 0, saturate(event.v));
        break;
      case "voltFull":
        {
          const value22 = (event.k === 1 ? 1 : 0) * 3;
          const value23 = this.light[event.k === 1 ? 1 : 0];
          for (let index16 = value22; index16 < value22 + 3; index16++) {
            const point12 = view.athletes[index16];
            stamps.add(stampKinds.Arc, floorStamp, point12.x, 0, point12.z, .7, .4, 1.15, value23, 2, 7);
            stamps.add(stampKinds.Shock, floorStamp, point12.x, 0, point12.z, .5, 1, .48, value23, 1.8, .06, 0, 2);
          }
          break;
        }
      case "lightsOut":
        {
          const value24 = event.k === 1 ? 1 : 0;
          const point13 = actor ?? view.athletes[value24 * 3];
          this.fuse = .42;
          this.fuseId = point13.id;
          this.punch.at(point13.x, 1.2, point13.z).shake(.34).shove(0, -1).drain(.9, .38, .2).blackout(this.light[value24], point13.id);
          break;
        }
      case "lightsOn":
        {
          const value25 = event.k === 1 ? 1 : 0;
          const point14 = actor ?? null;
          const value26 = point14?.x ?? scene.ballPos.x;
          const value27 = point14?.z ?? scene.ballPos.z;
          if (event.v > 0) {
            this.field.shatter(value26, value27, this.light[value25]);
            for (let index17 = this.n(46); index17 > 0; index17--) {
              const value28 = randomBetween(0, 6.283);
              const value29 = Math.sqrt(Math.random()) * 7;
              this.bits.add(particleKinds.Shard, value26 + Math.cos(value28) * value29, .05, value27 + Math.sin(value28) * value29, Math.cos(value28) * randomBetween(.5, 3), randomBetween(2.5, 6.5), Math.sin(value28) * randomBetween(.5, 3), randomBetween(.8, 1.5), randomBetween(.05, .14), this.light[value25], 2, 9.8, 0, randomBetween(-10, 10), .25, 1, value29 * .045);
            }
            this.sparks(24, value26, 1, value27, 7, this.light[value25], 2.2, .6);
            this.punch.at(value26, (point14?.y ?? 0) + 1.2, value27).shake(.6).aberration(.7, .4).flash(.3, .2).radial(.2, .03, .2).lens(-1).impact(this.light[1 - value25], event.a);
          } else {
            stamps.add(stampKinds.Shock, floorStamp, value26, 0, value27, 1.1, .5, 9, this.light[value25], 1.3, .02, 0, 2);
          }
          break;
        }
      case "gamePoint":
        {
          const value30 = (event.k === 1 ? 1 : 0) * 3;
          const value31 = this.light[event.k === 1 ? 1 : 0];
          for (let index18 = value30; index18 < value30 + 3; index18++) {
            stamps.add(stampKinds.Shock, floorStamp, view.athletes[index18].x, 0, view.athletes[index18].z, .8, .5, 1.5, value31, 1.7, .05, 0, 2);
          }
          break;
        }
      case "heat":
        {
          if (!actor) {
            break;
          }
          stamps.add(stampKinds.Arc, floorStamp, actor.x, 0, actor.z, .5, .35, .85, teamColor, 1.6, 6);
          stamps.add(stampKinds.Glint, faceStamp, actor.x, actor.y + 1.2, actor.z, .35, .2, .6, teamColor, 1.5, 0, .2);
          break;
        }
      case "win":
        {
          const value32 = event.k === 1 ? 1 : 0;
          this.punch.shake(.4).flash(.3, .3).lens(-.8);
          for (let index19 = value32 * 3; index19 < value32 * 3 + 3; index19++) {
            stamps.add(stampKinds.Shock, floorStamp, view.athletes[index19].x, 0, view.athletes[index19].z, .9, .5, 2.4, this.light[value32], 1.9, .06, 0, 2);
          }
          break;
        }
    }
  }
  onBeat(event, scene) {
    const stamps = this.stamps;
    const {
      x,
      y,
      z
    } = event;
    const teamColor = this.light[teamOf(event.a)];
    const heading = Math.atan2(Math.cos(event.yaw), Math.sin(event.yaw));
    switch (event.type) {
      case "skid":
        this.scuff(x, z, heading, .14 + .2 * event.v);
        if (event.v > .4) {
          this.dust(1 + 2 * event.v, x, z, .8, .05 + .04 * event.v, .04, Math.cos(heading) * .9, Math.sin(heading) * .9);
        }
        break;
      case "foot":
        if (scene.view.athletes[event.a].sprinting) {
          this.dust(event.v > .72 ? 2 : 1, x, z, .45, .05, .04, -Math.cos(heading) * 1.1, -Math.sin(heading) * 1.1);
        } else {
          if (event.v > .72) {
            this.dust(1, x, z, .5, .045, .03);
          }
        }
        break;
      case "dash":
        this.dash(event, scene, Math.cos(heading), Math.sin(heading), heading);
        break;
      case "slap":
        if (event.v < .3) {
          break;
        }
        stamps.add(stampKinds.Glint, faceStamp, x, y, z, .22, .1, .24 + .2 * event.v, teamColor, 1.2 + event.v, 0, randomBetween(-.4, .4));
        if (event.v > .6) {
          stamps.add(stampKinds.Burst, faceStamp, x, y, z, .2, .1, .3, paperColor, .8, 8, randomBetween(-.3, .3));
          this.sparks(5, x, y, z, 2.4, teamColor, 1.4, .3);
        }
        break;
      case "down":
        {
          const value4 = this.felled[event.a];
          const value5 = value4.k;
          const value6 = value4.team < 0 ? paperColor : this.light[value4.team];
          const matches = scene.view.athletes[event.a].act === athleteActions.Ankles;
          stamps.add(stampKinds.Dust, floorStamp, x, 0, z, .7 + .2 * value5, .35, 1.3 + value5 * .7, this.soot, 1, 0, randomBetween(0, 6));
          stamps.add(stampKinds.Shock, floorStamp, x, 0, z, .5, .3, 1.5 + value5, value6, .8 + .8 * value5, .09);
          this.dust(5 + 5 * value5, x, z, 1.6 + 1.2 * value5, .13 + .04 * value5);
          if (matches || value5 > .8) {
            stamps.add(stampKinds.Crack, floorStamp, x, 0, z, matches ? 1.3 : 3.4, .8 + value5 * .6, .9 + value5 * .8, value6, 1.9);
            this.chips(3 + 5 * value5, x, z, 1.4);
            this.sparks(8 * value5, x, .1, z, 4, value6, 1.6, .45, .4, 0, 1, 0);
          }
          this.punch.at(x, .2, z).shake(.14 + .24 * value5).shove(0, -.5 - 1.1 * value5).lens(-.25 * value5);
          if (matches) {
            this.chalk.add(event.a, x, z, scene);
          }
          value4.k = .4;
          value4.team = -1;
          break;
        }
    }
  }
  dash(beat, match, dirX, dirZ, heading) {
    const stamps = this.stamps;
    const isLocal = match.localAthletes.includes(beat.a);
    const strength = beat.v * (isLocal ? 1 : .6);
    const originX = beat.x - dirX * .4;
    const originZ = beat.z - dirZ * .4;
    stamps.add(stampKinds.Dust, floorStamp, originX, 0, originZ, .42, .22, .45 + .4 * strength, this.soot, 1);
    this.dust(3 + 5 * strength, originX, originZ, .9, .06 + .05 * strength, .05, -dirX * 2.1, -dirZ * 2.1);
    this.scuff(originX, originZ, heading, .24 + .1 * strength);
    stamps.add(stampKinds.Shock, floorStamp, originX, 0, originZ, .32, .15, .4 + .5 * strength, this.light[teamOf(beat.a)], .5 + .9 * strength, .07);
    if (isLocal && this.rate > .8) {
      this.punch.rush(beat.x + dirX * 7, 1.1, beat.z + dirZ * 7, beat.v / match.localAthletes.length);
    }
  }
  scuff(x, z, angle, size) {
    this.stamps.add(stampKinds.Scuff, floorStamp, x + randomBetween(-.08, .08), 0, z + randomBetween(-.08, .08), 4.5, size, size * 1.05, inkColor, 0, randomBetween(-.35, .35), angle + randomBetween(-.25, .25));
  }
  slam(scene, event, tier, intensity2, team) {
    const view = scene.view;
    const stamps = this.stamps;
    const teamColor = this.light[team];
    this.hot[team];
    const hoopX = attackSign(team) * courtDimensions.hoopX;
    const rimY = courtDimensions.rimY;
    const value4 = tier + intensity2 - .5;
    const teamLit = view.lightsTeam === team;
    const glowScale = teamLit ? .8 : 1;
    const depthLift = -1.2;
    this.slamAt = effectClock.uT.value;
    const delaySeconds = tier >= 3 ? .05 : 0;
    stamps.add(stampKinds.Splat, faceStamp, hoopX, rimY, 0, .4 + tier * .04, .6, .95 + value4 * .3, teamColor, 1.5 * glowScale, 0, randomBetween(0, 6.283), 4, 0, depthLift);
    if (tier >= 3) {
      stamps.add(stampKinds.Hatch, faceStamp, hoopX, rimY, 0, .4 + tier * .02, 1, 1.7 + value4 * .4, teamColor, 1.6 * glowScale, 0, 0, 3, 0, depthLift);
    }
    stamps.add(stampKinds.Shock, faceStamp, hoopX, rimY, 0, .34 + tier * .03, .35, .95 + value4 * .34, teamColor, (1.4 + value4 * .2) * glowScale, .15, randomBetween(0, 6.283), 3, delaySeconds, depthLift);
    stamps.add(stampKinds.Burst, faceStamp, hoopX, rimY, 0, .22 + tier * .02, .35, .62 + value4 * .19, teamColor, teamLit ? 1.1 : 1.8, 9 + tier * 2, randomBetween(-.3, .3), 3, 0, depthLift);
    stamps.add(stampKinds.Net, faceStamp, hoopX, rimY - .1, 0, .5, .7, 1.1 + value4 * .26, teamColor, 1.5 * glowScale, 0, 0, 2, delaySeconds, depthLift);
    stamps.add(stampKinds.Glow, faceStamp, hoopX, rimY, 0, .3 + tier * .03, 1.2 + value4 * .25, 1.6 + value4 * .35, teamColor, .35 + value4 * .08, 2.6, 0, 3, delaySeconds + .02, depthLift);
    this.sparks(14 + tier * 9, hoopX, rimY - .05, 0, 4.5 + value4 * .9, teamColor, (1.7 + value4 * .2) * glowScale, .5 + tier * .06, .25, 0, -.6, 0, .01 + tier * .001);
    const floorX = hoopX - Math.sign(hoopX) * .25;
    stamps.add(stampKinds.Dust, floorStamp, floorX, 0, 0, .8 + tier * .06, .5, 1.3 + value4 * .42, this.soot, 1, 0, randomBetween(0, 6), 3, .05);
    stamps.add(stampKinds.Shock, floorStamp, floorX, 0, 0, .5 + tier * .05, .4, 1.8 + value4 * .62, teamColor, (1.1 + value4 * .16) * glowScale, .1, randomBetween(0, 6.283), 3, delaySeconds);
    this.dust(4 + tier * 2, floorX, 0, 1.6 + tier * .4, .14);
    if (tier >= 3) {
      stamps.add(stampKinds.Crack, floorStamp, floorX, 0, 0, 3.4, 1 + value4 * .22, 1.15 + value4 * .28, teamColor, 1.9 * glowScale, 0, 0, 3, .02);
      this.chips(8 + tier * 5, floorX, 0, 1.6 + tier * .45);
      this.stars(4 + tier, hoopX, rimY, 0, 3, teamColor, 1.8, .075);
    }
    if (teamLit || tier >= 5) {
      const boardY0 = courtDimensions.boardY0;
      const value5 = Math.sign(hoopX) * courtDimensions.boardX;
      for (let index16 = 0; index16 < 5; index16++) {
        const value6 = index16 & 1 ? 1 : -1;
        if (index16 < 2) {
          this.bolts.add(hoopX, rimY, 0, value5, boardY0 + randomBetween(.3, 1), value6 * courtDimensions.boardHalfW, randomBetween(.25, .5), .045, teamColor, 2.2, .3, 0, randomBetween(0, .12));
        } else {
          this.bolts.add(hoopX, rimY, 0, floorX + value6 * randomBetween(1.1, 2.4), .02, -randomBetween(.5, 1.9), randomBetween(.3, .6), .05, teamColor, 2.3, .24, 0, randomBetween(0, .2));
        }
      }
      stamps.add(stampKinds.Arc, floorStamp, floorX, 0, 0, .7, .8, 2.4, teamColor, 2.6, 9, 0, 3, .05);
    }
    const impact = this.punch.at(hoopX, rimY, 0);
    impact.shake(.26 + tier * .11 + intensity2 * .08).shove(0, -.8 - tier * .32, randomBetween(-.1, .1) * tier).lens(-.4 - tier * .16).radial(.09 + tier * .045, .02, .13 + tier * .018).aberration(.08 + tier * .08, .25);
    if (tier >= 3) {
      impact.speedLines(.35 + (tier - 3) * .3, .05, .2).flash(.05 * tier, .12).impact(teamColor, event.a, -1, tier === 3 ? 0 : tier === 4 ? 1 : 2);
    }
    if (tier >= 5 && !scene.replaying) {
      this.prints.want();
    }
  }
  ignite(match, athleteId) {
    const stamps = this.stamps;
    const team = teamOf(athleteId);
    const teamColor = this.light[team];
    const athlete = match.view.athletes[athleteId];
    this.emberTeam = team;
    this.field.ignite(athlete.x, athlete.z, teamColor);
    stamps.add(stampKinds.Arc, floorStamp, athlete.x, 0, athlete.z, 1, .8, 2.6, teamColor, 2.6, 9);
    stamps.add(stampKinds.Crack, floorStamp, athlete.x, 0, athlete.z, 3.2, 1.3, 1.7, teamColor, 2.6);
    stamps.add(stampKinds.Shock, faceStamp, athlete.x, athlete.y + 1.1, athlete.z, .55, .3, 3.4, teamColor, 2.2, .07, randomBetween(0, 6.283), 3, 0, -1);
    stamps.add(stampKinds.Glow, faceStamp, athlete.x, athlete.y + 1.1, athlete.z, .8, 2.4, 3.4, teamColor, .42, 2, 0, 3, 0, -1);
    for (let index16 = 0; index16 < 6; index16++) {
      const value4 = index16 / 6 * 6.283 + randomBetween(0, .8);
      const value5 = randomBetween(1.4, 2.8);
      this.arc(match, athleteId, index16 & 1 ? "handR" : "handL", athlete.x + Math.cos(value4) * value5, index16 < 2 ? randomBetween(4.5, 6) : .03, athlete.z + Math.sin(value4) * value5, randomBetween(.45, .85), .045, team, 2.2, .26, .2, randomBetween(0, .3));
    }
    this.sparks(40, athlete.x, athlete.y + 1.1, athlete.z, 8, teamColor, 2.4, .8, .25, 0, 1, 0, .013);
    this.punch.at(athlete.x, 1.2, athlete.z).shake(.65).shove(0, -1.2).lens(1.3).radial(.2, .04, .24).aberration(.5, .4).hush();
  }
  discharge(match, team, charge) {
    const view = match.view;
    const sourceId = view.scorer >= 0 && teamOf(view.scorer) === team ? view.scorer : team * 3;
    const source = view.athletes[sourceId];
    const teamColor = this.light[team];
    const hoopX = attackSign(team) * courtDimensions.hoopX;
    const boltCount = Math.round(2 + saturate(charge * 3) * 5);
    for (let index16 = 0; index16 < boltCount; index16++) {
      const value4 = randomBetween(0, 6.283);
      this.arc(match, sourceId, index16 & 1 ? "handL" : index16 % 4 ? "chest" : "handR", hoopX + Math.cos(value4) * courtDimensions.rimR, courtDimensions.rimY, Math.sin(value4) * courtDimensions.rimR, randomBetween(.22, .42), .035 + charge * .05, team, 1.9 + charge, .1, randomBetween(.1, .7), index16 * .07);
    }
    this.stamps.add(stampKinds.Arc, floorStamp, source.x, 0, source.z, .6 + charge * .3, .45, 1.1 + charge * 1.2, teamColor, 1.8 + charge, 6);
    this.stamps.add(stampKinds.Arc, faceStamp, hoopX, courtDimensions.rimY, 0, .55, .3, .75 + charge * .8, teamColor, 1.8 + charge, 7);
    this.stamps.add(stampKinds.Glow, faceStamp, hoopX, courtDimensions.rimY, 0, .6, .9, 1.3, teamColor, .5 + charge * .5, 2.2);
    this.sparks(8 + charge * 20, hoopX, courtDimensions.rimY, 0, 4, teamColor, 1.8, .5);
    if (charge > .25) {
      this.punch.at(hoopX, courtDimensions.rimY, 0).shake(.15 + charge * .3).aberration(.4 * charge + .2, .3);
    }
  }
  update(dt, scene, post) {
    this.colors(scene);
    const view = scene.view;
    const viewDelta = view.time - this.lastTime;
    if (this.lastTime >= 0 && (viewDelta < -1e-4 || viewDelta > .6)) {
      this.reset();
    }
    this.lastTime = view.time;
    if (dt > 0) {
      this.rate = damp(this.rate, clamp(viewDelta / dt, 0, 1.25), 30, dt);
    }
    const effectDelta = dt * this.rate;
    effectClock.uT.value += effectDelta;
    if (this.fuse > 0 && (this.fuse -= dt) <= 0) {
      this.ignite(scene, this.fuseId);
    }
    this.follow(scene);
    this.runners(scene);
    this.wires(scene);
    this.leak(effectDelta, scene);
    const lightsOut = view.lightsTeam >= 0;
    if (lightsOut) {
      this.emberTeam = view.lightsTeam;
    }
    this.embers = damp(this.embers, lightsOut && this.fuse <= 0 ? .35 + .65 * this.opts.density : 0, lightsOut ? 1.6 : 5, effectDelta);
    const gameOver = view.phase === matchPhases.GameOver;
    this.rain = damp(this.rain, gameOver && view.winner >= 0 ? .3 + .7 * this.opts.density : 0, gameOver ? 1.1 : 6, dt);
    this.powers.update(effectDelta, scene);
    const {
      air: specialAir
    } = this.powers;
    const useEmbers = this.embers >= specialAir.amount;
    const origin = useEmbers ? this.markOf(scene) : specialAir;
    this.field.update(useEmbers ? this.embers < .01 ? 0 : this.embers : specialAir.amount, useEmbers ? this.light[this.emberTeam] : specialAir.color, origin.x, origin.z, this.rain < .01 ? 0 : this.rain, this.light[view.winner === 1 ? 1 : 0], useEmbers ? 1 : specialAir.rise);
    this.shown = damp(this.shown, gameOver || view.phase === matchPhases.Intro && view.phaseT < 2.6 ? 0 : 1, 6, dt);
    this.markers.update(effectDelta, scene, this.opts, this.shown < .01 ? 0 : this.shown);
    const owner = view.ball.owner >= 0 ? view.athletes[view.ball.owner] : null;
    if (owner && owner.act === athleteActions.Dunk && owner.actT > .3 && owner.actK === 0) {
      const dunk = dunks[owner.actVar];
      if (dunk && dunk.tier >= 4) {
        this.punch.at(attackSign(teamOf(owner.id)) * courtDimensions.hoopX, courtDimensions.rimY, 0).strain(saturate((owner.actT - .3) / (dunk.contact - .3)) * (dunk.tier === 5 ? 1 : .7));
      }
    }
    this.star(dt, scene);
    this.chalk.update(scene);
    this.prints.update(scene);
    this.stamps.update();
    this.bits.update();
    this.ribbons.update(!!scene.replaying);
    this.bolts.update();
    this.punch.update(dt, scene.camera, this.opts, post, view.phase === matchPhases.Intro ? .085 : gameOver && view.phaseT > 1.2 ? .07 : 0);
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
  star(deltaSeconds, match) {
    const view = match.view;
    let flyerId = -1;
    for (const athlete of view.athletes) {
      if ((athlete.act === athleteActions.Dunk || athlete.act === athleteActions.Oop) && athlete.y > .12 && (flyerId = athlete.id, athlete.id === view.ball.owner)) {
        break;
      }
    }
    if (flyerId >= 0 && flyerId !== this.flyer) {
      this.flyer = flyerId;
      this.veil = 0;
    }
    this.veil = damp(this.veil, flyerId >= 0 ? match.replaying ? 1 : .5 : 0, flyerId >= 0 ? 14 : 5, deltaSeconds);
    const {
      head,
      feet
    } = this.ribbons;
    if (this.veil < .02) {
      head.w = 0;
    } else {
      match.bone(this.flyer, "head", this.a);
      head.set(this.a.x, this.a.y + .1, this.a.z, this.veil);
      match.bone(this.flyer, "footL", this.a);
      match.bone(this.flyer, "footR", this.b);
      feet.addVectors(this.a, this.b).multiplyScalar(.5);
    }
    const flyer = flyerId >= 0 ? view.athletes[flyerId] : null;
    const spotlight = !!flyer && flyer.actK === 0 && (flyer.act === athleteActions.Oop || (flyer.big ?? 0) > (view.lightsTeam >= 0 ? .7 : .5));
    if (spotlight) {
      sharedSceneUniforms.uFlightFar.value = Math.hypot(match.camera.position.x - flyer.x, match.camera.position.z - flyer.z);
    }
    if (spotlight && this.spotOn !== flyerId) {
      this.lampBack();
      this.spotOn = flyerId;
      this.spotWas = this.artist.lamp(flyerId)?.uTeamRimStrength.value ?? 0;
    }
    this.spot = spotlight ? damp(this.spot, 1, 9, deltaSeconds) : 0;
    sharedSceneUniforms.uFlight.value = !this.opts.flash || match.replaying && view.lightsTeam < 0 ? 0 : this.spot;
    if (this.spotOn < 0) {
      return;
    }
    if (!spotlight) {
      this.lampBack();
      return;
    }
    const lamp = this.artist.lamp(flyerId);
    const team = teamOf(flyerId);
    const intensity2 = this.spot;
    if (lamp) {
      lamp.uTeamRim.value.copy(this.light[team]).lerp(this.hot[team], .75 * intensity2);
      lamp.uTeamRimStrength.value = this.spotWas * (1 + .6 * intensity2);
      lamp.uFlashColor.value.copy(this.light[team]);
      lamp.uFlash.value = .09 * intensity2;
    }
  }
  lampBack() {
    const lamp = this.spotOn >= 0 ? this.artist.lamp(this.spotOn) : null;
    if (lamp) {
      lamp.uTeamRim.value.copy(this.light[teamOf(this.spotOn)]);
      lamp.uTeamRimStrength.value = this.spotWas;
      lamp.uFlash.value = 0;
    }
    this.spotOn = -1;
  }
  behind(match, athleteId, point) {
    if (athleteId < 0) {
      return -.8;
    }
    const cameraMatrix = match.camera.matrixWorld.elements;
    match.bone(athleteId, "chest", this.a);
    return -clamp((point.x - this.a.x) * cameraMatrix[8] + (point.y - this.a.y) * cameraMatrix[9] + (point.z - this.a.z) * cameraMatrix[10] + .55, .8, 2.2);
  }
  markOf(match) {
    const view = match.view;
    const ownerId = view.ball.owner;
    if (ownerId >= 0 && teamOf(ownerId) === this.emberTeam) {
      return view.athletes[ownerId];
    }
    return view.athletes[this.emberTeam * 3];
  }
  follow(scene) {
    const view = scene.view;
    const ball = view.ball;
    const ballPos = scene.ballPos;
    const owner = ball.owner >= 0 ? view.athletes[ball.owner] : null;
    let trailKind = 0;
    if (ball.mode === ballModes.Held && owner) {
      if (owner.act === athleteActions.Trick) {
        trailKind = 1;
      } else {
        if ((owner.act === athleteActions.Dunk || owner.act === athleteActions.Oop || owner.act === athleteActions.Layup) && owner.y > .1) {
          trailKind = 2;
        } else {
          if (view.lightsTeam >= 0 && view.lightsTeam === teamOf(ball.owner)) {
            trailKind = 5;
          }
        }
      }
    } else {
      if (ball.mode === ballModes.Shot) {
        trailKind = effectClock.uT.value < this.hitUntil ? 6 : 3;
      } else {
        if (ball.mode === ballModes.Pass) {
          trailKind = 4;
        } else {
          if (ball.mode === ballModes.Loose || ball.mode === ballModes.Scored) {
            trailKind = effectClock.uT.value < this.hitUntil ? 6 : view.lightsTeam >= 0 ? 5 : 0;
          }
        }
      }
    }
    if (trailKind !== this.trail || trailKind !== 0 && !this.brush) {
      this.brush?.end();
      this.brush = null;
      this.trail = trailKind;
      const value4 = owner ? ball.owner : ball.from >= 0 ? ball.from : ball.last;
      const value5 = trailKind === 6 ? this.hitTeam : value4 >= 0 ? teamOf(value4) : 0;
      const value6 = this.light[value5];
      const matches = view.lightsTeam === value5;
      const value7 = matches ? 1.35 : 1;
      const value8 = value4 >= 0 ? saturate(view.athletes[value4].heat / 12) : 0;
      switch (trailKind) {
        case 1:
          {
            const minValue = Math.min(owner?.chain ?? 1, 7);
            this.brush = this.ribbons.open(ribbonKinds.Trick, value6, (.055 + minValue * .014) * value7, .34 + minValue * .035, (1 + minValue * .22) * value7);
            break;
          }
        case 2:
          this.brush = this.ribbons.open(ribbonKinds.Stroke, value6, .1, .42, matches ? 1.15 : 1.5);
          break;
        case 3:
          {
            const value9 = saturate(ball.quality);
            const athlete = value4 >= 0 ? view.athletes[value4] : null;
            const value10 = this.comet = athlete && athlete.act === athleteActions.Shot ? athlete.big ?? 0 : 0;
            const value11 = value10 ? 1 : value9;
            this.brush = this.ribbons.open(ribbonKinds.Stroke, value6, (.055 + value11 * .05 + value8 * .03 + value10 * .05) * value7, .24 + value11 * .2 + value8 * .1 + value10 * .45, (.75 + value11 * .95 + value8 * .7 + value10 * .5) * value7);
            break;
          }
        case 4:
          {
            const value12 = ball.from >= 0 && ball.to >= 0 ? saturate((lengthXZ(view.athletes[ball.to].x - view.athletes[ball.from].x, view.athletes[ball.to].z - view.athletes[ball.from].z) - 8) / 9) : 0;
            this.brush = this.ribbons.open(ribbonKinds.Stroke, value6, ((ball.hoop ? .085 : .06) + .03 * value12) * value7, (ball.hoop ? .5 : .22) + .3 * value12, ((ball.hoop ? 1.4 : .85) + .5 * value12) * value7);
            break;
          }
        case 5:
          this.brush = this.ribbons.open(ribbonKinds.Line, this.light[view.lightsTeam < 0 ? value5 : view.lightsTeam], .055, .34, 1.3);
          break;
        case 6:
          this.brush = this.ribbons.open(ribbonKinds.Stroke, value6, .12, .42, 2);
          break;
      }
    }
    if (this.brush) {
      if (trailKind === 1 && owner) {
        const minValue2 = Math.min(owner.chain, 7);
        this.brush.width = damp(this.brush.width, .055 + minValue2 * .014, .4, 1);
        this.brush.glow = damp(this.brush.glow, 1 + minValue2 * .22, .4, 1);
      }
      this.ribbons.push(this.brush, ballPos.x, ballPos.y, ballPos.z);
    }
  }
  runners(scene) {
    const view = scene.view;
    for (const limb of this.limbs) {
      if (!limb.ribbon) {
        continue;
      }
      const athlete = view.athletes[limb.athlete];
      if (!(athlete.actSeq === limb.seq && (athlete.act === athleteActions.Dunk || athlete.act === athleteActions.Oop) && (athlete.y > .12 || athlete.actT < .3) && !(limb.rise && athlete.vy < -.8))) {
        limb.ribbon.end();
        limb.ribbon = null;
        continue;
      }
      scene.bone(limb.athlete, limb.bone, this.a);
      this.ribbons.push(limb.ribbon, this.a.x, this.a.y, this.a.z);
    }
    for (let index16 = 0; index16 < athleteCount; index16++) {
      const athlete2 = view.athletes[index16];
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
        wisp.fade = damp(wisp.fade, saturate((value4 - 5) / 2) * (view.lightsTeam === teamOf(index16) ? 1.2 : .85), .2, 1);
        this.ribbons.push(wisp, athlete2.x, athlete2.y + scene.cfg.athletes[index16].body.height * .42, athlete2.z);
      }
    }
  }
  wires(match) {
    for (const item26 of this.bolts.list) {
      if (item26.athlete >= 0 && item26.until > effectClock.uT.value) {
        match.bone(item26.athlete, item26.bone, item26.from);
      }
    }
  }
  leak(effectDelta, match) {
    const view = match.view;
    const ball = view.ball;
    const owner = ball.owner >= 0 ? view.athletes[ball.owner] : null;
    const team = owner ? teamOf(ball.owner) : ball.from >= 0 ? teamOf(ball.from) : 0;
    let sparksPerSecond = 0;
    for (owner && owner.act === athleteActions.Trick && owner.chain >= 3 && (sparksPerSecond += (owner.chain - 2) * 9), view.lightsTeam >= 0 && (owner ? team === view.lightsTeam : ball.mode === ballModes.Shot) && (sparksPerSecond += 26), this.trail === 2 && owner && owner.act === athleteActions.Dunk && (dunks[owner.actVar]?.tier ?? 1) >= 4 && (sparksPerSecond += 55), this.trail === 3 && (sparksPerSecond += 60 * this.comet), this.shed += effectDelta * sparksPerSecond * (.35 + .65 * this.opts.density); this.shed >= 1;) {
      this.shed--;
      const point = match.ballPos;
      this.bits.add(particleKinds.Spark, point.x, point.y, point.z, randomBetween(-1.4, 1.4), randomBetween(-.6, 1.6), randomBetween(-1.4, 1.4), randomBetween(.25, .6), randomBetween(.007, .012), this.light[team], 2, 6, 1.5);
    }
    const lobMask = this.markers.lobMask;
    if (lobMask && Math.random() < effectDelta * 16) {
      for (let index16 = 0; index16 < athleteCount; index16++) {
        if (!(lobMask >> index16 & 1)) {
          continue;
        }
        const point2 = view.athletes[index16];
        const value4 = randomBetween(0, 6.283);
        this.bits.add(particleKinds.Spark, point2.x + Math.cos(value4) * .48, .05, point2.z + Math.sin(value4) * .48, Math.cos(value4) * .5, randomBetween(1.4, 2.8), Math.sin(value4) * .5, .35, .009, this.light[teamOf(index16)], 2.2, 4, 2);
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
    for (const item26 of this.felled) {
      item26.k = .4;
      item26.team = -1;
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
