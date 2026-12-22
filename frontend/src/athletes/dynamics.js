// Secondary motion and attachment dynamics. See issues 078.

import { Matrix4, Vector3 } from 'three'
import { colorBrightness, proportionsHelper1, proportionsHelper2, proportionsHelper24, proportionsHelper25, proportionsHelper28, proportionsHelper29, proportionsHelper3, proportionsHelper30, proportionsHelper5, proportionsHelper6, proportionsHelper7, proportionsSettings2, shadeColor } from './proportions.js'
import { AccessoriesController2, accessoriesHelper16, accessoriesHelper29, accessoriesHelper42, accessoriesHelper7, accessoriesLimit3, accessoriesLimit4, accessoriesLimit5, accessoriesLimit7, accessoriesObject5, accessoriesObject6, accessoriesObject7, accessoriesValue10, buildAthleteProps } from './accessories.js'
import { FeaturesController2, featuresHelper17, featuresHelper20, featuresHelper21, featuresHelper40, featuresHelper41, featuresHelper43, featuresHelper44, featuresHelper47, featuresHelper56, featuresHelper58, featuresHelper61 } from './features.js'
import { skeletonHelper1, skeletonHelper2, skeletonHelper4, skeletonHelper8 } from './skeleton.js'
import { facesValue1 } from './faces.js'

