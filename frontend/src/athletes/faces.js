// Face presets, per-athlete variations and head proportions. See issues 074.

import { AppearanceRandom, clampBodyValue, mixBodyValue, smoothBodyStep, unitBodyValue } from './fields.js'
import { getAthlete } from '../catalog/lookups.js'
import { chestBlendForBody } from './proportions.js'
import defaultFaceParameters from '../data/athletes/faces/defaultFaceParameters.json' with {type:'json'}
import jawPresets from '../data/athletes/faces/jawPresets.json' with {type:'json'}
import faceVariationAmplitudes from '../data/athletes/faces/faceVariationAmplitudes.json' with {type:'json'}

const eyePresets = {
  round: {
    ew: 1.75,
    eu: 1.2,
    el: .86,
    ei: .5,
    eo: .5,
    tilt: -.03,
    open: 1
  },
  almond: {
    ew: 2.05,
    eu: .95,
    el: .52,
    ei: .7,
    eo: .95,
    tilt: .13
  },
  narrow: {
    ew: 2,
    eu: .63,
    el: .35,
    ei: .62,
    eo: .8,
    ep: .05,
    tilt: .08
  },
  hooded: {
    ew: 1.85,
    eu: .86,
    el: .52,
    ei: .55,
    eo: .6,
    tilt: -.07,
    ci: .36,
    co: -.34,
    open: .82
  },
  wide: {
    ew: 2.25,
    eu: 1.34,
    el: .86,
    ei: .5,
    eo: .58,
    tilt: .04,
    open: 1
  }
};
const nosePresets = {
  straight: {
    nr: 8.9,
    nb: .48,
    ny: 7.85,
    nt: .8,
    nx: 1.42
  },
  broad: {
    nr: 8.4,
    nb: .76,
    ny: 7.85,
    nz: 10.65,
    nt: 1.32,
    nx: 2.3,
    nw: 7.55
  },
  button: {
    nr: 8.15,
    nb: .46,
    hump: -.4,
    ny: 8.75,
    nz: 10.25,
    nt: .86,
    nx: 1.3,
    nw: 8.1
  },
  hook: {
    ry: 12.5,
    nr: 9.1,
    nb: .46,
    hump: .65,
    ny: 7.2,
    nz: 11.8,
    nt: .8,
    nx: 1.5,
    nw: 7.65
  },
  flat: {
    ry: 11.8,
    nr: 7.85,
    nb: .85,
    hump: -.15,
    ny: 8.25,
    nz: 9.85,
    nt: 1.15,
    nx: 2.05,
    nw: 7.8
  }
};
const browPresets = {
  straight: {
    by: 13.35,
    bY: 13.5,
    arch: .08,
    bt: .8,
    taper: .5
  },
  arched: {
    by: 13.35,
    bY: 13.5,
    arch: .85,
    bt: .64,
    taper: .22
  },
  thick: {
    bx: .98,
    by: 13.25,
    bY: 13.35,
    arch: .32,
    bt: 1.2,
    taper: .6,
    bush: .75
  },
  thin: {
    by: 13.6,
    bY: 13.65,
    arch: .42,
    bt: .38
  },
  angry: {
    bx: .98,
    by: 12.85,
    bY: 14.25,
    arch: .14,
    bt: .94
  },
  slit: {
    by: 13.2,
    bY: 13.8,
    arch: .28,
    bt: .8
  }
};
const sharedTwinFacePreset = {
  temple: 6.65,
  cheekW: 6.45,
  cheekY: 9.95,
  bone: .5,
  hollow: .35,
  jawW: 4.95,
  jawY: 4.3,
  chinW: 1.3,
  chinY: .2,
  ex: 3.4,
  ew: 2.15,
  eu: 1,
  el: .55,
  ei: .75,
  eo: .98,
  ep: .12,
  tilt: .15,
  wing: .65,
  ci: .3,
  co: .5,
  by: 13.75,
  bY: 14.2,
  arch: .75,
  bt: .52,
  nb: .58,
  ny: 8.2,
  nz: 10.5,
  nt: 1.02,
  nx: 1.74,
  nw: 7.8,
  mw: 2.4,
  lu: .6,
  ll: .86,
  bow: .55,
  mc: .12,
  dimple: .8,
  top: .35,
  back: .6,
  slope: 0,
  muz: .2,
  hump: -.12,
  shine: 1
};
// Store partial facial measurements and traits by built-in ID for both roster faces and custom head presets.
const faceOverridesByAthleteId = {
  cannonball: {
    temple: 7.1,
    cheekW: 7.5,
    cheekY: 9,
    full: 1.05,
    hollow: 0,
    jawW: 7,
    ex: 3.4,
    ew: 1.6,
    eu: .86,
    el: .42,
    ei: .55,
    eo: .6,
    tilt: -.03,
    co: .15,
    ridge: .25,
    bag: .2,
    crow: .35,
    by: 13.6,
    bY: 13.35,
    arch: .55,
    bt: 1.05,
    nb: .72,
    ny: 8.15,
    nz: 10.95,
    nt: 1.42,
    nx: 2.35,
    nw: 7.65,
    mw: 2.7,
    lu: .5,
    ll: .8,
    mc: .26,
    act: 1.1,
    top: -.25,
    slope: .35,
    muz: .25,
    teeth: 1.15,
    shine: 1.05,
    fresh: 0
  },
  lanes: {
    temple: 6.6,
    cheekW: 6.4,
    cheekY: 9.95,
    bone: .5,
    hollow: .2,
    jawW: 4.65,
    jawY: 4.3,
    chinW: 1.3,
    chinY: -.1,
    my: 4.85,
    ex: 3.4,
    ew: 2.25,
    eu: 1.08,
    el: .55,
    ei: .68,
    eo: 1,
    ep: .1,
    tilt: .16,
    wing: .8,
    by: 14,
    bY: 14.45,
    arch: .72,
    bt: .6,
    taper: .25,
    nr: 8.35,
    nb: .6,
    hump: -.12,
    ny: 8.15,
    nz: 10.45,
    nt: 1.08,
    nx: 1.82,
    nw: 7.8,
    mw: 2.7,
    lu: .68,
    ll: 1,
    bow: .5,
    mc: .24,
    dimple: 1,
    rise: .1,
    top: .4,
    back: .5,
    slope: 0,
    muz: .35,
    act: 1.1,
    teeth: 1.15,
    shine: 1
  },
  whistle: {
    ruddy: .85,
    skull: 7,
    temple: 6.45,
    cheekW: 6.75,
    cheekY: 9.4,
    bone: .45,
    hollow: .35,
    full: .25,
    under: .65,
    jowl: .7,
    jawW: 5.9,
    jawY: 3.3,
    chinW: 2,
    chinZ: 8.5,
    dent: 1,
    notch: .7,
    ew: 1.7,
    eu: .8,
    el: .5,
    open: .8,
    ci: .36,
    co: -.4,
    tilt: -.12,
    bag: 1.05,
    crow: .9,
    fold: 1,
    ridge: .55,
    by: 13.35,
    bY: 12.95,
    arch: .42,
    bt: 1.2,
    bush: 1.1,
    nr: 8.8,
    hump: .35,
    nb: .72,
    ny: 7.1,
    nz: 11.75,
    nt: 1.55,
    nx: 2.4,
    nw: 7.4,
    my: 4.6,
    lu: .26,
    ll: .5,
    ear: 1.22,
    lobe: 1.7,
    out: 1.25,
    rise: -.1,
    top: -.3,
    back: -.1,
    slope: .75,
    muz: -.15,
    teeth: .8,
    shine: .55
  },
  turnstile: {
    ruddy: .55,
    skull: 7.4,
    temple: 7,
    cheekW: 6.55,
    cheekY: 9,
    full: .35,
    hollow: 0,
    jawW: 4.7,
    jawY: 4.5,
    chinW: 1.15,
    chinY: 1,
    ex: 3.5,
    ew: 2.3,
    eu: 1.38,
    el: .88,
    ei: .5,
    eo: .56,
    ep: -.05,
    tilt: .04,
    open: 1,
    wing: .15,
    by: 14.15,
    bY: 14.05,
    arch: .6,
    bt: .52,
    ry: 11.7,
    nr: 8.05,
    hump: -.7,
    ny: 8.95,
    nz: 10.3,
    nt: .72,
    nx: 1.2,
    nw: 8.2,
    my: 5.2,
    mw: 2.85,
    mc: .3,
    ms: .24,
    ear: 1.12,
    out: 1.55,
    act: 1.15,
    dimple: 1,
    rise: -.35,
    top: .3,
    back: .3,
    slope: -.35,
    chinZ: 8.5,
    quirk: .35,
    teeth: 1.15,
    shine: .85,
    hole: 1.15
  },
  laststop: {
    deep: .35,
    temple: 6.55,
    cheekW: 6.6,
    cheekY: 9.1,
    bone: .2,
    full: .15,
    jawW: 6,
    jawY: 2.6,
    chinY: -1.4,
    chinW: 2.35,
    dent: .65,
    jowl: .35,
    ew: 1.95,
    eu: .86,
    el: .5,
    open: .72,
    ci: .42,
    co: -.12,
    tilt: -.08,
    bag: .85,
    crow: .4,
    by: 13.5,
    bY: 13.3,
    arch: .3,
    bt: .85,
    ry: 12,
    nr: 8.55,
    hump: .12,
    ny: 7.05,
    nz: 10.95,
    nt: 1.36,
    nx: 2.3,
    nw: 7.15,
    my: 4,
    mw: 2.7,
    lu: .6,
    ll: .95,
    fold: .6,
    mc: .12,
    ear: 1.12,
    rise: .15,
    top: .5,
    back: .45,
    slope: .45,
    muz: .5,
    teeth: 1.05,
    shine: .75
  },
  express: {
    temple: 6.6,
    cheekW: 7,
    cheekY: 9.95,
    bone: .8,
    hollow: .75,
    jawW: 5.45,
    jawY: 4.3,
    jawR: .6,
    chinW: 2,
    chinY: -.3,
    chinZ: 9.2,
    cleft: .4,
    ex: 3.1,
    ew: 1.8,
    eu: .72,
    el: .4,
    tilt: .1,
    by: 12.85,
    bY: 14,
    arch: .12,
    bt: .95,
    ry: 12,
    nr: 8.6,
    nb: .6,
    hump: .45,
    bend: .5,
    ny: 7.9,
    nz: 10.75,
    nt: .98,
    nx: 1.8,
    mw: 2.6,
    mc: .08,
    ms: .24,
    ridge: .75,
    ear: .92,
    out: .75,
    swell: .5,
    rise: .1,
    back: -.35,
    slope: .85,
    muz: .25,
    quirk: .2,
    shine: .95,
    fresh: 0
  },
  antenna: {
    ruddy: .6,
    skull: 6.8,
    temple: 6.15,
    cheekW: 5.95,
    cheekY: 9.5,
    jawW: 4.65,
    jawY: 3.2,
    chinW: 1.55,
    chinY: -1.6,
    chinZ: 8.15,
    hollow: .75,
    bone: .35,
    notch: .55,
    ex: 3.35,
    ew: 1.75,
    eu: 1,
    el: .7,
    ei: .5,
    eo: .5,
    tilt: -.04,
    deep: .5,
    by: 14.2,
    bY: 14,
    arch: .45,
    bt: .42,
    ry: 12.6,
    nr: 9.05,
    nb: .3,
    hump: .9,
    ny: 6.95,
    nz: 12.85,
    nt: .8,
    nx: 1.42,
    nw: 7.35,
    my: 3.95,
    mw: 2.1,
    lu: .24,
    ll: .4,
    ear: 1.25,
    out: 1.7,
    lean: .05,
    mc: .1,
    rise: .25,
    top: .75,
    back: -.5,
    slope: .6,
    muz: -.2,
    quirk: .25,
    teeth: 1,
    shine: .5
  },
  ledge: {
    temple: 6.75,
    cheekW: 7,
    cheekY: 9.8,
    bone: .6,
    hollow: .4,
    jawW: 5.5,
    jawY: 4.2,
    chinW: 1.65,
    chinY: .75,
    ex: 3.55,
    ew: 2.05,
    eu: .84,
    el: .48,
    eo: .95,
    tilt: .14,
    wing: .4,
    ci: .2,
    co: .3,
    by: 13.35,
    bY: 14.2,
    arch: .12,
    bt: .62,
    ry: 11.8,
    nr: 8,
    hump: -.2,
    ny: 8.4,
    nz: 10.05,
    nt: 1.02,
    nx: 1.75,
    nw: 7.9,
    mw: 2.4,
    lu: .38,
    ll: .6,
    ms: .12,
    mc: .06,
    rise: -.1,
    back: .35,
    slope: .1,
    muz: .1,
    quirk: .3,
    teeth: .7,
    shine: .85,
    nb: .66
  },
  satellite: {
    cheekW: 7,
    cheekY: 9,
    full: .75,
    jawW: 5.55,
    chinY: .65,
    chinW: 1.8,
    ex: 3.42,
    ew: 2.05,
    eu: 1.18,
    el: .8,
    by: 14.05,
    bY: 13.85,
    arch: .55,
    bt: .66,
    nr: 8.15,
    hump: -.2,
    nb: .68,
    ny: 8.4,
    nz: 10.45,
    nt: 1.25,
    nx: 2.05,
    nw: 7.85,
    mw: 2.4,
    lu: .5,
    ll: .78,
    out: 1.3,
    mc: .14,
    dimple: .8,
    rise: -.25,
    top: .25,
    back: .4,
    slope: -.2,
    muz: .35,
    teeth: 1.05,
    shine: 1
  },
  riptide: {
    skull: 7.1,
    temple: 6.5,
    cheekW: 6.5,
    cheekY: 9.7,
    bone: .5,
    hollow: .35,
    jawW: 5.8,
    jawY: 2.6,
    chinW: 2.9,
    chinY: -1,
    chinZ: 9.5,
    cleft: 1,
    ex: 3.5,
    ew: 2.1,
    eu: .92,
    el: .48,
    open: .7,
    ci: .36,
    co: .2,
    by: 13.45,
    bY: 13.55,
    arch: .18,
    bt: .8,
    ry: 12.9,
    nr: 9.3,
    nb: .52,
    ny: 7.55,
    nz: 11.35,
    nt: .84,
    nx: 1.5,
    my: 4.2,
    mw: 2.8,
    lu: .34,
    ll: .55,
    mc: .18,
    ms: .1,
    rise: -.05,
    top: .1,
    back: .35,
    slope: .5,
    ridge: .5,
    dimple: .5,
    shine: .8
  },
  funnelcake: {
    ruddy: 1,
    skull: 6.95,
    temple: 6.55,
    cheekW: 7,
    cheekY: 8.8,
    jawW: 7.45,
    jawY: 3.3,
    jawR: 1.7,
    chinW: 3.3,
    chinY: -.4,
    chinZ: 9.4,
    cleft: .7,
    under: .7,
    full: .6,
    hollow: 0,
    ex: 3,
    ew: 1.42,
    eu: .8,
    el: .5,
    ei: .5,
    eo: .5,
    tilt: -.12,
    open: .9,
    by: 13.15,
    bY: 12.8,
    arch: .42,
    bt: 1.05,
    bX: 5,
    ry: 11.9,
    nr: 8.6,
    nb: .6,
    bend: -.25,
    ny: 8.1,
    nz: 11.95,
    nt: 1.62,
    nx: 1.8,
    nw: 7.7,
    mw: 2.4,
    mc: .12,
    ear: .9,
    earY: -.2,
    swell: .9,
    rise: .3,
    top: -.55,
    back: -.4,
    slope: .95,
    ridge: .6,
    muz: -.1,
    teeth: .7,
    shine: .6
  },
  tilt: {
    ruddy: .75,
    cheekW: 6.9,
    cheekY: 9.1,
    full: .6,
    hollow: 0,
    jawW: 5.15,
    jawY: 4.5,
    chinW: 1.2,
    chinY: .95,
    chinZ: 8.6,
    ex: 3.42,
    ew: 2.25,
    eu: 1.3,
    el: .78,
    ei: .5,
    eo: .78,
    tilt: .11,
    open: 1,
    wing: .5,
    by: 13.95,
    bY: 14.3,
    arch: .42,
    bt: .52,
    ry: 11.6,
    nr: 7.95,
    hump: -.6,
    ny: 9.05,
    nz: 9.95,
    nt: .72,
    nx: 1.08,
    nw: 8.35,
    my: 5.15,
    mw: 2.45,
    lu: .5,
    ll: .74,
    ms: .22,
    act: 1.15,
    rise: -.3,
    top: .2,
    back: .2,
    slope: -.35,
    quirk: .4,
    shine: .6
  },
  pipa: {
    ruddy: .6,
    skull: 7.45,
    temple: 7,
    cheekW: 6.85,
    cheekY: 9.2,
    full: .55,
    hollow: 0,
    jawW: 5.2,
    jawY: 4.5,
    chinW: 1.6,
    chinY: .95,
    chinZ: 8.35,
    ex: 3.55,
    ew: 2.12,
    eu: 1.28,
    el: .88,
    ei: .5,
    eo: .5,
    open: 1,
    by: 14.25,
    bY: 14.1,
    arch: .25,
    bt: .78,
    ry: 11.6,
    nr: 7.85,
    nb: .78,
    hump: -.35,
    ny: 8.5,
    nz: 9.95,
    nt: 1.22,
    nx: 2.05,
    nw: 7.95,
    my: 5.1,
    mw: 2.65,
    lu: .3,
    ll: .42,
    mc: .2,
    ear: 1.22,
    out: 1.75,
    act: 1.1,
    dimple: 1,
    rise: -.3,
    top: .35,
    back: .55,
    slope: -.3,
    muz: .15,
    quirk: .15,
    teeth: 1.1,
    shine: .8
  },
  ladeira: {
    temple: 6.9,
    cheekW: 6.8,
    cheekY: 10.15,
    bone: .7,
    hollow: .25,
    jawW: 4.85,
    jawY: 4.6,
    jawR: .9,
    chinW: 1.2,
    chinY: .35,
    chinZ: 8.95,
    ex: 3.45,
    ew: 2.1,
    eu: .98,
    el: .5,
    ei: .7,
    eo: 1,
    ep: .12,
    tilt: .19,
    wing: .7,
    by: 13.6,
    bY: 14.6,
    arch: .5,
    bt: .76,
    taper: .3,
    ry: 12.6,
    nr: 9,
    nb: .5,
    hump: .55,
    ny: 7.75,
    nz: 11.25,
    nt: .84,
    nx: 1.6,
    nw: 7.6,
    my: 5,
    mw: 2.3,
    lu: .62,
    ll: .92,
    bow: .65,
    mc: .04,
    ms: .16,
    ridge: .2,
    rise: .05,
    top: .2,
    back: .45,
    slope: .1,
    muz: .25,
    quirk: .3,
    teeth: .9,
    shine: 1.05
  },
  trovao: {
    ridge: 1.05,
    deep: 1,
    notch: .65,
    temple: 6.9,
    cheekW: 7.25,
    cheekY: 9.5,
    bone: .65,
    hollow: .3,
    jawW: 6.9,
    jawY: 3.7,
    jawR: .9,
    chinW: 2.9,
    chinY: .45,
    chinZ: 9,
    under: 0,
    ew: 1.8,
    eu: .76,
    el: .44,
    co: -.12,
    tilt: .05,
    by: 12.75,
    bY: 13.8,
    arch: .12,
    bt: 1.12,
    bush: .6,
    ry: 11.7,
    nr: 8.3,
    nb: .92,
    ny: 7.75,
    nz: 10.65,
    nt: 1.44,
    nx: 2.6,
    nw: 7.4,
    my: 5.05,
    mw: 3,
    lu: .68,
    ll: 1,
    mc: -.08,
    fold: .3,
    ear: .9,
    out: .8,
    rise: .1,
    top: -.15,
    back: .35,
    slope: 1.1,
    muz: .65,
    shine: 1.15,
    fresh: 0
  },
  matinee: sharedTwinFacePreset,
  midnight: sharedTwinFacePreset,
  tumbleweed: {
    ruddy: 1.5,
    deep: .2,
    cheekW: 7.15,
    cheekY: 9,
    jawW: 7.1,
    jawY: 2.9,
    jawR: 1.9,
    under: 1,
    jowl: 1,
    full: .6,
    hollow: .1,
    dent: .7,
    notch: .65,
    ex: 3.3,
    ew: 1.8,
    eu: .95,
    el: .6,
    ci: .34,
    co: -.22,
    tilt: -.12,
    open: 1,
    bag: 1,
    crow: .95,
    by: 13.7,
    bY: 13.2,
    arch: .5,
    bt: 1.3,
    bush: 1.2,
    ry: 12.5,
    nr: 9.1,
    nb: .7,
    hump: .9,
    bend: -.5,
    ny: 7.05,
    nz: 12.45,
    nt: 1.52,
    nx: 2.15,
    nw: 7.35,
    my: 4.5,
    mw: 2.6,
    lu: .24,
    ll: .46,
    mc: .05,
    fold: 1,
    ridge: .6,
    ear: 1.15,
    lobe: 1.5,
    swell: .7,
    top: -.25,
    back: -.2,
    slope: .7,
    muz: -.1,
    teeth: .8,
    shine: .6
  },
  forklift: {
    ruddy: .85,
    skull: 7.55,
    temple: 7.25,
    cheekW: 7.5,
    cheekY: 9.2,
    jawW: 7.2,
    full: .75,
    ex: 3.15,
    ew: 1.6,
    eu: .88,
    el: .52,
    ei: .5,
    eo: .5,
    tilt: -.1,
    by: 13.65,
    bY: 12.95,
    arch: .3,
    bt: .98,
    ry: 11.8,
    nr: 8.3,
    nb: .72,
    ny: 8.15,
    nz: 10.75,
    nt: 1.32,
    nx: 2.1,
    nw: 7.75,
    mw: 2.4,
    iris: .92,
    mc: .14,
    crow: .3,
    rise: .05,
    top: -.2,
    back: .1,
    slope: .5,
    boxy: .5,
    shine: .55,
    fresh: 0
  },
  blackice: {
    cheekW: 6.95,
    cheekY: 10.2,
    bone: .7,
    hollow: .5,
    jawW: 4.65,
    jawY: 4.4,
    chinW: 1,
    chinY: .2,
    chinZ: 9.1,
    ex: 3.5,
    ew: 2.12,
    eu: .72,
    el: .4,
    ei: .72,
    eo: 1.05,
    tilt: .2,
    wing: .6,
    ci: .16,
    co: .22,
    by: 12.95,
    bY: 14.15,
    arch: .18,
    bt: .58,
    ry: 12.5,
    nr: 9,
    ny: 8.05,
    nz: 10.75,
    nt: .74,
    nx: 1.25,
    mw: 2.2,
    rise: .05,
    top: .15,
    back: .45,
    slope: .25,
    teeth: .3,
    shine: .7
  },
  zero: {
    ruddy: 1.9,
    skull: 7,
    temple: 6.5,
    cheekW: 6.35,
    cheekY: 10,
    bone: .65,
    hollow: .55,
    jawW: 5.6,
    jawY: 3.6,
    jawR: .6,
    chinW: 2.2,
    chinY: .1,
    chinZ: 8.9,
    notch: .45,
    ex: 3.45,
    ew: 1.95,
    eu: .86,
    el: .56,
    ei: .45,
    eo: .45,
    ep: 0,
    tilt: -.02,
    open: .78,
    iris: .94,
    ci: .4,
    co: .1,
    by: 13.25,
    bY: 13.3,
    arch: .1,
    bt: 1.15,
    bush: .95,
    taper: .7,
    ry: 12.6,
    nr: 9,
    nb: .36,
    hump: .12,
    ny: 7.65,
    nz: 11.75,
    nt: .66,
    nx: 1.24,
    nw: 7.6,
    my: 4.7,
    mw: 2.2,
    lu: .2,
    ll: .42,
    mc: -.05,
    ridge: .5,
    act: .7,
    ear: .95,
    out: .8,
    rise: -.15,
    top: .45,
    back: -.2,
    slope: -.05,
    boxy: .7,
    muz: -.3,
    teeth: .2,
    shine: .75
  },
  extraspicy: {
    cheekW: 6.65,
    cheekY: 9.9,
    bone: .5,
    hollow: .25,
    jawW: 4.75,
    jawY: 4.4,
    chinW: 1.05,
    chinY: .4,
    chinZ: 9.1,
    ew: 2.15,
    eu: 1.04,
    el: .52,
    ei: .62,
    eo: 1,
    ep: .1,
    tilt: .21,
    wing: .8,
    ci: .14,
    co: .4,
    by: 12.95,
    bY: 14.5,
    arch: .3,
    bt: .68,
    ry: 11.8,
    nr: 8.1,
    hump: -.6,
    ny: 8.8,
    nz: 10.7,
    nt: .62,
    nx: 1.2,
    nw: 8,
    mw: 2.2,
    lu: .5,
    ll: .7,
    mc: -.05,
    act: 1.1,
    rise: -.1,
    top: .1,
    slope: -.05,
    muz: .05,
    quirk: .3,
    shine: .7
  },
  bigbatch: {
    deep: .2,
    skull: 7.45,
    cheekW: 7.6,
    cheekY: 8.7,
    full: 1.3,
    hollow: 0,
    jawW: 6.6,
    jawY: 3.9,
    under: .8,
    chinY: .35,
    ew: 1.7,
    eu: .9,
    el: .36,
    ei: .55,
    eo: .55,
    by: 13.9,
    bY: 13.4,
    arch: .6,
    bt: 1,
    ry: 11.7,
    nr: 8.1,
    hump: -.1,
    nb: .7,
    ny: 8.35,
    nz: 10.65,
    nt: 1.38,
    nx: 2.25,
    nw: 7.85,
    crow: .45,
    mw: 2.6,
    mc: .24,
    top: -.45,
    back: .1,
    slope: .15,
    boxy: .3,
    muz: .15,
    dimple: .7,
    teeth: 1.1,
    shine: .95
  },
  steam: {
    ruddy: .25,
    skull: 7.1,
    temple: 6.55,
    cheekW: 6.4,
    cheekY: 10.1,
    bone: .45,
    hollow: .2,
    jawW: 4.9,
    jawY: 3.9,
    chinW: 1.35,
    chinY: -.35,
    ew: 2.25,
    eu: .86,
    el: .46,
    ei: .8,
    eo: .95,
    ep: .16,
    tilt: .14,
    open: .72,
    iris: 1.04,
    ci: .06,
    co: .1,
    deep: .25,
    wing: .3,
    by: 13.9,
    bY: 14.15,
    arch: .3,
    bt: .6,
    nr: 8.05,
    nb: .56,
    ny: 8.05,
    nz: 10.3,
    nt: .96,
    nx: 1.58,
    nw: 7.75,
    my: 4.7,
    mw: 2.15,
    lu: .42,
    ll: .62,
    mc: .12,
    ms: .12,
    top: .4,
    back: .2,
    slope: 0,
    quirk: .25,
    teeth: .4,
    shine: .7
  },
  thorn: {
    skull: 7,
    temple: 6.3,
    cheekW: 6.5,
    cheekY: 9.9,
    bone: .85,
    hollow: 1.1,
    jawW: 5.2,
    jawY: 3.4,
    chinW: 1.5,
    chinY: -1,
    chinZ: 9.7,
    dent: .7,
    notch: .65,
    ew: 1.8,
    eu: .78,
    el: .48,
    tilt: .12,
    by: 12.8,
    bY: 14.2,
    arch: .22,
    bt: .72,
    ry: 12.5,
    nr: 9.05,
    nb: .36,
    hump: .6,
    bend: .2,
    ny: 6.7,
    nz: 12.6,
    nt: .56,
    nx: 1.25,
    nw: 7.4,
    my: 4.2,
    mw: 2.65,
    lu: .18,
    ll: .34,
    ms: .2,
    out: 1.4,
    lean: .32,
    bag: .25,
    top: .35,
    back: -.3,
    slope: .7,
    muz: -.35,
    ridge: .55,
    quirk: .35,
    teeth: 1.1,
    shine: .65
  },
  orchid: {
    temple: 6.55,
    cheekW: 6.5,
    cheekY: 10.2,
    bone: .65,
    hollow: .4,
    jawW: 4.8,
    chinW: 1.2,
    chinY: 0,
    ew: 2.12,
    eu: 1.05,
    el: .5,
    ei: .7,
    eo: .95,
    ep: .1,
    tilt: .1,
    open: .62,
    wing: .7,
    ci: .4,
    co: .46,
    by: 14.15,
    bY: 14.2,
    arch: .85,
    bt: .48,
    ry: 12.5,
    nr: 8.8,
    hump: .12,
    ny: 7.75,
    nz: 10.95,
    nt: .92,
    nx: 1.74,
    mw: 2.2,
    lu: .68,
    ll: 1,
    bow: .55,
    mc: -.08,
    top: .5,
    back: .9,
    slope: -.1,
    muz: .4,
    quirk: .2,
    teeth: .5,
    shine: 1.1,
    nb: .54,
    hole: 1.15,
    jawY: 4.2,
    chinZ: 8.9
  },
  redwood: {
    skull: 7.2,
    temple: 6.5,
    cheekW: 6.95,
    cheekY: 9.8,
    bone: .9,
    hollow: 1.1,
    jawW: 5.9,
    jawY: 2.8,
    chinY: -1.1,
    dent: 1.15,
    notch: .8,
    jowl: .4,
    ew: 1.7,
    eu: .78,
    el: .46,
    ci: .4,
    co: -.34,
    tilt: -.1,
    open: .84,
    bag: 1.15,
    crow: 1,
    fold: 1,
    ridge: .85,
    by: 13.25,
    bY: 12.95,
    arch: .42,
    bt: 1.2,
    bush: 1.35,
    ry: 12,
    nr: 8.6,
    nb: .78,
    hump: .2,
    ny: 7.1,
    nz: 11.2,
    nt: 1.42,
    nx: 2.4,
    nw: 7.25,
    my: 4.2,
    lu: .34,
    ll: .6,
    ear: 1.32,
    lobe: 2,
    out: 1.2,
    top: .3,
    back: .35,
    slope: .6,
    muz: .25,
    teeth: .6,
    shine: .7
  },
  breaker: {
    cheekW: 6.85,
    cheekY: 10.05,
    bone: .75,
    hollow: .7,
    jawW: 6.3,
    jawY: 3.8,
    jawR: .5,
    chinW: 2.35,
    chinY: .2,
    chinZ: 9.25,
    cleft: .45,
    ew: 1.9,
    eu: .74,
    el: .4,
    tilt: .09,
    by: 13,
    bY: 13.85,
    arch: .32,
    bt: .82,
    ry: 12.3,
    nr: 8.95,
    nb: .5,
    ny: 7.95,
    nz: 10.9,
    nt: .86,
    nx: 1.55,
    mw: 2.6,
    lu: .42,
    ll: .66,
    ms: .38,
    mc: .05,
    dimple: .8,
    ridge: .5,
    top: .2,
    back: .35,
    slope: .3,
    muz: .1,
    quirk: .45,
    teeth: .8,
    shine: 1.05
  },
  filament: {
    skull: 7.35,
    temple: 6.8,
    cheekW: 6.35,
    cheekY: 9.3,
    jawW: 4.45,
    jawY: 4.7,
    chinW: 1,
    chinY: .95,
    chinZ: 8.35,
    ex: 3.5,
    ew: 2.05,
    eu: 1.2,
    el: .84,
    ei: .5,
    eo: .5,
    tilt: -.07,
    open: .92,
    by: 14.3,
    bY: 13.8,
    arch: .4,
    bt: .36,
    ry: 11.7,
    nr: 8.1,
    hump: -.25,
    nb: .5,
    ny: 8.4,
    nz: 10.2,
    nt: .94,
    nx: 1.62,
    nw: 7.95,
    my: 5.15,
    mw: 1.9,
    lu: .6,
    ll: .8,
    bow: .5,
    mc: -.03,
    act: .85,
    rise: -.35,
    top: .4,
    back: .7,
    slope: -.4,
    muz: .25,
    teeth: .45,
    shine: .95
  },
  ohm: {
    skull: 7.6,
    temple: 7.3,
    cheekW: 7.2,
    cheekY: 9.5,
    bone: .35,
    hollow: .1,
    jawW: 7.15,
    jawY: 2.6,
    jawR: 1,
    chinW: 3.3,
    chinY: -.25,
    chinZ: 9.2,
    box: 3.1,
    ridge: .95,
    deep: 1,
    ex: 3.7,
    ew: 1.75,
    eu: .7,
    el: .44,
    ci: .3,
    co: -.12,
    tilt: 0,
    by: 12.95,
    bY: 13.15,
    arch: .12,
    bt: .55,
    ry: 11.9,
    nr: 8.35,
    nb: .84,
    ny: 7.9,
    nz: 10.45,
    nt: 1.38,
    nx: 2.35,
    nw: 7.6,
    my: 4.65,
    mw: 2.95,
    lu: .6,
    ll: .86,
    mc: -.12,
    act: .75,
    ear: .82,
    out: .7,
    rise: -.15,
    top: -.35,
    back: .2,
    slope: .4,
    boxy: 1,
    muz: .45,
    teeth: .3,
    shine: 1.2
  }
};
const facePresetByHead = {
  ball: "cannonball",
  oval: "lanes",
  tortoise: "whistle",
  onion: "turnstile",
  pear: "laststop",
  stone: "express",
  pencil: "antenna",
  heart: "ledge",
  apple: "satellite",
  door: "riptide",
  bell: "funnelcake",
  chestnut: "tilt",
  bulb: "pipa",
  mask: "ladeira",
  anvil: "trovao",
  petal: "matinee",
  block: "tumbleweed",
  barrel: "forklift",
  fox: "blackice",
  slab: "zero",
  kite: "extraspicy",
  dumpling: "bigbatch",
  candle: "steam",
  thistle: "thorn",
  egg: "orchid",
  trunk: "redwood",
  shield: "breaker",
  drop: "filament",
  cube: "ohm"
};
const facialFeatureGroups = [["eyes", ["ew", "eu", "el", "ei", "eo", "ep", "tilt", "open", "ci", "co", "deep", "wing"]], ["brows", ["bx", "bX", "by", "bY", "arch", "bt", "taper", "bush"]], ["nose", ["ry", "nr", "nb", "hump", "ny", "nz", "nt", "nx", "nw", "bend"]]];
const hasFaceOverride = athleteId => !!faceOverridesByAthleteId[athleteId];
const appearanceSeedForId = athleteId => {
  let hash = 11;
  for (const item of athleteId) {
    hash = (hash * 31 + item.charCodeAt(0)) % 9973;
  }
  return hash;
};
function resolveFaceMoles({
  id: athleteId,
  look: {
    face
  }
}) {
  if (face.moles || faceOverridesByAthleteId[athleteId]) {
    return face.moles ?? [];
  }
  const random = new AppearanceRandom(appearanceSeedForId(athleteId) + .5);
  const roll = random.next();
  return Array.from({
    length: roll < .45 ? 0 : roll < .85 ? 1 : 2
  }, () => [(random.next() < .5 ? -1 : 1) * random.range(1.9, 4.8), random.range(5.8, 9.4), random.range(.11, .17)]);
}
const faceYouthfulness = ({
  lines = 0
}, {
  head
}) => unitBodyValue((1.06 - lines) * (head - .94) * 4);
// Combine jaw, eye, nose and brow presets with lip thickness before adjusting for body shape, facial lines and head size.
function buildBaseFaceParameters(face, body, femininity) {
  const {
    bulk
  } = body;
  const lines = face.lines ?? 0;
  const creaseStrength = smoothBodyStep(.2, .8, lines);
  const params = {
    ...defaultFaceParameters,
    ...jawPresets[face.jaw],
    ...eyePresets[face.eyes],
    ...nosePresets[face.nose],
    ...browPresets[face.brows]
  };
  const youthfulness = faceYouthfulness(face, body);
  const heavyBlend = unitBodyValue((bulk - .55) / .45);
  const leanBlend = unitBodyValue((.4 - bulk) / .4);
  const adjust = (x, y, z = 0) => {
    params[x] = params[x] * y + z;
  };
  params.lu = mixBodyValue(.18, .72, face.lips);
  params.ll = mixBodyValue(.34, 1.02, face.lips);
  if (femininity > 0) {
    const apply = value => mixBodyValue(1, value, femininity);
    adjust("temple", 1, -.2 * femininity);
    adjust("cheekW", 1, -.22 * femininity);
    adjust("cheekY", 1, .2 * femininity);
    adjust("jawW", apply(.88));
    adjust("jawY", 1, .45 * femininity);
    adjust("chinW", apply(.74));
    adjust("chinY", 1, .3 * femininity);
    adjust("chinZ", 1, -.2 * femininity);
    adjust("ridge", apply(.3));
    adjust("dent", apply(.6));
    adjust("notch", apply(.7));
    adjust("hollow", apply(.75));
    adjust("ew", apply(1.06));
    adjust("eu", apply(1.1));
    adjust("tilt", 1, .04 * femininity);
    adjust("deep", apply(.55));
    adjust("lash", apply(1.2));
    adjust("wing", 1, .4 * femininity);
    adjust("hairs", 1, femininity);
    adjust("bt", apply(.74));
    adjust("by", 1, .35 * femininity);
    adjust("bY", 1, .45 * femininity);
    adjust("arch", 1, .12 * femininity);
    adjust("bush", apply(.4));
    adjust("slope", 1, -.25 * femininity);
    adjust("back", 1, .3 * femininity);
    adjust("nb", apply(.86));
    adjust("nt", apply(.84));
    adjust("nx", apply(.86));
    adjust("nz", 1, -.25 * femininity);
    adjust("hump", 1, -.15 * femininity);
    adjust("mw", apply(.93));
    adjust("lu", apply(1.12));
    adjust("ll", apply(1.1));
    adjust("bow", 1, .15 * femininity);
    adjust("fold", apply(.5));
  }
  adjust("full", 1, .8 * heavyBlend + .35 * youthfulness);
  adjust("under", 1, .7 * heavyBlend + .4 * lines);
  adjust("jawW", 1, .45 * heavyBlend - .3 * leanBlend);
  adjust("cheekW", 1, .35 * heavyBlend - .15 * leanBlend);
  adjust("hollow", 1 - heavyBlend, .25 * leanBlend + .3 * lines);
  adjust("nt", 1, .12 * heavyBlend + .1 * lines);
  adjust("nx", 1, .12 * heavyBlend + .1 * lines);
  adjust("ny", 1, -.35 * lines);
  adjust("jowl", 1, .8 * creaseStrength);
  adjust("dent", 1, .6 * lines);
  adjust("notch", 1, .25 * lines);
  adjust("fold", 1, .95 * creaseStrength);
  adjust("bag", 1, .95 * creaseStrength);
  adjust("crow", 1, .95 * creaseStrength);
  adjust("line", 1, creaseStrength);
  adjust("fresh", 1, (1 - smoothBodyStep(.1, .5, lines)) * mixBodyValue(.6, 1, Math.max(femininity, youthfulness)));
  adjust("co", 1, -.35 * lines);
  adjust("tilt", 1, -.08 * lines);
  adjust("bush", 1, .6 * lines);
  adjust("ear", 1, .16 * lines);
  adjust("lobe", 1, .7 * lines);
  adjust("shine", 1 - .25 * lines);
  adjust("ew", 1, .1 * youthfulness);
  adjust("eu", 1, .14 * youthfulness);
  adjust("chinY", 1, .4 * youthfulness);
  adjust("nz", 1, -.25 * youthfulness);
  adjust("ny", 1, .2 * youthfulness);
  adjust("hump", 1, -.2 * youthfulness);
  adjust("by", 1, .25 * youthfulness);
  adjust("bY", 1, .2 * youthfulness);
  adjust("slope", 1, -.3 * youthfulness);
  adjust("rise", 1, -.2 * youthfulness);
  adjust("hollow", 1 - youthfulness);
  return params;
}
// Apply built-in overrides, a custom head preset or seeded variation in that priority order, then apply individual feature edits and the vertical shift.
function resolveFaceParameters(athlete, femininity) {
  const {
    face
  } = athlete.look;
  const lines = face.lines ?? 0;
  const params = buildBaseFaceParameters(face, athlete.body, femininity);
  const youthfulness = faceYouthfulness(face, athlete.body);
  const adjust = (x, y, z = 0) => {
    params[x] = params[x] * y + z;
  };
  if (faceOverridesByAthleteId[athlete.id]) {
    Object.assign(params, faceOverridesByAthleteId[athlete.id]);
  } else if (face.head) {
    blendHeadPreset(params, athlete, femininity, facePresetByHead[face.head]);
  } else {
    const appearanceRandom = new AppearanceRandom(appearanceSeedForId(athlete.id));
    const apply = value => {
      const value2 = appearanceRandom.range(-1, 1);
      const value3 = Math.sign(value2) * Math.sqrt(Math.abs(value2));
      for (const item2 of Object.keys(value)) {
        params[item2] += value3 * value[item2];
      }
    };
    apply({
      chinY: -.6,
      my: -.35,
      ny: -.2,
      nw: -.15,
      top: .3,
      cheekW: -.2,
      temple: -.15,
      jawW: -.2
    });
    apply({
      jawW: .35,
      chinW: .35,
      jawY: -.4,
      cheekY: -.35,
      temple: -.25,
      skull: -.15
    });
    for (const [faceVariationAmplitude, faceVariationAmplitude2] of faceVariationAmplitudes) {
      params[faceVariationAmplitude] += appearanceRandom.range(-faceVariationAmplitude2, faceVariationAmplitude2);
    }
    const apply2 = (x, y, z, w) => {
      const value = appearanceRandom.next();
      const value2 = appearanceRandom.range(z, w);
      if (value < y) {
        params[x] += value2;
      }
    };
    apply2("bend", .3, -.45, .45);
    apply2("quirk", .45, .1, .45);
    apply2("dimple", .4, .5, 1);
    apply2("cleft", .35 * (1 - femininity), .4, 1);
    apply2("swell", .15 * (1 - femininity), .4, .9);
    apply2("gap", .12, 1, 1);
    apply2("chip", .08, 1, 1);
    for (const item of ["hollow", "bone", "notch", "ruddy", "bush"]) {
      params[item] = Math.max(0, params[item]);
    }
  }
  params.fresh = unitBodyValue(params.fresh);
  adjust("deep", 1 - .6 * params.fresh);
  const softening = Math.max(.85 * femininity, youthfulness) * (1 - lines);
  if (softening > 0) {
    adjust("chinY", 1, .4 * softening);
    adjust("jawY", 1, .25 * softening);
    adjust("my", 1, .14 * softening);
    adjust("hollow", 1 - .6 * softening);
    adjust("notch", 1 - .45 * softening);
    adjust("bone", 1 - .3 * softening);
    adjust("full", 1, .22 * softening);
    adjust("ew", 1 + .05 * softening);
    adjust("eu", 1 + .14 * softening);
    adjust("el", 1 + .1 * softening);
    adjust("nz", 1, -.25 * softening);
    adjust("ny", 1, .12 * softening);
    adjust("nb", 1 - .08 * softening);
    adjust("lu", 1 + .08 * softening);
    adjust("ll", 1 + .08 * softening);
  }
  const creaseMask = smoothBodyStep(.2, .36, lines);
  adjust("fold", creaseMask);
  adjust("bag", creaseMask);
  adjust("crow", creaseMask);
  const {
    cheeks = 0,
    eyeGap = 0,
    ears = 0,
    teeth
  } = face;
  const fullerCheeks = Math.max(0, cheeks);
  const hollowerCheeks = Math.max(0, -cheeks);
  if (cheeks) {
    adjust("full", 1 - hollowerCheeks, .8 * fullerCheeks);
    adjust("hollow", 1 - fullerCheeks, .8 * hollowerCheeks);
    adjust("cheekW", 1, .25 * fullerCheeks - .12 * hollowerCheeks);
  }
  if (eyeGap) {
    params.ex = clampBodyValue(params.ex + .34 * eyeGap, 2.95, 3.95);
  }
  adjust("ear", 1 + .26 * ears);
  adjust("out", 1 + .4 * ears);
  if (teeth) {
    params.gap = teeth === "gap" ? 1 : 0;
    params.chip = teeth === "chip" ? 1 : 0;
  }
  params.ey += params.rise;
  params.by += params.rise;
  params.bY += params.rise;
  params.ry += params.rise;
  return params;
}
// Adapt the donor face to the target build, keep separately chosen eye, brow and nose parameters, and add seeded variation if those features or the jaw differ.
function blendHeadPreset(params, {
  id: athleteId,
  look: {
    face
  },
  body
}, femininity, donorId) {
  const donor = getAthlete(donorId);
  const donorFace = donor.look.face;
  const donorOverrides = faceOverridesByAthleteId[donorId];
  const donorBase = buildBaseFaceParameters(donorFace, donor.body, chestBlendForBody(donor.body));
  const adaptedBase = buildBaseFaceParameters({
    ...donorFace,
    lines: face.lines,
    lips: face.lips
  }, body, femininity);
  const changedFeatureKeys = new Set(facialFeatureGroups.flatMap(([value, value2]) => face[value] === donorFace[value] ? [] : value2));
  const featuresAndJawMatch = !changedFeatureKeys.size && face.jaw === donorFace.jaw;
  const random = new AppearanceRandom(appearanceSeedForId(athleteId));
  for (const item of Object.keys(params)) {
    if (!changedFeatureKeys.has(item)) {
      params[item] = (donorOverrides[item] ?? donorBase[item]) + adaptedBase[item] - donorBase[item] + .5 * (params[item] - adaptedBase[item]);
    }
  }
  params.ruddy = Math.min(params.ruddy, .8);
  if (!featuresAndJawMatch) {
    for (const [faceVariationAmplitude, faceVariationAmplitude2] of faceVariationAmplitudes) {
      params[faceVariationAmplitude] += (changedFeatureKeys.has(faceVariationAmplitude) ? 1 : .6) * random.range(-faceVariationAmplitude2, faceVariationAmplitude2);
    }
    for (const item2 of ["hollow", "bone", "notch", "ruddy", "bush"]) {
      params[item2] = Math.max(0, params[item2]);
    }
  }
}

export { appearanceSeedForId, hasFaceOverride, resolveFaceMoles, resolveFaceParameters }
