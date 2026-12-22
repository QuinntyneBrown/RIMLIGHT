// Textures, signage, lighting, sky and common court lifecycle. See issues 046.

import { TextureBaker, cssColor, disposeSceneTree, flushCanvas, latticeNoiseGLSL, latticeUniforms, makeCanvasTexture, prepareEnvironmentMap, probeResolution, yieldToBrowser } from '../../render/geometry.js'
import { BackSide, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, Frustum, Group, HalfFloatType, Matrix4, Mesh, PerspectiveCamera, SRGBColorSpace, Scene, ShaderMaterial, SphereGeometry, Vector3, WebGLRenderTarget } from 'three'
import { CourtGeometryBuilder, OcclusionGrid, bakedLightScale, batchMaterials, makeGlowMaterial, makeSurfaceMaterial, placementMatrix, shadowLayer } from './primitives.js'
import { SeededRandom, blendColors, newColor, scaleColor } from '../../presentation/focus.js'
import { sharedSceneUniforms } from '../../render/graphics.js'
import { floorOverlays } from '../../presentation/floor-overlays.js'
import { CourtFloor } from './surfaces.js'
import { Hoops, finishEffects } from './hoops.js'
import { SpectatorCrowd } from './crowd.js'
import neonAlphabet from '../../data/courts/shared/environment/neonAlphabet.json' with {type:'json'}
import skyPresets from '../../data/courts/shared/environment/skyPresets.json' with {type:'json'}

