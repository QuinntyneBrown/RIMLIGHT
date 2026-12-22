// Shirt and sleeve fold placement and flex weights. See issues 075.

import { AppearanceRandom, mixBodyValue, smoothBodyStep } from './fields.js'
import { makeFoldLayout } from './folds.js'
import { torsoLevel } from './fabric.js'
import { elbowFlex, raisedArmFlex, rightFlexFlag, spineFlex } from './flex.js'

const foldHalfTurn = Math.PI;
function shirtFolds(layout) {
  const value = layout.rnd.next();
  const value2 = value < .5 ? 1 : -1;
  const appearanceRandom = new AppearanceRandom(value * 61);
  const rounded = Math.floor(appearanceRandom.next() * 3);
  const matches = rounded === 1;
  const matches2 = rounded === 2;
  const {
    hem,
    belly,
    fem,
    end
  } = layout;
  const {
    many
  } = layout.hand;
  const {
    folds,
    draw
  } = makeFoldLayout(layout.at, layout.hand, appearanceRandom, layout.scale, 1);
  const matches3 = belly > .4;
  const matches4 = end === "short";
  const value3 = hem(0);
  const value4 = end === "band" ? value3 + .1 : value3;
  const value5 = layout.sleeved ? 1 : .8;
  const value6 = end === "free" || matches4;
  const to = value6 ? 1 : .35;
  const value7 = value6 ? 1.5 : 1;
  const value8 = torsoLevel(end === "band" ? .548 : .59);
  const value9 = matches3 ? torsoLevel(.592) : matches4 ? torsoLevel(.742) : fem > .5 ? torsoLevel(.7) : torsoLevel(.688);
  const value10 = matches3 ? .62 : mixBodyValue(.46, .4, fem);
  for (const item of [1, -1]) {
    const value11 = item === value2 ? 1 : .8;
    if (value4 < value9 - .06) {
      draw([item * value10, value9], [item * value10 * 1.16, value4], {
        w: [.55, 1.4],
        h: .95 * value7 * value11,
        drop: [item, 0],
        to,
        top: .86,
        line: .55,
        bow: .04
      });
    }
    draw([item * .98, matches3 ? torsoLevel(.6) : mixBodyValue(torsoLevel(.62), value9, .3)], [item * 1.1, value4], {
      w: [.5, 1.2],
      h: .8 * value7,
      drop: [-item, 0],
      to,
      top: .85,
      line: .5,
      maybe: .55 + .45 * many
    });
  }
  draw([.09 * value2, mixBodyValue(value9, value4, .35)], [-.05 * value2, value4], {
    w: [.5, 1.1],
    h: .6 * value7,
    drop: [value2, 0],
    to,
    top: .9,
    line: .4,
    maybe: .3 + .6 * many
  });
  if (matches) {
    draw([foldHalfTurn - value2 * .86, torsoLevel(.742)], [foldHalfTurn + value2 * .9, torsoLevel(.655)], {
      w: [.6, 1],
      h: .95,
      bow: .1,
      top: .42,
      line: .6,
      both: .2
    });
    if (!matches4) {
      draw([foldHalfTurn - value2 * .5, torsoLevel(.69)], [foldHalfTurn + value2 * 1.05, torsoLevel(.598)], {
        w: [.55, .9],
        h: .85,
        bow: .1,
        top: .5,
        line: .55
      });
    }
  } else if (draw([foldHalfTurn - .85, torsoLevel(.752)], [foldHalfTurn + .8, torsoLevel(.755)], {
    w: [.7, .7],
    h: .55,
    bow: .13,
    top: .5,
    line: .3,
    both: .5
  }), matches2) {
    for (const item2 of [value2, -value2]) {
      draw([foldHalfTurn - item2 * .2, torsoLevel(.73)], [foldHalfTurn - item2 * .14, Math.max(value4, torsoLevel(.56))], {
        w: [.45, 1],
        h: .7,
        drop: [item2, 0],
        top: .7,
        line: .4,
        bow: .03,
        maybe: item2 === value2 ? 1 : .5
      });
    }
  } else {
    if (!matches4) {
      draw([foldHalfTurn - .66, torsoLevel(.716)], [foldHalfTurn + .6, torsoLevel(.72)], {
        w: [.8, .8],
        h: .75,
        bow: .17,
        top: .5,
        line: .45,
        both: .3
      });
    }
  }
  for (const item3 of [1, -1]) {
    draw([foldHalfTurn - item3 * .52, torsoLevel(.69)], [foldHalfTurn - item3 * .44, value4], {
      w: [.55, 1.35],
      h: .9 * value7 * (item3 === value2 ? 1 : .8),
      drop: [item3, 0],
      to,
      top: .85,
      line: .5,
      bow: .05
    });
    draw([foldHalfTurn - item3 * 1.02, torsoLevel(.61)], [foldHalfTurn - item3 * 1.12, value4], {
      w: [.5, 1.2],
      h: .75 * value7,
      drop: [item3, 0],
      to,
      top: .85,
      line: .45,
      maybe: .5 + .5 * many
    });
  }
  for (const item4 of [1, -1]) {
    for (const item5 of [0, 1]) {
      const apply = value25 => item5 ? foldHalfTurn - item4 * value25 : item4 * value25;
      const value12 = item5 ? .742 : fem > .5 ? .738 : .748;
      const value13 = appearanceRandom.range(-.05, .34);
      const value14 = appearanceRandom.next();
      draw([apply(1.2), torsoLevel(.717)], [apply(.36 + value13), torsoLevel(value12)], {
        w: [.85, .5],
        h: .8 * value5,
        bow: .08,
        from: .55,
        top: .22,
        line: .75,
        maybe: value14 < .3 ? 0 : 1
      });
      draw([apply(1.3), torsoLevel(.692)], [apply((matches3 ? .6 : .3) + .3 - value13), torsoLevel(matches4 ? .7 : matches === (item4 === value2) ? .652 : .672)], {
        w: [1, .55],
        h: 1.05 * value5,
        bow: .1,
        from: .6,
        top: .26,
        line: .9,
        maybe: value14 > .78 ? 0 : 1
      });
      if (!matches4) {
        draw([apply(1.42), torsoLevel(.668)], [apply(.84), torsoLevel(.612)], {
          w: [.9, .55],
          h: .85,
          bow: .09,
          from: .4,
          top: .35,
          line: .7,
          maybe: .45 + .5 * many
        });
      }
    }
  }
  if (matches3) {
    for (const item6 of [value2, -value2]) {
      const value15 = item6 === value2 ? 1 : .75;
      draw([item6 * 1.5, torsoLevel(.66)], [item6 * .52, torsoLevel(.634)], {
        w: [.9, .45],
        h: 1.05 * value15,
        bow: .12,
        from: .5,
        top: .3,
        line: .85
      });
      draw([item6 * 1.6, torsoLevel(.612)], [item6 * .7, torsoLevel(.606)], {
        w: [.95, .5],
        h: 1.2 * value15,
        bow: .11,
        from: .55,
        top: .28,
        line: .95
      });
    }
  }
  if (layout.pull) {
    const [pull, pull2] = layout.pull;
    const value16 = torsoLevel(.583);
    for (const item7 of [1, -1]) {
      draw([pull + item7 * pull2 * .45, value16 + .01], [pull + item7 * (pull2 + 1.15), torsoLevel(.525)], {
        w: [.55, 1],
        h: 1.15,
        bow: .12,
        from: .7,
        top: .3,
        line: 1
      });
      draw([pull + item7 * pull2 * .75, value16], [pull + item7 * (pull2 + .8), torsoLevel(.485)], {
        w: [.5, 1],
        h: 1.2,
        bow: .1,
        from: .8,
        top: .35,
        line: 1
      });
      draw([pull + item7 * pull2 * .2, value16 + .02], [pull + item7 * (pull2 + .95), torsoLevel(.575)], {
        w: [.5, .8],
        h: .85,
        bow: .1,
        from: .6,
        top: .3,
        line: .8
      });
    }
  }
  if (end === "tuck" || layout.pull) {
    const [value17, value18] = layout.pull ?? [0, foldHalfTurn];
    const rounded2 = Math.round(4 + value18 * 3.4);
    for (let index = 0; index < rounded2; index++) {
      const value19 = value17 + value18 * (2 * (index + .5) / rounded2 - 1) + layout.rnd.range(-.09, .09);
      draw([value19, torsoLevel(.578)], [value19 + layout.rnd.range(-.16, .16), torsoLevel(layout.rnd.range(.622, .655))], {
        w: [.42, .34],
        h: layout.rnd.range(.5, .85),
        drop: [index % 2 ? 1 : -1, 0],
        from: .9,
        top: .12,
        line: .75
      });
    }
  }
  if (matches4) {
    return folds;
  }
  for (const item8 of [value2, -value2]) {
    const value20 = item8 === value2 ? 1 : .72;
    const value21 = value8 + (item8 === value2 ? 0 : .03);
    const value22 = end === "band" ? .7 : 1;
    draw([item8 * 1.72, value21 + .045], [item8 * (matches3 ? 1 : .68), value21 - .035 * value22], {
      w: [.85, .5],
      h: 1.2 * value20,
      bow: .1,
      from: .75,
      top: .24,
      line: 1
    });
    draw([item8 * 1.66, value21 - .045 * value22], [item8 * (matches3 ? 1.12 : .94), value21 + .012], {
      w: [.8, .45],
      h: 1.05 * value20,
      bow: .12,
      from: .8,
      top: .2,
      line: .9
    });
    if (end === "free") {
      draw([item8 * 1.74, value21 - .12], [item8 * .96, value21 - .165], {
        w: [.8, .5],
        h: .95 * value20,
        bow: .12,
        from: .7,
        top: .25,
        line: .8,
        maybe: item8 === value2 ? 1 : .5
      });
    }
    const value23 = matches2 ? .04 * value22 : matches && item8 !== value2 ? .025 * value22 : 0;
    const value24 = matches2 ? .62 : matches && item8 === value2 ? -.35 : -.12;
    draw([foldHalfTurn - item8 * 1.36, value21 + .03 - value23], [foldHalfTurn - item8 * value24, value21 - .02 * value22 - value23], {
      w: [.85, .6],
      h: 1.15 * value20,
      bow: .13,
      from: .35,
      top: .4,
      line: .95,
      maybe: matches && item8 !== value2 ? .35 : 1
    });
    draw([foldHalfTurn - item8 * 1.3, value21 - .05 * value22 - value23], [foldHalfTurn - item8 * (.3 + .4 * appearanceRandom.next()), value21 - .075 * value22 - value23], {
      w: [.8, .5],
      h: 1 * value20,
      bow: .14,
      from: .4,
      top: .36,
      line: .85,
      maybe: .5 + .5 * many
    });
  }
  return folds;
}
function shirtBends(layout) {
  const {
    folds,
    draw
  } = makeFoldLayout(layout.at, layout.hand, layout.rnd, layout.scale);
  const value = layout.rnd.next() < .5 ? 1 : -1;
  const matches = layout.belly > .4;
  const value2 = layout.hem(0);
  const matches2 = layout.end === "short";
  (matches2 ? [torsoLevel(.725), torsoLevel(.7)] : matches ? [torsoLevel(.655), torsoLevel(.605), torsoLevel(.565)] : [torsoLevel(.672), torsoLevel(.636), torsoLevel(.6), torsoLevel(.562)]).forEach((item3, index) => {
    if (item3 < value2 + .03) {
      return;
    }
    const value4 = index % 2 ? -value : value;
    draw([value4 * .98, item3 + .05], [-value4 * .66, item3 - .004], {
      w: [1.05, .7],
      h: [1.35, 1.75, 1.6, 1.2][index],
      bow: .12,
      from: .25,
      top: .42,
      line: 1
    });
    draw([-value4 * 1.02, item3 + .012], [-value4 * .05, item3 + .034], {
      w: [.8, .45],
      h: 1,
      bow: .12,
      from: .35,
      top: .3,
      line: .8
    });
  });
  for (const item of [1, -1]) {
    draw([foldHalfTurn - item * .62, torsoLevel(.752)], [foldHalfTurn - item * .18, Math.max(value2 + .02, torsoLevel(.585))], {
      w: [.7, .9],
      h: .65,
      bow: .05,
      both: .6,
      top: .45,
      line: .45,
      drop: [item, 0]
    });
    for (const item2 of [0, 1]) {
      const apply = value4 => item2 ? foldHalfTurn - item * value4 : item * value4;
      const value3 = item2 ? .85 : 1;
      if (!matches2) {
        draw([apply(.86), Math.max(value2, torsoLevel(.5))], [apply(1.46), torsoLevel(.705)], {
          w: [1, .55],
          h: 1.15 * value3,
          bow: .07,
          to: .55,
          from: .15,
          top: .72,
          line: .85,
          drop: [item2 ? item : -item, 0]
        });
      }
      draw([apply(1.08), matches2 ? value2 : torsoLevel(.565)], [apply(1.55), torsoLevel(.712)], {
        w: [.9, .5],
        h: 1.05 * value3,
        bow: .05,
        to: .6,
        from: .2,
        top: .75,
        line: .8,
        drop: [item2 ? item : -item, 0]
      });
    }
  }
  return folds;
}
function writeTorsoFlex(angle, level, waist, out) {
  const sine = Math.sin(angle);
  const value = Math.abs(sine);
  const value2 = smoothBodyStep(torsoLevel(.735), torsoLevel(.69), level);
  if (value > .72) {
    const value3 = smoothBodyStep(.72, .84, value) * value2;
    out[0] = sine > 0 ? raisedArmFlex : raisedArmFlex + rightFlexFlag;
    out[1] = value3;
    out[2] = 1 - .75 * value3;
    out[4] = .034 * value3 * smoothBodyStep(.42, 0, level - waist);
    return;
  }
  const matches = Math.cos(angle) > 0;
  const value4 = smoothBodyStep(.72, .58, value) * value2 * (matches ? smoothBodyStep(-.02, .09, level - waist) : 1);
  out[0] = spineFlex;
  out[1] = value4;
  out[2] = 1 - (matches ? .55 : .8) * value4;
}
function gatheredFolds(at, style, random, scale, start, end, height) {
  const {
    folds,
    draw
  } = makeFoldLayout(at, style, random, scale);
  const value = 9;
  for (let index = 0; index < value; index++) {
    const value2 = (index + random.range(-.25, .25)) / value * foldHalfTurn * 2;
    const value3 = Math.sin(value2) < 0 ? -1 : 1;
    draw([value2, mixBodyValue(start, end, random.range(.05, .3))], [value2 + random.range(-.1, .1), end], {
      w: [.6, 1.2],
      h: height * random.range(.7, 1.1),
      drop: [value3, 0],
      from: .3,
      to: 1,
      top: .9,
      line: .5
    });
  }
  return folds;
}
function sleeveFolds(layout) {
  const {
    to,
    elbow,
    cuff
  } = layout;
  const {
    many
  } = layout.hand;
  const {
    folds,
    draw
  } = makeFoldLayout(layout.at, layout.hand, layout.rnd, layout.scale);
  const matches = to > elbow * 1.2;
  const value = matches ? elbow : to;
  if (!matches) {
    draw([.45, value * .42], [.36, value], {
      w: [.55, 1.05],
      h: .8,
      drop: [-1, 0],
      to: 1,
      top: .9,
      line: .5
    });
    draw([1.7, value * .5], [1.76, value], {
      w: [.5, 1.05],
      h: .75,
      drop: [1, 0],
      to: 1,
      top: .9,
      line: .5,
      maybe: .4 + .6 * many
    });
    draw([2.75, value * .4], [2.85, value], {
      w: [.55, 1.05],
      h: .85,
      drop: [1, 0],
      to: 1,
      top: .9,
      line: .5
    });
  }
  draw([-1, value * .26], [.95, value * .1], {
    w: [.8, .45],
    h: .8,
    bow: .1,
    from: .6,
    top: .25,
    line: .7
  });
  draw([-1.15, value * .44], [.98, value * (matches ? .62 : .74)], {
    w: [.95, .55],
    h: 1,
    bow: .1,
    from: .6,
    top: .3,
    line: .9
  });
  draw([-2.1, value * .3], [-4.1, value * .14], {
    w: [.85, .45],
    h: .8,
    bow: .1,
    from: .6,
    top: .25,
    line: .7
  });
  draw([-2, value * .48], [-4, value * (matches ? .66 : .78)], {
    w: [.95, .55],
    h: .95,
    bow: .1,
    from: .6,
    top: .3,
    line: .85
  });
  if (!matches) {
    return folds;
  }
  const value2 = .024 * layout.scale * 1.93;
  draw([-1.25, elbow - 1.5 * value2], [1.05, elbow - .55 * value2], {
    w: [.8, .45],
    h: 1.05,
    bow: .12,
    from: .2,
    top: .35,
    line: .95
  });
  draw([1.35, elbow + .1 * value2], [-.95, elbow + .55 * value2], {
    w: [.85, .45],
    h: 1.15,
    bow: .12,
    from: .2,
    top: .35,
    line: 1
  });
  draw([-1.2, elbow + 1.5 * value2], [1.1, elbow + 2.1 * value2], {
    w: [.8, .45],
    h: .95,
    bow: .12,
    from: .2,
    top: .35,
    line: .85,
    maybe: .5 + .5 * many
  });
  draw([2.6, elbow - 1.1 * value2], [1.2, elbow + 1.4 * value2], {
    w: [.7, .4],
    h: .7,
    bow: .08,
    top: .4,
    line: .6,
    maybe: .4 + .5 * many
  });
  draw([1.9, elbow + 2.6 * value2], [-.4, mixBodyValue(elbow, to, .62)], {
    w: [.7, .5],
    h: .75,
    bow: .06,
    top: .45,
    line: .6
  });
  if (!cuff) {
    return folds;
  }
  const value3 = to - .021 * layout.scale * 1.93;
  draw([-2.4, value3 - 3.1 * value2], [-.2, value3 - 2.6 * value2], {
    w: [.8, .5],
    h: .95,
    bow: .12,
    top: .4,
    line: .8,
    maybe: .45 + .5 * many
  });
  draw([1, value3 - 2.5 * value2], [3.4, value3 - 2 * value2], {
    w: [.85, .5],
    h: 1.05,
    bow: .12,
    top: .4,
    line: .9
  });
  draw([2.3, value3 - 1.55 * value2], [-.5, value3 - 1.2 * value2], {
    w: [.9, .55],
    h: 1.25,
    bow: .1,
    top: .45,
    line: 1
  });
  draw([-1.5, value3 - 1.1 * value2], [1, value3 - .55 * value2], {
    w: [.9, .55],
    h: 1.2,
    bow: .1,
    top: .45,
    line: 1
  });
  draw([-2, value3 - .7 * value2], [-4.3, value3 - .4 * value2], {
    w: [.9, .55],
    h: 1.1,
    bow: .1,
    top: .45,
    line: .9
  });
  return folds;
}
function sleeveBends(layout) {
  const {
    elbow
  } = layout;
  const {
    folds,
    draw
  } = makeFoldLayout(layout.at, layout.hand, layout.rnd, layout.scale);
  const value = .024 * layout.scale * 1.93;
  draw([-1.35, elbow - 2.1 * value], [1.15, elbow - 1.35 * value], {
    w: [.85, .5],
    h: 1.35,
    bow: .12,
    from: .25,
    top: .35,
    line: .9
  });
  draw([1.45, elbow - .5 * value], [-1.2, elbow - .1 * value], {
    w: [.95, .5],
    h: 1.9,
    bow: .12,
    from: .25,
    top: .38,
    line: 1
  });
  draw([-1.4, elbow + .9 * value], [1.3, elbow + 1.05 * value], {
    w: [.95, .5],
    h: 1.9,
    bow: .12,
    from: .25,
    top: .38,
    line: 1
  });
  draw([1.35, elbow + 2.2 * value], [-1.05, elbow + 2.5 * value], {
    w: [.85, .5],
    h: 1.3,
    bow: .12,
    from: .25,
    top: .35,
    line: .85
  });
  for (const [item, item2] of [[1.4, -1], [1.5, 1], [4.7, -1], [4.8, 1]]) {
    draw([foldHalfTurn + (item < foldHalfTurn ? -.25 : .25), elbow + item2 * .25 * value], [item, elbow + item2 * 2.9 * value], {
      w: [.55, .8],
      h: .85,
      bow: .08,
      from: .5,
      top: .3,
      line: .7
    });
  }
  return folds;
}
function writeElbowFlex(angle, distance, elbow, out) {
  const weight = smoothBodyStep(.3 * elbow, .6 * elbow, distance) * smoothBodyStep(1.75 * elbow, 1.5 * elbow, distance);
  out[0] = elbowFlex;
  out[1] = weight;
  out[2] = 1 - mixBodyValue(.75, .5, smoothBodyStep(-.2, .6, Math.cos(angle))) * weight;
}

export { gatheredFolds, shirtBends, shirtFolds, sleeveBends, sleeveFolds, writeElbowFlex, writeTorsoFlex }
