// Color and relief atlas pages, repaint registry and jersey numbers. See issues 073.

import { CanvasTexture, Color, RGFormat, SRGBColorSpace } from 'three'

const atlasPadding = 16;
const atlasGap = 3;
const athleteNumberFont = '"Archivo Variable"';
const colorHex = value => `#${value.getHexString()}`;
function shadeColor(color, factor, tint = factor < 1 ? "#1a1030" : "#fff4e0") {
  const value = new Color(color).convertLinearToSRGB();
  const value2 = new Color(tint).convertLinearToSRGB();
  return colorHex(value.lerp(value2, Math.min(1, Math.abs(1 - factor))).convertSRGBToLinear());
}
const colorBrightness = value => {
  const color = new Color(value).convertLinearToSRGB();
  return color.r * .3 + color.g * .59 + color.b * .11;
};
let AtlasPage = class {
  constructor(width, height) {
    this.W = width;
    this.H = height;
    this.tex.anisotropy = 8;
    this.tex.onUpdate = () => {
      this.canvas.width = this.canvas.height = 1;
    };
  }
  canvas = document.createElement("canvas");
  tex = new CanvasTexture(this.canvas);
  c = this.canvas.getContext("2d");
  open() {
    this.canvas.width = this.W;
    this.canvas.height = this.H;
    this.tex.needsUpdate = true;
    return this.c;
  }
};
const activeAthleteAtlases = new Set();
function repaintAthleteAtlases() {
  for (const activeAthleteAtlas of activeAthleteAtlases) {
    for (const item of activeAthleteAtlas.paint()) {
      ;
    }
  }
}
// Reserve swatch rows, pack the remaining patches at a common density multiplier and flip their V coordinates so the same UVs address the sRGB color texture and the two-channel relief data.
class AthleteAtlas {
  constructor(width, height, scale = 1) {
    this.W = width;
    this.H = height;
    this.finer = scale;
    this.color = new AtlasPage(width, height);
    this.color.tex.colorSpace = SRGBColorSpace;
    this.height = new AtlasPage(width, height);
    this.height.tex.format = RGFormat;
  }
  color;
  height;
  parts = [];
  sw = new Map();
  dead = false;
  get tex() {
    return this.color.tex;
  }
  get relief() {
    return this.height.tex;
  }
  cell(swatchIndex) {
    const cellsPerRow = Math.floor(this.W / atlasPadding);
    return [swatchIndex % cellsPerRow * atlasPadding, this.H - (Math.floor(swatchIndex / cellsPerRow) + 1) * atlasPadding];
  }
  swatch(color) {
    let swatchIndex = this.sw.get(color);
    if (swatchIndex === undefined) {
      this.sw.set(color, swatchIndex = this.sw.size);
    }
    const [leftPx, topPx] = this.cell(swatchIndex);
    return [(leftPx + atlasPadding / 2) / this.W, 1 - (topPx + atlasPadding / 2) / this.H];
  }
  rect(width, height, pixelsPerUnit, paintPatch) {
    const patch = {
      w: width,
      h: height,
      dens: pixelsPerUnit,
      x: 0,
      y: 0,
      k: 0
    };
    this.parts.push({
      r: patch,
      paint: paintPatch
    });
    return patch;
  }
  *finish(meshBuilders) {
    const swatchRows = Math.ceil(this.sw.size / Math.floor(this.W / atlasPadding)) || 1;
    const packingBottomPx = this.H - swatchRows * atlasPadding - atlasGap;
    const patchesByPixelHeight = this.parts.map(item27 => item27.r).sort((left, right) => right.h * right.dens - left.h * left.dens);
    for (let index16 = this.finer;; index16 *= .95) {
      let atlasGap2 = atlasGap;
      let atlasGap3 = atlasGap;
      let result2 = 0;
      let enabled2 = true;
      for (const item26 of patchesByPixelHeight) {
        item26.k = item26.dens * index16;
        const value4 = Math.ceil(item26.w * item26.k);
        const value5 = Math.ceil(item26.h * item26.k);
        if (atlasGap2 + value4 + atlasGap > this.W) {
          atlasGap2 = atlasGap;
          atlasGap3 += result2 + atlasGap * 2;
          result2 = 0;
        }
        if (atlasGap2 + value4 + atlasGap > this.W || atlasGap3 + value5 + atlasGap > packingBottomPx) {
          enabled2 = false;
          break;
        }
        item26.x = atlasGap2;
        item26.y = atlasGap3;
        atlasGap2 += value4 + atlasGap * 2;
        result2 = Math.max(result2, value5);
      }
      if (enabled2) {
        break;
      }
    }
    for (const meshBuilder of meshBuilders) {
      for (const {
        v0,
        v1,
        rect
      } of meshBuilder.mapped) {
        for (let index17 = v0; index17 < v1; index17++) {
          meshBuilder.uv[index17 * 2] = (rect.x + meshBuilder.uv[index17 * 2] * rect.k) / this.W;
          meshBuilder.uv[index17 * 2 + 1] = 1 - (rect.y + (rect.h - meshBuilder.uv[index17 * 2 + 1]) * rect.k) / this.H;
        }
      }
    }
    yield;
    yield* this.paint();
    if (!this.dead) {
      activeAthleteAtlases.add(this);
    }
    const fontSpec = `900 40px ${athleteNumberFont}`;
    if (typeof document !== "undefined" && document.fonts && !document.fonts.check(fontSpec)) {
      document.fonts.load(fontSpec).then(values2 => {
        if (values2.length && !this.dead) {
          for (const item27 of this.paint()) {
            ;
          }
        }
      }).catch(() => {});
    }
  }
  *paint() {
    const colorContext = this.color.open();
    const reliefContext = this.height.open();
    reliefContext.fillStyle = "#808080";
    reliefContext.fillRect(0, 0, this.W, this.H);
    for (const [item26, item27] of this.sw) {
      const [value4, value5] = this.cell(item27);
      colorContext.fillStyle = item26;
      colorContext.fillRect(value4, value5, atlasPadding, atlasPadding);
    }
    for (const {
      r: part,
      paint
    } of this.parts) {
      for (const item28 of [colorContext, reliefContext]) {
        item28.save();
        item28.beginPath();
        item28.rect(part.x - atlasGap, part.y - atlasGap, part.w * part.k + atlasGap * 2, part.h * part.k + atlasGap * 2);
        item28.clip();
        item28.setTransform(part.k, 0, 0, part.k, part.x, part.y);
      }
      const value6 = paint(colorContext, part, reliefContext);
      if (value6) {
        yield* value6;
      }
      colorContext.restore();
      reliefContext.restore();
      yield;
    }
  }
  dispose() {
    this.dead = true;
    activeAthleteAtlases.delete(this);
    this.color.tex.dispose();
    this.height.tex.dispose();
  }
}
function fillAtlasPatch(ctx, patch, color) {
  const bleed = (atlasGap + 1) / patch.k;
  ctx.fillStyle = color;
  ctx.fillRect(-bleed, -bleed, patch.w + bleed * 2, patch.h + bleed * 2);
}
const numberStencilCuts = {
  0: [[0, 0, .2, 24]],
  4: [[-.1, 1, .13, 11]],
  6: [[0, 14, .2, 12]],
  8: [[0, -16, .18, 9], [0, 15, .2, 11]],
  9: [[0, -14, .2, 12]]
};
function paintAthleteNumber(ctx, digits, centerX, centerY, height, maxWidth, style) {
  ctx.save();
  const scale = height / 70;
  ctx.translate(centerX, centerY);
  ctx.scale(scale, scale);
  ctx.font = `${style.italic ? "italic " : ""}900 100px ${athleteNumberFont}, "Archivo", "Arial Black", Impact, sans-serif`;
  const textStyle = ctx;
  if ("fontStretch" in ctx) {
    textStyle.fontStretch = (style.stretch ?? 100) > 112 ? "expanded" : (style.stretch ?? 100) < 85 ? "condensed" : "normal";
  }
  if ("letterSpacing" in ctx) {
    textStyle.letterSpacing = `${style.gap ?? 0}px`;
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const textWidth = ctx.measureText(digits).width || 1;
  const squeeze = Math.min(1, maxWidth / scale / textWidth);
  ctx.scale(squeeze, Math.max(style.tall ?? .74, Math.sqrt(squeeze)));
  ctx.lineJoin = "round";
  if (style.stroke) {
    ctx.strokeStyle = style.stroke;
    ctx.lineWidth = (style.line ?? .01) * 2 / scale;
    ctx.strokeText(digits, 0, 35);
  }
  if (style.hole) {
    ctx.fillStyle = style.hole;
    for (let index = 0; index < digits.length; index++) {
      for (const [item, item2, item3, item4] of numberStencilCuts[digits[index]] ?? []) {
        const width = ctx.measureText(digits[index]).width;
        ctx.beginPath();
        ctx.ellipse(ctx.measureText(digits.slice(0, index)).width + (width - textWidth) / 2 + item * width, item2, item3 * width, item4, 0, 0, 7);
        ctx.fill();
      }
    }
  }
  ctx.fillStyle = style.fill;
  ctx.fillText(digits, 0, 35);
  ctx.restore();
  return textWidth * squeeze * scale;
}

export { AthleteAtlas, activeAthleteAtlases, colorBrightness, fillAtlasPatch, paintAthleteNumber, repaintAthleteAtlases, shadeColor }