// Share the block and handwritten font stacks between font loading and canvas lettering so both use the same fallbacks.
const courtFonts = {
  block: "'Archivo Variable', 'Arial Black', Impact, sans-serif",
  tag: "'Sedgwick Ave Display', 'Segoe Print', cursive"
};
// Request the 900-weight block and 400-weight tag faces together before building the court and allow drawing with fallback fonts on rejection.
const loadCourtFonts = () => Promise.all([document.fonts.load(`900 40px ${courtFonts.block}`), document.fonts.load(`400 40px ${courtFonts.tag}`)]).catch(() => {});
// Center the measured ink bounds in the requested box, preserve aspect ratio unless stretched and return the scaled ink width after drawing shadow, outline and fill.
function environmentPaintText(ctx, text, x, y, width, height, options = {}) {
  ctx.save();
  ctx.translate(x, y);
  if (options.rotate) {
    ctx.rotate(options.rotate);
  }
  if (options.skew) {
    ctx.transform(1, 0, -options.skew, 1, 0, 0);
  }
  ctx.font = `${options.font === "tag" ? 400 : options.weight ?? 900} 100px ${courtFonts[options.font ?? "block"]}`;
  ctx.fontStretch = options.width ?? "normal";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.lineJoin = "round";
  const metrics = ctx.measureText(text);
  const inkWidth = metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight || 1;
  const inkHeight = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent || 1;
  let scaleX = width / inkWidth;
  let scaleY = height / inkHeight;
  if (!options.stretch) {
    scaleX = scaleY = Math.min(scaleX, scaleY);
  }
  ctx.scale(scaleX, scaleY);
  const textOffsetX = (metrics.actualBoundingBoxLeft - metrics.actualBoundingBoxRight) / 2;
  const baselineOffsetY = (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
  if (options.shadow) {
    ctx.fillStyle = cssColor(options.shadow.color);
    const value = 10;
    for (let index = value; index > 0; index--) {
      ctx.fillText(text, textOffsetX + options.shadow.x / scaleX * (index / value), baselineOffsetY + options.shadow.y / scaleY * (index / value));
    }
  }
  if (options.stroke) {
    ctx.strokeStyle = cssColor(options.stroke.color);
    ctx.lineWidth = options.stroke.width * 2 / Math.min(scaleX, scaleY);
    ctx.strokeText(text, textOffsetX, baselineOffsetY);
  }
  ctx.fillStyle = cssColor(options.color ?? "#f4efe6");
  ctx.fillText(text, textOffsetX, baselineOffsetY);
  ctx.restore();
  return inkWidth * scaleX;
}
function paintGlow(ctx, x, y, radius, color, stretch, alpha = .8) {
  const radialGradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  radialGradient.addColorStop(0, cssColor(color, alpha));
  radialGradient.addColorStop(.45, cssColor(color, alpha * .55));
  radialGradient.addColorStop(1, cssColor(color, 0));
  ctx.fillStyle = radialGradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.fillStyle = cssColor(color, alpha);
  for (let index = 0; index < 26; index++) {
    const value = stretch.next() * 6.283;
    const value2 = radius * (.6 + stretch.next() * .7);
    ctx.beginPath();
    ctx.arc(x + Math.cos(value) * value2, y + Math.sin(value) * value2, radius * .012 * (.5 + stretch.next() * 2), 0, 6.283);
    ctx.fill();
  }
}
function paintDrips(ctx, left, right, y, color, rng, options = {}) {
  ctx.strokeStyle = cssColor(color);
  ctx.lineCap = "round";
  for (let index = 0; index < (options.n ?? 6); index++) {
    const value = rng.range(left, right);
    const value2 = (options.length ?? 30) * (.25 + rng.next() * rng.next() * 1.4);
    ctx.lineWidth = (options.width ?? 1.6) * (.5 + rng.next());
    ctx.beginPath();
    ctx.moveTo(value, y);
    ctx.lineTo(value + rng.gauss() * .3, y + value2);
    ctx.stroke();
  }
}
function paintHalftone(ctx, x, y, width, height, color, spacing, start, end, alpha = 1) {
  ctx.fillStyle = cssColor(color, alpha);
  ctx.beginPath();
  for (let index = 0, index2 = 0; index <= height; index += spacing * .866, index2++) {
    const value = Math.sqrt(Math.max(0, start + (end - start) * (index / height))) * spacing * .62;
    if (!(value < spacing * .04)) {
      for (let index3 = index2 % 2 * spacing * .5; index3 <= width; index3 += spacing) {
        ctx.moveTo(x + index3 + value, y + index);
        ctx.arc(x + index3, y + index, value, 0, 6.283);
      }
    }
  }
  ctx.fill();
}
function paintStarburst(ctx, x, y, radius, count, color, angle = 0) {
  ctx.fillStyle = cssColor(color);
  ctx.beginPath();
  for (let index = 0; index < count; index++) {
    const value = angle + index / count * 6.2832;
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(value) * radius, y + Math.sin(value) * radius);
    ctx.lineTo(x + Math.cos(value + 3.1416 / count) * radius, y + Math.sin(value + 3.1416 / count) * radius);
  }
  ctx.fill();
}
function distressPaint(ctx, width, height, rng, wear, centered = false) {
  ctx.save();
  if (centered) {
    ctx.translate(-width / 2, -height / 2);
  }
  ctx.globalCompositeOperation = "destination-out";
  const maxValue = Math.max(1, Math.sqrt(width * height / 26e3));
  const rounded = Math.round(rng * width * height * .012 / (maxValue * maxValue));
  for (let index = 0; index < rounded; index++) {
    const value = wear.next() * width;
    const value2 = wear.next() * height;
    const value3 = (.25 + wear.next() * wear.next() * 2.6 * (.5 + rng)) * maxValue;
    ctx.globalAlpha = .35 + wear.next() * .65;
    ctx.beginPath();
    for (let index2 = 0; index2 < 6; index2++) {
      const value4 = index2 / 6 * 6.283;
      const value5 = value3 * (.5 + wear.next() * .8);
      ctx.lineTo(value + Math.cos(value4) * value5, value2 + Math.sin(value4) * value5 * .7);
    }
    ctx.fill();
  }
  ctx.lineCap = "round";
  ctx.globalAlpha = .5;
  for (let index3 = 0; index3 < rounded * .06; index3++) {
    ctx.lineWidth = (.15 + wear.next() * .5) * maxValue;
    const value6 = wear.next() * width;
    const value7 = wear.next() * height;
    const value8 = wear.gauss() * .5;
    const value9 = wear.range(3, 16) * maxValue;
    ctx.beginPath();
    ctx.moveTo(value6, value7);
    ctx.lineTo(value6 + Math.cos(value8) * value9, value7 + Math.sin(value8) * value9);
    ctx.stroke();
  }
  ctx.restore();
}
function paintTag(ctx, text, x, y, width, height, color, rng, stroke) {
  environmentPaintText(ctx, text, x, y, width, height, {
    font: "tag",
    color,
    stroke: stroke ? {
      color: stroke,
      width: height * .045
    } : undefined,
    rotate: rng.gauss() * .06
  });
  paintDrips(ctx, x - width * .35, x + width * .35, y + height * .25, color, rng, {
    n: 3,
    length: height * .5,
    width: height * .03
  });
}
const atlasSize = 2048;
// Pack rectangles into rows on a 2048-pixel square canvas with two pixels of padding per side and return null when the page cannot fit a request.
class SignAtlas {
  constructor(getLayer) {
    this.layer = getLayer;
    this.canvas.width = this.canvas.height = atlasSize;
    this.g = this.canvas.getContext("2d");
    this.tex = new CanvasTexture(this.canvas);
    this.tex.colorSpace = SRGBColorSpace;
    this.tex.anisotropy = 16;
  }
  canvas = document.createElement("canvas");
  g;
  tex;
  x = 2;
  y = 2;
  row = 0;
  place(width, height) {
    if (this.x + width + 2 > atlasSize) {
      this.x = 2;
      this.y += this.row + 4;
      this.row = 0;
    }
    if (this.y + height + 2 > atlasSize || width + 4 > atlasSize) {
      return null;
    }
    const pixelRect = [this.x, this.y, width, height];
    this.x += width + 4;
    this.row = Math.max(this.row, height);
    return pixelRect;
  }
}
// Index sign pages by court instance so rebuilding the same venue ID creates fresh textures and the cache does not keep discarded courts alive.
const atlasesByCourt = new WeakMap();
// Create the court's kind map and each page list on first use so only signs of the same kind on that court share space.
function signAtlases(court, kind) {
  let pagesByKind = atlasesByCourt.get(court);
  if (!pagesByKind) {
    pagesByKind = new Map();
    atlasesByCourt.set(court, pagesByKind);
  }
  let pages = pagesByKind.get(kind);
  if (!pages) {
    pages = [];
    pagesByKind.set(kind, pages);
  }
  return pages;
}
// Look up a layer on the active builder by kind and page index, choosing a glowing light, depth-offset decal, swaying cloth or solid board material.
function signLayer(court, kind, index, texture) {
  const layerKey = `${kind}:${index}`;
  if (kind === "light") {
    return court.b.layer(layerKey, () => makeGlowMaterial({
      map: texture
    }), {
      glow: true,
      uv: true
    });
  }
  if (kind === "decal") {
    return court.b.layer(layerKey, () => {
      const value = court.surface({
        map: texture,
        transparent: true,
        roughness: .75,
        paint: .25,
        cover: undefined
      });
      value.depthWrite = false;
      value.polygonOffset = true;
      value.polygonOffsetFactor = value.polygonOffsetUnits = -2;
      return value;
    }, {
      uv: true,
      renderOrder: 1,
      occlude: false,
      cast: false
    });
  }
  if (kind === "cloth") {
    return court.b.layer(layerKey, () => {
      const value = court.surface({
        map: texture,
        roughness: .9,
        paint: .25,
        transparent: false,
        sway: {
          amp: .22,
          speed: 1.3,
          flutter: .5
        },
        cover: undefined,
        wet: undefined
      });
      value.side = DoubleSide;
      value.alphaTest = .5;
      return value;
    }, {
      uv: true,
      sway: true,
      occlude: false
    });
  }
  return court.b.layer(layerKey, () => court.surface({
    map: texture,
    roughness: .7,
    paint: .2
  }), {
    uv: true
  });
}
// Draw in centimeters on the first available page, reducing pixel density to 60% at detail zero, registering each new texture with the court and insetting UVs by half a texel.
function allocateSign(court, spec) {
  const kind = spec.kind ?? "board";
  const pages = signAtlases(court, kind);
  const requestedPixelsPerMeter = (spec.ppm ?? 190) * (court.quality.detail === 0 ? .6 : 1);
  const pixelsPerMeter = Math.min(requestedPixelsPerMeter, (atlasSize - 8) / spec.size[0], (atlasSize - 8) / spec.size[1]);
  const widthPx = Math.max(4, Math.round(spec.size[0] * pixelsPerMeter));
  const heightPx = Math.max(4, Math.round(spec.size[1] * pixelsPerMeter));
  let pixelRect = null;
  let page;
  for (const page2 of pages) {
    if (pixelRect = page2.place(widthPx, heightPx), pixelRect) {
      page = page2;
      break;
    }
  }
  if (!page || !pixelRect) {
    const length = pages.length;
    page = new SignAtlas(value => signLayer(court, kind, length, value));
    pages.push(page);
    court.own(page.tex);
    pixelRect = page.place(widthPx, heightPx);
  }
  const context = page.g;
  context.save();
  context.beginPath();
  context.rect(pixelRect[0] - 1, pixelRect[1] - 1, widthPx + 2, heightPx + 2);
  context.clip();
  context.translate(pixelRect[0], pixelRect[1]);
  context.scale(widthPx / (spec.size[0] * 100), heightPx / (spec.size[1] * 100));
  context.lineJoin = context.lineCap = "round";
  spec.draw(context, spec.size[0] * 100, spec.size[1] * 100);
  context.restore();
  return {
    rect: [(pixelRect[0] + .5) / atlasSize, 1 - (pixelRect[1] + heightPx - .5) / atlasSize, (pixelRect[0] + widthPx - .5) / atlasSize, 1 - (pixelRect[1] + .5) / atlasSize],
    layer: page.layer(page.tex)
  };
}
// Place the atlas region on a plane 4 mm in front of its optional backing and apply light effects or cloth sway according to the sign kind.
function addSign(court, spec) {
  const kind = spec.kind ?? "board";
  const {
    rect: uvRect,
    layer
  } = allocateSign(court, spec);
  const planeOptions = {
    color: spec.tint ?? "#ffffff"
  };
  if (kind === "light") {
    planeOptions.color = newColor(spec.tint ?? "#ffffff").multiplyScalar(spec.intensity ?? 1.3);
    planeOptions.fx = spec.fx;
    planeOptions.survives = spec.survives;
    planeOptions.team = spec.team;
  }
  const depthMeters = spec.depth ?? 0;
  court.b.group({
    at: spec.at,
    rot: spec.rot,
    ry: spec.ry,
    scale: spec.scale
  }, () => {
    if (kind === "cloth") {
      const [size, size2] = spec.size;
      const value = spec.free ?? 1;
      const value2 = spec.hang ?? "top";
      planeOptions.sway = (first, second) => value * Math.min(1, value2 === "left" ? (first + size / 2) / 1.4 : value2 === "both" ? Math.sin(Math.max(0, Math.min(1, (second + size2 / 2) / size2)) * Math.PI) * .8 : (size2 / 2 - second) / 1.8);
    }
    layer.plane(spec.size[0], spec.size[1], {
      ...planeOptions,
      at: [0, 0, depthMeters / 2 + .004],
      rect: uvRect,
      bend: spec.bend,
      seg: kind === "cloth" ? .22 : .7
    });
    if (depthMeters > 0) {
      court.std("satin").box(spec.size[0] + .03, spec.size[1] + .03, depthMeters, {
        color: spec.edge ?? "#2a2930",
        bevel: Math.min(.015, depthMeters * .3)
      });
    }
  });
  return {
    rect: uvRect,
    layer
  };
}
function parseNeonPath(path, offset) {
  const items = [];
  const values = path.match(/[a-df-z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) ?? [];
  let result = 0;
  let result2 = 0;
  let result3 = 0;
  let result4 = 0;
  let result5 = 0;
  let result6 = 0;
  let result7 = 0;
  let values2 = [];
  let items2 = [];
  const apply = () => Number(values[result++]);
  const apply2 = () => {
    const values3 = values[result];
    if (values3.length > 1) {
      values[result] = values3.slice(1);
    } else {
      result++;
    }
    return values3[0] === "1";
  };
  const apply3 = (x, y, z) => {
    if (!values2.length) {
      values2.push([result2, result3]);
      items2.push(true);
    }
    if (Math.hypot(x - result2, y - result3) > 1e-6) {
      values2.push([x, y]);
      items2.push(z);
    }
    result2 = x;
    result3 = y;
  };
  const apply4 = () => {
    if (values2.length > 1) {
      items.push(smoothNeonPath(values2, items2, offset));
    }
    values2 = [];
    items2 = [];
  };
  const apply5 = (value10, value11, value12, value13, value14, value15) => {
    const [items3, items4] = [result2, result3];
    const ratio = (Math.hypot(value10 - items3, value11 - items4) + Math.hypot(value12 - value10, value13 - value11) + Math.hypot(value14 - value12, value15 - value13) + Math.hypot(value14 - items3, value15 - items4)) / 2;
    const maxValue = Math.max(3, Math.ceil(ratio / offset));
    for (let index = 1; index <= maxValue; index++) {
      const ratio2 = index / maxValue;
      const value16 = 1 - ratio2;
      const [items5, items6, items7, items8] = [value16 * value16 * value16, 3 * value16 * value16 * ratio2, 3 * value16 * ratio2 * ratio2, ratio2 * ratio2 * ratio2];
      apply3(items5 * items3 + items6 * value10 + items7 * value12 + items8 * value14, items5 * items4 + items6 * value11 + items7 * value13 + items8 * value15, index === maxValue);
    }
  };
  const apply6 = (value10, value11, value12, value13, value14, value15, value16) => {
    if (!value10 || !value11) {
      apply3(value15, value16, true);
      return;
    }
    const cosine = Math.cos(value12 * Math.PI / 180);
    const sine = Math.sin(value12 * Math.PI / 180);
    const ratio = (cosine * (result2 - value15) + sine * (result3 - value16)) / 2;
    const ratio2 = (-sine * (result2 - value15) + cosine * (result3 - value16)) / 2;
    const magnitude = Math.sqrt(Math.max(1, ratio * ratio / (value10 * value10) + ratio2 * ratio2 / (value11 * value11)));
    value10 = Math.abs(value10) * magnitude;
    value11 = Math.abs(value11) * magnitude;
    const value17 = value10 * value10 * ratio2 * ratio2 + value11 * value11 * ratio * ratio;
    const value18 = (value13 === value14 ? -1 : 1) * Math.sqrt(Math.max(0, (value10 * value10 * value11 * value11 - value17) / (value17 || 1)));
    const ratio3 = value18 * value10 * ratio2 / value11;
    const ratio4 = -value18 * value11 * ratio / value10;
    const value19 = cosine * ratio3 - sine * ratio4 + (result2 + value15) / 2;
    const value20 = sine * ratio3 + cosine * ratio4 + (result3 + value16) / 2;
    const angle = Math.atan2((ratio2 - ratio4) / value11, (ratio - ratio3) / value10);
    let result8 = Math.atan2((-ratio2 - ratio4) / value11, (-ratio - ratio3) / value10) - angle;
    if (value14 && result8 < 0) {
      result8 += Math.PI * 2;
    }
    if (!value14 && result8 > 0) {
      result8 -= Math.PI * 2;
    }
    const maxValue = Math.max(3, Math.ceil(Math.abs(result8) * Math.max(value10, value11) / offset));
    for (let index = 1; index < maxValue; index++) {
      const value21 = angle + result8 * index / maxValue;
      apply3(value19 + value10 * Math.cos(value21) * cosine - value11 * Math.sin(value21) * sine, value20 + value10 * Math.cos(value21) * sine + value11 * Math.sin(value21) * cosine, false);
    }
    apply3(value15, value16, true);
  };
  let text = "M";
  let text2 = "";
  for (; result < values.length;) {
    if (/[a-z]/i.test(values[result][0])) {
      text = values[result++];
    }
    const value = text.toUpperCase();
    const value2 = text === value ? 0 : result2;
    const value3 = text === value ? 0 : result3;
    if (value === "M") {
      apply4();
      result2 = result4 = apply() + value2;
      result3 = result5 = apply() + value3;
      text = text === value ? "L" : "l";
    } else if (value === "L") {
      apply3(apply() + value2, apply() + value3, true);
    } else if (value === "H") {
      apply3(apply() + value2, result3, true);
    } else if (value === "V") {
      apply3(result2, apply() + value3, true);
    } else if (value === "C" || value === "S") {
      const matches = value === "S";
      const value4 = matches ? "CS".includes(text2) ? 2 * result2 - result6 : result2 : apply() + value2;
      const value5 = matches ? "CS".includes(text2) ? 2 * result3 - result7 : result3 : apply() + value3;
      const value6 = apply() + value2;
      const value7 = apply() + value3;
      apply5(value4, value5, value6, value7, apply() + value2, apply() + value3);
      result6 = value6;
      result7 = value7;
    } else if (value === "Q" || value === "T") {
      const matches2 = value === "T";
      result6 = matches2 ? "QT".includes(text2) ? 2 * result2 - result6 : result2 : apply() + value2;
      result7 = matches2 ? "QT".includes(text2) ? 2 * result3 - result7 : result3 : apply() + value3;
      const value8 = apply() + value2;
      const value9 = apply() + value3;
      apply5(result2 + 2 / 3 * (result6 - result2), result3 + 2 / 3 * (result7 - result3), value8 + 2 / 3 * (result6 - value8), value9 + 2 / 3 * (result7 - value9), value8, value9);
    } else {
      if (value === "A") {
        apply6(apply(), apply(), apply(), apply2(), apply2(), apply() + value2, apply() + value3);
      } else {
        if (value === "Z") {
          apply3(result4, result5, true);
          apply4();
        } else {
          result++;
        }
      }
    }
    text2 = value;
  }
  apply4();
  return items;
}
function smoothNeonPath(points, smoothing, z) {
  const items = [points[0]];
  for (let index = 1; index < points.length - 1; index++) {
    const [items2, items3, items4] = [points[index - 1], points[index], points[index + 1]];
    const distance = Math.hypot(items3[0] - items2[0], items3[1] - items2[1]);
    const distance2 = Math.hypot(items4[0] - items3[0], items4[1] - items3[1]);
    const ratio = ((items3[0] - items2[0]) * (items4[0] - items3[0]) + (items3[1] - items2[1]) * (items4[1] - items3[1])) / (distance * distance2);
    if (!smoothing[index] || ratio > .92) {
      items.push(items3);
      continue;
    }
    const minValue = Math.min(z * .7, distance * .4, distance2 * .4);
    const items5 = [items3[0] + (items2[0] - items3[0]) / distance * minValue, items3[1] + (items2[1] - items3[1]) / distance * minValue];
    const items6 = [items3[0] + (items4[0] - items3[0]) / distance2 * minValue, items3[1] + (items4[1] - items3[1]) / distance2 * minValue];
    items.push(items5, [items3[0] * .5 + (items5[0] + items6[0]) * .25, items3[1] * .5 + (items5[1] + items6[1]) * .25], items6);
  }
  items.push(points[points.length - 1]);
  return items;
}
function addNeon(court, spec) {
  const size = spec.size;
  const items = [];
  if (spec.text) {
    let result = 0;
    [...spec.text.toUpperCase()].forEach((item3, index2) => {
      if (item3 === " ") {
        result += .42;
        return;
      }
      const value7 = neonAlphabet[item3];
      if (value7) {
        items.push({
          i: index2,
          lines: parseNeonPath(value7[1], .055).map(items2 => items2.map(item4 => [result + item4[0] + (1 - item4[1]) * (spec.slant ?? 0), item4[1]]))
        });
        result += value7[0] + (spec.tracking ?? .2);
      }
    });
  }
  spec.paths?.forEach((first, second) => items.push({
    i: second,
    lines: parseNeonPath(first, .05 / size)
  }));
  let ratio = 1 / 0;
  let ratio2 = 1 / 0;
  let ratio3 = -1 / 0;
  let ratio4 = -1 / 0;
  for (const item of items) {
    for (const line of item.lines) {
      for (const item2 of line) {
        ratio = Math.min(ratio, item2[0]);
        ratio3 = Math.max(ratio3, item2[0]);
        ratio2 = Math.min(ratio2, item2[1]);
        ratio4 = Math.max(ratio4, item2[1]);
      }
    }
  }
  if (ratio > ratio3) {
    return [0, 0];
  }
  const value = (ratio3 - ratio) * size;
  const value2 = (ratio4 - ratio2) * size;
  const cx = spec.origin ? spec.origin[0] : (ratio + ratio3) / 2;
  const cy = spec.origin ? spec.origin[1] : (ratio2 + ratio4) / 2;
  const value3 = spec.tube ?? .011 + size * .022;
  const value4 = spec.intensity ?? 2.6;
  const value5 = court.std("glow");
  const phase = court.rng.next();
  const apply = value7 => spec.colors?.[value7 % spec.colors.length] ?? spec.color;
  const off = spec.back !== undefined ? .05 : 0;
  const options = {
    at: spec.at,
    rot: spec.rot,
    ry: spec.ry,
    scale: spec.scale
  };
  court.b.group(options, () => {
    for (const item3 of items) {
      const color = blendColors(apply(item3.i), "#ffffff", .22).multiplyScalar(value4);
      const value7 = spec.flicker?.includes(item3.i);
      const fx = value7 ? "flicker" : spec.fx ?? "steady";
      const phase2 = fx === "chase" ? item3.i / Math.max(1, items.length) : value7 ? court.rng.next() : phase;
      for (const line2 of item3.lines) {
        value5.tube(line2.map(item4 => [(item4[0] - cx) * size, (cy - item4[1]) * size, off + value3]), value3, {
          color,
          sides: value3 > .02 ? 6 : 5,
          seg: 99,
          fx,
          phase: phase2,
          survives: spec.survives,
          team: spec.team
        });
      }
    }
    if (spec.back !== undefined) {
      court.std("satin").box(value + size * .5, value2 + size * .5, .06, {
        color: spec.back,
        bevel: .015
      });
    }
    if ((spec.aura ?? 1) > 0) {
      addNeonGlow(court, items, {
        cx,
        cy,
        S: size,
        w: value,
        h: value2,
        off,
        r: value3,
        phase
      }, apply, spec);
    }
  });
  const value6 = spec.light ?? 1;
  if (value6 > 0) {
    const maxValue = Math.max(1, Math.round(value / 1.6));
    for (let index = 0; index < maxValue; index++) {
      let at = [0, 0, 0];
      court.b.group(options, () => {
        at = court.b.world([maxValue > 1 ? -value / 2 + (index + .5) / maxValue * value : 0, 0, off + .4]);
      });
      court.lamps.push({
        at,
        color: spec.color,
        power: value6 * (.35 + .5 * Math.sqrt(value * value2 / maxValue)),
        range: 4.5 + size,
        bounce: 0
      });
    }
  }
  return [value, value2];
}
function addNeonGlow(court, options, bounds, segments, colors) {
  const maxValue = Math.max(.35, bounds.S * .9);
  const value = bounds.w + maxValue * 2;
  const value2 = bounds.h + maxValue * 2;
  const value3 = value >= value2 ? 256 : Math.max(24, Math.round(256 * value / value2));
  const value4 = value >= value2 ? Math.max(24, Math.round(256 * value2 / value)) : 256;
  const values = signAtlases(court, "aura");
  if (!values.length) {
    const signAtlas = new SignAtlas(map => court.b.layer("aura", () => makeGlowMaterial({
      map,
      additive: true,
      depthWrite: false
    }), {
      glow: true,
      uv: true,
      renderOrder: 9,
      whole: true
    }));
    signAtlas.g.fillStyle = "#000";
    signAtlas.g.fillRect(0, 0, atlasSize, atlasSize);
    values.push(signAtlas);
    court.own(signAtlas.tex);
  }
  const value5 = values[0];
  const value6 = value5.place(value3, value4);
  if (!value6) {
    return;
  }
  const drawing = value5.g;
  drawing.save();
  drawing.beginPath();
  drawing.rect(value6[0], value6[1], value3, value4);
  drawing.clip();
  drawing.globalCompositeOperation = "lighter";
  drawing.lineCap = drawing.lineJoin = "round";
  const ratio = value3 / value;
  for (const [item, item2, item3] of [[.05, .5, 3], [.19, .6, 5]]) {
    drawing.filter = `blur(${Math.max(1, item * bounds.S * ratio * 1.6).toFixed(1)}px)`;
    drawing.globalAlpha = item2;
    drawing.lineWidth = Math.max(item3, bounds.r * 2 * ratio * 1.6);
    for (const option of options) {
      drawing.strokeStyle = `#${newColor(segments(option.i)).getHexString()}`;
      for (const line of option.lines) {
        drawing.beginPath();
        line.forEach((item8, index) => {
          const value7 = value6[0] + ((item8[0] - bounds.cx) * bounds.S + value / 2) / value * value3;
          const value8 = value6[1] + ((item8[1] - bounds.cy) * bounds.S + value2 / 2) / value2 * value4;
          if (index) {
            drawing.lineTo(value7, value8);
          } else {
            drawing.moveTo(value7, value8);
          }
        });
        drawing.stroke();
      }
    }
  }
  drawing.filter = "none";
  drawing.globalAlpha = 1;
  drawing.globalCompositeOperation = "multiply";
  const ratio2 = maxValue * .6 * value3 / value;
  const ratio3 = maxValue * .6 * value4 / value2;
  for (const [item4, item5, item6, item7] of [[0, 0, ratio2, 0], [value3, 0, value3 - ratio2, 0], [0, 0, 0, ratio3], [0, value4, 0, value4 - ratio3]]) {
    const linearGradient = drawing.createLinearGradient(value6[0] + item4, value6[1] + item5, value6[0] + item6, value6[1] + item7);
    linearGradient.addColorStop(0, "#000");
    linearGradient.addColorStop(1, "#fff");
    drawing.fillStyle = linearGradient;
    drawing.fillRect(value6[0], value6[1], value3, value4);
  }
  drawing.restore();
  value5.layer(value5.tex).plane(value, value2, {
    at: [0, 0, bounds.off + .02],
    rect: [(value6[0] + 1) / atlasSize, 1 - (value6[1] + value4 - 1) / atlasSize, (value6[0] + value3 - 1) / atlasSize, 1 - (value6[1] + 1) / atlasSize],
    color: newColor("#ffffff").multiplyScalar(.9 * (colors.aura ?? 1)),
    fx: colors.fx,
    phase: bounds.phase,
    survives: colors.survives,
    team: colors.team,
    seg: 99
  });
}
// After prop construction, flag each atlas texture on this court for upload and draw its canvas into the shared one-pixel scratch context.
function flushSignAtlases(court) {
  for (const item of atlasesByCourt.get(court)?.values() ?? []) {
    for (const item2 of item) {
      item2.tex.needsUpdate = true;
      flushCanvas(item2.canvas);
    }
  }
}
// Give the court a separate 512-pixel-wide scoreboard texture and redraw on changes to names, scores or the clock key, rounding up to tenths below five seconds and blanking expired time.
function addScoreboard(court, spec) {
  const [widthMeters, heightMeters] = spec.size ?? [2.6, 1.3];
  const isLed = (spec.style ?? "led") === "led";
  const widthPx = 512;
  const heightPx = Math.round(widthPx * heightMeters / widthMeters);
  let context;
  const texture = makeCanvasTexture(widthPx, heightPx, drawing => {
    context = drawing;
    drawing.fillStyle = "#08080b";
    drawing.fillRect(0, 0, widthPx, heightPx);
  });
  court.own(texture);
  const colors = spec.colors ?? ["#ff8a1f", "#4fc3ff", "#ffd24a"];
  const drawLabel = (value, value2, value3, value4, value5, value6) => {
    context.font = `800 ${value5}px ${courtFonts.block}`;
    const width = context.measureText(value).width;
    if (width > value4) {
      context.font = `800 ${value5 * value4 / width}px ${courtFonts.block}`;
    }
    context.fillStyle = `#${newColor(value6).getHexString()}`;
    context.fillText(value, value2, value3);
  };
  const redraw = (x, y, z) => {
    context.fillStyle = isLed ? "#07070a" : "#1d1a1c";
    context.fillRect(0, 0, widthPx, heightPx);
    context.textAlign = "center";
    context.textBaseline = "middle";
    for (const item of [0, 1]) {
      const value = widthPx * (item ? .79 : .21);
      if (!isLed) {
        context.fillStyle = `#${scaleColor(colors[item], .5).getHexString()}`;
        context.fillRect(value - widthPx * .15, heightPx * .27, widthPx * .3, heightPx * .62);
      }
      drawLabel(y[item].toUpperCase(), value, heightPx * .14, widthPx * .36, heightPx * .15, colors[item]);
      drawLabel(String(x[item]), value, heightPx * .6, widthPx * .34, heightPx * .66, isLed ? colors[item] : "#f4efe6");
    }
    drawLabel(z, widthPx * .5, heightPx * .6, widthPx * .2, heightPx * .36, colors[2]);
    if (isLed) {
      context.fillStyle = "#07070a";
      for (let index = 0; index < widthPx; index += 4) {
        context.fillRect(index, 0, 1, heightPx);
      }
      for (let index2 = 0; index2 < heightPx; index2 += 4) {
        context.fillRect(0, index2, widthPx, 1);
      }
    }
    texture.needsUpdate = true;
  };
  redraw([0, 0], ["", ""], "");
  court.b.group({
    at: spec.at,
    rot: spec.rot,
    ry: spec.ry,
    scale: spec.scale
  }, () => {
    court.std("metal").box(widthMeters + .16, heightMeters + .16, .2, {
      color: spec.case ?? "#23242b",
      bevel: .03
    });
    court.b.layer(`score:${texture.id}`, () => isLed ? makeGlowMaterial({
      map: texture
    }) : court.surface({
      map: texture,
      roughness: .7
    }), {
      glow: isLed,
      uv: true
    }).plane(widthMeters, heightMeters, {
      at: [0, 0, .106],
      seg: 99,
      color: isLed ? newColor("#ffffff").multiplyScalar(spec.intensity ?? 1.8) : "#ffffff",
      survives: .8
    });
  });
  let lastLeftScore = -1;
  let lastRightScore = -1;
  let lastClockKey = -1;
  let lastLeftName = "";
  let lastRightName = "";
  court.onFrame(value => {
    const value2 = value.shotClock <= 0 ? 0 : value.shotClock < 5 ? Math.ceil(value.shotClock * 10) : 1e3 + Math.ceil(value.shotClock);
    if (!(value2 === lastClockKey && lastLeftScore === value.score[0] && lastRightScore === value.score[1] && lastLeftName === value.names[0] && lastRightName === value.names[1])) {
      lastClockKey = value2;
      lastLeftScore = value.score[0];
      lastRightScore = value.score[1];
      lastLeftName = value.names[0];
      lastRightName = value.names[1];
      redraw(value.score, value.names, value2 === 0 ? "" : value2 < 1e3 ? (value2 / 10).toFixed(1) : String(value2 - 1e3));
    }
  });
}
const glslColor = (color, power = 1) => {
  const color2 = newColor(color).multiplyScalar(power);
  return `vec3( ${color2.r.toFixed(5)}, ${color2.g.toFixed(5)}, ${color2.b.toFixed(5)} )`;
};
const skyFloat = scalar => scalar.toFixed(5);
const glslDirection = direction => {
  const point = new Vector3(...direction).normalize();
  return `vec3( ${skyFloat(point.x)}, ${skyFloat(point.y)}, ${skyFloat(point.z)} )`;
};
function cumulusGLSL(layer, index, quality) {
  const ratio = 1 / (layer.scale ?? 1);
  const value = layer.base ?? .05;
  return `
    void cloud${index}( vec3 r, inout vec3 col ) {
      float az = atan( r.x, -r.z ), el = asin( clamp( r.y, -1.0, 1.0 ) ) * 0.6366 - ${skyFloat(value)};
      vec2 p = vec2( az * ${skyFloat(2 * ratio)} + uTime * ${skyFloat(.0022 * (layer.speed ?? 1))} + ${skyFloat(index * 7.31)}, el * ${skyFloat(5.4 * ratio / (.4 + 2.4 * (layer.height ?? .25)))} );
      if ( p.y < -0.12 || p.y > 1.25 ) return;
      float edge = kNoise( p * vec2( 15.0, 13.0 ) + ${skyFloat(index * 3.1)} ); vec2 q = p + ( vec2( kFbm( p * 5.0 ), kFbm( p * 5.0 + 31.0 ) ) - 0.5 ) * 0.17 + ( edge - 0.5 ) * 0.022;
      float cell = floor( p.x ), W = 0.0, sd = -1.0; vec3 N = vec3( 0.0 );
      for ( int j = -K_ONE; j <= K_ONE; j++ ) {
        float id = cell + float( j ); vec3 h = kHash3( vec2( id, ${skyFloat(index * 5.7 + 2.3)} ) ); if ( h.z > ${skyFloat(layer.amount)} ) continue;
        float cx = id + 0.5 + ( h.x - 0.5 ) * 0.6, sc = mix( 0.42, 1.0, h.y * h.y );
        for ( int k = 0; k < 7 * K_ONE; k++ ) {
          float t = float( k ) / 3.0 - 1.0; vec2 u = kHash2( vec2( id * 7.0 + float( k ), ${skyFloat(index * 2.9 + 4.1)} ) );
          float R = sc * 0.30 * ( 1.0 - 0.55 * t * t ) * ( 0.75 + 0.5 * u.x ); vec2 ce = vec2( cx + t * sc * 0.52 + ( u.y - 0.5 ) * 0.1, R * 0.45 + sc * 0.34 * ( 1.0 - t * t ) * u.y ), d = ( q - ce ) / R;
          float f = 1.0 - dot( d, d ); sd = max( sd, f ); if ( f <= 0.0 ) continue;
          float z = sqrt( f ), w = exp( ( z * R + u.x * 0.08 ) * 26.0 ); N += vec3( d, z ) * w; W += w;
        }
      }
      if ( W <= 0.0 ) return;
      N = normalize( N ); vec3 L = ${quality}, X = normalize( vec3( -r.z, 0.0, r.x ) ), Y = cross( X, -r );
      float a = smoothstep( 0.0, 0.10, sd ) * smoothstep( -0.03, 0.05, q.y + ( edge - 0.5 ) * 0.05 ) * ${skyFloat(layer.opacity ?? .96)};
      float lit = dot( N, normalize( vec3( dot( L, X ), max( 0.25, dot( L, Y ) ), 0.55 + max( 0.0, dot( L, -r ) ) ) ) ) * 0.62 + 0.30 * clamp( q.y * 2.4, 0.0, 1.0 ) + ( edge - 0.5 ) * 0.10;
      float t3 = smoothstep( 0.34, 0.42, lit ) * 0.5 + smoothstep( 0.60, 0.69, lit ) * 0.5; lit = mix( smoothstep( 0.2, 0.85, lit ), t3, 0.6 );
      vec3 c = mix( ${glslColor(layer.shade)}, ${glslColor(layer.color)}, lit );
      ${layer.rim !== undefined ? `c += ${glslColor(layer.rim, layer.rimK ?? 1)} * smoothstep( 0.35, 0.0, sd ) * pow( saturate( dot( r, L ) * 0.5 + 0.5 ), 3.0 );` : ""}
      // Air in front of what is low and far.
      col = mix( col, mix( c, col, 0.35 * smoothstep( 0.22, 0.0, el + ${skyFloat(value)} ) ), a );
    }`;
}
function cloudLayerGLSL(layer, index, quality, seed) {
  if (layer.kind === "cumulus") {
    return cumulusGLSL(layer, index, quality);
  }
  const ratio = 1 / (layer.scale ?? 1);
  const value = layer.soft ?? .35;
  const value2 = layer.speed ?? 1;
  const value3 = layer.base ?? (layer.kind === "bank" ? 0 : .06);
  const value4 = layer.height ?? .25;
  const value5 = layer.rim !== undefined ? glslColor(layer.rim, layer.rimK ?? 1.5) : "vec3( 0.0 )";
  return `${layer.kind === "bank" ? `float dens${index}( vec3 r, int oct ) {
        float az = atan( r.x, -r.z ), el = asin( clamp( r.y, -1.0, 1.0 ) ) * 0.6366;
        vec2 p = vec2( az * ${skyFloat(5.2 * ratio)} + uTime * ${skyFloat(.0035 * value2)} + ${skyFloat(index * 17.3)}, el * ${skyFloat(16 * ratio)} );
        float big = kNoise( vec2( p.x * 0.55, ${skyFloat(index * 3.7)} ) ), top = ${skyFloat(value3)} + ${skyFloat(value4)} * ( 0.35 + 1.1 * big ) * ${skyFloat(.45 + layer.amount)};
        float f = kFbm( p * vec2( 1.0, 1.5 ), oct ), puff = 1.0 - abs( kNoise( p * 2.3 + f * 1.4 ) * 2.0 - 1.0 );
        kBankH = clamp( ( el - ${skyFloat(value3)} ) / max( top - ${skyFloat(value3)}, 0.02 ), 0.0, 1.4 );
        float body = ( top - el ) * ${skyFloat(9 / Math.max(.06, value4) * .28)} + ( f - 0.5 ) * 2.1 + ( puff - 0.5 ) * 0.45;
        return body * smoothstep( ${skyFloat(value3 - .03)}, ${skyFloat(value3 + .02)}, el + ( f - 0.5 ) * 0.03 );
      }` : `float dens${index}( vec3 r, int oct ) {
        vec2 p = r.xz / ( max( r.y, 0.0 ) + 0.10 ) * ${skyFloat((layer.kind === "wisp" ? .55 : .9) * ratio)} + vec2( uTime * ${skyFloat(.006 * value2)}, uTime * ${skyFloat(.002 * value2)} ) + ${skyFloat(index * 11.9)};
        ${layer.kind === "wisp" ? "p = mat2( 0.88, 0.47, -0.47, 0.88 ) * p; p *= vec2( 0.42, 2.6 ); p.y += kNoise( p * 0.7 ) * 1.3;" : "p += ( vec2( kNoise( p * 0.6 + 5.0 ), kNoise( p * 0.6 + 14.0 ) ) - 0.5 ) * 0.6;"}
        float f = kFbm( p, oct ), g = kNoise( p * 0.31 + 3.0 );
        return ( f - 0.5 ) * 2.6 + ( g - 0.5 ) * 0.9 + ${skyFloat((layer.amount - .5) * 1.9)};
      }`}
    void cloud${index}( vec3 r, inout vec3 col ) {
      float d = dens${index}( r, ${seed} ); if ( d < ${skyFloat(-value * .6)} ) return;
      // Light is judged on a simplified shape: broad planes of tone instead of speckle.
      vec3 L = ${quality}; float d1 = dens${index}( r, 2 ), hh = kBankH, d2 = dens${index}( normalize( r + L * ${skyFloat(layer.kind === "bank" ? .045 : .1)} ), 2 );
      float a = smoothstep( ${skyFloat(-.06 - value * .5)}, ${skyFloat(.06 + value * .6)}, d ) * ${skyFloat(layer.opacity ?? .92)}${layer.kind === "bank" ? "" : ` * smoothstep( ${skyFloat(value3)}, ${skyFloat(value3 + .16)}, r.y )`};
      // Two soft tones and a rim, like gouache.
      float lit = ${layer.kind === "bank" ? "smoothstep( 0.10, 0.78, hh * 0.72 + ( d1 - d2 ) * 0.62 + ( d - d1 ) * 0.10 + 0.12 )" : "saturate( 0.96 - 0.62 * smoothstep( 0.12, 1.15, d1 ) + ( d1 - d2 ) * 0.75 + ( d - d1 ) * 0.25 )"}, step2 = floor( lit * 3.0 + 0.5 ) / 3.0; lit = mix( lit, step2, ${skyFloat((layer.kind === "bank" ? .55 : .25) * (1 - value))} );
      vec3 c = mix( ${glslColor(layer.shade)}, ${glslColor(layer.color)}, lit );
      float toward = pow( saturate( dot( r, L ) * 0.5 + 0.5 ), 5.0 ), edge = smoothstep( 0.55, 0.05, d ) * lit;
      c += ${value5} * edge * ( 0.25 + 1.5 * toward );
      col = mix( col, c, a );
    }`;
}
// Build the gradient and cloud shader, then capture the sky alone with blackout disabled and dimmed sun or moon discs before restoring the shared blackout value and mesh parent.
class CourtSky {
  constructor(spec, detail = 2) {
    this.spec = spec;
    const sky = spec;
    const cloudOctaves = detail === 0 ? 3 : 5;
    const lightDirection = sky.sun?.dir ?? sky.moon?.dir ?? [.3, .5, -.6];
    const lightDirectionGLSL = glslDirection(lightDirection);
    const cloudShaders = (sky.clouds ?? []).map((item, index6) => cloudLayerGLSL(item, index6, lightDirectionGLSL, cloudOctaves));
    const buildCelestialDiscGLSL = (collection, second) => {
      const ratio = (collection.size ?? (second ? 1.6 : 2.4)) * Math.PI / 180;
      const value4 = glslColor(collection.color ?? "#e8eefc");
      const value5 = collection.intensity ?? (second ? 1.6 : 9);
      const value6 = collection.phase ?? 0;
      return `{
        vec3 D = ${glslDirection(collection.dir)}; float c = dot( r, D ), a = acos( clamp( c, -1.0, 1.0 ) );
        float inside = smoothstep( ${skyFloat(ratio * 1.03)}, ${skyFloat(ratio * .97)}, a );
        ${second ? `
        vec3 X = normalize( cross( vec3( 0.0, 1.0, 0.0 ), D ) ), Y = cross( D, X ); vec2 q = vec2( dot( r, X ), dot( r, Y ) ) / ${skyFloat(ratio)};
        float sea = smoothstep( 0.42, 0.66, kFbm( q * 1.6 + 4.0 ) ); float dark = ${value6 === 0 ? "0.0" : `smoothstep( 0.94, 1.02, 2.0 - length( q - vec2( ${skyFloat(value6 * 1.6)}, ${skyFloat(value6 * .4)} ) ) )`};
        vec3 face = ${value4} * ( 1.0 - 0.32 * sea ); inside *= 1.0 - 0.96 * dark;` : `vec3 face = ${value4};`}
        col = mix( col, face * ${skyFloat(value5)} * mix( 1.0, 0.25, uEnvPass ), inside );
        col += ${value4} * ( exp( -a * ${skyFloat(9 / (.15 + (collection.halo ?? .4)))} ) * ${skyFloat(second ? .35 : .9)} + exp( -a * ${skyFloat(2.4 / (.15 + (collection.halo ?? .4)))} ) * ${skyFloat(second ? .06 : .22)} ) * ( 1.0 - inside );
      }`;
    };
    const glow = sky.glow;
    const aurora = sky.aurora;
    const fragmentShader = `
      precision highp float;
      varying vec3 vDir; uniform float uTime, uLightsOut, uEnvPass;
      #define saturate( x ) clamp( x, 0.0, 1.0 )
      uniform int uKOne;
      #define K_ONE uKOne
      #define K_LATTICE
      ${latticeNoiseGLSL}
      float kBankH = 0.0;
      ${cloudShaders.join(`
`)}
      void main() {
        vec3 r = normalize( vDir ); float y = r.y;
        float e = asin( clamp( y, -1.0, 1.0 ) ) * 0.6366;
        const float MID = ${skyFloat(sky.midAt ?? .3)};
        vec3 H = ${glslColor(sky.horizon)}, Mi = ${glslColor(sky.mid ?? new Color(sky.zenith).lerp(newColor(sky.horizon), .45))}, Z = ${glslColor(sky.zenith)};
        vec3 col = e < MID ? mix( H, Mi, smoothstep( 0.0, 1.0, max( e, 0.0 ) / MID ) ) : mix( Mi, Z, smoothstep( 0.0, 1.0, ( e - MID ) / ( 1.0 - MID ) ) );
        // Slow brushwork keeps the gradient from looking printed.
        col *= 1.0 + ( kFbm( vec2( atan( r.x, -r.z ) * 3.0, e * 9.0 ) ) - 0.5 ) * 0.10;
        ${sky.stars ? `if ( y > 0.0 ) {
          // Square cells of 1.55 degrees, fewer per row toward the zenith.
          vec2 p = vec2( atan( r.x, -r.z ) * 36.9 * cos( ( floor( e * 58.0 ) + 0.5 ) / 36.9 ), e * 58.0 ), id = floor( p ), f = fract( p ) - 0.5; vec3 h = kHash3( id );
          float mag = pow( h.z, 5.0 ), d = length( f - ( h.xy - 0.5 ) * 0.7 ), aa = fwidth( p.y );
          float tw = 0.75 + 0.25 * sin( uTime * ( 1.0 + h.x * 3.0 ) + h.y * 40.0 );
          col += mix( vec3( 1.0, 0.86, 0.72 ), vec3( 0.75, 0.86, 1.0 ), h.x ) * smoothstep( aa * 1.2 + 0.035 * mag, 0.0, d ) * ( 0.25 + 2.2 * mag ) * tw * step( 1.0 - ${skyFloat(sky.stars)}, h.y ) * smoothstep( 0.02, 0.28, y );
        }` : ""}
        ${aurora ? `if ( y > 0.0 ) {
          vec3 acc = vec3( 0.0 ); float t = uTime * ${skyFloat(.05 * (aurora.speed ?? 1))};
          for ( int i = 0; i < 3 * K_ONE; i++ ) {
            float fi = float( i ), az = atan( r.x, -r.z ), path = az * ( 1.3 + fi * 0.35 ) + fi * 2.1, bend = kFbm( vec2( path + t * ( 0.8 + fi * 0.3 ), fi * 5.0 + t * 0.3 ) );
            float base = ${skyFloat(aurora.base ?? .16)} + fi * 0.09 + ( bend - 0.5 ) * 0.34, hgt = e - base;
            float ray = 0.35 + 0.65 * kNoise( vec2( path * 13.0 + bend * 9.0 + t * 2.0, t * 1.6 + fi ) ), fold = smoothstep( 0.30, 0.72, kNoise( vec2( path * 1.4 - t, fi * 9.0 + t * 0.4 ) ) );
            float v = smoothstep( 0.0, 0.018, hgt ) * exp( -max( hgt, 0.0 ) * ( 6.0 + 5.0 * ( 1.0 - ray ) ) ) * ray * fold;
            acc += mix( ${glslColor(aurora.a)}, ${glslColor(aurora.b)}, saturate( hgt * 3.4 ) ) * v;
          }
          col += acc * ${skyFloat(aurora.amount)};
        }` : ""}
        ${sky.sun ? buildCelestialDiscGLSL(sky.sun, false) : ""}
        ${sky.moon ? buildCelestialDiscGLSL(sky.moon, true) : ""}
        ${glow ? `col += ${glslColor(glow.color, glow.amount)} * exp( -max( e, 0.0 ) * ${skyFloat(5 / Math.max(.05, glow.height ?? .5))} )${glow.dir ? ` * pow( saturate( dot( normalize( vec3( r.x, 0.0001, r.z ) ), normalize( ${glslDirection([glow.dir[0], 1e-4, glow.dir[2]])} ) ) * 0.5 + 0.5 ), ${skyFloat(glow.spread ?? 3)} )` : ""};` : ""}
        ${cloudShaders.map((item, index6) => `cloud${index6}( r, col );`).join(`
`)}
        col = mix( col, ${sky.nadir !== undefined ? glslColor(sky.nadir) : "H * 0.35"}, smoothstep( 0.0, -0.10, y ) );
        gl_FragColor = vec4( col * ${skyFloat(sky.intensity ?? 1)} * mix( 1.0, ${skyFloat(sky.survives ?? .16)}, uLightsOut ), 1.0 );
      }`;
    const material = new ShaderMaterial({
      name: "sky",
      side: BackSide,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      uniforms: {
        ...latticeUniforms,
        uKOne: {
          value: 1
        },
        uTime: sharedSceneUniforms.uTime,
        uLightsOut: sharedSceneUniforms.uLightsOut,
        uEnvPass: this.envPass
      },
      vertexShader: "varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 ); gl_Position = vec4( p.xy, p.w * 0.9999995, p.w ); }",
      fragmentShader
    });
    this.mesh = new Mesh(new SphereGeometry(10, 48, 32), material);
    this.mesh.name = "sky";
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.renderOrder = 900;
  }
  mesh;
  envPass = {
    value: 0
  };
  environment(renderer) {
    const captureScene = new Scene();
    const shadowLight = new DirectionalLight("#000000", 0);
    shadowLight.castShadow = true;
    shadowLight.shadow.autoUpdate = false;
    captureScene.add(shadowLight);
    const previousParent = this.mesh.parent;
    captureScene.add(this.mesh);
    this.envPass.value = 1;
    const previousLightsOut = sharedSceneUniforms.uLightsOut.value;
    sharedSceneUniforms.uLightsOut.value = 0;
    const environmentTarget = prepareEnvironmentMap(renderer).gen.fromScene(captureScene, 0, .1, 100, {
      size: probeResolution
    });
    sharedSceneUniforms.uLightsOut.value = previousLightsOut;
    this.envPass.value = 0;
    if (previousParent) {
      previousParent.add(this.mesh);
    } else {
      captureScene.remove(this.mesh);
    }
    return environmentTarget;
  }
}
const courtLayers = {
  matte: {
    o: {
      roughness: .92,
      paint: .4
    },
    l: {
      cast: true
    }
  },
  satin: {
    o: {
      roughness: .5,
      paint: .25
    },
    l: {
      cast: true
    }
  },
  metal: {
    o: {
      roughness: .42,
      metalness: .6,
      paint: .35
    },
    l: {
      cast: true
    }
  },
  gloss: {
    o: {
      roughness: .16,
      metalness: .1,
      paint: .08
    },
    l: {
      cast: true
    }
  },
  wood: {
    o: {
      roughness: .78,
      paint: .45,
      pattern: {
        kind: "plank",
        uv: true,
        size: [.14, 2.6],
        bump: .6
      }
    },
    l: {
      cast: true,
      uv: true
    }
  },
  glow: {
    o: {},
    l: {
      glow: true
    }
  },
  glass: {
    o: {
      roughness: .06,
      metalness: 0,
      transparent: true,
      opacity: .28,
      paint: 0
    },
    l: {
      occlude: false,
      renderOrder: 5
    }
  },
  cloth: {
    o: {
      roughness: .95,
      paint: .3,
      translucent: .35,
      cover: undefined,
      sway: {
        amp: .2,
        speed: 1.3,
        flutter: .5
      }
    },
    l: {
      cast: true,
      sway: true,
      occlude: false
    }
  },
  leaf: {
    o: {
      roughness: .62,
      paint: .2,
      translucent: .7,
      softNormals: true,
      sway: {
        amp: .15,
        speed: 1,
        flutter: .35
      }
    },
    l: {
      cast: true,
      sway: true,
      occlude: false
    }
  }
};
// Build a seeded court with up to four practical lights (two with maps), dispatch frames and events in order to hoops, crowd, handlers and venue hooks, then release the root, lights and owned resources on disposal.
class CourtBuilder {
  constructor(context, spec) {
    this.ctx = context;
    this.spec = spec;
    this.id = spec.id;
    this.look = spec.look;
    this.quality = context.quality;
    this.renderer = context.renderer;
    this.scene = context.scene;
    this.b = new CourtGeometryBuilder(spec.seed ?? spec.id);
    this.rng = new SeededRandom(`${spec.id}:${spec.seed ?? 0}`);
    this.lamps = [...(spec.lamps ?? [])];
    this.root.name = `court:${spec.id}`;
    this.landmark = new Vector3(...(spec.landmark ?? [15, 7, -24]));
  }
  id;
  look;
  root = new Group();
  landmark;
  b;
  rng;
  quality;
  renderer;
  scene;
  lamps;
  sky = null;
  floor;
  hoops;
  crowd = null;
  timing = {};
  frames = [];
  reactions = new Map();
  owned = [];
  boxed = [];
  dry = [];
  off = [];
  parts = [];
  practicals = [];
  movers = [];
  known = 0;
  last = null;
  fr = new Frustum();
  pv = new Matrix4();
  lens = new Vector3();
  surface(options = {}) {
    return makeSurfaceMaterial({
      ...this.spec.style,
      ...options
    });
  }
  std(kind) {
    const preset = courtLayers[kind];
    return this.b.layer(kind, () => kind === "glow" ? makeGlowMaterial() : this.surface(preset.o), preset.l);
  }
  part(transform, build) {
    const previousBuilder = this.b;
    const group = new Group();
    placementMatrix(transform, group.matrix).decompose(group.position, group.quaternion, group.scale);
    const partBuilder = previousBuilder.part(group.matrix.clone());
    this.b = partBuilder;
    try {
      build(partBuilder);
    } finally {
      this.b = previousBuilder;
    }
    this.parts.push({
      b: partBuilder,
      g: group,
      reflect: transform.reflect !== false,
      cast: transform.cast !== false
    });
    this.root.add(group);
    return group;
  }
  groupOf(builder) {
    return this.parts.find(item => item.b === builder)?.g ?? this.root;
  }
  add(object, options = {}) {
    this.root.add(object);
    this.track(object, options);
    return object;
  }
  track(mesh, options) {
    if (options.reflect === false || mesh.userData.noReflect) {
      this.dry.push(mesh);
    }
    const cullBox = options.box ?? mesh.userData.cullBox;
    if (!cullBox || mesh.castShadow) {
      return;
    }
    const sectors = mesh.userData.sectors;
    this.boxed.push({
      o: mesh,
      box: cullBox,
      g: sectors ? mesh.geometry : null,
      sectors: sectors ?? [],
      when: options.when
    });
    mesh.frustumCulled = false;
  }
  practical(light, survives = .03) {
    if (this.practicals.push(light) > 4) {
      throw new Error(`courts/${this.id}: more than 4 practical lights`);
    }
    light.castShadow = false;
    this.ctx.lights.addPractical(light, survives);
    return light;
  }
  dim(light, intensity) {
    this.ctx.lights.setPractical(light, intensity);
  }
  onFrame(callback) {
    this.frames.push(callback);
  }
  on(types, listener) {
    for (const item of typeof types == "string" ? [types] : types) {
      const items = this.reactions.get(item);
      if (items) {
        items.push(listener);
      } else {
        this.reactions.set(item, [listener]);
      }
    }
  }
  own(resource) {
    this.owned.push(resource);
    return resource;
  }
  update(frame) {
    if (this.disposed) return;
    this.hoops.update(frame);
    this.crowd?.update(frame);
    for (const frame2 of this.frames) {
      frame2(frame);
    }
    this.spec.update?.(frame, this);
  }
  glass(broken) {
    if (this.disposed) return;
    this.hoops.glass(broken);
    this.crowd?.cut(broken);
  }
  get mirrored() {
    return !!this.floor.mirror;
  }
  onEvent(gameEvent) {
    if (this.disposed) return;
    this.hoops.onEvent(gameEvent);
    this.crowd?.onEvent(gameEvent);
    const value4 = this.reactions.get(gameEvent.type);
    if (value4) {
      for (const item of value4) {
        item(gameEvent);
      }
    }
    this.spec.event?.(gameEvent, this);
  }
  cull(camera, mirror, forceVisible = false) {
    this.fr.setFromProjectionMatrix(this.pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const item of this.boxed) {
      if (!item.g) {
        item.o.visible = mirror || (!item.when || item.when(this.lens, forceVisible)) && this.fr.intersectsBox(item.box);
        continue;
      }
      let result = -1;
      let result2 = 0;
      for (const sector of item.sectors) {
        if (mirror || this.fr.intersectsBox(sector.box)) {
          if (result < 0) {
            result = sector.start;
          }
          result2 = sector.start + sector.count;
        }
      }
      item.o.visible = result >= 0;
      if (result >= 0) {
        item.g.setDrawRange(result, result2 - result);
      }
    }
  }
  preRender(renderer, scene, camera, forceVisible = false) {
    if (this.disposed) return;
    camera.updateMatrixWorld();
    this.lens.setFromMatrixPosition(camera.matrixWorld);
    const mirror = this.floor.mirror;
    if (mirror) {
      mirror.aim(camera);
      this.cull(mirror.camera, forceVisible, true);
      const {
        off: off
      } = this;
      for (const item of this.dry) {
        if (item.visible) {
          item.visible = false;
          off.push(item);
        }
      }
      for (const item2 of floorOverlays) {
        if (item2.visible) {
          item2.visible = false;
          off.push(item2);
        }
      }
      this.floor.mesh.visible = false;
      mirror.render(renderer, scene);
      this.floor.mesh.visible = true;
      for (const item3 of off) {
        item3.visible = true;
      }
      off.length = 0;
    }
    this.cull(camera, forceVisible);
  }
  place() {
    const {
      movers: movingChildren
    } = this;
    const {
      children
    } = this.root;
    if (children.length === this.known && children[children.length - 1] === this.last) {
      for (const item of movingChildren) {
        item.updateMatrixWorld();
      }
      return;
    }
    this.known = children.length;
    this.last = children[children.length - 1] ?? null;
    movingChildren.length = 0;
    for (const item2 of children) {
      item2.updateMatrixWorld(true);
      if (item2.matrixAutoUpdate || item2.children.length) {
        movingChildren.push(item2);
      }
    }
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    try {
      this.spec.dispose?.(this);
    } finally {
      this.root.removeFromParent();
      this.frames.length = 0;
      this.reactions.clear();
      this.floor?.dispose();
      this.hoops?.dispose();
      this.crowd?.dispose();
      // The floor and net already released their own geometry and material.
      this.floor?.mesh.removeFromParent();
      this.hoops?.nets.mesh.removeFromParent();
      for (const light of this.practicals) {
        light.removeFromParent();
        light.map?.dispose();
        light.dispose();
      }
      // A sign's atlas is both an owned texture and a material map. Release it once.
      const owned = new Set(this.owned);
      for (const resource of owned) resource.dispose();
      disposeSceneTree(this.root, owned);
      this.owned.length = this.practicals.length = 0;
      bakedLightScale.value = 1;
    }
  }
  shade() {
    this.ctx.lights.key.shadow.camera.layers.enable(shadowLayer);
    for (const item of this.b.shade()) {
      const sectors = item.userData.sectors;
      item.frustumCulled = false;
      item.onBeforeShadow = (x, y, z, w) => {
        this.fr.setFromProjectionMatrix(this.pv.multiplyMatrices(w.projectionMatrix, w.matrixWorldInverse));
        let result = -1;
        let result2 = 0;
        for (const sector of sectors) {
          if (this.fr.intersectsBox(sector.box)) {
            if (result < 0) {
              result = sector.start;
            }
            result2 = sector.start + sector.count;
          }
        }
        item.geometry.setDrawRange(Math.max(0, result), result2 - Math.max(0, result));
      };
      this.root.add(item);
    }
  }
  warmUp(target) {
    // Compile each material once using a tiny throwaway triangle while the CPU bakes scenery.
    const triangle = new BufferGeometry();
    for (const [name, components] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) {
      triangle.setAttribute(name, new BufferAttribute(new Float32Array(3 * components), components));
    }
    const group = new Group();
    const seen = new Set();
    for (const batch of [this.b, ...this.parts.map(part => part.b), ...this.hoops.builders]) {
      for (const {
        material
      } of batch.layers.values()) {
        if (seen.has(material)) continue;
        seen.add(material);
        const mesh = new Mesh(triangle, material);
        mesh.receiveShadow = true;
        group.add(mesh);
      }
    }
    this.root.add(group);
    try {
      return this.compile(this.root, target).finally(() => triangle.dispose());
    } finally {
      group.removeFromParent();
    }
  }
  async raise() {
    const {
      spec,
      scene,
      renderer
    } = this;
    const started = performance.now();
    let since = started;
    const record = step => {
      const now = performance.now();
      this.timing[step] = Math.round((this.timing[step] ?? 0) + now - since);
      since = now;
    };
    // Attach a rejection handler immediately. We await the original tasks at each barrier,
    // and settle outstanding compiles before cleaning up a failed or cancelled build.
    const compiling = [];
    const watch = promise => {
      compiling.push(promise);
      promise.catch(() => {});
      return promise;
    };
    let sky, staging, environment, baker;
    try {
      await loadCourtFonts();
      this.checkActive();
      bakedLightScale.value = 1;
      this.ctx.lights.setLook(spec.look);
      scene.add(this.root);
      staging = new WebGLRenderTarget(1, 1, {
        type: HalfFloatType
      });
      const probe = prepareEnvironmentMap(renderer);
      watch(probe.ready);
      const {
        hemi,
        fog
      } = spec.look;
      sky = new CourtSky(spec.sky ?? {
        zenith: hemi.sky,
        horizon: fog.color,
        nadir: hemi.ground,
        intensity: .6
      }, Math.min(2, this.quality.detail));
      const skyReady = watch(this.compile(sky.mesh, staging));
      baker = new TextureBaker(renderer);
      const seed = new SeededRandom(spec.seed ?? spec.id).int(1000);
      this.floor = new CourtFloor(baker, spec.floor, this.quality, seed);
      this.root.add(this.floor.mesh);
      record('floor');
      this.hoops = new Hoops(this, spec.hoops);
      if (spec.crowd) this.crowd = new SpectatorCrowd(this, spec.crowd);
      record('crowd');
      await spec.build(this);
      this.checkActive();
      if (this.practicals.filter(light => light.map).length > 2) throw Error('courts/' + this.id + ': at most 2 practical lights may have a map');
      finishEffects(this);
      batchMaterials([this.b, ...this.parts.map(part => part.b), ...this.hoops.builders], renderer);
      record('props');
      if (spec.sky) {
        this.sky = sky;
        this.root.add(sky.mesh);
      } else {
        scene.background = new Color(spec.background ?? fog.color);
      }
      if (!probe.blank) environment = sky.environment(renderer);
      scene.environment = probe.blank ?? environment.texture;
      const shadersReady = watch(this.warmUp(staging));
      flushSignAtlases(this);
      record('request');
      await yieldToBrowser();
      this.checkActive();
      since = performance.now();
      const grid = this.bakeMeshes();
      record('bake');
      await yieldToBrowser();
      this.checkActive();
      since = performance.now();
      this.floor.setLight(grid);
      record('bake floor');
      await Promise.all([skyReady, probe.ready]);
      this.checkActive();
      record('wait sky');
      environment ??= sky.environment(renderer);
      scene.environment = environment.texture;
      if (!spec.sky) {
        disposeSceneTree(sky.mesh);
        sky = null;
      }
      record('sky');
      await baker.run();
      record('textures');
      await shadersReady;
      this.checkActive();
      record('wait shaders');
      if (spec.probe !== false) {
        // Do not sample the mirror while capturing the scene it reflects.
        const reflection = this.floor.uniforms.uRefl.value;
        const saved = reflection.x;
        reflection.x = 0;
        try {
          const local = probe.gen.fromScene(scene, 0, .1, 200, {
            size: probeResolution,
            position: new Vector3(...(spec.probe ?? [0, 2.6, 0]))
          });
          this.own(local);
          scene.environment = local.texture;
        } finally {
          reflection.x = saved;
        }
        environment.dispose();
      } else this.own(environment);
      environment = null;
      this.root.updateMatrixWorld = () => this.place();
      record('probe');
      this.timing.total = Math.round(performance.now() - started);
      return this;
    } catch (error) {
      await Promise.allSettled([...compiling, ...(baker?.ready ?? [])]);
      baker?.release();
      if (sky && !sky.mesh.parent) disposeSceneTree(sky.mesh);
      environment?.dispose();
      this.dispose();
      scene.environment = scene.background = scene.fog = null;
      throw error;
    } finally {
      staging?.dispose();
    }
  }
  checkActive() {
    this.ctx.signal?.throwIfAborted();
    if (this.disposed) throw new DOMException('Court disposed during preparation', 'AbortError');
  }
  async compile(object, target) {
    const previous = this.renderer.getRenderTarget();
    try {
      this.renderer.setRenderTarget(target);
      return this.renderer.compileAsync(object, new PerspectiveCamera(), this.scene);
    } finally {
      this.renderer.setRenderTarget(previous);
    }
  }
  bakeMeshes() {
    const grid = new OcclusionGrid();
    this.b.occlude(grid);
    this.hoops.occlude(grid);
    this.crowd?.occlude(grid);
    grid.setLamps(this.lamps);
    this.b.finish(this.root, grid, this.spec.ao ?? 1);
    this.hoops.finish(grid);
    this.crowd?.finish(grid);
    this.shade();
    for (const layer of this.b.layers.values()) {
      for (const mesh of layer.meshes) this.track(mesh, {});
    }
    for (const part of this.parts) {
      part.g.updateMatrixWorld();
      part.b.finish(part.g, grid, 0, part.g.matrixWorld);
      if (!part.cast) part.g.traverse(mesh => {
        mesh.castShadow = false;
      });
      if (!part.reflect) this.dry.push(part.g);
    }
    return grid;
  }
}
// Resolve a new court after the venue hook, lighting bake, texture passes and shader warmup, retaining the scene probe by default or the sky target when the probe is disabled.
const buildCourtFromSpec = (context, spec) => new CourtBuilder(context, spec).raise();

export { addNeon, addScoreboard, addSign, allocateSign, buildCourtFromSpec, distressPaint, environmentPaintText, paintDrips, paintGlow, paintHalftone, paintStarburst, paintTag, skyPresets }
