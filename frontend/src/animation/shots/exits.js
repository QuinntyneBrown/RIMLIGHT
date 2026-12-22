// Takeoff, finish and release pose recipes. See issues 068.

import { motionLerp, motionSmoothstep } from '../../motion/decoder.js'
import { clipWithTail, compileBallPath, offsetChannels } from '../poses.js'
import { createScriptedStep } from '../steps.js'

const exitTailSeconds = .6;
const armClavicleAngle = angles => (Math.hypot(angles[0], angles[1]) - 40) * .09;
const overheadExitKeys = [[.34, [16, 178, 52, 14]], [.62, [22, 142, 44, 24]], [.84, [30, 104, 30, 32]], [1, [34, 76, 16, 40]], [1.12, [34, 60, 8, 48]], [1.36, [22, 30, 0, 52]]];
const neutralExitWrist = [24, 4, 0];
const runningExitWrist = [[.6, [-40, 34, 0]], [1, [6, 8, 0]]];
const shotExits = {
  run: {
    R: [[.42, [138, 14, 0, 24]], [.72, [86, 16, -10, 54]], [1, [44, 12, -24, 86]], [1.1, [34, 12, -26, 92]], [1.3, [0, 16, -8, 60]]],
    L: [[.42, [18, 56, 0, 46]], [.75, [-6, 40, 2, 48]], [1, [-30, 26, 2, 54]], [1.1, [-34, 24, 0, 58]], [1.3, [10, 16, -8, 50]]],
    rw: runningExitWrist,
    pel: [[.5, [3, 16, 3]], [1, [12, -8, 3]], [1.1, [14, -12, 1]], [1.32, [6, 2, 0]]],
    sp: [[.5, [2, 10, 5]], [1, [8, 14, -1]], [1.1, [8, 16, 0]], [1.34, [4, 0, 0]]],
    low: 1,
    go: [1, 4],
    on: [20, 5, 6, 16],
    off: [-10, 6, 8, 46],
    toes: [2, 8],
    late: [6, 25, .2],
    face: "focus",
    suits: value => .8 + .7 * motionSmoothstep(2.5, 4.5, value.speed)
  },
  pace: {
    R: [[.42, [136, 20, 0, 22]], [.72, [78, 24, -4, 40]], [1, [4, 24, 0, 48]], [1.1, [-28, 22, 2, 56]], [1.3, [4, 16, -6, 54]]],
    L: [[.42, [34, 52, -6, 54]], [.75, [40, 28, -16, 74]], [1, [44, 12, -24, 88]], [1.1, [36, 12, -26, 92]], [1.3, [4, 16, -8, 60]]],
    rw: runningExitWrist,
    pel: [[.5, [3, 24, 2]], [1, [12, 22, 3]], [1.1, [14, 22, 1]], [1.32, [6, 6, 0]]],
    sp: [[.5, [2, 6, 5]], [1, [8, -12, -1]], [1.1, [8, -16, 0]], [1.34, [4, 0, 0]]],
    low: 1,
    go: [1, 4],
    on: [20, 5, 6, 16],
    off: [-10, 6, 8, 46],
    toes: [2, 8],
    late: [6, 25, .2],
    face: "focus",
    suits: value => .8 + .7 * motionSmoothstep(2.5, 4.5, value.speed)
  },
  hand: {
    R: [[.3, [162, 10, 6, 7]], [.7, [153, 14, 6, 12]], [1, [141, 18, 4, 18]], [1.1, [131, 20, 2, 23]], [1.36, [80, 26, 0, 48]]],
    over: [[.3, [16, 184, 52, 8]], [.7, [22, 176, 52, 14]], [1, [30, 160, 48, 24]], [1.1, [34, 146, 44, 34]], [1.36, [36, 70, 14, 56]]],
    L: [[.42, [14, 46, 6, 34]], [.75, [4, 26, 6, 26]], [1, [2, 18, 4, 24]], [1.2, [8, 14, 2, 28]]],
    rw: [[.5, [-40, 58, 0]], [1.1, [-30, 54, 0]], [1.45, [10, 10, 0]]],
    pel: [[.5, [-1, 28, 2]], [1, [7, 34, 0]], [1.1, [8, 34, 0]], [1.4, [3, 20, 0]]],
    sp: [[.5, [-3, 22, 6]], [1, [2, 20, 2]], [1.12, [3, 18, 1]], [1.42, [2, 6, 0]]],
    hd: [[.6, [-9, 10, 4]], [1.1, [-9, 16, 4]], [1.5, [-2, 4, 0]]],
    low: 4,
    go: [0, 0],
    on: [22, 5, 8, 24],
    off: [15, 6, 8, 30],
    toes: [2, 6],
    face: "smug",
    suits: (first, second) => .5 + .6 * second.style.flair + .5 * (1 - first.oppNear)
  },
  sink: {
    R: [[.4, [144, 24, 0, 18]], [.72, [84, 44, 0, 20]], [.97, [18, 42, 0, 18]], [1.1, [-24, 34, 0, 16]], [1.28, [-14, 24, 0, 26]]],
    over: [[.36, [16, 178, 52, 14]], [.68, [28, 124, 36, 18]], [.94, [16, 62, 12, 18]], [1.1, [-24, 36, 0, 16]], [1.28, [-14, 24, 0, 26]]],
    L: [[.42, [46, 64, 0, 28]], [.72, [42, 58, 0, 22]], [.97, [4, 44, 0, 18]], [1.1, [-28, 34, 0, 16]], [1.28, [-14, 24, 0, 26]]],
    rw: runningExitWrist,
    pel: [[.5, [0, 14, 2]], [1, [18, 4, 0]], [1.11, [27, 2, 0]], [1.36, [12, 0, 0]]],
    sp: [[.5, [-2, 10, 3]], [1, [10, 2, 0]], [1.12, [15, 0, 0]], [1.38, [7, 0, 0]]],
    low: 13,
    go: [0, -1],
    on: [42, 12, 12, 60],
    off: [44, 12, 12, 66],
    toes: [0, 2],
    face: "grit",
    suits: (first, second) => .3 + .9 * second.style.heavy + .5 * first.tired
  },
  perch: {
    R: [[.4, [138, 38, 2, 18]], [.72, [96, 72, 6, 18]], [1, [50, 90, 8, 22]], [1.12, [40, 84, 8, 28]], [1.36, [16, 40, 2, 40]]],
    over: [[.34, [10, 172, 50, 12]], [.66, [20, 126, 36, 14]], [1, [40, 94, 14, 20]], [1.12, [36, 86, 10, 26]], [1.36, [16, 40, 2, 40]]],
    L: [[.42, [34, 76, 0, 28]], [.72, [28, 90, 2, 18]], [1, [16, 94, 4, 18]], [1.12, [12, 86, 4, 24]], [1.36, [8, 36, 0, 38]]],
    rw: [[.5, [-30, 30, 0]], [1, [10, -22, 0]], [1.4, [20, 4, 0]]],
    lw: [[.6, [10, -24, 0]], [1.12, [10, -24, 0]], [1.4, neutralExitWrist]],
    pel: [[.5, [0, 14, 2]], [1, [4, 8, -7]], [1.12, [8, 6, -9]], [1.38, [6, 2, 0]]],
    sp: [[.5, [-2, 10, 4]], [1, [4, 4, 9]], [1.12, [6, 2, 10]], [1.38, [4, 0, 0]]],
    low: 2,
    go: [-2, 2],
    on: [20, -2, 6, 18],
    off: [60, 12, 8, 86],
    toes: [2, 14],
    late: [9, 21, .24],
    knee: true,
    face: "focus",
    suits: (first, second) => (.6 + .6 * first.oppNear) * (1.1 - .6 * second.style.heavy)
  },
  whirl: {
    R: [[.36, [148, 0, -4, 14]], [.6, [114, -12, -26, 34]], [.84, [76, -12, -40, 60]], [1, [54, -4, -40, 74]], [1.12, [44, 4, -32, 78]], [1.36, [18, 14, -8, 54]]],
    over: [[.34, [16, 184, 54, 14]], [.6, [30, 150, 50, 40]], [.84, [44, 104, 36, 62]], [1, [50, 60, 10, 74]], [1.12, [44, 30, -10, 78]], [1.36, [18, 16, -6, 54]]],
    L: [[.42, [14, 84, 12, 30]], [.7, [-18, 74, 20, 28]], [1, [-36, 48, 14, 34]], [1.12, [-34, 38, 10, 42]], [1.36, [-6, 20, 0, 42]]],
    rw: runningExitWrist,
    pel: [[.42, [1, 32, 4]], [.78, [5, 54, 3]], [1, [11, 64, 2]], [1.12, [10, 67, 0]], [1.42, [4, 50, 0]]],
    sp: [[.36, [0, 26, 7]], [.7, [2, 22, 5]], [1, [6, 14, 2]], [1.14, [6, 4, 0]], [1.42, [3, 0, 0]]],
    low: 2.5,
    go: [0, 1],
    on: [18, 8, 12, 20],
    off: [22, 9, 4, 48],
    toes: [6, 10],
    late: [12, 7, .18],
    face: "grin",
    suits: (first, second) => .6 + .5 * second.style.flair + .3 * motionSmoothstep(2.5, 4.5, first.speed)
  },
  turn: {
    R: [[.4, [146, 44, 14, 18]], [.64, [94, 86, 22, 24]], [.86, [28, 84, 20, 30]], [1, [-8, 66, 14, 34]], [1.12, [-26, 48, 8, 42]], [1.36, [-4, 22, 0, 44]]],
    over: [[.34, [8, 172, 50, 14]], [.62, [10, 128, 40, 22]], [.86, [6, 92, 24, 30]], [1, [-10, 66, 14, 34]], [1.12, [-26, 48, 8, 42]], [1.36, [-4, 22, 0, 44]]],
    L: [[.42, [48, 56, -8, 42]], [.7, [64, 12, -26, 50]], [1, [54, -6, -38, 72]], [1.12, [44, 2, -32, 78]], [1.36, [18, 14, -8, 54]]],
    rw: runningExitWrist,
    pel: [[.42, [-3, 24, 2]], [.78, [4, 46, 2]], [1, [11, 56, 2]], [1.12, [10, 60, 0]], [1.42, [4, 44, 0]]],
    sp: [[.36, [-10, 24, 6]], [.7, [-2, 20, 4]], [1, [6, 14, 2]], [1.14, [6, 4, 0]], [1.42, [3, 0, 0]]],
    low: 2.5,
    go: [0, 1],
    on: [18, 8, 12, 20],
    off: [22, 9, 4, 48],
    toes: [6, 10],
    late: [12, 7, .18],
    face: "grin",
    suits: (first, second) => .7 + .5 * second.style.flair + .3 * first.oppNear
  },
  fist: {
    R: [[.24, [165, 9, 6, 6]], [.42, [156, 16, 0, 22]], [.64, [108, 30, -18, 94]], [.82, [58, 28, -22, 126]], [1, [30, 20, -20, 134]], [1.16, [26, 20, -20, 136]], [1.42, [26, 18, -14, 100]]],
    over: [[.24, [16, 186, 52, 8]], [.42, [20, 168, 50, 30]], [.64, [44, 120, 36, 92]], [.82, [46, 70, 10, 122]], [1, [34, 34, -10, 134]], [1.16, [28, 24, -18, 136]], [1.42, [26, 18, -14, 100]]],
    L: [[.42, [36, 52, -8, 64]], [.76, [36, 34, -20, 92]], [1, [38, 24, -26, 106]], [1.16, [34, 24, -26, 108]], [1.42, [24, 20, -14, 84]]],
    rw: [[.5, [-40, 10, 0]], [.9, [-20, 0, 0]], [1.4, [0, 0, 0]]],
    lw: [[.7, [10, 0, 0]], [1.4, [10, 0, 0]]],
    fists: true,
    pel: [[.5, [2, 16, 3]], [.82, [8, 8, 0]], [1, [15, 4, 0]], [1.16, [13, 2, 0]], [1.44, [0, 4, 0]]],
    sp: [[.5, [0, 14, 6]], [.8, [13, 4, -5]], [1, [17, 0, -6]], [1.16, [12, 0, -4]], [1.44, [-5, 3, 0]]],
    hd: [[.5, [-6, 0, 0]], [1, [8, 0, 0]], [1.2, [6, 0, 0]], [1.5, [-6, 0, 0]]],
    low: 7,
    go: [0, 0],
    on: [28, 16, 16, 36],
    off: [28, 16, 16, 38],
    toes: [-2, -2],
    face: "shout",
    suits: (first, second) => .1 + 1.2 * first.fire + .5 * first.oppNear * (.4 + second.style.flair)
  },
  ready: {
    R: [[.4, [142, 24, -2, 34]], [.72, [116, 34, -8, 66]], [1, [96, 34, -14, 88]], [1.14, [98, 32, -14, 84]], [1.46, [60, 28, -10, 78]]],
    over: [[.36, [18, 176, 52, 20]], [.7, [44, 140, 44, 50]], [1, [70, 96, 24, 84]], [1.14, [74, 88, 20, 84]], [1.46, [56, 36, -4, 78]]],
    L: [[.42, [62, 60, -4, 46]], [.74, [94, 44, -10, 68]], [1, [94, 36, -14, 90]], [1.14, [98, 34, -14, 86]], [1.46, [56, 28, -10, 80]]],
    rw: [[.7, [40, -20, 0]], [1.14, [50, -34, 0]], [1.5, [40, -10, 0]]],
    lw: [[.7, [40, -20, 0]], [1.14, [50, -34, 0]], [1.5, [40, -10, 0]]],
    pel: [[.5, [0, 24, 2]], [1, [12, 26, 0]], [1.14, [13, 24, 0]], [1.46, [6, 12, 0]]],
    sp: [[.5, [-4, 16, 4]], [1, [2, 10, 0]], [1.14, [0, 8, 0]], [1.46, [3, 2, 0]]],
    hd: [[.6, [-13, 8, 0]], [1.14, [-14, 8, 0]], [1.5, [-4, 0, 0]]],
    low: 8,
    go: [0, 1],
    on: [30, 13, 12, 42],
    off: [28, 14, 12, 46],
    toes: [0, 2],
    face: "focus",
    suits: value => .3 + 1.1 * value.oppNear
  },
  stroll: {
    R: [[.36, [150, 30, 10, 12]], [.66, [92, 74, 24, 16]], [.92, [30, 56, 36, 20]], [1.06, [22, 44, 38, 26]], [1.44, [12, 24, 14, 30]]],
    L: [[.42, [14, 64, 14, 32]], [.72, [14, 60, 30, 26]], [1, [20, 46, 38, 26]], [1.12, [22, 42, 38, 30]], [1.44, [10, 22, 12, 30]]],
    rw: [[.6, [-66, 0, 0]], [1.12, [-66, -14, 0]], [1.5, [0, 4, 0]]],
    lw: [[.7, [-50, -8, 0]], [1.12, [-60, -14, 0]], [1.5, [0, 4, 0]]],
    pel: [[.5, [0, 10, 3]], [1, [3, -14, 3]], [1.12, [3, -18, 2]], [1.44, [2, -8, 0]]],
    sp: [[.5, [-2, 4, 5]], [1, [-3, -8, 0]], [1.12, [-4, -8, 0]], [1.44, [-1, 0, 0]]],
    hd: [[.46, [-4, -26, 0]], [.8, [2, -54, 0]], [1.3, [4, -50, 0]], [1.5, [2, -30, 0]]],
    look: [[.2, 1], [.55, .1], [1.4, .1]],
    low: 0,
    go: [1, 3],
    on: [16, 4, 6, 12],
    off: [-12, 5, 8, 46],
    toes: [8, 14],
    late: [5, 21, .22],
    face: "smug",
    suits: (first, second) => second.style.flair * (.5 + .8 * first.fire + .7 * (1 - first.oppNear))
  },
  reel: {
    R: [[.4, [136, 46, 0, 22]], [.7, [88, 86, 4, 30]], [1, [24, 80, 8, 44]], [1.12, [2, 64, 8, 42]], [1.3, [30, 46, 0, 54]]],
    L: [[.42, [50, 82, 0, 30]], [.72, [66, 90, 0, 22]], [1, [70, 72, -4, 34]], [1.12, [58, 60, -6, 44]], [1.34, [24, 36, -4, 52]]],
    rw: runningExitWrist,
    pel: [[.5, [-5, 10, 8]], [1, [-7, 14, 10]], [1.12, [-3, 12, 7]], [1.36, [6, 4, 0]]],
    sp: [[.5, [-5, 8, 8]], [1, [5, 4, -13]], [1.12, [9, 0, -12]], [1.38, [5, 0, 0]]],
    low: 6,
    go: [2, -5],
    on: [34, 4, 8, 30],
    off: [26, 20, 10, 54],
    toes: [-6, 8],
    late: [15, -17, .17],
    face: "grit",
    suits: (first, second) => (.2 + 1.3 * first.oppNear) * (1.1 - .5 * second.style.heavy)
  }
};
const shotExitByName = name => shotExits[name];
const exitSide = (exit, timing) => timing.on === "R" != !!exit.knee ? 1 : -1;
const exitRingAngle = (exit, timing) => timing.ring || .35 * exitSide(exit, timing);
function blendShotExit(shot, name, timing) {
  const exit = shotExitByName(name);
  const {
    off: release,
    floor,
    dur: duration
  } = timing;
  const side = exitSide(exit, timing);
  const end = duration + exitTailSeconds;
  const value = motionLerp(timing.lift, floor, .62);
  const warp = value2 => value2 <= 1 ? motionLerp(release, floor, value2) : floor + value2 - 1;
  const until = (first, second) => (first ?? []).filter(item => item[0] <= second);
  const mapKeys = (first, callback = value2 => value2) => (first ?? []).map(([item, item2, item3]) => [warp(item), callback(item2, item), item3]);
  const rotation = exitRingAngle(exit, timing);
  const apply = (first, second) => [first[0], first[1] * rotation, first[2] * (second < .75 ? rotation : side)];
  const apply2 = value2 => [value2[0], value2[1] * rotation, value2[2] * rotation];
  const apply3 = (first, second) => [exit.go[0] * side * second, first, exit.go[1] * second];
  const apply4 = (first, second) => second ? [[floor, first], [duration, offsetChannels(first, 8, 0, 0, 4)]] : [[floor - .03, offsetChannels(first, -1, 0, 0, -Math.min(9, first[3] - 6))], [floor + .015, first], [duration, offsetChannels(first, 3, 0, 0, 8)]];
  const apply5 = (first, second) => second ? [[floor, [first, 0]], [duration, [first * .5, 0]]] : [[floor - .03, [first + 5, 0]], [floor + .01, [first, 0]], [duration, [0, 0]]];
  const matches = side > 0;
  const values = until(shot.R, release + .085);
  const items = values[values.length - 1][1][1] > 120 ? exit.over ?? overheadExitKeys : exit.R;
  const apply6 = value2 => [...mapKeys(value2), [end, [10, 13, 0, 34]]];
  const apply7 = value2 => exit.fists ? [80, 34] : [26, value2];
  return {
    ...shot,
    R: [...values, ...apply6(items)],
    L: [...until(shot.L, release + .09), ...apply6(exit.L)],
    rw: [...until(shot.rw, release + .09), ...mapKeys(exit.rw), [end, neutralExitWrist]],
    lw: [...until(shot.lw, release + .09), ...(exit.lw ? mapKeys(exit.lw) : [[floor, neutralExitWrist]]), [end, neutralExitWrist]],
    rf: [...until(shot.rf, release + .09), [warp(.6), apply7(0)], [warp(1.2), apply7(0)], [end, [26, 0]]],
    lf: [...until(shot.lf, release + .09), [warp(.65), apply7(-6)], [warp(1.2), apply7(-6)], [end, [26, 0]]],
    rc: [...until(shot.rc, release + .05), ...items.map(([item, item2]) => [warp(item), [armClavicleAngle(item2), 2]])],
    lc: [...until(shot.lc, release + .05), ...exit.L.map(([item, item2]) => [warp(item), [armClavicleAngle(item2), 0]])],
    pel: [...until(shot.pel, release + .03), ...mapKeys(exit.pel, apply), [end, [2, 0, 0]]],
    sp: [...until(shot.sp, release + .04), ...mapKeys(exit.sp, apply), [end, [2, 0, 0]]],
    hd: [...until(shot.hd, release + .04), ...mapKeys(exit.hd ?? [[.6, [-8, 0, 4]], [1, [-2, 0, 0]]], apply2), [end, [0, 0, 0]]],
    look: [...until(shot.look ?? [[0, 1]], release + .02), ...mapKeys(exit.look)],
    hip: [...until(shot.hip, release + .11), [floor, apply3(-exit.low * .55, .5)], [duration, apply3(-exit.low, 1)], [duration + .22, apply3(-1 - exit.low * .4, .9)], [end, apply3(-.8, .6)]],
    ll: [...until(shot.ll, value), ...apply4(matches ? exit.off : exit.on, matches && !!exit.late)],
    rl: [...until(shot.rl, value), ...apply4(matches ? exit.on : exit.off, !matches && !!exit.late)],
    la: [...until(shot.la, value), ...apply5(exit.toes[matches ? 1 : 0], matches && !!exit.late)],
    ra: [...until(shot.ra, value), ...apply5(exit.toes[matches ? 0 : 1], !matches && !!exit.late)]
  };
}
function lateExitSteps(name, timing) {
  const exit = shotExitByName(name);
  const side = exitSide(exit, timing);
  if (!exit.late) {
    return [];
  }
  const [late, late2, late3] = exit.late;
  const value = exit.pel[exit.pel.length - 2][1][1] * exitRingAngle(exit, timing);
  const ratio = value * Math.PI / 180;
  const sine = Math.sin(ratio);
  const cosine = Math.cos(ratio);
  const value2 = timing.floor - .02;
  return [createScriptedStep(side > 0 ? "L" : "R", value2, value2 + late3, late * side * cosine + late2 * sine + exit.go[0] * side * .5, late2 * cosine - late * side * sine, value * .85 + 6 * side, 8, 26)];
}
const buildShotExits = (persona, shot) => shot.exits.map(item => {
  const value = shotExitByName(item);
  const text = `${shot.name} ${item}`;
  const value2 = motionLerp(.6, 1.4, persona.quirk(text));
  const {
    liftoff: lift,
    dur
  } = shot.clock;
  const options2 = {
    off: shot.off,
    lift,
    floor: dur - .07,
    dur,
    on: shot.on,
    ring: shot.ring
  };
  return {
    clip: clipWithTail(text, dur, exitTailSeconds, () => blendShotExit(shot.score, item, options2)),
    track: compileBallPath(shot.ball),
    release: shot.off,
    planted: true,
    rise: 8,
    tail: exitTailSeconds,
    vary: {
      pose: .6,
      feet: .6
    },
    steps: [...shot.steps, ...lateExitSteps(item, options2)],
    face: [...(typeof shot.face == "string" ? [[0, shot.face]] : shot.face), [shot.off + .1, value.face]],
    suits: value3 => shot.suits(value3) * value.suits(value3, persona) * value2,
    ...(shot.along ? {
      along: shot.along
    } : {}),
    ...(shot.reach ? {
      reach: shot.reach
    } : {})
  };
});

export { armClavicleAngle, buildShotExits, exitTailSeconds }
