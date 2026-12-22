// venue or props. See issues 053.

import { SeededRandom, newColor, scaleColor } from '../../presentation/focus.js'
import { addNeon, addSign, allocateSign, buildCourtFromSpec, distressPaint, environmentPaintText, paintHalftone, paintTag } from '../shared/environment.js'
import { AdditiveBlending, BackSide, Box3, BoxGeometry, BufferAttribute, BufferGeometry, Color, CustomBlending, DataTexture, DoubleSide, Float32BufferAttribute, FloatType, Group, InstancedBufferAttribute, InstancedBufferGeometry, InterleavedBuffer, InterleavedBufferAttribute, Mesh, MirroredRepeatWrapping, OneFactor, OneMinusSrcAlphaFactor, RGBAFormat, ShaderMaterial, Sphere, SphereGeometry, SpotLight, Vector2, Vector3, Vector4 } from 'three'
import { bakedLightScale, smoothPath } from '../shared/primitives.js'
import { TextureBaker, latticeNoiseGLSL, makeCanvasTexture, varyColor } from '../../render/geometry.js'
import { neutralGrade, sharedSceneUniforms } from '../../render/graphics.js'
import { addClothesline } from '../props/cloth.js'
import { addBurst, addHalo, addSteam } from '../shared/hoops.js'
import { addFlock, addMovingLights, addPigeons } from '../props/nature.js'
import { addAirConditioner, addBench, addCrate, addFence, addPlanter, addRailing, addTable, addWall, addWaterTower, patternLayer } from '../props/props.js'
import { addLightStrip, addStringLights } from '../props/lights.js'
import { addFern, addTropicalPlant } from '../props/plants.js'
import neonLetters from '../../data/courts/venues/nineclouds/neonLetters.json' with {type:'json'}
import skylineBlocks from '../../data/courts/venues/nineclouds/skylineBlocks.json' with {type:'json'}

function cloudSilhouette(x, y, width, height, seed) {
  const random = new SeededRandom(`c${seed}`);
  const count = Math.max(3, Math.round(width / height * 1.9));
  const tilt = random.range(-.22, .22);
  const value = Array.from({
    length: count
  }, (first, second) => {
    const value2 = second / (count - 1) * 2 - 1;
    const maxValue = Math.max(0, 1 - ((value2 - tilt) / (1 + Math.abs(tilt))) ** 2);
    const value3 = height * (.17 + .17 * maxValue) * random.range(.88, 1.18);
    return {
      x: x + value2 * (width / 2 - value3),
      y: y - Math.max(2 * value3, height * (.34 + .66 * maxValue) * random.range(.9, 1.04)) + value3,
      r: value3
    };
  });
  const path2D = new Path2D();
  path2D.moveTo(value[count - 1].x, y);
  path2D.lineTo(value[0].x, y);
  for (const item of value) {
    path2D.lineTo(item.x, item.y);
  }
  path2D.closePath();
  for (const item2 of value) {
    path2D.moveTo(item2.x + item2.r, item2.y);
    path2D.arc(item2.x, item2.y, item2.r, 0, Math.PI * 2);
  }
  for (const item3 of [value[0], value[count - 1]]) {
    path2D.moveTo(item3.x + item3.r, y - item3.r);
    path2D.arc(item3.x, y - item3.r, item3.r, 0, Math.PI * 2);
  }
  return path2D;
}
function paintClouds(ctx, x, y, width, height, colors, seed) {
  ctx.save();
  colors.forEach((fillStyle, index) => {
    const value = 1 - index * .3;
    const value2 = cloudSilhouette(x + width * .03 * index * (index % 2 ? 1 : -1), y, width * (1 - index * .045), height * value * value + height * .05, `${seed}${index}`);
    ctx.fillStyle = fillStyle;
    ctx.fill(value2);
    if (index === 0) {
      ctx.clip(value2);
    }
  });
  ctx.restore();
}
const mauveClouds = ["#57487c", "#6c5280", "#94606f"];
const violetClouds = ["#4c4070", "#5d4a75", "#7e5568"];
const jadeClouds = ["#2c5f5c", "#35736a", "#47897b"];
function paintRooftop(ctx) {
  const random = new SeededRandom("floor");
  const value = 1243;
  const value2 = 703;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-1600, -1e3, 3200, 2e3);
  ctx.rect(-value, -value2, 2 * value, 2 * value2);
  ctx.clip("evenodd");
  for (const [item, item2, item3, item4, item5] of [[58, 62, 92, 112, "#266a62"], [20, 46, 70, 86, "#5a4a78"]]) {
    ctx.fillStyle = item5;
    ctx.beginPath();
    const apply = (first, second) => {
      const value3 = random.range(item2, item3);
      ctx.moveTo(first + value3, second);
      ctx.arc(first, second, value3, 0, 7);
    };
    const rounded = Math.round(2 * (value + item) / item4);
    const rounded2 = Math.round(2 * (value2 + item) / item4);
    for (let index = 0; index <= rounded; index++) {
      for (const item6 of [-1, 1]) {
        apply(-value - item + index / rounded * 2 * (value + item), item6 * (value2 + item));
      }
    }
    for (let index2 = 1; index2 < rounded2; index2++) {
      for (const item7 of [-1, 1]) {
        apply(item7 * (value + item), -value2 - item + index2 / rounded2 * 2 * (value2 + item));
      }
    }
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(-value, -value2, 2 * value, 2 * value2);
  ctx.rect(-1240, -220, 540, 440);
  ctx.rect(700, -220, 540, 440);
  ctx.clip("evenodd");
  paintClouds(ctx, 930, -250, 900, 330, violetClouds, "a");
  paintClouds(ctx, 330, -330, 560, 210, mauveClouds, "b");
  paintClouds(ctx, 470, 420, 760, 400, jadeClouds, "c");
  paintClouds(ctx, 1010, 640, 820, 330, mauveClouds, "d");
  paintClouds(ctx, -880, -300, 840, 300, jadeClouds, "e");
  paintClouds(ctx, -330, -400, 520, 190, violetClouds, "f");
  paintClouds(ctx, -480, 330, 720, 380, mauveClouds, "g");
  paintClouds(ctx, -1e3, 640, 860, 340, violetClouds, "h");
  ctx.restore();
  for (const item8 of [-1, 1]) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(item8 > 0 ? 703 : -1240, -217, 537, 434);
    ctx.clip();
    paintClouds(ctx, item8 * 1010, 217, 620, 250, ["#2f8672", "#419a80"], `k${item8}`);
    paintClouds(ctx, item8 * 820, -90, 330, 110, ["#2c806e"], `l${item8}`);
    ctx.restore();
  }
  ctx.fillStyle = "#2c2358";
  ctx.beginPath();
  ctx.arc(0, 0, 168, 0, 7);
  ctx.fill();
  ctx.save();
  ctx.clip();
  paintHalftone(ctx, -170, -20, 340, 190, "#5a3a78", 17, 0, .9);
  ctx.restore();
  paintClouds(ctx, 0, 78, 262, 176, ["#a79ad6", "#c3b2dd", "#e0a9b8"], "nine3");
  environmentPaintText(ctx, "9", 2, 6, 74, 104, {
    color: "#2c2358"
  });
}
const roofSigns = [{
  bg: "#1d1740",
  clouds: ["#2a2158", "#352a6a"],
  text: "THIN AIR",
  ink: "#8b7fc4"
}, {
  bg: "#123a45",
  clouds: ["#184d58", "#1f6069"],
  text: "ROOF RATS",
  ink: "#6fc0b4"
}, {
  bg: "#2a1a45",
  clouds: ["#3c2358", "#53305f"],
  text: "NINE CLOUDS",
  ink: "#c08aa8"
}, {
  bg: "#1d1740",
  clouds: ["#2a2158", "#352a6a"],
  text: "LOSERS TAKE THE STAIRS",
  ink: "#8b7fc4"
}, {
  bg: "#123a45",
  clouds: ["#184d58", "#1f6069"],
  text: "ELEVATOR IS BROKEN",
  ink: "#6fc0b4"
}];
function paintRoofSign(ctx, width, height, index) {
  const sign = roofSigns[index % roofSigns.length];
  const random = new SeededRandom(`side${index}`);
  ctx.fillStyle = sign.bg;
  ctx.fillRect(0, 0, width, height);
  paintClouds(ctx, width * .2, height, width * .42, height * .78, sign.clouds, `s${index}`);
  paintClouds(ctx, width * .83, height, width * .36, height * .62, sign.clouds, `t${index}`);
  environmentPaintText(ctx, sign.text, width * .5, height * .56, width * .56, height * .36, {
    color: sign.ink,
    width: "expanded"
  });
  ctx.fillStyle = sign.ink;
  ctx.globalAlpha = .7;
  ctx.fillRect(0, 3, width, 3);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#0d0a1c";
  ctx.fillRect(0, 0, 2, height);
  ctx.fillRect(width - 2, 0, 2, height);
  ctx.fillRect(width / 2 - 1, 0, 1.6, height);
  distressPaint(ctx, width, height, .12, random);
}
function paintCloudCard(ctx, reverse) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(-92, -55, 184, 110);
  ctx.clip();
  ctx.globalAlpha = .9;
  paintClouds(ctx, 0, 55, 172, 98, ["#cfc3ee", "#e2d8f4", "#ffc9bf"], `board${reverse}`);
  ctx.restore();
}
function paintRadioAd(ctx, width, height) {
  const random = new SeededRandom("station");
  ctx.fillStyle = "#1f1845";
  ctx.fillRect(0, 0, width, height);
  paintClouds(ctx, width * .16, height, width * .34, height * .86, ["#2b2259", "#3a2d6c"], "w0");
  paintClouds(ctx, width * .86, height, width * .3, height * .66, ["#1b4653", "#235a63"], "w1");
  environmentPaintText(ctx, "CLOUD REPORT", width * .5, height * .42, width * .88, height * .5, {
    color: "#c9a0a8",
    stretch: true,
    shadow: {
      color: "#5c2550",
      x: 3,
      y: 3
    }
  });
  environmentPaintText(ctx, "NIGHTLY   ELEVEN LISTENERS", width * .5, height * .84, width * .6, height * .11, {
    color: "#a08ac0",
    width: "expanded"
  });
  distressPaint(ctx, width, height, .16, random);
}
function paintGardenSign(ctx, width, height, index) {
  const random = new SeededRandom(`green${index}`);
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "#f2c879");
  gradient.addColorStop(.55, "#b98a56");
  gradient.addColorStop(1, "#4a3a4a");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  for (let index2 = 0; index2 < 9; index2++) {
    const value = (index2 + .5) / 9 * width + random.range(-6, 6);
    const value2 = height * random.range(.12, .42);
    ctx.strokeStyle = "#1f3a34";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(value, height);
    ctx.lineTo(value + random.range(-5, 5), value2);
    ctx.stroke();
    for (let index3 = value2; index3 < height; index3 += 7) {
      ctx.fillStyle = random.pick(["#1f4a3c", "#2a5a40", "#183c38"]);
      ctx.beginPath();
      ctx.ellipse(value + random.range(-12, 12), index3, random.range(7, 13), random.range(4, 7), random.range(-.7, .7), 0, 7);
      ctx.fill();
    }
    for (let index4 = 0; index4 < 3; index4++) {
      ctx.fillStyle = random.pick(["#d8432f", "#e8743a", "#c9b040"]);
      ctx.beginPath();
      ctx.arc(value + random.range(-11, 11), random.range(value2 + 10, height * .9), 3.4, 0, 7);
      ctx.fill();
    }
  }
  ctx.fillStyle = "#5b4f7c";
  for (let index5 = 0; index5 <= 3; index5++) {
    ctx.fillRect(index5 / 3 * width - 2, 0, 4, height);
  }
  ctx.fillRect(0, height * .5 - 1.5, width, 3);
  ctx.fillRect(0, 0, width, 4);
}
function paintElevator(ctx, width, height) {
  ctx.fillStyle = "#e8c15a";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#231a3c";
  ctx.fillRect(5, 5, width - 10, height * .5);
  environmentPaintText(ctx, "ELEVATOR", width / 2, height * .17, width * .8, height * .17, {
    color: "#e8c15a",
    stretch: true
  });
  environmentPaintText(ctx, "IS BROKEN", width / 2, height * .38, width * .8, height * .17, {
    color: "#e8c15a",
    stretch: true
  });
  environmentPaintText(ctx, "SO IS YOUR JUMPER", width / 2, height * .74, width * .84, height * .2, {
    color: "#231a3c",
    stretch: true
  });
  distressPaint(ctx, width, height, .2, new SeededRandom("lift"));
}
function paintTank(ctx, width, height) {
  const random = new SeededRandom("tank");
  paintClouds(ctx, width * .5, height * .6, width * .72, height * .56, ["#e9dcea", "#cdb6dc", "#f39a8c"], "tk");
  ctx.fillStyle = "#e9dcea";
  for (let index = 0; index < 10; index++) {
    const value = width * (.24 + index * .058);
    const value2 = height * (.67 + index % 3 * .08);
    ctx.beginPath();
    ctx.moveTo(value, value2);
    ctx.lineTo(value + 5, value2 + 14);
    ctx.arc(value, value2 + 15, 5, 0, Math.PI);
    ctx.lineTo(value, value2);
    ctx.fill();
  }
  paintTag(ctx, "ledge", width * .8, height * .9, width * .2, height * .14, "#e9dcea", random);
  distressPaint(ctx, width, height, .3, random);
}
const roofPalette = {
  violet: "#7b41f0",
  mint: "#2edcb6",
  pink: "#ff5f9e",
  coral: "#ff7a5c",
  amber: "#ffb765",
  cream: "#f7ecdc",
  cloud: "#f5f1ff",
  brass: "#e2a94a",
  steel: "#5d5578",
  steelDark: "#2b2442"
};
const linearRoofColor = (color, intensity = 1) => {
  const tint = newColor(color).multiplyScalar(intensity);
  return `vec3( ${tint.r.toFixed(5)}, ${tint.g.toFixed(5)}, ${tint.b.toFixed(5)} )`;
};
const sunsetStops = [[0, "#ffab80"], [.05, "#f57a70"], [.13, "#b04a86"], [.26, "#643290"], [.46, "#2c2374"], [1, "#110f3d"]];
const sunsetHaze = {
  color: "#ff7a3c",
  amount: .55,
  height: .17,
  spread: 5
};
const rooftopSky = {
  zenith: "#19154f",
  mid: "#9a3890",
  horizon: sunsetStops[0][1],
  midAt: .16,
  nadir: "#3a1c46",
  survives: .1,
  glow: {
    ...sunsetHaze,
    dir: [0, 0, -1]
  }
};
const duskGLSL = `
  vec3 dusk( vec3 r ) {
    float e = max( asin( clamp( r.y, -1.0, 1.0 ) ) * 0.6366, 0.0 ); vec3 c = ${linearRoofColor(sunsetStops[0][1])};
    ${sunsetStops.slice(1).map(([item, item2], index) => `c = mix( c, ${linearRoofColor(item2)}, smoothstep( ${sunsetStops[index][0].toFixed(3)}, ${item.toFixed(3)}, e ) );`).join(`
    `)}
    float toward = pow( clamp( 0.5 - 0.5 * r.z / max( length( r.xz ), 1e-3 ), 0.0, 1.0 ), ${sunsetHaze.spread.toFixed(1)} );
    return c + ${linearRoofColor(sunsetHaze.color, sunsetHaze.amount)} * exp( -e * ${(5 / sunsetHaze.height).toFixed(2)} ) * toward;
  }`;
const aerialTip = [-7.5, 72, -340];
const nightBlue = linearRoofColor("#2a4aa0", .075);
const powerCutGLSL = `
  uniform float uDark;
  float cut( float delay ) { return smoothstep( delay, delay + 0.045, uDark * 1.05 ); }
  // 1 = power, with a stutter where it is just failing.
  float power( float gone, float seed ) { return ( 1.0 - gone ) * ( 1.0 - gone * ( 1.0 - gone ) * 4.0 * step( 0.45, kHash( vec2( floor( uTime * 11.0 ), seed * 91.0 ) ) ) ); }`;
