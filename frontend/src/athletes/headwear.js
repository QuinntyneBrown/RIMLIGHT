// Hats, headbands and fit adjustments for hair and expressions. See issues 077.

import { AppearanceRandom, clampBodyValue, mixBodyValue, sampleSurfaceRadii, smoothBodyFalloff, smoothBodyStep } from './fields.js'
import { facialExpressionNames, sampleFacialExpressionDeltas, skullAzimuth } from './features.js'
import { crewCrestPath, embroiderPatch, paintRibs, paintSideSeam, paintStripedBand, paintThread, shadeFabricEdges, variantFromId } from './trim.js'
import { fabricIndex } from './weave.js'
import { athleteBoneIndex } from './skeleton.js'
import { colorBrightness, fillAtlasPatch, paintAthleteNumber, shadeColor } from './atlas.js'
import { blurReliefFill, blurReliefStroke, paintClothSeam, paintClothStitches, polylinePath, reliefColor } from './seams.js'
import { buildOvalRing, clothShadow, superellipseProfile, sweepProfile } from './sweep.js'
import { addScaledPoint, crossPoints, mixPoints, normalizePoint } from './vectors.js'
import { sampleCatmullRom } from './head.js'
import { Color } from 'three'
import { extrudeOutline } from './attachments.js'

