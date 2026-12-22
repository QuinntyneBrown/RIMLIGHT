// Shared scene, shader, texture and geometry utilities. See issues 042.

import { SeededRandom, blendColors, newColor } from '../presentation/focus.js'
import { BoxGeometry, Camera, CanvasTexture, ClampToEdgeWrapping, DataTexture, Group, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, MathUtils, Mesh, NoColorSpace, PMREMGenerator, RGFormat, RepeatWrapping, SRGBColorSpace, UnsignedByteType, WebGLRenderTarget } from 'three'
import { createScreenPass } from './graphics.js'
import latticeNoiseGLSL from '../shaders/latticeNoiseGLSL.glsl?raw'
import crewChants from '../data/render/geometry/crewChants.json' with {type:'json'}
import playerChants from '../data/render/geometry/playerChants.json' with {type:'json'}

const varyColor = (color, rng, hue = .015, saturation = .06, lightness = .05) => newColor(color).offsetHSL(rng.gauss() * hue, rng.gauss() * saturation, rng.gauss() * lightness);
const cssColor = (color, opacity = 1) => {
  const color2 = newColor(color).convertLinearToSRGB();
  const apply = value => Math.round(MathUtils.clamp(value, 0, 1) * 255);
  return `rgba(${apply(color2.r)},${apply(color2.g)},${apply(color2.b)},${opacity})`;
};
function paintCanvas(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const context = canvas.getContext("2d");
  paint(context, canvas.width, canvas.height);
  flushCanvas(canvas);
  return canvas;
}
function flushCanvas(canvas) {
  if (!scratchContext) {
    const canvas2 = document.createElement("canvas");
    canvas2.width = canvas2.height = 1;
    scratchContext = canvas2.getContext("2d");
  }
  scratchContext?.drawImage(canvas, 0, 0, 1, 1);
}
let scratchContext = null;
function makeCanvasTexture(width, height, paint, options2 = {}) {
  const canvasTexture = new CanvasTexture(paintCanvas(width, height, paint));
  canvasTexture.colorSpace = options2.srgb === false ? NoColorSpace : SRGBColorSpace;
  canvasTexture.anisotropy = options2.aniso ?? 8;
  canvasTexture.generateMipmaps = options2.mips ?? true;
  canvasTexture.minFilter = canvasTexture.generateMipmaps ? LinearMipmapLinearFilter : LinearFilter;
  if (options2.repeat) {
    canvasTexture.wrapS = canvasTexture.wrapT = RepeatWrapping;
  }
  return canvasTexture;
}
// Start compilation when each texture pass is added, wait for all passes before drawing in queue order, then restore the prior target and dispose pass materials and temporary targets.
class TextureBaker {
  constructor(renderer) {
    this.r = renderer;
  }
  jobs = [];
  ready = [];
  add(options, temporary = false) {
    const generateMipmaps = !temporary && (options.mips ?? true);
    const wrap = options.repeat ? RepeatWrapping : ClampToEdgeWrapping;
    const rt = new WebGLRenderTarget(options.w, options.h, {
      type: options.half ? HalfFloatType : UnsignedByteType,
      depthBuffer: false,
      generateMipmaps,
      minFilter: generateMipmaps ? LinearMipmapLinearFilter : LinearFilter,
      magFilter: LinearFilter,
      wrapS: wrap,
      wrapT: wrap,
      anisotropy: options.aniso ?? 8
    });
    const pass = createScreenPass(`uniform int uKOne;
#define K_ONE uKOne
${latticeNoiseGLSL}
${options.frag}`, {
      uKOne: {
        value: 1
      },
      ...options.uniforms
    });
    const compilation = this.r.compileAsync(pass.mesh, bakingCamera);
    // Court construction can await other work before collecting these promises.
    compilation.catch(() => {});
    this.ready.push(compilation);
    this.jobs.push({
      pass,
      rt,
      temp: temporary
    });
    return rt;
  }
  async run() {
    const previous = this.r.getRenderTarget();
    try {
      await Promise.all(this.ready);
      for (const {
        pass,
        rt
      } of this.jobs) pass.render(this.r, rt);
    } finally {
      await Promise.allSettled(this.ready);
      this.r.setRenderTarget(previous);
      this.release();
    }
  }
  release() {
    for (const {
      pass,
      rt,
      temp
    } of this.jobs) {
      pass.material.dispose();
      if (temp) rt.dispose();
    }
    this.jobs.length = this.ready.length = 0;
  }
}
const bakingCamera = new Camera();
const probeResolution = 128;
const probesByRenderer = new WeakMap();
function prepareEnvironmentMap(renderer) {
  let cache = probesByRenderer.get(renderer);
  if (cache) {
    return cache;
  }
  const generator = new PMREMGenerator(renderer);
  let ready = Promise.resolve();
  let blank = null;
  try {
    const generator2 = generator;
    const group = new Group();
    const boxGeometry = new BoxGeometry();
    const seen = new Set();
    generator2._setSize(probeResolution);
    generator2._getSourceTarget();
    generator2._renderCube = (x, y, z) => {
      if (seen.has(z)) {
        return;
      }
      seen.add(z);
      const value2 = z;
      value2.fragmentShader = value2.fragmentShader.replace("uniform samplerCube envMap;", `uniform samplerCube envMap;
vec3 kSafe( vec3 c ) { return c.r >= 0.0 && c.g >= 0.0 && c.b >= 0.0 ? min( c, vec3( 200.0 ) ) : vec3( 0.0 ); }`).replace(/textureLod\( envMap, (\w+), ([\w.]+) \)\.rgb/g, "kSafe( textureLod( envMap, $1, $2 ).rgb )");
      group.add(new Mesh(boxGeometry, z));
    };
    const value = generator2._allocateTarget();
    generator2._applyPMREM(value);
    delete generator2._renderCube;
    blank = value.texture;
    const webGLRenderTarget = new WebGLRenderTarget(1, 1, {
      type: HalfFloatType
    });
    const renderTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(webGLRenderTarget);
    ready = renderer.compileAsync(group, bakingCamera).then(() => {
      webGLRenderTarget.dispose();
      boxGeometry.dispose();
    });
    renderer.setRenderTarget(renderTarget);
  } catch (error) {
    console.warn("courts/kit: reflections compile in the foreground.", error);
  }
  cache = {
    gen: generator,
    ready,
    blank
  };
  probesByRenderer.set(renderer, cache);
  return cache;
}
// Run the previous compile hook before applying the patch and append the patch variant to the existing program cache key on the same material.
function modifyShader(material, key, transform) {
  const previousCompile = material.onBeforeCompile.bind(material);
  const previousCacheKey = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (first, second) => {
    previousCompile(first, second);
    transform(first);
  };
  material.customProgramCacheKey = () => `${previousCacheKey()}|${key}`;
  return material;
}
const appendChunk = (name, code) => [`#include <${name}>`, `#include <${name}>
${code}`];
const prependChunk = (name, code) => [`#include <${name}>`, `${code}
#include <${name}>`];
const latticeUniforms = {
  tLattice: {
    get value() {
      if (!latticeTexture) {
        const seededRandom = new SeededRandom("lattice");
        const value = Uint8Array.from({
          length: 65536
        }, () => seededRandom.int(256));
        const uint8Array = new Uint8Array(65536 * 2);
        for (let index = 0; index < 256; index++) {
          for (let index2 = 0; index2 < 256; index2++) {
            uint8Array[(index2 + index * 256) * 2] = value[index2 + index * 256];
            uint8Array[(index2 + index * 256) * 2 + 1] = value[(index2 + 37 & 255) + (index + 17 & 255) * 256];
          }
        }
        latticeTexture = new DataTexture(uint8Array, 256, 256, RGFormat);
        latticeTexture.wrapS = latticeTexture.wrapT = RepeatWrapping;
        latticeTexture.magFilter = latticeTexture.minFilter = LinearFilter;
        latticeTexture.needsUpdate = true;
      }
      return latticeTexture;
    }
  }
};
let latticeTexture = null;
const bumpMappingGLSL = `
  // Bump from a height in metres, no tangents needed (Mikkelsen 2010).
  vec3 kBump( vec3 pos, vec3 n, float h, float fd ) {
    vec3 sx = dFdx( pos ), sy = dFdy( pos ), r1 = cross( sy, n ), r2 = cross( n, sx );
    float det = dot( sx, r1 ) * fd;
    return normalize( abs( det ) * n - sign( det ) * ( dFdx( h ) * r1 + dFdy( h ) * r2 ) );
  }`;