const mascotAnchor = [7.2, 3.2, -23];
const cloudLobes = [[0, .05, .2, 1.75], [-2, -.5, 0, 1.22], [2, -.55, 0, 1.26], [-1, -.8, .3, 1.18], [1.05, -.85, .25, 1.2], [-1.25, .95, -.1, 1.2], [.3, 1.45, -.1, 1.32], [1.5, .75, -.1, 1.12], [-2.75, -.72, 0, .78]];
const mascotMaterials = {
  face: 0,
  plain: 1,
  ball: 2
};
class MascotGeometry {
  pos = [];
  nor = [];
  col = [];
  aux = [];
  idx = [];
  sew(value, value2, callback, callback2, value3, value4) {
    const ratio = this.pos.length / 3;
    const color = newColor(value3);
    const vector3 = new Vector3();
    const vector32 = new Vector3();
    const vector33 = new Vector3();
    const vector34 = new Vector3();
    for (let index = 0; index <= value2; index++) {
      for (let index2 = 0; index2 <= value; index2++) {
        vector34.add(vector33.fromArray(callback(index2, index)));
      }
    }
    vector34.divideScalar((value + 1) * (value2 + 1));
    for (let index3 = 0; index3 <= value2; index3++) {
      for (let index4 = 0; index4 <= value; index4++) {
        const value5 = callback(index4, index3);
        vector3.fromArray(callback((index4 + 1) % value, index3)).sub(vector33.fromArray(callback((index4 + value - 1) % value, index3)));
        vector32.fromArray(callback(index4, Math.min(value2, index3 + 1))).sub(vector33.fromArray(callback(index4, Math.max(0, index3 - 1))));
        vector33.crossVectors(vector32, vector3);
        if (vector33.lengthSq() < 1e-10) {
          const value6 = index3 === 0 ? 1 : value2 - 1;
          vector33.fromArray(value5).sub(vector3.fromArray(callback(index4, value6)).add(vector32.fromArray(callback((index4 + (value >> 1)) % value, value6))).multiplyScalar(.5));
          if (vector33.lengthSq() < 1e-10) {
            vector33.fromArray(value5).sub(vector34);
          }
        }
        vector33.normalize();
        this.pos.push(...value5);
        this.nor.push(vector33.x, vector33.y, vector33.z);
        this.col.push(color.r, color.g, color.b);
        this.aux.push(value4, callback2(index4, index3));
      }
    }
    for (let index5 = 0; index5 < value2; index5++) {
      for (let index6 = 0; index6 < value; index6++) {
        const value7 = ratio + index5 * (value + 1) + index6;
        this.idx.push(value7, value7 + value + 1, value7 + 1, value7 + 1, value7 + value + 1, value7 + value + 2);
      }
    }
  }
  blob(value, value2, value3, value4, value5, value6 = mascotMaterials.plain, value7 = -1 / 0, value8 = 1) {
    const items = [];
    const items2 = [];
    for (let index = 0; index <= value5; index++) {
      for (let index2 = 0; index2 <= value4; index2++) {
        const value9 = index2 / value4 * 2 - 1;
        const value10 = Math.PI * (.62 * value9 + .38 * value9 * value9 * value9);
        const value11 = index / value5 * Math.PI;
        const items3 = [Math.sin(value11) * Math.sin(value10), Math.cos(value11), Math.sin(value11) * Math.cos(value10)];
        let result = 0;
        let result2 = 0;
        let result3 = 0;
        for (const [item, item2, item3, item4] of value2) {
          const value12 = items3[0] * item + items3[1] * item2 + items3[2] * item3;
          const value13 = value12 * value12 - item * item - item2 * item2 - item3 * item3 + item4 * item4;
          const value14 = value13 > 0 ? value12 + Math.sqrt(value13) : 0;
          if (!(value14 <= 0)) {
            result += Math.exp(8 * value14);
            if (value14 > result2) {
              result3 = result2;
              result2 = value14;
            } else {
              result3 = Math.max(result3, value14);
            }
          }
        }
        const ratio = Math.log(Math.max(result, 1)) / 8;
        let result4 = items3[1] * ratio;
        if (result4 < value7) {
          result4 = value7 - (1 - Math.exp((result4 - value7) * 1.6)) * .34;
        }
        items.push([value[0] + items3[0] * ratio, value[1] + result4, value[2] + items3[2] * ratio]);
        items2.push(value8 * Math.max(0, 1 - (result2 - result3) / .3));
      }
    }
    this.sew(value4, value5, (first, second) => items[second * (value4 + 1) + first], (first, second) => items2[second * (value4 + 1) + first], value3, value6);
  }
  limb(value, value2, value3, value4, value5 = 12, value6 = 26, value7 = false) {
    const values = smoothPath(value, value6);
    const items = [];
    const items2 = [];
    const vector3 = new Vector3();
    const vector32 = new Vector3();
    const vector33 = new Vector3();
    for (let index = 0; index <= value6; index++) {
      const value8 = values[Math.min(index, values.length - 1)];
      const value9 = values[Math.max(0, index - 1)];
      const value10 = values[Math.min(values.length - 1, index + 1)];
      vector3.set(value10[0] - value9[0], value10[1] - value9[1], value10[2] - value9[2]).normalize();
      vector32.crossVectors(vector3, vector33.set(.1, 0, 1)).normalize();
      vector33.crossVectors(vector3, vector32);
      const ratio = index / value6;
      const value11 = Math.abs(2 * ratio - 1);
      const value12 = 1 - Math.abs(Math.sin(ratio * Math.PI * value3));
      const value13 = value2 * (1 - .3 * value12 * value12) * Math.sqrt(Math.max(0, 1 - value11 ** 12));
      for (let index2 = 0; index2 <= value5; index2++) {
        const value14 = index2 / value5 * Math.PI * 2;
        items.push([value8[0] + (vector32.x * Math.cos(value14) + vector33.x * Math.sin(value14)) * value13, value8[1] + (vector32.y * Math.cos(value14) + vector33.y * Math.sin(value14)) * value13, value8[2] + (vector32.z * Math.cos(value14) + vector33.z * Math.sin(value14)) * value13]);
        items2.push(value7 && ratio > .5 ? 0 : value12 ** 3);
      }
    }
    this.sew(value5, value6, (first, second) => items[second * (value5 + 1) + first], (first, second) => items2[second * (value5 + 1) + first], value4, mascotMaterials.plain);
  }
  sole(value, value2, value3, value4, value5) {
    const values = [[0, 1], [.92, 1], [1, .7], [1.03, 0], [1, -.7], [.92, -1], [0, -1]];
    this.sew(24, values.length - 1, (first, second) => {
      const value6 = first / 24 * Math.PI * 2;
      const [value7, value8] = values[second];
      return [value[0] + Math.sin(value6) * value2 * value7 * (1 + .12 * Math.cos(value6)), value[1] + value8 * value4, value[2] + Math.cos(value6) * value3 * value7];
    }, () => 0, value5, mascotMaterials.plain);
  }
  done() {
    const bufferGeometry = new BufferGeometry();
    bufferGeometry.setAttribute("position", new Float32BufferAttribute(this.pos, 3));
    bufferGeometry.setAttribute("normal", new Float32BufferAttribute(this.nor, 3));
    bufferGeometry.setAttribute("color", new Float32BufferAttribute(this.col, 3));
    bufferGeometry.setAttribute("aAux", new Float32BufferAttribute(this.aux, 2));
    bufferGeometry.setIndex(this.idx);
    return bufferGeometry;
  }
}
function addMascotLimbs(mesh, at, side, color) {
  const apply = (value, value2, value3, value4, value5, value6 = 0) => mesh.limb([[at[0] + value * side, at[1] + value2, at[2] + value6 * .4], [at[0] + (value + value3) / 2 * side, at[1] + (value2 + value4) / 2, at[2] + value6 * .8], [at[0] + value3 * side, at[1] + value4, at[2] + value6]], value5, 1, roofPalette.cloud, 12, 12, true);
  mesh.blob(at, color ? [[0, 0, 0, .42], [-.16 * side, .16, .22, .2], [.16 * side, .16, .22, .2]] : [[0, 0, 0, .42], [0, .12, 0, .36]], roofPalette.cloud, 26, 18, mascotMaterials.plain, -1 / 0, 0);
  if (color) {
    apply(0, .1, 0, .8, .17);
  } else {
    apply(-.12, .2, -.3, .78, .17);
    apply(.02, .24, .02, .9, .17);
    apply(.14, .2, .36, .74, .17);
  }
  apply(-.24, -.1, -.62, .2, .16, .12);
}
const mascotShader = `
  precision highp float;
  varying vec3 vP, vW, vN, vC; varying vec2 vAux; flat varying mat3 vR;
  uniform float uTime, uLightsOut, uBeat; uniform vec3 uLightsColor; uniform vec4 uFace; uniform vec2 uLook;
  #define saturate( x ) clamp( x, 0.0, 1.0 )
  ${latticeNoiseGLSL}
  float oval( vec2 p, vec2 r ) { return ( length( p / r ) - 1.0 ) * min( r.x, r.y ); }
  const vec4 PUFF[ ${cloudLobes.length} ] = vec4[ ${cloudLobes.length} ]( ${cloudLobes.map(items => `vec4( ${items.map(item => item.toFixed(3)).join(", ")} )`).join(", ")} );
  // Round and full between the seams, however coarse the mesh is.
  vec3 puffs( vec3 p, out float fold ) {
    float a = 9.0, b = 9.0; vec3 n = vec3( 0.0 );
    for ( int i = 0; i < ${cloudLobes.length}; i++ ) { vec3 d = p - PUFF[ i ].xyz; float l = length( d ), s = l - PUFF[ i ].w; n += d / l * exp( -s * 9.0 ); if ( s < a ) { b = a; a = s; } else b = min( b, s ); }
    fold = exp( ( a - b ) * 10.0 ); return normalize( n );
  }
  float bar( vec2 p, vec2 a, vec2 b, float r ) { vec2 d = b - a; return length( p - a - d * saturate( dot( p - a, d ) / dot( d, d ) ) ) - r; }
  void main() {
    vec3 N = normalize( vN ), V = normalize( cameraPosition - vW ), alb = vC, own = vec3( 0.0 ); vec2 p = vP.xy; float px = max( length( fwidth( p ) ) * 0.7, 1e-4 ), fold = vAux.y, lamp = 1.0, gloss = 0.3;
    #define IN( d ) smoothstep( px, -px, d )
    const vec3 INK = ${linearRoofColor("#241548")};
    if ( vAux.x < 0.5 ) {
      N = normalize( mix( vR * puffs( vP, fold ), N, smoothstep( -1.0, -1.34, p.y ) ) );
      // Sweatband with its number.
      float h = p.y - 1.07 + 0.05 * p.x * p.x, band = IN( abs( h ) - 0.23 );
      alb = mix( alb, ${linearRoofColor("#17a393")}, band ); alb = mix( alb, vec3( 0.93 ), IN( abs( abs( h ) - 0.15 ) - 0.026 ) );
      vec2 n = p - vec2( 0.0, 1.07 ); float plate = IN( oval( n, vec2( 0.31, 0.29 ) ) ), nine = min( abs( length( n - vec2( 0.0, 0.055 ) ) - 0.082 ) - 0.032, bar( n, vec2( 0.082, 0.05 ), vec2( 0.0, -0.17 ), 0.034 ) );
      if ( vP.z > 0.4 ) { alb = mix( alb, ${linearRoofColor(roofPalette.pink)}, plate ); alb = mix( alb, vec3( 0.97 ), IN( nine ) ); }
      lamp *= 1.0 - 0.5 * band;
      if ( vP.z > 0.4 && p.y < 1.0 ) {
        vec2 q = p - vec2( 0.02, 0.0 ); float s = sign( q.x ); vec2 e = vec2( abs( q.x ) - 0.53, q.y - 0.26 );
        alb = mix( alb, ${linearRoofColor("#ff7fa8")}, 0.75 * smoothstep( 1.0, 0.35, length( ( e - vec2( 0.42, -0.66 ) ) / vec2( 0.34, 0.22 ) ) ) );
        // Eyes: white, pupil on the ball, heavy lids.
        const vec2 R = vec2( 0.37, 0.47 ); float eye = oval( e, R ), rim = IN( eye - 0.05 ), inside = IN( eye );
        alb = mix( alb, INK, rim ); alb = mix( alb, vec3( 0.98 ), inside );
        vec2 k = vec2( q.x - s * 0.53, e.y ) - uLook; float pupil = oval( k, vec2( 0.2, 0.27 ) * uFace.w ), shine = min( oval( k - vec2( -0.07, 0.12 ), vec2( 0.07, 0.085 ) ), oval( k - vec2( 0.08, -0.11 ), vec2( 0.035 ) ) );
        float blackk = inside * IN( pupil ); alb = mix( alb, INK, blackk ); alb = mix( alb, vec3( 1.0 ), inside * IN( shine ) );
        float lid = e.y - mix( 0.52, -0.5, uFace.x ) - 0.22 * e.x * ( 1.0 - uFace.y ), shut = inside * IN( -lid );
        alb = mix( alb, ${linearRoofColor("#b7a2ee")}, shut ); alb = mix( alb, INK, inside * IN( abs( lid ) - 0.035 ) );
        // Brows.
        vec2 b = e - vec2( 0.0, 0.66 + 0.1 * uFace.y - 0.1 * uFace.x ); float brow = bar( b, vec2( -0.25, mix( -0.05, 0.05, uFace.y ) ), vec2( 0.2, mix( 0.07, 0.0, uFace.y ) ), 0.06 ); alb = mix( alb, INK, IN( brow ) );
        // Half a smile, or all of it.
        vec2 m = q - vec2( 0.06, -0.5 ); float open = uFace.z, bow = m.y + 0.09 - 0.42 * m.x * m.x - 0.16 * m.x, smile = max( abs( bow ) / sqrt( 1.0 + pow( 0.84 * m.x + 0.16, 2.0 ) ) - 0.04, abs( m.x ) - 0.44 );
        smile = min( smile, bar( m, vec2( 0.43, 0.0 ), vec2( 0.5, 0.12 ), 0.04 ) );
        float hole = oval( m + vec2( 0.0, 0.16 * open ), vec2( mix( 0.3, 0.4, open ), 0.36 * open + 1e-3 ) );
        float shout = IN( hole ) * step( 0.06, open ); alb = mix( alb, INK, max( IN( smile ) * ( 1.0 - smoothstep( 0.05, 0.3, open ) ), max( shout, IN( hole - 0.05 ) * step( 0.06, open ) ) ) );
        alb = mix( alb, ${linearRoofColor("#ff5f7e")}, IN( oval( m + vec2( 0.0, 0.42 * open ), vec2( 0.26, 0.2 * open + 1e-3 ) ) ) * shout ); alb = mix( alb, vec3( 0.98 ), shout * IN( -( m.y - 0.1 * open ) ) * step( 0.2, open ) );
        float drawn = max( rim, max( IN( smile ), IN( hole - 0.05 ) * step( 0.06, open ) ) ); lamp *= 1.0 - drawn * 0.96; fold *= 1.0 - drawn;
        // The eyes stay on when everything else is off.
        own = vec3( 0.95, 0.97, 1.0 ) * inside * ( 1.0 - blackk ) * ( 1.0 - shut );
      }
    } else if ( vAux.x > 1.5 ) {
      vec3 n = normalize( vP ); float w = 0.045, f = length( fwidth( n ) ) * 0.6 + 1e-4, d = min( min( abs( n.y ), abs( n.x ) ), abs( abs( n.z ) - 0.62 - 0.12 * n.x * n.x ) );
      float seam = smoothstep( w + f, w - f, d ); alb = mix( alb, vec3( 0.95, 0.9, 0.86 ), seam ); lamp = 0.8 + seam; gloss = 0.5;
    }
    // Dusk: soft white from the court side, violet from above, city red from below, and the sunset around the edges.
    const vec3 L = vec3( -0.395, 0.79, 0.47 ); float face = saturate( dot( N, V ) ), up = N.y * 0.5 + 0.5;
    vec3 lit = ${linearRoofColor("#ff6a5c", .62)} * pow( 1.0 - up, 1.3 ) + ${linearRoofColor("#7a70f0", .42)} * up + ${linearRoofColor("#fff0e2", .66)} * smoothstep( -0.1, 0.95, dot( N, L ) );
    vec3 col = alb * lit * mix( vec3( 1.0 ), ${linearRoofColor("#a878b8")}, fold ) + ${linearRoofColor("#ff9a7c", .8)} * pow( 1.0 - face, 3.0 ) * smoothstep( 0.9, -0.4, N.z );
    col += vec3( 1.0, 0.95, 0.92 ) * gloss * smoothstep( 0.86, 1.0, dot( N, normalize( L + V ) ) );
    // A few bulbs inside, always.
    col += alb * ${linearRoofColor("#ffc890", .16)} * lamp * face;
    // Lantern: hottest where one looks straight in, dark along the seams.
    float soft = pow( face, 1.7 ) * ( 1.0 - 0.7 * fold );
    vec3 lantern = mix( uLightsColor, vec3( 1.0 ), 0.12 + 0.62 * soft ) * ( 0.08 + 1.7 * soft ) * lamp * ( 1.0 + 0.25 * uBeat ) * ( 0.3 + 0.7 * alb );
    gl_FragColor = vec4( mix( col, col * 0.05 + lantern + own * 2.2, uLightsOut ), 1.0 );
  }`;