const headwearFullTurn = Math.PI * 2;
// Index look.acc by the saved type key so the last item of each type wins.
const indexAccessoriesByType = accessories => {
  const byType = {};
  for (const accessory of accessories) {
    byType[accessory.type] = accessory;
  }
  return byType;
};
const capBackWeight = value => .5 - .5 * Math.cos(value);
const makeHeadwearHeight = (x, y, z) => value => {
  const value2 = capBackWeight(value);
  if (value2 < .5) {
    return mixBodyValue(x, y, smoothBodyStep(0, .5, value2));
  }
  return mixBodyValue(y, z, smoothBodyStep(.5, 1, value2));
};
// Interpolate front, side and back heights in head space by azimuth for the hat rims and bands that also shape the hair.
const headwearHeightByType = {
  headband: makeHeadwearHeight(16.7, 15.6, 14),
  bandana: makeHeadwearHeight(16.9, 15.4, 13.2),
  visor: makeHeadwearHeight(16.5, 15.3, 13.8),
  goggles_up: makeHeadwearHeight(18.4, 17, 14.6),
  goggles: makeHeadwearHeight(11.3, 11.9, 12.6),
  cap: makeHeadwearHeight(15.7, 13.9, 11.4),
  cap_back: makeHeadwearHeight(16.3, 14, 11.8),
  beanie: makeHeadwearHeight(16.6, 14, 11.4),
  bucket: makeHeadwearHeight(16.4, 15, 13.2),
  durag: makeHeadwearHeight(16.6, 13.9, 10.8)
};
const capVariantByAthlete = {
  zero: "trapper",
  tumbleweed: "trucker"
};
const headwearExpressionOffsets = [[facialExpressionNames.indexOf("smileL") * 3, 1.6], [facialExpressionNames.indexOf("squint") * 3, 1.3]];
// Use the last matching lid and first matching band in the fixed priority lists, with a scarf setting collar height to 1.5 head units.
function resolveHairClearance(byType) {
  const clearance = {};
  for (const item of ["cap", "cap_back", "beanie", "bucket", "durag"]) {
    if (byType[item]) {
      clearance.lid = headwearHeightByType[item];
    }
  }
  for (const [item2, item3] of [["headband", 1.3], ["bandana", 1.6], ["visor", 1.3], ["goggles_up", 1.5], ["goggles", 1.4]]) {
    if (byType[item2] && !clearance.band) {
      clearance.band = headwearHeightByType[item2];
      clearance.bandH = item3;
    }
  }
  if (byType.scarf) {
    clearance.collar = 1.5;
  }
  return clearance;
}
// Seed headwear details by athlete ID, fit the mask before hair, prefer goggles_up over other eyewear, fit headphones over the hat span and locate earrings from vertices preceding headwear.
class HeadwearBuilder {
  constructor(mesh, head, hairBuilder, atlas, detail, athlete) {
    this.g = mesh;
    this.H = head;
    this.k = hairBuilder;
    this.atlas = atlas;
    this.detail = detail;
    this.def = athlete;
    this.rnd = new AppearanceRandom(variantFromId(athlete.id, 997));
  }
  lens = {
    p: [],
    c: [],
    i: []
  };
  rnd;
  R = new Float32Array(1960).fill(NaN);
  touch = [];
  n(baseCount, minimum = 3) {
    return Math.max(minimum, Math.round(baseCount * [.55, .8, 1.3, 2.4][this.detail]));
  }
  dye(color, specular = 0, gloss = .3, ink = .8, material = fabricIndex.cotton) {
    const [u, v] = this.atlas.swatch(color);
    Object.assign(this.g.pen, {
      u,
      v,
      r: 1,
      g: 1,
      b: 1,
      spec: specular,
      gloss,
      skin: 0,
      ink,
      bone: athleteBoneIndex.head,
      mat: material
    });
  }
  node(angleIndex, heightIndex) {
    const cacheIndex = heightIndex * 49 + angleIndex % 48;
    let radius = this.R[cacheIndex];
    if (Number.isNaN(radius)) {
      const value4 = angleIndex / 48 * headwearFullTurn;
      const sine = Math.sin(value4);
      const cosine = Math.cos(value4);
      radius = 8.4;
      for (let index16 = 0; index16 < 6; index16++) {
        radius -= this.H.cran(sine * radius, heightIndex * .6, cosine * radius - .8) * .9;
      }
      this.R[cacheIndex] = radius;
    }
    return radius;
  }
  rad(angle, height) {
    const column = (angle / headwearFullTurn % 1 + 1) % 1 * 48;
    const row = clampBodyValue(height / .6, 0, 38.99);
    const left = Math.floor(column);
    const lower = Math.floor(row);
    const fraction = column - left;
    return mixBodyValue(mixBodyValue(this.node(left, lower), this.node(left + 1, lower), fraction), mixBodyValue(this.node(left, lower + 1), this.node(left + 1, lower + 1), fraction), row - lower);
  }
  side(height, depth) {
    let halfWidth = 8;
    for (let index16 = 0; index16 < 8; index16++) {
      halfWidth -= this.H.skull(halfWidth, height, depth) * .85;
    }
    return halfWidth;
  }
  wrap(rows, columns, sampleProfile, options2 = {}) {
    const {
      g: mesh
    } = this;
    const [startAngle, endAngle] = options2.arc ?? [-Math.PI, Math.PI];
    const profile = new Float64Array(2);
    const width = options2.W ?? 56;
    const height = options2.H ?? 4;
    const patch = options2.paint ? this.atlas.rect(width, height, options2.dens ?? 13, options2.paint) : null;
    const range = mesh.grid(rows, columns, (x, y, z) => {
      const value4 = mixBodyValue(startAngle, endAngle, y / columns);
      sampleProfile(x / rows, value4, profile, x);
      z[0] = Math.sin(value4) * profile[0];
      z[1] = profile[1];
      z[2] = Math.cos(value4) * profile[0] - .8;
    }, options2.flip);
    mesh.gridNormals(range, rows, columns, !options2.arc, options2.flip);
    if (patch) {
      mesh.map(range, patch, (item26, index16, item27, item28, item29) => {
        const value4 = item26 - range.v0;
        const rounded = Math.floor(value4 / (columns + 1));
        item29[0] = value4 % (columns + 1) / columns * width;
        item29[1] = clampBodyValue(options2.vs ? options2.vs[rounded] : rounded / rows, .004, .996) * height;
      });
    }
    return range;
  }
  roll(centerHeight, halfHeight, innerOffset, outerOffset, paint, options2 = {}) {
    const {
      g: mesh
    } = this;
    const rows = this.n(options2.rows ?? 5, 3);
    const columns = options2.cols ?? this.n(30, 16);
    const exponent = 2 / (options2.p ?? 3);
    const halfHeightAt = typeof halfHeight == "number" ? () => halfHeight : halfHeight;
    const offsetAt = typeof outerOffset == "number" ? () => outerOffset : outerOffset;
    const section = Array.from({
      length: rows + 1
    }, (first, second) => {
      const value4 = (second / rows - .5) * Math.PI;
      return [Math.sign(value4) * Math.abs(Math.sin(value4)) ** exponent, Math.max(0, Math.cos(value4)) ** exponent];
    });
    const distances = [0];
    const frontHalfHeight = halfHeightAt(0);
    const frontDepth = offsetAt(0, 0) - innerOffset;
    for (let index16 = 1; index16 <= rows; index16++) {
      distances.push(distances[index16 - 1] + Math.hypot((section[index16][0] - section[index16 - 1][0]) * frontHalfHeight, (section[index16][1] - section[index16 - 1][1]) * frontDepth));
    }
    const profileLength = distances[rows];
    const bandRange = this.wrap(rows, columns, (x, y, z, w) => {
      const [value4, value5] = section[w];
      const value6 = centerHeight(y) + value4 * halfHeightAt(y);
      z[0] = this.rad(y, value6) + mixBodyValue(innerOffset, offsetAt(y, value4), value5);
      z[1] = value6;
    }, {
      arc: options2.arc,
      W: options2.W,
      H: profileLength,
      dens: options2.dens,
      paint,
      vs: distances.map(item26 => item26 / profileLength)
    });
    mesh.tint(bandRange, (x, y, z, w) => mixBodyValue(.72, 1.05, smoothBodyStep(-.9, .35, mesh.nrm[w * 3 + 1])));
    if (!options2.arc) {
      this.touch.push({
        y: value4 => centerHeight(value4) - halfHeightAt(value4),
        way: -1,
        reach: 1.2,
        k: .55
      }, {
        y: value4 => centerHeight(value4) + halfHeightAt(value4),
        way: 1,
        reach: .9,
        k: .4
      });
    }
    return bandRange;
  }
  get peak() {
    let radius = 11;
    for (let index16 = 0; index16 < 8; index16++) {
      radius -= this.H.cran(0, 11.6 + radius, -.8) * .92;
    }
    return 11.6 + radius;
  }
  dome(rimHeight, offsetAt, options2 = {}) {
    const {
      g: mesh
    } = this;
    const rows = this.n(options2.rows ?? 10, 6);
    const columns = this.n(options2.cols ?? 32, 18);
    const center = [0, 11.6, -.8];
    const width = 56;
    const height = options2.H ?? 20;
    const skullRadius = (x, y, z) => {
      let result3 = 8.8;
      for (let index19 = 0; index19 < 6; index19++) {
        result3 -= this.H.cran(center[0] + x * result3, center[1] + y * result3, center[2] + z * result3) * .92;
      }
      return result3;
    };
    const rimAngles = [];
    for (let index16 = 0; index16 <= columns; index16++) {
      const value4 = (index16 / columns - .5) * headwearFullTurn;
      let result2 = .4;
      for (let index17 = 0; index17 < 6; index17++) {
        const cosine = Math.cos(result2);
        result2 += (rimHeight(value4) - (center[1] + Math.sin(result2) * (skullRadius(Math.sin(value4) * cosine, Math.sin(result2), Math.cos(value4) * cosine) + offsetAt(value4, 0, rimHeight(value4))))) / 11;
      }
      rimAngles.push(result2);
    }
    const patch = options2.paint ? this.atlas.rect(width, height, 11, options2.paint) : null;
    const crown = mesh.grid(rows, columns, (x, y, z) => {
      const value6 = (y / columns - .5) * headwearFullTurn;
      const ratio = x / rows;
      const value7 = mixBodyValue(rimAngles[y], Math.PI / 2, ratio);
      const cosine2 = Math.cos(value7);
      const value8 = Math.sin(value6) * cosine2;
      const sine = Math.sin(value7);
      const value9 = Math.cos(value6) * cosine2;
      let result3 = skullRadius(value8, sine, value9);
      result3 += offsetAt(value6, ratio, center[1] + sine * result3);
      z[0] = center[0] + value8 * result3;
      z[1] = center[1] + sine * result3;
      z[2] = center[2] + value9 * result3;
      options2.warp?.(z, value6, ratio);
    });
    mesh.gridNormals(crown, rows, columns, true);
    for (let index18 = 0; index18 <= columns; index18++) {
      const value5 = (crown.v0 + rows * (columns + 1) + index18) * 3;
      mesh.nrm[value5] = 0;
      mesh.nrm[value5 + 1] = 1;
      mesh.nrm[value5 + 2] = 0;
    }
    if (patch) {
      mesh.map(crown, patch, (item26, index19, item27, item28, item29) => {
        const value6 = item26 - crown.v0;
        item29[0] = value6 % (columns + 1) / columns * width;
        item29[1] = clampBodyValue(Math.floor(value6 / (columns + 1)) / rows, .005, .995) * height;
      });
    }
    mesh.tint(crown, (first, second) => mixBodyValue(.8, 1.04, smoothBodyStep(13, 21, second)));
    return crown;
  }
  board(rimHeight, radialOffset, options2) {
    const {
      g: mesh
    } = this;
    const columns = this.n(14, 8);
    const topRows = this.n(4, 3);
    const bottomRows = this.n(2, 2);
    const width = 24;
    const halfThickness = .24;
    const slope = (options2.rise ?? 0) - .05;
    const sinHeading = Math.sin(options2.to);
    const cosHeading = Math.cos(options2.to);
    const profile = [];
    for (let index16 = 0; index16 <= topRows; index16++) {
      profile.push([index16 / topRows, halfThickness, index16 / topRows * 7.6]);
    }
    profile.push([1.035, halfThickness * .4, 7.9], [1.035, -halfThickness * .5, 8.25], [1, -halfThickness, 8.5]);
    for (let index17 = 1; index17 <= bottomRows; index17++) {
      profile.push([1 - index17 / bottomRows, -halfThickness, 8.5 + index17 / bottomRows * 3.5]);
    }
    const rows = profile.length - 1;
    const height = 12.2;
    const stitchColor = shadeColor(options2.top, .6);
    const patch = this.atlas.rect(width, height, 13, (drawing, y, drawing2) => {
      fillAtlasPatch(drawing, y, options2.under);
      drawing.fillStyle = options2.top;
      drawing.fillRect(-1, -1, width + 2, 8.2);
      for (let index18 = 0; index18 < 5; index18++) {
        paintClothStitches(drawing, drawing2, polylinePath([[-1, 1.5 + index18 * 1.28], [width + 1, 1.5 + index18 * 1.28]]), stitchColor, {
          long: .34,
          gap: .14,
          wide: .1,
          pull: .9
        });
      }
      drawing.fillStyle = options2.binding;
      drawing.fillRect(-1, 7.45, width + 2, 1.05);
      drawing2.fillStyle = reliefColor(.8);
      drawing2.fillRect(-1, 7.45, width + 2, 1.05);
      drawing.fillStyle = clothShadow(.45);
      drawing.fillRect(-1, 7.36, width + 2, .1);
      const linearGradient = drawing.createLinearGradient(0, 0, 0, 1.4);
      linearGradient.addColorStop(0, clothShadow(.55));
      linearGradient.addColorStop(1, clothShadow(0));
      drawing.fillStyle = linearGradient;
      drawing.fillRect(-1, 0, width + 2, 1.4);
      const linearGradient2 = drawing.createLinearGradient(0, 8.5, 0, height);
      linearGradient2.addColorStop(0, clothShadow(0));
      linearGradient2.addColorStop(1, clothShadow(options2.rise ? .3 : .6));
      drawing.fillStyle = linearGradient2;
      drawing.fillRect(-1, 8.5, width + 2, 5);
      options2.badge?.(drawing, drawing2, y);
    });
    this.dye(options2.top, 0, .3);
    const brim = mesh.grid(rows, columns, (x, y, z) => {
      const [value4, value5] = profile[x];
      const value6 = y / columns * 2 - 1;
      const value7 = options2.to + value6 * options2.wide;
      const value8 = rimHeight(value7);
      const value9 = this.rad(value7, value8) + radialOffset;
      const value10 = options2.len * Math.max(.004, 1 - Math.abs(value6) ** 2.5) ** .52 * value4;
      const value11 = Math.sin(value6 * options2.wide) * value9 * value4 * .05 * (1 - Math.abs(value6));
      z[0] = Math.sin(value7) * value9 + sinHeading * value10 + cosHeading * value11;
      z[1] = value8 - .05 - value6 * value6 * options2.bend * 1.7 * (value10 / options2.len) + slope * value10 - .012 * value10 * value10 + value5 * Math.min(1, .55 + value4);
      z[2] = Math.cos(value7) * value9 - .8 + cosHeading * value10 - sinHeading * value11;
    }, true);
    mesh.gridNormals(brim, rows, columns, false, true);
    mesh.map(brim, patch, (item26, index18, item27, item28, item29) => {
      const value4 = item26 - brim.v0;
      item29[0] = value4 % (columns + 1) / columns * width;
      item29[1] = height - profile[Math.floor(value4 / (columns + 1))][2];
    });
    return brim;
  }
  follow(range, chain, rows, columns) {
    const stride = columns + 1;
    const gridVertices = (rows + 1) * stride;
    const chainLength = chain.at[chain.at.length - 1];
    this.k.hang(range, chain, value4 => {
      const value5 = value4 - range.v0;
      return (value5 < gridVertices ? Math.floor(value5 / stride) / rows : value5 < gridVertices + stride ? 0 : 1) * chainLength;
    });
  }
  sway(name, range, pivot, tip, stiffness = 170) {
    const [bone] = this.k.chain(name, [pivot, tip], {
      stiff: stiffness,
      drag: 3,
      air: .5,
      limit: .55,
      radius: .2
    }).bones;
    const {
      g: mesh
    } = this;
    for (let index16 = range.v0; index16 < range.v1; index16++) {
      mesh.si[index16 * 4] = bone;
      mesh.sw[index16 * 4] = 1;
      for (let index17 = 1; index17 < 4; index17++) {
        mesh.sw[index16 * 4 + index17] = 0;
      }
    }
  }
  knot(height, color, length, halfWidth, fabric, tailScales = [1, .84]) {
    const {
      g: mesh,
      k: hairBuilder
    } = this;
    const backZ = -this.rad(Math.PI, height) - 1.55;
    const columns = this.n(5, 4) + 1;
    const mapUV = (x, y, z) => {
      z[0] = fabric.rect.w * (.5 + .46 * Math.cos(y * headwearFullTurn));
      z[1] = fabric.rect.h * (1 - .98 * x);
    };
    this.dye(color);
    for (const item26 of [1, -1]) {
      const values2 = hairBuilder.fall([item26 * .4, height - .1, backZ - .35], normalizePoint([item26 * .75, -.5, -.75]), length * tailScales[item26 > 0 ? 0 : 1], this.n(6, 4), {
        g: .2,
        off: .85,
        body: true
      });
      const value4 = values2.length - 1;
      const value5 = hairBuilder.chain(`knot${item26}`, [values2[0], values2[values2.length >> 1], values2[value4]], {
        stiff: 115,
        drag: 2.4,
        air: 3,
        radius: .5,
        limit: 1.5,
        wave: normalizePoint([item26 * .3, .1, -1])
      });
      const callback = superellipseProfile(1, 1, 2.6);
      this.follow(sweepProfile(mesh, values2, [normalizePoint([item26 * .3, .1, -1])], columns, (x, y, z) => {
        callback(y, z);
        const value6 = halfWidth * mixBodyValue(.42, 1, smoothBodyStep(0, .45, x)) * mixBodyValue(1, .12, smoothBodyStep(.78, 1, x));
        const value7 = z[0];
        z[0] = value7 * value6;
        z[1] = z[1] * .15 + fabric.fold * halfWidth * (.5 - Math.abs(value7)) * smoothBodyStep(0, .2, x);
      }, {
        skin: {
          rect: fabric.rect,
          uv: mapUV
        }
      }), value5, value4, columns);
    }
    const section = superellipseProfile(1, 1, 2.3);
    const addWrap = (x, y, z) => mesh.tint(sweepProfile(mesh, x, [[0, 0, -1]], this.n(7, 5), (x2, y2, z2) => {
      section(y2, z2);
      const value6 = 1 - .34 * Math.abs(x2 * 2 - 1) ** 2;
      z2[0] *= y * value6;
      z2[1] *= z * value6;
    }, {
      skin: {
        rect: fabric.rect,
        uv: mapUV
      }
    }), (first, second) => mixBodyValue(.72, 1.06, smoothBodyStep(height - 1.1, height + .7, second)));
    addWrap(sampleCatmullRom([[-1.75, height + .25, backZ + .75], [-.8, height + .2, backZ - .15], [.8, height - .1, backZ - .15], [1.75, height - .15, backZ + .75]], this.n(4, 3)), .95, .62);
    addWrap([[.45, height + 1.05, backZ + .2], [.1, height + .4, backZ - .55], [-.15, height - .45, backZ - .5], [-.35, height - 1, backZ + .25]], .72, .42);
  }
  soft(byType) {
    if (byType.half_mask) {
      const options2 = {
        ...this.g.pen
      };
      this.mask(byType.half_mask);
      Object.assign(this.g.pen, options2);
    }
  }
  build(byType) {
    const {
      g: mesh
    } = this;
    const savedPen = {
      ...mesh.pen
    };
    const headwearStart = mesh.nv;
    if (byType.headband) {
      this.headband(byType.headband);
    }
    if (byType.bandana) {
      this.bandana(byType.bandana);
    }
    if (byType.visor) {
      this.visor(byType.visor);
    }
    const capVariant = capVariantByAthlete[this.def.id];
    if (byType.cap && capVariant) {
      this[capVariant](byType.cap);
    } else {
      if (byType.cap || byType.cap_back) {
        this.cap(byType.cap ?? byType.cap_back, !byType.cap);
      }
    }
    if (byType.beanie) {
      this.beanie(byType.beanie);
    }
    if (byType.durag) {
      this.durag(byType.durag);
    }
    if (byType.bucket) {
      this.bucket(byType.bucket);
    }
    const headwearEnd = mesh.nv;
    this.eyes(byType);
    if (byType.headphones) {
      this.phones(byType.headphones, byType.beanie || byType.bucket || byType.cap || byType.cap_back || byType.durag ? [headwearStart, headwearEnd] : null);
    }
    if (byType.earrings) {
      this.rings(byType.earrings, headwearStart);
    }
    if (byType.flower) {
      this.flower(byType.flower, headwearStart);
    }
    this.keepsake(headwearStart);
    if (this.def.id === "ladeira") {
      this.post();
    } else {
      if (this.def.id === "steam") {
        this.teabag();
      }
    }
    this.shadows(headwearStart);
    Object.assign(mesh.pen, savedPen);
  }
  shadows(vertexLimit) {
    const {
      g: mesh,
      H: head
    } = this;
    const {
      pos: positions2,
      col: colors
    } = mesh;
    if (this.touch.length) {
      for (let index16 = 0; index16 < vertexLimit; index16++) {
        const value4 = positions2[index16 * 3];
        const value5 = positions2[index16 * 3 + 1];
        const value6 = positions2[index16 * 3 + 2];
        if (value5 < 7) {
          continue;
        }
        const angle = Math.atan2(value4, value6 + .8);
        let result2 = 0;
        for (const item26 of this.touch) {
          const value7 = (value5 - item26.y(angle)) * item26.way;
          if (value7 > -.8 && value7 < item26.reach) {
            result2 = Math.max(result2, item26.k * (1 - Math.max(0, value7) / item26.reach) ** 1.4);
          }
        }
        if (!(result2 < .02 || head.cran(value4, value5, value6) > 1.6)) {
          colors[index16 * 3] *= 1 - result2 * .72;
          colors[index16 * 3 + 1] *= 1 - result2;
          colors[index16 * 3 + 2] *= 1 - result2 * .8;
        }
      }
    }
  }
  headband({
    color,
    color2: trim = shadeColor(color, .7)
  }) {
    this.dye(color, 0, .25, .8, fabricIndex.terry);
    this.roll(headwearHeightByType.headband, 1.6, .08, value4 => .72 + .05 * Math.sin(value4 * 5 + 1) + .03 * Math.sin(value4 * 13), (x, y, z) => {
      paintStripedBand(x, z, y, this.rnd, color, 1, [[.37, .63, trim]]);
      for (const [item26, item27] of [[x, color], [z, reliefColor(0)]]) {
        item26.fillStyle = item27;
        item26.fillRect(30.6 - 1.75, y.h * .24, 3.5, y.h * .52);
      }
      embroiderPatch(x, z, y, crewCrestPath(this.def.crew, 30.6, y.h * .5, .98), trim, 1, 1.05, 30.6, y.h * .5);
      paintSideSeam(x, z, y, 1.5, 1, color);
    });
  }
  paisley(colorCtx, reliefCtx, patch, top, bottom, base, motif, shift) {
    colorCtx.save();
    colorCtx.beginPath();
    colorCtx.rect(-1, top, patch.w + 2, bottom - top);
    colorCtx.clip();
    colorCtx.fillStyle = base;
    colorCtx.fillRect(-1, top, patch.w + 2, bottom - top);
    const centerY = mixBodyValue(top, bottom, .5) + shift * .18;
    const spacing = 3.3;
    colorCtx.fillStyle = motif;
    colorCtx.strokeStyle = motif;
    colorCtx.lineWidth = .12;
    for (let index16 = -spacing + shift, index17 = 0; index16 < patch.w + spacing; index16 += spacing, index17++) {
      const value4 = index17 % 2 ? 1 : -1;
      colorCtx.beginPath();
      colorCtx.moveTo(index16 - .62, centerY + value4 * .34);
      colorCtx.bezierCurveTo(index16 - .5, centerY - value4 * .72, index16 + .62, centerY - value4 * .62, index16 + .5, centerY);
      colorCtx.bezierCurveTo(index16 + .42, centerY + value4 * .44, index16 - .1, centerY + value4 * .4, index16 - .62, centerY + value4 * .34);
      colorCtx.fill();
      colorCtx.fillStyle = base;
      colorCtx.beginPath();
      colorCtx.arc(index16 + .12, centerY - value4 * .12, .2, 0, headwearFullTurn);
      colorCtx.fill();
      colorCtx.fillStyle = motif;
      colorCtx.beginPath();
      colorCtx.arc(index16 + spacing * .5, centerY, .23, 0, headwearFullTurn);
      colorCtx.fill();
      for (const [item26, item27] of [[.42, .5], [.62, -.42], [.36, -.5], [.66, .42]]) {
        colorCtx.beginPath();
        colorCtx.arc(index16 + spacing * item26, centerY + item27 * 1.05, .105, 0, headwearFullTurn);
        colorCtx.fill();
      }
    }
    colorCtx.restore();
    const shadow = colorCtx.createLinearGradient(0, top, 0, top + .5);
    shadow.addColorStop(0, clothShadow(.5));
    shadow.addColorStop(1, clothShadow(0));
    colorCtx.fillStyle = shadow;
    colorCtx.fillRect(-1, top, patch.w + 2, .5);
    reliefCtx.fillStyle = reliefColor(-1.4);
    reliefCtx.fillRect(-1, top - .06, patch.w + 2, .13);
  }
  bandana({
    color,
    color2: printColor = "#ffffff"
  }) {
    this.dye(color, 0, .25);
    const wrinkle = value4 => .09 * Math.sin(value4 * 4 + .6) + .05 * Math.sin(value4 * 9);
    this.roll(headwearHeightByType.bandana, value4 => 1.85 - .45 * smoothBodyStep(2.2, 3.1, Math.abs(value4)), .08, (first, second) => .62 + .16 * Math.abs(Math.sin((second * 1.55 + wrinkle(first) + .42) * 2.1)) + .05 * Math.sin(first * 7 + second * 3), (x, y, z) => {
      const items = [0, .3, .62, 1];
      for (let index16 = 0; index16 < 3; index16++) {
        this.paisley(x, z, y, y.h * items[index16], y.h * items[index16 + 1], index16 === 1 ? shadeColor(color, 1.06) : color, printColor, index16 * 1.25);
      }
      for (let index17 = 0; index17 < 46; index17++) {
        const value4 = this.rnd.next() * y.w;
        const value5 = y.h * items[index17 % 3] + .05;
        paintThread(x, z, value4, value5, value4 + this.rnd.range(-1.3, 1.3), value5 + this.rnd.range(.5, 1.2), .16, shadeColor(color, .6), -1.2);
      }
      for (const item26 of [0, y.w]) {
        for (let index18 = 0; index18 < 6; index18++) {
          paintThread(x, z, item26, y.h * (.12 + index18 * .15), item26 + (item26 ? -1 : 1) * this.rnd.range(1.6, 3.4), y.h * (.1 + index18 * .16), .24, shadeColor(color, .55), -1.6);
        }
      }
      shadeFabricEdges(x, y, .16);
    }, {
      rows: 7,
      p: 2.6
    });
    const tailPatch = this.atlas.rect(3.2, 9, 13, (x, y, z) => {
      this.paisley(x, z, y, 0, y.h, color, printColor, .4);
      for (let index16 = 1.6; index16 < y.h; index16 += 2.3) {
        this.paisley(x, z, y, index16, index16 + 2.3, color, printColor, index16);
      }
      shadeFabricEdges(x, y, .12, .5, 0);
    });
    this.knot(headwearHeightByType.bandana(Math.PI), color, 9, 1.35, {
      rect: tailPatch,
      fold: .42
    });
  }
  visor({
    color,
    color2: trim = color
  }) {
    const logoX = 28 + .42 / headwearFullTurn * 56;
    const frontWeight = value4 => smoothBodyStep(.15, .95, Math.cos(value4 - .42));
    const centerHeight = value4 => headwearHeightByType.visor(value4) + .4 * frontWeight(value4);
    const halfHeight = value4 => mixBodyValue(1.05, 1.75, frontWeight(value4));
    this.dye(color, 0, .3);
    this.roll(centerHeight, halfHeight, .08, (first, second) => .66 + .16 * frontWeight(first) * (1 - .4 * second), (drawing, y, drawing2) => {
      fillAtlasPatch(drawing, y, color);
      for (const [item26, item27] of [[.12, .1], [.78, .1]]) {
        drawing.fillStyle = trim;
        drawing.fillRect(-1, y.h * item26, y.w + 2, y.h * item27);
        drawing2.fillStyle = reliefColor(.9);
        drawing2.fillRect(-1, y.h * item26, y.w + 2, y.h * item27);
        drawing.fillStyle = shadeColor(color, .6);
        drawing.fillRect(-1, y.h * (item26 + item27), y.w + 2, .08);
      }
      for (const item28 of [-1, 1]) {
        paintClothSeam(drawing, drawing2, polylinePath([[logoX + item28 * 7.4, 0], [logoX + item28 * 7.4, y.h]]), {
          deep: 1.2,
          wide: .26,
          shade: shadeColor(color, .55)
        });
      }
      for (const item29 of [5, 51]) {
        for (let index16 = 0; index16 < 9; index16++) {
          paintThread(drawing, drawing2, item29 + (index16 - 4) * .7, y.h * .24, item29 + (index16 - 4) * .7, y.h * .74, .2, shadeColor(color, .66), -1.2);
        }
      }
      embroiderPatch(drawing, drawing2, y, crewCrestPath(this.def.crew, logoX, y.h * .48, 1.02), trim === color ? shadeColor(color, 1.5) : trim, 1, 1.1, logoX, y.h * .48);
      shadeFabricEdges(drawing, y, .14);
    }, {
      p: 4.5
    });
    this.strap(value4 => headwearHeightByType.visor(value4), .6, .92, trim);
    this.board(value4 => headwearHeightByType.visor(value4) - .95, .62, {
      len: 6.2,
      wide: .98,
      to: .42,
      rise: .72,
      bend: 2,
      top: color,
      under: trim === color ? shadeColor(color, .72) : trim,
      binding: trim
    });
  }
  strap(centerHeight, halfHeight, offset, color) {
    const {
      g: mesh
    } = this;
    const rearY = centerHeight(Math.PI);
    const rearRadius = this.rad(Math.PI, rearY) + offset;
    this.dye(color, 0, .3, .7, fabricIndex.nylon);
    mesh.rim(mesh.rowEdges(this.wrap(2, this.n(7, 5), (x, y, z) => {
      const value4 = centerHeight(y) + (x * 2 - 1) * halfHeight;
      z[0] = this.rad(y, value4) + offset;
      z[1] = value4;
    }, {
      arc: [Math.PI - .5, Math.PI + .5]
    }), this.n(7, 5), 2, true), .3, 0, .7);
    this.dye("#d9dde4", .8, .8, .6, fabricIndex.metal);
    mesh.sweep([[-.62, rearY - halfHeight - .12, -rearRadius - 1.02], [.62, rearY - halfHeight - .12, -rearRadius - 1.02], [.62, rearY + halfHeight + .12, -rearRadius - 1.02], [-.62, rearY + halfHeight + .12, -rearRadius - 1.02]], () => [.15, .13], 5, {
      closed: true,
      up: [0, 0, 1]
    });
  }
  cap(item26, backwards) {
    const {
      g: mesh
    } = this;
    const {
      color,
      color2: trim = shadeColor(color, .72)
    } = item26;
    const rimHeight = backwards ? headwearHeightByType.cap_back : headwearHeightByType.cap;
    const seamColor = shadeColor(color, .58);
    const frontWeight = value4 => backwards ? capBackWeight(value4) : 1 - capBackWeight(value4);
    this.dye(color, 0, .3);
    this.dome(rimHeight, (first, second) => .82 + 1.05 * smoothBodyStep(0, 1, second) + (.3 + 1.2 * frontWeight(first) * frontWeight(first)) * Math.sin(Math.PI * second ** .88) ** 1.3 + .16 * Math.abs(Math.sin(first * 3)) ** .7 * Math.sin(Math.PI * second), {
      rows: 11,
      cols: 34,
      H: 21,
      paint: (drawing, y, z) => {
        fillAtlasPatch(drawing, y, color);
        const ratio = y.w / 6;
        for (let index16 = 0; index16 <= 6; index16++) {
          const value4 = index16 * ratio;
          paintClothSeam(drawing, z, polylinePath([[value4, 0], [value4, y.h]]), {
            deep: 1.5,
            wide: .34,
            shade: seamColor
          });
          for (const item27 of [-.42, .42]) {
            paintClothStitches(drawing, z, polylinePath([[value4 + item27, 0], [value4 + item27, y.h - 1.2]]), seamColor, {
              long: .32,
              gap: .14,
              wide: .085
            });
          }
          const value5 = value4 + ratio / 2;
          const value6 = y.h * .36;
          drawing.fillStyle = shadeColor(color, .36);
          drawing.beginPath();
          drawing.ellipse(value5, value6, .3, .24, 0, 0, headwearFullTurn);
          drawing.fill();
          drawing.strokeStyle = trim;
          drawing.lineWidth = .24;
          drawing.beginPath();
          drawing.ellipse(value5, value6, .46, .36, 0, 0, headwearFullTurn);
          drawing.stroke();
          z.strokeStyle = reliefColor(1.4);
          z.lineWidth = .26;
          z.beginPath();
          z.ellipse(value5, value6, .46, .36, 0, 0, headwearFullTurn);
          z.stroke();
        }
        drawing.fillStyle = trim;
        drawing.fillRect(-1, y.h - 1, y.w + 2, 2);
        paintClothSeam(drawing, z, polylinePath([[-1, y.h - 1.05], [y.w + 1, y.h - 1.05]]), {
          deep: 1,
          wide: .26,
          shade: shadeColor(trim, .5)
        });
        const linearGradient = drawing.createLinearGradient(0, y.h, 0, y.h - 1.6);
        linearGradient.addColorStop(0, clothShadow(.5));
        linearGradient.addColorStop(1, clothShadow(0));
        drawing.fillStyle = linearGradient;
        drawing.fillRect(-1, y.h - 1.6, y.w + 2, 1.7);
        const ratio2 = y.w / 2;
        const value7 = y.h * .67;
        if (!backwards) {
          embroiderPatch(drawing, z, y, crewCrestPath(this.def.crew, ratio2, value7, 2.35), trim, 1, 2.5, ratio2, value7);
        }
        for (const item28 of backwards ? [ratio2] : [0, y.w]) {
          for (const [item29, item30] of [[3.5, seamColor], [3, backwards ? shadeColor(this.def.look.skin, .72) : shadeColor(this.def.look.hair.color, .6)]]) {
            drawing.fillStyle = item30;
            drawing.beginPath();
            drawing.ellipse(item28, y.h - 1.5, item29, item29 * .98, 0, Math.PI, 0);
            drawing.fill();
          }
          drawing.fillStyle = clothShadow(.4);
          drawing.beginPath();
          drawing.ellipse(item28, y.h - 1.5, 3, 2.95, 0, Math.PI, 0);
          drawing.ellipse(item28, y.h - 1.2, 2.7, 2.3, 0, 0, Math.PI, true);
          drawing.fill();
          blurReliefStroke(z, y, value8 => {
            value8.ellipse(item28, y.h - 1.5, 3.3, 3.25, 0, Math.PI, 0);
          }, .55, 1.2);
        }
      }
    });
    this.touch.push({
      y: rimHeight,
      way: -1,
      reach: 1.3,
      k: .6
    });
    this.dye(trim, 0, .3, .7);
    const buttonY = this.peak + 1.95;
    mesh.sweep([[0, buttonY - .3, -.9], [0, buttonY, -.9], [0, buttonY + .26, -.9]], value4 => value4 < .9 ? [.85, .85] : [.5, .5], this.n(8, 6), {
      up: [0, 0, 1],
      round: "end"
    });
    if (backwards) {
      this.strapFront(rimHeight, trim);
    } else {
      this.strap(value4 => rimHeight(value4) + .75, .55, 1.05, trim);
    }
    this.board(value4 => rimHeight(value4) + .3, .78, {
      len: backwards ? 7.4 : 6.2,
      wide: 1.1,
      to: backwards ? Math.PI : 0,
      rise: backwards ? 0 : .52,
      bend: 2.3,
      top: item26.color2 ?? color,
      under: shadeColor(color, .72),
      binding: color,
      badge: (x, y, z) => {
        const apply3 = value4 => {
          value4.moveTo(17.9, 4.5);
          value4.arc(16.4, 4.5, 1.5, 0, headwearFullTurn);
        };
        x.fillStyle = "#e8c34a";
        x.beginPath();
        apply3(x);
        x.fill();
        blurReliefFill(y, z, apply3, .7, .05);
        x.strokeStyle = "#8d6a16";
        x.lineWidth = .14;
        x.beginPath();
        x.arc(16.4, 4.5, 1.24, 0, headwearFullTurn);
        x.stroke();
        x.fillStyle = "#8d6a16";
        x.beginPath();
        crewCrestPath(this.def.crew, 16.4, 4.5, .78)(x);
        x.fill("evenodd");
      }
    });
  }
  strapFront(rimHeight, color) {
    const {
      g: mesh
    } = this;
    const buckleY = rimHeight(0) + .65;
    const buckleZ = this.rad(0, buckleY) + .3;
    this.dye(color, 0, .3, .7, fabricIndex.nylon);
    const columns = this.n(7, 5);
    const strap = this.wrap(2, columns, (x, y, z) => {
      const value4 = rimHeight(y) + .65 + (x * 2 - 1) * .6;
      z[0] = this.rad(y, value4) + 1;
      z[1] = value4;
    }, {
      arc: [-.42, .42]
    });
    mesh.rim(mesh.rowEdges(strap, columns, 2, true), .3, 0, .7);
    this.dye("#d9dde4", .8, .8, .6, fabricIndex.metal);
    mesh.sweep([[-1.6, buckleY - .74, buckleZ], [-.4, buckleY - .74, buckleZ + .05], [-.4, buckleY + .74, buckleZ - .1], [-1.6, buckleY + .74, buckleZ - .15]], () => [.15, .13], 5, {
      closed: true,
      up: [0, 0, 1]
    });
  }
  trapper({
    color,
    color2: trim = shadeColor(color, .6)
  }) {
    const {
      g: mesh,
      k: hairBuilder
    } = this;
    const rimHeight = headwearHeightByType.cap;
    const seamColor = shadeColor(color, .6);
    const furColor = "#fff1d6";
    const ripple = (first, second) => .55 * Math.sin(first * 3.1 + second * 2) + .45 * Math.sin(first * 7.3 - second * 3 + 1);
    const paintFur = (x, y, z) => {
      fillAtlasPatch(x, y, furColor);
      for (let index16 = 0, index17 = y.w * y.h * 1.5; index16 < index17; index16++) {
        const value13 = this.rnd.next() * y.w;
        const value14 = this.rnd.next() * y.h;
        const value15 = this.rnd.range(.7, 1.5);
        paintThread(x, z, value13, value14, value13 + this.rnd.range(-.4, .4), value14 + value15, this.rnd.range(.14, .26), shadeColor(furColor, this.rnd.range(.66, .86)), -1);
      }
      shadeFabricEdges(x, y, .2, .3, .4);
    };
    this.dye(color, .05, .35, .9, fabricIndex.nylon);
    this.dome(rimHeight, (first, second) => 1 + 1.1 * smoothBodyStep(0, .9, second) + 1 * Math.sin(Math.PI * second ** .85) ** 1.2 + .28 * Math.abs(Math.sin(first * 2)) ** .5 * Math.sin(Math.PI * second) - .3 * smoothBodyFalloff(second, .46, .05), {
      rows: 11,
      cols: 34,
      H: 21,
      paint: (x, y, z) => {
        fillAtlasPatch(x, y, color);
        for (let index16 = 0; index16 <= 4; index16++) {
          const value13 = index16 / 4 * y.w;
          paintClothSeam(x, z, polylinePath([[value13, 0], [value13, y.h]]), {
            deep: 2,
            wide: .4,
            shade: seamColor
          });
          for (const item29 of [-.45, .45]) {
            paintClothStitches(x, z, polylinePath([[value13 + item29, 0], [value13 + item29, y.h]]), seamColor, {
              long: .34,
              gap: .16,
              wide: .1
            });
          }
        }
        paintClothSeam(x, z, polylinePath([[-1, y.h * .54], [y.w + 1, y.h * .54]]), {
          deep: 2.4,
          wide: .5,
          shade: seamColor
        });
        for (let index17 = 0; index17 < 26; index17++) {
          const value14 = this.rnd.next() * y.w;
          const value15 = this.rnd.next() < .5 ? 1 : -1;
          paintThread(x, z, value14, y.h * .54 + value15 * .2, value14 + this.rnd.range(-.8, .8), y.h * .54 + value15 * this.rnd.range(1.2, 2.6), .3, seamColor, -1.4);
        }
      }
    });
    this.dye(furColor, 0, .2, .9, fabricIndex.fleece);
    this.roll(value13 => rimHeight(value13) + .75, 1.15, .2, (first, second) => 1.75 + .2 * ripple(first * 2, second * 2), paintFur, {
      rows: 4
    });
    const flapAngle = 1.02;
    const flapHalfHeight = value13 => 2.95 * Math.sqrt(Math.max(4e-4, 1 - Math.abs(value13 / flapAngle) ** 5)) + .2 * ripple(value13 * 5, 0);
    const flapCenter = value13 => rimHeight(value13) + 3.1 - .5 * (value13 / flapAngle) ** 2;
    const flapDepth = (first, second) => 3.3 + .95 * second + .18 * ripple(first * 3, second * 2);
    this.roll(flapCenter, flapHalfHeight, 1.1, flapDepth, paintFur, {
      rows: 6,
      cols: this.n(24, 14),
      arc: [-flapAngle, flapAngle],
      W: 21,
      p: 3.6
    });
    const flapPoint = (x, y, z = 0) => {
      const value13 = flapCenter(x) + y * flapHalfHeight(x);
      const value14 = this.rad(x, value13) + flapDepth(x, y) + z;
      return [Math.sin(x) * value14, value13, Math.cos(x) * value14 - .8];
    };
    for (const [item26, item27] of [[-.72, 1.7], [-.5, 2.7], [.42, 1.5], [.6, 3.1], [.78, 1.9]]) {
      const value4 = flapPoint(item26, -.9, -.5);
      this.dye("#dff4ff", .9, .95, .75, fabricIndex.plain);
      mesh.sweep([addScaledPoint(value4, [0, .4, 0]), addScaledPoint(value4, [0, -item27 * .35, 0]), addScaledPoint(value4, [0, -item27 * .7, 0]), addScaledPoint(value4, [0, -item27, 0])], value13 => {
        const value14 = mixBodyValue(.4, .05, value13 ** .8);
        return [value14, value14];
      }, this.n(5, 4), {
        up: [0, 0, 1]
      });
    }
    const dialCenter = flapPoint(0, .14, .15);
    const dialNormal = normalizePoint([0, .08, 1]);
    const dialRadius = 2.45;
    const segments = this.n(13, 9);
    const dialPatch = this.atlas.rect(5, 5, 22, (drawing, second) => {
      const apply5 = (value13, value14, value15, lineWidth, strokeStyle) => {
        drawing.strokeStyle = strokeStyle;
        drawing.lineWidth = lineWidth;
        drawing.beginPath();
        drawing.moveTo(2.5 + Math.sin(value13) * value14, 2.5 - Math.cos(value13) * value14);
        drawing.lineTo(2.5 + Math.sin(value13) * value15, 2.5 - Math.cos(value13) * value15);
        drawing.stroke();
      };
      fillAtlasPatch(drawing, second, "#fbfdff");
      for (const [item29, item30, item31] of [[-2.3, 0, "#2f8fd8"], [0, 2.3, "#e8432a"]]) {
        drawing.strokeStyle = item31;
        drawing.lineWidth = .42;
        drawing.beginPath();
        drawing.arc(2.5, 2.5, 1.95, item29 - Math.PI / 2, item30 - Math.PI / 2);
        drawing.stroke();
      }
      for (let index16 = -4; index16 <= 4; index16++) {
        apply5(index16 / 4 * 2.3, index16 % 2 ? 1.62 : 1.45, 2.2, .13, "#1a2740");
      }
      paintAthleteNumber(drawing, "0", 2.5, 2.5 + 1.18, 1.25, 1.4, {
        fill: "#1a2740"
      });
      apply5(0, -.5, 1.6, .3, "#ff5a1f");
      drawing.fillStyle = "#1a2740";
      drawing.beginPath();
      drawing.arc(2.5, 2.5, .36, 0, headwearFullTurn);
      drawing.fill();
    });
    this.dye(trim, .7, .85, 1, fabricIndex.metal);
    mesh.sweep([addScaledPoint(dialCenter, dialNormal, -.5), addScaledPoint(dialCenter, dialNormal, .45), addScaledPoint(dialCenter, dialNormal, .62)], value13 => [dialRadius * (value13 < .95 ? 1.12 : 1), dialRadius * (value13 < .95 ? 1.12 : 1)], segments, {
      up: [0, 1, 0]
    });
    this.dye("#ffffff", .4, .8, 0, fabricIndex.plain);
    mesh.map(mesh.disc(addScaledPoint(dialCenter, dialNormal, .64), dialNormal, dialRadius, dialRadius, segments), dialPatch, (item29, index16, item30, item31, item32) => {
      item32[0] = 2.5 + (index16 - dialCenter[0]) * 1.01;
      item32[1] = 2.5 + (item30 - dialCenter[1] - .08) * 1.01;
    });
    for (const item28 of [1, -1]) {
      const value5 = this.n(6, 4);
      const value6 = this.n(7, 6) + 1;
      const value7 = this.rad(item28 * 1.62, 13.4) + 1.2;
      const values2 = sampleCatmullRom([[item28 * value7, 14.7, -1.2], [item28 * (value7 + 1), 11.6, -1.3], [item28 * (value7 + 2), 8, -1.1], [item28 * (value7 + 2.6), 4.2, -.7]], value5);
      const value8 = normalizePoint([item28, .3, .12]);
      const apply3 = value13 => mixBodyValue(.84, 1.06, smoothBodyStep(0, .7, value13)) * Math.sqrt(Math.max(.03, 1 - smoothBodyStep(.68, 1.04, value13) ** 2));
      const callback = superellipseProfile(1, 1, 3);
      const value9 = hairBuilder.chain(`flap${item28}`, [values2[0], values2[values2.length >> 1], values2[values2.length - 1]], {
        stiff: 74,
        drag: 4.2,
        air: .5,
        radius: .5,
        limit: .7,
        firm: 4
      });
      const value10 = value9.at[value9.at.length - 1];
      this.dye(furColor, 0, .2, .9, fabricIndex.fleece);
      const rect = this.atlas.rect(9, 13, 11, paintFur);
      const apply4 = value13 => (x, y, z) => {
        z[0] = value13 * (.5 + .48 * Math.cos(y * headwearFullTurn));
        z[1] = 13 * mixBodyValue(.99, .01, x);
      };
      this.follow(sweepProfile(mesh, values2, [value8], value6, (x, y, z) => {
        callback(y, z);
        const value13 = 4.1 * apply3(x) + .22 * ripple(x * 9, y * 6);
        z[0] *= value13;
        z[1] = z[1] * .85 + (z[1] < 0 ? -.3 * apply3(x) : 0);
      }, {
        skin: {
          rect,
          uv: apply4(9)
        }
      }), value9, values2.length - 1, value6);
      this.dye(color, .05, .35, .9, fabricIndex.nylon);
      const rect2 = this.atlas.rect(7, 13, 11, (x, y, z) => {
        fillAtlasPatch(x, y, color);
        for (const item29 of [.12, .88]) {
          paintClothStitches(x, z, polylinePath([[y.w * item29, 0], [y.w * item29, y.h]]), seamColor, {
            long: .36,
            gap: .16,
            wide: .1,
            pull: 1
          });
        }
        paintClothSeam(x, z, polylinePath([[-1, y.h * .5], [y.w + 1, y.h * .5]]), {
          deep: 1.8,
          wide: .4,
          shade: seamColor
        });
      });
      this.follow(sweepProfile(mesh, values2.map(item29 => addScaledPoint(item29, value8, .95)), [value8], value6, (x, y, z) => {
        callback(y, z);
        z[0] *= 3.15 * apply3(x);
        z[1] *= .32;
      }, {
        skin: {
          rect: rect2,
          uv: apply4(7)
        }
      }), value9, values2.length - 1, value6);
      const value11 = addScaledPoint(values2[values2.length - 1], value8, .5);
      const value12 = mesh.begin();
      this.dye(trim, .05, .35, .8, fabricIndex.rib);
      mesh.sweep([addScaledPoint(value11, [0, .8, 0]), addScaledPoint(value11, [item28 * .15, -1.5, .1]), addScaledPoint(value11, [item28 * .1, -3.2, 0])], () => [.2, .2], 4, {
        up: [0, 0, 1]
      });
      this.dye(furColor, 0, .2, .9, fabricIndex.fleece);
      mesh.sweep([addScaledPoint(value11, [item28 * .1, -2.9, 0]), addScaledPoint(value11, [item28 * .1, -3.7, 0]), addScaledPoint(value11, [item28 * .1, -4.5, 0])], () => [.95, .95], this.n(6, 5), {
        up: [0, 0, 1],
        round: true
      });
      hairBuilder.hang(mesh.end(value12), value9, () => value10);
    }
    this.touch.push({
      y: rimHeight,
      way: -1,
      reach: 1.6,
      k: .6
    });
  }
  trucker({
    color,
    color2: panelColor = "#fff3dc"
  }) {
    const {
      g: mesh
    } = this;
    const rimHeight = headwearHeightByType.cap;
    const seamColor = shadeColor(color, .45);
    const pipingColor = "#d8421c";
    const panelAngle = 1.1;
    const panelWeight = value4 => smoothBodyStep(panelAngle + .12, panelAngle - .2, Math.abs(value4));
    this.dye(color, 0, .3);
    this.dome(rimHeight, (first, second) => .85 + 1 * smoothBodyStep(0, 1, second) + mixBodyValue(.5, 3, panelWeight(first)) * Math.sin(Math.PI * second ** mixBodyValue(.9, .7, panelWeight(first))) ** 1.1, {
      rows: 12,
      cols: 38,
      H: 21,
      paint: (drawing, y, z) => {
        fillAtlasPatch(drawing, y, color);
        drawing.strokeStyle = seamColor;
        drawing.lineWidth = .2;
        drawing.beginPath();
        for (let index16 = -y.h; index16 < y.w; index16 += .92) {
          drawing.moveTo(index16, 0);
          drawing.lineTo(index16 + y.h, y.h);
          drawing.moveTo(index16, y.h);
          drawing.lineTo(index16 + y.h, 0);
        }
        drawing.stroke();
        for (const item26 of [0, y.w]) {
          drawing.fillStyle = shadeColor(color, .8);
          drawing.fillRect(item26 - .6, 0, 1.2, y.h);
        }
        const ratio = y.w / 2;
        const value4 = panelAngle / headwearFullTurn * y.w;
        drawing.fillStyle = panelColor;
        drawing.fillRect(ratio - value4, -1, 2 * value4, y.h + 2);
        for (const item27 of [-1, 1]) {
          paintClothSeam(drawing, z, polylinePath([[ratio + item27 * value4, 0], [ratio + item27 * value4, y.h]]), {
            deep: 2,
            wide: .4,
            shade: seamColor
          });
          paintClothStitches(drawing, z, polylinePath([[ratio + item27 * (value4 - .55), 0], [ratio + item27 * (value4 - .55), y.h]]), pipingColor, {
            long: .34,
            gap: .16,
            wide: .11
          });
        }
        drawing.save();
        drawing.translate(ratio, y.h * .615);
        drawing.scale(1, 1.62);
        drawing.fillStyle = pipingColor;
        drawing.fillRect(-9, 2.35, 18, .42);
        drawing.fillRect(-9, 3, 18, .22);
        paintAthleteNumber(drawing, "MABEL", 0, 1.65, 2.75, 10.6, {
          fill: pipingColor,
          stroke: "#4a1a12",
          line: .36,
          stretch: 110
        });
        drawing.translate(0, -.5);
        drawing.fillStyle = "#4a1a12";
        drawing.fillRect(-3.9, -3.7, 4.7, 1.9);
        drawing.beginPath();
        drawing.moveTo(1.05, -1.8);
        drawing.lineTo(1.05, -3.6);
        drawing.lineTo(2.5, -3.6);
        drawing.lineTo(3, -2.8);
        drawing.lineTo(3.9, -2.6);
        drawing.lineTo(3.9, -1.8);
        drawing.fill();
        drawing.fillStyle = panelColor;
        drawing.fillRect(1.5, -3.3, .85, .6);
        for (const [item28, item29] of [[.66, panelColor], [.46, "#4a1a12"]]) {
          drawing.fillStyle = item29;
          for (const item30 of [-3, -1.8, 1.6, 3.1]) {
            drawing.beginPath();
            drawing.arc(item30, -1.7, item28, 0, headwearFullTurn);
            drawing.fill();
          }
        }
        drawing.restore();
        const linearGradient = drawing.createLinearGradient(0, y.h, 0, y.h - 3.6);
        linearGradient.addColorStop(0, clothShadow(.42));
        linearGradient.addColorStop(.5, "rgba(150,96,40,.28)");
        linearGradient.addColorStop(1, "rgba(150,96,40,0)");
        drawing.fillStyle = linearGradient;
        drawing.fillRect(-1, y.h - 3.6, y.w + 2, 3.7);
        drawing.fillStyle = shadeColor(this.def.look.hair.color, .6);
        for (const item31 of [0, y.w]) {
          drawing.beginPath();
          drawing.ellipse(item31, y.h - 1.5, 3, 2.9, 0, Math.PI, 0);
          drawing.fill();
        }
      }
    });
    this.touch.push({
      y: rimHeight,
      way: -1,
      reach: 1.3,
      k: .6
    });
    this.dye(panelColor, 0, .3, .8);
    const buttonY = this.peak + 2;
    mesh.sweep([[0, buttonY - .3, -.9], [0, buttonY, -.9], [0, buttonY + .26, -.9]], value4 => value4 < .9 ? [.85, .85] : [.5, .5], this.n(8, 6), {
      up: [0, 0, 1],
      round: "end"
    });
    this.strap(value4 => rimHeight(value4) + .75, .55, 1.05, seamColor);
    this.board(value4 => rimHeight(value4) + .3, .78, {
      len: 6.9,
      wide: 1.12,
      to: 0,
      rise: .5,
      bend: 3.4,
      top: color,
      under: shadeColor(color, .66),
      binding: seamColor
    });
    const segments = this.n(16, 9);
    const pipingPath = Array.from({
      length: segments + 1
    }, (first, second) => {
      const value4 = mixBodyValue(-panelAngle, panelAngle, second / segments);
      const value5 = rimHeight(value4) + .95;
      const value6 = this.rad(value4, value5) + 1.75;
      return [Math.sin(value4) * value6, value5, Math.cos(value4) * value6 - .8];
    });
    this.dye(pipingColor, .1, .4, .9, fabricIndex.rib);
    mesh.sweep(pipingPath, () => [.42, .42], this.n(5, 4), {
      up: [0, 1, 0]
    });
  }
  beanie({
    color,
    color2: cuffColor = color
  }) {
    const rimHeight = headwearHeightByType.beanie;
    const ribCount = 44;
    const sculptRibs = this.detail === 3;
    const lean = variantFromId(this.def.id, 2) ? 1 : -1;
    this.dye(color, 0, .2, .85, fabricIndex.knit);
    this.dome(value4 => rimHeight(value4) + 1.2, (x, y, z) => .7 + 1.5 * Math.sin(Math.PI * Math.min(1, y * .9 + .1)) ** .75 * smoothBodyStep(2.6, 4.9, z - rimHeight(x)) - .3 * Math.abs(Math.cos(x * 4 + .4)) ** 3 * smoothBodyStep(.5, .92, y), {
      rows: 9,
      cols: 34,
      H: 19,
      paint: (drawing, y, z) => {
        fillAtlasPatch(drawing, y, color);
        paintRibs(drawing, z, y, y.w / ribCount, 2.2, shadeColor(color, .6), 0, y.h, .5);
        for (let index16 = 0; index16 <= 8; index16++) {
          paintThread(drawing, z, (index16 + .37) / 8 * y.w, -.2, (index16 + .37) / 8 * y.w, y.h * .42, .7, shadeColor(color, .55), -2);
        }
        const linearGradient = drawing.createLinearGradient(0, y.h * .86, 0, y.h * .7);
        linearGradient.addColorStop(0, clothShadow(.5));
        linearGradient.addColorStop(1, clothShadow(0));
        drawing.fillStyle = linearGradient;
        drawing.fillRect(-1, y.h * .6, y.w + 2, y.h);
      },
      warp: (x, y, z) => {
        const value4 = smoothBodyStep(.15, .95, z);
        x[2] -= 2.1 * value4 * value4;
        x[0] += lean * .55 * value4 * value4;
        x[1] += .9 * value4 - .7 * value4 * capBackWeight(y) - .22 * Math.sin(z * 9 + y) * capBackWeight(y) * Math.sin(Math.PI * z);
      }
    });
    this.dye(cuffColor, 0, .2, .9, fabricIndex.knit);
    const badgeX = 28 + lean * 5.6;
    const crew = this.def.crew;
    this.roll(value4 => rimHeight(value4) + 1.75 + .12 * Math.sin(value4 * 2 + 1), 2.05, .3, (first, second) => 1.42 + .14 * second + .06 * Math.sin(first * 3 + 1) - (sculptRibs ? .13 * Math.abs(Math.cos(first * ribCount / 2)) : 0), (drawing, y, drawing2) => {
      fillAtlasPatch(drawing, y, cuffColor);
      paintRibs(drawing, drawing2, y, y.w / ribCount, 2.4, shadeColor(cuffColor, .6));
      shadeFabricEdges(drawing, y, .12, .3, .5);
      const value4 = 1.9;
      const value5 = y.h * .24;
      const value6 = y.h * .76;
      const apply3 = value7 => {
        value7.rect(badgeX - value4, value5, value4 * 2, value6 - value5);
      };
      drawing.fillStyle = clothShadow(.45);
      drawing.fillRect(badgeX - value4 + .12, value5 + .16, value4 * 2 + .06, value6 - value5);
      drawing.fillStyle = color === cuffColor ? shadeColor(color, .5) : color;
      drawing.beginPath();
      apply3(drawing);
      drawing.fill();
      drawing2.fillStyle = reliefColor(0);
      drawing2.fillRect(badgeX - value4, value5, value4 * 2, value6 - value5);
      blurReliefFill(drawing2, y, apply3, 1.8, .05);
      embroiderPatch(drawing, drawing2, y, crewCrestPath(crew, badgeX, (value5 + value6) / 2, .92), color === cuffColor ? "#f5efe2" : cuffColor, 1, 1, badgeX, (value5 + value6) / 2);
      for (const item26 of [-1, 1]) {
        paintClothStitches(drawing, drawing2, polylinePath([[badgeX + item26 * (value4 - .24), value5], [badgeX + item26 * (value4 - .24), value6]]), "#f5efe2", {
          long: .2,
          gap: .1,
          wide: .08
        });
      }
    }, {
      rows: 3,
      p: 4.2,
      cols: sculptRibs ? ribCount * 3 : this.n(32, 18)
    });
  }
  durag({
    color,
    color2: trim = shadeColor(color, 1.4)
  }) {
    const rimHeight = headwearHeightByType.durag;
    const seamColor = shadeColor(color, .6);
    this.dye(color, .08, .2, .8, fabricIndex.satin);
    this.dome(rimHeight, (first, second) => .42 + .14 * smoothBodyFalloff(Math.sin(first), 0, .06) * smoothBodyStep(.02, .2, second) + .1 * Math.abs(Math.sin(first * 7)) * smoothBodyStep(.55, 0, second) * capBackWeight(first), {
      H: 21,
      paint: (drawing, y, z) => {
        fillAtlasPatch(drawing, y, color);
        const linearGradient = drawing.createLinearGradient(0, y.h * .18, 0, y.h * .62);
        for (const [item26, item27] of [[0, 0], [.4, .34], [.55, .34], [1, 0]]) {
          linearGradient.addColorStop(item26, `rgba(255,255,255,${item27})`);
        }
        drawing.fillStyle = linearGradient;
        drawing.fillRect(-1, y.h * .18, y.w + 2, y.h * .44);
        for (const item28 of [y.w / 2, 0, y.w]) {
          paintClothSeam(drawing, z, polylinePath([[item28, 0], [item28, y.h]]), {
            deep: 1.8,
            wide: .4,
            shade: seamColor
          });
          for (const item29 of [-.4, .4]) {
            paintClothStitches(drawing, z, polylinePath([[item28 + item29, 0], [item28 + item29, y.h]]), trim, {
              long: .3,
              gap: .14,
              wide: .08
            });
          }
        }
        for (const item30 of [-1, 1]) {
          for (let index16 = 0; index16 < 9; index16++) {
            const value4 = y.w / 2 + item30 * (27 - index16 * 1.1);
            const value5 = y.h - .6 - index16 * .5;
            paintThread(drawing, z, value4, value5, value4 - item30 * (6 + index16 * 1.5), value5 - 2.5 - index16 * 1.1, .42, seamColor, -1.8);
          }
        }
        for (const item31 of [-1, 1]) {
          for (const [item32, item33] of [[8, 1.6], [15, 1.2]]) {
            blurReliefStroke(z, y, value6 => {
              value6.moveTo(y.w / 2 + item31 * item32, y.h);
              value6.quadraticCurveTo(y.w / 2 + item31 * (item32 + 5), y.h * .55, y.w / 2 + item31 * (item32 + 11), y.h * .2);
            }, .9, item33);
          }
        }
      }
    });
    const paintBand = (drawing, y, z) => {
      fillAtlasPatch(drawing, y, color);
      drawing.fillStyle = trim;
      drawing.fillRect(-1, y.h * .44, y.w + 2, y.h * .12);
      for (let index16 = 0; index16 < 40; index16++) {
        const value4 = this.rnd.next() * y.w;
        paintThread(drawing, z, value4, y.h * this.rnd.range(.1, .9), value4 + this.rnd.range(-3, 3), y.h * this.rnd.range(.2, .8), .16, seamColor, -1);
      }
      shadeFabricEdges(drawing, y, .2);
    };
    this.roll(value4 => rimHeight(value4) + 1.05 + .5 * Math.sin(value4), .85, .42, .95, paintBand, {
      rows: 4
    });
    this.roll(value4 => rimHeight(value4) + 1.05 - .5 * Math.sin(value4), .85, .42, 1.12, paintBand, {
      rows: 4
    });
    const tiePatch = this.atlas.rect(3.2, 13, 11, (x, y, z) => {
      fillAtlasPatch(x, y, color);
      for (const item26 of [.5, y.w - .5]) {
        paintClothStitches(x, z, polylinePath([[item26, 0], [item26, y.h]]), trim, {
          long: .3,
          gap: .14,
          wide: .09
        });
      }
      for (let index16 = 0; index16 < 9; index16++) {
        paintThread(x, z, y.w * this.rnd.next(), 0, y.w * this.rnd.next(), this.rnd.range(3, 8), .3, seamColor, -1.4);
      }
    });
    this.knot(rimHeight(Math.PI) + 1.05, color, 14, 1.5, {
      rect: tiePatch,
      fold: .3
    });
    const backY = rimHeight(Math.PI);
    const tailPath = this.k.fall([0, backY + .8, -this.rad(Math.PI, backY) - 1.1], [0, -.9, -.42], 8.5, this.n(5, 4), {
      g: .25,
      off: .6,
      body: true
    });
    const rows = tailPath.length - 1;
    const columns = this.n(9, 7);
    const section = superellipseProfile(1, 1, 2.6);
    const chain = this.k.chain("tail", [tailPath[0], tailPath[rows >> 1], tailPath[rows]], {
      stiff: 120,
      drag: 2.5,
      air: 2.4,
      radius: .6,
      limit: 1.3,
      wave: [0, .1, -1]
    });
    this.dye(color, .2, .55, .8, fabricIndex.satin);
    this.follow(sweepProfile(this.g, tailPath, [[0, .3, -1]], columns, (x, y, z) => {
      section(y, z);
      const value4 = z[0];
      z[0] = value4 * mixBodyValue(4.3, 3, x);
      z[1] = z[1] * .13 + .34 * Math.sin(value4 * 6.2) * mixBodyValue(.4, 1, x) - .9 * value4 * value4;
    }, {
      skin: {
        rect: tiePatch,
        uv: (x, y, z) => {
          z[0] = 1.6 + 1.5 * Math.cos(y * headwearFullTurn);
          z[1] = 13 * mixBodyValue(.98, .3, x);
        }
      }
    }), chain, rows, columns);
  }
  bucket({
    color,
    color2: trim = shadeColor(color, .7)
  }) {
    const {
      g: mesh
    } = this;
    const rimHeight = headwearHeightByType.bucket;
    const seamColor = shadeColor(color, .6);
    const topY = this.peak + 1.35;
    const phase = variantFromId(this.def.id, 7);
    const baseRadius = value4 => this.rad(value4, rimHeight(value4)) + .62;
    const crease = (first, second) => .34 * smoothBodyFalloff(first, .9, .5) * smoothBodyFalloff(second, .42, .14) + .4 * smoothBodyFalloff(first, -2.3, .6) * smoothBodyFalloff(second, .36, .16) + .06 * Math.sin(first * 5 + phase + second * 6);
    const rows = this.n(9, 6);
    const width = 56;
    const height = 17;
    const wallEnd = .6;
    const lipEnd = .68;
    const rowFractions = Array.from({
      length: rows + 1
    }, (first, second) => {
      const ratio = second / rows;
      if (ratio < .62) {
        return ratio / .62 * wallEnd;
      }
      if (ratio < .78) {
        return mixBodyValue(wallEnd, lipEnd, (ratio - .62) / .16);
      }
      return mixBodyValue(lipEnd, 1, (ratio - .78) / .22);
    });
    this.dye(color, 0, .3, .9, fabricIndex.denim);
    const topRadius = value4 => baseRadius(value4) * .86 + .5;
    const crown = this.wrap(rows, this.n(34, 18), (x, y, z, w) => {
      const rowFraction = rowFractions[w];
      const value4 = baseRadius(y);
      const value5 = topRadius(y);
      const value6 = topY - .55 * capBackWeight(y) - .3;
      if (rowFraction <= wallEnd) {
        const ratio = rowFraction / wallEnd;
        z[0] = mixBodyValue(value4, value5, ratio ** 1.3) + .3 * Math.sin(Math.PI * ratio) - crease(y, rowFraction);
        z[1] = mixBodyValue(rimHeight(y) - .1, value6, ratio);
      } else if (rowFraction <= lipEnd) {
        const ratio2 = (rowFraction - wallEnd) / (lipEnd - wallEnd);
        z[0] = value5 + .2 * Math.sin(ratio2 * Math.PI) - .5 * ratio2 * ratio2;
        z[1] = value6 + .5 * ratio2;
      } else {
        const ratio3 = (rowFraction - lipEnd) / (1 - lipEnd);
        z[0] = (value5 - .5) * (1 - ratio3);
        z[1] = value6 + .5 - .35 * Math.sin(ratio3 * Math.PI) + .25 * ratio3;
      }
    }, {
      W: width,
      H: height,
      dens: 12,
      vs: rowFractions,
      paint: (drawing, y, z) => {
        fillAtlasPatch(drawing, y, color);
        const apply3 = value9 => height * (1 - value9);
        const value4 = apply3(wallEnd + .035);
        drawing.fillStyle = trim;
        drawing.fillRect(-1, apply3(.235), width + 2, apply3(.05) - apply3(.235));
        blurReliefFill(z, y, value9 => {
          value9.rect(-1, apply3(.235), width + 2, apply3(.05) - apply3(.235));
        }, 1.1, .05);
        for (const item26 of [.225, .06]) {
          paintClothStitches(drawing, z, polylinePath([[-1, apply3(item26)], [width + 1, apply3(item26)]]), shadeColor(trim, 1.5), {
            long: .36,
            gap: .18,
            wide: .1
          });
        }
        paintClothSeam(drawing, z, polylinePath([[-1, value4], [width + 1, value4]]), {
          deep: 2.2,
          wide: .42,
          shade: seamColor
        });
        for (const item27 of [-.55, .6]) {
          paintClothStitches(drawing, z, polylinePath([[-1, value4 + item27], [width + 1, value4 + item27]]), seamColor, {
            long: .36,
            gap: .16,
            wide: .1
          });
        }
        for (const item28 of [14, 42]) {
          paintClothSeam(drawing, z, polylinePath([[item28, value4], [item28, height]]), {
            deep: 1.4,
            wide: .3,
            shade: seamColor
          });
          for (const item29 of [-1, 1]) {
            const value5 = item28 + item29 * 2.2;
            const value6 = apply3(.44);
            drawing.strokeStyle = "#cfd6dc";
            drawing.lineWidth = .26;
            drawing.beginPath();
            drawing.arc(value5, value6, .42, 0, headwearFullTurn);
            drawing.stroke();
            drawing.fillStyle = shadeColor(color, .3);
            drawing.beginPath();
            drawing.arc(value5, value6, .3, 0, headwearFullTurn);
            drawing.fill();
            z.strokeStyle = reliefColor(1.4);
            z.lineWidth = .28;
            z.beginPath();
            z.arc(value5, value6, .42, 0, headwearFullTurn);
            z.stroke();
          }
        }
        const value7 = 41;
        const value8 = apply3(.26);
        const apply4 = value9 => {
          value9.moveTo(value7 + 2.1, value8);
          value9.arc(value7, value8, 2.1, 0, headwearFullTurn);
        };
        drawing.fillStyle = clothShadow(.4);
        drawing.beginPath();
        drawing.arc(value7 + .12, value8 + .2, 2.16, 0, headwearFullTurn);
        drawing.fill();
        drawing.fillStyle = "#fbf6ea";
        drawing.beginPath();
        apply4(drawing);
        drawing.fill();
        blurReliefFill(z, y, apply4, 1.7, .05);
        drawing.strokeStyle = trim;
        drawing.lineWidth = .3;
        drawing.beginPath();
        drawing.arc(value7, value8, 1.82, 0, headwearFullTurn);
        drawing.stroke();
        embroiderPatch(drawing, z, y, crewCrestPath(this.def.crew, value7, value8, 1.22), trim, 1, 1.3, value7, value8);
        for (const [item30, item31, item32] of [[36, .47, 5], [6, .4, 5.5], [48, .33, -4.6]]) {
          blurReliefStroke(z, y, value9 => {
            value9.moveTo(item30, apply3(item31));
            value9.quadraticCurveTo(item30 + item32 * .5, apply3(item31) + .9, item30 + item32, apply3(item31) + .3);
          }, 1.1, -2.2);
        }
        const linearGradient = drawing.createLinearGradient(0, height, 0, height - 1.6);
        linearGradient.addColorStop(0, clothShadow(.5));
        linearGradient.addColorStop(1, clothShadow(0));
        drawing.fillStyle = linearGradient;
        drawing.fillRect(-1, height - 1.6, width + 2, 1.7);
      }
    });
    mesh.tint(crown, (first, second) => mixBodyValue(.86, 1.04, smoothBodyStep(14, 23, second)));
    const frontWeight = value4 => smoothBodyStep(.36, .84, Math.cos(value4 + .12));
    const brimRange = mesh.begin();
    const topRows = this.n(3, 2);
    const bottomRows = this.n(2, 1);
    const halfThickness = .2;
    const profile = [];
    for (let index16 = 0; index16 <= topRows; index16++) {
      profile.push([index16 / topRows, halfThickness, index16 / topRows * 5]);
    }
    profile.push([1.03, 0, 5.4], [1, -halfThickness, 5.8]);
    for (let index17 = 1; index17 <= bottomRows; index17++) {
      profile.push([1 - index17 / bottomRows, -halfThickness, 5.8 + index17 / bottomRows * 2.4]);
    }
    const brimTextureHeight = 8.4;
    this.dye(color, 0, .3, .9, fabricIndex.denim);
    this.wrap(profile.length - 1, this.n(36, 20), (x, y, z, w) => {
      const [value4, value5] = profile[w];
      const value6 = 5.1 + .5 * Math.cos(y * 2) - .3 * Math.cos(y);
      const value7 = .42 * Math.sin(y * 3 + phase) + .24 * Math.sin(y * 5 + 2);
      const value8 = frontWeight(y);
      const value9 = 1 - (1 - Math.min(1, value4 * 1.5)) ** 2;
      const value10 = mixBodyValue(1, .3, value8);
      z[0] = baseRadius(y) - .12 + mixBodyValue(value4 * value6, 1.5 * value9 + .5 * value4, value8) - value5 * value8;
      z[1] = rimHeight(y) + .3 + mixBodyValue(-3.1 * value4 + .85 * value4 * value4, 4.7 * value4 ** 1.35, value8) + value7 * value4 * value4 * value10 + value5 * value10;
    }, {
      flip: true,
      W: width,
      H: brimTextureHeight,
      dens: 12,
      vs: profile.map(item26 => 1 - item26[2] / brimTextureHeight),
      paint: (drawing, y, drawing2) => {
        fillAtlasPatch(drawing, y, color);
        for (let index18 = 0; index18 < 5; index18++) {
          paintClothStitches(drawing, drawing2, polylinePath([[-1, .75 + index18 * .86], [width + 1, .75 + index18 * .86]]), seamColor, {
            long: .36,
            gap: .16,
            wide: .1,
            pull: 1
          });
        }
        drawing.fillStyle = trim;
        drawing.fillRect(-1, 4.65, width + 2, 1.35);
        drawing2.fillStyle = reliefColor(.9);
        drawing2.fillRect(-1, 4.65, width + 2, 1.35);
        drawing.fillStyle = clothShadow(.4);
        drawing.fillRect(-1, 4.57, width + 2, .1);
        drawing.fillStyle = shadeColor(trim, .94);
        drawing.fillRect(-1, 5.9, width + 2, 3);
        for (let index19 = 0; index19 < 3; index19++) {
          paintClothStitches(drawing, drawing2, polylinePath([[-1, 6.35 + index19 * .6], [width + 1, 6.35 + index19 * .6]]), shadeColor(trim, 1.45), {
            long: .4,
            gap: .24,
            wide: .09
          });
        }
        for (const [item26, item27, item28] of [[0, 1.3, .5], [brimTextureHeight, 7.2, .6]]) {
          const linearGradient = drawing.createLinearGradient(0, item26, 0, item27);
          linearGradient.addColorStop(0, clothShadow(item28));
          linearGradient.addColorStop(1, clothShadow(0));
          drawing.fillStyle = linearGradient;
          drawing.fillRect(-1, Math.min(item26, item27), width + 2, Math.abs(item26 - item27));
        }
      }
    });
    this.touch.push({
      y: rimHeight,
      way: -1,
      reach: 1.6,
      k: .6
    });
    this.k.bounce("brim", mesh.end(brimRange), [0, 14, 0], {
      stiff: 520,
      damp: 6,
      most: .018
    }, (x, y, z) => smoothBodyStep(.2, 2.6, rimHeight(skullAzimuth(x, z)) + .35 - y));
  }
  eyes(byType) {
    const {
      g: mesh,
      H: head
    } = this;
    const raisedGoggles = byType.goggles_up;
    const item26 = raisedGoggles ?? byType.goggles ?? byType.shades ?? byType.glasses ?? byType.round_glasses;
    if (!item26) {
      return;
    }
    const style = raisedGoggles ?? byType.goggles ? "goggles" : byType.shades ? "shades" : byType.glasses ? "glasses" : "round";
    const isGoggles = style === "goggles";
    const isRound = style === "round";
    const isShades = style === "shades";
    const rimSteps = this.n(15, 11);
    const sectionSteps = this.n(3, 4);
    if (isGoggles) {
      this.strapped(item26, !!raisedGoggles);
    }
    const centerY = raisedGoggles ? headwearHeightByType.goggles_up(0) + .15 : head.eye.y - (isShades ? .35 : .12);
    const centerX = isGoggles ? Math.max(3.1, head.eye.x - .05) : head.eye.x + (isRound ? .05 : .1);
    const cheekClearance = isRound ? Math.max(...[3.35, 3.7, 4.05].map(item31 => head.z(centerX + 2.5 * Math.cos(item31), centerY + 2.42 * Math.sin(item31)))) - .95 : 0;
    let baseZ = raisedGoggles ? this.rad(.3, centerY) + .35 : Math.max(head.z(centerX, head.eye.y), head.z(1.2, head.eye.y) - .6, cheekClearance) + (isGoggles ? .75 : .9);
    const curvature = isGoggles ? .055 : isShades ? .036 : .026;
    const lensDepth = (first, second) => baseZ + .25 - curvature * first * first - (raisedGoggles ? (second - centerY) * .42 : (second - centerY) * -.03);
    const shape = isRound ? [2.5, 2.42, 2] : isGoggles ? [2.8, 2.05, 2.5] : isShades ? [2.95, 2.25, 2.9] : [2.75, 1.95, 3.6];
    if (!raisedGoggles) {
      for (let index16 = 0, index17 = new Float64Array(facialExpressionNames.length * 3); index16 < 30; index16++) {
        const items = [centerX - 1.2 + index16 % 5 * .9, centerY - shape[1] - 2.2 + Math.floor(index16 / 5) * .8, 0];
        items[2] = head.z(items[0], items[1]);
        sampleFacialExpressionDeltas(head, ...items, index17);
        for (const [headwearExpressionOffset, headwearExpressionOffset2] of headwearExpressionOffsets) {
          for (let index18 = 0; index18 < 3; index18++) {
            items[index18] += index17[headwearExpressionOffset + index18] * headwearExpressionOffset2;
          }
        }
        if ((Math.abs(items[0] - centerX) / shape[0]) ** shape[2] + (Math.abs(items[1] - centerY) / shape[1]) ** shape[2] < 1.2) {
          baseZ += Math.max(0, items[2] + .15 - lensDepth(items[0], items[1]));
        }
      }
    }
    const rimOffset = value15 => {
      const cosine = Math.cos(value15);
      const sine = Math.sin(value15);
      const value16 = shape[2];
      const value17 = Math.pow(Math.abs(cosine) ** value16 + Math.abs(sine) ** value16, -1 / value16);
      const value18 = cosine * value17 * shape[0];
      const value19 = sine * value17 * shape[1];
      if (isRound) {
        return [value18, value19];
      }
      if (isShades) {
        return [value18 * (1 + .055 * value19), value19 + .13 * value18 + .05 * value18 * Math.max(0, value19)];
      }
      return [value18 * (1 + (isGoggles ? 0 : .035) * value19), value19 + (isGoggles ? -.04 : .03) * value18];
    };
    const frameColor = isGoggles ? item26.color2 ?? shadeColor(item26.color, .7) : item26.color;
    const lensColor = isGoggles ? item26.color : item26.color2 ?? (isShades ? "#14121f" : "#dff3ff");
    const tinted = !isShades && !isGoggles && !!item26.color2 && colorBrightness(lensColor) < .86;
    const rimWidth = isRound ? .17 : isGoggles ? .36 : isShades ? .44 : .38;
    const rimDepth = isRound ? .2 : isGoggles ? .5 : .34;
    const material = isRound ? fabricIndex.metal : fabricIndex.plain;
    const dyeFrame = () => this.dye(frameColor, isRound ? .9 : isGoggles ? .25 : .4, isRound ? .85 : .6, isRound ? .45 : .6, material);
    for (const item27 of [1, -1]) {
      const apply3 = (x, y, z = 0) => [item27 * (centerX + x), centerY + y, lensDepth(centerX + x, centerY + y) + z];
      const items2 = Array.from({
        length: rimSteps
      }, (first, second) => rimOffset(second / rimSteps * headwearFullTurn));
      const items3 = items2.map(([item31, item32]) => apply3(item31, item32));
      const callback = superellipseProfile(1, 1, isRound ? 2 : 3.4);
      if (isGoggles) {
        this.cup(items3, items2, apply3, frameColor, raisedGoggles ? .16 : .3, centerX);
      }
      dyeFrame();
      const value4 = sweepProfile(mesh, items3, [[0, 0, 1]], sectionSteps + (isRound ? 0 : 2), (x, y, z) => {
        callback(y, z);
        const value15 = 1 + (isRound || isGoggles ? 0 : .42) * Math.max(0, Math.sin(x * headwearFullTurn)) ** .7;
        z[0] *= rimWidth * value15;
        z[1] *= rimDepth;
      }, {
        closed: true
      });
      if (!isRound) {
        mesh.tint(value4, (x, y, z, w) => mixBodyValue(.8, 1.08, smoothBodyStep(-.5, .75, mesh.nrm[w * 3 + 1] * .7 + mesh.nrm[w * 3 + 2] * .5)));
      }
      this.pane(item27, items2, apply3, isShades && colorBrightness(lensColor) > .6 ? shadeColor(frameColor, .62) : lensColor, isGoggles ? .86 : isShades ? .95 : tinted ? .52 : .07, isShades ? "#150d24" : tinted ? shadeColor(lensColor, .55) : null);
      if (isGoggles) {
        continue;
      }
      const [value5, value6] = rimOffset(isRound ? .2 : .52);
      const value7 = apply3(value5, value6);
      const value8 = 12.55;
      const apply4 = (first, second) => this.side(first, second) + .2;
      const value9 = isShades ? .5 : isRound ? .13 : .4;
      const value10 = isRound ? .13 : .17;
      const items4 = [item27 * Math.max(Math.abs(value7[0]) + .35, apply4(centerY, 5.2) + .15), value7[1] + .05, value7[2] - 1];
      dyeFrame();
      if (isRound) {
        mesh.sweep([apply3(value5 - .1, value6, 0), apply3(value5 + .3, value6, -.05), items4], () => [.15, .15], sectionSteps, {
          up: [0, 1, 0]
        });
        this.dye("#e9edf0", .9, .85, .3, fabricIndex.metal);
        mesh.sweep([addScaledPoint(items4, [0, -.3, .1]), addScaledPoint(items4, [0, .3, .1])], () => [.2, .2], this.n(5, 5), {
          up: [0, 0, 1],
          round: true
        });
      } else {
        sweepProfile(mesh, [apply3(value5 - .35, value6, .02), apply3(value5 + .32, value6, -.02), items4], [[0, 1, 0]], sectionSteps + 2, (x, y, z) => {
          callback(y, z);
          z[0] *= mixBodyValue(rimDepth, value10, x);
          z[1] *= mixBodyValue(.62, value9, x);
        });
        this.dye("#e9edf0", .9, .85, 0, fabricIndex.metal);
        for (const item28 of [-.24, .12]) {
          mesh.disc(apply3(value5 + item28 - .1, value6, rimDepth + .045), normalizePoint([item27 * .12, 0, 1]), .12, .12, this.n(5, 5));
        }
      }
      dyeFrame();
      const value11 = sampleCatmullRom([items4, [item27 * apply4(mixBodyValue(value7[1], value8, .4), 3.2), mixBodyValue(value7[1], value8, .4), 3.2], [item27 * (apply4(value8, .4) + .05), value8, .2], [item27 * (apply4(value8 - .4, -1.8) + .12), value8 - .35, -1.8], [item27 * apply4(10.4, -3.2), 10.3, -3.1]], this.n(6, 5));
      sweepProfile(mesh, value11, [[0, 1, 0]], sectionSteps, (x, y, z) => {
        callback(y, z);
        z[0] *= value10;
        z[1] *= isRound ? value9 : mixBodyValue(value9, .26, smoothBodyStep(0, .75, x)) * mixBodyValue(1, 1.35, smoothBodyStep(.8, 1, x));
      });
      if (isRound) {
        mesh.sweep([apply3(-2.2, .35), apply3(-2.45, -.1, -.7), [item27 * 1.02, centerY - .5, head.z(1.02, centerY - .5) + .35]], () => [.075, .075], 4, {
          up: [0, 1, 0]
        });
        this.dye("#f0dccb", .4, .8, .35, fabricIndex.rubber);
        const value12 = centerY - .5;
        const apply5 = value15 => head.z(1, value15) + .16;
        mesh.sweep([[item27 * 1.05, value12 + .42, apply5(value12 + .42)], [item27 * 1.12, value12 - .42, apply5(value12 - .42)]], () => [.26, .13], this.n(4, 4), {
          up: normalizePoint([-item27 * .6, 0, 1]),
          round: true
        });
      }
    }
    dyeFrame();
    const bridgeOffset = rimOffset(Math.PI - (isRound ? .18 : .42));
    const bridgeX = centerX + bridgeOffset[0];
    const bridgeY = centerY + bridgeOffset[1];
    if (isGoggles) {
      this.dye(frameColor, .25, .6, .6, fabricIndex.plain);
      const [value13] = rimOffset(Math.PI);
      const value14 = sampleCatmullRom([[centerX + value13 + .1, centerY + .1, lensDepth(centerX + value13, centerY)], [.35, centerY + .42, lensDepth(0, centerY) + .12], [-.35, centerY + .42, lensDepth(0, centerY) + .12], [-(centerX + value13 + .1), centerY + .1, lensDepth(centerX + value13, centerY)]], this.n(6, 5));
      sweepProfile(mesh, value14, [[0, 0, 1]], sectionSteps, (x, y, z) => {
        const value15 = .3 + .1 * Math.abs(x * 2 - 1) + .05 * Math.sin(x * 40);
        z[0] = Math.cos(y * headwearFullTurn) * value15;
        z[1] = Math.sin(y * headwearFullTurn) * .2;
      });
      return;
    }
    const archHeight = isRound ? .45 : .3;
    const bridgePath = sampleCatmullRom([[bridgeX - .05, bridgeY, lensDepth(bridgeX, bridgeY)], [bridgeX * .45, bridgeY + archHeight, lensDepth(0, bridgeY) + .12], [-bridgeX * .45, bridgeY + archHeight, lensDepth(0, bridgeY) + .12], [-bridgeX + .05, bridgeY, lensDepth(bridgeX, bridgeY)]], this.n(5, 4));
    const bridgeSection = superellipseProfile(1, 1, isRound ? 2 : 3);
    sweepProfile(mesh, bridgePath, [[0, 0, 1]], sectionSteps, (x, y, z) => {
      bridgeSection(y, z);
      z[0] *= isRound ? .15 : rimWidth * .95;
      z[1] *= isRound ? .15 : rimDepth * .9;
    });
    if (item26.kind === "taped") {
      this.dye("#fbf7ee", 0, .3, .5, fabricIndex.tape);
      for (const [item29, item30] of [[-.24, 1], [.05, 1.1], [.32, .96]]) {
        mesh.sweep([[item29 - .2, bridgeY + archHeight * .84 + item29 * .1, lensDepth(0, bridgeY) + .1], [item29 + .2, bridgeY + archHeight * .84 - item29 * .12, lensDepth(0, bridgeY) + .1]], () => [.32 * item30, .32 * item30], this.n(6, 5), {
          up: [0, 1, 0]
        });
      }
    }
  }
  cup(rim, outline, project, color, clearance, centerX) {
    const {
      g: mesh,
      H: head
    } = this;
    const side = Math.sign(rim[0][0]);
    const columns = rim.length;
    const rows = this.n(3, 2);
    this.dye(shadeColor(color, .62), .05, .35, .7, fabricIndex.rubber);
    const innerRim = rim.map((item26, index16) => {
      const value4 = project(outline[index16][0] * .9, outline[index16][1] * .86);
      let result2 = item26[2];
      for (let index17 = 0; index17 < 6; index17++) {
        result2 -= (head.cran(value4[0], value4[1], result2) - clearance) * .8;
      }
      return [value4[0], value4[1], Math.min(result2, item26[2] - .3)];
    });
    const gasket = mesh.grid(rows, columns, (x, y, z) => {
      const value4 = side > 0 ? y % columns : (columns - y) % columns;
      const ratio = x / rows;
      const value5 = innerRim[value4];
      const value6 = rim[value4];
      const value7 = 1 + .05 * Math.sin(ratio * Math.PI * 3);
      for (let index16 = 0; index16 < 3; index16++) {
        z[index16] = mixBodyValue(value5[index16], value6[index16], ratio);
      }
      z[0] = (z[0] - side * centerX) * value7 + side * centerX;
    });
    mesh.gridNormals(gasket, rows, columns, true);
    this.dye(color, .1, .5, .7, fabricIndex.rubber);
    const [outerX, tabY] = [Math.max(...outline.map(item26 => item26[0])), 0];
    sweepProfile(mesh, [project(outerX - .1, tabY, -.1), project(outerX + .55, tabY, -.35), project(outerX + .95, tabY, -.8)], [[0, 1, 0]], 6, (x, y, z) => {
      superellipseProfile(.22, .62, 4)(y, z);
    });
  }
  pane(side, outline, project, color, opacity, topColor) {
    const lens = this.lens;
    const count = outline.length;
    const baseTint = new Color(color);
    const upperTint = new Color(topColor ?? color);
    const white = new Color("#ffffff");
    const centerIndex = lens.p.length / 3;
    const top = Math.max(...outline.map(item43 => item43[1]));
    const bottom = Math.min(...outline.map(item43 => item43[1]));
    const strongTint = opacity > .5;
    const addVertex = (value17, value18, value19, color2, value20, value21 = 1) => {
      lens.p.push(...project(value17, value18, value19));
      lens.c.push(color2.r * value21, color2.g * value21, color2.b * value21, Math.min(1, value20));
    };
    const addTriangle = (x, y, z) => {
      if (side > 0) {
        lens.i.push(x, y, z);
      } else {
        lens.i.push(x, z, y);
      }
    };
    const addPaneVertex = (x, y, z) => {
      const ratio5 = (y - bottom) / (top - bottom);
      if (topColor) {
        const value17 = upperTint.clone().lerp(baseTint, (1 - ratio5) ** 1.2);
        addVertex(x, y, z, value17, opacity);
      } else {
        addVertex(x, y, z, baseTint, opacity * mixBodyValue(.72, 1.3, ratio5), mixBodyValue(1.2, .5, ratio5));
      }
    };
    addPaneVertex(0, (top + bottom) * .5, .14);
    for (const [item26, item27] of outline) {
      addPaneVertex(item26 * .96, item27 * .96, 0);
    }
    for (let index16 = 0; index16 < count; index16++) {
      addTriangle(centerIndex, centerIndex + 1 + index16, centerIndex + 1 + (index16 + 1) % count);
    }
    if (!strongTint) {
      for (const [item28, item29, item30, item31] of [[2.42, .62, .86, .66], [1.52, .13, .85, .71]]) {
        const ratio = lens.p.length / 3;
        for (let index17 = 0; index17 <= 7; index17++) {
          const value4 = index17 / 7 * 2 - 1;
          const value5 = item28 + value4 * item29;
          const value6 = side < 0 ? value5 : Math.PI - value5;
          const value7 = item29 < .3 ? 1 : Math.sqrt(1 - value4 * value4 * .97);
          let result2 = 9;
          for (let index18 = 0; index18 < count; index18++) {
            const value8 = outline[index18];
            const value9 = outline[(index18 + 1) % count];
            const value10 = value8[0] * value9[1] - value8[1] * value9[0];
            const value11 = Math.cos(value6) * (value9[1] - value8[1]) - Math.sin(value6) * (value9[0] - value8[0]);
            const ratio2 = value10 / value11;
            if (ratio2 > 0 && Number.isFinite(ratio2)) {
              const value12 = Math.cos(value6) * ratio2 - value8[0];
              const value13 = Math.sin(value6) * ratio2 - value8[1];
              const value14 = value9[0] - value8[0];
              const value15 = value9[1] - value8[1];
              const ratio3 = (value12 * value14 + value13 * value15) / (value14 * value14 + value15 * value15);
              if (ratio3 >= -.001 && ratio3 <= 1.001) {
                result2 = Math.min(result2, ratio2);
              }
            }
          }
          for (const item32 of [item30, mixBodyValue(item30, item31, value7)]) {
            addVertex(Math.cos(value6) * result2 * item32, Math.sin(value6) * result2 * item32, .2, white, .78);
          }
        }
        for (let index19 = 0; index19 < 7; index19++) {
          const value16 = ratio + index19 * 2;
          for (const [item33, item34, item35] of [[value16, value16 + 1, value16 + 3], [value16, value16 + 3, value16 + 2]]) {
            lens.i.push(item33, item34, item35);
          }
        }
      }
      return;
    }
    const inset = outline.map(([item43, item44]) => [item43 * .86, item44 * .84]);
    const reflectionAxis = [.86, -.5];
    for (const [item36, item37, item38] of topColor ? [[-1.7, -.7, .92], [-.44, -.22, .92]] : [[-1.95, -1.05, .7], [-.8, -.58, .56]]) {
      let values2 = inset;
      for (const [item39, item40] of [[1, item36], [-1, -item37]]) {
        values2 = values2.flatMap((first, second) => {
          const value17 = values2[(second + 1) % values2.length];
          const apply3 = value20 => item39 * (value20[0] * side * reflectionAxis[0] + value20[1] * reflectionAxis[1]) - item40;
          const value18 = apply3(first);
          const value19 = apply3(value17);
          const items = value18 >= 0 ? [first] : [];
          if (value18 * value19 < 0) {
            const ratio5 = value18 / (value18 - value19);
            items.push([mixBodyValue(first[0], value17[0], ratio5), mixBodyValue(first[1], value17[1], ratio5)]);
          }
          return items;
        });
      }
      if (values2.length < 3) {
        continue;
      }
      const ratio4 = lens.p.length / 3;
      for (const [item41, item42] of values2) {
        addVertex(item41, item42, .2, white, item38 * mixBodyValue(topColor ? 0 : .12, 1, smoothBodyStep(-top * .7, top * .8, item42)));
      }
      for (let index20 = 1; index20 + 1 < values2.length; index20++) {
        addTriangle(ratio4, ratio4 + index20, ratio4 + index20 + 1);
      }
    }
  }
  strapped(item26, raised) {
    const {
      g: mesh
    } = this;
    const strapColor = item26.color2 ?? shadeColor(item26.color, .6);
    const bandHeight = raised ? headwearHeightByType.goggles_up : headwearHeightByType.goggles;
    const startAngle = raised ? .66 : .72;
    for (const item27 of [1, -1]) {
      this.dye(strapColor, .05, .4, .75, fabricIndex.rubber);
      const apply3 = value7 => bandHeight(value7) + item27 * mixBodyValue(.32, 1.15, smoothBodyStep(1.3, 2.7, Math.abs(Math.abs(value7) > Math.PI ? headwearFullTurn - Math.abs(value7) : value7)));
      const value4 = .42;
      this.roll(apply3, value4, .1, .42, (drawing, y, drawing2) => {
        fillAtlasPatch(drawing, y, strapColor);
        drawing.fillStyle = item26.color;
        drawing.fillRect(-1, y.h * .4, y.w + 2, y.h * .2);
        drawing2.fillStyle = reliefColor(-.8);
        drawing2.fillRect(-1, y.h * .36, y.w + 2, y.h * .28);
        shadeFabricEdges(drawing, y, .2, .2, .4);
      }, {
        rows: 2,
        cols: this.n(20, 12),
        arc: [startAngle, headwearFullTurn - startAngle],
        p: 4,
        W: 44
      });
      this.touch.push({
        y: value7 => apply3(value7) - value4,
        way: -1,
        reach: .6,
        k: .4
      });
    }
    this.dye(colorBrightness(strapColor) > .5 ? shadeColor(item26.color, .85) : shadeColor(strapColor, 1.6), .25, .6, .6, fabricIndex.plain);
    for (const item28 of [1.28, -1.28]) {
      const value5 = bandHeight(item28);
      const value6 = this.rad(item28, value5) + .5;
      const items = [Math.cos(item28), 0, -Math.sin(item28)];
      const items2 = [Math.sin(item28) * value6, value5, Math.cos(item28) * value6 - .8];
      sweepProfile(mesh, [addScaledPoint(items2, items, -.42), addScaledPoint(items2, items, .42)], [[0, 1, 0]], 6, (x, y, z) => {
        superellipseProfile(.2, .95, 4)(y, z);
      });
    }
  }
  mask(item26) {
    const {
      g: mesh,
      H: head
    } = this;
    const columns = this.n(24, 16);
    const rows = this.n(10, 8);
    const center = [0, 5.6, .4];
    const panelColor = item26.color2 ?? shadeColor(item26.color, .7);
    const seamColor = shadeColor(item26.color, .52);
    const foldColor = shadeColor(panelColor, .55);
    const upperEdge = value5 => mixBodyValue(9.9, 8.3, smoothBodyStep(.12, .5, value5)) + mixBodyValue(0, 1.6, smoothBodyStep(.6, 1.35, value5));
    const lowerEdge = value5 => mixBodyValue(-1.6, 1.3, smoothBodyStep(.45, 1.3, value5));
    const sampleRay = (x, y, z) => {
      const value5 = (y / columns - .5) * 3.3;
      const value6 = mixBodyValue(-1.25, .62, x / rows);
      const cosine = Math.cos(value6);
      z[0] = 0;
      z[1] = center[1];
      z[2] = center[2];
      z[3] = Math.sin(value5) * cosine;
      z[4] = Math.sin(value6);
      z[5] = Math.cos(value5) * cosine;
    };
    const skullRadii = sampleSurfaceRadii(head.skull, rows * 2, columns * 2, (x, y, z) => sampleRay(x / 2, y / 2, z), 8, 15, .01);
    const radii = new Float32Array((rows + 1) * (columns + 1));
    const ray = new Float64Array(6);
    const stride = columns + 1;
    for (let index16 = 0; index16 <= rows; index16++) {
      for (let index17 = 0; index17 <= columns; index17++) {
        for (let index18 = -1; index18 < 2; index18++) {
          for (let index19 = -1; index19 < 2; index19++) {
            radii[index16 * stride + index17] = Math.max(radii[index16 * stride + index17], skullRadii[clampBodyValue(index16 * 2 + index18, 0, rows * 2) * (columns * 2 + 1) + clampBodyValue(index17 * 2 + index19, 0, columns * 2)]);
          }
        }
      }
    }
    const noseVector = [0, head.nose[0] - center[1], head.z(0, head.nose[0]) - center[2]];
    const noseRadius = Math.hypot(...noseVector);
    for (let index20 = 0; index20 <= rows; index20++) {
      for (let index21 = 0; index21 <= columns; index21++) {
        sampleRay(index20, index21, ray);
        radii[index20 * stride + index21] = Math.max(radii[index20 * stride + index21], noseRadius + .3 - 20 * (1 - (ray[4] * noseVector[1] + ray[5] * noseVector[2]) / noseRadius));
      }
    }
    for (let index22 = 0; index22 < 3; index22++) {
      for (let index23 = 1; index23 < rows; index23++) {
        for (let index24 = 1; index24 < columns; index24++) {
          const value4 = index23 * stride + index24;
          radii[value4] = Math.max(radii[value4], (radii[value4 - 1] + radii[value4 + 1] + radii[value4 - stride] + radii[value4 + stride]) / 4);
        }
      }
    }
    const patch = this.atlas.rect(28, 13, 15, (drawing, y, drawing2) => {
      const ratio = y.w / 2;
      const apply4 = value5 => value6 => {
        value6.moveTo(ratio + value5 * 4.6, -.5);
        value6.bezierCurveTo(ratio + value5 * 3.4, 3.2, ratio + value5 * 3.4, 8, ratio + value5 * 5.6, y.h + .5);
      };
      fillAtlasPatch(drawing, y, panelColor);
      drawing.fillStyle = item26.color;
      for (const item31 of [-1, 1]) {
        drawing.beginPath();
        apply4(item31)(drawing);
        drawing.lineTo(ratio + item31 * 15, y.h + 1);
        drawing.lineTo(ratio + item31 * 15, -1);
        drawing.fill();
      }
      for (const item32 of [-1, 1]) {
        paintClothSeam(drawing, drawing2, apply4(item32), {
          deep: 2,
          wide: .34,
          shade: seamColor
        });
        drawing.save();
        drawing.translate(item32 * .42, 0);
        drawing2.save();
        drawing2.translate(item32 * .42, 0);
        paintClothStitches(drawing, drawing2, apply4(item32), seamColor, {
          long: .32,
          gap: .14,
          wide: .09
        });
        drawing.restore();
        drawing2.restore();
      }
      for (const [item33, item34] of [[4.4, .7], [6.6, .9], [8.8, .6]]) {
        const apply5 = value5 => {
          value5.moveTo(ratio - 4, item33 - item34);
          value5.quadraticCurveTo(ratio, item33 + item34, ratio + 4, item33 - item34);
        };
        blurReliefStroke(drawing2, y, apply5, .7, 1.7);
        drawing.save();
        drawing.translate(0, .26);
        paintClothSeam(drawing, drawing2, apply5, {
          deep: 1.2,
          wide: .2,
          shade: foldColor
        });
        drawing.restore();
      }
      paintClothSeam(drawing, drawing2, polylinePath([[ratio, 0], [ratio, y.h]]), {
        deep: 2.2,
        wide: .36,
        shade: foldColor
      });
      for (const item35 of [-1, 1]) {
        for (const [item36, item37] of [[6.4, 6.3], [7.4, 5.9], [6.9, 7.3], [7.9, 6.9], [8.6, 6.2]]) {
          drawing.fillStyle = seamColor;
          drawing.beginPath();
          drawing.arc(ratio + item35 * item36, item37, .25, 0, headwearFullTurn);
          drawing.fill();
          drawing2.fillStyle = reliefColor(-2);
          drawing2.beginPath();
          drawing2.arc(ratio + item35 * item36, item37, .25, 0, headwearFullTurn);
          drawing2.fill();
        }
      }
      const linearGradient = drawing.createLinearGradient(0, y.h, 0, y.h - 3.4);
      linearGradient.addColorStop(0, clothShadow(.4));
      linearGradient.addColorStop(1, clothShadow(0));
      drawing.fillStyle = linearGradient;
      drawing.fillRect(-1, y.h - 3.4, y.w + 2, 4);
    });
    this.dye(item26.color, .06, .4, .7);
    const panel = mesh.grid(rows, columns, (x, y, z) => {
      sampleRay(x, y, ray);
      const value5 = Math.abs((y / columns - .5) * 3.3);
      const value6 = radii[x * stride + y] + .36 + .42 * smoothBodyFalloff(value5, 0, .09) * smoothBodyStep(.02, .2, 1 - x / rows);
      z[0] = ray[0] + ray[3] * value6;
      z[1] = ray[1] + ray[4] * value6;
      z[2] = ray[2] + ray[5] * value6;
    });
    mesh.gridNormals(panel, rows, columns, false);
    mesh.map(panel, patch, (item31, index25, item32, item33, item34) => {
      item34[0] = clampBodyValue(14 + skullAzimuth(index25, item33) * 8.4, .05, 27.95);
      item34[1] = clampBodyValue(item32 + 2, .05, 12.95);
    });
    const boundary = mesh.clip(panel, (x, y, z) => {
      const value5 = Math.abs(skullAzimuth(x, z));
      return Math.max(y - upperEdge(value5), lowerEdge(value5) - y, (value5 - 1.42) * 7);
    });
    mesh.rim(boundary, .42, 0, .6);
    const edgePoint = value5 => {
      const value52 = value5;
      const value6 = upperEdge(Math.abs(value5));
      let result2 = 9;
      for (let index25 = 0; index25 < 8; index25++) {
        result2 -= head.skull(Math.sin(value52) * result2, value6, center[2] + Math.cos(value52) * result2) * .85;
      }
      return [Math.sin(value52) * (result2 + .5), value6 - .12, center[2] + Math.cos(value52) * (result2 + .5)];
    };
    this.dye(seamColor, 0, .3, .45);
    const edgeSteps = this.n(14, 8);
    const edgePath = Array.from({
      length: edgeSteps + 1
    }, (first, second) => edgePoint(mixBodyValue(-1.36, 1.36, second / edgeSteps)));
    mesh.sweep(edgePath, () => [.17, .24], 5, {
      ups: edgePath.map(item31 => normalizePoint([item31[0], 0, item31[2]]))
    });
    this.dye(shadeColor(panelColor, .82), .05, .4, .3);
    const noseSteps = this.n(7, 5);
    const nosePath = Array.from({
      length: noseSteps + 1
    }, (first, second) => addScaledPoint(edgePoint(mixBodyValue(-.34, .34, second / noseSteps)), [0, -.66, -.06]));
    mesh.sweep(nosePath, value5 => [.3 * Math.sqrt(Math.max(.05, 1 - (value5 * 2 - 1) ** 4)), .16], 5, {
      ups: nosePath.map(item31 => normalizePoint([item31[0], .2, item31[2]])),
      round: true
    });
    this.dye(shadeColor(panelColor, 1.25), 0, .3, .45);
    for (const item27 of [1, -1]) {
      const apply3 = (first, second) => item27 * (this.side(first, second) + .12);
      for (const [item28, item29, item30] of [[9.7, 12.2, 12.9], [3, 5.6, 7.2]]) {
        mesh.sweep(sampleCatmullRom([[apply3(item28, 2.2) + item27 * .2, item28, 2], [apply3(item29, .4), item29, .3], [apply3(item30, -1.6) + item27 * .25, item30, -1.6], [apply3(10, -3), item30 > 10 ? 11 : 8.6, -2.9]], this.n(5, 4)), () => [.13, .13], 5, {
          up: [0, 1, 0]
        });
      }
    }
  }
  phones(item26, hatSpan) {
    const {
      g: mesh
    } = this;
    const trim = item26.color2 ?? shadeColor(item26.color, .6);
    const archSteps = this.n(13, 9);
    const archZ = -1.5;
    const metal = "#c9d1dc";
    const seamColor = shadeColor(trim, .45);
    const samples = 13;
    const requiredRadii = new Float32Array(samples).fill(0);
    const cupSteps = this.n(11, 9);
    const sectionSteps = this.n(4, 5);
    if (hatSpan) {
      for (let index16 = hatSpan[0]; index16 < hatSpan[1]; index16++) {
        const value4 = mesh.pos[index16 * 3];
        const value5 = mesh.pos[index16 * 3 + 1] - 11.4;
        if (value5 < 0 || Math.abs(mesh.pos[index16 * 3 + 2] - archZ) > 1.5) {
          continue;
        }
        const rounded = Math.round(Math.atan2(value5, value4) / Math.PI * (samples - 1));
        requiredRadii[rounded] = Math.max(requiredRadii[rounded], Math.hypot(value4, value5));
      }
    }
    for (let index17 = 0; index17 < samples; index17++) {
      const value6 = index17 / (samples - 1) * Math.PI;
      const cosine = Math.cos(value6);
      const sine = Math.sin(value6);
      let result2 = 9;
      for (let index18 = 0; index18 < 7; index18++) {
        result2 -= this.H.cran(cosine * result2, 11.4 + sine * result2, archZ) * .9;
      }
      requiredRadii[index17] = Math.max(requiredRadii[index17], result2 + (hatSpan ? .2 : .95));
    }
    const halfWidth = this.rad(Math.PI / 2, 12.4) + 1.35;
    let archHeight = requiredRadii[samples >> 1] + .35;
    let exponent = 2;
    const radiusAt = value14 => Math.pow((Math.abs(Math.cos(value14)) / halfWidth) ** exponent + (Math.abs(Math.sin(value14)) / archHeight) ** exponent, -1 / exponent);
    for (let index19 = 0; index19 < 14 && requiredRadii.some((item29, index20) => index20 > 1 && index20 < samples - 2 && radiusAt(index20 / (samples - 1) * Math.PI) < item29 + .25); index19++) {
      exponent += .1;
      archHeight += .05;
    }
    const range = mesh.begin();
    const endAngle = .34;
    const arch = Array.from({
      length: archSteps + 1
    }, (first, second) => {
      const value14 = mixBodyValue(endAngle, Math.PI - endAngle, second / archSteps);
      const value15 = radiusAt(value14);
      return [Math.cos(value14) * value15, 11.4 + Math.sin(value14) * value15, archZ];
    });
    const normals = arch.map((item29, index20) => {
      const value14 = arch[Math.max(0, index20 - 1)];
      const value15 = arch[Math.min(archSteps, index20 + 1)];
      return normalizePoint([value15[1] - value14[1], value14[0] - value15[0], 0]);
    });
    this.dye(item26.color, .35, .65, .85, fabricIndex.plain);
    sweepProfile(mesh, arch, normals, sectionSteps + 2, (x, y, z) => {
      superellipseProfile(1.45 - .45 * Math.abs(x * 2 - 1) ** 2.4, .3, 3.4)(y, z);
    });
    const padPatch = this.atlas.rect(4, 20, 11, (x, y, z) => {
      fillAtlasPatch(x, y, trim);
      for (let index20 = 1; index20 < 9; index20++) {
        paintClothSeam(x, z, polylinePath([[-1, index20 / 9 * y.h], [y.w + 1, index20 / 9 * y.h]]), {
          deep: 2.4,
          wide: .5,
          shade: seamColor
        });
      }
      shadeFabricEdges(x, y, .03);
    });
    this.dye(trim, .06, .35, .8, fabricIndex.leather);
    const padInset = Math.round(archSteps * .12);
    const padPath = arch.slice(padInset, archSteps - padInset + 1).map((item29, index20) => addScaledPoint(item29, normals[index20 + padInset], -.5));
    sweepProfile(mesh, padPath, normals.slice(padInset, archSteps - padInset + 1), sectionSteps, (x, y, z) => {
      superellipseProfile(1.18, .34 + .1 * Math.abs(Math.sin(x * Math.PI * 9)) ** .5, 2.6)(y, z);
    }, {
      skin: {
        rect: padPatch,
        uv: (x, y, z) => {
          z[0] = 2 + 1.9 * Math.cos(y * headwearFullTurn);
          z[1] = 20 * clampBodyValue(x, .01, .99);
        }
      }
    });
    const badgePatch = this.atlas.rect(5, 5, 15, (x, y, z) => {
      fillAtlasPatch(x, y, item26.color);
      x.strokeStyle = shadeColor(item26.color, .72);
      x.lineWidth = .12;
      x.beginPath();
      x.arc(2.5, 2.5, 1.95, 0, headwearFullTurn);
      x.stroke();
      const callback = crewCrestPath(this.def.crew, 2.5, 2.5, 1.15);
      x.fillStyle = trim;
      x.beginPath();
      callback(x);
      x.fill("evenodd");
      blurReliefFill(z, y, callback, 1.2, .05);
    });
    for (const item27 of [1, -1]) {
      const value7 = this.rad(Math.PI / 2, 10) + .35;
      const items = [item27 * value7, 9.95, -1.05];
      const up = normalizePoint([item27, .03, .05]);
      const up2 = [0, 1, 0];
      const value8 = arch[item27 > 0 ? 0 : archSteps];
      const apply3 = items2 => mesh.sweep(items2.map(([, item29]) => addScaledPoint(items, up, item29)), (first, second) => [2.95 * items2[second][0], 3.4 * items2[second][0]], cupSteps, {
        up: up2
      });
      this.dye(metal, .85, .8, .6, fabricIndex.metal);
      mesh.sweep([addScaledPoint(value8, [0, .6, 0]), [value8[0] * 1.005, 14.2, archZ]], () => [.42, .13], 4, {
        up: [1, 0, 0],
        sq: .8
      });
      this.dye(item26.color, .35, .65, .8, fabricIndex.plain);
      const value9 = this.n(6, 5);
      const value10 = Array.from({
        length: value9 + 1
      }, (first, second) => {
        const value14 = mixBodyValue(-1.75, 1.75, second / value9);
        return addScaledPoint([items[0], items[1] + Math.cos(value14) * 3.95, items[2] + Math.sin(value14) * 3.4], up, 1.35);
      });
      sweepProfile(mesh, value10, [up], sectionSteps, (x, y, z) => {
        superellipseProfile(.2, .4 + .15 * smoothBodyFalloff(x, .5, .2), 3)(y, z);
      });
      this.dye(trim, .06, .35, .8, fabricIndex.leather);
      const value11 = Array.from({
        length: cupSteps
      }, (first, second) => {
        const value14 = second / cupSteps * headwearFullTurn;
        return addScaledPoint([items[0], items[1] + Math.cos(value14) * 2.6, items[2] + Math.sin(value14) * 2.15], up, .4 + .08 * Math.sin(second * 2.1));
      });
      mesh.tint(mesh.sweep(value11, () => [.86, .82], sectionSteps, {
        closed: true,
        up
      }), (x, y, z, w) => mixBodyValue(.74, 1.04, smoothBodyStep(-.7, .4, mesh.nrm[w * 3 + 1])));
      this.dye(item26.color, .4, .7, .85, fabricIndex.plain);
      apply3([[.96, .75], [1.05, .95], [1.06, 1.5], [1, 1.85], [.86, 2], [.82, 2.01]]);
      this.dye(shadeColor(trim, 1.25), 0, .2, .3, fabricIndex.plain);
      apply3([[.83, 1.96], [.8, 2.08], [.72, 2.1]]);
      this.dye(item26.color, .4, .7, .5, fabricIndex.plain);
      apply3([[.72, 2], [.71, 2.3], [.66, 2.42]]);
      const value12 = mesh.disc(addScaledPoint(items, up, 2.42), up, 2.95 * .66, 3.4 * .66, cupSteps);
      mesh.map(value12, badgePatch, (item29, index20, item30, item31, item32) => {
        item32[0] = 2.5 - item27 * (item31 - items[2]) * 1.05;
        item32[1] = 2.5 + (item30 - items[1]) * 1.05;
      });
      this.dye(metal, .85, .8, .5, fabricIndex.metal);
      for (const item28 of [-1.75, 1.75]) {
        const value13 = addScaledPoint([items[0], items[1] + Math.cos(item28) * 3.95, items[2] + Math.sin(item28) * 3.4], up, 1.62);
        mesh.sweep([value13, addScaledPoint(value13, up, .16)], () => [.4, .4], this.n(6, 5), {
          up: up2,
          round: "end"
        });
      }
    }
    this.k.bounce("phones", mesh.end(range), [0, 20, 0], {
      stiff: 760,
      damp: 6.5,
      most: .011
    }, () => 1);
    if (item26.kind !== "aerial") {
      return;
    }
    const antennaX = -(this.rad(Math.PI / 2, 10) + 2.1);
    const base = [antennaX, 12.4, -2.4];
    const antennaRange = mesh.begin();
    const tip = [antennaX - 1.1, 19.6, -4.2];
    this.dye(metal, .85, .8, .5, fabricIndex.metal);
    mesh.sweep([base, mixPoints(base, tip, .12), mixPoints(base, tip, .14), tip], value14 => value14 < .4 ? [.3, .3] : [.1, .1], this.n(5, 4), {
      up: [0, 0, 1]
    });
    this.dye(trim, .4, .7, .6, fabricIndex.plain);
    mesh.sweep([addScaledPoint(tip, [.02, -.12, 0]), addScaledPoint(tip, [-.02, .12, 0])], () => [.38, .38], this.n(6, 5), {
      round: true,
      up: [0, 0, 1]
    });
    this.sway("aerial", mesh.end(antennaRange), base, tip, 420);
  }
  lobe(side, vertexLimit) {
    const {
      g: mesh
    } = this;
    const positions2 = mesh.pos;
    const sum = [0, 0, 0];
    let lowestY = 9;
    let count = 0;
    const isLobeVertex = value4 => {
      const value5 = positions2[value4 * 3] * side;
      const value6 = positions2[value4 * 3 + 1];
      const value7 = positions2[value4 * 3 + 2];
      return value6 > 5.5 && value6 < 9 && value7 > -3 && value7 < 1 && value5 > 5.5 && mesh.srf[value4 * 3 + 2] > .5 && value5 > this.rad(Math.PI / 2 + .08, value6) + .35;
    };
    for (let index16 = 0; index16 < vertexLimit; index16++) {
      if (positions2[index16 * 3 + 1] < lowestY && isLobeVertex(index16)) {
        lowestY = positions2[index16 * 3 + 1];
      }
    }
    for (let index17 = 0; index17 < vertexLimit; index17++) {
      if (positions2[index17 * 3 + 1] < lowestY + .45 && isLobeVertex(index17)) {
        for (let index18 = 0; index18 < 3; index18++) {
          sum[index18] += positions2[index17 * 3 + index18];
        }
        count++;
      }
    }
    if (count) {
      return [sum[0] / count, lowestY + .3, sum[2] / count];
    }
    return [side * (this.rad(Math.PI / 2, 7.4) + .6), 7.3, -.6];
  }
  rings(item26, vertexLimit) {
    const {
      g: mesh,
      H: head
    } = this;
    const kind = item26.kind ?? (head.fem > .4 ? "big" : variantFromId(this.def.id, 2) ? "hoop" : "stud");
    const dyeMetal = () => this.dye(item26.color, .92, .88, .5, fabricIndex.metal);
    const hoopSteps = this.n(13, 8);
    const tubeSteps = this.n(4, 4);
    const addHoop = (value13, value14, value15, value16, value17, value18) => {
      const items3 = [value13[0] + value14 * .16, value13[1] - value15 + .2, value13[2]];
      const value19 = Array.from({
        length: hoopSteps
      }, (first, second) => {
        const value20 = second / hoopSteps * headwearFullTurn;
        return [items3[0] + value14 * (Math.sin(value20) * value15 * .22 + .1 * (1 - Math.cos(value20))), items3[1] + Math.cos(value20) * value15, items3[2] + Math.sin(value20) * value15];
      });
      const callback = superellipseProfile(1, 1, 2.6);
      this.sway(value18, sweepProfile(mesh, value19, [[1, 0, 0]], tubeSteps + 1, (x, y, z) => {
        callback(y, z);
        const value20 = .62 + .38 * Math.sin(Math.PI * x);
        z[0] *= value17 * value20;
        z[1] *= value16 * value20;
      }, {
        closed: true
      }), value13, [items3[0], items3[1] - value15, items3[2]]);
    };
    const addStud = (x, y, z, w = .7) => mesh.sweep([addScaledPoint(x, y, -z * .2), addScaledPoint(x, y, z * .2)], () => [z, z * w], this.n(5, 5), {
      round: true,
      up: [0, 1, 0]
    });
    for (const item27 of [1, -1]) {
      const value4 = this.lobe(item27, vertexLimit);
      const value5 = normalizePoint([item27, 0, .25]);
      const value6 = addScaledPoint(value4, value5, .3);
      const apply3 = value13 => addScaledPoint(value6, [item27 * .05, -value13, 0]);
      dyeMetal();
      if (kind === "big") {
        addHoop(value4, item27, 1.95, .32, .18, `ear${item27}`);
      } else if (kind === "hoop") {
        addHoop(value4, item27, 1.1, .28, .2, `ear${item27}`);
      } else if (kind === "cuff") {
        addHoop(value4, item27, 1, .22, .17, `ear${item27}`);
        for (const [item28, item29] of [[3.1, -1.55], [3.75, -1.45]]) {
          buildOvalRing(mesh, [value4[0] + item27 * .32, value4[1] + item28, value4[2] + item29], normalizePoint([item27 * .9, 0, -.45]), [0, .45, 1].map(item32 => item32 / 1.1), .36, .28, .12, 1, 7, 4);
        }
      } else if (kind === "stud") {
        addStud(value6, value5, .42, 1);
        this.dye(shadeColor(item26.color, 1.6), .6, .9, 0, fabricIndex.metal);
        mesh.disc(addScaledPoint(value6, value5, .47), value5, .2, .2, 6);
      } else {
        addStud(value6, value5, .24, 1);
        const value7 = mesh.begin();
        const value8 = apply3(.75);
        const value9 = normalizePoint([-item27 * .25, 0, item27]);
        const items = [0, 1, 0];
        mesh.sweep([value6, addScaledPoint(value6, [item27 * .05, -.4, 0]), value8], () => [.07, .07], 4, {
          up: [0, 0, 1]
        });
        if (kind === "moon") {
          const items2 = [];
          const value10 = this.n(7, 5);
          for (let index16 = 0; index16 <= value10; index16++) {
            const value11 = mixBodyValue(-2.35, 2.35, index16 / value10) - Math.PI / 2;
            items2.push([Math.cos(value11) * 1.05, Math.sin(value11) * 1.05]);
          }
          for (let index17 = value10 - 1; index17 > 0; index17--) {
            const value12 = mixBodyValue(-2.05, 2.05, index17 / value10) - Math.PI / 2;
            items2.push([Math.cos(value12) * .8, Math.sin(value12) * .8 + .33]);
          }
          extrudeOutline(mesh, apply3(1.8), value9, items, items2, .14, .1);
          extrudeOutline(mesh, apply3(1.55), value9, items, Array.from({
            length: 10
          }, (first, second) => {
            const value13 = second / 10 * headwearFullTurn + Math.PI / 2;
            const value14 = second % 2 ? .17 : .4;
            return [Math.cos(value13) * value14, Math.sin(value13) * value14];
          }), .1, .05);
        } else if (kind === "pepper") {
          this.dye("#e2231f", .55, .85, .6, fabricIndex.plain);
          mesh.sweep(sampleCatmullRom([apply3(.95), apply3(1.4), addScaledPoint(apply3(2.1), [0, 0, .12]), addScaledPoint(apply3(2.75), [0, 0, .55])], this.n(5, 5)), value13 => {
            const value14 = .36 * Math.sqrt(Math.max(.02, 1 - value13 * value13 * .98)) * smoothBodyStep(-.25, .25, value13);
            return [value14, value14];
          }, this.n(6, 5), {
            up: [0, 0, 1],
            round: true
          });
          this.dye("#3f9a3a", .2, .5, .5, fabricIndex.plain);
          mesh.sweep([apply3(.6), apply3(.85), apply3(1.08)], value13 => [mixBodyValue(.09, .34, value13), mixBodyValue(.09, .34, value13)], this.n(6, 5), {
            up: [0, 0, 1],
            round: "end"
          });
        } else if (kind === "leaf") {
          for (const [item30, item31] of [[1.75, 1], [3.05, .74]]) {
            extrudeOutline(mesh, apply3(item30), value9, items, [[0, 1], [.34, .45], [.42, -.1], [.24, -.65], [0, -1], [-.24, -.65], [-.42, -.1], [-.34, .45]].map(([item32, item33]) => [item32 * item31, item33 * item31]), .13, .12);
          }
        } else {
          for (let index18 = 0; index18 < 3; index18++) {
            buildOvalRing(mesh, apply3(.95 + index18 * .42), items, index18 % 2 ? value9 : normalizePoint([item27, 0, .25]), .28, .16, .06, 1, 7, 4);
          }
          extrudeOutline(mesh, apply3(2.95), value9, items, [[-.15, -.95], [.15, -.95], [.15, .85], [0, 1], [-.15, .85]], .13, .05);
        }
        this.sway(`ear${item27}`, mesh.end(value7), value6, apply3(2.4), 140);
      }
    }
  }
  post() {
    const {
      g: mesh,
      k: hairBuilder,
      atlas
    } = this;
    const makeCard = (x, y, callback) => atlas.rect(x, y, 26, drawing => {
      drawing.fillStyle = "#fff9ea";
      drawing.fillRect(-1, -1, x + 2, y + 2);
      callback(drawing);
    });
    const postcard = makeCard(7.6, 5.4, drawing => {
      drawing.fillStyle = "#2aa7e8";
      drawing.fillRect(.5, .5, 6.6, 4.4);
      drawing.fillStyle = "#ffd21f";
      drawing.beginPath();
      drawing.arc(5.5, 1.7, .85, 0, headwearFullTurn);
      drawing.fill();
      drawing.fillStyle = "#1aa85f";
      drawing.beginPath();
      drawing.moveTo(.5, 4.9);
      drawing.lineTo(.5, 3.6);
      drawing.quadraticCurveTo(3, .2, 5.2, 3.4);
      drawing.quadraticCurveTo(6.2, 2.7, 7.1, 3.8);
      drawing.lineTo(7.1, 4.9);
      drawing.fill();
      drawing.fillStyle = "#fff9ea";
      for (let index16 = 0; index16 < 7; index16++) {
        drawing.fillRect(2.5 + index16 % 2 * .35, 4.5 - index16 * .42, 1.1 - index16 * .07, .24);
      }
    });
    const envelope = makeCard(7.6, 5.4, drawing => {
      for (let index16 = 0; index16 < 9; index16++) {
        drawing.fillStyle = index16 % 2 ? "#e6262f" : "#224a84";
        for (const item35 of [0, 4.7]) {
          drawing.beginPath();
          drawing.moveTo(index16 * .95, item35);
          drawing.lineTo(index16 * .95 + .55, item35);
          drawing.lineTo(index16 * .95 + .9, item35 + .7);
          drawing.lineTo(index16 * .95 + .35, item35 + .7);
          drawing.fill();
        }
      }
      drawing.fillStyle = "#f73c85";
      drawing.fillRect(5.2, 1.2, 1.5, 1.8);
      drawing.fillStyle = "#224a84";
      for (const item36 of [2.2, 3.1]) {
        drawing.fillRect(1, item36, 3.2, .32);
      }
    });
    const corners = [[-3.6, -2.7], [3.6, -2.7], [3.8, -2.5], [3.8, 2.5], [3.6, 2.7], [-3.6, 2.7], [-3.8, 2.5], [-3.8, -2.5]];
    for (const [item26, item27, item28, item29, item30] of [[-.98, 19.7, .34, 1, envelope], [-.72, 19.9, -.12, 1.55, postcard]]) {
      const value4 = this.rad(item26, item27 - 2) + item29;
      const value5 = normalizePoint([Math.sin(item26), .1, Math.cos(item26)]);
      const value6 = normalizePoint(crossPoints([0, 1, 0], value5));
      const value7 = crossPoints(value5, value6);
      const cosine = Math.cos(item28);
      const sine = Math.sin(item28);
      this.dye("#fff9ea", .1, .4, .8, fabricIndex.plain);
      const {
        h: item302
      } = item30;
      const value8 = extrudeOutline(mesh, [Math.sin(item26) * value4, item27, Math.cos(item26) * value4 - .8], addScaledPoint(addScaledPoint([0, 0, 0], value6, cosine), value7, sine), addScaledPoint(addScaledPoint([0, 0, 0], value6, -sine), value7, cosine), corners, .09, .05);
      mesh.map(value8, item30, (item35, index16, item36, item37, item38) => {
        const items = [index16 - Math.sin(item26) * value4, item36 - item27, item37 - Math.cos(item26) * value4 + .8];
        const value11 = items[0] * value6[0] + items[1] * value6[1] + items[2] * value6[2];
        const value12 = items[0] * value7[0] + items[1] * value7[1] + items[2] * value7[2];
        item38[0] = clampBodyValue(3.8 + value11 * cosine + value12 * sine, .02, 7.58);
        item38[1] = clampBodyValue(item302 / 2 - value11 * sine + value12 * cosine, .02, item302 - .02);
      });
    }
    const ribbonSteps = this.n(9, 6);
    const ribbonSides = this.n(4, 4);
    const section = superellipseProfile(1, 1, 3);
    for (const [item31, [item32, item33, item34]] of [[1, 33, "#f73c85"], [-1, 29, "#ffd21f"], [.25, 37, "#1b9fe4"]].entries()) {
      const value9 = hairBuilder.fall([item32 * 1.6, 23.4, -8.4], normalizePoint([item32 * .7, .75, -.9]), item33, ribbonSteps, {
        g: .17,
        off: 3.4,
        body: true
      });
      const wave = normalizePoint([item32 * .4, .3, -1]);
      const value10 = hairBuilder.chain(`ribbon${item31}`, [0, .25, .5, .75, 1].map(item35 => value9[Math.round(item35 * ribbonSteps)]), {
        stiff: 26,
        drag: 1.7,
        air: 3.2,
        radius: .5,
        limit: 1.4,
        wave
      });
      this.dye(item34, .15, .5, .9, fabricIndex.satin);
      this.follow(sweepProfile(mesh, value9, [wave], ribbonSides, (x, y, z) => {
        section(y, z);
        z[0] *= 1.25 * mixBodyValue(.5, 1, smoothBodyStep(0, .1, x));
        z[1] = z[1] * .1 + .35 * Math.sin(x * 11 + item31 * 2) * z[0];
      }), value10, ribbonSteps, ribbonSides);
    }
  }
  teabag() {
    const {
      g: mesh,
      k: hairBuilder
    } = this;
    const cord = sampleCatmullRom([[2.2, 26.6, -1.4], [4.6, 26.2, -.3], [7.6, 23.6, 1.4], [9, 20.4, 2.2], [9.1, 17.4, 2.5]], this.n(9, 6));
    const end = cord[cord.length - 1];
    const normal = normalizePoint([1, .05, .62]);
    const right = normalizePoint(crossPoints([0, 1, 0], normal));
    const up = crossPoints(normal, right);
    const chain = hairBuilder.chain("tag", [cord[0], cord[cord.length >> 1], end], {
      stiff: 60,
      drag: 2.6,
      air: 1.4,
      radius: .7,
      limit: 1.2
    });
    const length = chain.at[chain.at.length - 1];
    this.dye("#fff6e2", .05, .3, .7);
    hairBuilder.hang(mesh.sweep(cord, () => [.17, .17], 4, {
      up: [0, 0, 1]
    }), chain, value4 => {
      let result2 = 0;
      let result3 = 1e9;
      for (const [item26, item27] of cord.entries()) {
        const value5 = Math.abs(item27[1] - mesh.pos[value4 * 3 + 1]) + Math.abs(item27[0] - mesh.pos[value4 * 3]);
        if (value5 < result3) {
          result3 = value5;
          result2 = item26;
        }
      }
      return result2 / (cord.length - 1) * length;
    });
    this.dye("#ffffff", .1, .4, .8, fabricIndex.plain);
    const tagPatch = this.atlas.rect(4, 5, 26, (drawing, second) => {
      fillAtlasPatch(drawing, second, "#ffbe2f");
      drawing.fillStyle = "#fff6e2";
      drawing.fillRect(.35, .35, 3.3, 4.3);
      drawing.fillStyle = "#e6262f";
      drawing.beginPath();
      drawing.arc(2, 2, 1.15, 0, headwearFullTurn);
      drawing.fill();
      drawing.strokeStyle = "#fff6e2";
      drawing.lineWidth = .2;
      for (const item26 of [-.42, 0, .42]) {
        drawing.beginPath();
        drawing.moveTo(2 + item26, 2.05);
        drawing.bezierCurveTo(1.75 + item26, 1.75, 2.25 + item26, 1.5, 2 + item26, 1.15);
        drawing.stroke();
      }
      drawing.fillStyle = "#fff6e2";
      drawing.beginPath();
      drawing.arc(2, 2.25, .62, 0, Math.PI);
      drawing.fill();
      paintAthleteNumber(drawing, "LATER", 2, 4.25, .72, 2.9, {
        fill: "#642a40"
      });
    });
    hairBuilder.hang(extrudeOutline(mesh, addScaledPoint(end, [0, -2.5, 0]), right, up, [[-2, -2.5], [2, -2.5], [2, 1.7], [1.2, 2.5], [-1.2, 2.5], [-2, 1.7]], .09, .05, tagPatch), chain, () => length);
  }
  keepsake(vertexLimit) {
    const {
      g: mesh
    } = this;
    const {
      pin
    } = this.def.look.hair;
    const addTube = (x, callback4, z = 6, round = "end") => mesh.sweep(x, value6 => [callback4(value6), callback4(value6)], this.n(z, 5), {
      up: [0, 1, 0],
      round
    });
    const pointOnLine = (first, second) => value6 => addScaledPoint(first, addScaledPoint(second, first, -1), value6);
    if (pin === "pencil") {
      const value4 = this.lobe(-1, vertexLimit)[1] + 5.9;
      let result2 = 0;
      for (let index16 = -7; index16 < 6; index16 += .5) {
        result2 = Math.max(result2, this.side(value4, index16));
      }
      const callback = capVariantByAthlete[this.def.id] === "trapper" ? pointOnLine([-8.6, 27.4, 4.4], [-5.3, 16.4, 7.4]) : pointOnLine([-result2 - .1, value4 + .8, -13.2], [-result2 - .4, value4 - .4, 2.2]);
      this.dye("#ff8fa3", .05, .3, .8, fabricIndex.rubber);
      addTube([callback(0), callback(.06)], () => .5, 6, true);
      this.dye("#dfe6ee", .9, .86, .6, fabricIndex.metal);
      addTube([callback(.05), callback(.11)], () => .56);
      this.dye("#ffc62e", .3, .75, .9, fabricIndex.plain);
      addTube([callback(.1), callback(.86)], () => .52);
      this.dye("#f2dfb0", .05, .3, .8, fabricIndex.plain);
      addTube([callback(.86), callback(.97)], value6 => mixBodyValue(.52, .15, value6));
      this.dye("#2b2733", .2, .6, .5, fabricIndex.plain);
      addTube([callback(.96), callback(1)], value6 => mixBodyValue(.17, .02, value6));
    } else if (pin === "aerial") {
      const callback2 = pointOnLine([-7.2, 22.6, -3.2], [9.6, 31.4, -9.6]);
      this.dye("#7b41f0", .3, .7, .9, fabricIndex.rubber);
      addTube([callback2(0), callback2(.09)], () => .72, 7, true);
      this.dye("#e6edf4", .95, .9, .8, fabricIndex.metal);
      for (const [item26, item27, item28] of [[.08, .34, .46], [.33, .58, .37], [.57, .8, .29], [.79, .97, .21]]) {
        addTube([callback2(item26), callback2(item27)], () => item28, 5);
      }
      this.dye("#ff62a8", .5, .9, .9, fabricIndex.plain);
      addTube([callback2(.985), callback2(1)], () => .72, 7, true);
    } else if (pin === "feathers") {
      for (const [item29, item30, item31, item32, item33, item34, item35] of [[[-4.2, 19.8, -2.2], [-.8, .62, .12], [-.3, -.55, .1], 13.5, 1.9, "#36a9e0", "#1d3f8f"], [[-3.4, 20.9, -1.6], [-.5, .92, .2], [-.5, -.1, .1], 11.5, 1.7, "#fff0d2", "#a0522d"]]) {
        const value5 = this.n(6, 5);
        const callback3 = superellipseProfile(1, 1, 6);
        const rect = this.atlas.rect(item33 * 2, item32, 14, (drawing, second) => {
          fillAtlasPatch(drawing, second, item34);
          const ratio = second.w / 2;
          drawing.fillStyle = item35;
          for (const [item36, item37] of [[-.6, 3.4], [4.3, 1.1], [6.9, 1.1], [9.5, 1.1]]) {
            drawing.beginPath();
            drawing.moveTo(-.1, item36 - 1.1);
            drawing.lineTo(ratio, item36);
            drawing.lineTo(second.w + .1, item36 - 1.1);
            drawing.lineTo(second.w + .1, item36 - 1.1 + item37);
            drawing.lineTo(ratio, item36 + item37);
            drawing.lineTo(-.1, item36 - 1.1 + item37);
            drawing.fill();
          }
          drawing.strokeStyle = shadeColor(item34, .62);
          drawing.lineWidth = .1;
          for (let index17 = .4; index17 < second.h; index17 += .62) {
            for (const item38 of [-1, 1]) {
              drawing.beginPath();
              drawing.moveTo(ratio, index17 + 1);
              drawing.lineTo(ratio + item38 * item33, index17);
              drawing.stroke();
            }
          }
          drawing.fillStyle = "#fffaf0";
          drawing.beginPath();
          drawing.moveTo(ratio - .06, .4);
          drawing.lineTo(ratio + .06, .4);
          drawing.lineTo(ratio + .2, second.h);
          drawing.lineTo(ratio - .2, second.h);
          drawing.fill();
        });
        this.dye(item34, .1, .4, .8, fabricIndex.plain);
        sweepProfile(mesh, Array.from({
          length: value5 + 1
        }, (first, second) => {
          const ratio = second / value5;
          return addScaledPoint(addScaledPoint(item29, item30, item32 * ratio), item31, item32 * .42 * ratio * ratio);
        }), [normalizePoint([-.25, .1, 1])], this.n(4, 4), (x, y, z) => {
          callback3(y, z);
          const value6 = item33 * mixBodyValue(.12, 1, smoothBodyStep(.08, .32, x)) * Math.sqrt(1 - smoothBodyStep(.62, 1.02, x));
          z[0] *= value6;
          z[1] = z[1] * .1 + .16 * Math.abs(z[0]);
        }, {
          skin: {
            rect,
            uv: (x, y, z) => {
              z[0] = item33 * (1 + .97 * Math.cos(y * headwearFullTurn));
              z[1] = item32 * mixBodyValue(.01, .99, x);
            }
          }
        });
      }
    }
  }
  flower(item26, vertexLimit) {
    const {
      g: mesh
    } = this;
    const {
      color: petalColor,
      color2: accent = "#ffd766"
    } = item26;
    const normal = normalizePoint([-.44, .5, .75]);
    const tangent = normalizePoint(crossPoints(normal, [0, 1, 0]));
    const up = crossPoints(tangent, normal);
    const height = 17.2;
    const angle = -.92;
    const radius = this.rad(angle, height);
    const anchor = [Math.sin(angle) * radius, height, Math.cos(angle) * radius - .8];
    let clearance = .6;
    for (let index16 = 0; index16 < vertexLimit; index16++) {
      const items = [mesh.pos[index16 * 3] - anchor[0], mesh.pos[index16 * 3 + 1] - anchor[1], mesh.pos[index16 * 3 + 2] - anchor[2]];
      const value4 = items[0] * normal[0] + items[1] * normal[1] + items[2] * normal[2];
      if (value4 > clearance && Math.hypot(items[0] - normal[0] * value4, items[1] - normal[1] * value4, items[2] - normal[2] * value4) < 1.5) {
        clearance = value4;
      }
    }
    const scale = 1.28;
    const center = addScaledPoint(anchor, normal, Math.min(clearance, 9) + .1);
    const rows = this.n(4, 3);
    const columns = this.n(5, 5) + 1;
    const radial = value5 => addScaledPoint(addScaledPoint([0, 0, 0], tangent, Math.cos(value5)), up, Math.sin(value5));
    const makePetalPatch = (x, fillStyle, z) => this.atlas.rect(3.6, 3.6, 16, (drawing, y, z2) => {
      const linearGradient = drawing.createLinearGradient(0, y.h, 0, 0);
      linearGradient.addColorStop(0, fillStyle);
      linearGradient.addColorStop(.32, x);
      linearGradient.addColorStop(.8, x);
      linearGradient.addColorStop(1, z);
      drawing.fillStyle = linearGradient;
      drawing.fillRect(-1, -1, y.w + 2, y.h + 2);
      for (let index17 = -4; index17 <= 4; index17++) {
        const apply3 = value5 => {
          value5.moveTo(y.w / 2 + index17 * .06, y.h);
          value5.quadraticCurveTo(y.w / 2 + index17 * .36, y.h * .6, y.w / 2 + index17 * .44, y.h * (.1 + .03 * index17 * index17));
        };
        drawing.strokeStyle = shadeColor(x, .72);
        drawing.lineWidth = index17 ? .06 : .12;
        drawing.beginPath();
        apply3(drawing);
        drawing.stroke();
        blurReliefStroke(z2, y, apply3, .2, index17 ? .8 : -1.6);
      }
      drawing.fillStyle = fillStyle;
      for (let index18 = 0; index18 < 11; index18++) {
        drawing.beginPath();
        drawing.arc(y.w * this.rnd.range(.3, .7), y.h * this.rnd.range(.62, .92), this.rnd.range(.05, .11), 0, headwearFullTurn);
        drawing.fill();
      }
    });
    const addPetal = (value5, value6, value7, value8, value9, value10, value11, rect, value12) => {
      const value13 = radial(value6);
      const value14 = Array.from({
        length: rows + 1
      }, (first, second) => {
        const ratio = second / rows;
        return addScaledPoint(addScaledPoint(value5, value13, (.2 + value7 * ratio) * scale), normal, (value9 + value7 * (.34 * ratio - value11 * ratio * ratio)) * scale);
      });
      const callback = superellipseProfile(1, 1, 2.2);
      const value15 = sweepProfile(mesh, value14, [normal], columns, (x, y, z) => {
        callback(y, z);
        const value16 = value8 * scale * Math.pow(Math.sin(Math.PI * clampBodyValue(.1 + x * value12, 0, .97)), .75);
        const value17 = z[0];
        z[0] = value17 * value16;
        z[1] = z[1] * .07 + value10 * value17 * value17 * value16 + .05 * Math.sin(value17 * 5 + value6 * 3) * x;
      }, {
        skin: {
          rect,
          uv: (x, y, z) => {
            z[0] = 1.8 + 1.7 * Math.cos(y * headwearFullTurn);
            z[1] = .05 + 3.5 * x;
          }
        }
      });
      mesh.tint(value15, (x, y, z, w) => mixBodyValue(.7, 1.05, smoothBodyStep(-.4, .8, mesh.nrm[w * 3] * normal[0] + mesh.nrm[w * 3 + 1] * normal[1] + mesh.nrm[w * 3 + 2] * normal[2])));
    };
    const range = mesh.begin();
    this.dye("#2f8f4a", .15, .5, .6, fabricIndex.leather);
    const leafPatch = this.atlas.rect(3.6, 3.6, 12, (x, y, z) => {
      fillAtlasPatch(x, y, "#2f8f4a");
      const callback = polylinePath([[1.8, 0], [1.8, 3.6]]);
      x.strokeStyle = "#7fd07c";
      x.lineWidth = .16;
      x.beginPath();
      callback(x);
      x.stroke();
      blurReliefStroke(z, y, callback, .4, -2);
      for (let index17 = 0; index17 < 7; index17++) {
        for (const item30 of [-1, 1]) {
          paintThread(x, z, 1.8, 3.4 - index17 * .46, 1.8 + item30 * 1.6, 2.9 - index17 * .46, .12, "#1f6b38", -1);
        }
      }
    });
    addPetal(center, -2.62, 4.6, .95, -.55, .3, .28, leafPatch, .9);
    addPetal(center, 2.3, 3.7, .85, -.55, .3, .3, leafPatch, .9);
    this.dye(petalColor, .05, .4, .6, fabricIndex.plain);
    const lightPatch = makePetalPatch(shadeColor(petalColor, 1.18), shadeColor(petalColor, .7), shadeColor(petalColor, 1.4));
    const mainPatch = makePetalPatch(petalColor, accent, shadeColor(petalColor, 1.32));
    const darkPatch = makePetalPatch(shadeColor(petalColor, .62), accent, shadeColor(petalColor, .8));
    for (const item27 of [1.57, -2.3, -.84]) {
      addPetal(center, item27, 3.1, .98, 0, .16, .36, lightPatch, .88);
    }
    for (const item28 of [.32, Math.PI - .32]) {
      addPetal(center, item28, 3.2, 1.85, .28, .13, .3, mainPatch, .8);
    }
    addPetal(center, -1.57, 2.2, 1.05, .55, -.5, .62, darkPatch, .72);
    for (const item29 of [-1, 1]) {
      addPetal(center, -1.57 + item29 * .95, 1.15, .6, .6, .7, -.1, darkPatch, .8);
    }
    this.dye(accent, .15, .5, .5, fabricIndex.plain);
    mesh.sweep([addScaledPoint(addScaledPoint(center, up, .4), normal, .6), addScaledPoint(addScaledPoint(center, up, .12), normal, 1.45), addScaledPoint(addScaledPoint(center, up, -.3), normal, 1.7)], value5 => [.42 - .08 * value5, .45 - .08 * value5], this.n(6, 5), {
      round: true
    });
    const leafTip = addScaledPoint(addScaledPoint(center, radial(2.62), 4.7), normal, -.2);
    this.dye(shadeColor(petalColor, .86), .05, .4, .6, fabricIndex.plain);
    mesh.sweep([addScaledPoint(leafTip, radial(2.62), -.7), leafTip, addScaledPoint(leafTip, radial(2.62), .8), addScaledPoint(leafTip, radial(2.62), 1.15)], value5 => {
      const value6 = .74 * Math.sin(Math.PI * mixBodyValue(.2, .92, value5));
      return [value6, value6];
    }, this.n(6, 5), {
      up: normal,
      round: true
    });
    mesh.end(range);
  }
}

export { HeadwearBuilder, indexAccessoriesByType, resolveHairClearance }
