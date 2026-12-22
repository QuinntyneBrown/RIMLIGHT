// Distribute folds along the hips, knees and ankles. See issues 075.

import { mixBodyValue } from './fields.js'

const garmentHalfTurn = Math.PI;
const hardwareTint = "#dfe6ea";
const legFitAtAngle = (widths, angle) => {
  const sine = Math.sin(angle);
  const cosine = Math.cos(angle);
  return sine * sine * (sine > 0 ? widths.out : widths.inn) + cosine * cosine * (cosine > 0 ? widths.front : widths.back) + (sine > 0 ? widths.edge * 4 * sine * sine * cosine * cosine : 0);
};
const varyFold = (random, center, spread) => center + random.range(-spread, spread);
const foldAnchors = [[.95, -.55, .015], [1.05, .34, .035], [1.4, 1.2, .06], [2.05, 2.05, .05], [2.6, 2.9, .07], [3.3, 3.9, .085]];
const openLegFolds = (random, end, width) => {
  const value = random.next() < .6 ? 0 : 1;
  const value2 = 2 + Math.floor(random.range(0, 3.99));
  return foldAnchors.map(([item, item2, item3], index) => {
    const value3 = index === value ? 1.3 : index === value2 ? 1 : random.range(.4, .7);
    return {
      from: [varyFold(random, item, .14), varyFold(random, item3, .012)],
      to: [varyFold(random, item2, .17), end],
      w: width * mixBodyValue(.8, 1.2, value3),
      d: value3,
      bow: random.range(-.012, .012),
      kind: "open"
    };
  });
};
const diagonalLegFold = (random, y, width, depth) => {
  const value = random.next() < .5 ? 1 : -1;
  const value2 = random.range(.008, .024) * value;
  return {
    from: [varyFold(random, .45 + .25 * value, .2), y + value2],
    to: [varyFold(random, 2.45 + .25 * value, .2), y - value2],
    w: width,
    d: depth,
    bow: random.range(-.012, -.004),
    kind: "even"
  };
};
const pairedLegFolds = (random, y) => [{
  from: [varyFold(random, .1, .2), y - .012],
  to: [varyFold(random, 1.9, .2), y + .014],
  w: .02,
  d: 1,
  bow: -.008,
  kind: "even"
}, {
  from: [varyFold(random, 1.1, .2), y + .052],
  to: [varyFold(random, 2.9, .2), y + .022],
  w: .017,
  d: .85,
  bow: -.006,
  kind: "even"
}];
const hemFolds = (random, end, width, count) => {
  const value = random.range(0, 6.28);
  return Array.from({
    length: count
  }, (first, second) => {
    const value2 = value + (second + random.range(-.25, .25)) * 6.28 / count;
    return {
      from: [value2 + random.range(-.12, .12), end - random.range(.05, .085)],
      to: [value2, end],
      w: width * random.range(.8, 1.2),
      d: random.range(.4, .7),
      kind: "open"
    };
  });
};
const hipFolds = (random, width) => [{
  from: [-1.25, varyFold(random, .06, .005)],
  to: [varyFold(random, .35, .25), varyFold(random, .028, .012)],
  w: width,
  d: random.range(.6, .95),
  bow: .008
}, {
  from: [-1.15, varyFold(random, .078, .005)],
  to: [varyFold(random, .15, .25), varyFold(random, .09, .012)],
  w: width,
  d: random.range(.5, .85),
  bow: .006
}, {
  from: [4.3, varyFold(random, .064, .005)],
  to: [varyFold(random, 2.7, .25), varyFold(random, .045, .012)],
  w: width * 1.2,
  d: random.range(.6, .95),
  bow: -.01
}];
const frontTrouserFolds = (random, width, z) => [{
  from: [-1.05, varyFold(random, .056, .004)],
  to: [varyFold(random, 1.25, .15), varyFold(random, -.006, .006)],
  w: width * 1.15,
  d: 1.35,
  bow: .012,
  kind: "even"
}, {
  from: [-.95, varyFold(random, .086, .004)],
  to: [varyFold(random, 1.2, .2), varyFold(random, .036, .008)],
  w: width,
  d: 1.05,
  bow: .012
}, {
  from: [-.85, varyFold(random, .12, .006)],
  to: [varyFold(random, .95, .2), varyFold(random, .085, .01)],
  w: width,
  d: .75,
  bow: .01
}, {
  from: [varyFold(random, 1, .15), .004],
  to: [varyFold(random, 2.7, .2), varyFold(random, .082, .012)],
  w: width * 1.2,
  d: .95,
  bow: -.012
}, {
  from: [varyFold(random, 1.15, .15), .045],
  to: [varyFold(random, 2.6, .2), varyFold(random, z ? .17 : .14, .012)],
  w: width * 1.2,
  d: .75,
  bow: -.012
}];
const backKneeFolds = (random, y, width) => [{
  from: [1.95, varyFold(random, y - .03, .004)],
  to: [4.3, varyFold(random, y - .024, .006)],
  w: width * 1.1,
  d: 1.1,
  bow: .006,
  kind: "even"
}, {
  from: [1.8, varyFold(random, y - .004, .004)],
  to: [4.4, varyFold(random, y + .002, .006)],
  w: width * 1.2,
  d: 1.5,
  bow: .006,
  kind: "even"
}, {
  from: [1.95, varyFold(random, y + .026, .004)],
  to: [4.25, varyFold(random, y + .02, .006)],
  w: width * 1.1,
  d: 1.2,
  bow: .006,
  kind: "even"
}, {
  from: [.55, y - .004],
  to: [varyFold(random, 2.2, .2), varyFold(random, y - .075, .01)],
  w: width * 1.4,
  d: .75,
  bow: -.01
}, {
  from: [.55, y + .012],
  to: [varyFold(random, 2.1, .2), varyFold(random, y + .08, .01)],
  w: width * 1.4,
  d: .75,
  bow: .01
}, {
  from: [-.55, y - .004],
  to: [varyFold(random, -1.8, .2), varyFold(random, y - .07, .01)],
  w: width * 1.3,
  d: .65,
  bow: .01
}, {
  from: [-.55, y + .012],
  to: [varyFold(random, -1.8, .2), varyFold(random, y + .075, .01)],
  w: width * 1.3,
  d: .65,
  bow: -.01
}];
const sideKneeFolds = (random, y, width) => [{
  from: [2.1, varyFold(random, y - .004, .004)],
  to: [4.1, varyFold(random, y + .004, .006)],
  w: width,
  d: .9,
  bow: .004,
  kind: "even"
}, {
  from: [2.2, varyFold(random, y + .022, .004)],
  to: [3.9, varyFold(random, y + .016, .006)],
  w: width,
  d: .75,
  bow: .004,
  kind: "even"
}, {
  from: [2.5, varyFold(random, y - .016, .006)],
  to: [varyFold(random, .6, .2), varyFold(random, y - .06, .012)],
  w: width * 1.5,
  d: random.range(.65, .95),
  bow: -.008
}, {
  from: [2.4, varyFold(random, y + .028, .006)],
  to: [varyFold(random, .35, .2), varyFold(random, y + .055, .012)],
  w: width * 1.5,
  d: random.range(.65, 1),
  bow: .01
}, {
  from: [-2.4, varyFold(random, y + .022, .006)],
  to: [varyFold(random, -.5, .2), varyFold(random, y + .05, .01)],
  w: width * 1.3,
  d: random.range(.5, .85),
  bow: -.008
}];
const ankleFolds = (random, end, step, count, width) => Array.from({
  length: count
}, (first, second) => {
  const value = second * 2.3 + random.range(-.4, .4);
  const value2 = random.range(1.1, 1.6);
  const value3 = random.range(.004, .011) * (second % 2 ? 1 : -1);
  const value4 = end - step * second * (1 + .12 * second);
  return {
    from: [value - value2, value4 - value3],
    to: [value + value2, value4 + value3],
    w: width * (1 + .1 * second),
    d: 1.05 - .6 * second / count,
    bow: random.range(-.008, .002),
    kind: "even"
  };
});

export { ankleFolds, backKneeFolds, diagonalLegFold, frontTrouserFolds, garmentHalfTurn, hardwareTint, hemFolds, hipFolds, legFitAtAngle, openLegFolds, pairedLegFolds, sideKneeFolds, varyFold }