const tetherAnchors = [{
  from: [1.9, 1.1, -12.45],
  to: [-1.7, -1.55, .7],
  sag: .5,
  flags: true
}, {
  from: [12.2, 1.1, -12.45],
  to: [1.8, -1.6, .7],
  sag: .5,
  flags: true
}, {
  from: [-3, -30, -34],
  to: [-1.4, -1.5, -.8],
  sag: 1.4
}, {
  from: [19, -26, -38],
  to: [1.5, -1.5, -.8],
  sag: 1.4
}];
function addTethers(court, uniforms) {
  const items = [];
  const items2 = [];
  const items3 = [];
  const items4 = [];
  const items5 = [];
  let result = 0;
  const apply = (value3, value4, value5, value6, color) => {
    items.push(...value3.from, value3.sag);
    items2.push(...value3.to);
    items3.push(value4, value5, value6);
    items4.push(color.r, color.g, color.b);
    result++;
  };
  const value = newColor("#cfc3e6");
  for (const tetherAnchor of tetherAnchors) {
    for (let index = 0; index <= 14; index++) {
      apply(tetherAnchor, index / 14, -1, 0, value);
      apply(tetherAnchor, index / 14, 1, 0, value);
      if (index) {
        items5.push(result - 4, result - 3, result - 2, result - 2, result - 3, result - 1);
      }
    }
    if (tetherAnchor.flags) {
      for (let index2 = 1; index2 < 12; index2++) {
        const ratio = index2 / 12.5;
        const value2 = newColor([roofPalette.pink, roofPalette.amber, roofPalette.mint, roofPalette.cloud][index2 % 4]);
        apply(tetherAnchor, ratio - .022, 0, 0, value2);
        apply(tetherAnchor, ratio + .022, 0, 0, value2);
        apply(tetherAnchor, ratio, 0, .62, value2);
        items5.push(result - 3, result - 2, result - 1);
      }
    }
  }
  const bufferGeometry = new BufferGeometry();
  bufferGeometry.setAttribute("position", new Float32BufferAttribute(items2, 3));
  bufferGeometry.setAttribute("aFrom", new Float32BufferAttribute(items, 4));
  bufferGeometry.setAttribute("aT", new Float32BufferAttribute(items3, 3));
  bufferGeometry.setAttribute("color", new Float32BufferAttribute(items4, 3));
  bufferGeometry.setIndex(items5);
  const mesh = new Mesh(bufferGeometry, court.own(new ShaderMaterial({
    name: "tethers",
    side: DoubleSide,
    fog: false,
    toneMapped: false,
    uniforms: {
      uBody: uniforms,
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut
    },
    vertexShader: `
      attribute vec4 aFrom; attribute vec3 aT, color; uniform mat4 uBody; uniform float uTime; varying vec3 vC;
      vec3 at( float t ) { return mix( aFrom.xyz, ( uBody * vec4( position, 1.0 ) ).xyz, t ) - vec3( 0.0, aFrom.w * 4.0 * t * ( 1.0 - t ), 0.0 ); }
      void main() {
        vec3 p = at( aT.x ), d = at( aT.x + 0.01 ) - p, s = normalize( cross( d, cameraPosition - p ) );
        // Never thinner than a pixel and a half.
        p += s * aT.y * max( 0.018, distance( p, cameraPosition ) * 0.00065 );
        float w = sin( uTime * 3.1 + aT.x * 31.0 + aFrom.x ); p += vec3( 0.16 * w, -1.0 + 0.1 * w, 0.25 + 0.14 * sin( uTime * 2.3 + aT.x * 17.0 ) ) * aT.z; vC = color * ( 0.62 + 0.18 * w * step( 0.01, aT.z ) );
        gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
      }`,
    fragmentShader: "precision highp float; varying vec3 vC; uniform float uLightsOut; void main() { gl_FragColor = vec4( vC * mix( 0.62, 0.05, uLightsOut ), 1.0 ); }"
  })));
  mesh.name = "tethers";
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  return mesh;
}
class MascotSpring {
  constructor(frequency, damping) {
    this.hz = frequency;
    this.damp = damping;
  }
  x = 0;
  v = 0;
  step(dt, target = 0) {
    const omega = this.hz * Math.PI * 2;
    const steps = Math.max(1, Math.ceil(dt * omega * 2));
    for (let index = 0; index < steps; index++) {
      this.v += ((target - this.x) * omega * omega - 2 * this.damp * omega * this.v) * (dt / steps);
      this.x += this.v * (dt / steps);
    }
    return this.x;
  }
}
function addCloudMascot(court) {
  const mascotGeometry = new MascotGeometry();
  mascotGeometry.blob([0, 0, 0], cloudLobes, roofPalette.cloud, 92, 60, mascotMaterials.face, -1.3);
  mascotGeometry.limb([[2.5, -.1, .5], [3.35, .25, .75], [3.85, 1, .8], [3.85, 1.75, .8]], .33, 3, roofPalette.cloud);
  addMascotLimbs(mascotGeometry, [3.87, 2, .8], 1, true);
  mascotGeometry.limb([[-2.7, -.2, .5], [-3.5, -.15, .8], [-4.05, .35, .95]], .32, 3, roofPalette.cloud);
  addMascotLimbs(mascotGeometry, [-4.2, .6, .98], -1, false);
  const mascotGeometry2 = new MascotGeometry();
  mascotGeometry2.limb([[0, .25, 0], [.02, -.5, .16], [0, -1.35, .02]], .29, 4, roofPalette.cloud);
  mascotGeometry2.blob([0, -1.62, .1], [[0, 0, 0, .38], [0, -.06, .5, .36], [0, -.02, -.24, .36], [0, .36, -.12, .33]], roofPalette.pink, 32, 22);
  mascotGeometry2.sole([0, -1.97, .22], .42, .78, .09, "#f4efe6");
  for (const [item, item2] of [[-1.3, .34], [-1.38, .5], [-1.47, .64]]) {
    mascotGeometry2.limb([[-.2, item - .05, item2], [0, item + .03, item2 + .03], [.2, item - .05, item2]], .045, 1, "#f4efe6", 6, 8);
  }
  const mascotGeometry3 = new MascotGeometry();
  mascotGeometry3.blob([0, 0, 0], [[0, 0, 0, .66]], roofPalette.pink, 36, 24, mascotMaterials.ball);
  const uFace = {
    value: new Vector4(.42, 0, 0, 1)
  };
  const uLook = {
    value: new Vector2()
  };
  const value = court.own(new ShaderMaterial({
    name: "mascot",
    fog: false,
    toneMapped: false,
    uniforms: {
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uBeat: sharedSceneUniforms.uBeat,
      uFace,
      uLook
    },
    vertexShader: "attribute vec3 color; attribute vec2 aAux; varying vec3 vP, vW, vN, vC; varying vec2 vAux; flat varying mat3 vR; void main() { vP = position; vC = color; vAux = aAux; vR = mat3( modelMatrix ); vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; vN = mat3( modelMatrix ) * normal; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: mascotShader
  }));
  const group = new Group();
  group.name = "mascot";
  const mesh = new Mesh(mascotGeometry.done(), value);
  const items = [-1, 1].map(item3 => {
    const mesh3 = new Mesh(mascotGeometry2.done(), value);
    mesh3.position.set(item3 * .85, -1.5, .55);
    mesh3.rotation.y = item3 * .22;
    return mesh3;
  });
  const mesh2 = new Mesh(mascotGeometry3.done(), value);
  mesh2.position.set(3.92, 3.42, .8);
  group.add(mesh, ...items, mesh2);
  court.add(group, {
    reflect: false
  });
  const entry = {
    value: group.matrixWorld
  };
  court.add(addTethers(court, entry), {
    reflect: false
  });
  const mascotSpring = new MascotSpring(.62, .34);
  const mascotSpring2 = new MascotSpring(.42, .16);
  const mascotSpring3 = new MascotSpring(1.5, .22);
  const vector2 = new Vector2();
  let result = .42;
  let result2 = 0;
  let result3 = 0;
  let result4 = 0;
  let result5 = 2.4;
  let result6 = 0;
  let result7 = 0;
  let result8 = 0;
  let result9 = 0;
  const apply = (x, y, z, w) => x + (y - x) * (1 - Math.exp(-z * w));
  return {
    cheer(value2) {
      mascotSpring.v += 5.2 * value2;
      mascotSpring3.v += 2.2 * value2;
      result7 = Math.max(result7, .7 + 1.3 * value2);
    },
    wince() {
      result6 = .55;
      mascotSpring3.v -= 1.6;
      mascotSpring.v -= 1.2;
    },
    dizzy() {
      mascotSpring2.v += 2.6;
      result7 = Math.max(result7, .9);
    },
    party(value2) {
      result8 = value2;
    },
    update(value2) {
      const time = value2.time;
      const dt = value2.dt;
      result6 -= dt;
      result7 -= dt;
      result8 -= dt;
      result9 -= dt;
      if (result8 > 0 && result9 < 0) {
        result9 = .85;
        mascotSpring.v += 4.2;
        mascotSpring3.v += 1.8;
        mascotSpring2.v += (Math.floor(time * 1.2) % 2 ? 1 : -1) * 1.1;
        result7 = 1;
      }
      mascotSpring.step(dt);
      mascotSpring2.step(dt);
      mascotSpring3.step(dt);
      const maxValue = Math.max(-.16, Math.min(.16, mascotSpring3.x * .5));
      group.position.set(mascotAnchor[0] + .45 * Math.sin(time * .31) + .12 * Math.sin(time * .83), mascotAnchor[1] + .2 * Math.sin(time * .57) + .07 * Math.sin(time * 1.31) + mascotSpring.x, mascotAnchor[2] + .3 * Math.sin(time * .23 + 1));
      group.rotation.set(.05 * Math.sin(time * .41) - .03, -.16 + .09 * Math.sin(time * .27) + (value2.ball.x - 4) * .008, .05 * Math.sin(time * .37) + mascotSpring2.x);
      group.scale.set(1 - maxValue * .5, 1 + maxValue, 1 - maxValue * .5);
      items[0].rotation.x = .12 * Math.sin(time * 1.05) - mascotSpring.v * .09;
      items[1].rotation.x = .14 * Math.sin(time * .93 + 1.4) - mascotSpring.v * .07;
      result5 = apply(result5, result7 > 0 ? 9 : 2.4 + 2 * value2.hype, dt, 3);
      result4 += result5 * dt;
      mesh2.rotation.set(.32, result4, .18, "ZXY");
      vector2.set(Math.max(-.15, Math.min(.15, (value2.ball.x - mascotAnchor[0]) * .014)), Math.max(-.17, Math.min(.14, (value2.ball.y - 4.6) * .045)));
      uLook.value.lerp(vector2, 1 - Math.exp(-dt * 9));
      const value3 = time % 4.7 < .13 || time % 7.9 < .12;
      result = apply(result, result6 > 0 || value3 ? 1 : result7 > 0 ? -.1 : .42 - .16 * value2.hype - .2 * value2.lightsOut, dt, value3 ? 40 : 14);
      result3 = apply(result3, result7 > 0 ? 1 : 0, dt, 12);
      result2 = apply(result2, result7 > 0 ? 1 : 0, dt, 11);
      uFace.value.set(result, result3, result2, 1 + .12 * result3);
      group.updateMatrixWorld();
    }
  };
}
const cableRoute = {
  from: [-14, 10.4, -69],
  to: [14.4, 4.6, -72],
  sag: 1.2,
  lane: 1.8
};
const carsPerSide = 3;
const cabinScale = 1.25;
const cableOutage = .17;
function cableCarGeometry() {
  const sphereGeometry = new SphereGeometry(1, 28, 16);
  const attribute = sphereGeometry.getAttribute("position");
  const items = [];
  const items2 = [];
  const items3 = [];
  for (let index = 0; index < attribute.count; index++) {
    const items4 = [attribute.getX(index), attribute.getY(index), attribute.getZ(index)];
    const value = (Math.abs(items4[0]) ** 5 + Math.abs(items4[1]) ** 5 + Math.abs(items4[2]) ** 5) ** -.2;
    const [items5, items6, items7] = items4.map(item6 => item6 * value);
    items.push(items5 * 1.4, items6 * 1.18 - 2.75, items7 * 1);
    items2.push(Math.sign(items5) * items5 ** 4 / 1.4, Math.sign(items6) * items6 ** 4 / 1.18, Math.sign(items7) * items7 ** 4);
    items3.push(0);
  }
  const items8 = Array.from(sphereGeometry.getIndex().array);
  sphereGeometry.dispose();
  for (const [item, item2, item3, item4] of [[.14, 1.65, .14, -.8], [.95, .2, .26, 0], [.9, .12, .5, -1.58]]) {
    const boxGeometry = new BoxGeometry(item, item2, item3);
    const ratio = items.length / 3;
    const attribute2 = boxGeometry.getAttribute("position");
    const attribute3 = boxGeometry.getAttribute("normal");
    for (let index2 = 0; index2 < attribute2.count; index2++) {
      items.push(attribute2.getX(index2), attribute2.getY(index2) + item4, attribute2.getZ(index2));
      items2.push(attribute3.getX(index2), attribute3.getY(index2), attribute3.getZ(index2));
      items3.push(1);
    }
    for (const item5 of boxGeometry.getIndex().array) {
      items8.push(ratio + item5);
    }
    boxGeometry.dispose();
  }
  const instancedBufferGeometry = new InstancedBufferGeometry();
  instancedBufferGeometry.setAttribute("position", new Float32BufferAttribute(items, 3));
  instancedBufferGeometry.setAttribute("normal", new Float32BufferAttribute(items2, 3));
  instancedBufferGeometry.setAttribute("aPart", new Float32BufferAttribute(items3, 1));
  instancedBufferGeometry.setIndex(items8);
  return instancedBufferGeometry;
}
function addCableCars(court, uniforms) {
  const value = cableCarGeometry();
  const items = [];
  const items2 = [];
  for (let index = 0; index < carsPerSide * 2; index++) {
    const value2 = index % 2 ? 1 : -1;
    items.push((Math.floor(index / 2) + (value2 > 0 ? .5 : 0)) / carsPerSide, value2, index * .37 % 1);
    items2.push(...newColor([roofPalette.pink, roofPalette.mint, roofPalette.amber, roofPalette.violet][index % 4]).toArray());
  }
  value.setAttribute("aCar", new InstancedBufferAttribute(new Float32Array(items), 3));
  value.setAttribute("aTint", new InstancedBufferAttribute(new Float32Array(items2), 3));
  value.instanceCount = carsPerSide * 2;
  const {
    from,
    to,
    sag,
    lane
  } = cableRoute;
  const apply = items3 => `vec3( ${items3.map(item2 => item2.toFixed(3)).join(", ")} )`;
  const uRun = {
    value: 0
  };
  const uSwing = {
    value: .03
  };
  const mesh = new Mesh(value, court.own(new ShaderMaterial({
    name: "ropeway",
    fog: false,
    toneMapped: false,
    uniforms: {
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uDark: uniforms,
      uRun,
      uSwing
    },
    vertexShader: `
      attribute float aPart; attribute vec3 aCar, aTint; uniform float uTime, uRun, uSwing; varying vec3 vP, vN, vC; flat varying vec2 vCar;
      void main() {
        float t = fract( aCar.x + aCar.y * uRun ), a = uSwing * sin( uTime * 1.35 + aCar.z * 40.0 ), cs = cos( a ), sn = sin( a ); mat2 m = mat2( cs, sn, -sn, cs );
        vec3 p = position, n = normalize( normal ); p.xy = m * p.xy; n.xy = m * n.xy;
        vP = position; vN = n; vC = aTint; vCar = vec2( aPart, aCar.z );
        p += mix( ${apply(from)}, ${apply(to)}, t ) + vec3( 0.0, ${(-4 * sag).toFixed(2)} * t * ( 1.0 - t ), ${lane.toFixed(2)} * aCar.y );
        gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
      }`,
    fragmentShader: `
      precision highp float; uniform float uTime, uLightsOut; uniform vec3 uLightsColor; varying vec3 vP, vN, vC; flat varying vec2 vCar;
      ${latticeNoiseGLSL}
      ${powerCutGLSL}
      void main() {
        vec3 N = normalize( vN ); float gone = cut( ${cableOutage.toFixed(2)} ), y = vP.y + 2.75;
        vec3 lit = mix( ${linearRoofColor("#ff7a5a", .5)}, ${linearRoofColor("#6a6ae0", .75)}, N.y * 0.5 + 0.5 ) * mix( 1.0, 0.2, uLightsOut ), col = ${linearRoofColor("#241a40")} * lit;
        if ( vCar.x < 0.5 ) {
          // Panorama glass all around, a pale stripe under it, passengers against the lamp.
          float u = abs( N.z ) > abs( N.x ) ? vP.x : vP.z + 7.0, fw = fwidth( u ) + 1e-4, fy = fwidth( y ) + 1e-4;
          float glass = kStep( y + 0.28, fy ) * kStep( 0.68 - y, fy ) * ( 1.0 - kLine( fract( u / 0.93 + 0.5 ) - 0.5, 0.09, fw / 0.93 ) ) * step( abs( N.y ), 0.6 );
          col = mix( vC, vec3( 0.9, 0.84, 0.8 ), kStep( 0.09 - abs( y + 0.44 ), fy ) ); col = mix( col, ${linearRoofColor("#2a2148")}, step( 0.8, y ) ) * lit * 1.5;
          float seat = kHash( floor( u / 0.62 ) + vCar.y * 31.0 ), who = step( 0.4, seat ); vec2 q = vec2( ( fract( u / 0.62 ) - 0.5 ) * 0.62, y - 0.02 - 0.16 * seat );
          float body = who * max( kStep( 0.13 - length( q ), fw ), kStep( 0.2 - abs( q.x ), fw ) * kStep( -0.13 - q.y - q.x * q.x * 2.0, fy ) );
          vec3 lamp = ${linearRoofColor("#ffd08c", 1.25)} * power( gone, vCar.y ) + mix( uLightsColor, vec3( 1.0 ), 0.2 ) * 0.7 * gone * uLightsOut * ( 0.8 + 0.2 * sin( uTime * 3.0 + vCar.y * 20.0 ) );
          col = mix( col, lamp * ( 0.62 + 0.5 * y ) * ( 1.0 - 0.8 * body ), glass );
        }
        gl_FragColor = vec4( mix( col, ${linearRoofColor("#5a2f92", .62)} * mix( 1.0, 0.12, uLightsOut ), 0.12 ), 1.0 );
      }`
  })));
  mesh.name = "ropeway";
  mesh.matrixAutoUpdate = false;
  court.add(mesh, {
    reflect: false,
    box: new Box3(new Vector3(from[0], to[1] - 6, to[2] - 5), new Vector3(to[0], from[1] + 2, from[2] + 5))
  });
  for (const item of [-1, 1]) {
    addClothesline(court, [from[0], from[1] + .05, from[2] + item * lane], [to[0], to[1] + .05, to[2] + item * lane], {
      sag,
      r: .035,
      color: "#1a1230",
      n: 24
    });
  }
  const distance = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  let cabinScale2 = cabinScale;
  return {
    update(value3) {
      const value4 = uniforms.value * 1.05 > cableOutage ? 0 : cabinScale;
      const cabinScale22 = cabinScale2;
      cabinScale2 += (value4 - cabinScale2) * (1 - Math.exp(-value3.dt * (value4 ? .8 : 2.4)));
      uRun.value = (uRun.value + cabinScale2 * value3.dt / distance) % 1;
      uSwing.value += (cabinScale22 - cabinScale2) * .12;
      uSwing.value = Math.max(.025, uSwing.value + (.03 - uSwing.value) * (1 - Math.exp(-value3.dt * .25)));
    }
  };
}
const neonRose = "#ff5c98";
const neonGold = "#ffb04a";
const neonAqua = "#4df0cd";
const neonVermilion = "#ff6a45";
const neonCream = "#ffe4bd";
const neonViolet = "#b592ff";
const neonBlack = "#170f30";
const startGlow = (ctx, color, blur) => {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
};
const stopGlow = ctx => {
  ctx.shadowBlur = 0;
};
function strokeNeon(ctx, path, color, lineWidth) {
  startGlow(ctx, color, lineWidth * 2.6);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.stroke(path);
  stopGlow(ctx);
  ctx.strokeStyle = "rgba(255,255,255,.62)";
  ctx.lineWidth = lineWidth * .4;
  ctx.stroke(path);
}
function neonWord(ctx, text, x, y, width, height, color, gap = 8) {
  [...text].forEach((item, index) => {
    ctx.save();
    ctx.translate(x + height[0] * index, y + height[1] * index);
    ctx.scale(width / 100, width / 100);
    strokeNeon(ctx, new Path2D(neonLetters[item]), color, gap * (100 / width));
    ctx.restore();
  });
}
const neonPanel = (ctx, x, y, width, height) => {
  ctx.fillStyle = neonBlack;
  ctx.beginPath();
  ctx.roundRect(5, 5, x - 10, y - 10, width);
  ctx.fill();
  if (height) {
    const path2D = new Path2D();
    path2D.roundRect(11, 11, x - 22, y - 22, width - 4);
    strokeNeon(ctx, path2D, height, 4);
  }
};
function neonCaption(ctx, text, x, y, width, height, color, weight = "normal") {
  startGlow(ctx, color, 15);
  environmentPaintText(ctx, text, x, y, width, height, {
    color,
    width: weight,
    weight: 700
  });
  stopGlow(ctx);
  ctx.globalAlpha = .45;
  environmentPaintText(ctx, text, x, y, width, height, {
    color: "#ffffff",
    width: weight,
    weight: 500
  });
  ctx.globalAlpha = 1;
}
const makeNeonAd = (values, y, z, w) => (x, y2, z2) => {
  neonPanel(x, y2, z2, 22, z);
  const ratio = ((w ? z2 * .8 : z2 * .95) - z2 * .045) / values.length;
  [...values].forEach((item, index) => neonCaption(x, item, y2 / 2, z2 * .045 + (index + .5) * ratio, y2 * .6, ratio * .74, y));
  w?.(x, y2, z2);
};
const makeNeonIcon = (values, y, z) => (x, y2, z2) => {
  neonPanel(x, y2, z2, 22, z);
  const ratio = z2 * .93 / values.length;
  const minValue = Math.min(y2 * .74, ratio * .92);
  neonWord(x, values, (y2 - minValue) / 2, z2 * .035 + (ratio - minValue) / 2, minValue, [0, ratio, 0], y, 9);
};
const neonArc = (value, value2, value3, value4, value5) => strokeNeon(value, new Path2D(`M${value2 + value4 * .5} ${value3 - value4 * .86}A${value4} ${value4} 0 1 0 ${value2 + value4 * .5} ${value3 + value4 * .86}A${value4 * .86} ${value4 * .86} 0 1 1 ${value2 + value4 * .5} ${value3 - value4 * .86}Z`), value5, 7);
const rooftopBillboards = {
  nine: [0, 0, 1e3, 440, (drawing, y, z) => {
    drawing.strokeStyle = "#2c2148";
    drawing.lineWidth = 7;
    drawing.beginPath();
    for (let index = 90; index <= y - 90; index += 91) {
      drawing.moveTo(index, z * .3);
      drawing.lineTo(index, z);
      drawing.moveTo(index, z * .72);
      drawing.lineTo(index + (index < y / 2 ? 80 : -80), z);
    }
    drawing.moveTo(60, z * .93);
    drawing.lineTo(y - 60, z * .93);
    drawing.stroke();
    const value = cloudSilhouette(y / 2, z * .88, y * .93, z * .82, "neon12");
    startGlow(drawing, neonRose, 34);
    drawing.strokeStyle = neonRose;
    drawing.lineWidth = 26;
    drawing.stroke(value);
    stopGlow(drawing);
    drawing.strokeStyle = "#ffd0e0";
    drawing.lineWidth = 11;
    drawing.stroke(value);
    drawing.fillStyle = neonBlack;
    drawing.fill(value);
    neonCaption(drawing, "NINE", y * .485, z * .43, y * .36, z * .2, neonCream, "expanded");
    neonCaption(drawing, "CLOUDS", y * .5, z * .7, y * .64, z * .23, neonGold, "expanded");
  }],
  tea: [1010, 0, 510, 120, (x, y, z) => {
    neonPanel(x, y, z, 16);
    neonArc(x, 58, z / 2, 34, neonGold);
    neonCaption(x, "HALF MOON TEA", y * .58, z / 2, y * .7, z * .4, neonAqua);
  }],
  sigh: [1530, 0, 510, 120, (x, y, z) => {
    neonPanel(x, y, z, 16, neonViolet);
    neonCaption(x, "BIG SIGH", y / 2, z / 2, y * .76, z * .52, neonCream, "expanded");
  }],
  dumpling: [1010, 125, 510, 120, (x, y, z) => {
    neonPanel(x, y, z, 16);
    neonCaption(x, "DUMPLING", y * .4, z * .32, y * .7, z * .32, neonGold);
    neonCaption(x, "ALTITUDE", y * .4, z * .7, y * .7, z * .3, neonVermilion);
    neonWord(x, "I", y * .79, z * .14, 84, [0, 0, 0], neonGold, 7);
  }],
  updraft: [1530, 125, 510, 120, (x, y, z) => {
    neonPanel(x, y, z, 16);
    neonCaption(x, "UPDRAFT", y * .44, z / 2, y * .74, z * .5, neonAqua);
    strokeNeon(x, new Path2D(`M${y - 58} ${z * .8}V${z * .22}M${y - 80} ${z * .44}L${y - 58} ${z * .2}L${y - 36} ${z * .44}`), neonCream, 8);
  }],
  noonmoth: [1010, 250, 510, 120, (x, y, z) => {
    neonPanel(x, y, z, 16, neonRose);
    neonCaption(x, "NOONMOTH", y / 2, z / 2, y * .78, z * .46, neonRose);
  }],
  row: [1530, 250, 510, 120, (x, y, z) => {
    neonPanel(x, y, z, 16);
    neonWord(x, "KBGLM", 26, 18, 84, [93, 0, 0], neonVermilion, 8);
  }],
  cirrus: [0, 445, 130, 575, makeNeonAd("CIRRUS", neonGold, neonVermilion, (x, y, z) => {
    neonCaption(x, "HOTEL", y / 2, z * .855, y * .66, z * .05, neonCream);
    neonWord(x, "B", y / 2 - 24, z * .89, 48, [0, 0, 0], neonCream, 6);
  })],
  kite: [135, 445, 130, 575, makeNeonAd("KETTLE", neonCream, neonAqua, (x, y, z) => strokeNeon(x, new Path2D(`M${y / 2} ${z * .82}L${y / 2 + 24} ${z * .86}L${y / 2} ${z * .93}L${y / 2 - 24} ${z * .86}Z`), neonAqua, 6))],
  baths: [270, 445, 130, 575, makeNeonAd("BATHS", neonAqua, neonViolet, (x, y, z) => {
    for (const item of [-24, 0, 24]) {
      strokeNeon(x, new Path2D(`M${y / 2 + item} ${z * .93}c-12 -14 12 -26 0 -44`), neonCream, 6);
    }
  })],
  gA: [405, 445, 130, 575, makeNeonIcon("ALGD", neonRose, neonGold)],
  gB: [540, 445, 130, 575, makeNeonIcon("MCKI", neonAqua)],
  gC: [675, 445, 130, 575, makeNeonIcon("HEB", neonVermilion, neonVermilion)],
  gD: [810, 445, 130, 575, makeNeonIcon("GDLMA", neonGold)],
  perch: [945, 445, 130, 575, makeNeonAd("PERCH", neonViolet, neonRose)]
};
const roofAtlasSize = [2048, 1024];
function addCitySigns(court, signs, uniforms) {
  const values = [];
  const items = [];
  const items2 = [];
  const items3 = [];
  uniforms.forEach((item, index) => {
    const [rooftopBillboard, rooftopBillboard2, rooftopBillboard3, rooftopBillboard4] = rooftopBillboards[item.art];
    const ratio = item.h / 2;
    const ratio2 = ratio * rooftopBillboard3 / rooftopBillboard4;
    const cosine = Math.cos(item.ry ?? 0);
    const sine = Math.sin(item.ry ?? 0);
    const ratio3 = values.length / 3;
    for (const [item2, item3] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      values.push(item.at[0] + item2 * ratio2 * cosine, item.at[1] + item3 * ratio, item.at[2] - item2 * ratio2 * sine);
      items.push((rooftopBillboard + (item2 * .5 + .5) * rooftopBillboard3) / roofAtlasSize[0], 1 - (rooftopBillboard2 + (.5 - item3 * .5) * rooftopBillboard4) / roofAtlasSize[1]);
      items2.push(item.delay ?? Math.min(.97, Math.hypot(item.at[0], item.at[2]) / 400 + .05), item.team ?? 0, item.level ?? 1, (item.faulty ? 10 : 0) + index * .37 % 1);
    }
    items3.push(ratio3, ratio3 + 1, ratio3 + 2, ratio3, ratio3 + 2, ratio3 + 3);
  });
  const bufferGeometry = new BufferGeometry();
  bufferGeometry.setAttribute("position", new Float32BufferAttribute(values, 3));
  bufferGeometry.setAttribute("uv", new Float32BufferAttribute(items, 2));
  bufferGeometry.setAttribute("aSign", new Float32BufferAttribute(items2, 4));
  bufferGeometry.setIndex(items3);
  const value = court.own(makeCanvasTexture(roofAtlasSize[0], roofAtlasSize[1], drawing => {
    drawing.lineCap = drawing.lineJoin = "round";
    for (const [item, item2, item3, item4, item5] of Object.values(rooftopBillboards)) {
      drawing.save();
      drawing.translate(item, item2);
      drawing.beginPath();
      drawing.rect(0, 0, item3, item4);
      drawing.clip();
      item5(drawing, item3, item4);
      drawing.restore();
    }
  }));
  value.premultiplyAlpha = true;
  const mesh = new Mesh(bufferGeometry, court.own(new ShaderMaterial({
    name: "city signs",
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    fog: false,
    toneMapped: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    uniforms: {
      tSheet: {
        value
      },
      uDark: signs,
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor
    },
    vertexShader: "attribute vec4 aSign; varying vec2 vUv; varying vec3 vW; flat varying vec4 vS; void main() { vUv = uv; vW = position; vS = aSign; gl_Position = projectionMatrix * viewMatrix * vec4( position, 1.0 ); }",
    fragmentShader: `
      precision highp float;
      uniform sampler2D tSheet; uniform float uTime, uLightsOut; uniform vec3 uLightsColor; varying vec2 vUv; varying vec3 vW; flat varying vec4 vS;
      ${latticeNoiseGLSL}
      ${duskGLSL}
      ${powerCutGLSL}
      void main() {
        vec4 t = texture2D( tSheet, vUv ); float hot = max( t.r, max( t.g, t.b ) ), gone = cut( vS.x ), seed = fract( vS.w );
        float on = power( gone, seed ); if ( vS.w > 5.0 ) on *= 1.0 - 0.75 * step( 0.62, kHash( floor( uTime * 13.0 ) + seed * 50.0 ) ) * step( 0.72, kHash( floor( uTime * 0.6 ) + seed * 9.0 ) );
        // Tubes that are off are pale glass on a dark plate.
        float tubes = smoothstep( 0.12, 0.7, hot ); vec3 col = t.rgb * mix( 0.12, 1.55 * vS.z, on ) + t.rgb * t.rgb * tubes * 0.9 * on * vS.z;
        col = mix( col, t.rgb * 0.05 + mix( uLightsColor, vec3( 1.0 ), 0.1 ) * hot * hot * 2.1 * vS.y, gone * uLightsOut );
        float d = distance( vW, cameraPosition ), hz = 1.0 - exp( -max( d - 50.0, 0.0 ) * 0.0042 ); vec3 r = normalize( vW - cameraPosition );
        vec3 air = mix( dusk( vec3( r.x, max( r.y, 0.0 ) + 0.02, r.z ) ) * 0.7, ${nightBlue}, uLightsOut );
        gl_FragColor = vec4( mix( col, air * t.a, hz * 0.7 * ( 1.0 - 0.75 * tubes ) ), t.a );
      }`
  })));
  mesh.name = "city signs";
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = -40;
  court.add(mesh, {
    reflect: false
  });
}
const windowStyles = {
  none: 0,
  punched: 1,
  ribbon: 2,
  office: 3,
  fins: 4,
  balcony: 5,
  light: 6,
  road: 7
};
const towerVertexSize = 19;
const foregroundLimit = {
  x: 15,
  y: 10,
  z: 18
};
class TowerGeometry {
  constructor(random) {
    this.rng = random;
  }
  f = new Float32Array(towerVertexSize * 8192);
  n = 0;
  idx = [[], [], [], []];
  c = new Color();
  a = [0, 0, 0, 0, 0, 0, 0, 0];
  sector = 0;
  start(x, z, scale) {
    this.sector = Math.abs(x) > Math.abs(z) * 1.35 ? x > 0 ? 1 : 2 : z < 0 ? 0 : 3;
    const value = Math.floor((x + 400) / 62) * 31 + Math.floor((z + 400) / 58);
    const value2 = new SeededRandom(`d${value}`).next();
    this.a[5] = scale ?? Math.min(1, Math.hypot(x, z) / 400 + value2 * .16 + this.rng.next() * .03);
    this.a[0] = this.rng.next();
  }
  skin(settings) {
    this.c = newColor(settings.color);
    this.a[1] = windowStyles[settings.win ?? "none"];
    this.a[2] = settings.bay ?? (settings.win === "light" ? 0 : 1.7);
    this.a[3] = settings.floor ?? 2.3;
    this.a[4] = settings.lit ?? .4;
    this.a[6] = settings.glow ?? 1;
    this.a[7] = settings.team ?? 0;
  }
  v(x, y, z, nx, ny, nz, u, v) {
    if ((this.n + 1) * towerVertexSize > this.f.length) {
      const float32Array = new Float32Array(this.f.length * 2);
      float32Array.set(this.f);
      this.f = float32Array;
    }
    const value = this.n++ * towerVertexSize;
    const value2 = this.f;
    value2[value] = x;
    value2[value + 1] = y;
    value2[value + 2] = z;
    value2[value + 3] = nx;
    value2[value + 4] = ny;
    value2[value + 5] = nz;
    value2[value + 6] = this.c.r;
    value2[value + 7] = this.c.g;
    value2[value + 8] = this.c.b;
    value2[value + 9] = u;
    value2[value + 10] = v;
    for (let index = 0; index < 8; index++) {
      value2[value + 11 + index] = this.a[index];
    }
  }
  quad() {
    const value = this.n - 4;
    this.idx[this.sector].push(value, value + 1, value + 2, value, value + 2, value + 3);
  }
  wall(value, value2, value3, value4, value5, value6, value7 = value6) {
    const distance = Math.hypot(value3 - value, value4 - value2);
    if (distance < .01) {
      return;
    }
    const ratio = -(value4 - value2) / distance;
    const ratio2 = (value3 - value) / distance;
    if ((ratio > 0 ? foregroundLimit.x - value : -15 - value) * ratio + (ratio2 > 0 ? foregroundLimit.z - value2 : -18 - value2) * ratio2 <= 0) {
      return;
    }
    const maxValue = Math.max(1, Math.round(distance / (this.a[2] || 2)));
    const maxValue2 = Math.max(value6, value7);
    const value8 = this.a[3];
    this.v(value, value5, value2, ratio, 0, ratio2, 0, (value5 - maxValue2) / value8);
    this.v(value3, value5, value4, ratio, 0, ratio2, maxValue, (value5 - maxValue2) / value8);
    this.v(value3, value7, value4, ratio, 0, ratio2, maxValue, (value7 - maxValue2) / value8);
    this.v(value, value6, value2, ratio, 0, ratio2, 0, (value6 - maxValue2) / value8);
    this.quad();
  }
  lid(x1, z1, x2, z2, y, scale = 1) {
    if (scale > 0 ? y > foregroundLimit.y : y < .5) {
      return;
    }
    const value = this.a[1];
    if (value !== windowStyles.light && value !== windowStyles.road) {
      this.a[1] = 0;
    }
    if (scale > 0) {
      this.v(x1, y, z2, 0, 1, 0, x1, z2);
      this.v(x2, y, z2, 0, 1, 0, x2, z2);
      this.v(x2, y, z1, 0, 1, 0, x2, z1);
      this.v(x1, y, z1, 0, 1, 0, x1, z1);
    } else {
      this.v(x1, y, z1, 0, -1, 0, x1, z1);
      this.v(x2, y, z1, 0, -1, 0, x2, z1);
      this.v(x2, y, z2, 0, -1, 0, x2, z2);
      this.v(x1, y, z2, 0, -1, 0, x1, z2);
    }
    this.quad();
    this.a[1] = value;
  }
  box(value, value2, value3, value4, value5, value6) {
    const value7 = value - value3 / 2;
    const value8 = value + value3 / 2;
    const value9 = value2 - value4 / 2;
    const value10 = value2 + value4 / 2;
    this.wall(value7, value10, value8, value10, value5, value6);
    this.wall(value8, value10, value8, value9, value5, value6);
    this.wall(value7, value9, value7, value10, value5, value6);
    this.wall(value8, value9, value7, value9, value5, value6);
    this.lid(value7, value9, value8, value10, value6);
    this.lid(value7, value9, value8, value10, value5, -1);
  }
  drum(value, value2, value3, value4, value5, value6, value7 = 14) {
    for (let index = 0; index < value7; index++) {
      const value8 = (index - .5) / value7 * Math.PI * 2;
      const value9 = (index + .5) / value7 * Math.PI * 2;
      const ratio = (value8 + value9) / 2;
      const sine = Math.sin(ratio);
      const cosine = Math.cos(ratio);
      if ((sine > 0 ? foregroundLimit.x - value : -15 - value) * sine + (cosine > 0 ? foregroundLimit.z - value2 : -18 - value2) * cosine <= 0) {
        continue;
      }
      const maxValue = Math.max(1, Math.round(2 * Math.PI * Math.max(value3, value4) / value7 / (this.a[2] || 2)));
      const value10 = index * maxValue;
      const apply = (x, y, z, w) => this.v(value + Math.sin(y) * x, z, value2 + Math.cos(y) * x, Math.sin(y), (value3 - value4) / Math.max(1, value6 - value5), Math.cos(y), w, (z - value6) / this.a[3]);
      apply(value3, value8, value5, value10);
      apply(value3, value9, value5, value10 + maxValue);
      apply(value4, value9, value6, value10 + maxValue);
      apply(value4, value8, value6, value10);
      this.quad();
    }
    if (value6 < foregroundLimit.y && value4 > .5) {
      this.lid(value - value4 * .7, value2 - value4 * .7, value + value4 * .7, value2 + value4 * .7, value6 - .02);
    }
  }
  meshes(value) {
    const interleavedBuffer = new InterleavedBuffer(this.f.slice(0, this.n * towerVertexSize), towerVertexSize);
    const apply = (first, second) => new InterleavedBufferAttribute(interleavedBuffer, first, second);
    const items = [["position", apply(3, 0)], ["normal", apply(3, 3)], ["aTone", apply(3, 6)], ["aCell", apply(2, 9)], ["aA", apply(4, 11)], ["aB", apply(4, 15)]];
    return this.idx.filter(values => values.length).map(item => {
      const bufferGeometry = new BufferGeometry();
      for (const [item2, item3] of items) {
        bufferGeometry.setAttribute(item2, item3);
      }
      bufferGeometry.setIndex(new BufferAttribute(new Uint32Array(item), 1));
      const box3 = new Box3();
      const vector3 = new Vector3();
      for (const item4 of item) {
        box3.expandByPoint(vector3.fromArray(this.f, item4 * towerVertexSize));
      }
      bufferGeometry.boundingBox = box3;
      bufferGeometry.boundingSphere = box3.getBoundingSphere(new Sphere());
      const mesh = new Mesh(bufferGeometry, value);
      mesh.name = "towers";
      mesh.matrixAutoUpdate = false;
      mesh.userData.cullBox = box3;
      return mesh;
    });
  }
}
const towerShader = `
  precision highp float;
  varying vec3 vW, vN, vTone; varying vec2 vCell; flat varying vec4 fA, fB;
  uniform float uTime, uLightsOut; uniform vec3 uRing, uLightsColor;
  #define saturate( x ) clamp( x, 0.0, 1.0 )
  ${latticeNoiseGLSL}
  ${duskGLSL}
  ${powerCutGLSL}
  const vec3 STREET = ${linearRoofColor("#ff6a5a", .3)}, SKYTOP = ${linearRoofColor("#4d55c4", .62)}, SUN = ${linearRoofColor("#ff7a62", .6)}, VEIL = ${linearRoofColor("#5a2f92", .62)};

  // Brightness and mood of the windows in blocks of s x s cells: single windows close by, calm averages far away.
  vec3 people( vec2 c, float l, float share, float group ) {
    float s = exp2( l ); vec2 id = floor( vec2( c.x / max( s, group ), c.y / s ) );
    vec3 h = kHash3( id + fA.x * vec2( 113.0, 71.0 ) + l * 17.0 );
    // On some storeys nobody has gone home yet.
    share = saturate( share + 0.45 * step( 0.9, kHash( vec2( id.y + l * 9.0, fA.x * 37.0 ) ) ) );
    float on = l < 0.5 ? step( h.x, share ) * ( 0.45 + 0.75 * h.y ) : share * ( 0.55 + 1.1 * ( h.x - 0.5 ) * min( 1.0, 2.6 / s ) );
    return vec3( max( on, 0.0 ), h.y, h.z );
  }
  vec3 mood( float h ) {
    return h < 0.52 ? ${linearRoofColor("#ffb25e")} : h < 0.78 ? ${linearRoofColor("#ffdba6")} : h < 0.9 ? ${linearRoofColor("#ff8f4e")} : h < 0.95 ? ${linearRoofColor("#8fe9dc")} : ${linearRoofColor("#ff86b4")};
  }
  // Behind the glass, q = 0..1 across and up.
  float room( vec2 q, vec3 h, float fw ) {
    float k = 0.55 + 0.7 * q.y; vec2 lamp = ( q - vec2( 0.3 + 0.4 * h.x, 0.86 ) ) * vec2( 2.2, 3.4 ); k += 0.7 * exp( -dot( lamp, lamp ) );
    float w = h.y < 0.42 ? 0.14 + 0.24 * h.z : 0.0; k *= mix( 1.0, 0.52, max( kStep( w - q.x, fw ), kStep( q.x - 1.0 + w, fw ) ) );
    if ( h.y > 0.74 ) k *= mix( 1.0, 0.62 + 0.12 * step( 0.5, fract( q.y * 9.0 ) ), kStep( q.y - 1.0 + h.z * 0.85, fw ) );
    // Shelves, a table, now and then somebody at the window.
    float f = kHash( floor( q.x * 5.0 ) + h.x * 91.0 ) * 0.34; k *= mix( 1.0, 0.42, kStep( f * step( 0.3, h.z ) - q.y, fw ) );
    if ( h.x > 0.93 ) { vec2 p = q - vec2( 0.3 + 0.4 * h.y, 0.0 ); float s = max( kStep( 0.085 - length( ( p - vec2( 0.0, 0.62 ) ) * vec2( 1.0, 0.8 ) ), fw ), kStep( 0.17 - abs( p.x ), fw ) * kStep( 0.5 - p.y - p.x * p.x * 5.0, fw ) ); k *= 1.0 - 0.8 * s; }
    return k;
  }

  void main() {
    vec3 v = vW - cameraPosition; float d = length( v ); vec3 r = v / d, N = normalize( vN );
    float st = fA.y, far = length( vW.xz );
    // The cut arrives district by district, and stutters where it is just happening.
    float gone = cut( fB.y ), live = power( gone, fA.x );
    float q1 = ( far - uRing.x ) / 26.0, ring = uRing.y * exp( -q1 * q1 ) * ( 1.0 - gone );

    // Walls: city light from below, the violet sky from above, the last sun along the avenue.
    float sun = saturate( -N.z * 0.6 + 0.4 * abs( N.x ) ) * smoothstep( -30.0, 40.0, vW.y + 20.0 );
    vec3 amb = mix( STREET * mix( 1.0, 0.1, gone ) * exp( -max( vW.y + 40.0, 0.0 ) * 0.03 ), SKYTOP * mix( 1.0, 0.22, uLightsOut ), 0.35 + 0.65 * saturate( N.y + 0.35 ) );
    vec3 wall = vTone * ( amb + 0.55 * SKYTOP * mix( 1.0, 0.22, uLightsOut ) + SUN * sun * mix( 1.0, 0.1, uLightsOut ) );
    vec3 light = vec3( 0.0 );

    if ( st > 5.5 && st < 6.5 ) {
      wall = vec3( 0.0 );
      light = ( vTone * fB.z * live * ( 1.0 + ring ) + uLightsColor * ( fB.w * uLightsOut * gone ) ) * mix( 1.0, saturate( -vCell.y ), fA.z );
    } else if ( st > 6.5 ) {
      // The avenue far below: lamps on both kerbs, wet with headlights.
      float x = abs( vW.x ), lamp = pow( 0.5 + 0.5 * cos( vW.z * 0.42 ), 6.0 );
      light = ( ${linearRoofColor("#ffae5c", 1.5)} * lamp * exp( -abs( x - 7.5 ) * 1.1 ) + ${linearRoofColor("#ff7a48", .42)} ) * live;
    } else if ( st > 0.5 ) {
      vec2 c = vCell, fw = max( fwidth( c ), vec2( 1e-5 ) );
      vec2 D = st < 1.5 ? vec2( 0.46, 0.52 ) : st < 2.5 ? vec2( 1.0, 0.44 ) : st < 3.5 ? vec2( 0.9, 0.76 ) : st < 4.5 ? vec2( 0.4, 0.84 ) : vec2( 0.78, 0.60 );
      vec2 o = ( 1.0 - D ) * 0.5; float group = st > 1.5 && st < 3.5 ? 3.0 : 1.0;
      float mask = ( D.x > 0.99 ? 1.0 : kPulse( c.x - o.x, D.x, fw.x ) ) * kPulse( c.y - o.y, D.y, fw.y );
      float lod = max( 0.0, log2( max( fw.x, fw.y ) * 2.6 ) ), L = floor( lod ), share = saturate( fB.x + ring * 0.55 );
      vec3 p = mix( people( c, L, share, group ), people( c, L + 1.0, share, group ), lod - L );
      float near = 1.0 - smoothstep( 0.05, 0.2, max( fw.x, fw.y ) );
      vec3 h = kHash3( floor( c ) * 1.37 + fA.x * 211.0 );
      vec2 q = saturate( ( fract( c ) - o ) / D );
      float in1 = near > 0.0 ? mix( 0.95, room( q, h, max( fw.x / D.x, fw.y / D.y ) ), near ) : 0.95;
      // A few televisions.
      float tv = step( 0.965, h.x ) * near; vec3 tint = mix( mood( p.y * 0.5 + fract( p.z * 7.0 ) * 0.5 ), ${linearRoofColor("#8fb4ff")}, tv );
      in1 *= 1.0 - tv * 0.45 * kHash( floor( uTime * 5.0 + h.y * 9.0 ) );
      light = tint * ( mask * p.x * in1 * live * ( 1.15 + 0.55 * min( L, 3.0 ) ) * ( 1.0 + ring * 1.3 ) );
      // After the cut people come to the windows and hold up what still has a battery.
      if ( uLightsOut > 0.0 && near > 0.0 ) {
        vec3 w = kHash3( floor( c ) * 3.1 + fA.x * 77.0 ); vec2 e = ( fract( c ) - vec2( 0.3 + 0.4 * w.y, 0.4 ) ) / max( fw * 1.6, vec2( 0.05, 0.07 ) );
        vec2 g = ( q - vec2( 0.3 + 0.4 * w.y, 0.3 ) ) * vec2( 1.7, 2.2 );
        light += mix( vec3( 0.85, 0.92, 1.0 ), uLightsColor, 0.4 ) * ( exp( -dot( e, e ) ) + 0.16 * mask * exp( -dot( g, g ) ) ) * step( 0.9, w.x ) * near * gone * uLightsOut * ( 0.9 + 0.7 * sin( uTime * ( 0.7 + w.z * 1.6 ) + w.y * 40.0 ) );
      }
      // Relief: storey bands, shade under sills, dark glass that keeps a little sky.
      float band = kPulse( c.y - 0.02, 0.1, fw.y );
      wall *= 1.0 - 0.25 * near * kPulse( c.y - o.y + 0.07, 0.07, fw.y );
      if ( st > 4.5 ) { wall *= 1.0 + 0.7 * band; float rail = kPulse( c.y - 0.12, 0.26, fw.y ); light *= 1.0 - 0.62 * rail; mask *= 1.0 - 0.6 * rail; }
      else wall *= 1.0 + 0.22 * band;
      if ( st > 3.5 && st < 4.5 ) wall *= 0.8 + 0.5 * kPulse( c.x + 0.12, 0.24, fw.x );
      vec3 R = reflect( r, N ); float F = 0.06 + 0.94 * pow( 1.0 - saturate( -dot( r, N ) ), 4.0 );
      vec3 glass = vTone * SKYTOP * 0.25 + dusk( vec3( R.x, abs( R.y ) + 0.04, R.z ) ) * ( 0.05 + 0.75 * F ) * mix( 1.0, 0.16, uLightsOut );
      wall = mix( wall, glass, mask * ( st > 2.5 && st < 3.5 ? 1.0 : 0.85 ) );
      if ( st > 2.5 && st < 3.5 ) wall += dusk( vec3( R.x, abs( R.y ) + 0.04, R.z ) ) * F * 0.35 * mix( 1.0, 0.16, uLightsOut ) * ( 1.0 - mask );
    }

    // Air: violet between the near towers, the colour of the sky behind the far ones, warmer and thicker toward the streets.
    float deep = smoothstep( 0.0, -0.42, r.y );
    float hz = 1.0 - exp( -max( d - 40.0, 0.0 ) * 0.0058 * ( 1.0 + 1.1 * smoothstep( 0.0, -50.0, vW.y ) ) );
    vec3 air = mix( VEIL, dusk( vec3( r.x, max( r.y, 0.0 ) * 0.7 + 0.015, r.z ) ) * 0.86, smoothstep( 60.0, 250.0, d ) );
    air = mix( mix( air, STREET * 1.5, deep * 0.75 ) * mix( 1.0, 0.3, gone ), ${nightBlue}, uLightsOut * gone );
    gl_FragColor = vec4( mix( wall, air, hz ) + light * ( 1.0 - 0.72 * hz ), 1.0 );
  }`;