class AttachmentDynamics {
  constructor(bones, bind, root, seed) {
    this.bones = bones;
    this.bind = bind;
    this.root = root;
    this.time = seed * 1.7;
  }
  strands = [];
  rings = [];
  masses = [];
  balls = [];
  thighs = [];
  fronts = [];
  flat = new Float64Array(4);
  sized = false;
  laps = false;
  world = new Float64Array(0);
  cold = true;
  shell = null;
  trunks = [];
  out = new Matrix4();
  in = new Matrix4();
  pt = new Float64Array(6);
  go = new Float64Array(14);
  numbers = new Map();
  carriers = [];
  home = new Matrix4();
  wind = new Float64Array(3);
  time;
  ball(x, y, z) {
    this.balls.push({
      bone: this.bones[x],
      c: new Vector3(y[0], y[1], y[2]).applyMatrix4(this.bind[x].clone().invert()),
      r: z
    });
    this.world = new Float64Array(this.balls.length * 4);
  }
  thigh(value4, value5, r0, r1, wide = 1) {
    const float64Array2 = new Float64Array(11);
    const elements = this.bind[value4].elements;
    const elements2 = this.bind[value5].elements;
    dynamicsHelper2(elements, elements2, float64Array2);
    this.thighs.push({
      bone: this.bones[value4],
      knee: this.bones[value5],
      r0,
      r1,
      wide,
      a: float64Array2
    });
  }
  front(x, y, z) {
    const value4 = this.bind[x].clone().invert();
    this.fronts.push({
      bone: this.bones[x],
      at: new Vector3(...y).applyMatrix4(value4),
      out: new Vector3(...z).transformDirection(value4),
      c: y,
      n: z
    });
  }
  chest(shell) {
    this.shell = shell;
    this.trunk(shell);
  }
  trunk(value4) {
    this.trunks.push({
      s: value4,
      in: new Matrix4()
    });
  }
  gap(value4, value5, value6, value7, value8, value9) {
    const {
      balls,
      world,
      thighs,
      trunks
    } = this;
    let value92 = value9;
    let result2 = 0;
    let result3 = 0;
    let result4 = 0;
    let result5 = 0;
    let result6 = 0;
    let result7 = 0;
    let result8 = 0;
    for (let index16 = 0; index16 < balls.length * 4; index16 += 4) {
      const value10 = value4 - world[index16];
      const value11 = value5 - world[index16 + 1];
      const value12 = value6 - world[index16 + 2];
      const value13 = Math.sqrt(value10 * value10 + value11 * value11 + value12 * value12) - world[index16 + 3];
      const value14 = Math.sqrt(value10 * value10 + value12 * value12) || 1;
      if (value13 < value92) {
        value92 = value13;
        result2 = world[index16 + 3];
        result3 = value10;
        result4 = value11;
        result5 = value12;
        result6 = -value12 / value14;
        result7 = 0;
        result8 = value10 / value14;
      }
    }
    for (const {
      a: thigh,
      r0,
      r1
    } of thighs) {
      let result9 = value4 - thigh[0];
      let result10 = value5 - thigh[1];
      let result11 = value6 - thigh[2];
      const value15 = proportionsHelper3(result9 * thigh[3] + result10 * thigh[4] + result11 * thigh[5], 0, thigh[6]);
      const value16 = proportionsHelper5(r0, r1, value15 / thigh[6]);
      result9 -= value15 * thigh[3];
      result10 -= value15 * thigh[4];
      result11 -= value15 * thigh[5];
      const value17 = Math.sqrt(result9 * result9 + result10 * result10 + result11 * result11) - value16;
      if (value17 < value92) {
        value92 = value17;
        result2 = value16;
        result3 = result9;
        result4 = result10;
        result5 = result11;
        result6 = thigh[3];
        result7 = thigh[4];
        result8 = thigh[5];
      }
    }
    if (result2) {
      const ratio = 1 / (Math.max(1e-6, value92 + result2) * result2);
      value7[value8] = value4 - result3;
      value7[value8 + 1] = value5 - result4;
      value7[value8 + 2] = value6 - result5;
      value7[value8 + 4] = result3 * ratio;
      value7[value8 + 5] = result4 * ratio;
      value7[value8 + 6] = result5 * ratio;
      value7[value8 + 8] = (result4 * result8 - result5 * result7) * ratio;
      value7[value8 + 9] = (result5 * result6 - result3 * result8) * ratio;
      value7[value8 + 10] = (result3 * result7 - result4 * result6) * ratio;
    }
    for (const trunk of trunks) {
      accessoriesObject5.set(value4, value5, value6).applyMatrix4(trunk.in);
      if (accessoriesObject5.x * accessoriesObject5.x + accessoriesObject5.z * accessoriesObject5.z > (trunk.s.wide + value92) ** 2) {
        continue;
      }
      const value18 = trunk.s.gap(accessoriesObject5.x, accessoriesObject5.y, accessoriesObject5.z);
      if (value18 >= value92) {
        continue;
      }
      value92 = value18;
      const elements = trunk.in.elements;
      const value19 = trunk.s.section(accessoriesObject5.x, accessoriesObject5.y, accessoriesObject5.z);
      const value20 = value19[0];
      const ratio2 = (value19[1] + value19[2]) / 2;
      const value21 = (value19[1] - value19[2]) / 2 - accessoriesObject5.z;
      for (let index17 = 0; index17 < 3; index17++) {
        const element = elements[index17 * 4];
        const element2 = elements[index17 * 4 + 2];
        value7[value8 + index17] = (index17 ? index17 > 1 ? value6 : value5 : value4) - accessoriesObject5.x * element + value21 * element2;
        value7[value8 + 4 + index17] = element / value20;
        value7[value8 + 8 + index17] = element2 / ratio2;
      }
    }
    return value92;
  }
  add(values2, y, z) {
    const length = values2.length;
    const rest = new Float64Array(length * 3);
    const aim = new Float64Array(length * 3);
    const len = new Float64Array(length);
    const lim = new Float64Array(length * 2);
    const at = new Float32Array((length + 1) * 3);
    const options2 = {
      stiff: z.stiff,
      drag: z.drag ?? 4,
      air: z.air ?? 1.2,
      gravity: z.gravity ?? 1,
      radius: z.radius ?? .01,
      free: z.free ?? false,
      slack: z.slack ?? 0,
      firm: z.firm ?? 0,
      root: z.root ?? 1
    };
    accessoriesObject5.setFromMatrixPosition(this.bind[values2[0]]).toArray(at);
    for (let index16 = 0; index16 < length; index16++) {
      if (index16 + 1 < length) {
        accessoriesObject5.setFromMatrixPosition(this.bind[values2[index16 + 1]]);
      } else {
        accessoriesObject5.set(y[0], y[1], y[2]);
      }
      accessoriesObject5.toArray(at, index16 * 3 + 3);
      accessoriesObject5.applyMatrix4(accessoriesObject6.copy(this.bind[values2[index16]]).invert());
      const value4 = accessoriesObject5.length() || .001;
      const value5 = dynamicsHelper8([0, 1, 0], this.bind[values2[index16]]);
      const ratio = (z.limit ?? 2.4) / (1 + .5 * index16);
      len[index16] = value4;
      lim[index16 * 2] = Math.cos(ratio);
      lim[index16 * 2 + 1] = Math.sin(ratio);
      accessoriesObject5.toArray(aim, index16 * 3);
      for (let index17 = 0; index17 < 3; index17++) {
        rest[index16 * 3 + index17] = aim[index16 * 3 + index17] / value4;
        aim[index16 * 3 + index17] += value5[index17] * options2.gravity * accessoriesLimit3 / (index16 ? options2.stiff : options2.stiff * options2.root);
      }
    }
    const bones = values2.map(item29 => this.bones[item29]);
    this.laps ||= !!z.over;
    this.strands.push({
      bones,
      anchor: bones[0].parent,
      foot: bones[0].position,
      wall: z.wall ? dynamicsHelper8(z.wall, this.bind[values2[0]]) : null,
      wave: z.wave ? dynamicsHelper8(z.wave, this.bind[values2[0]]) : null,
      rest,
      aim,
      len,
      lim,
      at,
      room: null,
      lap: z.over && z.wall ? new Float32Array(length * 2) : null,
      lie: z.lies ? new Float32Array(length) : null,
      front: null,
      way: z.wall ?? null,
      p: new Float64Array(length * 3),
      v: new Float64Array(length * 3),
      last: new Float64Array(7),
      o: options2
    });
  }
  ring(items, values2, closed, value4, value5, value6 = value4, value7 = false, value8 = -1) {
    const {
      bend
    } = value5;
    const value9 = bend ? 1 / (value8 < 0 ? bend.at : 1 - bend.at) : 1;
    const options2 = {
      ...value5,
      stiff: value5.stiff * value9,
      hold: value5.hold * value9
    };
    const length = values2.length;
    const ways = values2[0].mid?.length ?? 0;
    const apply3 = value10 => new Float64Array(length * value10);
    const float32Array = new Float32Array(8);
    const options3 = {
      n: length,
      closed,
      bones: items.map(item29 => this.bones[item29]),
      o: options2,
      up: this.rings[value8] ?? null,
      W: apply3(4),
      root: apply3(3),
      tip: apply3(3),
      aim: apply3(3),
      out: apply3(3),
      flare: apply3(1),
      open: apply3(2),
      give: apply3(1),
      rk: new Uint8Array(length * 4),
      rw: apply3(4),
      tk: new Uint8Array(length * 4),
      tw: apply3(4),
      ways,
      mid: apply3(ways * 3),
      mk: new Uint8Array(length * ways * 4),
      mw: apply3(ways * 4),
      lever: apply3(ways),
      sunk: value7 ? apply3((dynamicsTable1.length + 1) * 2) : null,
      lift: apply3(1),
      want: apply3(1),
      E: apply3(8),
      P: apply3(3),
      P0: apply3(3),
      T: apply3(3),
      T0: apply3(3),
      A: apply3(3),
      N: apply3(3),
      B: apply3(12),
      x: apply3(3),
      v: apply3(3),
      d: apply3(3)
    };
    values2.forEach((item29, index16) => {
      const distance = Math.hypot(item29.tip[0] - item29.root[0], item29.tip[1] - item29.root[1], item29.tip[2] - item29.root[2]);
      const ratio = (item29.root[1] - item29.tip[1]) / distance;
      for (let index17 = 0; index17 < 3; index17++) {
        options3.root[index16 * 3 + index17] = item29.root[index17];
        options3.tip[index16 * 3 + index17] = item29.tip[index17];
        options3.out[index16 * 3 + index17] = item29.out[index17];
        const value10 = (index17 === 1 ? -1 : 0) - ratio * (item29.tip[index17] - item29.root[index17]) / distance;
        options3.aim[index16 * 3 + index17] = item29.tip[index17] - value10 * accessoriesLimit3 / options2.stiff;
      }
      options3.flare[index16] = Math.min(1.45, options2.flare * (item29.flare ?? 1));
      options3.open[index16 * 2] = Math.cos(options3.flare[index16]);
      options3.open[index16 * 2 + 1] = Math.sin(options3.flare[index16]);
      options3.give[index16] = options2.give * (item29.give ?? 1);
      const apply4 = (callback, value11, value12, value13, value14) => {
        callback(value11[0], value11[1], value11[2], float32Array);
        let result2 = 0;
        for (let index18 = 0; index18 < 4; index18++) {
          result2 += float32Array[index18 * 2 + 1];
        }
        for (let index19 = 0; index19 < 4; index19++) {
          value12[value14 * 4 + index19] = this.carrier(float32Array[index19 * 2]);
          value13[value14 * 4 + index19] = float32Array[index19 * 2 + 1] / (result2 || 1);
        }
      };
      apply4(value4, item29.root, options3.rk, options3.rw, index16);
      apply4(value6, item29.tip, options3.tk, options3.tw, index16);
      item29.mid?.forEach((first, second) => {
        const value11 = index16 * ways + second;
        options3.mid.set(first, value11 * 3);
        options3.lever[value11] = distance / Math.hypot(first[0] - item29.root[0], first[1] - item29.root[1], first[2] - item29.root[2]);
        apply4(value4, first, options3.mk, options3.mw, value11);
      });
    });
    return this.rings.push(options3) - 1;
  }
  carrier(value4) {
    let result2 = this.numbers.get(value4);
    if (result2 === undefined) {
      this.numbers.set(value4, result2 = this.carriers.length);
      const elements = accessoriesObject6.copy(this.bind[value4]).invert().elements;
      this.carriers.push({
        bone: this.bones[value4],
        inv: Float64Array.of(elements[0], elements[4], elements[8], elements[12], elements[1], elements[5], elements[9], elements[13], elements[2], elements[6], elements[10], elements[14]),
        m: new Float64Array(12)
      });
    }
    return result2;
  }
  mass(first, second) {
    const bone = this.bones[first];
    this.masses.push({
      bone,
      rest: bone.position.clone(),
      o: {
        ...second,
        gravity: second.gravity ?? 0
      },
      s: new Float64Array(9)
    });
  }
  measure(first, second) {
    const {
      at,
      o: first2
    } = first;
    const length = first.bones.length;
    const float32Array = new Float32Array(length * 2);
    for (let index16 = 0, index17 = 0; index16 < length; index16++, index17 += 3) {
      float32Array[index16 * 2] = Math.min(first2.radius, second.gap((at[index17] + at[index17 + 3]) / 2, (at[index17 + 1] + at[index17 + 4]) / 2, (at[index17 + 2] + at[index17 + 5]) / 2));
      float32Array[index16 * 2 + 1] = Math.min(first2.radius, second.gap(at[index17 + 3], at[index17 + 4], at[index17 + 5]));
    }
    return float32Array;
  }
  bed(first, values2) {
    const {
      at,
      o: first2
    } = first;
    const value4 = values2.length * 3;
    const value5 = this.fronts.reduce((first3, second) => second.n[0] * at[value4] + second.n[2] * at[value4 + 2] > first3.n[0] * at[value4] + first3.n[2] * at[value4 + 2] ? second : first3);
    for (let index16 = 0; index16 < values2.length; index16++) {
      const value6 = index16 * 3 + 3;
      values2[index16] = Math.min(0, (at[value6] - value5.c[0]) * value5.n[0] + (at[value6 + 1] - value5.c[1]) * value5.n[1] + (at[value6 + 2] - value5.c[2]) * value5.n[2] - first2.radius);
    }
    first.front = value5;
  }
  clear() {
    const pt = this.pt;
    const elements = this.in.elements;
    const elements2 = this.out.elements;
    let result2 = pt[0];
    let result3 = pt[1];
    let result4 = pt[2];
    pt[0] = elements[0] * result2 + elements[4] * result3 + elements[8] * result4 + elements[12];
    pt[1] = elements[1] * result2 + elements[5] * result3 + elements[9] * result4 + elements[13];
    pt[2] = elements[2] * result2 + elements[6] * result3 + elements[10] * result4 + elements[14];
    if (this.shell.push(pt)) {
      result2 = pt[0];
      result3 = pt[1];
      result4 = pt[2];
      pt[0] = elements2[0] * result2 + elements2[4] * result3 + elements2[8] * result4 + elements2[12];
      pt[1] = elements2[1] * result2 + elements2[5] * result3 + elements2[9] * result4 + elements2[13];
      pt[2] = elements2[2] * result2 + elements2[6] * result3 + elements2[10] * result4 + elements2[14];
      return true;
    }
    return false;
  }
  reset() {
    this.cold = true;
  }
  update(dt) {
    const {
      strands,
      rings,
      masses,
      balls,
      thighs,
      world,
      shell,
      cold
    } = this;
    const value4 = !(dt >= 0) || dt > .25;
    const value5 = value4 ? 0 : Math.min(dt, 1 / 15);
    const maxValue = Math.max(1, Math.round(value5 / accessoriesValue10));
    if (shell && (this.out.copy(this.bind[shell.bone]).invert().premultiply(this.bones[shell.bone].matrixWorld), this.in.copy(this.out).invert(), cold)) {
      for (const strand of strands) {
        if (!strand.room && !strand.o.free) {
          strand.room = this.measure(strand, shell);
        }
      }
    }
    for (let index16 = 0; index16 < balls.length; index16++) {
      const ball = balls[index16];
      const elements = ball.bone.matrixWorld.elements;
      const {
        x: value6,
        y: value7,
        z: value8
      } = ball.c;
      world[index16 * 4] = elements[0] * value6 + elements[4] * value7 + elements[8] * value8 + elements[12];
      world[index16 * 4 + 1] = elements[1] * value6 + elements[5] * value7 + elements[9] * value8 + elements[13];
      world[index16 * 4 + 2] = elements[2] * value6 + elements[6] * value7 + elements[10] * value8 + elements[14];
      world[index16 * 4 + 3] = ball.r;
    }
    for (const trunk of this.trunks) {
      trunk.in.copy(this.bones[trunk.s.bone].matrixWorld).invert().premultiply(this.bind[trunk.s.bone]);
    }
    this.blow(value5);
    for (const masse of masses) {
      this.shift(masse, value5, maxValue, value4);
    }
    if (!this.sized) {
      for (const {
        n: ring,
        sunk,
        root,
        tip
      } of rings) {
        if (sunk) {
          for (let index17 = 0; index17 < ring; index17++) {
            thighs.forEach((item29, index23) => {
              const value16 = index17 * 3;
              const value17 = (index17 ? index17 - 1 : ring - 1) * 3;
              dynamicsTable1.forEach((item30, index25) => {
                for (let index26 = 0; index26 < 3; index26++) {
                  dynamicsObject5[index26] = proportionsHelper5(root[value16 + index26], tip[value16 + index26], item30);
                }
                dynamicsHelper5(item29);
                sunk[(index25 * ring + index17) * 2 + index23] = dynamicsObject5[4];
              });
              for (let index24 = 0; index24 < 3; index24++) {
                dynamicsObject5[index24] = (tip[value16 + index24] + tip[value17 + index24]) / 2;
              }
              dynamicsHelper5(item29);
              sunk[(dynamicsTable1.length * ring + index17) * 2 + index23] = dynamicsObject5[4];
            });
          }
        }
      }
      for (const {
        lap,
        at,
        way
      } of strands) {
        if (lap && way) {
          for (let index18 = 0; index18 < lap.length; index18++) {
            const value9 = (index18 >> 1) * 3;
            for (let index19 = 0; index19 < 3; index19++) {
              dynamicsObject2[index19] = at[value9 + 3 + index19];
              dynamicsObject3[index19] = way[index19];
              dynamicsObject4[index19] = at[value9 + index19] - at[value9 + 3 + index19];
            }
            if (thighs[index18 & 1]) {
              dynamicsHelper6(thighs[index18 & 1]);
              lap[index18] = Math.max(0, dynamicsObject1[3] + .004);
            }
          }
        }
      }
      this.sized = true;
    }
    for (const {
      bone,
      knee,
      a: thigh
    } of thighs) {
      const value10 = thigh[3];
      const value11 = thigh[4];
      const value12 = thigh[5];
      dynamicsHelper2(bone.matrixWorld.elements, knee.matrixWorld.elements, thigh);
      thigh[10] = value5 > 0 && !cold ? Math.sqrt((thigh[3] - value10) ** 2 + (thigh[4] - value11) ** 2 + (thigh[5] - value12) ** 2) * thigh[6] / value5 : 0;
    }
    if (rings.length || this.laps) {
      this.home.copy(this.root.matrixWorld).invert();
      for (const carrier of this.carriers) {
        const elements2 = carrier.bone.matrixWorld.elements;
        const {
          inv,
          m: carrier2
        } = carrier;
        for (let index20 = 0; index20 < 3; index20++) {
          const value13 = elements2[index20];
          const value14 = elements2[index20 + 4];
          const value15 = elements2[index20 + 8];
          for (let index21 = 0; index21 < 4; index21++) {
            carrier2[index20 * 4 + index21] = value13 * inv[index21] + value14 * inv[index21 + 4] + value15 * inv[index21 + 8];
          }
          carrier2[index20 * 4 + 3] += elements2[index20 + 12];
        }
      }
    }
    for (const ring2 of rings) {
      this.drape(ring2, value5, maxValue, value4);
    }
    for (const strand2 of strands) {
      if (cold && strand2.lie && this.fronts.length) {
        this.bed(strand2, strand2.lie);
      }
      if (strand2.front) {
        const {
          bone: bone2,
          at: at2,
          out
        } = strand2.front;
        const elements3 = (bone2.parent === this.root ? accessoriesObject6.multiplyMatrices(this.root.matrixWorld, bone2.matrix) : bone2.matrixWorld).elements;
        const flat = this.flat;
        for (let index22 = 0; index22 < 3; index22++) {
          flat[index22] = elements3[index22] * out.x + elements3[index22 + 4] * out.y + elements3[index22 + 8] * out.z;
        }
        flat[3] = flat[0] * (elements3[0] * at2.x + elements3[4] * at2.y + elements3[8] * at2.z + elements3[12]) + flat[1] * (elements3[1] * at2.x + elements3[5] * at2.y + elements3[9] * at2.z + elements3[13]) + flat[2] * (elements3[2] * at2.x + elements3[6] * at2.y + elements3[10] * at2.z + elements3[14]);
      }
      this.hang(strand2, value5, maxValue, value4);
    }
    this.cold = false;
  }
  blow(time) {
    const value4 = this.time += time;
    const value5 = .8 + .7 * Math.sin(value4 * .11) + .35 * Math.sin(value4 * .43 + 1);
    const value6 = .62 + .42 * Math.sin(value4 * .83) + .3 * Math.sin(value4 * 1.9 + .7) + .16 * Math.sin(value4 * 4.3 + 2);
    this.wind[0] = Math.sin(value5) * value6;
    this.wind[1] = .12 * Math.sin(value4 * 1.3);
    this.wind[2] = Math.cos(value5) * value6;
  }
  shift(x, y, z, w) {
    const elements = x.bone.parent.matrixWorld.elements;
    const {
      rest,
      o: value4,
      s: value5
    } = x;
    const elements2 = x.bone.matrix.elements;
    const value6 = elements[0] * rest.x + elements[4] * rest.y + elements[8] * rest.z + elements[12];
    const value7 = elements[1] * rest.x + elements[5] * rest.y + elements[9] * rest.z + elements[13];
    const value8 = elements[2] * rest.x + elements[6] * rest.y + elements[10] * rest.z + elements[14];
    const value9 = value6 - value5[6];
    const value10 = value7 - value5[7];
    const value11 = value8 - value5[8];
    const value12 = accessoriesLimit4 * y + .02;
    if (this.cold || w || y <= 0 || value9 * value9 + value10 * value10 + value11 * value11 > value12 * value12) {
      const value13 = this.cold || w ? 0 : 1;
      value5[0] = value6 + (value5[0] - value5[6]) * value13;
      value5[1] = value7 + (value5[1] - value5[7]) * value13;
      value5[2] = value8 + (value5[2] - value5[8]) * value13;
      if (y > 0 || !value13) {
        value5[3] = value5[4] = value5[5] = 0;
      }
    } else {
      const ratio = y / z;
      const value14 = Math.exp(-value4.damp * ratio);
      const ratio2 = value9 / y;
      const ratio3 = value10 / y;
      const ratio4 = value11 / y;
      const value15 = value4.gravity * accessoriesLimit3;
      for (let index16 = 1; index16 <= z; index16++) {
        const ratio5 = index16 / z;
        const value16 = value5[6] + value9 * ratio5;
        const value17 = value5[7] + value10 * ratio5;
        const value18 = value5[8] + value11 * ratio5;
        let result2 = value5[0] - value16 + ratio2 * ratio;
        let result3 = value5[1] - value17 + ratio3 * ratio;
        let result4 = value5[2] - value18 + ratio4 * ratio;
        const value19 = value4.stiff * (1 + 2 * (result2 * result2 + result3 * result3 + result4 * result4) / (value4.most * value4.most)) * ratio;
        value5[3] = ratio2 + (value5[3] - ratio2) * value14 - value19 * result2 + value15 * ratio * elements[4];
        value5[4] = ratio3 + (value5[4] - ratio3) * value14 - value19 * result3 + value15 * ratio * (elements[5] - 1);
        value5[5] = ratio4 + (value5[5] - ratio4) * value14 - value19 * result4 + value15 * ratio * elements[6];
        result2 += value5[3] * ratio - ratio2 * ratio;
        result3 += value5[4] * ratio - ratio3 * ratio;
        result4 += value5[5] * ratio - ratio4 * ratio;
        const magnitude = Math.sqrt(result2 * result2 + result3 * result3 + result4 * result4);
        const value20 = magnitude > value4.most ? value4.most / magnitude : 1;
        if (value20 < 1) {
          value5[3] = ratio2 + (value5[3] - ratio2) * .5;
          value5[4] = ratio3 + (value5[4] - ratio3) * .5;
          value5[5] = ratio4 + (value5[5] - ratio4) * .5;
        }
        value5[0] = value16 + result2 * value20;
        value5[1] = value17 + result3 * value20;
        value5[2] = value18 + result4 * value20;
      }
    }
    value5[6] = value6;
    value5[7] = value7;
    value5[8] = value8;
    const value21 = value5[0] - value6;
    const value22 = value5[1] - value7;
    const value23 = value5[2] - value8;
    elements2[12] = rest.x + elements[0] * value21 + elements[1] * value22 + elements[2] * value23;
    elements2[13] = rest.y + elements[4] * value21 + elements[5] * value22 + elements[6] * value23;
    elements2[14] = rest.z + elements[8] * value21 + elements[9] * value22 + elements[10] * value23;
    x.bone.matrixWorld.multiplyMatrices(x.bone.parent.matrixWorld, x.bone.matrix);
  }
  drape(x, y, z, w) {
    const {
      n: value4,
      up,
      root,
      tip,
      aim,
      out,
      rk,
      rw,
      tk,
      tw,
      ways,
      mid,
      mk,
      mw,
      lever,
      P: value5,
      P0: p0,
      T: value6,
      T0: t0,
      A: value7,
      N: value8,
      B: value9,
      x: value10,
      v: value11
    } = x;
    const carriers = this.carriers;
    const cold = this.cold;
    for (let index16 = 0; index16 < value4; index16++) {
      const value12 = index16 * 3;
      const value13 = index16 * 12;
      for (let index17 = 0; index17 < 12; index17++) {
        value9[value13 + index17] = 0;
      }
      let result2 = 0;
      let result3 = 0;
      let result4 = 0;
      const value14 = root[value12];
      const value15 = root[value12 + 1];
      const value16 = root[value12 + 2];
      for (let index18 = 0; index18 < 4; index18++) {
        const value17 = tw[index16 * 4 + index18];
        const value18 = rw[index16 * 4 + index18];
        if (value17 > 0) {
          const value19 = carriers[tk[index16 * 4 + index18]].m;
          for (let index19 = 0; index19 < 12; index19++) {
            value9[value13 + index19] += value17 * value19[index19];
          }
        }
        if (value18 > 0 && !up) {
          const value20 = carriers[rk[index16 * 4 + index18]].m;
          result2 += value18 * (value20[0] * value14 + value20[1] * value15 + value20[2] * value16 + value20[3]);
          result3 += value18 * (value20[4] * value14 + value20[5] * value15 + value20[6] * value16 + value20[7]);
          result4 += value18 * (value20[8] * value14 + value20[9] * value15 + value20[10] * value16 + value20[11]);
        }
      }
      const value21 = tip[value12];
      const value22 = tip[value12 + 1];
      const value23 = tip[value12 + 2];
      const value24 = aim[value12];
      const value25 = aim[value12 + 1];
      const value26 = aim[value12 + 2];
      const value27 = out[value12];
      const value28 = out[value12 + 1];
      const value29 = out[value12 + 2];
      p0[value12] = value5[value12];
      p0[value12 + 1] = value5[value12 + 1];
      p0[value12 + 2] = value5[value12 + 2];
      value5[value12] = result2;
      value5[value12 + 1] = result3;
      value5[value12 + 2] = result4;
      t0[value12] = value6[value12];
      t0[value12 + 1] = value6[value12 + 1];
      t0[value12 + 2] = value6[value12 + 2];
      for (let index20 = 0; index20 < 3; index20++) {
        const value30 = value13 + index20 * 4;
        value6[value12 + index20] = value9[value30] * value21 + value9[value30 + 1] * value22 + value9[value30 + 2] * value23 + value9[value30 + 3];
        value7[value12 + index20] = value9[value30] * value24 + value9[value30 + 1] * value25 + value9[value30 + 2] * value26 + value9[value30 + 3] - value6[value12 + index20];
        value8[value12 + index20] = value9[value30] * value27 + value9[value30 + 1] * value28 + value9[value30 + 2] * value29;
      }
      const ratio = 1 / (Math.sqrt(value8[value12] * value8[value12] + value8[value12 + 1] * value8[value12 + 1] + value8[value12 + 2] * value8[value12 + 2]) || 1);
      value8[value12] *= ratio;
      value8[value12 + 1] *= ratio;
      value8[value12 + 2] *= ratio;
      if (up) {
        this.follow(x, up, index16);
        continue;
      }
      let result5 = 0;
      for (let index21 = index16 * ways; index21 < (index16 + 1) * ways; index21++) {
        const value31 = mid[index21 * 3];
        const value32 = mid[index21 * 3 + 1];
        const value33 = mid[index21 * 3 + 2];
        let result6 = value9[value13] * value31 + value9[value13 + 1] * value32 + value9[value13 + 2] * value33 + value9[value13 + 3];
        let result7 = value9[value13 + 4] * value31 + value9[value13 + 5] * value32 + value9[value13 + 6] * value33 + value9[value13 + 7];
        let result8 = value9[value13 + 8] * value31 + value9[value13 + 9] * value32 + value9[value13 + 10] * value33 + value9[value13 + 11];
        for (let index22 = index21 * 4; index22 < index21 * 4 + 4; index22++) {
          const value34 = mw[index22];
          if (value34 > 0) {
            const value35 = carriers[mk[index22]].m;
            result6 -= value34 * (value35[0] * value31 + value35[1] * value32 + value35[2] * value33 + value35[3]);
            result7 -= value34 * (value35[4] * value31 + value35[5] * value32 + value35[6] * value33 + value35[7]);
            result8 -= value34 * (value35[8] * value31 + value35[9] * value32 + value35[10] * value33 + value35[11]);
          }
        }
        result5 = Math.min(result5, (result6 * value8[value12] + result7 * value8[value12 + 1] + result8 * value8[value12 + 2] + accessoriesLimit7) * lever[index21]);
      }
      value6[value12] -= result5 * value8[value12];
      value6[value12 + 1] -= result5 * value8[value12 + 1];
      value6[value12 + 2] -= result5 * value8[value12 + 2];
    }
    if (x.sunk) {
      this.lay(x, y, cold || w);
    }
    for (let index23 = 0; index23 < value4; index23++) {
      const value36 = index23 * 3;
      const value37 = value6[value36] - t0[value36];
      const value38 = value6[value36 + 1] - t0[value36 + 1];
      const value39 = value6[value36 + 2] - t0[value36 + 2];
      const value40 = accessoriesLimit4 * y + .02;
      if (cold) {
        value10[value36] = value6[value36];
        value10[value36 + 1] = value6[value36 + 1];
        value10[value36 + 2] = value6[value36 + 2];
        value11[value36] = value11[value36 + 1] = value11[value36 + 2] = 0;
      } else if (w || y <= 0 || value37 * value37 + value38 * value38 + value39 * value39 > value40 * value40) {
        value10[value36] += value37;
        value10[value36 + 1] += value38;
        value10[value36 + 2] += value39;
        if (y > 0 || w) {
          value11[value36] = value11[value36 + 1] = value11[value36 + 2] = 0;
        }
      } else {
        continue;
      }
      for (let index24 = value36; index24 < value36 + 3; index24++) {
        p0[index24] = value5[index24];
        t0[index24] = value6[index24];
      }
    }
    if (cold) {
      for (let index25 = 0; index25 < accessoriesLimit5; index25++) {
        this.flap(x, 1, 1 / 60, 0);
      }
    } else if (y > 0) {
      for (let index26 = 1; index26 <= z; index26++) {
        this.flap(x, index26 / z, y / z, 1 / y);
      }
    }
    this.fold(x);
  }
  follow(x, y, z) {
    const {
      root,
      tip,
      P: value4,
      T: value5,
      N: value6,
      B: value7,
      ways,
      mid,
      mk,
      mw,
      lever
    } = x;
    const {
      W: value8
    } = y;
    const {
      keep,
      most
    } = x.o.bend;
    const carriers = this.carriers;
    const value9 = z * 3;
    const value10 = z * 12;
    const value11 = z * 4;
    const value12 = tip[value9] - root[value9];
    const value13 = tip[value9 + 1] - root[value9 + 1];
    const value14 = tip[value9 + 2] - root[value9 + 2];
    const magnitude = Math.sqrt(value8[value11] * value8[value11] + value8[value11 + 1] * value8[value11 + 1] + value8[value11 + 2] * value8[value11 + 2]);
    const angle = Math.atan2(magnitude, value8[value11 + 3]);
    const ratio = Math.max(keep * angle, angle - most) / 2;
    const value15 = magnitude > 1e-5 ? Math.sin(ratio) / magnitude : 0;
    const cosine = Math.cos(ratio);
    dynamicsHelper1(value8[value11] * value15, value8[value11 + 1] * value15, value8[value11 + 2] * value15, cosine, value7[value10] * value12 + value7[value10 + 1] * value13 + value7[value10 + 2] * value14, value7[value10 + 4] * value12 + value7[value10 + 5] * value13 + value7[value10 + 6] * value14, value7[value10 + 8] * value12 + value7[value10 + 9] * value13 + value7[value10 + 10] * value14);
    const value16 = y.x[value9];
    const value17 = y.x[value9 + 1];
    const value18 = y.x[value9 + 2];
    const value19 = value16 + dynamicsObject1[0] - value5[value9];
    const value20 = value17 + dynamicsObject1[1] - value5[value9 + 1];
    const value21 = value18 + dynamicsObject1[2] - value5[value9 + 2];
    dynamicsHelper1(value8[value11] * value15, value8[value11 + 1] * value15, value8[value11 + 2] * value15, cosine, value6[value9], value6[value9 + 1], value6[value9 + 2]);
    const value22 = value6[value9] = dynamicsObject1[0];
    const value23 = value6[value9 + 1] = dynamicsObject1[1];
    const value24 = value6[value9 + 2] = dynamicsObject1[2];
    let minValue = Math.min(0, value19 * value22 + value20 * value23 + value21 * value24);
    for (let index16 = z * ways; index16 < (z + 1) * ways; index16++) {
      const value25 = mid[index16 * 3];
      const value26 = mid[index16 * 3 + 1];
      const value27 = mid[index16 * 3 + 2];
      const value28 = value25 - root[value9];
      const value29 = value26 - root[value9 + 1];
      const value30 = value27 - root[value9 + 2];
      dynamicsHelper1(value8[value11] * value15, value8[value11 + 1] * value15, value8[value11 + 2] * value15, cosine, value7[value10] * value28 + value7[value10 + 1] * value29 + value7[value10 + 2] * value30, value7[value10 + 4] * value28 + value7[value10 + 5] * value29 + value7[value10 + 6] * value30, value7[value10 + 8] * value28 + value7[value10 + 9] * value29 + value7[value10 + 10] * value30);
      let result2 = value16 + dynamicsObject1[0];
      let result3 = value17 + dynamicsObject1[1];
      let result4 = value18 + dynamicsObject1[2];
      for (let index17 = index16 * 4; index17 < index16 * 4 + 4; index17++) {
        const value31 = mw[index17];
        if (value31 > 0) {
          const value32 = carriers[mk[index17]].m;
          result2 -= value31 * (value32[0] * value25 + value32[1] * value26 + value32[2] * value27 + value32[3]);
          result3 -= value31 * (value32[4] * value25 + value32[5] * value26 + value32[6] * value27 + value32[7]);
          result4 -= value31 * (value32[8] * value25 + value32[9] * value26 + value32[10] * value27 + value32[11]);
        }
      }
      minValue = Math.min(minValue, (result2 * value22 + result3 * value23 + result4 * value24 + accessoriesLimit7) * lever[index16]);
    }
    value4[value9] = value16;
    value4[value9 + 1] = value17;
    value4[value9 + 2] = value18;
    value5[value9] += value19 - minValue * value22;
    value5[value9 + 1] += value20 - minValue * value23;
    value5[value9 + 2] += value21 - minValue * value24;
  }
  lay(x, y, z) {
    const {
      n: value4,
      closed,
      P: value5,
      T: value6,
      N: value7,
      E: value8,
      lift,
      want,
      flare
    } = x;
    const sunk = x.sunk;
    const {
      thighs
    } = this;
    for (let index16 = 0; index16 < value4; index16++) {
      const value9 = index16 * 3;
      const value10 = index16 * 8;
      dynamicsHelper3(x, index16);
      let result2 = 0;
      if (flare[index16] > 0) {
        for (let index17 = 0, index18 = 1; index17 < 12 && index18 > .001; index17++) {
          index18 = 0;
          value8[value10 + 7] = result2;
          dynamicsHelper4(x, index16);
          for (let index19 = 0; index19 < dynamicsTable1.length; index19++) {
            const value11 = dynamicsTable1[index19];
            for (let index20 = 0; index20 < thighs.length; index20++) {
              dynamicsObject5[0] = value5[value9] + value11 * dynamicsObject1[0];
              dynamicsObject5[1] = value5[value9 + 1] + value11 * dynamicsObject1[1];
              dynamicsObject5[2] = value5[value9 + 2] + value11 * dynamicsObject1[2];
              dynamicsHelper5(thighs[index20]);
              const value12 = dynamicsObject5[4];
              const value13 = sunk[(index19 * value4 + index16) * 2 + index20];
              if (!(value12 - value13 <= index18 * value11)) {
                dynamicsObject5[0] = value5[value9];
                dynamicsObject5[1] = value5[value9 + 1];
                dynamicsObject5[2] = value5[value9 + 2];
                dynamicsHelper5(thighs[index20]);
                index18 = Math.max(index18, (value12 - Math.max(value13, dynamicsObject5[3])) / value11);
              }
            }
          }
          result2 += index18 / (1.2 * value8[value10 + 3]);
        }
      }
      want[index16] = Math.min(result2, dynamicsLimit1);
    }
    for (let index21 = 0, index22 = 1; index21 < 3 && index22; index21++) {
      index22 = 0;
      for (let index23 = closed ? 0 : 1; index23 < value4; index23++) {
        const value14 = index23 ? index23 - 1 : value4 - 1;
        const value15 = index23 * 3;
        const value16 = value14 * 3;
        value8[index23 * 8 + 7] = want[index23];
        value8[value14 * 8 + 7] = want[value14];
        dynamicsHelper4(x, index23);
        let result3 = value5[value15] + dynamicsObject1[0];
        let result4 = value5[value15 + 1] + dynamicsObject1[1];
        let result5 = value5[value15 + 2] + dynamicsObject1[2];
        dynamicsHelper4(x, value14);
        result3 = (result3 + value5[value16] + dynamicsObject1[0]) / 2;
        result4 = (result4 + value5[value16 + 1] + dynamicsObject1[1]) / 2;
        result5 = (result5 + value5[value16 + 2] + dynamicsObject1[2]) / 2;
        for (let index24 = 0; index24 < thighs.length; index24++) {
          dynamicsObject5[0] = result3;
          dynamicsObject5[1] = result4;
          dynamicsObject5[2] = result5;
          dynamicsHelper5(thighs[index24]);
          const value17 = sunk[(dynamicsTable1.length * value4 + index23) * 2 + index24];
          let result6 = dynamicsObject5[4] - value17;
          if (!(result6 <= .001)) {
            for (let index25 = 0; index25 < 3; index25++) {
              dynamicsObject5[index25] = (value5[value15 + index25] + value5[value16 + index25]) / 2;
            }
            dynamicsHelper5(thighs[index24]);
            result6 = Math.min(result6, result6 + value17 - dynamicsObject5[3]);
            if (!(result6 <= .001)) {
              index22 = 1;
              if (flare[index23] > 0) {
                want[index23] = Math.min(dynamicsLimit1, want[index23] + result6 / (1.2 * value8[index23 * 8 + 3]));
              }
              if (flare[value14] > 0) {
                want[value14] = Math.min(dynamicsLimit1, want[value14] + result6 / (1.2 * value8[value14 * 8 + 3]));
              }
            }
          }
        }
      }
    }
    for (let index26 = 0; index26 < value4; index26++) {
      const value18 = index26 * 3;
      const value19 = index26 * 8;
      const value20 = value8[value19 + 7] = lift[index26] = z ? want[index26] : proportionsHelper3(want[index26], lift[index26] - dynamicsLimit3 * y, lift[index26] + dynamicsLimit2 * y);
      const sine = Math.sin(value20);
      const cosine = Math.cos(value20);
      if (!(value20 < 1e-4)) {
        dynamicsHelper4(x, index26);
        for (let index27 = 0; index27 < 3; index27++) {
          value6[value18 + index27] = value5[value18 + index27] + dynamicsObject1[index27];
          value7[value18 + index27] = cosine * value8[value19 + 4 + index27] - sine * value8[value19 + index27];
        }
      }
    }
  }
  flap(x, y, z, w) {
    const {
      n: value4,
      closed,
      o: value5,
      P: value6,
      P0: p0,
      T: value7,
      T0: t0,
      A: value8,
      N: value9,
      x: value10,
      v: value11,
      d: value12,
      open,
      give
    } = x;
    const {
      wind
    } = this;
    const value13 = Math.exp(-value5.damp * z);
    const value14 = this.time * 21;
    for (let index16 = closed ? 0 : 1; index16 < value4; index16++) {
      const value15 = index16 * 3;
      const value16 = (index16 ? index16 - 1 : value4 - 1) * 3;
      const value17 = value7[value15] - value7[value16];
      const value18 = value7[value15 + 1] - value7[value16 + 1];
      const value19 = value7[value15 + 2] - value7[value16 + 2];
      const value20 = value10[value15] - value10[value16];
      const value21 = value10[value15 + 1] - value10[value16 + 1];
      const value22 = value10[value15 + 2] - value10[value16 + 2];
      const value23 = (value17 * value17 + value18 * value18 + value19 * value19) * value5.wide * value5.wide;
      const value24 = value20 * value20 + value21 * value21 + value22 * value22;
      if (value24 <= value23) {
        continue;
      }
      const value25 = .5 * (1 - Math.sqrt(value23 / value24));
      const ratio = Math.max(0, ((value11[value15] - value11[value16]) * value20 + (value11[value15 + 1] - value11[value16 + 1]) * value21 + (value11[value15 + 2] - value11[value16 + 2]) * value22) / value24) / 2;
      value10[value15] -= value25 * value20;
      value10[value15 + 1] -= value25 * value21;
      value10[value15 + 2] -= value25 * value22;
      value10[value16] += value25 * value20;
      value10[value16 + 1] += value25 * value21;
      value10[value16 + 2] += value25 * value22;
      value11[value15] -= ratio * value20;
      value11[value15 + 1] -= ratio * value21;
      value11[value15 + 2] -= ratio * value22;
      value11[value16] += ratio * value20;
      value11[value16 + 1] += ratio * value21;
      value11[value16 + 2] += ratio * value22;
    }
    for (let index17 = 0; index17 < value4 * 3; index17++) {
      value12[index17] = value10[index17] - t0[index17] - (value7[index17] - t0[index17]) * (y - z * w);
    }
    for (let index18 = closed ? 0 : 1; index18 < value4; index18++) {
      const value26 = index18 * 3;
      const value27 = (index18 ? index18 - 1 : value4 - 1) * 3;
      const value28 = value9[value26] + value9[value27];
      const value29 = value9[value26 + 1] + value9[value27 + 1];
      const value30 = value9[value26 + 2] + value9[value27 + 2];
      const ratio2 = 1 / (value28 * value28 + value29 * value29 + value30 * value30 || 1);
      const value31 = ((value12[value26] + value12[value27]) * value28 + (value12[value26 + 1] + value12[value27 + 1]) * value29 + (value12[value26 + 2] + value12[value27 + 2]) * value30) * .5 + Math.min(give[index18], give[index18 ? index18 - 1 : value4 - 1]) / Math.sqrt(ratio2);
      if (value31 >= 0) {
        continue;
      }
      const value32 = value31 * ratio2;
      const minValue = Math.min(0, ((value11[value26] + value11[value27] - (value7[value26] - t0[value26] + value7[value27] - t0[value27]) * w) * value28 + (value11[value26 + 1] + value11[value27 + 1] - (value7[value26 + 1] - t0[value26 + 1] + value7[value27 + 1] - t0[value27 + 1]) * w) * value29 + (value11[value26 + 2] + value11[value27 + 2] - (value7[value26 + 2] - t0[value26 + 2] + value7[value27 + 2] - t0[value27 + 2]) * w) * value30) * .5 * ratio2);
      for (let index19 = value26; index19 >= 0; index19 = index19 === value26 ? value27 : -1) {
        value10[index19] -= value32 * value28;
        value10[index19 + 1] -= value32 * value29;
        value10[index19 + 2] -= value32 * value30;
        value12[index19] -= value32 * value28;
        value12[index19 + 1] -= value32 * value29;
        value12[index19 + 2] -= value32 * value30;
        value11[index19] -= minValue * value28;
        value11[index19 + 1] -= minValue * value29;
        value11[index19 + 2] -= minValue * value30;
      }
    }
    let sine = Math.sin(value14);
    let cosine = Math.cos(value14);
    let sine2 = Math.sin(value14 * .61);
    let cosine2 = Math.cos(value14 * .61);
    for (let index20 = 0; index20 < value4; index20++) {
      const value33 = sine + .6 * sine2;
      const value34 = sine * dynamicsResult1[0] + cosine * dynamicsResult1[1];
      const value35 = sine2 * dynamicsResult1[2] + cosine2 * dynamicsResult1[3];
      cosine = cosine * dynamicsResult1[0] - sine * dynamicsResult1[1];
      cosine2 = cosine2 * dynamicsResult1[2] - sine2 * dynamicsResult1[3];
      sine = value34;
      sine2 = value35;
      const value36 = index20 * 3;
      const value37 = (index20 ? index20 - 1 : closed ? value4 - 1 : 1) * 3;
      const value38 = (index20 + 1 < value4 ? index20 + 1 : closed ? 0 : value4 - 2) * 3;
      const value39 = value9[value36];
      const value40 = value9[value36 + 1];
      const value41 = value9[value36 + 2];
      const value42 = (value7[value36] - t0[value36]) * w;
      const value43 = (value7[value36 + 1] - t0[value36 + 1]) * w;
      const value44 = (value7[value36 + 2] - t0[value36 + 2]) * w;
      const value45 = p0[value36] + (value6[value36] - p0[value36]) * y;
      const value46 = p0[value36 + 1] + (value6[value36 + 1] - p0[value36 + 1]) * y;
      const value47 = p0[value36 + 2] + (value6[value36 + 2] - p0[value36 + 2]) * y;
      const value48 = t0[value36] + (value7[value36] - t0[value36]) * y - value45;
      const value49 = t0[value36 + 1] + (value7[value36 + 1] - t0[value36 + 1]) * y - value46;
      const value50 = t0[value36 + 2] + (value7[value36 + 2] - t0[value36 + 2]) * y - value47;
      const value51 = Math.sqrt(value48 * value48 + value49 * value49 + value50 * value50) || .001;
      let result2 = value11[value36] - wind[0];
      let result3 = value11[value36 + 1] - wind[1];
      let result4 = value11[value36 + 2] - wind[2];
      const magnitude = Math.sqrt(result2 * result2 + result3 * result3 + result4 * result4);
      const value52 = result2 * value39 + result3 * value40 + result4 * value41;
      const ratio3 = (result2 * value48 + result3 * value49 + result4 * value50) / value51;
      const value53 = -value5.air * magnitude * value52 * (value52 > 0 ? 1 : .62) + .3 * value5.air * Math.min(80, magnitude * magnitude) * value33 + (ratio3 > 0 ? value5.puff * ratio3 * ratio3 : 0);
      const value54 = .2 * value5.air * magnitude;
      result2 -= value52 * value39;
      result3 -= value52 * value40;
      result4 -= value52 * value41;
      let result5 = value42 + (value11[value36] - value42) * value13 + z * (value5.stiff * (value8[value36] - value12[value36]) + value5.hold * ((value12[value37] + value12[value38]) / 2 - value12[value36]) + value53 * value39 - value54 * result2);
      let result6 = value43 + (value11[value36 + 1] - value43) * value13 + z * (value5.stiff * (value8[value36 + 1] - value12[value36 + 1]) + value5.hold * ((value12[value37 + 1] + value12[value38 + 1]) / 2 - value12[value36 + 1]) + value53 * value40 - value54 * result3 - accessoriesLimit3);
      let result7 = value44 + (value11[value36 + 2] - value44) * value13 + z * (value5.stiff * (value8[value36 + 2] - value12[value36 + 2]) + value5.hold * ((value12[value37 + 2] + value12[value38 + 2]) / 2 - value12[value36 + 2]) + value53 * value41 - value54 * result4);
      let result8 = value10[value36] + result5 * z - value45;
      let result9 = value10[value36 + 1] + result6 * z - value46;
      let result10 = value10[value36 + 2] + result7 * z - value47;
      result5 -= value42;
      result6 -= value43;
      result7 -= value44;
      const ratio4 = (value40 * value50 - value41 * value49) / value51;
      const ratio5 = (value41 * value48 - value39 * value50) / value51;
      const ratio6 = (value39 * value49 - value40 * value48) / value51;
      const value55 = (result8 - value48) * ratio4 + (result9 - value49) * ratio5 + (result10 - value50) * ratio6;
      const value56 = value5.twist * value51;
      const value57 = (result8 - value48) * value39 + (result9 - value49) * value40 + (result10 - value50) * value41 + give[index20] - .12 * Math.min(value56, Math.abs(value55));
      if (value57 < 0) {
        result8 -= value57 * value39;
        result9 -= value57 * value40;
        result10 -= value57 * value41;
        const value58 = result5 * value39 + result6 * value40 + result7 * value41;
        if (value58 < 0) {
          const value59 = (1 + value5.slap) * value58;
          result5 -= value59 * value39;
          result6 -= value59 * value40;
          result7 -= value59 * value41;
        }
      }
      if (value55 > value56 || value55 < -value56) {
        const value60 = value55 - (value55 > 0 ? value56 : -value56);
        const value61 = result5 * ratio4 + result6 * ratio5 + result7 * ratio6;
        result8 -= value60 * ratio4;
        result9 -= value60 * ratio5;
        result10 -= value60 * ratio6;
        if (value61 * value55 > 0) {
          result5 -= value61 * ratio4;
          result6 -= value61 * ratio5;
          result7 -= value61 * ratio6;
        }
      }
      let result11 = Math.sqrt(result8 * result8 + result9 * result9 + result10 * result10) || .001;
      const ratio7 = (result8 * value48 + result9 * value49 + result10 * value50) / (result11 * value51);
      const value62 = open[index20 * 2];
      if (ratio7 < value62) {
        let result12 = result8 / result11 - value48 / value51 * ratio7;
        let result13 = result9 / result11 - value49 / value51 * ratio7;
        let result14 = result10 / result11 - value50 / value51 * ratio7;
        const ratio8 = 1 / (Math.sqrt(result12 * result12 + result13 * result13 + result14 * result14) || 1);
        const value63 = open[index20 * 2 + 1];
        result12 *= ratio8;
        result13 *= ratio8;
        result14 *= ratio8;
        result8 = result11 * (value48 / value51 * value62 + result12 * value63);
        result9 = result11 * (value49 / value51 * value62 + result13 * value63);
        result10 = result11 * (value50 / value51 * value62 + result14 * value63);
        const value64 = result5 * result12 + result6 * result13 + result7 * result14;
        if (value64 > 0) {
          result5 -= value64 * result12;
          result6 -= value64 * result13;
          result7 -= value64 * result14;
        }
      }
      const value65 = value51 * 1.015;
      const value66 = value51 * value5.bunch;
      if (result11 > value65 || result11 < value66) {
        const value67 = result11 > value65 ? value65 : value66;
        const ratio9 = (result5 * result8 + result6 * result9 + result7 * result10) / result11;
        result8 *= value67 / result11;
        result9 *= value67 / result11;
        result10 *= value67 / result11;
        if (ratio9 > 0 == result11 > value65) {
          result5 -= ratio9 * result8 / value67;
          result6 -= ratio9 * result9 / value67;
          result7 -= ratio9 * result10 / value67;
        }
        result11 = value67;
      }
      value10[value36] = value45 + result8;
      value10[value36 + 1] = value46 + result9;
      value10[value36 + 2] = value47 + result10;
      value11[value36] = value42 + result5;
      value11[value36 + 1] = value43 + result6;
      value11[value36 + 2] = value44 + result7;
    }
  }
  fold(value4) {
    const {
      n: value42,
      bones,
      up,
      W: value43,
      root,
      tip,
      P: value44,
      B: value45,
      N: value46,
      x: value47
    } = value4;
    const elements = this.home.elements;
    for (let index16 = 0; index16 < value42; index16++) {
      const value5 = index16 * 3;
      const value6 = index16 * 12;
      const value7 = root[value5];
      const value8 = root[value5 + 1];
      const value9 = root[value5 + 2];
      const value10 = tip[value5] - value7;
      const value11 = tip[value5 + 1] - value8;
      const value12 = tip[value5 + 2] - value9;
      let result2 = value45[value6] * value7 + value45[value6 + 1] * value8 + value45[value6 + 2] * value9 + value45[value6 + 3];
      let result3 = value45[value6 + 4] * value7 + value45[value6 + 5] * value8 + value45[value6 + 6] * value9 + value45[value6 + 7];
      let result4 = value45[value6 + 8] * value7 + value45[value6 + 9] * value8 + value45[value6 + 10] * value9 + value45[value6 + 11];
      const minValue = Math.min(0, (result2 - value44[value5]) * value46[value5] + (result3 - value44[value5 + 1]) * value46[value5 + 1] + (result4 - value44[value5 + 2]) * value46[value5 + 2]);
      result2 -= minValue * value46[value5];
      result3 -= minValue * value46[value5 + 1];
      result4 -= minValue * value46[value5 + 2];
      if (up) {
        result2 = value44[value5];
        result3 = value44[value5 + 1];
        result4 = value44[value5 + 2];
      }
      let result5 = value45[value6] * value10 + value45[value6 + 1] * value11 + value45[value6 + 2] * value12;
      let result6 = value45[value6 + 4] * value10 + value45[value6 + 5] * value11 + value45[value6 + 6] * value12;
      let result7 = value45[value6 + 8] * value10 + value45[value6 + 9] * value11 + value45[value6 + 10] * value12;
      let result8 = value47[value5] - result2;
      let result9 = value47[value5 + 1] - result3;
      let result10 = value47[value5 + 2] - result4;
      const value13 = Math.sqrt(result5 * result5 + result6 * result6 + result7 * result7) || .001;
      const value14 = Math.sqrt(result8 * result8 + result9 * result9 + result10 * result10) || .001;
      const value15 = value14 / value13 - 1;
      result5 /= value13;
      result6 /= value13;
      result7 /= value13;
      result8 /= value14;
      result9 /= value14;
      result10 /= value14;
      const value16 = result5 * result8 + result6 * result9 + result7 * result10;
      const value17 = result6 * result10 - result7 * result9;
      const value18 = result7 * result8 - result5 * result10;
      const value19 = result5 * result9 - result6 * result8;
      const ratio = 1 / Math.max(.05, 1 + value16);
      value43[index16 * 4] = value17;
      value43[index16 * 4 + 1] = value18;
      value43[index16 * 4 + 2] = value19;
      value43[index16 * 4 + 3] = value16;
      const value20 = value16 + value17 * value17 * ratio + value15 * result8 * result5;
      const value21 = value17 * value18 * ratio - value19 + value15 * result8 * result6;
      const value22 = value17 * value19 * ratio + value18 + value15 * result8 * result7;
      const value23 = value17 * value18 * ratio + value19 + value15 * result9 * result5;
      const value24 = value16 + value18 * value18 * ratio + value15 * result9 * result6;
      const value25 = value18 * value19 * ratio - value17 + value15 * result9 * result7;
      const value26 = value17 * value19 * ratio - value18 + value15 * result10 * result5;
      const value27 = value18 * value19 * ratio + value17 + value15 * result10 * result6;
      const value28 = value16 + value19 * value19 * ratio + value15 * result10 * result7;
      const elements2 = bones[index16].matrix.elements;
      let result22 = result2;
      let result32 = result3;
      let result42 = result4;
      for (let index17 = 0; index17 < 3; index17++) {
        const value29 = value45[value6 + index17];
        const value30 = value45[value6 + 4 + index17];
        const value31 = value45[value6 + 8 + index17];
        const value32 = value20 * value29 + value21 * value30 + value22 * value31;
        const value33 = value23 * value29 + value24 * value30 + value25 * value31;
        const value34 = value26 * value29 + value27 * value30 + value28 * value31;
        const value35 = root[value5 + index17];
        elements2[index17 * 4] = elements[0] * value32 + elements[4] * value33 + elements[8] * value34;
        elements2[index17 * 4 + 1] = elements[1] * value32 + elements[5] * value33 + elements[9] * value34;
        elements2[index17 * 4 + 2] = elements[2] * value32 + elements[6] * value33 + elements[10] * value34;
        result22 -= value32 * value35;
        result32 -= value33 * value35;
        result42 -= value34 * value35;
      }
      elements2[12] = elements[0] * result22 + elements[4] * result32 + elements[8] * result42 + elements[12];
      elements2[13] = elements[1] * result22 + elements[5] * result32 + elements[9] * result42 + elements[13];
      elements2[14] = elements[2] * result22 + elements[6] * result32 + elements[10] * result42 + elements[14];
    }
  }
  hang(x, y, z, w) {
    const {
      go
    } = this;
    const {
      p: value4,
      v: value5,
      last,
      len,
      rest,
      foot
    } = x;
    const length = x.bones.length;
    const elements = x.anchor.matrixWorld.elements;
    accessoriesObject7.setFromRotationMatrix(x.anchor.matrixWorld);
    const value6 = elements[0] * foot.x + elements[4] * foot.y + elements[8] * foot.z + elements[12];
    const value7 = elements[1] * foot.x + elements[5] * foot.y + elements[9] * foot.z + elements[13];
    const value8 = elements[2] * foot.x + elements[6] * foot.y + elements[10] * foot.z + elements[14];
    const {
      x: accessoriesObject72,
      y: accessoriesObject73,
      z: accessoriesObject74,
      w: accessoriesObject75
    } = accessoriesObject7;
    const value9 = value6 - last[0];
    const value10 = value7 - last[1];
    const value11 = value8 - last[2];
    const value12 = accessoriesLimit4 * y + .02;
    const value13 = w || value9 * value9 + value10 * value10 + value11 * value11 > value12 * value12;
    if (this.cold) {
      let value62 = value6;
      let value72 = value7;
      let value82 = value8;
      for (let index16 = 0, index17 = 0; index17 < length; index17++, index16 += 3) {
        dynamicsHelper1(accessoriesObject72, accessoriesObject73, accessoriesObject74, accessoriesObject75, rest[index16], rest[index16 + 1], rest[index16 + 2]);
        value62 += dynamicsObject1[0] * len[index17];
        value72 += dynamicsObject1[1] * len[index17];
        value82 += dynamicsObject1[2] * len[index17];
        value4[index16] = value62;
        value4[index16 + 1] = value72;
        value4[index16 + 2] = value82;
        value5[index16] = value5[index16 + 1] = value5[index16 + 2] = 0;
      }
      for (let index18 = 0; index18 < accessoriesLimit5; index18++) {
        go[0] = 1 / 60;
        go[1] = value6;
        go[2] = value7;
        go[3] = value8;
        go[4] = accessoriesObject72;
        go[5] = accessoriesObject73;
        go[6] = accessoriesObject74;
        go[7] = accessoriesObject75;
        go.fill(0, 8);
        this.swing(x);
      }
    } else if (value13 || y <= 0) {
      const value14 = last[3];
      const value15 = last[4];
      const value16 = last[5];
      const value17 = last[6];
      const value18 = accessoriesObject75 * -value14 + accessoriesObject72 * value17 + accessoriesObject73 * -value16 - accessoriesObject74 * -value15;
      const value19 = accessoriesObject75 * -value15 - accessoriesObject72 * -value16 + accessoriesObject73 * value17 + accessoriesObject74 * -value14;
      const value20 = accessoriesObject75 * -value16 + accessoriesObject72 * -value15 - accessoriesObject73 * -value14 + accessoriesObject74 * value17;
      const value21 = accessoriesObject75 * value17 + accessoriesObject72 * value14 + accessoriesObject73 * value15 + accessoriesObject74 * value16;
      for (let index19 = 0; index19 < length * 3; index19 += 3) {
        dynamicsHelper1(value18, value19, value20, value21, value4[index19] - last[0], value4[index19 + 1] - last[1], value4[index19 + 2] - last[2]);
        value4[index19] = value6 + dynamicsObject1[0];
        value4[index19 + 1] = value7 + dynamicsObject1[1];
        value4[index19 + 2] = value8 + dynamicsObject1[2];
        if (value13) {
          value5[index19] = value5[index19 + 1] = value5[index19 + 2] = 0;
        }
      }
    } else {
      const ratio = y / z;
      const value22 = accessoriesObject72 * last[3] + accessoriesObject73 * last[4] + accessoriesObject74 * last[5] + accessoriesObject75 * last[6] < 0 ? -1 : 1;
      for (let index20 = 1; index20 <= z; index20++) {
        const value23 = 1 - index20 / z;
        let accessoriesObject722 = accessoriesObject72;
        let accessoriesObject732 = accessoriesObject73;
        let accessoriesObject742 = accessoriesObject74;
        let accessoriesObject752 = accessoriesObject75;
        if (value23 > 0) {
          accessoriesObject722 += (last[3] * value22 - accessoriesObject72) * value23;
          accessoriesObject732 += (last[4] * value22 - accessoriesObject73) * value23;
          accessoriesObject742 += (last[5] * value22 - accessoriesObject74) * value23;
          accessoriesObject752 += (last[6] * value22 - accessoriesObject75) * value23;
          const ratio2 = 1 / Math.sqrt(accessoriesObject722 * accessoriesObject722 + accessoriesObject732 * accessoriesObject732 + accessoriesObject742 * accessoriesObject742 + accessoriesObject752 * accessoriesObject752);
          accessoriesObject722 *= ratio2;
          accessoriesObject732 *= ratio2;
          accessoriesObject742 *= ratio2;
          accessoriesObject752 *= ratio2;
        }
        go[0] = ratio;
        go[1] = value6 - value9 * value23;
        go[2] = value7 - value10 * value23;
        go[3] = value8 - value11 * value23;
        go[4] = accessoriesObject722;
        go[5] = accessoriesObject732;
        go[6] = accessoriesObject742;
        go[7] = accessoriesObject752;
        go[8] = value9 / y;
        go[9] = value10 / y;
        go[10] = value11 / y;
        go[11] = value9 * value23;
        go[12] = value10 * value23;
        go[13] = value11 * value23;
        this.swing(x);
      }
    }
    last[0] = value6;
    last[1] = value7;
    last[2] = value8;
    last[3] = accessoriesObject72;
    last[4] = accessoriesObject73;
    last[5] = accessoriesObject74;
    last[6] = accessoriesObject75;
  }
  swing(value4) {
    const {
      p: value42,
      v: value43,
      rest,
      aim,
      len,
      lim,
      o: value44,
      room,
      lap,
      lie,
      front,
      wall,
      wave,
      bones
    } = value4;
    const {
      world,
      pt,
      wind,
      go,
      flat
    } = this;
    const value5 = go[0];
    const ratio = 1 / value5;
    const value6 = go[8];
    const value7 = go[9];
    const value8 = go[10];
    const value9 = go[11];
    const value10 = go[12];
    const value11 = go[13];
    let result2 = go[1];
    let result3 = go[2];
    let result4 = go[3];
    let result5 = go[4];
    let result6 = go[5];
    let result7 = go[6];
    let result8 = go[7];
    const value12 = Math.exp(-value44.air * value5);
    const value13 = Math.exp(-value44.drag * value5);
    const value14 = accessoriesLimit3 * value44.gravity * value5;
    const value15 = Math.pow(.5, value5 * 60);
    const value16 = 1 - Math.exp(-100 * value5);
    let result9 = 0;
    let result10 = 0;
    let result11 = 0;
    let result12 = 0;
    let result13 = 0;
    let result14 = 0;
    let result15 = result2 - value6 * value5;
    let result16 = result3 - value7 * value5;
    let result17 = result4 - value8 * value5;
    if (wall) {
      dynamicsHelper1(result5, result6, result7, result8, wall[0], wall[1], wall[2]);
      result9 = dynamicsObject1[0];
      result10 = dynamicsObject1[1];
      result11 = dynamicsObject1[2];
    }
    if (wave) {
      dynamicsHelper1(result5, result6, result7, result8, wave[0], wave[1], wave[2]);
      result12 = dynamicsObject1[0];
      result13 = dynamicsObject1[1];
      result14 = dynamicsObject1[2];
    }
    for (let index16 = 0, index17 = 0; index16 < bones.length; index16++, index17 += 3) {
      const value17 = len[index16];
      const value18 = (index16 ? value44.stiff : value44.stiff * value44.root) * value5;
      const value19 = lim[index16 * 2];
      const value20 = lim[index16 * 2 + 1];
      const value21 = value42[index17];
      const value22 = value42[index17 + 1];
      const value23 = value42[index17 + 2];
      const value24 = rest[index17];
      const value25 = rest[index17 + 1];
      const value26 = rest[index17 + 2];
      dynamicsHelper1(result5, result6, result7, result8, aim[index17], aim[index17 + 1], aim[index17 + 2]);
      let result18 = value6 + (wind[0] + (value43[index17] - wind[0]) * value12 - value6) * value13 + value18 * (result15 + dynamicsObject1[0] - value21);
      let result19 = value7 + (wind[1] + (value43[index17 + 1] - wind[1]) * value12 - value7) * value13 + value18 * (result16 + dynamicsObject1[1] - value22) - value14;
      let result20 = value8 + (wind[2] + (value43[index17 + 2] - wind[2]) * value12 - value8) * value13 + value18 * (result17 + dynamicsObject1[2] - value23);
      if (value44.firm) {
        const value27 = dynamicsObject1[1] - value14 / value18;
        const ratio2 = value17 / Math.sqrt(dynamicsObject1[0] * dynamicsObject1[0] + value27 * value27 + dynamicsObject1[2] * dynamicsObject1[2]);
        const value28 = result15 + dynamicsObject1[0] * ratio2 - value21;
        const value29 = result16 + value27 * ratio2 - value22;
        const value30 = result17 + dynamicsObject1[2] * ratio2 - value23;
        const ratio3 = value44.firm * value18 * (value28 * value28 + value29 * value29 + value30 * value30) / (value17 * value17);
        result18 += ratio3 * value28;
        result19 += ratio3 * value29;
        result20 += ratio3 * value30;
      }
      if (wave) {
        const value31 = value43[index17] - wind[0];
        const value32 = value43[index17 + 1] - wind[1];
        const value33 = value43[index17 + 2] - wind[2];
        const value34 = .6 * value5 * Math.min(70, value31 * value31 + value32 * value32 + value33 * value33) * Math.sin(this.time * 17 - index16 * 2);
        result18 += value34 * result12;
        result19 += value34 * result13;
        result20 += value34 * result14;
      }
      dynamicsHelper1(result5, result6, result7, result8, value24, value25, value26);
      const value35 = dynamicsObject1[0];
      const value36 = dynamicsObject1[1];
      const value37 = dynamicsObject1[2];
      let result21 = value21 + value5 * result18;
      let result22 = value22 + value5 * result19;
      let result23 = value23 + value5 * result20;
      let result24 = result21 - result2;
      let result25 = result22 - result3;
      let result26 = result23 - result4;
      let magnitude = Math.sqrt(result24 * result24 + result25 * result25 + result26 * result26);
      if (magnitude < 1e-6) {
        result24 = value35;
        result25 = value36;
        result26 = value37;
        magnitude = 1;
      }
      magnitude = value17 / magnitude;
      const value38 = result21 = result2 + result24 * magnitude;
      const value39 = result22 = result3 + result25 * magnitude;
      const value40 = result23 = result4 + result26 * magnitude;
      let enabled2 = false;
      result21 += value9;
      result22 += value10;
      result23 += value11;
      result2 += value9;
      result3 += value10;
      result4 += value11;
      if (!value44.free) {
        for (let index18 = 0; index18 < world.length; index18 += 4) {
          const value41 = result21 - world[index18];
          const value45 = result22 - world[index18 + 1];
          const value46 = result23 - world[index18 + 2];
          const value47 = world[index18 + 3] + value44.radius;
          const value48 = value41 * value41 + value45 * value45 + value46 * value46;
          if (value48 < value47 * value47 && value48 > 1e-9) {
            const ratio4 = value47 / Math.sqrt(value48);
            result21 = world[index18] + value41 * ratio4;
            result22 = world[index18 + 1] + value45 * ratio4;
            result23 = world[index18 + 2] + value46 * ratio4;
          }
        }
      }
      if (room) {
        pt[0] = (result21 + result2) / 2;
        pt[1] = (result22 + result3) / 2;
        pt[2] = (result23 + result4) / 2;
        pt[3] = room[index16 * 2];
        pt[4] = .03;
        pt[5] = 2 * value5;
        if (this.clear()) {
          result21 += (pt[0] * 2 - result2 - result21) * value16;
          result22 += (pt[1] * 2 - result3 - result22) * value16;
          result23 += (pt[2] * 2 - result4 - result23) * value16;
        }
        pt[0] = result21;
        pt[1] = result22;
        pt[2] = result23;
        pt[3] = room[index16 * 2 + 1];
        pt[4] = 1;
        if (this.clear()) {
          result21 += (pt[0] - result21) * value16;
          result22 += (pt[1] - result22) * value16;
          result23 += (pt[2] - result23) * value16;
          enabled2 = true;
        }
      }
      if (lap) {
        for (let index19 = 0; index19 < this.thighs.length && index19 < 2; index19++) {
          dynamicsObject2[0] = result21;
          dynamicsObject2[1] = result22;
          dynamicsObject2[2] = result23;
          dynamicsObject3[0] = result9;
          dynamicsObject3[1] = result10;
          dynamicsObject3[2] = result11;
          dynamicsObject4[0] = result2 - result21;
          dynamicsObject4[1] = result3 - result22;
          dynamicsObject4[2] = result4 - result23;
          dynamicsHelper6(this.thighs[index19]);
          const value49 = dynamicsObject1[3] + value44.radius - lap[index16 * 2 + index19];
          if (value49 > 0 && value49 < .3) {
            dynamicsHelper7(this.thighs[index19], value49);
            const ratio5 = Math.min(value49 * value16 * proportionsHelper6(.3, .2, value49), (.4 + 1.2 * this.thighs[index19].a[10]) * value5) / Math.max(value49, Math.sqrt(dynamicsObject1[0] * dynamicsObject1[0] + dynamicsObject1[1] * dynamicsObject1[1] + dynamicsObject1[2] * dynamicsObject1[2]));
            result21 += dynamicsObject1[0] * ratio5;
            result22 += dynamicsObject1[1] * ratio5;
            result23 += dynamicsObject1[2] * ratio5;
            enabled2 = true;
          }
        }
      }
      if (lie && front) {
        const value50 = result21 * flat[0] + result22 * flat[1] + result23 * flat[2] - flat[3] - value44.radius - lie[index16];
        if (value50 < 0) {
          result21 -= flat[0] * value50;
          result22 -= flat[1] * value50;
          result23 -= flat[2] * value50;
        }
      }
      result21 -= value9;
      result22 -= value10;
      result23 -= value11;
      result2 -= value9;
      result3 -= value10;
      result4 -= value11;
      if (wall) {
        const value51 = (result21 - result2 - value35 * value17) * result9 + (result22 - result3 - value36 * value17) * result10 + (result23 - result4 - value37 * value17) * result11 + value44.slack * value17;
        if (value51 < 0) {
          result21 -= result9 * value51;
          result22 -= result10 * value51;
          result23 -= result11 * value51;
        }
      }
      result24 = result21 - result2;
      result25 = result22 - result3;
      result26 = result23 - result4;
      magnitude = Math.sqrt(result24 * result24 + result25 * result25 + result26 * result26);
      if (magnitude < 1e-6) {
        result24 = value35;
        result25 = value36;
        result26 = value37;
        magnitude = 1;
      }
      result24 /= magnitude;
      result25 /= magnitude;
      result26 /= magnitude;
      const value52 = result24 * value35 + result25 * value36 + result26 * value37;
      if (value52 < value19) {
        let result27 = result24 - value35 * value52;
        let result28 = result25 - value36 * value52;
        let result29 = result26 - value37 * value52;
        const magnitude2 = Math.sqrt(result27 * result27 + result28 * result28 + result29 * result29);
        if (magnitude2 > 1e-6) {
          result27 /= magnitude2;
          result28 /= magnitude2;
          result29 /= magnitude2;
          result24 = value35 * value19 + result27 * value20;
          result25 = value36 * value19 + result28 * value20;
          result26 = value37 * value19 + result29 * value20;
        } else {
          result24 = value35;
          result25 = value36;
          result26 = value37;
        }
      }
      result21 = result2 + result24 * value17;
      result22 = result3 + result25 * value17;
      result23 = result4 + result26 * value17;
      result18 = (value38 - value21) * ratio;
      result19 = (value39 - value22) * ratio;
      result20 = (value40 - value23) * ratio;
      let result30 = result21 - value38;
      let result31 = result22 - value39;
      let result32 = result23 - value40;
      const magnitude3 = Math.sqrt(result30 * result30 + result31 * result31 + result32 * result32);
      if (magnitude3 > 1e-7) {
        result30 /= magnitude3;
        result31 /= magnitude3;
        result32 /= magnitude3;
        const value53 = (result18 - value6) * result30 + (result19 - value7) * result31 + (result20 - value8) * result32;
        if (value53 < 0) {
          result18 -= value53 * result30;
          result19 -= value53 * result31;
          result20 -= value53 * result32;
        }
      }
      if (enabled2) {
        result18 = value6 + (result18 - value6) * value15;
        result19 = value7 + (result19 - value7) * value15;
        result20 = value8 + (result20 - value8) * value15;
      }
      value42[index17] = result21;
      value42[index17 + 1] = result22;
      value42[index17 + 2] = result23;
      value43[index17] = result18;
      value43[index17 + 1] = result19;
      value43[index17 + 2] = result20;
      dynamicsHelper1(-result5, -result6, -result7, result8, result24, result25, result26);
      let result33 = value25 * dynamicsObject1[2] - value26 * dynamicsObject1[1];
      let result34 = value26 * dynamicsObject1[0] - value24 * dynamicsObject1[2];
      let result35 = value24 * dynamicsObject1[1] - value25 * dynamicsObject1[0];
      let result36 = 1 + value24 * dynamicsObject1[0] + value25 * dynamicsObject1[1] + value26 * dynamicsObject1[2];
      const magnitude4 = Math.sqrt(result33 * result33 + result34 * result34 + result35 * result35 + result36 * result36);
      if (magnitude4 > 1e-6) {
        result33 /= magnitude4;
        result34 /= magnitude4;
        result35 /= magnitude4;
        result36 /= magnitude4;
      } else {
        result33 = 1;
        result34 = result35 = result36 = 0;
      }
      const elements = bones[index16].matrix.elements;
      elements[0] = 1 - 2 * (result34 * result34 + result35 * result35);
      elements[1] = 2 * (result33 * result34 + result36 * result35);
      elements[2] = 2 * (result33 * result35 - result36 * result34);
      elements[4] = 2 * (result33 * result34 - result36 * result35);
      elements[5] = 1 - 2 * (result33 * result33 + result35 * result35);
      elements[6] = 2 * (result34 * result35 + result36 * result33);
      elements[8] = 2 * (result33 * result35 + result36 * result34);
      elements[9] = 2 * (result34 * result35 - result36 * result33);
      elements[10] = 1 - 2 * (result33 * result33 + result34 * result34);
      const value54 = result8 * result33 + result5 * result36 + result6 * result35 - result7 * result34;
      const value55 = result8 * result34 - result5 * result35 + result6 * result36 + result7 * result33;
      const value56 = result8 * result35 + result5 * result34 - result6 * result33 + result7 * result36;
      result8 = result8 * result36 - result5 * result33 - result6 * result34 - result7 * result35;
      result5 = value54;
      result6 = value55;
      result7 = value56;
      result2 = result21;
      result3 = result22;
      result4 = result23;
      result15 = value21;
      result16 = value22;
      result17 = value23;
    }
  }
}
const dynamicsObject1 = new Float64Array(4);
function dynamicsHelper1(value, value2, value3, value4, value5, value6, value7) {
  const value8 = 2 * (value2 * value7 - value3 * value6);
  const value9 = 2 * (value3 * value5 - value * value7);
  const value10 = 2 * (value * value6 - value2 * value5);
  dynamicsObject1[0] = value5 + value4 * value8 + value2 * value10 - value3 * value9;
  dynamicsObject1[1] = value6 + value4 * value9 + value3 * value8 - value * value10;
  dynamicsObject1[2] = value7 + value4 * value10 + value * value9 - value2 * value8;
}
function dynamicsHelper2(x, y, z) {
  const value = y[12] - x[12];
  const value2 = y[13] - x[13];
  const value3 = y[14] - x[14];
  const value4 = Math.sqrt(value * value + value2 * value2 + value3 * value3) || 1;
  z[0] = x[12];
  z[1] = x[13];
  z[2] = x[14];
  z[3] = value / value4;
  z[4] = value2 / value4;
  z[5] = value3 / value4;
  z[6] = value4;
  z[7] = x[0];
  z[8] = x[1];
  z[9] = x[2];
}
const dynamicsResult1 = Float64Array.of(Math.cos(2.3), Math.sin(2.3), Math.cos(4), Math.sin(4));
const dynamicsObject2 = new Float64Array(3);
const dynamicsObject3 = new Float64Array(3);
const dynamicsObject4 = new Float64Array(3);
const dynamicsTable1 = [.4, .7, 1];
const dynamicsLimit1 = 2.5;
const dynamicsLimit2 = 30;
const dynamicsLimit3 = 12;
function dynamicsHelper3({
  P: value,
  T: value2,
  N: value3,
  E: value4
}, second) {
  const value5 = second * 3;
  const value6 = second * 8;
  const value7 = value2[value5] - value[value5];
  const value8 = value2[value5 + 1] - value[value5 + 1];
  const value9 = value2[value5 + 2] - value[value5 + 2];
  const maxValue = Math.max(.001, Math.sqrt(value7 * value7 + value8 * value8 + value9 * value9));
  const ratio = (value7 * value3[value5] + value8 * value3[value5 + 1] + value9 * value3[value5 + 2]) / (maxValue * maxValue);
  const value10 = value3[value5] - ratio * value7;
  const value11 = value3[value5 + 1] - ratio * value8;
  const value12 = value3[value5 + 2] - ratio * value9;
  const value13 = Math.sqrt(value10 * value10 + value11 * value11 + value12 * value12) || 1;
  value4[value6] = value7 / maxValue;
  value4[value6 + 1] = value8 / maxValue;
  value4[value6 + 2] = value9 / maxValue;
  value4[value6 + 3] = maxValue;
  value4[value6 + 4] = value10 / value13;
  value4[value6 + 5] = value11 / value13;
  value4[value6 + 6] = value12 / value13;
}
function dynamicsHelper4({
  E: value,
  o: {
    bunch: value2
  }
}, second) {
  const value3 = second * 8;
  const value4 = value[value3 + 7];
  const value5 = value[value3 + 3] * (1 - (1 - value2) * proportionsHelper6(0, .9, value4));
  const value6 = value5 * Math.cos(value4);
  const value7 = value5 * Math.sin(value4);
  dynamicsObject1[0] = value6 * value[value3] + value7 * value[value3 + 4];
  dynamicsObject1[1] = value6 * value[value3 + 1] + value7 * value[value3 + 5];
  dynamicsObject1[2] = value6 * value[value3 + 2] + value7 * value[value3 + 6];
}
const dynamicsObject5 = new Float64Array(5);
function dynamicsHelper5({
  a: value,
  r0: value2,
  r1: value3,
  wide: value4
}) {
  const value5 = dynamicsObject5[0] - value[0];
  const value6 = dynamicsObject5[1] - value[1];
  const value7 = dynamicsObject5[2] - value[2];
  const value8 = value5 * value[3] + value6 * value[4] + value7 * value[5];
  const value9 = proportionsHelper3(value8, 0, value[6]);
  const value10 = value5 - value9 * value[3];
  const value11 = value6 - value9 * value[4];
  const value12 = value7 - value9 * value[5];
  const value13 = value10 * value[7] + value11 * value[8] + value12 * value[9];
  dynamicsObject5[3] = Math.max(0, proportionsHelper5(value2, value3, value9 / value[6]) - Math.sqrt(Math.max(0, value10 * value10 + value11 * value11 + value12 * value12 - value13 * value13 * (1 - 1 / (value4 * value4)))));
  dynamicsObject5[4] = dynamicsObject5[3] * proportionsHelper6(0, .6 * value2, value8);
}
function dynamicsHelper6({
  a: value,
  r0: value2,
  r1: value3
}) {
  const value4 = value[3];
  const value5 = value[4];
  const value6 = value[5];
  const value7 = dynamicsObject3[0] * value4 + dynamicsObject3[1] * value5 + dynamicsObject3[2] * value6;
  const value8 = 1.25 * Math.max(0, value7);
  const value9 = dynamicsObject3[0] + value8 * dynamicsObject4[0];
  const value10 = dynamicsObject3[1] + value8 * dynamicsObject4[1];
  const value11 = dynamicsObject3[2] + value8 * dynamicsObject4[2];
  const value12 = value9 * value4 + value10 * value5 + value11 * value6;
  const value13 = value9 - value12 * value4;
  const value14 = value10 - value12 * value5;
  const value15 = value11 - value12 * value6;
  const magnitude = Math.sqrt(value13 * value13 + value14 * value14 + value15 * value15);
  if (magnitude < .2) {
    dynamicsObject1[3] = -1;
    return;
  }
  dynamicsObject1[0] = value13 / magnitude;
  dynamicsObject1[1] = value14 / magnitude;
  dynamicsObject1[2] = value15 / magnitude;
  const value16 = dynamicsObject2[0] - value[0];
  const value17 = dynamicsObject2[1] - value[1];
  const value18 = dynamicsObject2[2] - value[2];
  const value19 = value16 * value4 + value17 * value5 + value18 * value6;
  const value20 = value16 * dynamicsObject1[0] + value17 * dynamicsObject1[1] + value18 * dynamicsObject1[2];
  const ratio = value19 / value[6];
  const value21 = proportionsHelper5(value2, value3, proportionsHelper3(ratio, 0, 1));
  dynamicsObject1[3] = (Math.sqrt(Math.max(0, value21 * value21 - Math.max(0, value16 * value16 + value17 * value17 + value18 * value18 - value19 * value19 - value20 * value20))) - value20) * proportionsHelper6(0, .6 * value2, value19) * proportionsHelper6(1.25, 1, ratio);
}
function dynamicsHelper7({
  a: value,
  r0: value2
}, second) {
  const value3 = dynamicsObject2[0] + dynamicsObject4[0] - value[0];
  const value4 = dynamicsObject2[1] + dynamicsObject4[1] - value[1];
  const value5 = dynamicsObject2[2] + dynamicsObject4[2] - value[2];
  const value6 = value3 * value[3] + value4 * value[4] + value5 * value[5];
  const value7 = 1.6 * second / value2 * proportionsHelper6(.4, .8, dynamicsObject3[0] * value[3] + dynamicsObject3[1] * value[4] + dynamicsObject3[2] * value[5]);
  const value8 = second - value7 * (value3 * dynamicsObject1[0] + value4 * dynamicsObject1[1] + value5 * dynamicsObject1[2]);
  dynamicsObject1[0] = dynamicsObject1[0] * value8 + value7 * (value3 - value6 * value[3]);
  dynamicsObject1[1] = dynamicsObject1[1] * value8 + value7 * (value4 - value6 * value[4]);
  dynamicsObject1[2] = dynamicsObject1[2] * value8 + value7 * (value5 - value6 * value[5]);
}
function dynamicsHelper8(first, second) {
  const point = new Vector3(first[0], first[1], first[2]).transformDirection(second.clone().invert());
  return [point.x, point.y, point.z];
}
const dynamicsValue1 = Math.PI * 2;
const dynamicsHelper9 = (drawing, y, z, w) => {
  drawing.strokeStyle = "#2f8a3a";
  drawing.lineWidth = w * .17;
  drawing.lineCap = "round";
  drawing.beginPath();
  drawing.moveTo(y + w * .02, z - w * .62);
  drawing.quadraticCurveTo(y + w * .02, z - w * .95, y - w * .24, z - w * 1.1);
  drawing.stroke();
  drawing.fillStyle = "#2f8a3a";
  drawing.beginPath();
  drawing.ellipse(y + w * .02, z - w * .6, w * .4, w * .2, .06, 0, dynamicsValue1);
  drawing.fill();
  return value => {
    value.moveTo(y - w * .36, z - w * .5);
    value.bezierCurveTo(y - w * .62, z + w * .12, y - w * .22, z + w * .72, y + w * .62, z + w * 1);
    value.bezierCurveTo(y + w * .3, z + w * .6, y + w * .42, z + w * .1, y + w * .4, z - w * .48);
    value.quadraticCurveTo(y + w * .02, z - w * .34, y - w * .36, z - w * .5);
  };
};
const dynamicsHelper10 = items => items.map(item => featuresHelper17([item[0], 0, item[2]]));
const dynamicsHelper11 = (values, second = false) => {
  let result = 0;
  for (let index = 1; index < values.length; index++) {
    result += featuresHelper20(values[index], values[index - 1]);
  }
  if (second) {
    return result + featuresHelper20(values[0], values[values.length - 1]);
  }
  return result;
};
const dynamicsHelper12 = (x, y, z, w = .3) => {
  x.g.tint({
    ...y,
    v0: y.v1 - z - 1
  }, () => w);
};
function* dynamicsHelper13(value, value2, value3, value4, value5) {
  if (!value2.waist_shirt && !value2.apron && !value2.tool_belt) {
    return;
  }
  const {
    b: value6,
    g: value7
  } = value;
  const value8 = value6.h;
  const float64Array = new Float64Array(6);
  const apply = (x, y, z) => Math.max(value.trunk.r(x, y) + .0125 * value8, value3.over(x, y) + .004 * value8) + z;
  const apply2 = (x, y, z) => {
    const value10 = apply(x, y, z);
    value.trunk.ray(x, y, float64Array);
    return [float64Array[3] * value10, float64Array[1], float64Array[5] * value10 + float64Array[2]];
  };
  const apply3 = (x, y, length, w = 0) => Array.from({
    length
  }, (first, second) => {
    const value10 = second / length * dynamicsValue1;
    return apply2(x - w * (.5 + .5 * Math.cos(value10)), value10, y);
  });
  const apply4 = value10 => value.shirt({
    top: () => value10.top,
    hem: value10.hem,
    ease: (first, second) => Math.max(apply(first, second, (value10.lift ?? .003) * value8 + value10.flare * value8 * proportionsHelper6(value10.top, value10.hem(second), first)), value10.on ? value10.on(first, second) + .0068 * value8 : 0) - value.trunk.r(first, second),
    slope: .02,
    folds: value10.folds,
    open: value10.open,
    rows: 7,
    cols: 23,
    weigh: value10.weigh,
    lining: .12,
    ...(value10.at && value10.cloth && {
      hang: {
        from: value10.from ?? value10.top - .02,
        at: value10.at,
        o: value10.cloth
      }
    })
  }, value10.dens, value10.paint);
  if (value2.waist_shirt) {
    const waist_shirt = value2.waist_shirt;
    const value9 = waist_shirt.color2 ?? shadeColor(waist_shirt.color, .7);
    const top = featuresHelper61(.556);
    const callback = value6.y;
    value.dye(waist_shirt.color, 0, .25, 1, proportionsSettings2.cotton);
    apply4({
      on: value.outline(),
      top,
      hem: value10 => proportionsHelper5(featuresHelper61(.385), featuresHelper61(.425), proportionsHelper6(.5, 1.7, Math.abs((value10 % dynamicsValue1 + dynamicsValue1) % dynamicsValue1 - Math.PI))),
      flare: .004,
      dens: 520,
      folds: 1.3,
      weigh: value.w.torso(.35),
      open: (x, y, z) => z - proportionsHelper5(-.045 * value8, .022 * value8, proportionsHelper6(callback(.41), callback(.55), y)),
      paint: (x, y, z, w) => {
        dynamicsHelper17(x, y, waist_shirt.color, value9);
        const value10 = proportionsHelper24(Array.from({
          length: z.hem.length / 2
        }, (first, second) => [z.hem[second * 2], y.h - z.hem[second * 2 + 1] - .013]));
        proportionsHelper30(x, w, value10, shadeColor(value9, .6));
        x.fillStyle = featuresHelper40(.16);
        for (const item of [-.012, .012]) {
          proportionsHelper29(x, w, proportionsHelper25([[z.back + item, 0], [z.back + item * 1.4, y.h * .4], [z.back + item * 2.2, y.h]]), {
            shade: shadeColor(value9, .62)
          });
        }
      },
      at: [1.75, 2.45, 3.15, 3.85, 4.55].map(item => item - .01),
      cloth: {
        stiff: 48,
        damp: 3,
        air: .4,
        puff: .7,
        hold: 90,
        give: .006,
        flare: 1.4,
        twist: .6,
        bunch: .8,
        wide: 1.2,
        slap: .35
      }
    });
    yield;
    dynamicsHelper14(value, waist_shirt.color, value9, apply3(top - .01, 5e-4 * value8, value.n(25, 16), .05));
  }
  if (value2.apron) {
    yield;
    yield* dynamicsHelper15(value, value2.apron, value4, apply3, apply4);
  }
  if (!value2.tool_belt) {
    return;
  }
  const featuresController2 = new FeaturesController2(value7, value6.y(.3), value6.y(.6), value5);
  yield;
  yield* dynamicsHelper16(value, value2.tool_belt, apply2, apply3, featuresController2);
}
function dynamicsHelper14(x, y, z, values) {
  const {
    g: items,
    b: value,
    skel
  } = x;
  const value2 = value.h;
  const value3 = dynamicsHelper11(values, true);
  const value4 = x.n(7, 6);
  const length = values.length;
  const value5 = 14;
  const apply = value19 => 1 - .3 * proportionsHelper7(Math.min(value19, 1 - value19), 0, .035);
  const apply2 = (x2, y2, z2) => x.atlas.rect(x2, y2, 460, (drawing, second) => {
    drawing.save();
    drawing.transform(1, 0, z2, 1, 0, 0);
    drawing.translate(-second.w - second.h * z2, 0);
    dynamicsHelper17(drawing, {
      ...second,
      w: second.w * 3 + second.h * z2 * 2
    }, y, z);
    drawing.restore();
  });
  const apply3 = (first, second) => Math.cos(3 * second * dynamicsValue1 - value5 * dynamicsValue1 * first);
  x.dye(y, 0, .25, 1, proportionsSettings2.cotton);
  const value6 = featuresHelper43(items, values, dynamicsHelper10(values), value4, (x2, y2, z2) => {
    const value19 = y2 * dynamicsValue1;
    const value20 = (1 + .15 * apply3(x2, y2) + .05 * Math.cos(5 * value19 + dynamicsValue1 * 5 * x2)) * apply(x2);
    z2[0] = Math.cos(value19) * .0178 * value2 * value20;
    z2[1] = (Math.sin(value19) * .0108 + .0062) * value2 * value20;
  }, {
    closed: true,
    skin: {
      rect: apply2(.11, value3, .42),
      uv: (x2, y2, z2) => {
        z2[0] = .11 * proportionsHelper3(y2, .004, .996);
        z2[1] = value3 * proportionsHelper3(x2, .002, .998);
      }
    }
  });
  items.tint(value6, (x2, y2, z2, w) => {
    const value19 = w - value6.v0;
    const value20 = value4 + 1;
    return proportionsHelper5(.58, 1.04, proportionsHelper6(-1, .15, apply3(Math.floor(value19 / value20) / length, value19 % value20 / value4))) * proportionsHelper5(.74, 1, proportionsHelper6(-.7, .3, items.nrm[w * 3 + 1]));
  });
  items.weigh(value6, skeletonHelper1(facesValue1.hips));
  const value7 = featuresHelper21(values[0], [.003 * value2, -.002 * value2, .0105 * value2]);
  const apply4 = (x2, y2, z2) => featuresHelper21(value7, [x2 * value2, y2 * value2, z2 * value2]);
  const value8 = items.begin();
  const rect = apply2(.09, .22, .2);
  const apply5 = (value19, value20, value21, callback, callback2, callback3, value22) => featuresHelper43(items, value19, value20, value21, (x2, y2, z2) => {
    const value23 = y2 * dynamicsValue1;
    const cosine = Math.cos(value23);
    const sine = Math.sin(value23);
    const value24 = Math.sign(cosine) * Math.abs(cosine) ** .7;
    z2[0] = value24 * callback(x2) * value2;
    z2[1] = (Math.sign(sine) * Math.abs(sine) ** .6 * callback2(x2) + (sine > 0 ? 1 : .3) * callback3(x2) * Math.cos(value24 * 5.2 + x2 * 1.4) * (1 - value24 * value24 * .6)) * value2;
  }, {
    skin: {
      rect,
      uv: (x2, y2, z2) => {
        z2[0] = .045 + .044 * Math.cos(y2 * dynamicsValue1);
        z2[1] = value22 * proportionsHelper3(1 - x2, .004, .996);
      }
    }
  });
  items.map(items.sweep([apply4(-.0175, .002, -.004), apply4(-.008, .001, 0), apply4(.008, 0, 0), apply4(.0175, .001, -.004)], () => [.0148 * value2, .0118 * value2], x.n(6, 6), {
    round: true,
    up: [0, 0, 1]
  }), rect, (item3, index, item4, item5, item6) => {
    item6[0] = proportionsHelper3(.045 + index - value7[0], .002, .088);
    item6[1] = proportionsHelper3(.1 + item4 - value7[1], .002, .218);
  });
  const items2 = skeletonHelper8([apply4(-.0085, .0165, -.006), apply4(-.0062, .0168, .005), apply4(-.0015, .007, .0142), apply4(.0045, -.009, .0135), apply4(.009, -.019, .004), apply4(.0095, -.022, -.004)], x.n(5, 5));
  apply5(items2, items2.map(item3 => featuresHelper17(featuresHelper21(item3, featuresHelper21(value7, [0, 0, -.006 * value2]), -1))), x.n(6, 5), () => .0118, () => .0042, () => .0011, .09);
  items.tint(items.end(value8), (x2, y2, z2, w) => proportionsHelper5(.7, 1.03, proportionsHelper6(-.8, .3, items.nrm[w * 3 + 1] + (y2 - value7[1]) / (.03 * value2))));
  items.weigh(value8, skeletonHelper1(facesValue1.hips));
  for (const [item, item2] of [[1, .152], [-1, .128]]) {
    const value9 = x.n(7, 5);
    const value10 = x.n(5, 4);
    const value11 = featuresHelper41(skeletonHelper8([apply4(item * .001, .001, .001), apply4(item * .022, -item2 * .24, .0105), apply4(item * .033, -item2 * .62, .0115), apply4(item * .035, -item2, .007)], 18), value9);
    const value12 = items.begin();
    const value13 = .8;
    const value14 = apply5(value11, [[0, 0, 1]], value10 * 2, value19 => proportionsHelper5(.0062, .0205, proportionsHelper6(0, .42, value19) ** .8) * (value19 > value13 ? .94 : 1) + .0014 * proportionsHelper7(value19, value13 - .05, .05), value19 => proportionsHelper5(.0068, .0058, value19) + (value19 > value13 ? .001 : .0022 * proportionsHelper7(value19, value13 - .07, .06)), value19 => proportionsHelper5(.0034, .0012, proportionsHelper6(0, .6, value19)) * (value19 > value13 ? .15 : 1), .21);
    items.tint(value14, (x2, y2, z2, w) => {
      const ratio = Math.floor((w - value14.v0) / (value10 * 2 + 1)) / value9;
      return proportionsHelper5(.62, 1, proportionsHelper6(0, .14, ratio)) * (ratio > value13 - .04 && ratio < value13 + .02 ? .72 : 1);
    });
    dynamicsHelper12(x, value14, value10 * 2);
    x.dye(colorBrightness(y) > .6 ? shadeColor(z, .8) : "#fff4de", .2, .6, .4, proportionsSettings2.plain);
    const value15 = featuresHelper21(value11[value9], [item * -.009 * value2, .011 * value2, .0068 * value2]);
    items.sweep([value15, featuresHelper21(value15, [0, 0, .0018 * value2])], () => [.0032 * value2, .0032 * value2], x.n(5, 5), {
      up: [0, 1, 0],
      round: "end"
    });
    items.end(value12);
    const value16 = value11[value9 >> 1];
    const value17 = skel.add(`knot${item}0`, facesValue1.hips, value11[0]);
    const value18 = skel.add(`knot${item}1`, value17, value16);
    x.springs.add([value17, value18], value11[value9], {
      stiff: 85,
      drag: 4.2,
      air: .7,
      limit: 1.35,
      firm: 4,
      radius: .012,
      wall: [0, 0, 1],
      over: true,
      wave: [0, 0, 1]
    });
    items.weigh(value12, skeletonHelper2(value17, value18, (first, second) => proportionsHelper6(value16[1] + .015 * value2, value16[1] - .015 * value2, second)));
    x.dye(y, 0, .25, 1, proportionsSettings2.cotton);
  }
}
function* dynamicsHelper15(value, value2, value3, callback, callback2) {
  const {
    b: value4,
    g: value5
  } = value;
  const value6 = value4.h;
  const callback3 = value4.y;
  const value7 = value2.color2 ?? shadeColor(value2.color, .7);
  const top = featuresHelper61(.572);
  const value8 = .105 * value6;
  const shade = shadeColor(value2.color, .55);
  const matches = value2.kind === "pepper";
  value.dye(value2.color, 0, .25, 1, proportionsSettings2.denim);
  const apply = value20 => value6 * proportionsHelper5(-.013, .02, proportionsHelper6(callback3(.55), callback3(.42), value20));
  const on = value.outline();
  const callback4 = value.w.torso(1);
  const apply2 = value20 => callback2({
    on,
    top,
    hem: value21 => featuresHelper61(.404) + .03 * proportionsHelper6(.35, .85, Math.abs(Math.atan2(Math.sin(value21), Math.cos(value21)))),
    flare: .012,
    lift: value20 > 0 ? .0082 : .0052,
    dens: 620,
    folds: .7,
    open: (x, y, z) => z < 0 ? .03 : Math.max(Math.abs(x) - value8 - .012 * value6 * proportionsHelper6(callback3(.55), callback3(.44), y), apply(y) - value20 * x),
    weigh: (x, y, z, w) => callback4(value20 * Math.max(.03 * value6, value20 * x), y, z, w),
    from: featuresHelper61(.55),
    at: value20 > 0 ? [.12, .5, .88] : [-.88, -.5, -.12],
    cloth: {
      stiff: 120,
      damp: 5,
      air: .2,
      puff: .2,
      hold: 60,
      give: .004,
      flare: .32,
      twist: .3,
      bunch: .9,
      wide: 1.6,
      slap: .1
    },
    paint: (x, y, z, w) => {
      proportionsHelper1(x, y, value2.color);
      const front = z.front;
      const apply7 = value23 => proportionsHelper24(Array.from({
        length: z.hem.length / 2
      }, (first, second) => [z.hem[second * 2], y.h - z.hem[second * 2 + 1] - value23]));
      x.strokeStyle = value7;
      x.lineWidth = .022;
      for (const item7 of [apply7(.006), proportionsHelper24([[front + value20 * (value8 + .004), 0], [front + value20 * (value8 + .012 * value6 * .6), y.h]]), proportionsHelper24(Array.from({
        length: 9
      }, (first, second) => [front + value20 * apply(proportionsHelper5(callback3(.555), callback3(.405), second / 8)), y.h * second / 8]))]) {
        x.beginPath();
        item7(x);
        x.stroke();
      }
      proportionsHelper29(x, w, apply7(.02), {
        shade
      });
      for (const [item8, item9, item10] of [[-.055, .8, .011], [-.04, .84, .005], [.07, .72, .007], [.062, .9, .004]]) {
        x.fillStyle = "rgba(214,72,20,.4)";
        x.beginPath();
        x.ellipse(front + item8, y.h * item9, item10, item10 * .8, .5, 0, dynamicsValue1);
        x.fill();
      }
      if (matches && value20 > 0) {
        const value21 = front + .068;
        const value22 = y.h * .5;
        const apply8 = value23 => {
          value23.moveTo(value21 + .038, value22);
          value23.arc(value21, value22, .038, 0, dynamicsValue1);
        };
        x.fillStyle = featuresHelper40(.3);
        x.beginPath();
        x.arc(value21 + .001, value22 + .003, .039, 0, dynamicsValue1);
        x.fill();
        x.fillStyle = value7;
        x.beginPath();
        apply8(x);
        x.fill();
        proportionsHelper28(w, y, apply8, 1.2);
        x.strokeStyle = "#ffd23f";
        x.lineWidth = .0036;
        x.beginPath();
        x.arc(value21, value22, .032, 0, dynamicsValue1);
        x.stroke();
        proportionsHelper2(x, "9", value21, value22, .043, .05, {
          fill: "#fffaf0",
          tall: 1
        });
      }
    }
  });
  apply2(1);
  yield;
  const value9 = apply2(-1);
  yield;
  const float64Array = new Float64Array(3);
  const apply3 = (x, y, z) => {
    value9.at(x, y, float64Array);
    const value20 = Math.hypot(float64Array[0], float64Array[2]) || 1;
    return [float64Array[0] + float64Array[0] / value20 * z, float64Array[1], float64Array[2] + float64Array[2] / value20 * z];
  };
  const value10 = -.55;
  const value11 = -.028;
  const nv = value5.nv;
  const apply4 = (value20, value21, value22, value23, value24) => [apply3(value22, value20, value24), apply3(proportionsHelper5(value22, value23, .5), (value20 + value21) / 2, value24 + .001 * value6), apply3(value23, value21, value24 + .003 * value6)];
  if (value.detail > 0) {
    for (const [item, item2, item3] of [[.2, .27, 0], [.24, .33, .008]]) {
      value.dye(value7, .25, .7, .6, proportionsSettings2.plain);
      value5.sweep(apply4(item + value10, item2 + value10, featuresHelper61(.485 + value11), featuresHelper61(.553 + value11 + item3), .0024 * value6), value20 => [proportionsHelper5(.0014, .0022, value20) * value6, proportionsHelper5(.0014, .0022, value20) * value6], value.n(3, 4), {
        up: [0, 0, 1],
        round: true
      });
    }
    value.dye("#fffaf0", 0, .3, .7, proportionsSettings2.plain);
    const rect = value.atlas.rect(.05, .07, 700, (drawing, second) => {
      proportionsHelper1(drawing, second, "#fffaf0");
      drawing.fillStyle = "#7fb2d8";
      for (let index2 = .012; index2 < second.h; index2 += .0085) {
        drawing.fillRect(.004, index2, second.w - .008, .0012);
      }
      drawing.fillStyle = value7;
      drawing.fillRect(0, 0, second.w, .006);
      proportionsHelper2(drawing, "2X HOT", second.w * .5, .018, .0085, second.w * .8, {
        fill: "#33293d",
        tall: 1
      });
    });
    const value12 = apply3(featuresHelper61(.541 + value11), value10 - .17, .0034 * value6);
    featuresHelper43(value5, [apply3(featuresHelper61(.49 + value11), value10 - .15, .0012 * value6), value12], [featuresHelper17([value12[0], 0, value12[2]])], value.n(5, 6), (x, y, z) => {
      featuresHelper44(.0125 * value6, .001 * value6, 6)(y, z);
    }, {
      skin: {
        rect,
        uv: (x, y, z) => {
          z[0] = .025 - .0245 * Math.cos(y * dynamicsValue1);
          z[1] = .07 * proportionsHelper3(x, .02, .98);
        }
      }
    });
    value.dye("#e6262f", .45, .85, .7, proportionsSettings2.plain);
    const value13 = skeletonHelper8([apply3(featuresHelper61(.5 + value11), value10 + .02, .003 * value6), apply3(featuresHelper61(.525 + value11), value10 + .015, .004 * value6), apply3(featuresHelper61(.541 + value11), value10 + .045, .0062 * value6), apply3(featuresHelper61(.547 + value11), value10 + .085, .008 * value6)], 6);
    value5.sweep(value13, value20 => [proportionsHelper5(.0052, .0024, value20) * value6, proportionsHelper5(.0052, .0024, value20) * value6], value.n(4, 5), {
      up: [0, 0, 1],
      round: true
    });
  }
  value.dye(value2.color, 0, .25, .4, proportionsSettings2.denim);
  const nv2 = value5.nv;
  const value14 = value.patch(value9.at, [featuresHelper61(.438 + value11), featuresHelper61(.522 + value11)], [value10 - .39, value10 + .39], {
    lift: .0046 * value6,
    puff: .0066 * value6,
    rows: 4,
    cols: 7,
    weigh: value20 => value9.cling(value20),
    size: [.17, .13],
    dens: 900,
    paint: (drawing, y, z) => {
      proportionsHelper1(drawing, y, shadeColor(value2.color, .95));
      drawing.fillStyle = value7;
      drawing.fillRect(0, 0, y.w, .0135);
      proportionsHelper29(drawing, z, proportionsHelper24([[0, .0135], [y.w, .0135]]), {
        shade: shadeColor(value7, .6)
      });
      proportionsHelper30(drawing, z, proportionsHelper24([[.005, .014], [.005, y.h - .005], [y.w - .005, y.h - .005], [y.w - .005, .014]]), shadeColor(value7, .9));
      proportionsHelper29(drawing, z, proportionsHelper24([[y.w * .8, .0135], [y.w * .8, y.h]]), {
        shade
      });
      proportionsHelper30(drawing, z, proportionsHelper24([[y.w * .8 + .003, .0135], [y.w * .8 + .003, y.h]]), value7);
      const callback5 = matches ? dynamicsHelper9(drawing, y.w * .39, y.h * .58, .036) : featuresHelper56(value3.crew, y.w * .42, y.h * .56, .031);
      drawing.fillStyle = value7;
      drawing.beginPath();
      callback5(drawing);
      drawing.fill("evenodd");
      proportionsHelper28(z, y, callback5, .5);
    }
  });
  const value15 = (value14.v0 + value14.v1 >> 1) * 4;
  for (let index = nv * 4; index < nv2 * 4; index++) {
    value5.si[index] = value5.si[value15 + (index & 3)];
    value5.sw[index] = value5.sw[value15 + (index & 3)];
  }
  yield;
  value.dye(value7, 0, .3, .9, proportionsSettings2.cotton);
  const values = callback(top - .012, .0058 * value6, value.n(26, 16));
  const value16 = dynamicsHelper11(values, true);
  const value17 = value5.begin();
  const rect2 = value.atlas.rect(.036, value16, 480, (drawing, y, z) => {
    proportionsHelper1(drawing, y, value7);
    for (const item7 of [.14, .86]) {
      proportionsHelper30(drawing, z, proportionsHelper24([[y.w * item7, 0], [y.w * item7, y.h]]), shadeColor(value7, 1.5));
    }
    drawing.fillStyle = featuresHelper40(.28);
    drawing.fillRect(0, 0, y.w * .1, y.h);
    drawing.fillRect(y.w * .9, 0, y.w * .1, y.h);
  });
  const apply5 = value20 => ({
    rect: rect2,
    uv: (x, y, z) => {
      z[0] = .018 + .0175 * Math.cos(y * dynamicsValue1);
      z[1] = value20 * proportionsHelper3(x, .003, .997);
    }
  });
  featuresHelper43(value5, values, dynamicsHelper10(values), value.n(4, 4), (x, y, z) => {
    featuresHelper44(.0088 * value6, .0022 * value6, 5)(y, z);
  }, {
    closed: true,
    skin: apply5(value16)
  });
  const value18 = featuresHelper21(values[values.length >> 1], [0, 0, -.004 * value6]);
  const apply6 = (x, y, z) => featuresHelper21(value18, [x * value6, y * value6, z * value6]);
  featuresHelper43(value5, skeletonHelper8([apply6(-.001, .0095, .002), apply6(0, .004, -.0075), apply6(.001, -.004, -.0075), apply6(.001, -.0095, .002)], 5), [[0, 0, -1]], value.n(4, 5), (x, y, z) => {
    featuresHelper44(.0062 * value6, .0035 * value6, 3)(y, z);
  }, {
    skin: apply5(.05)
  });
  for (const item4 of [1, -1]) {
    const value19 = item4 > 0 ? 1 : .8;
    for (const [item5, item6] of [[[apply6(item4 * .003, .002, -.003), apply6(item4 * .016, .0125, -.0085), apply6(item4 * .034, .009, -.0095), apply6(item4 * .0375, -.003, -.008), apply6(item4 * .024, -.0085, -.0045), apply6(item4 * .004, -.001, -.002)], .0078], [[apply6(item4 * .003, -.003, -.002), apply6(item4 * .012, -.024 * value19, -.0075), apply6(item4 * .017, -.05 * value19, -.0065), apply6(item4 * .024, -.078 * value19, -.008)], .0084]]) {
      featuresHelper43(value5, skeletonHelper8(item5, value.n(6, 5)), item5.length > 4 ? [[0, .35, -1]] : [[0, 0, -1]], value.n(3, 4), (x, y, z) => {
        featuresHelper44(item6 * value6 * (.72 + .28 * proportionsHelper6(0, .3, x)), .0014 * value6, 3)(y, z);
      }, {
        skin: apply5(.16)
      });
    }
  }
  value5.weigh(value5.end(value17), skeletonHelper1(facesValue1.hips));
}
function* dynamicsHelper16(value, value2, callback, callback2, value3) {
  const {
    b: value4,
    g: items,
    skel,
    atlas
  } = value;
  const value5 = value4.h;
  const value6 = value2.color2 ?? "#dbe5ea";
  const value7 = featuresHelper61(.568);
  const value8 = .014;
  const value9 = items.begin();
  const value10 = shadeColor(value2.color, .5);
  const value11 = shadeColor(value2.color, 1.7);
  const value12 = shadeColor(value2.color, .78);
  const matches = value.detail > 0;
  const apply = (x, y, z) => {
    proportionsHelper1(x, y, z);
    for (let index = 0; index < 26; index++) {
      x.fillStyle = index % 2 ? shadeColor(z, 1.12) : shadeColor(z, .88);
      x.beginPath();
      x.ellipse(value.rnd.next() * y.w, value.rnd.next() * y.h, value.rnd.range(.004, .016), .0014, value.rnd.range(-.3, .3), 0, dynamicsValue1);
      x.fill();
    }
  };
  const apply2 = (value35, value36, value37, value38, value39, value40 = .0032) => {
    const apply6 = value41 => {
      value41.moveTo(value38 + value40, value39);
      value41.arc(value38, value39, value40, 0, dynamicsValue1);
    };
    value35.fillStyle = featuresHelper40(.45);
    value35.beginPath();
    value35.arc(value38, value39 + value40 * .3, value40 * 1.35, 0, dynamicsValue1);
    value35.fill();
    value35.fillStyle = value6;
    value35.beginPath();
    apply6(value35);
    value35.fill();
    value35.fillStyle = "#ffffff";
    value35.beginPath();
    value35.arc(value38 - value40 * .3, value39 - value40 * .3, value40 * .35, 0, dynamicsValue1);
    value35.fill();
    proportionsHelper28(value36, value37, apply6, 2);
  };
  const value13 = callback2(value7, .0026 * value5, value.n(17, 16), value8);
  const value14 = dynamicsHelper11(value13, true);
  const value15 = .0135 * value5;
  const value16 = value15 * 2;
  value.dye(value2.color, .22, .5, 1, proportionsSettings2.leather);
  const rect = atlas.rect(value14, value16, 520, (x, y, z) => {
    apply(x, y, value2.color);
    featuresHelper47(x, y, .16, .22, .42);
    for (const item12 of [.15, .85]) {
      proportionsHelper30(x, z, proportionsHelper24([[0, y.h * item12], [y.w, y.h * item12]]), value11, {
        long: .0065,
        gap: .004,
        wide: .0018
      });
    }
    for (let index = 0; index < 6; index++) {
      for (const item13 of [.36, .64]) {
        const value35 = y.w - .05 - index * .021;
        apply2(x, z, y, value35, y.h * item13, .003);
        x.fillStyle = "#1c1420";
        x.beginPath();
        x.arc(value35, y.h * item13, .0016, 0, dynamicsValue1);
        x.fill();
      }
    }
  });
  featuresHelper43(items, value13, dynamicsHelper10(value13), value.n(3, 4), (x, y, z) => {
    featuresHelper44(value15, .0034 * value5, 5)(y, z);
  }, {
    closed: true,
    skin: {
      rect,
      uv: (x, y, z) => {
        z[0] = value14 * proportionsHelper3(x, .001, .999);
        z[1] = value16 / 2 + (value16 / 2 - .001) * Math.cos(y * dynamicsValue1);
      }
    }
  });
  const apply3 = (x, y, z) => {
    const value35 = callback(value7 - z, x, y);
    const cosine = Math.cos(x);
    const sine = Math.sin(x);
    return new Matrix4().set(cosine, 0, sine, value35[0], 0, 1, 0, value35[1], -sine, 0, cosine, value35[2], 0, 0, 0, 1);
  };
  const items2 = [];
  const apply4 = (value35, value36, value37, value38, value39, value40, stiff) => {
    const value41 = callback(value7 - value38, value36, value37);
    const value42 = skel.add("tool", facesValue1.hips, featuresHelper21(value41, [0, value39, 0]));
    value.springs.add([value42], featuresHelper21(value41, [0, -value40, 0]), {
      stiff,
      drag: 3.4,
      air: .15,
      limit: 1.1,
      firm: 6,
      free: true,
      radius: .002,
      wall: [Math.sin(value36), 0, Math.cos(value36)],
      over: Math.abs(value36) < 1.2
    });
    items2.push([value35, value42]);
  };
  for (const [item, item2, item3, item4, item5] of [[-.92, .0275, .032, .0135, 0], [1, .021, .025, .0125, 1], [2.45, .031, .029, .015, 1]]) {
    const value17 = item2 * value5;
    const value18 = item3 * value5;
    const value19 = item4 * value5;
    const value20 = items.begin();
    const value21 = value.n(7, 7);
    const value22 = value19 * .75;
    if (!item5 && value.detail > 0) {
      value.dye("#ffd23f", .3, .7, .8, proportionsSettings2.rubber);
      items.sweep([[-value17 * .45, value18 * .6, 0], [-value17 * .5, value18 * 1.16, 0], [-value17 * .52, value18 * 1.3, 0], [-value17 * .58, value18 * 1.78, 0], [-value17 * .6, value18 * 1.92, 0]], (first, second) => {
        const value35 = [.0026, .0028, .0056, .0062, .0042][second] * value5;
        return [value35, value35];
      }, value.n(3, 4), {
        up: [0, 0, 1],
        round: true,
        sq: .25
      });
      value.dye("#e6262f", .1, .4, .7, proportionsSettings2.plain);
      items.sweep([[-value17 * .05, value18 * .6, value19 * .1], [-value17 * .02, value18 * 1.75, value19 * .1], [-value17 * .02, value18 * 1.78, value19 * .1], [-value17 * .01, value18 * 2.05, value19 * .1]], (first, second) => [[.0044, .0044, .004, 8e-4][second] * value5, [.0026, .0026, .0022, 6e-4][second] * value5], value.n(3, 4), {
        up: [0, 0, 1],
        sq: .4
      });
      value.dye("#f2dfb0", .05, .3, .8, proportionsSettings2.plain);
      const rect2 = atlas.rect(.034, .12, 640, (drawing, second) => {
        proportionsHelper1(drawing, second, "#ffe88f");
        drawing.fillStyle = "#23202e";
        for (let index = .006, index2 = 0; index < second.h; index += .0072, index2++) {
          drawing.fillRect(0, index, second.w * (index2 % 4 ? .3 : .62), .0022);
          if (index2 % 4) {
            drawing.fillRect(second.w * .84, index, second.w * .16, .0018);
          }
        }
        drawing.fillStyle = "#e6262f";
        drawing.fillRect(0, 0, second.w, .009);
      });
      const items3 = [value17 * .4, .074 * value5, value19 * 1.75];
      for (const [item6, item7] of [[[value17 * .3, value18 * .4, value19 * .35], 0], [[value17 * .4 + .046 * value5, .024 * value5, value19 * 1.6], .0052 * value5]]) {
        featuresHelper43(items, [featuresHelper21(item6, [0, 0, item7]), featuresHelper21(items3, [0, 0, item7])], [[0, 0, 1]], value.n(4, 6), (x, y, z) => {
          featuresHelper44(.0082 * value5, .0025 * value5, 6)(y, z);
        }, {
          skin: {
            rect: rect2,
            uv: (x, y, z) => {
              z[0] = .017 - .0166 * Math.cos(y * dynamicsValue1);
              z[1] = .12 * proportionsHelper3(x, .01, .99);
            }
          }
        });
      }
      value.dye("#e0a93a", .9, .85, .7, proportionsSettings2.metal);
      items.sweep([featuresHelper21(items3, [0, 0, -.004 * value5]), featuresHelper21(items3, [0, 0, .0095 * value5])], () => [.0046 * value5, .0046 * value5], value.n(4, 6), {
        up: [0, 1, 0],
        round: true
      });
    }
    value.dye(value2.color, .2, .5, 1, proportionsSettings2.leather);
    const value23 = atlas.rect(value17 * 2.3, value18 * 2.3, 640, (drawing, y, z) => {
      apply(drawing, y, value2.color);
      featuresHelper47(drawing, y, .14, .4, .4);
      const value35 = y.w * .12;
      const value36 = y.w * .88;
      const value37 = y.h * (item5 ? .2 : .42);
      const value38 = y.h * .9;
      const callback3 = proportionsHelper24([[value35, value37], [value36, value37], [value36, value38 - .012], [value36 - .012, value38], [value35 + .012, value38], [value35, value38 - .012]], true);
      drawing.fillStyle = value12;
      drawing.beginPath();
      callback3(drawing);
      drawing.fill();
      proportionsHelper28(z, y, callback3, 1.6);
      drawing.strokeStyle = value10;
      drawing.lineWidth = .0016;
      drawing.beginPath();
      callback3(drawing);
      drawing.stroke();
      proportionsHelper30(drawing, z, proportionsHelper24([[value35 + .005, value37 + .004], [value35 + .005, value38 - .013], [value35 + .014, value38 - .005], [value36 - .014, value38 - .005], [value36 - .005, value38 - .013], [value36 - .005, value37 + .004]]), value11, {
        long: .006,
        gap: .0035,
        wide: .0017
      });
      if (!item5) {
        for (const item12 of [value35 + .006, value36 - .006]) {
          apply2(drawing, z, y, item12, value37 + .006, .0036);
        }
      }
      drawing.fillStyle = featuresHelper40(.4);
      drawing.fillRect(0, 0, y.w, y.h * .07);
    });
    const items4 = [[0, value18, 0], [0, value18 * .3, 0], [0, -value18 * .45, 0], [0, -value18 * .85, 0], [0, -value18, 0]];
    const value24 = featuresHelper43(items, items4, [[0, 0, 1]], value21, (x, y, z) => {
      const value35 = x * 4;
      featuresHelper44(value17 * (value35 < 1 ? 1.04 : value35 < 3 ? 1 : value35 < 4 ? .96 : .84), value19 * (value35 < 1 ? .92 : value35 < 3 ? 1.08 : value35 < 4 ? .98 : .74), 3.6)(y, z);
    });
    items.map(value24, value23, (item12, index, item13, item14, item15) => {
      item15[0] = proportionsHelper3(value23.w / 2 + index, .002, value23.w - .002);
      item15[1] = proportionsHelper3(value23.h / 2 + item13, .002, value23.h - .002);
    });
    value.dye(value12, .2, .5, .9, proportionsSettings2.leather);
    const rect3 = atlas.rect(.02, .09, 640, (x, y, z) => {
      apply(x, y, value12);
      for (const item12 of [.16, .84]) {
        proportionsHelper30(x, z, proportionsHelper24([[y.w * item12, 0], [y.w * item12, y.h]]), value11);
      }
      apply2(x, z, y, y.w / 2, y.h * .88, .0034);
    });
    if (matches) {
      for (const item8 of [-1, 1]) {
        featuresHelper43(items, skeletonHelper8([[item8 * value17 * .55, value18 * .55, value19 * (item5 ? .5 : 1)], [item8 * value17 * .55, value18 * 1.05, value19 * .62], [item8 * value17 * .55, .045 * value5, -value22 + .0125 * value5], [item8 * value17 * .55, .052 * value5, -value22 + .004 * value5]], value.n(3, 4)), [[0, 0, 1]], value.n(3, 4), (x, y, z) => {
          featuresHelper44(.0058 * value5, .0016 * value5, 5)(y, z);
        }, {
          skin: {
            rect: rect3,
            uv: (x, y, z) => {
              z[0] = .01 + .0098 * Math.cos(y * dynamicsValue1);
              z[1] = .09 * proportionsHelper3(x, .01, .99);
            }
          }
        });
      }
    }
    if (item5) {
      value.dye(value12, .24, .55, 1, proportionsSettings2.leather);
      const rect4 = atlas.rect(value17 * 2.3, value18 * 1.7, 640, (x, y, z) => {
        apply(x, y, value12);
        proportionsHelper30(x, z, proportionsHelper24([[.006, 0], [.006, y.h - .022], [.018, y.h - .006], [y.w - .018, y.h - .006], [y.w - .006, y.h - .022], [y.w - .006, 0]]), value11, {
          long: .006,
          gap: .0035,
          wide: .0017
        });
        apply2(x, z, y, y.w / 2, y.h - .019, .0062);
      });
      const items5 = skeletonHelper8([[0, value18 * .95, -value19 * .9], [0, value18 * 1.12, -value19 * .2], [0, value18 * 1.06, value19 * .72], [0, value18 * .72, value19 * 1.2], [0, value18 * .05, value19 * 1.24]], value.n(4, 4));
      featuresHelper43(items, items5, items5.map(item12 => featuresHelper17([0, item12[1] - value18 * .4, item12[2]])), value.n(4, 6), (x, y, z) => {
        featuresHelper44(value17 * (1.09 - .36 * proportionsHelper6(.8, 1, x) ** 2), .0021 * value5, 7)(y, z);
      }, {
        skin: {
          rect: rect4,
          uv: (x, y, z) => {
            z[0] = rect4.w / 2 + (rect4.w / 2 - .001) * Math.cos(y * dynamicsValue1);
            z[1] = rect4.h * proportionsHelper3(1 - x, .005, .995);
          }
        }
      });
    } else {
      dynamicsHelper12(value, {
        ...value24,
        v1: value24.v1 - value21 - 1
      }, value21, .22);
    }
    items.move(items.end(value20), apply3(item, value22, .085));
    apply4(value20, item, value22, .085, value18, value18, 215 - 30 * item);
  }
  yield;
  const value25 = items.begin();
  const apply5 = (x, y, z) => [x * value5, y * value5, z * value5];
  value.dye("#e0a860", .15, .4, 1, proportionsSettings2.plain);
  items.sweep([apply5(0, .022, 0), apply5(0, -.03, .002), apply5(0, -.05, .003)], value35 => [proportionsHelper5(.0044, .0054, value35) * value5, proportionsHelper5(.0036, .0044, value35) * value5], value.n(4, 5), {
    up: [0, 0, 1]
  });
  value.dye("#285084", .05, .35, 1, proportionsSettings2.rubber);
  items.sweep([apply5(0, -.048, .003), apply5(0, -.055, .0034), apply5(0, -.075, .005), apply5(0, -.1, .007), apply5(0, -.112, .008)], (first, second) => {
    const value35 = [.006, .0068, .0058, .007, .0062][second] * value5;
    return [value35, value35 * .8];
  }, value.n(5, 5), {
    up: [0, 0, 1],
    round: true
  });
  value.dye(value6, .92, .88, 1, proportionsSettings2.metal);
  featuresHelper58(items, apply5(0, .025, 0), [1, 0, 0], [0, 1, 0], [[.0275, .0082], [.0275, -.0082], [.0205, -.0082], [.0175, -.0048], [.0068, -.0052], [.006, -.0105], [-.006, -.0105], [-.0072, -.0048], [-.017, -.0035], [-.0262, -.0088], [-.031, -.0155], [-.0292, -.0062], [-.02, .0036], [-.009, .0072], [.0175, .0062], [.0205, .0082]].map(([item12, item13]) => [item12 * value5, item13 * value5]), .0066 * value5, .0016 * value5);
  if (matches) {
    value.dye(value12, .2, .5, .9, proportionsSettings2.leather);
    featuresHelper43(items, [apply5(0, .03, -.01), apply5(0, .012, -.0075), apply5(0, .002, -.006)], [[0, 0, 1]], 6, (x, y, z) => {
      featuresHelper44(.0095 * value5, .0016 * value5, 5)(y, z);
    });
    value.dye(value6, .92, .88, .8, proportionsSettings2.metal);
    items.sweep(Array.from({
      length: value.n(6, 6)
    }, (first, second) => {
      const value35 = second / value.n(6, 6) * dynamicsValue1;
      return apply5(Math.cos(value35) * .0112, 5e-4, 5e-4 + Math.sin(value35) * .0098);
    }), () => [.0019 * value5, .0019 * value5], value.n(3, 4), {
      closed: true,
      up: [0, 1, 0]
    });
  }
  items.move(items.end(value25), apply3(-1.72, .0135 * value5, .03));
  apply4(value25, -1.72, .0135 * value5, .03, .02 * value5, .105 * value5, 125);
  const value26 = items.begin();
  const value27 = .0165 * value5;
  const value28 = atlas.rect(.09, .09, 700, (drawing, y, z) => {
    proportionsHelper1(drawing, y, "#ffd23f");
    drawing.fillStyle = "#23202e";
    drawing.fillRect(0, y.h * .6, y.w, y.h * .4);
    const ratio = y.w / 2;
    const apply6 = value35 => {
      value35.moveTo(ratio + value27 * .62, ratio);
      value35.arc(ratio, ratio, value27 * .62, 0, dynamicsValue1);
    };
    drawing.fillStyle = "#fff6e0";
    drawing.beginPath();
    apply6(drawing);
    drawing.fill();
    proportionsHelper28(z, y, apply6, 1.2);
    proportionsHelper2(drawing, "5M", ratio, ratio, value27 * .6, value27 * 1, {
      fill: "#23202e",
      italic: true,
      tall: 1
    });
  });
  value.dye("#ffd23f", .3, .7, 1, proportionsSettings2.rubber);
  featuresHelper58(items, [0, 0, 0], [1, 0, 0], [0, 1, 0], [[1, .55], [.55, 1], [-.75, 1], [-1, .75], [-1, -.8], [-.8, -1], [1, -1]].map(([item12, item13]) => [item12 * value27, item13 * value27]), .0075 * value5, .0026 * value5, value28);
  value.dye(value6, .92, .88, .7, proportionsSettings2.metal);
  if (matches) {
    items.block([value27 * 1.06, -value27 * .84, 0], [.0016 * value5, .0042 * value5, .0052 * value5]);
  }
  items.block([0, value27 * .55, .0082 * value5], [.0036 * value5, .0105 * value5, .001 * value5]);
  items.move(items.end(value26), apply3(-.46, .0125 * value5, .012));
  if (matches) {
    const value29 = Array.from({
      length: value.n(5, 5) + 1
    }, (first, second) => {
      const ratio = second / value.n(5, 5);
      return callback(value7 - value8 * (.5 + .5 * Math.cos(ratio * .66)), .02 + ratio * .62, .0072 * value5);
    });
    value.dye(value2.color, .22, .5, 1, proportionsSettings2.leather);
    featuresHelper43(items, value29, dynamicsHelper10(value29), value.n(4, 5), (x, y, z) => {
      featuresHelper44(value15 * .94 * Math.sqrt(1 - .9 * proportionsHelper6(.84, 1, x) ** 2), .0021 * value5, 5)(y, z);
    }, {
      skin: {
        rect,
        uv: (x, y, z) => {
          z[0] = value14 - .2 + .17 * proportionsHelper3(x, .01, .99);
          z[1] = value16 / 2 + (value16 / 2 - .001) * Math.cos(y * dynamicsValue1);
        }
      }
    });
    const value30 = callback(value7 - value8 * .97, .3, .0072 * value5);
    const value31 = featuresHelper17([value30[0], 0, value30[2]]);
    value.dye(value12, .22, .5, .9, proportionsSettings2.leather);
    featuresHelper43(items, [featuresHelper21(value30, [0, value15 * 1.12, 0]), featuresHelper21(value30, [0, -value15 * 1.12, 0])], [value31], value.n(4, 5), (x, y, z) => {
      featuresHelper44(.0042 * value5, .0042 * value5, 4)(y, z);
    });
  }
  value.dye(value6, .92, .88, 1, proportionsSettings2.metal);
  const value32 = featuresHelper21(value13[0], [0, 0, .0062 * value5]);
  const value33 = .0185 * value5;
  const value34 = .0178 * value5;
  const length = value.n(6, 8);
  items.sweep(Array.from({
    length
  }, (first, second) => {
    const float64Array = new Float64Array(2);
    featuresHelper44(value33, value34, 5)((second + .5) / length, float64Array);
    return featuresHelper21(value32, [float64Array[0], float64Array[1], .001 * value5]);
  }), () => [.0034 * value5, .003 * value5], value.n(4, 4), {
    closed: true,
    up: [0, 0, 1]
  });
  items.sweep([featuresHelper21(value32, [-value33 * .35, value34, 0]), featuresHelper21(value32, [-value33 * .35, -value34, 0])], () => [.0024 * value5, .0024 * value5], value.n(3, 4), {
    up: [0, 0, 1]
  });
  if (value.detail > 1) {
    for (const item9 of [-1, 1]) {
      items.sweep([featuresHelper21(value32, [-value33 * .42, item9 * value34 * .36, .0022 * value5]), featuresHelper21(value32, [value33 * .3, item9 * value34 * .36, .0042 * value5]), featuresHelper21(value32, [value33 * 1.02, item9 * value34 * .36, .0034 * value5])], () => [.0019 * value5, .0017 * value5], value.n(3, 4), {
        up: [0, 0, 1],
        round: true
      });
    }
  }
  value3.lay(items.end(value9), .022);
  for (const [item10, item11] of items2) {
    items.weigh(item10, skeletonHelper1(item11));
  }
}
function dynamicsHelper17(drawing, y, z, fillStyle) {
  const value = shadeColor(fillStyle, .82);
  proportionsHelper1(drawing, y, z);
  drawing.fillStyle = fillStyle;
  drawing.globalAlpha = .6;
  for (let index = .01; index < y.w; index += .066) {
    drawing.fillRect(index, -.01, .027, y.h + .02);
  }
  for (let index2 = .012; index2 < y.h; index2 += .066) {
    drawing.fillRect(-.01, index2, y.w + .02, .027);
  }
  drawing.globalAlpha = 1;
  drawing.fillStyle = value;
  for (let index3 = .01; index3 < y.w; index3 += .066) {
    for (let index4 = .012; index4 < y.h; index4 += .066) {
      drawing.fillRect(index3 + .0035, index4 + .0035, .02, .02);
    }
  }
  drawing.fillStyle = shadeColor(z, colorBrightness(z) > .5 ? .62 : 1.7);
  for (let index5 = .0465; index5 < y.w; index5 += .066) {
    drawing.fillRect(index5, -.01, .0036, y.h + .02);
  }
  for (let index6 = .0485; index6 < y.h; index6 += .066) {
    drawing.fillRect(-.01, index6, y.w + .02, .0036);
  }
}
function* dynamicsHelper18(color, y, z, w) {
  const options2 = {
    ...color.g.pen
  };
  const value = color.g.begin();
  accessoriesHelper16(color, y, z, w);
  if (z.arm > 0 && z.arm < color.b.d.upperArm) {
    skeletonHelper4(color.g, color.g.end(value), color.skel.bind[facesValue1.armL], z.arm + .03 * color.b.h);
  }
  yield;
  const value2 = color.g.begin();
  accessoriesHelper29(color, y, z, w);
  skeletonHelper4(color.g, color.g.end(value2), color.skel.bind[facesValue1.thighL], z.hem);
  if (y.blade_r) {
    accessoriesHelper7(color, y.blade_r);
  }
  yield;
  const value3 = color.g.begin();
  accessoriesHelper42(color, y, z, w);
  const value4 = color.g.end(value3);
  yield;
  const value5 = color.g.begin();
  yield* dynamicsHelper13(color, y, z, w, value4);
  color.g.each(color.g.end(value5), value6 => {
    color.g.lie[value6] = -.03;
  });
  yield* buildAthleteProps(color, z, w);
  Object.assign(color.g.pen, options2);
}
function dynamicsHelper19(x, y, z) {
  const {
    b: value,
    springs,
    trunk
  } = x;
  const value2 = value.h;
  const callback = value.y;
  const value3 = value.d;
  const value4 = 20;
  const value5 = featuresHelper61(.62);
  const apply = (x2, y2, z2) => springs.ball(x2, y2, Math.max(.01, -value.torso(y2[0], y2[1], y2[2])) + z2);
  springs.chest(new AccessoriesController2(facesValue1.chest, value4, 32, (x2, y2, z2) => {
    const value10 = proportionsHelper5(value5, .9, x2 / value4);
    trunk.ray(value10, y2, z2);
    if (x2 % value4) {
      return Math.max(trunk.r(value10, y2), z.over(value10, y2));
    }
    return 0;
  }));
  springs.ball(facesValue1.head, [0, y.oy + 13.6 * y.sc, -1.2 * y.sc], 7.6 * y.sc);
  springs.ball(facesValue1.head, [0, y.oy + 4.8 * y.sc, 1.4 * y.sc], 5.6 * y.sc);
  apply(facesValue1.neck, [0, callback(.845), 0], 0);
  for (const item of [1, -1]) {
    springs.ball(item > 0 ? facesValue1.armL : facesValue1.armR, [item * value3.shoulderHalf, value3.shoulderY - .008 * value2, 0], .03 * value2);
  }
  apply(facesValue1.spine, [0, callback(.61), 0], z.coat);
  for (const [item2, item3, item4] of [[facesValue1.hips, .43, .56], [facesValue1.spine, .53, .68]]) {
    springs.trunk(new AccessoriesController2(item2, 7, 24, (x2, y2, z2) => {
      const value10 = proportionsHelper5(featuresHelper61(item3), featuresHelper61(item4), x2 / 7);
      trunk.ray(value10, y2, z2);
      return Math.max(trunk.r(value10, y2), z.over(value10, y2));
    }));
  }
  const float64Array = new Float64Array(6);
  const value6 = featuresHelper61(.59);
  x.hem?.angles.forEach((first, second) => {
    if (Math.cos(first) < 0) {
      return;
    }
    trunk.ray(value6, first, float64Array);
    const maxValue = Math.max(trunk.r(value6, first), z.over(value6, first));
    springs.front(x.hem.bones[second], [float64Array[0] + float64Array[3] * maxValue, float64Array[1] + float64Array[4] * maxValue, float64Array[2] + float64Array[5] * maxValue], [Math.sin(first), 0, Math.cos(first)]);
  });
  const apply2 = (first, second) => {
    let result = .03 * value2;
    for (let index = 0; index < 8; index++) {
      result -= value.leg(0, -first, result) * .9;
    }
    return Math.max(result + second * value2, x.front(first) + .003 * value2);
  };
  const value7 = apply2(value3.thigh * .2, .01);
  const value8 = apply2(value3.thigh * .9, .012);
  const value9 = x.aside(value3.thigh * .55);
  springs.thigh(facesValue1.thighL, facesValue1.shinL, value7, value8, value9);
  springs.thigh(facesValue1.thighR, facesValue1.shinR, value7, value8, value9);
}
const dynamicsValue2 = Math.PI;
const dynamicsValue3 = dynamicsValue2 * 2;
const dynamicsSettings1 = {
  locs: {
    stiff: 105,
    drag: 7,
    air: 1.2,
    limit: .7,
    radius: 1.9
  },
  braids: {
    stiff: 90,
    drag: 5.6,
    air: 1.1,
    limit: .8,
    radius: 2
  },
  cornrows: {
    stiff: 150,
    drag: 10,
    air: 1.2,
    limit: .75,
    radius: .7
  },
  tail: {
    stiff: 120,
    drag: 7.5,
    air: 1.4,
    limit: .85,
    radius: 1.6
  },
  high: {
    stiff: 95,
    drag: 5.6,
    air: 1.3,
    limit: .9,
    radius: 1.6
  },
  curls: {
    stiff: 170,
    drag: 8,
    air: 1.5,
    radius: 1.8
  },
  mullet: {
    stiff: 150,
    drag: 12,
    air: 1.4,
    limit: .65,
    radius: 1.1
  },
  shag: {
    stiff: 220,
    drag: 14,
    air: 1.5,
    limit: .6,
    radius: 1.1
  },
  mane: {
    stiff: 105,
    drag: 7.5,
    air: 1.5,
    radius: 1.2
  }
};
const dynamicsSettings2 = {
  afro: {
    stiff: 430,
    damp: 8,
    most: .04
  },
  curls: {
    stiff: 560,
    damp: 9,
    most: .022
  },
  puff: {
    stiff: 380,
    damp: 7.5,
    most: .042
  },
  twists: {
    stiff: 480,
    damp: 8,
    most: .026
  },
  knot: {
    stiff: 640,
    damp: 10,
    most: .017
  },
  crest: {
    stiff: 520,
    damp: 8,
    most: .032
  },
  spikes: {
    stiff: 700,
    damp: 10,
    most: .02
  },
  spray: {
    stiff: 260,
    damp: 6.5,
    most: .05
  },
  sweep: {
    stiff: 330,
    damp: 8,
    most: .03
  }
};
const dynamicsHelper20 = (first, second = 1) => value => proportionsHelper6(first, second, value);

export { AttachmentDynamics, dynamicsHelper18, dynamicsHelper19, dynamicsHelper20, dynamicsSettings1, dynamicsSettings2, dynamicsValue2, dynamicsValue3 }