function disposeSceneTree(root, alreadyReleased = new Set()) {
  const resources = new Set();
  root.traverse(({
    geometry,
    material
  }) => {
    if (geometry) resources.add(geometry);
    if (!material) return;
    for (const surface of Array.isArray(material) ? material : [material]) {
      resources.add(surface);
      for (const uniform of Object.values(surface)) {
        if (uniform?.isTexture) resources.add(uniform);
      }
    }
  });
  for (const resource of resources) {
    if (!alreadyReleased.has(resource)) resource.dispose();
  }
}
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
// Yield to a zero-delay timer between court construction stages so the browser can process other tasks before baking continues.
const yieldToBrowser = () => new Promise(resolve => setTimeout(resolve, 0));
const cardColumns = 4;
const cardWidth = 256;
const cardHeight = 176;
const signAtlasSize = count => [cardColumns * cardWidth, Math.ceil(count / cardColumns) * cardHeight];
const signUV = (index, count) => {
  const value = Math.ceil(count / cardColumns);
  return [index % cardColumns / cardColumns, 1 - (Math.floor(index / cardColumns) + 1) / value, 1 / cardColumns, 1 / value];
};
const boldSignFont = '"Arial Black", Impact, sans-serif';
const scriptSignFont = `"Sedgwick Ave Display", ${boldSignFont}`;
function paintCrowdSigns(context, cards, seed) {
  const rng = new SeededRandom(seed);
  cards.forEach((item, index) => {
    context.save();
    context.beginPath();
    context.rect(index % cardColumns * cardWidth, Math.floor(index / cardColumns) * cardHeight, cardWidth, cardHeight);
    context.clip();
    context.translate(index % cardColumns * cardWidth + cardWidth / 2, Math.floor(index / cardColumns) * cardHeight + cardHeight / 2);
    context.fillStyle = cssColor(blendColors(rng.pick(["#e8dcc0", "#cfa873", "#efe9dc", "#e7c65a"]), "#ffffff", rng.next() * .2));
    context.fillRect(-cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight);
    const value = cssColor(rng.pick(["#1b1a20", "#a8281e", "#1d3f7a", "#1b1a20"]));
    context.textAlign = "center";
    context.textBaseline = "middle";
    const value2 = rng.chance(.3) ? `400 100px ${scriptSignFont}` : `900 100px ${boldSignFont}`;
    const items = item.toUpperCase().split("/").map(item2 => ({
      t: item2.replace("~", ""),
      out: item2.startsWith("~")
    }));
    context.font = value2;
    const items2 = items.map(({
      t: item2
    }) => Math.min(cardHeight * .8 / items.length, 100 * (cardWidth - 26) / context.measureText(item2).width, 104));
    let result = -items2.reduce((first, second) => first + second, 0) * .51;
    items.forEach(({
      t: item2,
      out: item3
    }, index2) => {
      result += items2[index2] * .51;
      context.save();
      context.translate(0, result);
      context.rotate((rng.next() - .5) * .07);
      context.font = value2.replace("100px", `${items2[index2]}px`);
      context.fillStyle = value;
      const width = context.measureText(item2).width;
      context.fillText(item2, 0, 0);
      if (item3) {
        context.strokeStyle = "#c4261c";
        context.lineWidth = items2[index2] * .17;
        context.lineCap = "round";
        for (const item4 of [-.12, .1]) {
          context.beginPath();
          context.moveTo(-width * .54, items2[index2] * (item4 + .1));
          context.lineTo(width * .54, items2[index2] * (item4 - .16));
          context.stroke();
        }
      }
      context.restore();
      result += items2[index2] * .51;
    });
    context.restore();
  });
}
const generalChants = ["AIR/BALL", "SIT/DOWN", "WHO IS/GUARDING/THAT?", "MY NANA/MAKES THAT", "YOUR MAMA/SAID/COME HOME", "HERE FOR/THE TEARS", "PASS/THE BALL", "DEFENSE?/HELLO?", "NICE/BRICK", "I CALLED/IN SICK", "WRONG/HOOP/BUDDY", "SHOOT/ALREADY", "NO REFS/NO MERCY", "I SAW/THAT", "NEXT!", "THAT WAS/~GOOD/LUCKY", "NUMBER/~ONE/NINE", "HI MOM/THEY STINK", "BIG TALK/SMALL/NUMBERS", "FREE HUGS/LOSERS/ONLY"];
const chantsForPlayer = player => playerChants[player.id] ?? [`WHO IS/${player.nick}?`, `I KNOW/${player.nick}`];
function selectCrowdSigns(houseCards, players, count, seed) {
  const rng = new SeededRandom(`cards${seed}`);
  const shuffle = value6 => {
    const values3 = [...value6];
    for (let index2 = values3.length - 1; index2 > 0; index2--) {
      const value7 = rng.int(index2 + 1);
      [values3[index2], values3[value7]] = [values3[value7], values3[index2]];
    }
    return values3;
  };
  const items = [...new Set(players.map(item => item.crew))].filter(item => players.filter(item2 => item2.crew === item).length > 1);
  const value = shuffle(generalChants);
  const value2 = shuffle(houseCards);
  const value3 = shuffle(items.flatMap(value6 => shuffle(crewChants[value6] ?? []).slice(0, 2)));
  const value4 = [0, 1].flatMap(value6 => shuffle(players.map(item => chantsForPlayer(item)[value6])));
  const values = [value4, value3, value2, value4, value, value2];
  const values2 = [];
  for (let index = 0; values2.length < count && index < 40 * values.length; index++) {
    const value5 = values[index % values.length].shift() ?? value.shift() ?? value2.shift();
    if (value5 && !values2.includes(value5)) {
      values2.push(value5);
    }
  }
  for (; values2.length < count;) {
    values2.push("BOO");
  }
  return values2;
}
function updateCrowdSigns(root, players, seed) {
  const signs = root.getObjectByName("signs");
  const held = signs?.userData.held;
  const map = signs?.material.map;
  const context = map?.image?.getContext("2d");
  if (!held || !map || !context) {
    return;
  }
  const values = [...new Set(held.cards)];
  const crowdSigns = selectCrowdSigns(held.own, players, values.length, seed);
  const items = [...held.own];
  values.forEach((item, index) => {
    items[item] = crowdSigns[index];
  });
  paintCrowdSigns(context, items, `signs${seed}`);
  map.needsUpdate = true;
}

export { TextureBaker, appendChunk, bumpMappingGLSL, cssColor, disposeSceneTree, flushCanvas, latticeNoiseGLSL, latticeUniforms, makeCanvasTexture, modifyShader, paintCanvas, paintCrowdSigns, prepareEnvironmentMap, prependChunk, probeResolution, signAtlasSize, signUV, updateCrowdSigns, varyColor, yieldToBrowser }