const skylineRadians = Math.PI / 180;
const cityView = {
  y: 2.8,
  z: 10
};
const towerColors = ["#1f2560", "#2b2766", "#1c3064", "#352a68", "#242452", "#46305a", "#1f3b62", "#2c2a70"];
const streetHeight = -130;
function addTower(geometry, random, x, z, width, depth, height, seed, style) {
  const matches = Math.hypot(x, z) < 150;
  const options = {
    color: scaleColor(style.color, .75)
  };
  const apply = () => geometry.skin(options);
  const apply2 = (color, glow, team = 0) => geometry.skin({
    color,
    win: "light",
    glow,
    team
  });
  const apply3 = (value10, value11, value12, value13, value14, value15) => {
    apply();
    for (let index4 = 0; index4 < value10; index4++) {
      if (value12 === null) {
        const value16 = index4 / value10 * Math.PI * 2;
        geometry.box(x + Math.sin(value16) * value11, z + Math.cos(value16) * value11, value13, value13, value14, value15);
        continue;
      }
      const value17 = index4 / (value10 - 1) * 2 - 1;
      for (const item4 of [-1, 1]) {
        geometry.box(x + value17 * value11, z + item4 * value12, value13, value13, value14, value15);
        if (Math.abs(value17) < .99) {
          geometry.box(x + item4 * value11, z + value17 * value12, value13, value13, value14, value15);
        }
      }
    }
  };
  let height2 = height;
  switch (geometry.start(x, z), geometry.skin(style), seed) {
    case "deco":
      {
        const minValue = Math.min(height + 40, 60);
        const items = [[1, .5], [.78, .76], [.56, .9], [.34, 1]];
        let streetHeight2 = streetHeight;
        items.forEach(([item4, item5]) => {
          const value10 = height - minValue * (1 - item5);
          geometry.box(x, z - (1 - item4) * depth * .25, width * item4, depth * item4, streetHeight2, value10);
          streetHeight2 = value10;
        });
        geometry.skin({
          color: "#ffa653",
          win: "light",
          glow: .8,
          team: .9,
          bay: 1,
          floor: width * .2
        });
        geometry.box(x, z, width * .15, depth * .15, height, height + width * .15);
        apply3(matches ? 6 : 4, width * .095, depth * .095, width * .016, height, height + width * .15);
        geometry.box(x, z, width * .23, depth * .23, height + width * .15, height + width * .175);
        geometry.drum(x, z, width * .1, .12, height + width * .175, height + width * .7, 6);
        height2 = height + width * .75;
        break;
      }
    case "glass":
      {
        const value = width * random.range(.25, .5) * random.sign();
        const value2 = x - width / 2;
        const value3 = x + width / 2;
        const value4 = z - depth / 2;
        const value5 = z + depth / 2;
        const value6 = height - Math.max(0, value);
        const value7 = height - Math.max(0, -value);
        geometry.wall(value2, value5, value3, value5, streetHeight, value6, value7);
        geometry.wall(value3, value5, value3, value4, streetHeight, value7);
        geometry.wall(value2, value4, value2, value5, streetHeight, value6);
        geometry.skin({
          color: random.pick(["#ff4f8e", "#4ff0d0", "#ffb45a"]),
          win: "light",
          glow: 1.5,
          team: .9,
          bay: 1,
          floor: 30
        });
        for (const [item, item2] of [[value2, value6], [value3, value7]]) {
          geometry.box(item, value5 + .05, .28, .3, item2 - 30, item2);
        }
        break;
      }
    case "round":
      {
        const ratio = Math.min(width, depth) / 2;
        geometry.drum(x, z, ratio, ratio, streetHeight, height - 5);
        apply();
        geometry.drum(x, z, ratio * 1.07, ratio * 1.07, height - 5, height - 3.6);
        geometry.skin(style);
        geometry.drum(x, z, ratio * .8, ratio * .8, height - 3.6, height);
        apply2("#ffc27a", 1.3, .7);
        geometry.drum(x, z, ratio * .86, ratio * .86, height, height + .7);
        apply();
        geometry.drum(x, z, .35, .1, height, height + ratio * 1.6, 5);
        height2 = height + ratio * 1.6;
        break;
      }
    case "stack":
      {
        let streetHeight3 = streetHeight;
        let result = height - 30;
        for (let index = 0; index < 4; index++) {
          geometry.box(x + random.range(-.1, .1) * width, z + random.range(0, .1) * depth, width * random.range(.82, 1), depth, streetHeight3, result);
          streetHeight3 = result;
          result = index === 2 ? height : result + 30 / 4 + random.range(-1, 1);
        }
        break;
      }
    case "twin":
      {
        geometry.box(x - width * .27, z, width * .44, depth, streetHeight, height);
        geometry.box(x + width * .27, z - depth * .1, width * .42, depth, streetHeight, height - width * .55);
        apply();
        geometry.box(x, z - .5, width * .16, depth * .7, streetHeight, height - width * .3);
        apply2("#ff9a5c", 1.2, .6);
        geometry.box(x - width * .27, z, width * .45, depth * 1.01, height - 1.2, height - .7);
        break;
      }
    case "spire":
      {
        geometry.box(x, z, width, depth, streetHeight, height - width * .62);
        geometry.box(x, z, width * .72, depth * .72, height - width * .62, height - width * .4);
        geometry.skin({
          color: "#ff8a58",
          win: "light",
          glow: .85,
          team: .9,
          bay: 1,
          floor: width * .24
        });
        geometry.drum(x, z, width * .24, width * .24, height - width * .4, height - width * .18, 12);
        apply3(matches ? 18 : 10, width * .29, null, width * .028, height - width * .4, height - width * .18);
        geometry.skin({
          color: "#2c6a78"
        });
        geometry.drum(x, z, width * .35, width * .3, height - width * .18, height - width * .12, 12);
        geometry.drum(x, z, width * .3, width * .12, height - width * .12, height + width * .06, 12);
        geometry.drum(x, z, width * .06, .1, height + width * .06, height + width * .55, 6);
        height2 = height + width * .55;
        break;
      }
    case "fin":
      {
        geometry.box(x, z, width, depth, streetHeight, height - 5);
        apply();
        geometry.box(x, z + depth / 2 - .4, width, .8, height - 5, height);
        for (let index2 = 0; index2 < 5; index2++) {
          geometry.box(x - width / 2 + (index2 + .5) * (width / 5), z, .5, depth, height - 5, height - 1);
        }
        break;
      }
    case "crown":
      {
        geometry.box(x, z, width, depth, streetHeight, height - 7);
        geometry.skin({
          color: "#2fc9b8",
          win: "light",
          glow: .8,
          team: 1,
          bay: 1,
          floor: 5.6
        });
        geometry.box(x, z, width * .86, depth * .86, height - 7, height - 1.4);
        const rounded = Math.round(width / 1.1);
        apply();
        for (let index3 = 0; index3 <= rounded; index3++) {
          geometry.box(x - width / 2 + index3 / rounded * width, z + depth / 2 - .2, .32, .6, height - 7, height - 1.4);
        }
        geometry.box(x, z, width * 1.04, depth * 1.04, height - 1.4, height);
        break;
      }
    default:
      geometry.box(x, z, width, depth, streetHeight, height);
  }
  if (matches && (seed === "slab" || seed === "flat" || seed === "stack")) {
    apply();
    geometry.box(x + random.range(-.25, .25) * width, z, width * random.range(.2, .4), depth * .4, height, height + random.range(2, 3.6));
    const value8 = x + random.range(-.36, .36) * width;
    geometry.skin({
      color: "#4a2f3c"
    });
    geometry.drum(value8, z + depth * .25, 1.3, 1.25, height + 1.6, height + 4, 9);
    geometry.drum(value8, z + depth * .25, 1.45, .1, height + 4, height + 5, 9);
    apply();
    geometry.box(value8, z + depth * .25, 1.4, 1.4, height, height + 1.6);
    if (random.chance(.7)) {
      const value9 = x + random.range(-.4, .4) * width;
      geometry.drum(value9, z, .16, .06, height, height + 9, 4);
      height2 = height + 9;
      for (const item3 of [5, 6.4, 7.6]) {
        geometry.box(value9, z, 1.6 - (item3 - 5) * .3, .1, height + item3, height + item3 + .1);
      }
    }
  }
  return [x, height2, z];
}
const cityBillboards = [{
  art: "nine",
  at: [28.4, 4.15, -50],
  h: 5.3,
  delay: .1,
  team: 1.4,
  level: .9
}, {
  art: "cirrus",
  at: [44.4, 11.5, -61],
  h: 15,
  delay: .12,
  team: .9,
  level: .8
}, {
  art: "gA",
  at: [-9.9, 9.6, -57],
  h: 11,
  delay: .14,
  team: .9
}, {
  art: "baths",
  at: [-9.9, -7.5, -57],
  h: 9.5,
  delay: .14
}, {
  art: "gD",
  at: [-11, 3.4, -96],
  h: 13,
  delay: .24,
  level: .9
}, {
  art: "kite",
  at: [-11, -14, -96],
  h: 12,
  delay: .24
}, {
  art: "gB",
  at: [-10.2, 13, -136],
  h: 15,
  delay: .34,
  team: .8
}, {
  art: "gC",
  at: [10.4, -8.5, -64],
  h: 9.5,
  delay: .16,
  faulty: true
}, {
  art: "perch",
  at: [11, 21.4, -102],
  h: 11.5,
  delay: .27,
  team: .8
}, {
  art: "cirrus",
  at: [10.8, -15, -102],
  h: 13,
  delay: .27
}, {
  art: "gA",
  at: [11.6, 7, -148],
  h: 15,
  delay: .38
}, {
  art: "gD",
  at: [11.6, -12, -148],
  h: 15,
  delay: .38
}, {
  art: "gB",
  at: [11.4, 9, -196],
  h: 17,
  delay: .5
}, {
  art: "gC",
  at: [-11.6, -4, -184],
  h: 17,
  delay: .46
}, {
  art: "tea",
  at: [22.9, 4.5, -65.5],
  h: 1.6,
  delay: .16
}, {
  art: "updraft",
  at: [-25.4, 10.6, -57.5],
  h: 2.5,
  delay: .14,
  team: .8
}, {
  art: "row",
  at: [-44.5, 6.4, -69.5],
  h: 2.6,
  delay: .2
}, {
  art: "noonmoth",
  at: [-52.5, 10, -45.5],
  h: 3,
  delay: .15,
  faulty: true
}, {
  art: "sigh",
  at: [47.4, 11, 12],
  h: 3.4,
  ry: -Math.PI / 2,
  delay: .15,
  team: 1
}, {
  art: "gA",
  at: [46.5, 7, 3],
  h: 9,
  ry: -Math.PI / 2,
  delay: .15
}, {
  art: "dumpling",
  at: [-50.5, 14.2, -20],
  h: 3.6,
  ry: Math.PI / 2,
  delay: .15,
  team: 1
}, {
  art: "baths",
  at: [-48.8, 11, 13],
  h: 11,
  ry: Math.PI / 2,
  delay: .15
}, {
  art: "tea",
  at: [6, 8.2, 56.5],
  h: 3,
  ry: Math.PI,
  delay: .15
}];
function buildSkyline(court) {
  const seededRandom = new SeededRandom("halloran");
  const towerGeometry = new TowerGeometry(seededRandom);
  const items = [];
  const items2 = ["punched", "ribbon", "office", "fins", "balcony"];
  const apply = (value12 = {}) => ({
    color: varyColor(seededRandom.pick(towerColors), seededRandom, .012, .05, .02),
    win: seededRandom.pick(items2),
    lit: seededRandom.range(.3, .52),
    bay: seededRandom.range(1.35, 2.1),
    floor: seededRandom.range(2, 2.6),
    ...value12
  });
  for (const skylineBlock of skylineBlocks) {
    const dz = cityView.z - skylineBlock.z;
    const value = Math.tan(skylineBlock.a[0] * skylineRadians) * dz;
    const value2 = Math.tan(skylineBlock.a[1] * skylineRadians) * dz;
    const value3 = skylineBlock.d ?? 20;
    const ratio = (value + value2) / 2;
    items.push(addTower(towerGeometry, seededRandom, ratio, skylineBlock.z - value3 / 2, value2 - value, value3, cityView.y + Math.tan(skylineBlock.up * skylineRadians) * Math.hypot(ratio, dz), skylineBlock.shape ?? "slab", apply(skylineBlock.skin)));
  }
  const items3 = ["slab", "slab", "deco", "glass", "round", "stack", "twin", "flat", "spire", "fin", "crown"];
  for (const [item, item2, item3, item4] of [[128, 7.6, 2.4, 6.2], [178, 5.6, 2.2, 6.6], [236, 4.3, 2, 6.4], [300, 3.4, 1.8, 5.8], [352, 2.7, 1.6, 4.6]]) {
    for (let index = -176 + seededRandom.range(0, item2); index < 180; index += item2 * seededRandom.range(.85, 1.35)) {
      const value4 = index * skylineRadians;
      const value5 = Math.sin(value4) * item * seededRandom.range(.95, 1.05);
      const value6 = -Math.cos(value4) * item * seededRandom.range(.95, 1.05);
      const value7 = item * item2 * skylineRadians * seededRandom.range(.62, .95);
      if (value6 < 0 && Math.abs(value5) - value7 / 2 < 11 + .012 * item) {
        continue;
      }
      const value8 = item3 + (item4 - item3) * Math.pow(seededRandom.next(), 1.5) * (.75 + .5 * Math.sin(index * .13 + item) ** 2);
      addTower(towerGeometry, seededRandom, value5, value6, value7, value7 * seededRandom.range(.7, 1.1), cityView.y + Math.tan(value8 * skylineRadians) * item, seededRandom.pick(items3), apply({
        lit: seededRandom.range(.3, .5)
      }));
    }
  }
  for (const [item5, item6, item7, item8, item9, item10, win] of [[62, -14, 20, 18, 26, "deco", "punched"], [56, 12, 18, 22, 9, "slab", "balcony"], [70, 40, 26, 24, 34, "glass", "office"], [48, 58, 22, 20, 14, "round", "fins"], [-60, -20, 20, 20, 12, "crown", "ribbon"], [-58, 18, 18, 22, 30, "spire", "punched"], [-66, 46, 24, 22, 16, "twin", "office"], [-40, 64, 22, 18, 24, "deco", "punched"], [6, 66, 30, 18, 12, "slab", "balcony"], [28, 78, 20, 20, 30, "glass", "office"], [-14, 84, 22, 20, 36, "spire", "punched"]]) {
    items.push(addTower(towerGeometry, seededRandom, item5, item6, item7, item8, item9, item10, apply({
      win
    })));
  }
  addSkyway(court, towerGeometry);
  for (const [item11, item12, item13] of [[-12, -112, 26], [3.2, -164, 28]]) {
    towerGeometry.start(0, item12);
    towerGeometry.skin({
      color: "#3a2a66",
      win: "ribbon",
      lit: .8,
      bay: 1.6,
      floor: 2.2
    });
    towerGeometry.box(0, item12, item13, 5, item11, item11 + 4.4);
    towerGeometry.skin({
      color: "#2a2050"
    });
    towerGeometry.box(0, item12, item13, 5.6, item11 - .8, item11);
    towerGeometry.box(0, item12, item13, 5.6, item11 + 4.4, item11 + 5);
  }
  addRadioMast(court, towerGeometry);
  for (const [item14, item15, item16] of [[-10.9, 1.4, -1], [11.2, 1.3, 1]]) {
    const ratio2 = (item14 - cableRoute.from[0]) / (cableRoute.to[0] - cableRoute.from[0]);
    const value9 = cableRoute.from[1] + (cableRoute.to[1] - cableRoute.from[1]) * ratio2 - cableRoute.sag * 4 * ratio2 * (1 - ratio2);
    const value10 = cableRoute.from[2] + (cableRoute.to[2] - cableRoute.from[2]) * ratio2;
    towerGeometry.start(item14, value10, .17);
    towerGeometry.skin({
      color: "#2a2050"
    });
    towerGeometry.box(item14, value10, item15, 6.4, value9 - 4.6, value9 - 4.1);
    towerGeometry.box(item14, value10, item15 * 1.15, 6.8, value9 + .7, value9 + 1.3);
    towerGeometry.skin({
      color: "#3a2a66",
      win: "office",
      lit: 1,
      bay: 1.45,
      floor: 2.4
    });
    towerGeometry.box(item14 + item16 * .45, value10, .5, 5.8, value9 - 4.1, value9 + .7);
    towerGeometry.skin({
      color: roofPalette.pink,
      win: "light",
      glow: 1.4,
      team: 1
    });
    towerGeometry.box(item14, value10, item15 * 1.18, 6.9, value9 + .9, value9 + 1.1);
  }
  towerGeometry.start(56, 12);
  towerGeometry.skin({
    color: "#1d1740"
  });
  for (let index2 = 5.7; index2 < 19; index2 += 3.15) {
    towerGeometry.box(47.7, index2, .24, .24, 9, 12.3);
  }
  towerGeometry.box(47.7, 12, .2, 13, 9.5, 9.7);
  const entry = {
    value: 0
  };
  const uRing = {
    value: new Vector3(-99, 0, 0)
  };
  const value11 = court.own(new ShaderMaterial({
    name: "towers",
    fog: false,
    toneMapped: false,
    uniforms: {
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uDark: entry,
      uRing
    },
    vertexShader: `
      attribute vec3 aTone; attribute vec2 aCell; attribute vec4 aA, aB; varying vec3 vW, vN, vTone; varying vec2 vCell; flat varying vec4 fA, fB;
      void main() { vW = position; vN = normal; vTone = aTone; vCell = aCell; fA = aA; fB = aB; gl_Position = projectionMatrix * viewMatrix * vec4( position, 1.0 ); }`,
    fragmentShader: towerShader
  }));
  addCitySigns(court, entry, cityBillboards);
  for (const item17 of towerGeometry.meshes(value11)) {
    court.add(item17, {
      box: item17.userData.cullBox,
      reflect: false
    });
  }
  items.forEach((item18, index3) => {
    if (item18[1] > 9) {
      addHalo(court, [item18[0], item18[1] + .4, item18[2]], 1 + Math.hypot(item18[0], item18[2]) * .017, "#ff3522", 1.2, {
        fx: "blink",
        phase: index3 * .37 % 1,
        survives: 1,
        core: 1
      });
    }
  });
  let result = -1;
  return {
    dark: entry,
    ripple(value12) {
      uRing.value.set(6, Math.max(value12, uRing.value.y * .6), 0);
    },
    update(value12) {
      if (result < 0) {
        result = value12.lightsOut;
      }
      const value13 = value12.lightsOut - result;
      result += Math.max(-value12.dt / 1.5, Math.min(value12.dt / 2.1, value13));
      entry.value = result;
      const point = uRing.value;
      if (point.y > .002) {
        point.x += value12.dt * (70 + point.x * .35);
        point.y *= Math.exp(-value12.dt * (point.x > 330 ? 4 : .32));
      } else {
        point.y = 0;
      }
    }
  };
}
function addSkyway(court, geometry) {
  geometry.start(0, -120);
  geometry.skin({
    color: "#2a1a2e",
    win: "road"
  });
  geometry.lid(-12, -372, 12, -28, -62);
  const items = [0, -61, -368];
  for (const [item, color, speed, item2] of [[-4.6, "#fff0cf", 15, 1], [-2.2, "#fff0cf", 19, 1], [2.2, "#ff4a35", 18, -1], [4.6, "#ff4a35", 14, -1]]) {
    const items2 = [item, -61, -40];
    const items3 = [item + items[0], items[1], items[2]];
    addMovingLights(court, {
      from: item2 > 0 ? items3 : items2,
      to: item2 > 0 ? items2 : items3,
      count: 26,
      speed,
      size: .8,
      color,
      intensity: 2.2,
      survives: 1
    });
  }
  const value = -3.2;
  const value2 = -212;
  geometry.start(0, value2);
  geometry.skin({
    color: "#3a2a55"
  });
  geometry.box(0, value2, 330, 7, value - 1.6, value);
  for (let index = -162.5; index <= 162.5; index += 25) {
    geometry.box(index, value2, 2.4, 4, streetHeight, value - 1.6);
  }
  geometry.skin({
    color: "#ffb765",
    win: "light",
    glow: 2.4
  });
  for (let index2 = -160; index2 <= 160; index2 += 10) {
    geometry.box(index2, value2 + 3.4, .35, .35, value + 3.6, value + 4);
  }
  addMovingLights(court, {
    from: [-164, value + 1, value2 + 1],
    to: [164, value + 1, value2 + 1],
    count: 34,
    speed: 17,
    size: .8,
    color: "#fff0cf",
    back: "#ff4a35",
    lane: 3,
    intensity: 2,
    survives: 1
  });
}
function addRadioMast(court, geometry) {
  const [aerialTip2, aerialTip3, aerialTip4] = aerialTip;
  geometry.start(aerialTip2, aerialTip4, .97);
  geometry.skin({
    color: "#5a3a72"
  });
  geometry.drum(aerialTip2, aerialTip4, 4.4, 1.7, streetHeight, 34, 8);
  geometry.drum(aerialTip2, aerialTip4, 1.7, .9, 34, aerialTip3 - 16, 8);
  geometry.drum(aerialTip2, aerialTip4, .5, .2, aerialTip3 - 16, aerialTip3, 5);
  for (const [item, item2] of [[34, 6.2], [45, 4.2]]) {
    geometry.skin({
      color: "#4a3168"
    });
    geometry.drum(aerialTip2, aerialTip4, item2 * .45, item2, item - 2.6, item, 14);
    geometry.skin({
      color: "#ffd09a",
      win: "light",
      glow: 1.7,
      team: 1.6
    });
    geometry.drum(aerialTip2, aerialTip4, item2 * 1.01, item2 * 1.01, item, item + .9, 14);
    geometry.skin({
      color: "#4a3168"
    });
    geometry.drum(aerialTip2, aerialTip4, item2, item2 * .4, item + .9, item + 2.6, 14);
  }
  addHalo(court, [aerialTip2, aerialTip3, aerialTip4], 9, "#ff3522", 2, {
    fx: "blink",
    survives: 1,
    core: 1
  });
}
const fireworkSlots = 7;
const fireworkLifetime = 2.6;
const fireworkRadians = Math.PI / 180;
function addFireworks(court) {
  const value = court.quality.detail > 0 ? 170 : 90;
  const instancedBufferGeometry = new InstancedBufferGeometry();
  instancedBufferGeometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  instancedBufferGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  const float32Array = new Float32Array(fireworkSlots * value * 4);
  const float32Array2 = new Float32Array(fireworkSlots * value * 2);
  for (let index = 0; index < fireworkSlots * value; index++) {
    const value2 = index % value;
    const value3 = 1 - 2 * (value2 + .5) / value;
    const magnitude = Math.sqrt(1 - value3 * value3);
    const value4 = value2 * 2.39996;
    float32Array.set([Math.cos(value4) * magnitude, value3, Math.sin(value4) * magnitude, value2 % 3 ? court.rng.range(.92, 1.04) : court.rng.range(.45, .55)], index * 4);
    float32Array2.set([Math.floor(index / value), value2 ? court.rng.range(.05, 1) : 0], index * 2);
  }
  instancedBufferGeometry.setAttribute("aDir", new InstancedBufferAttribute(float32Array, 4));
  instancedBufferGeometry.setAttribute("aOwn", new InstancedBufferAttribute(float32Array2, 2));
  instancedBufferGeometry.instanceCount = fireworkSlots * value;
  const value5 = Array.from({
    length: fireworkSlots
  }, () => new Vector4(0, 0, 0, -100));
  const value6 = Array.from({
    length: fireworkSlots
  }, () => new Vector4());
  const mesh = new Mesh(instancedBufferGeometry, court.own(new ShaderMaterial({
    name: "fireworks",
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    fog: false,
    toneMapped: false,
    uniforms: {
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uAt: {
        value: value5
      },
      uTint: {
        value: value6
      }
    },
    vertexShader: `
      attribute vec4 aDir; attribute vec2 aOwn; uniform vec4 uAt[ ${fireworkSlots} ], uTint[ ${fireworkSlots} ]; uniform float uTime, uLightsOut; uniform vec3 uLightsColor; varying vec2 vQ; varying vec4 vC;
      ${latticeNoiseGLSL}
      void main() {
        int id = int( aOwn.x + 0.5 ); vec4 s = uAt[ id ], k = uTint[ id ]; float t = uTime - s.w, a = clamp( t / ${fireworkLifetime.toFixed(1)}, 0.0, 1.0 ), flash = step( aOwn.y, 0.001 );
        // Thrown hard into thick air: it opens at once, hangs, and rains down.
        const float DRAG = 2.6; float e = ( 1.0 - exp( -DRAG * t ) ) / DRAG, v = k.w * DRAG * aDir.w;
        vec3 p = s.xyz + aDir.xyz * v * e, w = aDir.xyz * v * exp( -DRAG * t ); p.y -= 1.9 * t * t; w.y -= 3.8 * t;
        vec4 q = viewMatrix * vec4( p, 1.0 ); vec2 ax = ( viewMatrix * vec4( w, 0.0 ) ).xy; float len = length( ax ); ax = len > 1e-4 ? ax / len : vec2( 0.0, 1.0 );
        float px = -q.z * 0.0013;
        q.xy += mix( vec2( ax.y, -ax.x ) * position.x * max( 0.12, px ) + ax * position.y * ( 0.2 + len * 0.13 ), position.xy * k.w * 2.2, flash );
        float glow = mix( pow( 1.0 - a, 1.3 ) * ( 1.0 - 0.7 * smoothstep( 0.45, 0.9, a ) * step( 0.5, kHash( floor( uTime * 18.0 ) + aOwn.y * 91.0 ) ) ), 0.3 * exp( -t * 4.5 ), flash );
        vec3 hue = mix( k.rgb, vec3( 1.0, 0.9, 0.75 ), aDir.w < 0.7 ? 0.75 : 0.25 * ( 1.0 - a ) );
        vC = vec4( mix( hue, uLightsColor, 0.7 * uLightsOut ) * glow * 3.4, flash ); vQ = position.xy;
        gl_Position = t < 0.0 || a >= 1.0 ? vec4( 2.0, 2.0, 2.0, 1.0 ) : projectionMatrix * q;
      }`,
    fragmentShader: "precision highp float; varying vec2 vQ; varying vec4 vC; void main() { float d = max( 0.0, 1.0 - length( vQ ) ); gl_FragColor = vec4( vC.rgb * mix( min( 1.0, d * 2.0 ), d * d, vC.a ), 1.0 ); }"
  })));
  mesh.name = "fireworks";
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = 11;
  mesh.visible = false;
  court.add(mesh, {
    reflect: false
  });
  const values = [roofPalette.pink, roofPalette.mint, roofPalette.amber, roofPalette.cloud, roofPalette.coral].map(item => newColor(item));
  let result = 0;
  let result2 = -100;
  return {
    launch() {
      const value7 = result++ % fireworkSlots;
      const value8 = (-40 + result * 29 % 74) * fireworkRadians;
      const value9 = (13 + result * 17 % 11) * fireworkRadians;
      const value10 = 95 + result * 31 % 40;
      result2 = sharedSceneUniforms.uTime.value;
      value5[value7].set(Math.sin(value8) * value10, 3 + Math.tan(value9) * value10, -Math.cos(value8) * value10, result2);
      const color = values[result * 3 % values.length];
      value6[value7].set(color.r, color.g, color.b, value10 * (.13 + .02 * (result % 4)));
    },
    update() {
      const value7 = sharedSceneUniforms.uTime.value - result2;
      mesh.visible = value7 >= 0 && value7 < fireworkLifetime;
    }
  };
}
const cloudHalfWidth = 80;
const cloudElevation = [-1, 35];
const cloudBanks = [[-52, 7.5, 17, 12], [54, 8.5, 18, 13], [-24, 9, 15, 10], [27, 7, 17, 11.5], [-68, 3.2, 12, 6.5], [70, 3.8, 13, 7], [-9, 5.2, 9, 5.2], [11.5, 4.4, 8.5, 5.4], [-38, 3, 10, 5.2]];
const puffsPerBank = 23;
function puffTexture() {
  const seededRandom = new SeededRandom("nine");
  const float32Array = new Float32Array((puffsPerBank + 1) * cloudBanks.length * 4);
  cloudBanks.forEach(([item, item2, item3, item4], index) => {
    const value = index * (puffsPerBank + 1) * 4;
    float32Array.set([item, item2, item3 * 1.25, item4 * 1.35], value);
    const value2 = seededRandom.range(-.35, .35);
    for (let index2 = 0; index2 < puffsPerBank; index2++) {
      const value3 = index2 % 11 / 10 * 2 - 1;
      const value4 = index2 < 11 ? 0 : index2 < 19 ? 1 : 2;
      const value5 = value4 === 0 ? value3 : value4 === 1 ? (index2 - 11) / 7 * 1.5 - .75 : (index2 - 19) / 3 * .7 - .35;
      const maxValue = Math.max(0, 1 - (value5 - value2) * (value5 - value2) * 1.15);
      const value6 = item4 * (value4 === 0 ? .17 + .17 * maxValue : value4 === 1 ? .2 + .1 * maxValue : .23) * seededRandom.range(.8, 1.2);
      const value7 = item + value5 * item3 * .88 + seededRandom.gauss() * item3 * .03;
      const value8 = item2 + (value4 === 0 ? value6 * .72 : value4 === 1 ? item4 * (.24 + .24 * maxValue) : item4 * (.52 + .2 * maxValue)) + seededRandom.gauss() * item4 * .03;
      float32Array.set([value7, value8, value6, seededRandom.range(-.25, .25) * value6], value + (index2 + 1) * 4);
    }
  });
  const dataTexture = new DataTexture(float32Array, puffsPerBank + 1, cloudBanks.length, RGBAFormat, FloatType);
  dataTexture.needsUpdate = true;
  return dataTexture;
}
function addHeavens(court, uniforms, clouds) {
  const matches = court.quality.detail > 0;
  const value = court.own(puffTexture());
  const value2 = court.own(uniforms.add({
    w: matches ? 4096 : 2048,
    h: matches ? 922 : 461,
    aniso: 1,
    uniforms: {
      tPuff: {
        value
      }
    },
    frag: `
      uniform sampler2D tPuff; const vec2 FAR = vec2( 1e5 );
      // Round heads with sharp creases between them.
      float heads( vec2 p ) { float a = kVoro( p, FAR, 0.9 ).x, b = kVoro( p * 2.3 + 4.0, FAR, 0.9 ).x; return 1.0 - 0.8 * a * a - 0.16 * b * b; }
      void main() {
        vec2 p = vec2( mix( ${(-cloudHalfWidth).toFixed(1)}, ${cloudHalfWidth.toFixed(1)}, vUv.x ), mix( ${cloudElevation[0].toFixed(1)}, ${cloudElevation[1].toFixed(1)}, vUv.y ) );
        vec2 q = p + ( vec2( kFbm( p * 0.3, FAR, 4 ), kFbm( p * 0.3 + 31.0, FAR, 4 ) ) - 0.5 ) * vec2( 3.0, 2.0 );
        vec3 N = vec3( 0.0, 0.0, 1.0 ); float A = 0.0, H = 0.0;
        for ( int i = 0; i < ${cloudBanks.length} * K_ONE; i++ ) {
          vec4 b = texelFetch( tPuff, ivec2( 0, i ), 0 ); if ( abs( q.x - b.x ) > b.z || q.y < b.y - 1.5 || q.y > b.y + b.w ) continue;
          vec3 n = vec3( 0.0 ); float W = 0.0, s = -1.0;
          for ( int k = 1; k <= ${puffsPerBank} * K_ONE; k++ ) {
            vec4 u = texelFetch( tPuff, ivec2( k, i ), 0 ); vec2 d = ( q - u.xy ) / u.z; float f = 1.0 - dot( d, d ); s = max( s, f * u.z );
            if ( f <= 0.0 ) continue;
            float z = sqrt( f ), w = exp( ( z * u.z + u.w ) * 5.0 ); n += vec3( d, z ) * w; W += w;
          }
          if ( W <= 0.0 ) continue;
          n /= W; vec2 c = q * 0.4 + n.xy * 0.3 + float( i ) * 9.0, e = vec2( 0.05, 0.0 );
          float h0 = heads( c ); vec2 g = vec2( heads( c + e.xy ) - h0, heads( c + e.yx ) - h0 ) / e.x;
          n = normalize( n - vec3( g * 0.3, -0.02 ) );
          // Torn, almost level underside.
          float under = q.y - b.y + ( kNoise( q * vec2( 0.5, 1.4 ), FAR ) - 0.5 ) * 0.9, a = smoothstep( 0.0, 0.22, s - 1.1 * ( 1.0 - h0 ) ) * smoothstep( -0.1, 0.35, under );
          N = normalize( mix( N, n, a ) + vec3( 0.0, 0.0, 1e-3 ) ); H = mix( H, clamp( under / ( b.w * 0.72 ), 0.0, 1.0 ), a ); A = a + A * ( 1.0 - a );
        }
        // A little noise hides the steps of eight bits.
        outColor = vec4( N.xy * 0.5 + 0.5, H, A ) + ( kHash( gl_FragCoord.xy ) - 0.5 ) / 255.0;
      }`
  }));
  value2.texture.wrapS = MirroredRepeatWrapping;
  const value3 = court.own(new ShaderMaterial({
    name: "heavens",
    side: BackSide,
    fog: false,
    toneMapped: false,
    uniforms: {
      tClouds: {
        value: value2.texture
      },
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uDark: clouds
    },
    vertexShader: "varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 ); gl_Position = vec4( p.xy, p.w * 0.999999, p.w ); }",
    fragmentShader: `
      precision highp float;
      varying vec3 vDir; uniform sampler2D tClouds; uniform float uTime, uLightsOut, uDark; uniform vec3 uLightsColor;
      #define saturate( x ) clamp( x, 0.0, 1.0 )
      ${latticeNoiseGLSL}
      ${duskGLSL}
      // One star per cell of a grid on the sky, most cells empty.
      vec3 stars( vec2 p, float share, float gain ) {
        vec2 id = floor( p ), f = fract( p ) - 0.5; vec3 h = kHash3( id + 7.0 ); float mag = pow( h.z, 7.0 ), aa = max( fwidth( p.y ), 1e-4 ), d = length( f - ( h.xy - 0.5 ) * 0.6 );
        float tw = 0.72 + 0.28 * sin( uTime * ( 1.2 + h.x * 3.0 ) + h.y * 40.0 );
        return mix( vec3( 1.0, 0.84, 0.70 ), vec3( 0.72, 0.84, 1.0 ), h.x ) * smoothstep( aa * 1.25 + 0.05 * mag, 0.0, d ) * ( 0.10 + 2.6 * mag ) * step( 1.0 - share, h.y ) * tw * gain;
      }
      // The transmitter at the end of the avenue turns two long lights over the city: how close does this line of sight come to them?
      float beam( vec3 r ) {
        const vec3 T = vec3( ${aerialTip[0].toFixed(1)}, ${(aerialTip[1] - 3).toFixed(1)}, ${(aerialTip[2] - 10).toFixed(1)} ); float q = uTime * 0.33; vec3 d = vec3( cos( q ), 0.0, sin( q ) ), n = cross( r, d );
        float k = max( dot( n, n ), 1e-3 ), t = abs( dot( T, cross( r, n ) ) / k ), s = dot( T, cross( d, n ) ) / k, w = 1.4 + 0.05 * t, off = dot( T, n ) / sqrt( k ) / w;
        return exp( -off * off ) * smoothstep( 0.0, 30.0, s ) * exp( -t / 150.0 ) * min( 1.0 / sqrt( k ), 3.0 ) / sqrt( w );
      }
      void main() {
        vec3 r = normalize( vDir );
        float az = degrees( atan( r.x, -r.z ) ), el = degrees( asin( clamp( r.y, -1.0, 1.0 ) ) );
        // Two depths of drift, slow enough to doubt it.
        vec2 uv = vec2( ( az + uTime * 0.018 ) / ${(2 * cloudHalfWidth).toFixed(1)} + 0.5, ( el - ${cloudElevation[0].toFixed(1)} ) / ${(cloudElevation[1] - cloudElevation[0]).toFixed(1)} );
        vec4 t = el < ${(cloudElevation[1] - .2).toFixed(1)} ? texture2D( tClouds, uv ) : vec4( 0.5, 0.5, 0.0, 0.0 );
        vec3 N = vec3( t.xy * 2.0 - 1.0, 0.0 ); N.z = sqrt( saturate( 1.0 - dot( N.xy, N.xy ) ) );
        // The panorama turns over where it is mirrored.
        if ( fract( uv.x * 0.5 ) > 0.5 ) N.x = -N.x;
        float city = 1.0 - smoothstep( 0.25, 0.95, uDark ), night = mix( 1.0, 0.12, uLightsOut );

        // Lit from below by the streets and from behind by the last of the sun, in broad steps with soft borders, like gouache.
        float toward = exp( -abs( az ) / 34.0 ), under = saturate( 0.30 - N.y * 0.62 + 0.42 * ( 1.0 - t.b ) );
        under = mix( under, ( floor( under * 4.0 ) + smoothstep( 0.3, 0.7, fract( under * 4.0 ) ) ) / 4.0, 0.65 );
        vec3 top = ${linearRoofColor("#4b41a6", .8)} + ${linearRoofColor("#a08cf0", .35)} * smoothstep( 0.35, 0.95, N.y );
        vec3 col = mix( top, ${linearRoofColor("#a8479a", .95)}, smoothstep( 0.05, 0.5, under ) ) * night;
        vec3 fire = mix( ${linearRoofColor("#ff6480", .95)}, ${linearRoofColor("#ffa070", 1.15)}, toward );
        col = mix( col, fire, smoothstep( 0.42, 0.95, under ) * mix( 0.03, 1.0, city ) * mix( 0.95, 0.6, saturate( el / 30.0 ) ) );
        vec2 sun = normalize( vec2( -az * 0.6, -5.0 - el ) ); float rim = pow( 1.0 - N.z, 2.0 ) * saturate( dot( N.xy, sun ) * 0.8 + 0.4 );
        col += ${linearRoofColor("#ffb888", 1.3)} * rim * ( 0.2 + 1.1 * toward ) * mix( 0.1, 1.0, city ) * night;
        // Low clouds stand in the haze.
        col = mix( col, dusk( r ) * night, 0.5 * exp( -max( el, 0.0 ) / 5.5 ) );
        // Without the city they are ink with a silver edge.
        col = mix( col, ${nightBlue} * ( 0.35 + 0.9 * saturate( N.y ) ) + ${linearRoofColor("#9fc0ff", .16)} * pow( 1.0 - N.z, 3.0 ) * saturate( N.y + 0.3 ), smoothstep( 0.3, 1.0, uDark ) );
        float out1 = smoothstep( 0.35, 1.0, uDark ), a = t.a * smoothstep( -0.5, 2.5, el ) * mix( 0.97, 0.55, out1 );

        // A clear evening with its first stars, and what it looks like when no lamp is on below.
        vec3 sky = dusk( r ) * mix( 1.0, 0.05, uLightsOut ) + stars( vec2( az * 0.7, el ) * 0.42, 0.3, 0.9 ) * smoothstep( 14.0, 32.0, el ) * ( 1.0 - out1 );
        if ( out1 > 0.0 ) {
          vec3 deep = mix( ${linearRoofColor("#26449a", .16)}, ${linearRoofColor("#1a1c5e", .1)}, smoothstep( 0.0, 40.0, el ) );
          vec2 g = vec2( az * cos( radians( floor( el / 6.0 ) * 6.0 + 3.0 ) ), el );
          deep += stars( g * 0.95, 0.75, 1.0 ) + stars( g * 1.9 + 40.0, 0.6, 0.5 );
          // The river of stars that nobody in this city has ever seen.
          vec2 m = mat2( 0.86, 0.51, -0.51, 0.86 ) * vec2( az - 16.0, el - 14.0 ); float band = exp( -m.y * m.y / 70.0 ) * smoothstep( 3.0, 16.0, el );
          float dust = kFbm( m * vec2( 0.09, 0.2 ), vec2( 1e5 ), 5 );
          deep += mix( ${linearRoofColor("#3f5ab0")}, ${linearRoofColor("#a884b4")}, dust ) * band * smoothstep( 0.34, 0.72, dust ) * 0.6 + band * stars( g * 3.4 + 11.0, 0.8, 0.6 );
          sky = mix( sky, deep, out1 * smoothstep( -1.0, 6.0, el ) );
        }
        gl_FragColor = vec4( mix( sky, col, a ) + mix( ${linearRoofColor("#ffb08a", .3)}, uLightsColor * 0.42, uLightsOut ) * beam( r ), 1.0 );
      }`
  }));
  const mesh = new Mesh(new SphereGeometry(10, 48, 32), value3);
  mesh.name = "heavens";
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = 899;
  court.add(mesh, {
    reflect: false
  });
}
const rooftopInk = "#2b2444";
const rooftopBrick = "#6a5560";
const rooftopEdge = "#9a8790";
const festivalLights = ["#ffa648", "#ffbd6a", "#ffa648", "#ff8a42"];
const rooftopGlow = {
  intensity: .12,
  survives: 24,
  team: 1
};
function addSatelliteDish(court, at, yaw, radius = .42, height = .7, color = "#b9aecb", tilt = .6) {
  const value = court.std("metal");
  const value2 = court.std("satin");
  court.b.group({
    at,
    ry: yaw
  }, () => {
    value.pipe([0, 0, 0], [0, height, 0], .028, {
      color: roofPalette.steel,
      sides: 6
    });
    court.b.group({
      at: [0, height, .06],
      rot: [Math.PI / 2 - tilt, 0, 0]
    }, () => {
      const items = [[.02, .015], [radius * .4, .025], [radius * .75, .065], [radius, .115]];
      value2.lathe(items.map(([item2, item3]) => [item2, item3 * (radius / .42)]), {
        color,
        sides: 20
      });
      value2.lathe(items.slice().reverse().map(([item2, item3]) => [item2 + .008, (item3 - .014) * (radius / .42)]), {
        color: scaleColor(color, .6),
        sides: 20
      });
      const items2 = [0, radius * 1.05, 0];
      for (const item of [0, 2.1, 4.2]) {
        value.pipe([Math.sin(item) * radius * .9, radius * .4, Math.cos(item) * radius * .9], items2, .008, {
          color: roofPalette.steelDark,
          sides: 4
        });
      }
      value2.cyl(.035, .045, .09, {
        at: [0, radius * 1, 0],
        color: "#e8dcea",
        sides: 8
      });
    });
  });
}
function addAntenna(court, at, height, yaw) {
  const value = court.std("metal");
  court.b.group({
    at,
    ry: yaw
  }, () => {
    value.pipe([0, 0, 0], [0, height, 0], .022, {
      color: roofPalette.steel,
      sides: 5
    });
    value.pipe([-.75, height - .1, 0], [.75, height - .1, 0], .014, {
      color: "#8d83a6",
      sides: 4
    });
    for (let index = 0; index < 7; index++) {
      value.pipe([-.7 + index * .23, height - .1, -.18 - index * .045], [-.7 + index * .23, height - .1, .18 + index * .045], .008, {
        color: "#8d83a6",
        sides: 4
      });
    }
  });
}
function addRoofVent(court, at, radius = .24, height = .75) {
  court.std("metal").lathe([[radius * 1.3, 0], [radius * .8, .12], [radius * .7, height * .7], [radius * 1.5, height * .74], [radius * 1.5, height * .84], [radius * .9, height], [.01, height * 1.06]], {
    at,
    color: "#7d7398",
    sides: 14
  });
}
function addRoofSeat(court, at, yaw, width, color) {
  const value = court.std("matte");
  court.b.group({
    at,
    ry: yaw
  }, () => {
    value.box(width, .26, .86, {
      at: [0, .17, 0],
      color: scaleColor(color, .7),
      bevel: .05,
      foot: .4
    });
    for (const item of [-1, 1]) {
      value.box(width / 2 - .2, .17, .72, {
        at: [item * (width / 4 - .09), .37, .06],
        color,
        bevel: .06,
        jitter: .08
      });
      value.box(width / 2 - .2, .52, .2, {
        at: [item * (width / 4 - .09), .68, -.32],
        rot: [-.14, 0, 0],
        color,
        bevel: .07,
        jitter: .08
      });
      value.box(.22, .62, .88, {
        at: [item * (width / 2 - .1), .31, 0],
        color: scaleColor(color, .86),
        bevel: .08,
        foot: .4
      });
    }
    value.box(width, .84, .16, {
      at: [0, .44, -.42],
      color: scaleColor(color, .8),
      bevel: .06,
      foot: .4
    });
  });
}
const collarOutline = [[-.12, 0], [-.07, -.13], [0, -.17], [.07, -.13], [.12, 0], [.24, 0], [.26, -.2], [.33, -.3], [.35, -.86], [-.35, -.86], [-.33, -.3], [-.26, -.2], [-.24, 0]];
const jerseyOutline = [[-.12, 0], [0, -.06], [.12, 0], [.3, -.03], [.52, -.26], [.4, -.38], [.3, -.27], [.3, -.8], [-.3, -.8], [-.3, -.27], [-.4, -.38], [-.52, -.26], [-.3, -.03]];
const shortsOutline = [[-.27, 0], [.27, 0], [.36, -.52], [.05, -.56], [0, -.26], [-.05, -.56], [-.36, -.52]];
function hangTeamKit(court, from, to, sag, design) {
  const value = court.std("cloth");
  const values = addClothesline(court, from, to, {
    sag,
    r: .007,
    color: "#b9a9c4"
  });
  const ry = Math.atan2(-(to[2] - from[2]), to[0] - from[0]);
  const seededRandom = new SeededRandom(`${design}${from[2]}`);
  [...design].forEach((item, index) => {
    const value2 = (index + .5) / design.length * (values.length - 1);
    const rounded = Math.floor(value2);
    const value3 = value2 - rounded;
    const at = [values[rounded][0] + (values[rounded + 1][0] - values[rounded][0]) * value3, values[rounded][1] + (values[rounded + 1][1] - values[rounded][1]) * value3, values[rounded][2] + (values[rounded + 1][2] - values[rounded][2]) * value3];
    const sway = (first, second) => Math.max(0, -second) * .8;
    const options = {
      sway,
      crease: 90,
      scale: seededRandom.range(.98, 1.12)
    };
    court.b.group({
      at,
      ry
    }, () => {
      if (item === "S") {
        const value4 = seededRandom.range(.85, 1.1);
        const value5 = seededRandom.range(1, 1.45);
        const [value6, value7] = seededRandom.pick([["#a08cba", "#8f79ab"], ["#c08a74", "#a8705f"], ["#5f8f92", "#4f7c82"], ["#b59a72", "#9c815d"]]);
        for (let index2 = 0; index2 < 5; index2++) {
          value.plane(value4 / 5, value5, {
            at: [(index2 - 2) * (value4 / 5), -value5 / 2, 0],
            color: index2 % 2 ? value6 : value7,
            seg: .28,
            sway: (first, second) => Math.max(0, value5 / 2 - second) * .7
          });
        }
      } else if (item === "J") {
        value.prism(collarOutline, .03, {
          ...options,
          color: index % 3 ? "#6236c0" : "#26a58c"
        });
        for (const item2 of [-1, 1]) {
          value.box(.035, .52, .036, {
            at: [item2 * .31, -.6, 0],
            color: index % 3 ? "#26a58c" : "#6236c0",
            sway
          });
        }
        value.box(.68, .05, .036, {
          at: [0, -.8, 0],
          color: "#d8c8dc",
          sway
        });
      } else {
        if (item === "T") {
          value.prism(jerseyOutline, .03, {
            ...options,
            color: seededRandom.pick(["#b8862f", "#b04a62", "#9a8fae"])
          });
        } else {
          value.prism(shortsOutline, .04, {
            ...options,
            color: seededRandom.pick(["#4a2f8c", "#1f7a70", "#b8862f"])
          });
        }
      }
      for (const item3 of [-.17, .17]) {
        court.std("satin").box(.02, .08, .03, {
          at: [item3, 0, 0],
          color: "#d9a05a",
          seg: 9
        });
      }
    });
  });
}
function addBleachers(court, at, yaw, width) {
  const value = court.std("wood");
  const value2 = court.std("metal");
  court.b.group({
    at,
    ry: yaw
  }, () => {
    for (let index = 0; index < 3; index++) {
      const value3 = .43 + index * .42;
      const value4 = -index * .8;
      for (const item of [-.13, .13]) {
        value.box(width, .04, .24, {
          at: [0, value3, value4 + item],
          color: "#6f4a5a",
          jitter: .12,
          bevel: .008,
          seg: 1.4
        });
      }
      if (index) {
        value.box(width, .035, .34, {
          at: [0, value3 - .42, value4 + .36],
          color: "#4d3a56",
          jitter: .1,
          seg: 1.4
        });
      }
      court.std("matte").box(width, value3 - .05, .03, {
        at: [0, (value3 - .05) / 2, value4 - .26],
        color: "#1c1636",
        seg: 1.4
      });
      for (let index2 = -width / 2 + .15; index2 <= width / 2; index2 += (width - .3) / 3) {
        value2.pipe([index2, 0, value4], [index2, value3 - .02, value4], .022, {
          color: roofPalette.steel,
          sides: 5
        });
      }
    }
  });
}
const rooftopSupports = hoop => {
  const {
    c: hoop2,
    fixed,
    arm
  } = hoop;
  const value = 15.1;
  const value2 = .27;
  const value3 = 8.8;
  const apply = value12 => value12 < 4.35 ? hoop.steel : Math.floor((value12 - 4.35) / 1.1) % 2 ? "#e9dfe4" : "#e2553f";
  const value4 = .55;
  const apply2 = (first, second) => [value + (first % 3 === 0 ? -value2 : value2), second, first < 2 ? -value2 : value2];
  for (let index = 0; index < 16; index++) {
    const value5 = index * value4;
    const minValue = Math.min(value3, value5 + value4);
    const color = apply(value5 + .1);
    for (let index2 = 0; index2 < 4; index2++) {
      fixed.pipe(apply2(index2, value5), apply2(index2, minValue), .032, {
        color,
        sides: 6,
        cap: false
      });
      fixed.pipe(apply2(index2, minValue), apply2((index2 + 1) % 4, minValue), .014, {
        color,
        sides: 4,
        cap: false
      });
      fixed.pipe(apply2(index2, index % 2 ? value5 : minValue), apply2((index2 + 1) % 4, index % 2 ? minValue : value5), .013, {
        color,
        sides: 4,
        cap: false
      });
    }
  }
  fixed.pipe([value, value3, 0], [value, value3 + .9, 0], .025, {
    color: hoop.steel,
    sides: 6
  });
  hoop2.std("glow").sphere(.09, {
    at: [value, value3 + .95, 0],
    color: newColor("#ff3a24").multiplyScalar(3),
    sides: 10,
    fx: "blink",
    phase: hoop.side * .5,
    survives: 1
  });
  addHalo(hoop2, hoop2.b.world([value, value3 + .95, 0]), 1.3, "#ff3a24", 1.2, {
    fx: "blink",
    phase: hoop.side * .5,
    survives: 1,
    core: .6
  });
  const value6 = hoop2.std("satin");
  value6.box(.86, 1.75, .86, {
    at: [value, .98, 0],
    color: hoop.accent,
    bevel: .07,
    foot: .4
  });
  for (const item of [.4, 1, 1.6]) {
    value6.box(.875, .05, .875, {
      at: [value, item, 0],
      color: roofPalette.steelDark,
      bevel: .02
    });
  }
  const value7 = value - value2;
  const value8 = 11.63;
  for (const item2 of [-.36, .36]) {
    arm.pipe([value7, 4.25, item2 * .75], [value8, 3.86, item2], .042, {
      color: hoop.steel,
      sides: 8
    });
    arm.pipe([value7, 2.95, item2 * .75], [value8, 3.06, item2], .042, {
      color: hoop.steel,
      sides: 8
    });
    const apply3 = (first, second) => second ? 4.25 - .39 * first : 2.95 + .11 * first;
    for (let index3 = 0; index3 < 6; index3++) {
      const ratio = index3 / 6;
      const ratio2 = (index3 + 1) / 6;
      const apply4 = value12 => value7 + (value8 - value7) * value12;
      const apply5 = value12 => item2 * (.75 + .25 * value12);
      arm.pipe([apply4(ratio), apply3(ratio, index3 % 2 === 0), apply5(ratio)], [apply4(ratio2), apply3(ratio2, index3 % 2 !== 0), apply5(ratio2)], .018, {
        color: hoop.accent,
        sides: 5
      });
    }
  }
  for (const item3 of [3.06, 3.46, 3.86]) {
    arm.box(.05, .055, 1.74, {
      at: [value8 - .02, item3, 0],
      color: hoop.steel,
      bevel: .01
    });
  }
  for (const item4 of [-.72, 0, .72]) {
    arm.box(.05, 1, .055, {
      at: [value8 - .02, 3.45, item4],
      color: hoop.steel,
      bevel: .01
    });
  }
  const value9 = hoop2.std("satin");
  for (let index4 = 0; index4 < 6; index4++) {
    const ry = index4 / 6 * Math.PI * 2 + .4;
    const value10 = value + Math.sin(ry) * .72;
    const value11 = Math.cos(ry) * .72;
    fixed.pipe([value + Math.sin(ry) * .3, 7.5, Math.cos(ry) * .3], [value10, 7.5, value11], .018, {
      color: hoop.steel,
      sides: 5
    });
    fixed.pipe([value10, 6.75, value11], [value10, 8.2, value11], .022, {
      color: hoop.steel,
      sides: 5
    });
    value9.box(.2, 1.25, .09, {
      at: [value + Math.sin(ry) * .8, 7.48, Math.cos(ry) * .8],
      ry,
      color: "#cfc6d6",
      bevel: .02,
      seg: .5
    });
  }
  fixed.pipe([value - value2, 4.98, -.66], [value - value2, 4.98, .66], .03, {
    color: hoop.steel,
    sides: 7
  });
  for (const item5 of [-.46, .46]) {
    for (const item6 of [-.17, .17]) {
      fixed.pipe([value - value2, 4.98, item5 + item6], [value - .5, 4.8, item5 + item6], .016, {
        color: hoop.steel,
        sides: 5
      });
    }
    hoop2.b.group({
      at: [value - .52, 4.76, item5],
      rot: [0, 0, -.62]
    }, () => {
      value9.box(.2, .28, .42, {
        color: roofPalette.steelDark,
        bevel: .03,
        seg: .5
      });
      hoop2.std("glow").box(.02, .22, .35, {
        at: [-.105, 0, 0],
        color: newColor("#ffd9a8").multiplyScalar(1.7),
        survives: .03,
        seg: .5
      });
    });
  }
  addHalo(hoop2, hoop2.b.world([value - .72, 4.66, 0]), .8, "#ffc58c", .45, {
    core: .2
  });
  for (const [item7, item8, item9, color2] of [[5.45, 2.35, .34, "#bdb2c8"], [6.2, -.9, .26, "#c98f9c"]]) {
    hoop2.b.group({
      at: [value + Math.sin(item8) * .52, item7, Math.cos(item8) * .52],
      rot: [Math.PI / 2, 0, -item8]
    }, () => {
      value9.lathe([[item9 * .6, -.16], [item9, -.1], [item9, .12], [item9 * .94, .14], [.01, .17]], {
        color: color2,
        sides: 22
      });
      value9.torus(item9 * .98, .014, {
        at: [0, .12, 0],
        color: hoop.accent,
        sides: 22
      });
    });
  }
  return [value7, 3.6, 0];
};
const rooftopHoops = {
  support: rooftopSupports,
  board: "glass",
  steel: "#4d4470",
  accent: "#8b3f7e",
  boardLines: "#ff4f86",
  glow: 1
};
function fenceRoof(court) {
  const options = {
    color: "#5c5080",
    wire: "#6f6294",
    mesh: .16,
    gauge: .0045,
    post: .026
  };
  addFence(court, {
    path: [[-13.95, -8.6], [13.95, -8.6]],
    h: 4.2,
    spacing: 5.58,
    ...options
  });
  for (const item of [-1, 1]) {
    addFence(court, {
      path: [[item * 13.95, -8.6], [item * 13.95, 8.6]],
      h: 3.05,
      spacing: 5.7,
      ...options
    });
  }
  for (let index = 0; index < 5; index++) {
    const value = -11.16 + index * 5.58;
    addSign(court, {
      kind: "board",
      at: [value, .49, -8.5],
      size: [5.52, .92],
      depth: .05,
      edge: "#171230",
      ppm: 150,
      draw: (x, y, z) => paintRoofSign(x, y, z, index)
    });
  }
  addLightStrip(court, [[-13.9, .97, -8.48], [13.9, .97, -8.48]], {
    color: "#9a86d0",
    r: .012,
    ...rooftopGlow
  });
  for (const item2 of [-1, 1]) {
    court.std("matte").box(.06, .5, 17.1, {
      at: [item2 * 13.93, .26, 0],
      color: "#1d1740",
      bevel: .015,
      seg: 1.2
    });
    addLightStrip(court, [[item2 * 13.88, .53, -8.5], [item2 * 13.88, .53, 8.5]], {
      color: "#9a86d0",
      r: .012,
      ...rooftopGlow
    });
  }
}
function roofBase(court) {
  court.std("matte").box(48, .3, 8, {
    at: [0, -.15, 17],
    color: rooftopInk,
    seg: 2,
    skip: "-y"
  });
  const options = {
    h: 1,
    d: .36,
    color: rooftopBrick,
    cap: rooftopEdge,
    pattern: {
      kind: "plaster",
      gapColor: "#3a2f52"
    },
    streaks: {
      color: "#241b3a",
      amount: .5
    }
  };
  addWall(court, {
    from: [-23.8, -12.75],
    to: [23.8, -12.75],
    ...options
  });
  addWall(court, {
    from: [23.8, 20.8],
    to: [-23.8, 20.8],
    ...options
  });
  addWall(court, {
    from: [-23.8, 20.6],
    to: [-23.8, -12.6],
    ...options
  });
  addWall(court, {
    from: [23.8, -12.6],
    to: [23.8, 20.6],
    ...options
  });
}
function roofSeats(court) {
  [["#a8702c", -2.72], ["#2a7470", 0], ["#a4465a", 2.72]].forEach(([item4, item5], index) => addRoofSeat(court, [item5, 0, -9.92 - (index === 1 ? .06 : 0)], (index - 1) * -.04, 2.5, item4));
  court.std("cloth").box(8.4, .015, 1.3, {
    at: [0, .01, -9.2],
    color: "#6a2f56",
    seg: 1
  });
  addTable(court, {
    at: [4.35, 0, -10.2],
    w: .8,
    d: .6,
    color: "#5b3f58"
  });
  for (const [item, item2, item3] of [[-4.5, -11.6, .3], [4.4, -11.7, .24]]) {
    addRoofVent(court, [item, 0, item2], item3, .95);
    addSteam(court, {
      at: [item, 1.05, item2],
      count: 16,
      color: "#ff9d8e",
      size: [.28, 1.5],
      velocity: [.32, .85, .02],
      life: 4.8,
      alpha: .17
    });
  }
}
function wrapDecal(court, at, radius, yaw, bottom, top, draw) {
  const ratio = Math.PI / 9;
  const {
    rect,
    layer
  } = allocateSign(court, {
    kind: "decal",
    size: [6 * ratio * radius, top - bottom],
    ppm: 150,
    draw
  });
  layer.begin({
    at
  });
  const vertexCount = layer.vertexCount;
  for (const item of [0, 1]) {
    for (let index = 0; index <= 6; index++) {
      const value = (index - 1) * ratio;
      const value2 = item ? top : bottom;
      const value3 = radius * (1 - .04 * value2 / yaw) + .006;
      layer.v(Math.sin(value) * value3, value2, Math.cos(value) * value3, Math.sin(value), .02, Math.cos(value), rect[0] + (rect[2] - rect[0]) * index / 6, item ? rect[3] : rect[1]);
    }
  }
  for (let index2 = vertexCount; index2 < vertexCount + 6; index2++) {
    layer.quad(index2, index2 + 1, index2 + 6 + 2, index2 + 6 + 1);
  }
  layer.end();
}
function roofWaterTanks(court) {
  addWaterTower(court, {
    at: [-16.4, 0, -10.9],
    r: 1.6,
    h: 2.8,
    legs: 2.35,
    color: "#93573f",
    accent: "#5a3a56"
  });
  addWaterTower(court, {
    at: [-20.8, 0, -8.6],
    ry: .5,
    r: 1.9,
    h: 3.3,
    legs: 1.5,
    color: "#7a4a4a",
    accent: "#43315a"
  });
  wrapDecal(court, [-16.4, 2.35, -10.9], 1.6, 2.8, .5, 2.45, paintTank);
  const value = court.std("metal");
  const items = [[-13.4, 3.65, -11.9], [-5.3, 3.45, -12.1], [-13, 4.5, -12.35]];
  for (const [item, item2, item3] of items) {
    value.pipe([item, 0, item3], [item, item2 + .1, item3], .04, {
      color: roofPalette.steel,
      sides: 7
    });
    value.pipe([item, item2 - .1, item3 - .5], [item, item2 - .1, item3 + .5], .022, {
      color: roofPalette.steel,
      sides: 6
    });
  }
  hangTeamKit(court, [-13.4, 3.5, -11.5], [-5.3, 3.3, -11.7], .3, "JSJJPSJTJSJ");
  hangTeamKit(court, [-13.4, 3.5, -12.3], [-5.3, 3.3, -12.5], .38, "SPSJSTS");
  addSatelliteDish(court, [-9.6, 1.09, -12.75], .3, .5, .5);
  addSatelliteDish(court, [-11.3, 1.09, -12.75], -.5, .38, .42, "#e0b0a8");
}
function buildRadioStation(court) {
  patternLayer(court, {
    kind: "corrugated",
    size: [.18, 9]
  }, {
    roughness: .6
  }).box(6.4, 2.72, 3.3, {
    at: [18.6, 2.72 / 2, -9.2 - 3.3 / 2],
    color: "#7a4440",
    foot: .3,
    seg: 1.2,
    skip: "-y"
  });
  court.std("matte").box(6.4 + .3, .12, 3.3 + .3, {
    at: [18.6, 2.72 + .06, -9.2 - 3.3 / 2],
    color: rooftopEdge,
    bevel: .03,
    seg: 1.2
  });
  addSign(court, {
    kind: "board",
    at: [18.6 + .62, 2.12, -9.2 + .05],
    size: [5, .86],
    depth: .05,
    edge: "#171230",
    ppm: 190,
    draw: paintRadioAd
  });
  addNeon(court, {
    at: [18.6 - 2.52, 2.32, -9.2 + .08],
    text: "ON",
    size: .27,
    color: "#ff4a3c",
    intensity: .8,
    survives: 1.1,
    team: 1
  });
  addNeon(court, {
    at: [18.6 - 2.52, 1.95, -9.2 + .08],
    text: "AIR",
    size: .27,
    color: "#ff4a3c",
    intensity: .8,
    survives: 1.1,
    team: 1
  });
  addSign(court, {
    kind: "board",
    at: [18.6 - 6.4 / 2 - .03, 1.75, -9.2 - 1.6],
    ry: -Math.PI / 2,
    size: [1.5, 1.2],
    ppm: 170,
    draw: paintElevator
  });
  for (const [item, item2, item3, item4, item5] of [[20.4, -10.2, .5, .62, "#cfc4dc"], [21.4, -11.4, .1, .46, "#e7a7b4"], [19.4, -11.7, -.3, .5, "#b9aecb"]]) {
    addSatelliteDish(court, [item, 2.72 + .12, item2], item3, item4, .45, item5);
  }
  addAntenna(court, [21.6, 2.72 + .12, -9.6], 2.3, .6);
  addAntenna(court, [16.2, 2.72 + .12, -12], 1.5, -.4);
  court.lamps.push({
    at: [18.6 + .5, 3, -9.2 + 1.1],
    color: "#ffc88a",
    power: 5,
    range: 6,
    dir: [0, -.8, -.6],
    angle: 80
  });
}
function rooftopStands(court) {
  const value = court.std("metal");
  for (const item of [-1, 1]) {
    addBleachers(court, [item * 15.35, 0, 4.85], -item * Math.PI / 2, 6.8);
  }
  addBleachers(court, [15.35, 0, -4.4], -Math.PI / 2, 5.8);
  addBleachers(court, [-15.35, 0, -4.4], Math.PI / 2, 5.8);
  const value2 = 20.9;
  const value3 = 5.2;
  const options = {
    color: "#5b4f7c",
    sides: 5
  };
  for (const item2 of [-2, 0, 2]) {
    addSign(court, {
      kind: "light",
      at: [value2 - 1.3, .9, value3 + item2],
      ry: -Math.PI / 2,
      size: [2, 1.6],
      intensity: .62,
      survives: .03,
      ppm: 110,
      draw: (x, y, z) => paintGardenSign(x, y, z, item2)
    });
  }
  addSign(court, {
    kind: "light",
    at: [value2, .9, value3 - 3],
    ry: Math.PI,
    size: [2.6, 1.6],
    intensity: .5,
    survives: .03,
    ppm: 100,
    draw: (x, y, z) => paintGardenSign(x, y, z, 5)
  });
  addSign(court, {
    kind: "light",
    at: [value2, .9, value3 + 3],
    size: [2.6, 1.6],
    intensity: .5,
    survives: .03,
    ppm: 100,
    draw: (x, y, z) => paintGardenSign(x, y, z, 6)
  });
  for (const item3 of [-1, 1]) {
    court.std("glow").patch([value2 + item3 * 1.3, 1.7, value3 + item3 * 3], [value2 + item3 * 1.3, 1.7, value3 - item3 * 3], [value2, 2.5, value3 - item3 * 3], [value2, 2.5, value3 + item3 * 3], {
      color: newColor("#c98a5a").multiplyScalar(.34),
      nu: 5,
      nv: 2
    });
  }
  for (let index = 0; index <= 6; index++) {
    const value4 = value3 - 3 + index;
    for (const item4 of [-1, 1]) {
      value.pipe([value2 + item4 * 1.34, 1.72, value4], [value2, 2.54, value4], .024, options);
    }
  }
  for (const item5 of [-1, 1]) {
    value.box(.06, .07, 6.1, {
      at: [value2 + item5 * 1.33, 1.72, value3],
      color: "#5b4f7c"
    });
  }
  value.box(.08, .06, 6.1, {
    at: [value2, 2.55, value3],
    color: "#5b4f7c"
  });
  court.lamps.push({
    at: [value2 - 2.2, 1.4, value3],
    color: "#ffd08a",
    power: 6,
    range: 6
  });
  for (const [item6, item7] of [[-3.8, 1], [-2.6, .9], [-5.1, 1.1]]) {
    addAirConditioner(court, {
      at: [21.8, .12, item6],
      ry: -Math.PI / 2,
      scale: 1.5 * item7,
      color: "#8f86a6"
    });
  }
  addRoofVent(court, [19.4, 0, -.6], .34, 1.15);
  addRoofVent(court, [20.3, 0, .5], .26, .9);
  addSteam(court, {
    at: [19.4, 1.15, -.6],
    count: 14,
    color: "#d8a0a8",
    size: [.3, 1.5],
    velocity: [.25, .9, .05],
    life: 4.4,
    alpha: .13
  });
  const value5 = -21;
  const value6 = 2.6;
  addWall(court, {
    from: [value5 + 1.7, value6 + 2.8],
    to: [value5 + 1.7, value6 - 2.8],
    h: 3.3,
    d: .3,
    color: "#5b3a5e",
    cap: rooftopEdge,
    pattern: {
      kind: "brick"
    }
  });
  court.std("matte").box(3.2, 3.3, 5.5, {
    at: [value5, 1.65, value6],
    color: "#3b2b50",
    seg: 1.4,
    skip: "-y"
  });
  addSign(court, {
    kind: "board",
    at: [value5 + 1.88, 1.95, value6 + 1.1],
    ry: Math.PI / 2,
    size: [2.4, 1.9],
    ppm: 150,
    draw: paintElevator
  });
  for (const [item8, item9] of [[-6.2, .5], [-4.8, .42]]) {
    addSatelliteDish(court, [-21.4, 0, item8], 1.2, item9, 1.5, "#cfc4dc");
  }
  addRoofVent(court, [-19.2, 0, 7.4], .34, 1.15);
  addSteam(court, {
    at: [-19.2, 1.15, 7.4],
    count: 14,
    color: "#d8a0a8",
    size: [.3, 1.5],
    velocity: [.25, .9, .05],
    life: 4.4,
    alpha: .13
  });
}
function rooftopPlanters(court) {
  for (const item of [-9.4, -3.2, 3.2, 9.4]) {
    const value = addPlanter(court, {
      at: [item, 0, 9.3],
      size: [2.6, .42, .5],
      color: "#5a4660"
    });
    for (let index = 0; index < 6; index++) {
      const value2 = item - 1.05 + index * .42;
      if ((index + Math.round(item)) % 3) {
        addFern(court, {
          at: [value2, value, 9.3],
          r: .3,
          fronds: 8,
          lift: .9,
          colors: ["#3f7a58", "#2f6450", "#5a8a58"]
        });
      } else {
        addTropicalPlant(court, {
          at: [value2, value, 9.3],
          h: .36,
          n: 5,
          leaf: .22,
          colors: ["#6a3f5c", "#4f7a5a", "#7a4a58"]
        });
      }
    }
    addLightStrip(court, [[item - 1.3, .43, 9.04], [item + 1.3, .43, 9.04]], {
      color: "#9a86d0",
      r: .012,
      ...rooftopGlow
    });
  }
  for (const item2 of [-6.3, 6.3]) {
    addBench(court, {
      at: [item2, 0, 9.5],
      ry: Math.PI,
      back: false,
      color: "#6d4a56"
    });
  }
  addCrate(court, {
    at: [-12.6, 0, 9.6],
    plastic: true,
    color: "#2a6f6c"
  });
  addCrate(court, {
    at: [12.4, 0, 9.5],
    plastic: true,
    color: "#8a3f5e"
  });
  for (const item3 of [-12.2, -7.95, -4.65, 4.65, 7.95, 12.2]) {
    const value3 = court.std("metal");
    value3.cyl(.05, .05, .44, {
      at: [item3, .22, 9.75],
      color: roofPalette.steelDark,
      sides: 10
    });
    court.std("glow").cyl(.075, .075, .15, {
      at: [item3, .52, 9.75],
      color: newColor("#ffa94e").multiplyScalar(1.9),
      sides: 12,
      survives: 1.05,
      team: 1
    });
    value3.cyl(.1, .1, .03, {
      at: [item3, .61, 9.75],
      color: roofPalette.steelDark,
      sides: 12
    });
    court.lamps.push({
      at: [item3, .7, 9.75],
      color: "#ffb56a",
      power: 13,
      range: 4.6
    });
  }
  addRailing(court, {
    path: [[-23.6, 1.09, 20.8], [23.6, 1.09, 20.8]],
    h: .5,
    color: roofPalette.steel,
    style: "lines",
    spacing: 3
  });
}
function hangRoofLights(court) {
  const collection = {
    colors: festivalLights,
    gap: .86,
    size: .05,
    light: 3,
    aura: .9,
    survives: 1.05,
    team: 1
  };
  const value = 4.18;
  const value2 = -8.6;
  addStringLights(court, {
    path: [-13.95, -8.37, -2.79, 2.79, 8.37, 13.95].map(item4 => [item4, value, value2]),
    sag: .42,
    ...collection
  });
  addStringLights(court, {
    path: [[-8.37, value, value2], [-5.3, 3.5, -12.1], [-2.79, value, value2]],
    sag: .4,
    ...collection
  });
  addStringLights(court, {
    path: [[13.95, value, value2], [15.5, 2.95, -9.3]],
    sag: .15,
    ...collection
  });
  for (const item of [-1, 1]) {
    const items = [item * 14.6, 5.3, -1.5];
    const items2 = [item * 14.7, 5.3, 1.5];
    addStringLights(court, {
      path: [[item * 13.95, value, value2], items],
      sag: .6,
      ...collection
    });
    addStringLights(court, {
      path: [items2, [item * 14.2, 3.2, 8.7]],
      sag: .6,
      ...collection
    });
    for (const [item2, item3] of [[items, -1], [items2, 1]]) {
      addClothesline(court, item2, [item * 14.83, 5.65, item3 * .27], {
        sag: .04,
        r: .01,
        color: "#2a2142"
      });
    }
  }
}
function addRoofLights(court) {
  for (const item of [-1, 1]) {
    const value = court.practical(new SpotLight("#ffcf9c", 70, 15, .62, .75, 1.5));
    value.position.set(item * 14.5, 4.7, 0);
    value.target.position.set(item * 8.2, 0, 0);
    court.root.add(value.target);
  }
}
function buildRoof(court) {
  roofBase(court);
  fenceRoof(court);
  roofSeats(court);
  roofWaterTanks(court);
  buildRadioStation(court);
  rooftopStands(court);
  rooftopPlanters(court);
  hangRoofLights(court);
  addRoofLights(court);
  addClothesline(court, [-5.3, 3.4, -12.1], [15.5, 3, -11.6], {
    sag: .9,
    r: .008,
    color: "#2a2142"
  });
  const value = addPigeons(court, {
    zones: [[-9.5, 1.09, -12.75, 3.4, .1], [9.5, 1.09, -12.75, 3.6, .1], [18.6, 2.86, -10.4, 1.6, .8], [0, 0, 15, 9, 1.6]],
    count: 26,
    color: "#8a86a8"
  });
  return {
    startle: () => value.burst()
  };
}
const nineCloudsLook = {
  key: {
    color: "#fff1e4",
    intensity: 2.2,
    dir: [-.42, .84, .5]
  },
  fill: {
    color: "#ff8f8a",
    intensity: .8,
    dir: [.1, .36, -.93]
  },
  hemi: {
    sky: "#8a78e6",
    ground: "#6a3f68",
    intensity: 1.9
  },
  fog: {
    color: "#6a3568",
    near: 30,
    far: 240
  },
  envIntensity: .35,
  rim: {
    color: "#ff9aa6",
    intensity: .7
  },
  exposure: 1.05,
  bloom: {
    strength: .62,
    threshold: .95,
    radius: .72
  },
  grade: {
    ...neutralGrade,
    contrast: 1.05,
    saturation: 1.05,
    shadowTint: "#2a1f6a",
    highlightTint: "#ffd2b0",
    split: .16,
    vignette: .28,
    grain: .12
  }
};
const roofChants = ["40 FLOORS/OF STAIRS/FOR THIS", "SEVEN/SECONDS", "ROOF/RATS", "WHOSE BALL/WAS THAT", "DON’T/LOOK DOWN", "THIN AIR/THIN GAME", "NOT ON/MY LAUNDRY", "NONO/SAYS SIT", "LONG WAY/DOWN, PAL", "GRAVITY/WINS", "I LIVE/HERE. SHH."];
const rooftopCrowd = {
  tops: ["#2b2350", "#3f2d63", "#1f5a5c", "#b9a78e", "#7a3350", "#a8602f", "#233a63", "#584a78", "#8a8196", "#2a2338", "#c8566a", "#3a6a62"],
  bottoms: ["#1b1733", "#252038", "#2c2a4a", "#33304a", "#3a2f3e", "#17142a"],
  accents: [roofPalette.pink, roofPalette.mint, roofPalette.cream, roofPalette.brass, roofPalette.violet],
  signs: Array.from({
    length: 25
  }, (first, second) => roofChants[second % roofChants.length]),
  garments: {
    hoodie: 2.4,
    tee: 2,
    track: 1.6,
    jersey: 1.6,
    varsity: 1.4,
    jacket: 1.2,
    longsleeve: 1,
    shirt: 1,
    vest: .8,
    puffer: .6,
    dress: .4
  },
  level: .72,
  rim: {
    color: "#ff8d92",
    amount: .9
  },
  rush: {
    wall: -8.6,
    high: 4.2
  },
  cast: [{
    who: "climber",
    at: [-7.2, 1.1, -8.91]
  }],
  zones: [{
    kind: "dangle",
    a: [9.7, 4.2, -8.6],
    b: [11, 4.2, -8.6],
    fill: 1,
    spacing: .62,
    detail: 1
  }, {
    kind: "stand",
    a: [-14, 0, -9.4],
    b: [-4.7, 0, -9.4],
    rows: 2
  }, {
    kind: "seat",
    a: [-3.7, 0, -9.72],
    b: [3.7, 0, -9.72],
    spacing: .76,
    fill: .96
  }, {
    kind: "stand",
    a: [4.9, 0, -9.4],
    b: [14.4, 0, -9.4],
    rows: 2
  }, {
    kind: "seat",
    a: [15.35, 0, -7.1],
    b: [15.35, 0, -1.7],
    rows: 3,
    rowGap: .8,
    rise: .42,
    spacing: .68,
    fill: .86,
    look: [4, 0, 0]
  }, {
    kind: "seat",
    a: [15.35, 0, 1.7],
    b: [15.35, 0, 8.1],
    rows: 3,
    rowGap: .8,
    rise: .42,
    spacing: .68,
    fill: .86,
    look: [4, 0, 0]
  }, {
    kind: "seat",
    a: [-15.35, 0, -1.7],
    b: [-15.35, 0, -7.1],
    rows: 3,
    rowGap: .8,
    rise: .42,
    spacing: .68,
    fill: .86,
    look: [-4, 0, 0]
  }, {
    kind: "seat",
    a: [-15.35, 0, 8.1],
    b: [-15.35, 0, 1.7],
    rows: 3,
    rowGap: .8,
    rise: .42,
    spacing: .68,
    fill: .86,
    look: [-4, 0, 0]
  }, {
    kind: "stand",
    a: [13, 0, 17.9],
    b: [-13, 0, 17.9],
    spacing: .7,
    fill: .8
  }]
};
const buildNineClouds = context => buildCourtFromSpec(context, {
  id: "nineclouds",
  look: nineCloudsLook,
  seed: 9,
  sky: rooftopSky,
  landmark: [0, 4.2, -24],
  floor: {
    surface: "rubber",
    color: "#2b2444",
    size: [48, 26],
    paint: {
      key: "#267a68",
      inside: "#463b64",
      outside: "#3a3156",
      lines: roofPalette.cream
    },
    wear: .14,
    tone: .3,
    reflect: 0,
    mural: {
      draw: paintRooftop,
      px: 4096,
      area: [28.6, 17.8],
      opacity: .94,
      edges: .55
    }
  },
  hoops: {
    ...rooftopHoops,
    decal: paintCloudCard
  },
  crowd: rooftopCrowd,
  async build(graphics) {
    const textureBaker = new TextureBaker(graphics.renderer);
    const skyline = buildSkyline(graphics);
    addHeavens(graphics, textureBaker, skyline.dark);
    const value = addCloudMascot(graphics);
    const roof = buildRoof(graphics);
    const value2 = addCableCars(graphics, skyline.dark);
    const value3 = addFireworks(graphics);
    const value4 = addBurst(graphics, {
      kind: "confetti",
      from: [[-9, .6, -8.9, 4.5, .2], [9, .6, -8.9, 4.5, .2]],
      colors: [roofPalette.pink, roofPalette.mint, roofPalette.cloud, roofPalette.amber, roofPalette.violet],
      count: 420,
      velocity: [0, 9, 1.6]
    });
    addFlock(graphics, {
      at: [-3, 13, -44],
      count: 15,
      radius: 9,
      speed: 5.5,
      size: .55,
      color: "#4a3558",
      glide: .55
    });
    graphics.root.getObjectByName("signs")?.material?.color.set("#b8a2b2");
    let result = 0;
    let result2 = 0;
    let result3 = 0;
    graphics.onFrame(value5 => {
      skyline.update(value5);
      value.update(value5);
      value2.update(value5);
      value3.update();
      result = Math.max(0, result - value5.dt);
      bakedLightScale.value = 1 - result * (.55 + .45 * Math.sin(value5.time * 47));
      if (!(result2 <= 0)) {
        result2 -= value5.dt;
        result3 -= value5.dt;
        if (result3 <= 0) {
          result3 = .42 + .3 * Math.sin(value5.time * 5);
          value3.launch();
          skyline.ripple(.8);
        }
      }
    });
    graphics.on(["dunk", "oop", "poster"], () => {
      result = .7;
      skyline.ripple(1);
      value.cheer(1);
      roof.startle();
    });
    graphics.on("score", () => {
      skyline.ripple(.45);
      value.cheer(.3);
    });
    graphics.on("block", () => value.wince());
    graphics.on("ankles", () => value.dizzy());
    graphics.on("lightsOut", () => {
      value.wince();
      roof.startle();
    });
    graphics.on("lightsOn", () => {
      value.cheer(.7);
      skyline.ripple(1);
    });
    graphics.on("win", () => {
      result2 = 16;
      result3 = .3;
      value.party(20);
      value4.fire();
      roof.startle();
    });
    await textureBaker.run();
  }
});

export { buildNineClouds as build }
