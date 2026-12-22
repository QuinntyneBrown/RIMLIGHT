// Fit socks and shoes along the shin and ankle. See issues 075.

import { blurReliefStroke, paintGatheredFolds, polylinePath, reliefColor } from './seams.js'
import { crewCrestPath } from './trim.js'
import { clampBodyValue, distributeByDensity, mixBodyValue, sampleSurfaceRadii, smoothBodyFalloff, smoothBodyStep } from './fields.js'
import { colorBrightness, fillAtlasPatch, shadeColor } from './atlas.js'
import { fabricIndex } from './weave.js'
import { athleteBoneIndex } from './skeleton.js'
import { rightFlexFlag, shoeSizeFactor, toeFlex } from './flex.js'
import { shoesByStyle } from './shoe-forms.js'
import { ShoeLast } from './shoe-last.js'
import { ShoeStyleBuilder } from './shoe-style.js'
import { ShoeMeshBuilder } from './shoe-mesh.js'

const sockFullTurn = Math.PI * 2;
function sockStartDistance(outfit, shoes, hemDistance) {
  const {
    thigh,
    shin
  } = outfit.b.d;
  const start = Math.max(thigh + shin * (.97 - shoes.sockH * .92), hemDistance - .05 * outfit.b.h);
  if (shoes.sockH <= .01 || start > thigh + shin * .98) {
    return 1 / 0;
  }
  return start;
}
const sockOverlapFactor = .03;
const shoeHeightByStyle = {
  high: .042,
  mid: .0165,
  low: -.0025,
  runner: -5e-4,
  boot: .067
};
const sockStripePath = (y, height, width) => value => value.rect(-.01, y, width + .02, height);
const repeatSockPattern = (count, width, draw) => value => {
  for (let index = 0; index < count; index++) {
    draw((index + .5) * width / count, width / count, value);
  }
};
const sockZigzagPath = (y, rise, thickness, teeth, width) => value => {
  const items = [];
  for (let index = 0; index <= teeth * 2; index++) {
    items.push([index * width / (teeth * 2), y + (index % 2 ? 0 : rise)]);
  }
  for (let index2 = teeth * 2; index2 >= 0; index2--) {
    items.push([index2 * width / (teeth * 2), y + (index2 % 2 ? 0 : rise) + thickness]);
  }
  polylinePath(items, true)(value);
};
const sockPatternsByCrew = {
  lifeguards: (callback, value, value2, value3, value4) => {
    callback(value3, sockStripePath(value, .024, value2));
    callback(value4, repeatSockPattern(9, value2, (x, y, z) => {
      z.moveTo(x + y * .27, value + .012);
      z.arc(x, value + .012, y * .27, 0, 7);
    }));
    callback(value3, repeatSockPattern(9, value2, (x, y, z) => {
      z.moveTo(x + y * .12, value + .012);
      z.arc(x, value + .012, y * .12, 0, 7);
    }));
  },
  "third-rail": (callback, y, z, w) => {
    callback(w, sockZigzagPath(y, .013, .0095, 8, z));
    callback(w, sockStripePath(y + .031, .0035, z));
  },
  "roof-rats": (callback, y, z, w) => {
    for (const item of [0, .017]) {
      callback(w, repeatSockPattern(7, z, (x, y2, z2) => polylinePath([[x - y2 * .42, y + item + .012], [x, y + item], [x + y2 * .42, y + item + .012], [x + y2 * .42, y + item + .02], [x, y + item + .008], [x - y2 * .42, y + item + .02]], true)(z2)));
    }
  },
  "high-tide": (callback, y, z, w) => {
    const apply = (first, second) => value => {
      const items = [];
      for (let index = 0; index <= 60; index++) {
        items.push([index * z / 60, y + first + .0055 * Math.sin(index / 60 * sockFullTurn * 6)]);
      }
      for (let index2 = 60; index2 >= 0; index2--) {
        items.push([index2 * z / 60, y + first + second + .0055 * Math.sin(index2 / 60 * sockFullTurn * 6)]);
      }
      polylinePath(items, true)(value);
    };
    callback(w, apply(.006, .011));
    callback(w, apply(.023, .004));
  },
  "kite-club": (callback, value, value2, value3, value4) => {
    callback(value3, repeatSockPattern(8, value2, (x, y, z) => polylinePath([[x, value], [x + y * .44, value + .014], [x, value + .028], [x - y * .44, value + .014]], true)(z)));
    callback(value4, repeatSockPattern(8, value2, (x, y, z) => polylinePath([[x, value + .008], [x + y * .19, value + .014], [x, value + .02], [x - y * .19, value + .014]], true)(z)));
  },
  "dust-devils": (callback, y, z, w) => {
    callback(w, sockStripePath(y, .013, z));
    callback(w, sockStripePath(y + .02, .005, z));
  },
  "cold-storage": (callback, value, value2, value3, value4) => {
    callback(value3, sockStripePath(value, .026, value2));
    callback(value4, sockStripePath(value + .011, .004, value2));
  },
  "midnight-snack": (callback, y, z, w) => {
    for (const item of [0, 1]) {
      callback(w, repeatSockPattern(12, z, (x, y2, z2) => z2.rect(x - y2 * .5 + (item ? y2 * .5 : 0), y + item * .0115, y2 * .5, .0115)));
    }
    callback(w, sockStripePath(y + .029, .0035, z));
  },
  nightshade: (callback, y, z, w) => {
    callback(w, sockStripePath(y - .004, .0045, z));
    for (const item of [0, .25, .5, .75, 1]) {
      callback(w, crewCrestPath("nightshade", item * z, y + .019, .0145));
    }
  },
  kilowatt: (callback, y, z, w) => {
    callback(w, sockStripePath(y, .01, z));
    callback(w, repeatSockPattern(10, z, (x, y2, z2) => {
      z2.moveTo(x + y2 * .24, y + .02);
      z2.arc(x, y + .02, y2 * .24, 0, 7);
    }));
  }
};
const sockPatternIds = Object.keys(sockPatternsByCrew);
// Cap right sock slip at 45% of exposed length, build it separately if offset and return the leg coverage limit from the hip.
function buildAthleteSocks(outfit, athlete, hemDistance, includeRight) {
  const shoes = athlete.look.shoes;
  const {
    b: body
  } = outfit;
  const {
    thigh,
    shin
  } = body.d;
  const height = body.h;
  const sockStart = sockStartDistance(outfit, shoes, hemDistance);
  const underHem = sockStart < hemDistance;
  if (sockStart === 1 / 0) {
    return thigh + shin + .022 * height;
  }
  let idHash = 0;
  for (const item of athlete.id) {
    idHash = (idHash * 31 + item.charCodeAt(0)) % 9973;
  }
  const [slouch, slip] = underHem ? [0, 0] : shoes.slouch !== undefined ? [shoes.slouch, shoes.slip ?? 0] : [idHash % 5 / 4, shoes.slip ?? (idHash % 3 ? 0 : .03)];
  const legCovered = athlete.look.bottom.type === "tights_shorts" || athlete.look.acc.some(event => event.type.startsWith("legsleeve") || event.type.startsWith("knee"));
  const pattern = sockPatternsByCrew[athlete.crew] ?? sockPatternsByCrew[sockPatternIds[idHash % sockPatternIds.length]];
  const exposedLength = thigh + shin - shoeHeightByStyle[shoes.type] * height - sockStart;
  const slipDistance = includeRight && !legCovered ? Math.min(slip * height, exposedLength * .45) : 0;
  buildSockMesh(outfit, shoes, sockStart, slouch, pattern, underHem, slipDistance || !includeRight ? 1 : undefined);
  if (slipDistance) {
    buildSockMesh(outfit, shoes, sockStart + slipDistance, Math.min(1, slouch + .25), pattern, underHem, -1);
  }
  return sockStart + slipDistance + .02 * height;
}
// Fit ribbed sock rows to the leg with seeded folds above the shoe, then transform from the left thigh and flip or duplicate according to side.
function buildSockMesh(outfit, shoes, start, slouch, paintPattern, underHem, side) {
  const {
    g: mesh,
    b: body
  } = outfit;
  const {
    thigh,
    shin
  } = body.d;
  const height = body.h;
  const end = thigh + shin + .018 * height;
  const shoeTop = thigh + shin - shoeHeightByStyle[shoes.type] * height;
  const exposedLength = shoeTop - start;
  const cuffWidth = .021 * height;
  outfit.wraps.push({
    limb: "leg",
    side,
    from: start,
    to: end
  });
  const foldSpacing = .0132 * height;
  const foldCount = slouch > .1 ? Math.max(0, Math.min(Math.round(1.4 + slouch * 3), Math.floor((exposedLength - cuffWidth - .006 * height) / foldSpacing))) : 0;
  const foldSpan = foldCount * foldSpacing;
  const folds = Array.from({
    length: foldCount
  }, (first, second) => ({
    at: (second + .55) * foldSpacing * outfit.rnd.range(.95, 1.05),
    tilt: foldSpacing * outfit.rnd.range(.25, .6),
    turn: outfit.rnd.range(0, sockFullTurn),
    high: height * .0088 * (.5 + .5 * slouch) * (1 - .5 * (second / foldCount)) * outfit.rnd.range(.8, 1.15),
    gap: outfit.rnd.range(0, sockFullTurn)
  }));
  const columns = outfit.n(12, 8);
  const rows = Math.round(outfit.n(3 + 5 * shoes.sockH, 4) + foldCount * [0, 1, 2, 3][outfit.detail]);
  const distances = distributeByDensity(rows, end, start, value => 1 + 2.6 * (foldCount ? smoothBodyStep(.004 * height, -.002 * height, value - shoeTop) * smoothBodyStep(-.012 * height, 0, value - shoeTop + foldSpan) : 0) + 1.2 * smoothBodyFalloff(value, start, .02 * height));
  const writeRay = (x, y, z) => {
    const value = -Math.PI / 2 + y / columns * sockFullTurn;
    z[0] = 0;
    z[1] = -distances[x];
    z[2] = -.004 * height * smoothBodyFalloff(distances[x], thigh + shin * .28, shin * .5);
    z[3] = Math.sin(value);
    z[4] = 0;
    z[5] = Math.cos(value);
  };
  const radii = sampleSurfaceRadii(body.leg, rows, columns, writeRay, .03 * height, .09 * height);
  const ray = new Float64Array(6);
  const width = .03 * height * sockFullTurn;
  const atlasHeight = end - start + .004;
  const stride = columns + 1;
  const shadows = new Float32Array(radii.length);
  const sockColor = shoes.sock;
  const edgeColor = shadeColor(sockColor, colorBrightness(sockColor) > .3 ? .8 : 1.35);
  const patternColor = Math.abs(colorBrightness(shoes.accent) - colorBrightness(sockColor)) > .13 ? shoes.accent : Math.abs(colorBrightness(shoes.base) - colorBrightness(sockColor)) > .13 ? shoes.base : shadeColor(sockColor, colorBrightness(sockColor) > .4 ? .5 : 1.7);
  outfit.dye(sockColor, 0, .25, 1, fabricIndex.rib);
  const rect = outfit.atlas.rect(width, atlasHeight, 470, (x, y, z) => paintSock(x, y, z));
  const sock = mesh.grid(rows, columns, (x, y, z) => {
    writeRay(x, y, ray);
    const value = x * stride + y;
    const value2 = y / columns * sockFullTurn - Math.PI / 2;
    const value3 = shoeTop - distances[x];
    const value4 = distances[x] - start;
    let result = radii[value] + height * (underHem ? .0014 : mixBodyValue(.0026, .0042, smoothBodyStep(0, .006 * height, value3)) + .0012 * smoothBodyStep(cuffWidth * 1.25, cuffWidth * .9, value4));
    let result2 = 0;
    let result3 = 0;
    const value5 = 1 - .85 * smoothBodyStep(.3, .75, Math.cos(value2)) * smoothBodyStep(.036 * height, .02 * height, value3);
    if (foldCount && value3 > -.004 * height) {
      for (const fold of folds) {
        const ratio = (value3 - fold.at - fold.tilt * Math.sin(value2 + fold.turn)) / (foldSpacing * .62);
        const value6 = Math.abs(ratio) < 1 ? (1 - ratio * ratio) ** 2 : 0;
        const value7 = value6 * (.72 + .28 * Math.sin(2 * value2 + fold.gap)) * value5;
        result += fold.high * value7;
        result2 += fold.high * value7 * .55;
        result3 = Math.max(result3, value6);
      }
    }
    shadows[value] = foldCount ? (1 - result3) * smoothBodyStep(-.002 * height, .003 * height, value3) * smoothBodyStep(foldSpan + foldSpacing * .4, foldSpan - foldSpacing * .3, value3) : 0;
    z[0] = ray[0] + ray[3] * result;
    z[1] = ray[1] - result2;
    z[2] = ray[2] + ray[5] * result;
  });
  mesh.gridNormals(sock, rows, columns, true);
  mesh.map(sock, rect, (item, index, item2, item3, item4) => {
    const value = item - sock.v0;
    item4[0] = value % stride / columns * width;
    item4[1] = clampBodyValue(end - distances[Math.floor(value / stride)] + .002, 0, atlasHeight);
  });
  const weights = new Float32Array(8);
  mesh.each(sock, (x, y, z) => {
    outfit.w.leg(-z, 1, weights);
    for (let index = 0; index < 4; index++) {
      mesh.si[x * 4 + index] = weights[index * 2];
      mesh.sw[x * 4 + index] = weights[index * 2 + 1];
    }
  });
  mesh.tint(sock, (x, y, z, w) => {
    const value = w - sock.v0;
    return (1 - .42 * shadows[value]) * mixBodyValue(.55, 1, smoothBodyStep(-.001 * height, .009 * height, shoeTop - distances[Math.floor(value / stride)]));
  });
  mesh.rim(mesh.rowEdges(sock, columns, rows, true), (underHem ? .001 : .006) * (height / 1.9), .012, .75);
  sock.v1 = mesh.nv;
  sock.i1 = mesh.ni;
  mesh.move(sock, outfit.skel.bind[athleteBoneIndex.thighL]);
  if (side === -1) {
    outfit.flip(sock);
  } else {
    if (side === undefined) {
      outfit.twin(sock);
    }
  }
  function paintSock(drawing, y, drawing2) {
    fillAtlasPatch(drawing, y, sockColor);
    const apply = (fillStyle, callback) => {
      drawing.fillStyle = fillStyle;
      drawing.beginPath();
      callback(drawing);
      drawing.fill("evenodd");
    };
    if (!underHem && exposedLength > .056 * height) {
      paintPattern(apply, cuffWidth + .007, width, patternColor, sockColor);
    }
    drawing.fillStyle = "rgba(38,22,66,0.17)";
    for (let index = 0, index2 = width / 40; index < width; index += index2) {
      drawing.fillRect(index, cuffWidth, index2 * .3, y.h);
    }
    for (let index3 = 0, index4 = width / 64; index3 < width; index3 += index4) {
      drawing.fillRect(index3, 0, index4 * .36, cuffWidth);
    }
    if (underHem) {
      return;
    }
    drawing.fillStyle = "rgba(38,22,66,0.3)";
    drawing.fillRect(-.01, cuffWidth, y.w + .02, .0018);
    drawing.fillStyle = edgeColor;
    drawing.fillRect(-.01, 0, y.w + .02, .0022);
    drawing2.fillStyle = reliefColor(.7);
    drawing2.fillRect(-.01, 0, y.w + .02, cuffWidth);
    drawing2.fillStyle = reliefColor(-.8);
    drawing2.fillRect(-.01, cuffWidth, y.w + .02, .0022);
    paintGatheredFolds(drawing2, y, outfit.rnd, 0, width, cuffWidth + .003, .02, .5, .009);
    const value = shoeTop - start;
    for (let index5 = 0; index5 < Math.round(5 + slouch * 9); index5++) {
      const value2 = outfit.rnd.range(0, width);
      const value3 = value - outfit.rnd.range(.004, Math.max(.03, foldSpan * 1.25));
      const value4 = outfit.rnd.range(.012, .032);
      const value5 = outfit.rnd.range(-.4, .4) * value4;
      const apply2 = value6 => {
        value6.moveTo(value2 - value4 * .5, value3 - value5 * .5);
        value6.quadraticCurveTo(value2, value3 + .004, value2 + value4 * .5, value3 + value5 * .5);
      };
      blurReliefStroke(drawing2, y, apply2, .006, -1.3);
      drawing.strokeStyle = "rgba(38,22,66,0.26)";
      drawing.lineWidth = .0019;
      drawing.lineCap = "round";
      drawing.beginPath();
      apply2(drawing);
      drawing.stroke();
    }
  }
}
// Weight the shoe to the foot, toe and shin in local space, transform by the left foot bind matrix and optionally mirror before adding single-side details and toe flex.
function* buildAthleteShoes(outfit, athlete, hemDistance, includeRight) {
  const {
    g: mesh,
    b: body
  } = outfit;
  const shoes = athlete.look.shoes;
  const height = body.h;
  const scale = shoeSizeFactor * height / 1.9;
  const metersPerCm = .01 * scale;
  const footLength = body.d.footLen;
  const floorY = -body.d.ankleH;
  const footBind = outfit.skel.bind[athleteBoneIndex.footL];
  const savedPen = {
    ...mesh.pen
  };
  const soleRise = value => {
    const ratio = value / (footLength * shoeSizeFactor);
    return .021 * scale * Math.max(0, (ratio - .42) / .34) ** 2 + .008 * scale * Math.max(0, (-ratio - .19) / .095) ** 2;
  };
  const footToThigh = outfit.skel.bind[athleteBoneIndex.thighL].clone().invert().multiply(footBind).elements;
  const legField = (x, y, z) => body.leg(footToThigh[0] * x + footToThigh[4] * y + footToThigh[8] * z + footToThigh[12], footToThigh[1] * x + footToThigh[5] * y + footToThigh[9] * z + footToThigh[13], footToThigh[2] * x + footToThigh[6] * y + footToThigh[10] * z + footToThigh[14]);
  const fitCollar2 = (x, y, z, w) => {
    const value = floorY + y * metersPerCm;
    let result = x * metersPerCm;
    let result2 = z * metersPerCm;
    for (let index = 0; index < 4; index++) {
      const value2 = legField(result, value, result2);
      const ratio = (legField(result + .002, value, result2) - legField(result - .002, value, result2)) / (2 * .002);
      const ratio2 = (legField(result, value, result2 + .002) - legField(result, value, result2 - .002)) / (2 * .002);
      const value3 = Math.hypot(ratio, ratio2) || 1;
      const value4 = (2 * w + .75) * metersPerCm - value2;
      const ratio3 = clampBodyValue(value4 > 0 ? value4 : value4 * .5, -.4 * metersPerCm, 1.2 * metersPerCm) / (value3 * value3);
      if (x) {
        result += ratio * ratio3;
      }
      result2 += ratio2 * ratio3;
      if (value4 < 0) {
        break;
      }
    }
    return [result / metersPerCm, result2 / metersPerCm];
  };
  const shinBlendFraction = shoes.type === "boot" ? .05 : .034;
  let idHash = 0;
  for (const item of athlete.id) {
    idHash = (idHash * 31 + item.charCodeAt(0)) % 9973;
  }
  const models = shoesByStyle[shoes.type];
  const model = models[(shoes.model ?? idHash) % models.length];
  const last = new ShoeLast(model.form, metersPerCm, floorY, soleRise, fitCollar2, legField);
  const thigh = body.d.thigh;
  const shin = body.d.shin;
  const hemLimitY = hemDistance > thigh + shin * .5 ? thigh + shin - hemDistance - .003 * height : 9;
  const style = new ShoeStyleBuilder(outfit, new ShoeMeshBuilder(outfit, last, model.lean), last, shoes, athlete.crew, hemLimitY);
  const buildPart = callback => {
    const value = mesh.begin();
    callback();
    mesh.end(value);
    if (hemLimitY < 9) {
      mesh.drop(value, value2 => mesh.pos[value2 * 3 + 1] > hemLimitY);
    }
    skinPart(value);
    mesh.move(value, footBind);
    return value;
  };
  const sharedShoe = buildPart(() => model.make(style));
  yield;
  if (includeRight) {
    outfit.twin(sharedShoe);
  }
  writeFlex(sharedShoe.v0, buildPart(() => style.single()).v1);
  Object.assign(mesh.pen, savedPen);
  function writeFlex(first, second) {
    const elements = footBind.elements;
    const value = 1.9 * metersPerCm;
    const value2 = .9 * metersPerCm;
    const apply = value12 => {
      const ratio3 = (value12 - 13.4 * metersPerCm) / value;
      if (Math.abs(ratio3) < 2) {
        return value2 * Math.cos(Math.PI * ratio3) * (1 - (ratio3 / 2) ** 2) ** 2;
      }
      return 0;
    };
    const value3 = .001;
    for (let index = first; index < second; index++) {
      const value4 = index * 3;
      const value5 = mesh.pos[value4] < 0 ? -1 : 1;
      const value6 = mesh.pos[value4] - elements[12] * value5;
      const value7 = mesh.pos[value4 + 1] - elements[13] - floorY;
      const value8 = mesh.pos[value4 + 2] - elements[14];
      const value9 = apply(value8);
      const value10 = smoothBodyStep(4.6 * metersPerCm, 7 * metersPerCm, value7);
      if (!value9 || !value10) {
        continue;
      }
      const distance = Math.hypot(.7 * value6, value7 - 3 * metersPerCm);
      const ratio = .7 * value6 / distance;
      const ratio2 = (value7 - 3 * metersPerCm) / distance;
      const [items, items2, items3] = [mesh.nrm[value4], mesh.nrm[value4 + 1], mesh.nrm[value4 + 2]];
      const value11 = -1.35 * (apply(value8 + value3) - apply(value8 - value3)) / (2 * value3) * value10 * (ratio * items + ratio2 * items2);
      mesh.gives.set(index, [ratio * value9 * value10, ratio2 * value9 * value10, 0, toeFlex + (value5 < 0 ? rightFlexFlag : 0), -value11 * items3 * items, -value11 * items3 * items2, value11 * (1 - items3 * items3), .7 * value10 * Math.max(0, -value9 / value2)]);
    }
  }
  function skinPart(value) {
    mesh.each(value, (x, y, z, w) => {
      const value2 = x * 4;
      const value3 = smoothBodyStep(.34 * footLength, .6 * footLength, w);
      const value4 = smoothBodyStep(-.006 * height, shinBlendFraction * height, z);
      mesh.si[value2] = athleteBoneIndex.footL;
      mesh.si[value2 + 1] = athleteBoneIndex.toeL;
      mesh.si[value2 + 2] = athleteBoneIndex.shinL;
      mesh.si[value2 + 3] = 0;
      mesh.sw[value2] = (1 - value3) * (1 - value4);
      mesh.sw[value2 + 1] = value3 * (1 - value4);
      mesh.sw[value2 + 2] = value4;
      mesh.sw[value2 + 3] = 0;
    });
  }
}

export { buildAthleteShoes, buildAthleteSocks, sockOverlapFactor, sockStartDistance }
