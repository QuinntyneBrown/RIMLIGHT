// venue or props. See issues 059.

import { AdditiveBlending, Box3, BufferAttribute, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, UniformsLib, UniformsUtils, Vector2, Vector3, Vector4 } from 'three'
import { SeededRandom, blendColors, newColor, scaleColor } from '../../presentation/focus.js'
import { addSign, allocateSign, buildCourtFromSpec, environmentPaintText } from '../shared/environment.js'
import { appendChunk, cssColor, latticeNoiseGLSL, latticeUniforms, makeCanvasTexture, modifyShader, prependChunk, varyColor } from '../../render/geometry.js'
import { neutralGrade, sharedSceneUniforms } from '../../render/graphics.js'
import { smoothPath } from '../shared/primitives.js'
import { createNeonMaterial } from '../../presentation/studio-materials.js'
import { addBarrel, addBoulder, addCrate, addStool, addTable } from '../props/props.js'
import { addBurst, addHalo, addHaze, addParticles, addSteam } from '../shared/hoops.js'
import { addFoliage } from '../props/plants.js'
import { courtDimensions } from '../../catalog/rules.js'
import { addLightStrip } from '../props/lights.js'
import leafMotionGLSL from '../../shaders/leafMotionGLSL.glsl?raw'
import butterflyZones from '../../data/courts/venues/glasshouse/butterflyZones.json' with {type:'json'}

const glassSteel = "#cdd6c6";
const shadedSteel = "#8fa093";
const agedBrass = "#b98f45";
const polishedBrass = "#e2bd68";
const wroughtGreen = "#1c4535";
const glassInk = "#0f271e";
const stoneTrim = "#b7b29e";
const barkColor = "#2a2119";
const forestGreens = ["#1f4a30", "#26543a", "#1a3f2c"];
const leafGreens = ["#2f6b3c", "#3f8048", "#2a5f3e"];
const limeGreens = ["#5d9444", "#79a84c", "#4a8440"];
const petals = ["#f0a3c8", "#d957a0", "#fbeef2", "#9146d8"];
const naveBackZ = -14.5;
const naveFrontZ = 19.5;
const naveHalfWidth = 24;
const archCenterZ = (naveBackZ + naveFrontZ) / 2;
const archRadius = (naveFrontZ - naveBackZ) / 2;
const eaveHeight = 7.2;
const roofRise = 9.2;
const archPoint = angle => [archCenterZ - Math.cos(angle) * archRadius, eaveHeight + Math.sin(angle) * roofRise];
const archDepth = height => archCenterZ - archRadius * Math.sqrt(Math.max(0, 1 - ((height - eaveHeight) / roofRise) ** 2));
const archWidths = [7.4, 13, 19.6];
const galleryY = 3.5;
const rotundaCenter = [0, 0, -21];
const rotundaRadius = 9.8;
const rotundaOpening = Math.asin(archWidths[0] / rotundaRadius);
const rotundaBays = 11;
const bayAngle = bay => rotundaOpening + (Math.PI * 2 - rotundaOpening * 2) * bay / rotundaBays;
const pondLayout = {
  r0: 2.5,
  r1: 6.7,
  y: .36,
  rim: .52
};
const fullCircle = Math.PI * 2;
const unitVector = vector => {
  const value = Math.hypot(vector[0], vector[1], vector[2]) || 1;
  return [vector[0] / value, vector[1] / value, vector[2] / value];
};
const crossProduct = (left, right) => [left[1] * right[2] - left[2] * right[1], left[2] * right[0] - left[0] * right[2], left[0] * right[1] - left[1] * right[0]];
const scaledAdd = (origin, direction, distance) => [origin[0] + direction[0] * distance, origin[1] + direction[1] * distance, origin[2] + direction[2] * distance];
const radialPoint = (radius, angle, height = 0) => [rotundaCenter[0] + Math.sin(angle) * radius, height, rotundaCenter[2] + Math.cos(angle) * radius];
const shaftAxis = unitVector([-.36, .46, -.8]);
const sunAxis = unitVector([-.4, .74, -.5]);
// Start each build with open shutters, ray intensity 1, no plant glow and two inactive waves so materials share updates without carrying hits across rebuilds.
const plantUniforms = () => ({
  shut: {
    value: 0
  },
  ray: {
    value: 1
  },
  bio: {
    value: 0
  },
  wave: {
    value: [new Vector4(0, 0, -100, 0), new Vector4(0, 0, -100, 0)]
  },
  sun: {
    value: new Vector3(...shaftAxis)
  },
  sunColor: {
    value: newColor("#ffdc94")
  }
});
// Replace the older wave unless the trigger is less than 0.6 seconds from the newer wave, in which case keep the newer origin and start time and take the greater strength.
function addFoliageWave(uniforms, x, z, time, strength) {
  const [firstWave, secondWave] = uniforms.wave.value;
  const [olderWave, newerWave] = firstWave.z <= secondWave.z ? [firstWave, secondWave] : [secondWave, firstWave];
  if (Math.abs(time - newerWave.z) < .6) {
    newerWave.w = Math.max(newerWave.w, strength);
  } else {
    olderWave.set(x, z, time, strength);
  }
}
const withGardenContext = (ctx, draw) => {
  ctx.save();
  draw();
  ctx.restore();
};
const mosaicStone = "#c3c6b9";
const mosaicShade = "#aebaa2";
const mosaicGreen = "#a2b299";
const mosaicGold = "#bd9a57";
const botanicalGreen = "#2f5a48";
const botanicalCream = "#e9dfc2";
function petalPath(ctx, width, height, offset = 0) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(width * .28, -height + offset * .3, width * .72, -height * .75 + offset * .8, width, offset);
  ctx.bezierCurveTo(width * .7, height * .75 + offset * .6, width * .28, height + offset * .1, 0, 0);
}
const cubicPoint = (points, time) => {
  const value = 1 - time;
  const items = [value * value * value, 3 * value * value * time, 3 * value * time * time, time * time * time];
  const items2 = [-3 * value * value, 3 * value * value - 6 * value * time, 6 * value * time - 3 * time * time, 3 * time * time];
  let result = 0;
  let result2 = 0;
  let result3 = 0;
  let result4 = 0;
  points.forEach((item, index) => {
    result += item[0] * items[index];
    result2 += item[1] * items[index];
    result3 += item[0] * items2[index];
    result4 += item[1] * items2[index];
  });
  return {
    x: result,
    y: result2,
    a: Math.atan2(result4, result3)
  };
};
function paintFrond(ctx, path, count, width, color) {
  for (let index = count - 1; index >= 0; index--) {
    const value = .05 + .93 * index / count;
    const point = cubicPoint(path, value);
    const value2 = width * Math.pow(Math.sin(Math.PI * (.1 + .86 * value)), .7);
    for (const item of [-1, 1]) {
      withGardenContext(ctx, () => {
        ctx.translate(point.x, point.y);
        ctx.rotate(point.a + item * (1.02 - .42 * value));
        petalPath(ctx, value2, color * (.55 + .45 * (value2 / width)), item * -value2 * .1);
        ctx.fillStyle = item > 0 ? mosaicShade : mosaicGreen;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(value2 * .5, 0, value2 * .93, item * -value2 * .085);
        ctx.strokeStyle = mosaicGold;
        ctx.lineWidth = 1.7;
        ctx.stroke();
      });
    }
  }
  ctx.beginPath();
  ctx.moveTo(...path[0]);
  ctx.bezierCurveTo(path[1][0], path[1][1], path[2][0], path[2][1], path[3][0], path[3][1]);
  ctx.strokeStyle = mosaicGold;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.stroke();
}
function paintGardenFloor(ctx) {
  for (const item of [0, Math.PI]) {
    withGardenContext(ctx, () => {
      ctx.rotate(item);
      withGardenContext(ctx, () => {
        ctx.beginPath();
        ctx.rect(-1240, -700, 2480, 1400);
        ctx.clip();
        paintFrond(ctx, [[150, 60], [420, 470], [830, 640], [1235, 420]], 21, 250, 40);
        paintFrond(ctx, [[165, -40], [360, -190], [540, -420], [900, -640]], 15, 175, 31);
      });
      withGardenContext(ctx, () => {
        ctx.beginPath();
        ctx.rect(700, -220, 540, 440);
        ctx.arc(700, 0, 170, Math.PI / 2, -Math.PI / 2);
        ctx.clip();
        const value3 = 13;
        for (let index = 0; index < value3; index++) {
          const value4 = Math.PI + (index / (value3 - 1) - .5) * 1.5;
          const value5 = 735 - Math.abs(index - (value3 - 1) / 2) * 34;
          withGardenContext(ctx, () => {
            ctx.translate(1262, 0);
            ctx.rotate(value4);
            petalPath(ctx, value5, 44, 0);
            ctx.fillStyle = index % 2 ? "#739a80" : "#658c75";
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(20, 0);
            ctx.lineTo(value5 * .96, 0);
            ctx.strokeStyle = "#a58a4c";
            ctx.lineWidth = 1.8;
            ctx.stroke();
          });
        }
      });
    });
  }
  withGardenContext(ctx, () => {
    ctx.beginPath();
    ctx.arc(0, 0, 170, 0, 7);
    ctx.fillStyle = botanicalGreen;
    ctx.fill();
    for (let index = 0; index < 24; index++) {
      withGardenContext(ctx, () => {
        ctx.rotate(index / 24 * fullCircle);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(168, 0);
        ctx.strokeStyle = "#3c654f";
        ctx.lineWidth = 2;
        ctx.stroke();
      });
    }
    const apply2 = (value3, value4, value5, value6, value7, value8) => {
      for (let index3 = 0; index3 < value3; index3++) {
        withGardenContext(ctx, () => {
          ctx.rotate((index3 + value8) / value3 * fullCircle);
          ctx.translate(18, 0);
          petalPath(ctx, value4, value5);
          ctx.fillStyle = index3 % 2 ? value6 : value7;
          ctx.fill();
          ctx.strokeStyle = mosaicGold;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(10, 0);
          ctx.lineTo(value4 * .7, 0);
          ctx.lineWidth = 1.3;
          ctx.stroke();
        });
      }
    };
    apply2(12, 132, 24, "#4f7d61", "#46725a", .5);
    apply2(8, 104, 25, "#b08a9c", "#a67e92", 0);
    apply2(8, 70, 18, "#c9a9b5", "#bd9bab", .5);
    ctx.beginPath();
    ctx.arc(0, 0, 23, 0, 7);
    ctx.fillStyle = "#c79a4a";
    ctx.fill();
    for (let index2 = 0; index2 < 9; index2++) {
      ctx.beginPath();
      ctx.arc(Math.cos(index2 / 9 * fullCircle) * 14, Math.sin(index2 / 9 * fullCircle) * 14, 3.2, 0, 7);
      ctx.fillStyle = "#7a5a26";
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 151, 0, 7);
    ctx.strokeStyle = mosaicGold;
    ctx.lineWidth = 3;
    ctx.stroke();
  });
  const value = 1295;
  const value2 = 755;
  ctx.strokeStyle = mosaicGold;
  ctx.lineWidth = 3;
  ctx.strokeRect(-1254, -714, 2508, 1428);
  ctx.strokeRect(-1338, -798, 2676, 1596);
  const apply = (x, y, z, w) => {
    const distance = Math.hypot(z - x, w - y);
    const rounded = Math.round(distance / 74);
    const angle = Math.atan2(w - y, z - x);
    withGardenContext(ctx, () => {
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let index = 0; index < rounded; index++) {
        const ratio = distance * (index + .5) / rounded;
        const ratio2 = distance * (index + 1) / rounded;
        ctx.quadraticCurveTo(ratio, index % 2 ? 26 : -26, ratio2, 0);
      }
      ctx.strokeStyle = "#8a7440";
      ctx.lineWidth = 3;
      ctx.stroke();
      for (let index2 = 0; index2 < rounded; index2++) {
        withGardenContext(ctx, () => {
          const value3 = index2 % 2 ? 1 : -1;
          ctx.translate(distance * (index2 + .5) / rounded, value3 * 12);
          ctx.rotate(-value3 * .55);
          petalPath(ctx, 46, 11);
          ctx.fillStyle = index2 % 3 ? "#4c7a5e" : "#5f8a66";
          ctx.fill();
          ctx.rotate(value3 * 1.9);
          petalPath(ctx, 30, 8);
          ctx.fillStyle = "#42695a";
          ctx.fill();
        });
      }
    });
  };
  apply(-value, -value2, value, -value2);
  apply(-value, -value2 + 40, -value, value2 - 40);
  apply(value, -value2 + 40, value, value2 - 40);
  apply(-value, value2, -430, value2);
  apply(430, value2, value, value2);
  environmentPaintText(ctx, "WRENFIELD GARDENS", 0, value2, 780, 44, {
    color: "#c2a45e",
    width: "expanded"
  });
}
function paintOrnament(ctx, x, y, scale, options = {}) {
  withGardenContext(ctx, () => {
    ctx.translate(x, y);
    if (options.leaf) {
      for (const item of [-1, 1]) {
        withGardenContext(ctx, () => {
          ctx.scale(item, 1);
          ctx.rotate(.5);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(scale * .5, -scale * .55, scale * 1.3, -scale * .5, scale * 1.75, -scale * .05);
          ctx.bezierCurveTo(scale * 1.3, scale * .45, scale * .5, scale * .45, 0, 0);
          ctx.fillStyle = cssColor(options.leaf);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(scale * .3, 0);
          ctx.lineTo(scale * 1.6, -scale * .04);
          ctx.strokeStyle = cssColor(options.edge ?? "#0f2d1f");
          ctx.lineWidth = scale * .035;
          ctx.stroke();
        });
      }
    }
    for (let index = 0; index < 5; index++) {
      withGardenContext(ctx, () => {
        ctx.rotate(index / 5 * fullCircle - Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, -scale * .13);
        ctx.bezierCurveTo(scale * .3, -scale * .42, scale * .66, -scale * .3, scale, 0);
        ctx.bezierCurveTo(scale * .66, scale * .3, scale * .3, scale * .42, 0, scale * .13);
        ctx.closePath();
        ctx.fillStyle = cssColor(options.petal ?? "#9146d8");
        ctx.fill();
        ctx.strokeStyle = cssColor(options.edge ?? "#0f2d1f");
        ctx.lineWidth = options.line ?? scale * .05;
        ctx.lineJoin = "round";
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(scale * .24, 0);
        ctx.lineTo(scale * .78, 0);
        ctx.lineWidth = scale * .03;
        ctx.stroke();
      });
    }
    ctx.beginPath();
    for (let index2 = 0; index2 < 10; index2++) {
      const value = index2 / 10 * fullCircle - Math.PI / 2;
      const value2 = index2 % 2 ? scale * .17 : scale * .3;
      ctx.lineTo(Math.cos(value) * value2, Math.sin(value) * value2);
    }
    ctx.closePath();
    ctx.fillStyle = cssColor(options.heart ?? "#ffcf4a");
    ctx.fill();
    ctx.lineWidth = scale * .03;
    ctx.stroke();
  });
}
function paintGlassBoard(ctx) {
  ctx.lineCap = "round";
  for (const item of [-1, 1]) {
    withGardenContext(ctx, () => {
      ctx.scale(item, 1);
      for (const [item2, item3, item4] of [[2.72, 74, 11], [2.05, 46, 8]]) {
        withGardenContext(ctx, () => {
          ctx.translate(88, -51);
          ctx.rotate(item2);
          for (let index = 0; index < item4; index++) {
            for (const item5 of [-1, 1]) {
              withGardenContext(ctx, () => {
                const ratio = (index + .6) / item4;
                ctx.translate(item3 * ratio, 0);
                ctx.rotate(item5 * (1 - .35 * ratio));
                petalPath(ctx, 17 * Math.pow(Math.sin(Math.PI * (.2 + .75 * ratio)), .8), 3);
                ctx.fillStyle = "rgba(214,234,214,0.62)";
                ctx.fill();
              });
            }
          }
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(item3, 0);
          ctx.strokeStyle = "rgba(214,234,214,0.7)";
          ctx.lineWidth = 1;
          ctx.stroke();
        });
      }
    });
  }
}
function paintArchSign(ctx, width, height) {
  const ratio = width / 2;
  const height2 = height;
  const edge = "#13231c";
  ctx.fillStyle = "#256349";
  ctx.fillRect(0, 0, width, height);
  const apply = (x, y, z, values) => {
    for (let index = 0; index < z; index++) {
      const value = Math.PI * (1 + index / z);
      const value2 = Math.PI * (1 + (index + 1) / z);
      ctx.beginPath();
      ctx.arc(ratio, height2, height * y, value, value2);
      ctx.arc(ratio, height2, height * x, value2, value, true);
      ctx.closePath();
      ctx.fillStyle = values[index % values.length];
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = height * .008;
      ctx.stroke();
    }
  };
  apply(.76, 1.03, 24, ["#2f7a55", "#3b8a5c", "#256349", "#33805a"]);
  apply(.46, .76, 12, ["#8f9a56", "#7d8b4d", "#a3a860"]);
  apply(0, .46, 12, ["#3f8a5c", "#357a52"]);
  paintOrnament(ctx, ratio, height2 - height * .36, height * .33, {
    petal: "#8f52cf",
    edge,
    heart: "#ffd45c",
    leaf: "#3f9a62",
    line: height * .014
  });
}
const paintPlaque = (ctx, width, height, fill, stroke) => {
  ctx.fillStyle = cssColor(fill);
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = cssColor(stroke);
  ctx.lineWidth = height * .035;
  ctx.beginPath();
  ctx.roundRect(height * .07, height * .07, width - height * .14, height * .86, height * .09);
  ctx.stroke();
};
// Fit the title between mirrored gold fronds, shrinking the ornaments on narrow boards so the same artwork fits the arch and entrance signs.
function paintPalmHouse(ctx, width, height) {
  paintPlaque(ctx, width, height, "#1d4635", "#c9a45a");
  const frondScale = height * .8 * Math.min(1, width / height / 7);
  const frondOffset = width / 2 - height * .12 - frondScale * .28;
  const innerFrondOffset = frondOffset - frondScale * .95;
  environmentPaintText(ctx, "THE PALM HOUSE", width / 2, height * .52, (innerFrondOffset - height * .14) * 2, height * .5, {
    color: botanicalCream,
    width: "expanded"
  });
  for (const item of [-1, 1]) {
    withGardenContext(ctx, () => {
      ctx.translate(width / 2 + item * frondOffset, height * .5);
      ctx.scale(-item * frondScale, frondScale);
      ctx.fillStyle = "#c9a45a";
      for (let index = 0; index < 7; index++) {
        for (const item2 of [-1, 1]) {
          withGardenContext(ctx, () => {
            ctx.translate(index * .13, 0);
            ctx.rotate(item2 * (1.15 - index * .07));
            petalPath(ctx, .3 - index * .028, .045);
            ctx.fill();
          });
        }
      }
      ctx.fillRect(-.05, -.014, 1, .028);
    });
  }
}
// Center the garden name above the gold 28-degree motto on the green entrance board.
function paintGardens(ctx, width, height) {
  paintPlaque(ctx, width, height, "#1d4635", "#c9a45a");
  environmentPaintText(ctx, "WRENFIELD GARDENS", width / 2, height * .4, width * .84, height * .34, {
    color: botanicalCream,
    width: "expanded"
  });
  environmentPaintText(ctx, "KEPT AT 28 DEGREES SINCE ALWAYS", width / 2, height * .74, width * .66, height * .13, {
    color: "#c9a45a",
    width: "expanded"
  });
}
function paintPoison(ctx, width, height) {
  paintPlaque(ctx, width, height, "#2a1838", "#b48ae6");
  paintOrnament(ctx, height * .5, height * .5, height * .3, {
    edge: "#1a0f24"
  });
  environmentPaintText(ctx, "PRETTY. POISONOUS.", width * .6, height * .34, width * .62, height * .2, {
    color: "#f0dcff"
  });
  environmentPaintText(ctx, "GUESS WHICH.", width * .6, height * .66, width * .62, height * .3, {
    color: "#ffcf4a"
  });
}
function paintNightshade(ctx, width, height) {
  ctx.fillStyle = "#123325";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#1b4a35";
  for (let index = 0; index < 9; index++) {
    withGardenContext(ctx, () => {
      ctx.translate(width / 2, height * .36);
      ctx.rotate(index / 9 * fullCircle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(height, -height * .13);
      ctx.lineTo(height, height * .13);
      ctx.closePath();
      ctx.fill();
    });
  }
  paintOrnament(ctx, width / 2, height * .36, width * .3, {
    leaf: "#2f9a5a",
    edge: "#0a1f16"
  });
  environmentPaintText(ctx, "NIGHT", width / 2, height * .735, width * .82, height * .12, {
    color: "#f3e6ff",
    width: "expanded"
  });
  environmentPaintText(ctx, "SHADE", width / 2, height * .87, width * .82, height * .12, {
    color: "#f3e6ff",
    width: "expanded"
  });
  ctx.fillStyle = "#9146d8";
  ctx.fillRect(0, height * .96, width, height * .04);
}
function paintPlantTag(ctx, width, height, seed) {
  const seededRandom = new SeededRandom(`plate${seed}`);
  ctx.fillStyle = "#c9bf9e";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#6d6a4a";
  ctx.lineWidth = width * .012;
  ctx.strokeRect(width * .05, width * .05, width * .9, height - width * .1);
  const value = ["#2f5a3c", "#3a5a34", "#28504a"][seed % 3];
  const petal = ["#b3487e", "#7a4ab8", "#c9762f"][seed % 3];
  withGardenContext(ctx, () => {
    ctx.translate(width / 2, height * .78);
    ctx.strokeStyle = value;
    ctx.lineWidth = width * .02;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-width * .08, -height * .25, width * .1, -height * .4, 0, -height * .6);
    ctx.stroke();
    for (let index = 0; index < 9; index++) {
      for (const item of [-1, 1]) {
        withGardenContext(ctx, () => {
          const ratio = index / 9;
          ctx.translate(Math.sin(ratio * 5) * width * .02, -height * .55 * ratio);
          ctx.rotate(item > 0 ? -.5 - ratio * .5 : Math.PI + .5 + ratio * .5);
          petalPath(ctx, width * (.38 - .2 * ratio) * seededRandom.range(.85, 1.1), width * .06);
          ctx.fillStyle = cssColor(blendColors(value, "#7fa05a", seededRandom.next() * .4));
          ctx.fill();
        });
      }
    }
  });
  paintOrnament(ctx, width / 2, height * .2, width * .17, {
    petal,
    edge: "#4a3a30",
    line: width * .01
  });
  environmentPaintText(ctx, ["VIRIDIS SERENA", "NOX ELEGANS", "FOLIA MAXIMA"][seed % 3], width / 2, height * .88, width * .7, height * .035, {
    color: "#4a4632",
    width: "expanded"
  });
}
function paintFanlight(ctx, width, height) {
  const ratio = width / 2;
  const height2 = height;
  const height3 = height;
  const radialGradient = ctx.createRadialGradient(ratio, height2, height3 * .2, ratio, height2, height3);
  radialGradient.addColorStop(0, "#fff3cf");
  radialGradient.addColorStop(1, "#efe6c6");
  ctx.fillStyle = radialGradient;
  ctx.fillRect(0, 0, width, height);
  const apply = value2 => Math.PI + value2 / 40 * Math.PI;
  ctx.lineWidth = height3 * .09;
  ctx.strokeStyle = "#4f9a5e";
  ctx.beginPath();
  ctx.arc(ratio, height2, height3 * .6, apply(24), apply(32));
  ctx.stroke();
  ctx.strokeStyle = "#b9b184";
  ctx.lineWidth = height3 * .02;
  ctx.beginPath();
  ctx.arc(ratio, height2, height3 * .6, apply(0), apply(40));
  ctx.stroke();
  for (let index = 2; index < 40; index += 1) {
    const value = apply(index);
    const matches = index % 10 === 0;
    const matches2 = index % 5 === 0;
    ctx.strokeStyle = "#2f3a2c";
    ctx.lineWidth = height3 * (matches ? .022 : .009);
    ctx.beginPath();
    ctx.moveTo(ratio + Math.cos(value) * height3 * .93, height2 + Math.sin(value) * height3 * .93);
    ctx.lineTo(ratio + Math.cos(value) * height3 * (matches ? .8 : matches2 ? .84 : .88), height2 + Math.sin(value) * height3 * (matches ? .8 : matches2 ? .84 : .88));
    ctx.stroke();
  }
  for (const item of [10, 20, 30]) {
    environmentPaintText(ctx, String(item), ratio + Math.cos(apply(item)) * height3 * .71, height2 + Math.sin(apply(item)) * height3 * .71, height3 * .16, height3 * .12, {
      color: "#2f3a2c"
    });
  }
  withGardenContext(ctx, () => {
    ctx.translate(ratio, height2);
    ctx.rotate(apply(28));
    ctx.beginPath();
    ctx.moveTo(0, -height3 * .03);
    ctx.lineTo(height3 * .82, 0);
    ctx.lineTo(0, height3 * .03);
    ctx.closePath();
    ctx.fillStyle = "#a8382a";
    ctx.fill();
  });
  ctx.beginPath();
  ctx.arc(ratio, height2, height3 * .14, 0, 7);
  ctx.fillStyle = "#2f3a2c";
  ctx.fill();
  paintOrnament(ctx, ratio, height2 - height3 * .36, height3 * .1, {
    petal: "#8fb08a",
    edge: "#5f7f62",
    heart: "#d9b65a"
  });
}
function paintMedallion(ctx, width, height) {
  const ratio = width / 2;
  ctx.clearRect(0, 0, width, height);
  ctx.beginPath();
  ctx.arc(ratio, ratio, ratio * .98, 0, 7);
  ctx.fillStyle = "#a87b34";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ratio, ratio, ratio * .86, 0, 7);
  ctx.fillStyle = "#e9e2c9";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ratio, ratio, ratio * .7, Math.PI * 1.35, Math.PI * 1.7);
  ctx.strokeStyle = "#4a8a52";
  ctx.lineWidth = ratio * .1;
  ctx.stroke();
  ctx.strokeStyle = "#2a2a20";
  for (let index = 0; index <= 20; index++) {
    const value = Math.PI * (.75 + index / 20 * 1.5);
    ctx.beginPath();
    ctx.moveTo(ratio + Math.cos(value) * ratio * .8, ratio + Math.sin(value) * ratio * .8);
    ctx.lineTo(ratio + Math.cos(value) * ratio * (index % 5 ? .72 : .6), ratio + Math.sin(value) * ratio * (index % 5 ? .72 : .6));
    ctx.lineWidth = ratio * (index % 5 ? .015 : .035);
    ctx.stroke();
  }
  withGardenContext(ctx, () => {
    ctx.translate(ratio, ratio);
    ctx.rotate(Math.PI * 1.52);
    ctx.beginPath();
    ctx.moveTo(-ratio * .15, -ratio * .03);
    ctx.lineTo(ratio * .68, 0);
    ctx.lineTo(-ratio * .15, ratio * .03);
    ctx.fillStyle = "#8a2f22";
    ctx.fill();
  });
  ctx.beginPath();
  ctx.arc(ratio, ratio, ratio * .08, 0, 7);
  ctx.fillStyle = "#2a2a20";
  ctx.fill();
  environmentPaintText(ctx, "28", ratio, ratio * 1.45, ratio * .4, ratio * .3, {
    color: "#2a2a20"
  });
}
const bioGreen = "#2fffb0";
const bioViolet = "#8a6bff";
const bioLightGLSL = `uniform vec3 uSun, uSunC, uBioA, uBioB; uniform float uBio;${leafMotionGLSL}`;
const bioUniforms = uniforms => ({
  uSun: uniforms.sun,
  uSunC: uniforms.sunColor,
  uBio: uniforms.bio,
  uWave: uniforms.wave,
  uBioA: {
    value: newColor(bioGreen)
  },
  uBioB: {
    value: newColor(bioViolet)
  }
});
// Add wave-driven gusts to the wind animation, backlight swaying tips in sunlight and dim the pulsing glow near the playing area when the shutters close.
function glassLeafMaterial(court, uniforms) {
  const leafMaterial = court.surface({
    roughness: .86,
    paint: .16,
    translucent: .5,
    softNormals: true,
    sway: {
      amp: .15,
      speed: 1,
      flutter: .35
    }
  });
  return modifyShader(leafMaterial, "gh-leaf", material => {
    Object.assign(material.uniforms, bioUniforms(uniforms));
    material.vertexShader = material.vertexShader.replace(...appendChunk("common", `varying float vTip;${leafMotionGLSL}`)).replace(...appendChunk("begin_vertex", "vTip = aSway; transformed += gGust( transformed, aSway, uTime );"));
    material.fragmentShader = material.fragmentShader.replace(...appendChunk("common", "varying float vTip;")).replace("void main() {", `${bioLightGLSL}
void main() {`).replace(...prependChunk("opaque_fragment", `{
        vec3 gv = normalize( vRlWorld - cameraPosition );
        // Morning sun stands behind the house: leaves between it and the eye turn to stained glass, in moving patches.
        // Leaves that hardly sway lie on a wall or a stem; no light comes through those.
        float gs = saturate( dot( gv, uSun ) ), gd = smoothstep( 0.38, 0.72, kNoise( vRlWorld * 0.5 + vec3( uTime * 0.03, 0.0, 0.0 ) ) );
        outgoingLight += diffuseColor.rgb * uSunC * vec3( 0.80, 1.12, 0.60 ) * ( 0.10 + 2.0 * gs * gs * gs * smoothstep( 0.11, 0.26, vTip ) ) * ( 0.38 + 0.62 * gd ) * vLamp.a * ( 1.0 - uLightsOut );
        if ( uBio > 0.003 ) {
          float cell = kNoise( vRlWorld * 0.42 + 7.0 ), hue = smoothstep( 0.45, 0.6, kNoise( vRlWorld * 0.21 + 19.0 ) ), rimK = pow( 1.0 - abs( dot( normal, geometryViewDir ) ), 2.0 );
          float breath = 0.62 + 0.38 * sin( uTime * 0.9 + cell * 21.0 ), k = mix( 0.12, 1.0, smoothstep( 0.42, 0.72, cell ) ) * ( 0.10 + 0.9 * rimK + 1.1 * vTip * vTip ) * breath;
          // Never in front of the players: whatever grows at the edge of play stays dim.
          k *= mix( 0.35, 1.0, smoothstep( 9.4, 12.5, max( -vRlWorld.z, abs( vRlWorld.x ) - 4.0 ) ) );
          outgoingLight += mix( uBioA, uBioB, hue ) * ( k * 0.95 + gWave( vRlWorld.xz, uTime ) * ( 0.15 + 0.7 * vTip ) ) * uBio * ( 0.35 + 3.0 * dot( diffuseColor.rgb, vec3( 0.33 ) ) );
        }
      }`));
  });
}
function bloomMaterial(court, uniforms) {
  const value = court.surface({
    roughness: .6,
    paint: .06,
    translucent: .45,
    softNormals: true,
    sway: {
      amp: .15,
      speed: 1,
      flutter: .35
    }
  });
  return modifyShader(value, "gh-bloom", material => {
    Object.assign(material.uniforms, bioUniforms(uniforms));
    material.vertexShader = material.vertexShader.replace(...appendChunk("common", leafMotionGLSL)).replace(...appendChunk("begin_vertex", "transformed += gGust( transformed, aSway, uTime );"));
    material.fragmentShader = material.fragmentShader.replace("void main() {", `${bioLightGLSL}
void main() {`).replace(...prependChunk("opaque_fragment", `{
        float gs = saturate( dot( normalize( vRlWorld - cameraPosition ), uSun ) );
        outgoingLight += diffuseColor.rgb * uSunC * ( 0.06 + 0.7 * gs * gs ) * vLamp.a * ( 1.0 - uLightsOut );
        // At night petals are lamps in their own colour.
        float breath = 0.7 + 0.3 * sin( uTime * 1.3 + vRlWorld.x * 2.1 + vRlWorld.z * 1.7 );
        outgoingLight += diffuseColor.rgb * ( vec3( 0.12 ) + diffuseColor.rgb ) * ( 0.85 * breath + 3.0 * gWave( vRlWorld.xz, uTime ) ) * uBio;
      }`));
  });
}
// Shade both sides of the glass without depth writes, varying opacity with condensation and viewing angle as the shutters descend from the ridge in sequence along the X axis.
function paneMaterial(court, uniforms) {
  const keyLight = court.look.key;
  return new ShaderMaterial({
    name: "gh-pane",
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    vertexColors: true,
    fog: true,
    uniforms: {
      ...UniformsUtils.clone(UniformsLib.fog),
      ...latticeUniforms,
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uShut: uniforms.shut,
      uSun: uniforms.sun,
      uSunC: uniforms.sunColor,
      uRay: uniforms.ray,
      uMist: {
        value: newColor("#b2d3d8").multiplyScalar(.86)
      },
      uIron: {
        value: newColor("#e4ebe0").multiplyScalar(.21 * keyLight.intensity)
      }
    },
    vertexShader: `
      varying vec3 vW, vN, vC; varying vec2 vQ;
      #include <fog_pars_vertex>
      void main() {
        vec4 w = modelMatrix * vec4( position, 1.0 ), mvPosition = viewMatrix * w; vW = w.xyz; vN = normal; vC = color; vQ = uv;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #define K_LATTICE
      varying vec3 vW, vN, vC; varying vec2 vQ; uniform float uTime, uLightsOut, uShut, uRay; uniform vec3 uLightsColor, uSun, uSunC, uMist, uIron;
      #include <fog_pars_fragment>
      ${latticeNoiseGLSL}
      void main() {
        vec2 cs = max( vC.yz * 4.0, vec2( 0.2 ) ), q = vQ / cs, id = floor( q ), f = q - id, fw = max( fwidth( vQ ), vec2( 1e-4 ) );
        vec3 V = normalize( vW - cameraPosition ); float facing = abs( dot( V, normalize( vN ) ) ), near = 1.0 - smoothstep( 0.012, 0.05, fw.x );
        vec2 d = ( 0.5 - abs( f - 0.5 ) ) * cs; float bar = max( kLine( d.x, 0.05, fw.x ), kLine( d.y, 0.04, fw.y ) );
        float r = kHash( id + floor( vC.x * 97.0 ) );
        // Condensation gathers low in every pane; drops run down and leave clear tracks.
        float wet = smoothstep( 0.30, 0.92, ( 1.0 - f.y ) * 0.55 + kFbm( vQ * vec2( 1.3, 0.9 ) + r * 17.0 ) * 0.7 + ( r - 0.5 ) * 0.3 );
        float cx = vQ.x * 8.0, cid = floor( cx ), h = kHash( vec2( cid, id.y + floor( vC.x * 41.0 ) ) ), len = fract( h * 17.0 + uTime * 0.02 * ( 0.4 + h ) );
        float track = step( 0.55, h ) * smoothstep( 0.30, 0.10, abs( fract( cx ) - 0.5 + 0.35 * ( kNoise( vec2( vQ.y * 2.6, cid ) ) - 0.5 ) ) ) * step( 1.0 - len, f.y ) * near;
        wet *= 1.0 - 0.7 * track;
        float s = clamp( dot( V, uSun ), 0.0, 1.0 ), glow = s * s * s; glow *= glow;
        vec3 col = mix( uMist, uSunC * 0.62 + uMist * 0.42, smoothstep( 0.76, 0.98, s ) ) * ( 0.66 + 0.45 * f.y ) + uSunC * ( 0.10 * s * s * s + 1.5 * glow ) * ( 0.6 + 0.4 * uRay );
        col += vec3( 0.5 ) * track * smoothstep( 0.02, 0.0, abs( f.y - 1.0 + len ) ) * near;
        float a = mix( 0.07, 0.60, wet ) + 0.25 * pow( 1.0 - facing, 3.0 );
        col = mix( col, uIron * mix( 1.25, 0.85, smoothstep( 0.6, 0.95, s ) ), bar ); a = mix( a, 0.96, bar );
        col *= mix( 1.0, 0.045, uLightsOut );
        // Shutters unroll from the ridge down to the ground, one end of the house after the other.
        float sh = clamp( uShut * 1.5 - 0.5 * smoothstep( -26.0, 26.0, vW.x ), 0.0, 1.0 ), edge = vW.y - mix( 17.6, -0.6, sh ), shut = smoothstep( 0.0, 0.04, edge ) * step( 0.001, sh );
        if ( shut > 0.0 || sh > 0.001 ) {
          float y = vQ.y / 0.19, sf = fract( y ), slat = kHash( vec2( floor( y ), floor( vC.x * 53.0 ) ) ), lk = kNoise( vec2( vQ.x * 0.22 + slat * 40.0, floor( y ) * 0.21 ) );
          vec3 sc = vec3( 0.013, 0.020, 0.020 ) * ( 0.35 + sf ) + uLightsColor * 0.012 * sf;
          sc += vec3( 0.20, 0.46, 0.52 ) * ( 0.10 + 0.35 * smoothstep( 0.35, 0.8, lk ) + 1.2 * smoothstep( 0.70, 0.9, lk ) * step( 0.6, slat ) ) * kLine( ( sf - 0.08 ) * 0.19, 0.016, fw.y );
          sc += uLightsColor * 1.8 * exp( -abs( edge ) * 7.0 ) * ( 1.0 - smoothstep( 0.93, 1.0, sh ) );
          col = mix( col, sc, shut ); a = mix( a, 1.0, shut );
        }
        gl_FragColor = vec4( col, a );
        #include <fog_fragment>
      }`
  });
}
const laceWidth = 512;
const laceHeight = 256;
const laceRegions = {
  rail: [2, 2, 240, 95],
  frieze: [2, 102, 240, 55],
  corner: [250, 2, 200, 200],
  ring: [2, 162, 120, 50],
  baluster: [130, 162, 60, 92]
};
function laceUv(key, flip = false) {
  const [laceRegion, laceRegion2, laceRegion3, laceRegion4] = laceRegions[key];
  const ratio = (laceRegion + .3) / laceWidth;
  const ratio2 = (laceRegion + laceRegion3 - .3) / laceWidth;
  const value = 1 - (laceRegion2 + laceRegion4 - .3) / laceHeight;
  const value2 = 1 - (laceRegion2 + .3) / laceHeight;
  if (flip) {
    return [ratio2, value, ratio, value2];
  }
  return [ratio, value, ratio2, value2];
}
function drawLace(ctx) {
  const apply = callback => {
    ctx.save();
    callback(ctx);
    ctx.restore();
  };
  const apply2 = (first, callback) => {
    const [laceRegion, laceRegion2, laceRegion3, laceRegion4] = laceRegions[first];
    for (const [item, item2] of [[.9, "#8c9a8c"], [0, "#ffffff"]]) {
      apply(() => {
        ctx.beginPath();
        ctx.rect(laceRegion, laceRegion2, laceRegion3, laceRegion4);
        ctx.clip();
        ctx.translate(laceRegion + item, laceRegion2 + item);
        ctx.strokeStyle = ctx.fillStyle = item2;
        ctx.lineCap = ctx.lineJoin = "round";
        callback(ctx, laceRegion3, laceRegion4);
      });
    }
  };
  const apply3 = (first, lineWidth) => {
    ctx.lineWidth = lineWidth;
    ctx.stroke(new Path2D(first));
  };
  const apply4 = (value, value2, value3, value4, value5) => apply(() => {
    ctx.translate(value, value2);
    ctx.rotate(value3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(value4 * .3, -value5, value4 * .75, -value5 * .7, value4, 0);
    ctx.bezierCurveTo(value4 * .75, value5 * .7, value4 * .3, value5, 0, 0);
    ctx.fill();
  });
  const apply5 = (x, y, z, lineWidth = 0) => {
    ctx.beginPath();
    ctx.arc(x, y, z, 0, 7);
    if (lineWidth) {
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    } else {
      ctx.fill();
    }
  };
  const apply6 = (first, callback) => {
    apply(callback);
    apply(() => {
      ctx.translate(first, 0);
      ctx.scale(-1, 1);
      callback();
    });
  };
  apply2("rail", (x, y, z) => {
    apply3(`M0 4H${y}M0 24H${y}M0 ${z - 4}H${y}`, 3.4);
    for (let index = 12; index < y; index += 18) {
      apply5(index, 14, 7, 2.6);
    }
    apply3(`M120 24V${z}`, 2.6);
    apply3("M120 90C98 74 98 48 120 32C142 48 142 74 120 90Z", 3);
    apply6(y, () => {
      apply3("M120 90C92 92 72 82 66 64C61 46 78 36 89 45C97 52 90 63 81 59", 3);
      apply3("M8 24V90M8 88C10 62 22 42 42 38C58 36 63 50 55 57C48 62 41 56 45 50", 3);
      apply4(68, 74, -2.5, 20, 5);
      apply4(94, 88, -2.1, 22, 5);
      apply4(14, 62, -.6, 20, 5);
      apply4(26, 45, .9, 20, 5);
      apply4(48, 90, -1.2, 26, 6);
      apply4(108, 60, -2.6, 13, 4);
    });
  });
  apply2("frieze", (x, y, z) => {
    apply3(`M0 3H${y}M0 ${z - 3}H${y}`, 5);
    for (let index = 0; index < 4; index++) {
      const value = index * 60;
      apply3(`M${value} 48C${value + 6} 18 ${value + 54} 18 ${value + 60} 48`, 3.2);
      apply5(value + 30, 38, 6.5, 2.8);
      apply4(value + 30, 28, -Math.PI / 2, 20, 6);
      apply4(value + 27, 28, -2.3, 19, 5);
      apply4(value + 33, 28, -.84, 19, 5);
      apply5(value + 60, 14, 4.5);
      apply5(value, 14, 4.5);
    }
  });
  apply2("corner", (first, second) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(second, 0);
    ctx.lineTo(second, 6);
    ctx.arc(second, second, second - 6, -Math.PI / 2, Math.PI, true);
    ctx.lineTo(0, second);
    ctx.closePath();
    ctx.clip();
    apply3(`M0 3H${second}M3 0V${second}`, 6);
    apply5(42, 42, 27, 5);
    apply5(42, 42, 15, 3);
    for (let index = 0; index < 8; index++) {
      apply4(42, 42, index * .785, 14, 3.6);
    }
    for (const item of [0, 1]) {
      apply(() => {
        if (item) {
          ctx.transform(0, 1, 1, 0, 0, 0);
        }
        apply3("M66 30C84 14 112 10 126 18C136 25 128 36 120 31", 4);
        apply3("M120 12C142 6 170 5 196 5", 3.4);
        apply4(74, 24, .5, 24, 6);
        apply4(96, 14, .42, 26, 6);
        apply4(136, 9, .24, 24, 4.5);
      });
    }
  });
  apply2("ring", (x, y, z) => {
    apply3(`M0 3H${y}M0 ${z - 3}H${y}`, 5);
    for (let index = 0; index < 3; index++) {
      const value = 20 + index * 40;
      apply5(value, z / 2, 16, 3.6);
      apply5(value, z / 2, 5);
      for (const item of [-1, 1]) {
        apply4(value + 20, z / 2, item * Math.PI / 2, 17, 4);
      }
    }
  });
  apply2("baluster", (x, y, z) => {
    apply3(`M30 0V${z}`, 4);
    apply3(`M30 ${z * .86}C6 ${z * .7} 8 ${z * .34} 24 ${z * .34}C38 ${z * .36} 34 ${z * .54} 24 ${z * .5}`, 3.2);
    apply3(`M30 ${z * .7}C52 ${z * .56} 50 ${z * .24} 38 ${z * .24}C28 ${z * .26} 32 ${z * .38} 40 ${z * .36}`, 3.2);
    apply5(30, 8, 6, 3);
    apply3(`M0 2H${y}M0 ${z - 2}H${y}`, 4);
  });
}
function makeLaceTexture(court) {
  const value = court.quality.detail ? 4 : 2;
  const map = court.own(makeCanvasTexture(laceWidth * value, laceHeight * value, value3 => {
    value3.scale(value, value);
    drawLace(value3);
  }, {
    aniso: 16
  }));
  const value2 = court.surface({
    map,
    roughness: .5,
    paint: .12,
    transparent: true,
    alphaTest: .08
  });
  value2.depthWrite = true;
  value2.side = DoubleSide;
  value2.forceSinglePass = true;
  return value2;
}
// Draw ornamental screens before glass panes and give the swaying foliage a detail factor of 0.6 with leaf shadows disabled at the lowest quality.
function gardenMaterials(court, uniforms) {
  const leafLayer = court.b.layer("leaf", () => glassLeafMaterial(court, uniforms), {
    cast: court.quality.detail > 0,
    sway: true,
    occlude: false
  });
  const bloomLayer = court.b.layer("bloom", () => bloomMaterial(court, uniforms), {
    cast: false,
    sway: true,
    occlude: false
  });
  const fineLayer = court.b.layer("fine", () => court.std("satin").material, {
    cast: false,
    occlude: false,
    seg: 4
  });
  const laceLayer = court.b.layer("lace", () => makeLaceTexture(court), {
    uv: true,
    cast: false,
    occlude: false,
    renderOrder: 4
  });
  const paneLayer = court.b.layer("pane", () => paneMaterial(court, uniforms), {
    uv: true,
    cast: false,
    receive: false,
    occlude: false,
    baked: false,
    renderOrder: 5,
    seg: 99
  });
  return {
    leaf: leafLayer,
    bloom: bloomLayer,
    fine: fineLayer,
    pane: paneLayer,
    lace: laceLayer,
    lod: court.quality.detail ? 1 : .6
  };
}
const gardenColor = (hue, saturation, lightness) => new Color(hue % 1, saturation / 4, lightness / 4);
function flutedColumn(court, at, height, radius = .15, options = {}) {
  const value = court.std("satin");
  const sides = options.sides ?? 12;
  const color = options.color ?? glassSteel;
  const value2 = options.leaves ?? 8;
  court.b.group({
    at
  }, () => {
    value.lathe([[radius * 2.3, 0], [radius * 2.3, .22], [radius * 1.9, .3], [radius * 1.55, .36], [radius * 1.55, .86], [radius * 1.8, .92], [radius * 1.25, 1.02], [radius, 1.12], [radius * .86, height - .62]], {
      color,
      sides,
      foot: .25,
      seg: 1.6
    });
    value.lathe([[radius * .86, height - .62], [radius * 1, height - .4], [radius * 1.5, height - .16], [radius * 2.1, height - .06], [radius * 2.1, height]], {
      color,
      sides
    });
    court.std("metal").torus(radius * .98, .022, {
      at: [0, height - .62, 0],
      color: polishedBrass,
      sides,
      tube: 4
    });
    court.std("metal").torus(radius * 1.7, .026, {
      at: [0, .92, 0],
      color: agedBrass,
      sides,
      tube: 4
    });
    for (let index = 0; index < value2; index++) {
      const ry = index / value2 * fullCircle;
      value.begin({
        ry,
        color: scaleColor(color, 1.06)
      }, height - .6, height);
      const items = [[radius * .95, height - .58], [radius * 1.25, height - .36], [radius * 1.95, height - .16], [radius * 2.5, height - .2]];
      const items2 = [.05, .085, .075, .02];
      let result = -1;
      items.forEach(([item, item2], index2) => {
        const value3 = value.v(-items2[index2], item2, item, -.4, .3, 1);
        value.v(0, item2 + .012, item + .02, 0, .3, 1);
        value.v(items2[index2], item2, item, .4, .3, 1);
        if (result >= 0) {
          value.quad(result, result + 1, value3 + 1, value3);
          value.quad(result + 1, result + 2, value3 + 2, value3 + 1);
        }
        result = value3;
      });
      value.end();
    }
  });
}
function archSegment(layer, options) {
  const value = options.a0 ?? 0;
  const value2 = options.a1 ?? Math.PI;
  const value3 = options.n ?? 18;
  const value4 = options.r - options.w / 2;
  const value5 = options.r + options.w / 2;
  const ratio = options.d / 2;
  layer.begin({
    at: options.at,
    ry: options.ry,
    color: options.color
  });
  const items = [[value4, value5, ratio, ratio, 0], [value5, value5, ratio, -ratio, 1], [value4, value4, -ratio, ratio, 2]];
  if (options.back) {
    items.push([value5, value4, -ratio, -ratio, 3]);
  }
  for (const [item, item2, item3, item4, item5] of items) {
    const vertexCount = layer.vertexCount;
    for (let index = 0; index <= value3; index++) {
      const value6 = value + (value2 - value) * index / value3;
      const cosine = Math.cos(value6);
      const sine = Math.sin(value6);
      const value7 = item5 === 0 ? [0, 0, 1] : item5 === 1 ? [cosine, sine, 0] : item5 === 2 ? [-cosine, -sine, 0] : [0, 0, -1];
      layer.v(cosine * item, sine * item, item3, value7[0], value7[1], value7[2]);
      layer.v(cosine * item2, sine * item2, item4, value7[0], value7[1], value7[2]);
    }
    for (let index2 = 0; index2 < value3; index2++) {
      const value8 = vertexCount + index2 * 2;
      layer.quad(value8, value8 + 1, value8 + 3, value8 + 2);
    }
  }
  layer.end();
}
function piercedRing(layer, options) {
  const value = options.a0 ?? 0;
  const value2 = options.a1 ?? Math.PI;
  const [value3, value4, value5, value6] = laceUv("ring");
  layer.begin({
    at: options.at,
    ry: options.ry,
    color: glassSteel
  });
  for (let index = 0; index < options.n; index++) {
    for (let index2 = 0; index2 < 2; index2++) {
      const apply = value8 => value + (value2 - value) * (index + value8 / 2) / options.n;
      const [items, items2] = [apply(index2), apply(index2 + 1)];
      const [items3, items4] = [value3 + (value5 - value3) * index2 / 2, value3 + (value5 - value3) * (index2 + 1) / 2];
      const value7 = layer.v(Math.cos(items) * options.r0, Math.sin(items) * options.r0, 0, 0, 0, 1, items3, value4);
      layer.v(Math.cos(items) * options.r1, Math.sin(items) * options.r1, 0, 0, 0, 1, items3, value6);
      layer.v(Math.cos(items2) * options.r1, Math.sin(items2) * options.r1, 0, 0, 0, 1, items4, value6);
      layer.v(Math.cos(items2) * options.r0, Math.sin(items2) * options.r0, 0, 0, 0, 1, items4, value4);
      layer.quad(value7, value7 + 1, value7 + 2, value7 + 3);
    }
  }
  layer.end();
}
function cornerBracket(court, at, height, yaw = 0) {
  for (const item of [-1, 1]) {
    court.plane(height, height, {
      at: scaledAdd(at, [Math.cos(yaw), 0, -Math.sin(yaw)], item * height / 2).map((item2, index) => index === 1 ? at[1] + height / 2 : item2),
      ry: yaw,
      rect: laceUv("corner", item > 0),
      color: glassSteel,
      seg: 99
    });
  }
}
function ornamentalRail(court, from, to, options = {}) {
  const value = options.h ?? .98;
  const value2 = court.std("satin");
  const value3 = court.std("metal");
  for (let index = 0; index < to.length - 1; index++) {
    const value4 = to[index];
    const value5 = to[index + 1];
    const distance = Math.hypot(value5[0] - value4[0], value5[2] - value4[2]);
    const maxValue = Math.max(1, Math.round(distance / (options.panel ?? 2.2)));
    const apply = (first, second) => [value4[0] + (value5[0] - value4[0]) * first, value4[1] + (value5[1] - value4[1]) * first + second, value4[2] + (value5[2] - value4[2]) * first];
    for (let index2 = 0; index2 < maxValue; index2++) {
      from.lace.patch(apply(index2 / maxValue, .03), apply((index2 + 1) / maxValue, .03), apply((index2 + 1) / maxValue, value - .03), apply(index2 / maxValue, value - .03), {
        rect: laceUv("rail"),
        color: glassSteel,
        nu: 1,
        nv: 1
      });
    }
    value2.beam(apply(0, value - .03), apply(1, value - .03), .07, .04, {
      color: glassSteel,
      seg: 9
    });
    value3.beam(apply(0, value + .012), apply(1, value + .012), .055, .035, {
      color: polishedBrass,
      seg: 9
    });
    if (options.posts !== false) {
      for (let index3 = 0; index3 <= maxValue; index3++) {
        if (!(index3 === maxValue && index < to.length - 2)) {
          value2.box(.07, value, .07, {
            at: apply(index3 / maxValue, value / 2),
            color: glassSteel,
            seg: 9
          });
          value3.sphere(.055, {
            at: apply(index3 / maxValue, value + .075),
            color: polishedBrass,
            sides: 6
          });
        }
      }
    }
  }
}
function buildNave(court, materials) {
  const value = court.std("satin");
  const value2 = court.std("metal");
  const archWidth = archWidths[0];
  for (const item of [-1, 1]) {
    archWidths.forEach((item4, index3) => flutedColumn(court, [item * item4, 0, naveBackZ], index3 ? 4 : 4.4, index3 ? .17 : .24, {
      leaves: index3 ? 8 : 10
    }));
    archWidths.forEach((item4, index3) => value.box(index3 ? .2 : .28, eaveHeight - 4, .2, {
      at: [item * item4, (eaveHeight + 4) / 2, naveBackZ],
      color: glassSteel,
      seg: 1.6
    }));
    for (const [item2, item3] of [[archWidths[0], archWidths[1]], [archWidths[1], archWidths[2]], [archWidths[2], naveHalfWidth + .4]]) {
      const minValue = Math.min((item3 - item2) / 2 - .12, 2.98);
      const ratio = item * (item2 + item3) / 2;
      const value3 = 6.86 - minValue;
      archSegment(value, {
        at: [ratio, value3, naveBackZ],
        r: minValue,
        w: .16,
        d: .22,
        color: glassSteel,
        n: 20
      });
      piercedRing(materials.lace, {
        at: [ratio, value3, naveBackZ],
        r0: minValue - .56,
        r1: minValue - .06,
        n: Math.round(minValue * 2.8)
      });
      archSegment(materials.fine, {
        at: [ratio, value3, naveBackZ],
        r: minValue - .58,
        w: .06,
        d: .1,
        color: glassSteel,
        n: 18
      });
      cornerBracket(materials.lace, [ratio, value3, naveBackZ + .02], minValue + .06);
    }
    const value4 = naveHalfWidth - archWidth;
    const value5 = item * (archWidth + value4 / 2);
    value.box(value4, .14, .34, {
      at: [value5, 6.98, naveBackZ],
      color: glassSteel,
      seg: 2.4
    });
    value.box(value4, .12, .44, {
      at: [value5, eaveHeight + .52, naveBackZ],
      color: glassSteel,
      seg: 2.4
    });
    value2.box(value4, .05, .48, {
      at: [value5, eaveHeight + .6, naveBackZ],
      color: agedBrass,
      seg: 4
    });
    const rounded = Math.round(value4 / 2.2);
    for (let index = 0; index < rounded; index++) {
      materials.lace.plane(value4 / rounded, .46, {
        at: [value5 - value4 / 2 + value4 / rounded * (index + .5), 7.28, naveBackZ + .06],
        rect: laceUv("frieze"),
        color: glassSteel,
        seg: 99
      });
    }
    value.box(value4, .44, .03, {
      at: [value5, 7.28, naveBackZ - .04],
      color: blendColors(shadedSteel, wroughtGreen, .45),
      seg: 2.4
    });
    const value6 = item * archWidths[0];
    const value7 = item * (archWidths[1] - .2);
    value.box(Math.abs(value7 - value6), .16, 2.1, {
      at: [(value6 + value7) / 2, galleryY - .08, naveBackZ - .95],
      color: scaleColor(glassSteel, .8),
      seg: 1.4
    });
    value.box(Math.abs(value7 - value6), .3, .08, {
      at: [(value6 + value7) / 2, galleryY - .11, naveBackZ + .12],
      color: glassSteel,
      seg: 1.4
    });
    value2.box(Math.abs(value7 - value6), .03, .1, {
      at: [(value6 + value7) / 2, galleryY - .25, naveBackZ + .12],
      color: agedBrass,
      seg: 2.8
    });
    for (let index2 = 0; index2 <= 4; index2++) {
      const value8 = value6 + (value7 - value6) * (index2 / 4);
      value.prism([[0, 0], [.95, 0], [.95, -.07], [.42, -.2], [.12, -.62], [0, -.7]], .05, {
        at: [value8, galleryY - .16, naveBackZ - 1.05],
        ry: -Math.PI / 2,
        color: glassSteel
      });
    }
    ornamentalRail(court, materials, [[value6 + item * .2, galleryY, naveBackZ + .1], [value7, galleryY, naveBackZ + .1]], {
      panel: 1.8
    });
  }
  const value9 = 4.4;
  archSegment(value, {
    at: [0, value9, naveBackZ],
    r: archWidth,
    w: .3,
    d: .42,
    color: glassSteel,
    n: 44,
    back: true
  });
  archSegment(value2, {
    at: [0, value9, naveBackZ + .22],
    r: archWidth - .17,
    w: .05,
    d: .06,
    color: polishedBrass,
    n: 44
  });
  piercedRing(materials.lace, {
    at: [0, value9, naveBackZ],
    r0: archWidth - .86,
    r1: archWidth - .16,
    n: 17
  });
  archSegment(materials.fine, {
    at: [0, value9, naveBackZ],
    r: archWidth - .88,
    w: .08,
    d: .14,
    color: glassSteel,
    n: 40,
    back: true
  });
}
// Trim the roof glazing to the central arch on the negative Z side, fill the join with panes and group the ribs and braces in a part that casts no shadows.
function buildGlassRoof(court, materials) {
  const archRadius2 = archWidths[0];
  const archCenterY = 4.4;
  const archHalfWidthAtHeight = value19 => value19 >= archCenterY + archRadius2 ? 0 : Math.sqrt(archRadius2 * archRadius2 - Math.max(0, value19 - archCenterY) ** 2);
  const roofUvLength = Math.PI * (naveFrontZ - naveBackZ + roofRise * 2) / 4;
  for (const item of [-1, 1]) {
    for (let index = 0; index < 22; index++) {
      const value = index / 22 * Math.PI;
      const value2 = (index + 1) / 22 * Math.PI;
      const [value3, value4] = archPoint(value);
      const [value5, value6] = archPoint(value2);
      const matches = index < 22 / 2;
      const value7 = matches ? archHalfWidthAtHeight(value4) : 0;
      const value8 = matches ? archHalfWidthAtHeight(value6) : 0;
      const items = [0, -Math.sin(value), Math.cos(value)];
      const items2 = [0, -Math.sin(value2), Math.cos(value2)];
      materials.pane.begin({
        color: gardenColor(.13, 1.2, 1.55)
      });
      const value9 = materials.pane.v(item * value7, value4, value3, ...items, item * value7, value / Math.PI * roofUvLength);
      materials.pane.v(item * naveHalfWidth, value4, value3, ...items, item * naveHalfWidth, value / Math.PI * roofUvLength);
      materials.pane.v(item * naveHalfWidth, value6, value5, ...items2, item * naveHalfWidth, value2 / Math.PI * roofUvLength);
      materials.pane.v(item * value8, value6, value5, ...items2, item * value8, value2 / Math.PI * roofUvLength);
      materials.pane.quad(value9, value9 + 1, value9 + 2, value9 + 3);
      materials.pane.end();
    }
  }
  const archSegments = 26;
  for (let index2 = 0; index2 < archSegments; index2++) {
    const ratio = Math.PI * index2 / archSegments;
    const ratio2 = Math.PI * (index2 + 1) / archSegments;
    const apply = value19 => [Math.cos(value19) * archRadius2, archCenterY + Math.sin(value19) * archRadius2];
    const [value10, value11] = apply(ratio);
    const [value12, value13] = apply(ratio2);
    const value14 = value11 > eaveHeight ? archDepth(value11) : naveBackZ;
    const value15 = value13 > eaveHeight ? archDepth(value13) : naveBackZ;
    if (value14 - naveBackZ < .05 && value15 - naveBackZ < .05) {
      continue;
    }
    materials.pane.begin({
      color: gardenColor(.37, .9, 1.4)
    });
    const value16 = -Math.cos((ratio + ratio2) / 2);
    const value17 = -Math.sin((ratio + ratio2) / 2);
    const value18 = materials.pane.v(value10, value11, naveBackZ, value16, value17, 0, ratio * archRadius2, 0);
    materials.pane.v(value12, value13, naveBackZ, value16, value17, 0, ratio2 * archRadius2, 0);
    materials.pane.v(value12, value13, value15, value16, value17, 0, ratio2 * archRadius2, value15 - naveBackZ);
    materials.pane.v(value10, value11, value14, value16, value17, 0, ratio * archRadius2, value14 - naveBackZ);
    materials.pane.quad(value18, value18 + 1, value18 + 2, value18 + 3);
    materials.pane.end();
  }
  court.part({
    at: [0, 0, 0],
    cast: false
  }, () => {
    const value19 = court.std("satin");
    const apply2 = (x, y, z = .12, w = .26) => {
      for (let index4 = 0; index4 < 26; index4++) {
        const value26 = index4 / 26 * Math.PI;
        const value27 = (index4 + 1) / 26 * Math.PI;
        const [value28, value29] = archPoint(value26);
        const [value30, value31] = archPoint(value27);
        if (!(value26 < Math.PI / 2 && value29 < y)) {
          value19.beam([x, value29, value28], [x, value31, value30], z, w, {
            color: glassSteel,
            seg: 9
          });
        }
      }
    };
    for (const item2 of [-1, 1]) {
      for (const item3 of [archWidths[0] + .02, archWidths[1], archWidths[2], naveHalfWidth]) {
        apply2(item2 * item3, 0);
      }
      for (const item4 of [10.2, 16.3, 21.8]) {
        apply2(item2 * item4, 0, .07, .14);
      }
    }
    for (const item5 of [-4.8, 0, 4.8]) {
      apply2(item5, archCenterY + Math.sqrt(archRadius2 * archRadius2 - item5 * item5), .09, .2);
    }
    for (let index3 = 1; index3 < 11; index3++) {
      const value20 = index3 / 11 * Math.PI;
      const [value21, value22] = archPoint(value20);
      const value23 = value20 < Math.PI / 2 ? archHalfWidthAtHeight(value22) : 0;
      if (value23 > 0) {
        for (const item6 of [-1, 1]) {
          value19.box(naveHalfWidth - value23, .1, .07, {
            at: [item6 * (naveHalfWidth + value23) / 2, value22, value21],
            rot: [Math.PI / 2 - value20, 0, 0],
            color: glassSteel,
            seg: 9
          });
        }
      } else {
        value19.box(naveHalfWidth * 2, .1, .07, {
          at: [0, value22, value21],
          rot: [Math.PI / 2 - value20, 0, 0],
          color: glassSteel,
          seg: 12
        });
      }
    }
    const value24 = Math.asin((eaveHeight - archCenterY) / archRadius2);
    value19.tube(Array.from({
      length: 31
    }, (first, second) => {
      const value26 = value24 + (Math.PI - value24 * 2) * second / 30;
      const value27 = archCenterY + Math.sin(value26) * archRadius2;
      return [Math.cos(value26) * archRadius2, value27, archDepth(value27)];
    }), .11, {
      color: glassSteel,
      sides: 6,
      cap: false
    });
    for (const item7 of [-archWidths[1], -archWidths[0], archWidths[0], archWidths[1]]) {
      const value25 = archDepth(10.2);
      value19.pipe([item7, 10.2, value25], [item7, 10.2, naveBackZ + naveFrontZ - value25], .028, {
        color: glassSteel,
        sides: 6,
        cap: false,
        seg: 9
      });
      court.std("metal").sphere(.13, {
        at: [item7, 10.2, 2.5],
        color: polishedBrass,
        sides: 10
      });
      value19.pipe([item7, 10.2, 2.5], [item7, archPoint(Math.PI / 2)[1], 2.5], .022, {
        color: glassSteel,
        sides: 5,
        cap: false,
        seg: 9
      });
    }
    buildFrontWall(court, materials);
  });
}
function buildFrontWall(court, materials) {
  const value = court.std("satin");
  for (let index = 0; index <= 10; index++) {
    const value2 = -24 + index * 4.8;
    flutedColumn(court, [value2, 0, naveFrontZ], 4, .16, {
      leaves: 6,
      sides: 8
    });
    value.box(.2, eaveHeight - 4, .2, {
      at: [value2, (eaveHeight + 4) / 2, naveFrontZ],
      color: glassSteel,
      seg: 9
    });
    if (index < 10) {
      archSegment(value, {
        at: [value2 + 2.4, 4.4, naveFrontZ],
        ry: Math.PI,
        r: 2.3,
        w: .16,
        d: .2,
        color: glassSteel,
        n: 14
      });
      cornerBracket(materials.lace, [value2 + 2.4, 4.4, naveFrontZ - .02], 2.36, Math.PI);
    }
  }
  value.box(48, .2, .36, {
    at: [0, 6.95, naveFrontZ],
    color: glassSteel,
    seg: 6
  });
  value.box(48, .5, .1, {
    at: [0, 7.3, naveFrontZ],
    color: blendColors(shadedSteel, wroughtGreen, .45),
    seg: 6
  });
  value.box(48, .12, .42, {
    at: [0, 7.66, naveFrontZ],
    color: glassSteel,
    seg: 6
  });
}
function buildWalkways(court, materials) {
  const value = court.std("satin");
  const value2 = -20.4;
  for (const item of [-1, 1]) {
    const naveHalfWidth2 = naveHalfWidth;
    const value3 = item > 0 ? [9.6, .7, value2] : [-naveHalfWidth2, .7, value2];
    const value4 = item > 0 ? [naveHalfWidth2, .7, value2] : [-9.6, .7, value2];
    materials.pane.patch(value3, value4, [value4[0], 6.2, value2], [value3[0], 6.2, value2], {
      color: gardenColor(.5 + item * .2, .8, 1.375),
      rect: [value3[0], 0, value4[0], 5.5]
    });
    materials.pane.patch([value3[0], 6.2, value2], [value4[0], 6.2, value2], [value4[0], eaveHeight + .4, naveBackZ], [value3[0], eaveHeight + .4, naveBackZ], {
      color: gardenColor(.21, .8, 1.2),
      rect: [value3[0], 0, value4[0], 6]
    });
    for (let index = 9.6; index <= naveHalfWidth2 + .1; index += 2.4) {
      value.box(.12, 6.2, .14, {
        at: [item * index, 3.1, value2 + .05],
        color: glassSteel,
        seg: 3.2
      });
    }
    value.box(naveHalfWidth2 - 9.6, .7, .24, {
      at: [item * (9.6 + naveHalfWidth2) / 2, .35, value2],
      color: "#8f9484",
      seg: 3
    });
    value.box(naveHalfWidth2 - 9.6, .16, .2, {
      at: [item * (9.6 + naveHalfWidth2) / 2, 6.2, value2 + .05],
      color: glassSteel,
      seg: 4
    });
  }
  const value5 = 23.6;
  materials.pane.patch([naveHalfWidth, .7, value5], [-naveHalfWidth, .7, value5], [-naveHalfWidth, 6.2, value5], [naveHalfWidth, 6.2, value5], {
    color: gardenColor(.77, .8, 1.375),
    rect: [0, 0, 48, 5.5]
  });
  for (let index2 = -24; index2 <= 24; index2 += 4.8) {
    value.box(.12, 6.2, .14, {
      at: [index2, 3.1, value5 - .05],
      color: glassSteel,
      seg: 9
    });
  }
  value.box(48, .7, .24, {
    at: [0, .35, value5],
    color: "#8f9484",
    seg: 9
  });
}
function buildEndArches(court, materials) {
  const value = court.std("satin");
  const value2 = court.std("metal");
  const ratio = (naveBackZ + naveFrontZ) / 2;
  const ratio2 = (naveFrontZ - naveBackZ) / 2;
  const value3 = 4.6;
  for (const item of [-1, 1]) {
    const value4 = item * naveHalfWidth;
    const items = [[naveBackZ, value3]];
    for (let index = 0; index <= 20; index++) {
      items.push(archPoint(index / 20 * Math.PI));
    }
    items.push([naveFrontZ, value3]);
    materials.pane.begin({
      color: gardenColor(.61 + item * .1, 1.42, 1.6)
    });
    const value5 = materials.pane.v(value4, value3, ratio, -item, 0, 0, 0, 0);
    items.forEach(([item3, item4]) => materials.pane.v(value4, item4, item3, -item, 0, 0, (item3 - ratio) * -item, item4 - value3));
    for (let index2 = 0; index2 < items.length - 1; index2++) {
      if (item > 0) {
        materials.pane.tri(value5, value5 + 1 + index2, value5 + 2 + index2);
      } else {
        materials.pane.tri(value5, value5 + 2 + index2, value5 + 1 + index2);
      }
    }
    materials.pane.end();
    materials.pane.patch([value4, .7, item > 0 ? naveBackZ : naveFrontZ], [value4, .7, item > 0 ? naveFrontZ : naveBackZ], [value4, value3, item > 0 ? naveFrontZ : naveBackZ], [value4, value3, item > 0 ? naveBackZ : naveFrontZ], {
      color: gardenColor(.33 + item * .1, .85, 1.3),
      rect: [0, 0, ratio2 * 2, value3 - .7]
    });
    const apply = (first, second) => [value4 - item * .1, value3 + Math.sin(first) * second, ratio + Math.cos(first) * second];
    const apply2 = value7 => {
      let result = 3;
      for (; result < 24;) {
        const value8 = apply(value7, result);
        if (value8[2] <= naveBackZ || value8[2] >= naveFrontZ || value8[1] >= eaveHeight + roofRise * Math.sqrt(Math.max(0, 1 - ((value8[2] - ratio) / ratio2) ** 2))) {
          break;
        }
        result += .15;
      }
      return result;
    };
    for (let index3 = 1; index3 < 12; index3++) {
      const value6 = index3 / 12 * Math.PI;
      value.beam(apply(value6, 2.6), apply(value6, apply2(value6)), .09, .14, {
        color: glassSteel,
        seg: 4
      });
    }
    for (const item2 of [2.6, 5.6]) {
      archSegment(value, {
        at: [value4 - item * .1, value3, ratio],
        ry: -item * Math.PI / 2,
        r: item2,
        w: .2,
        d: .16,
        color: glassSteel,
        n: 28
      });
    }
    archSegment(value2, {
      at: [value4 - item * .2, value3, ratio],
      ry: -item * Math.PI / 2,
      r: 2.46,
      w: .06,
      d: .06,
      color: polishedBrass,
      n: 28
    });
    value.box(.3, .3, ratio2 * 2, {
      at: [value4 - item * .05, value3, ratio],
      color: glassSteel,
      seg: 3
    });
    value.box(.24, .7, ratio2 * 2, {
      at: [value4, .35, ratio],
      color: "#8f9484",
      seg: 3
    });
    for (let index4 = 0; index4 <= 12; index4++) {
      value.box(.14, value3, .12, {
        at: [value4 - item * .06, value3 / 2, naveBackZ + index4 / 12 * ratio2 * 2],
        color: glassSteel,
        seg: 2.4
      });
    }
  }
}
function buildRotunda(court, materials) {
  const value = court.std("satin");
  const value2 = court.std("metal");
  const value3 = 2 * rotundaRadius * Math.sin((Math.PI - rotundaOpening) / rotundaBays);
  for (let index = 0; index <= rotundaBays; index++) {
    const value4 = bayAngle(index);
    const at = radialPoint(rotundaRadius, value4);
    if (index > 0 && index < rotundaBays) {
      value.cyl(.13, .12, eaveHeight, {
        at,
        color: glassSteel,
        sides: 8,
        cap: "none",
        seg: 2
      });
      value2.torus(.13, .03, {
        at: [at[0], 4.42, at[2]],
        color: polishedBrass,
        sides: 10,
        tube: 4
      });
      value.cyl(.13, .26, .26, {
        at: [at[0], 4.2, at[2]],
        color: glassSteel,
        sides: 8,
        cap: "none"
      });
    }
    if (index === rotundaBays) {
      break;
    }
    const ratio = (value4 + bayAngle(index + 1)) / 2;
    const at2 = radialPoint(rotundaRadius * Math.cos((Math.PI - rotundaOpening) / rotundaBays), ratio);
    const ry = ratio + Math.PI;
    court.b.group({
      at: at2,
      ry
    }, () => {
      materials.pane.plane(value3, eaveHeight - .8, {
        at: [0, .8 + (eaveHeight - .8) / 2, 0],
        rect: [0, 0, value3, eaveHeight - .8],
        color: gardenColor(.07 + index * .083, value3 / 5, 1.28)
      });
      const value25 = value3 / 2 - .22;
      archSegment(value, {
        at: [0, 4.5, .08],
        r: value25,
        w: .13,
        d: .16,
        color: glassSteel,
        n: 16
      });
      piercedRing(materials.lace, {
        at: [0, 4.5, .06],
        r0: value25 - .42,
        r1: value25 - .05,
        n: 5
      });
      cornerBracket(materials.lace, [0, 4.5, .05], value25 + .05);
      for (const item of [-1, 1]) {
        value.box(.1, 3.7, .12, {
          at: [item * value25, 2.65, .08],
          color: glassSteel,
          seg: 2
        });
      }
      value.box(value3 + .1, .8, .34, {
        at: [0, .4, 0],
        color: "#8f9484",
        seg: 2
      });
      value.box(value3 + .12, .42, .2, {
        at: [0, eaveHeight - .12, 0],
        color: glassSteel,
        seg: 2
      });
      value2.box(value3 + .14, .05, .26, {
        at: [0, eaveHeight + .1, 0],
        color: agedBrass,
        seg: 3
      });
      value.box(value3 + .12, .1, .1, {
        at: [0, 3.36, .06],
        color: glassSteel,
        seg: 3
      });
    });
  }
  const value5 = 26;
  const value6 = rotundaOpening + .12;
  const value7 = fullCircle - value6;
  const galleryY2 = galleryY;
  const items = [];
  for (let index2 = 0; index2 < value5; index2++) {
    const value8 = value6 + (value7 - value6) * index2 / value5;
    const value9 = value6 + (value7 - value6) * (index2 + 1) / value5;
    const [items2, items3] = [8, rotundaRadius - .1];
    const items4 = [radialPoint(items2, value8, galleryY2), radialPoint(items2, value9, galleryY2), radialPoint(items3, value9, galleryY2), radialPoint(items3, value8, galleryY2)];
    const apply = value25 => [value25[0], value25[1] - .18, value25[2]];
    value.patch(items4[0], items4[1], items4[2], items4[3], {
      color: scaleColor(glassSteel, .78),
      seg: 2
    });
    value.patch(apply(items4[3]), apply(items4[2]), apply(items4[1]), apply(items4[0]), {
      color: scaleColor(glassSteel, .5),
      seg: 2
    });
    value.patch(apply(items4[1]), items4[1], items4[0], apply(items4[0]), {
      color: glassSteel,
      seg: 2
    });
    items.push(radialPoint(items2 + .04, value8, galleryY2));
    if (index2 % 2 === 0) {
      value.prism([[0, 0], [1.3, 0], [1.3, -.08], [.5, -.24], [.14, -.8], [0, -.9]], .06, {
        at: radialPoint(rotundaRadius - .12, value8, galleryY2 - .18),
        ry: value8 + Math.PI / 2,
        color: glassSteel
      });
    }
  }
  items.push(radialPoint(8.04, value7, galleryY2));
  ornamentalRail(court, materials, items, {
    panel: 1.5
  });
  const value10 = 8.4;
  const value11 = 9;
  const value12 = 45;
  const value13 = 1.7;
  const apply2 = value25 => {
    const value26 = value25 * Math.acos(value13 / rotundaRadius);
    return [Math.cos(value26) * rotundaRadius, eaveHeight + .1 + Math.sin(value26) * value10];
  };
  const value14 = naveBackZ - rotundaCenter[2];
  const apply3 = (first, second) => Math.cos(second) * first <= value14 + .4;
  for (let index3 = 0; index3 < value11; index3++) {
    const [value15, value16] = apply2(index3 / value11);
    const [value17, value18] = apply2((index3 + 1) / value11);
    for (let index4 = 0; index4 < value12; index4++) {
      const value19 = index4 / value12 * fullCircle;
      const value20 = (index4 + 1) / value12 * fullCircle;
      if (!apply3(value17, (value19 + value20) / 2)) {
        continue;
      }
      const apply4 = value25 => value25 * 14.5;
      materials.pane.begin({
        color: gardenColor(.91, 1.37, 1.6)
      });
      const items5 = [radialPoint(value15, value19, value16), radialPoint(value15, value20, value16), radialPoint(value17, value20, value18), radialPoint(value17, value19, value18)];
      const items6 = [[value19 * rotundaRadius, apply4(index3 / value11)], [value20 * rotundaRadius, apply4(index3 / value11)], [value20 * rotundaRadius, apply4((index3 + 1) / value11)], [value19 * rotundaRadius, apply4((index3 + 1) / value11)]];
      const items7 = items5.map((item, index6) => materials.pane.v(item[0], item[1], item[2], rotundaCenter[0] - item[0], eaveHeight - item[1], rotundaCenter[2] - item[2], items6[index6][0], items6[index6][1]));
      materials.pane.quad(items7[0], items7[1], items7[2], items7[3]);
      materials.pane.end();
    }
  }
  court.part({
    at: [0, 0, 0],
    cast: false
  }, () => {
    const value25 = court.std("satin");
    for (let index6 = 0; index6 < 15; index6++) {
      const value26 = rotundaOpening + (fullCircle - rotundaOpening * 2) / rotundaBays * index6;
      let result = null;
      for (let index7 = 0; index7 <= 14; index7++) {
        const [value27, value28] = apply2(index7 / 14);
        if (!apply3(value27, value26)) {
          result = null;
          continue;
        }
        const value29 = radialPoint(value27 - .06, value26, value28);
        if (result) {
          value25.beam(result, value29, .11, .2, {
            color: glassSteel,
            seg: 9
          });
        }
        result = value29;
      }
    }
    for (const item of [.24, .5, .76, 1]) {
      const [value30, value31] = apply2(item);
      for (let index8 = 0; index8 < value12; index8++) {
        const value32 = index8 / value12 * fullCircle;
        const value33 = (index8 + 1) / value12 * fullCircle;
        if (apply3(value30, value32) && apply3(value30, value33)) {
          value25.beam(radialPoint(value30, value32, value31), radialPoint(value30, value33, value31), .08, item === 1 ? .4 : .1, {
            color: glassSteel,
            seg: 9
          });
        }
      }
    }
    for (let index9 = 0; index9 < 10; index9++) {
      value25.pipe(radialPoint(value13 - .1, index9 / 10 * fullCircle, 15.4), radialPoint(value13 - .1, index9 / 10 * fullCircle, 17.2), .05, {
        color: glassSteel,
        sides: 5,
        cap: false,
        seg: 9
      });
    }
    value25.cyl(value13 + .3, .15, 1.5, {
      at: [rotundaCenter[0], 17.2, rotundaCenter[2]],
      color: shadedSteel,
      sides: 20,
      cap: "none",
      seg: 9
    });
  });
  const archWidth = archWidths[0];
  const value21 = 4.4;
  const value22 = 22;
  const apply5 = value25 => {
    const minValue = Math.min(1, Math.hypot(value25, value14) / rotundaRadius);
    return eaveHeight + .1 + value10 * Math.sqrt(Math.max(0, 1 - minValue * minValue));
  };
  for (let index5 = 0; index5 < value22; index5++) {
    const value23 = -archWidth + 2 * archWidth * index5 / value22;
    const value24 = -archWidth + 2 * archWidth * (index5 + 1) / value22;
    const apply6 = value25 => value21 + Math.sqrt(Math.max(0, archWidth * archWidth - value25 * value25));
    if (!(apply5(value23) - apply6(value23) < .02 && apply5(value24) - apply6(value24) < .02)) {
      materials.pane.patch([value23, apply6(value23), naveBackZ - .1], [value24, apply6(value24), naveBackZ - .1], [value24, Math.max(apply6(value24), apply5(value24)), naveBackZ - .1], [value23, Math.max(apply6(value23), apply5(value23)), naveBackZ - .1], {
        color: gardenColor(.43, .7, 1),
        rect: [value23, apply6(value23), value24, apply5(value23)],
        nu: 1,
        nv: 1
      });
    }
  }
}
const spiralStairs = {
  r0: .98,
  r1: 2.05,
  y0: .55,
  rise: .192,
  turn: .36,
  a0: -.9,
  steps: 33
};
const spiralPoint = step => ({
  a: spiralStairs.a0 + step * spiralStairs.turn,
  y: spiralStairs.y0 + (step + 1) * spiralStairs.rise
});
const treadCount = Math.round((galleryY - spiralStairs.y0) / spiralStairs.rise) - 1;
function addSpiralStairs(court, materials) {
  const value = court.std("satin");
  const value2 = court.std("metal");
  const {
    r0,
    r1,
    turn,
    steps,
    rise
  } = spiralStairs;
  const items = [];
  for (let index = 0; index < steps; index++) {
    const {
      a: value3,
      y: value4
    } = spiralPoint(index);
    const value5 = value3 + turn * 1.12;
    const apply = (x, y, z) => radialPoint(x, y, z);
    const ry = (value3 + value5) / 2;
    value.patch(apply(r0, value3, value4), apply(r1, value3, value4), apply(r1, value5, value4), apply(r0, value5, value4), {
      color: glassSteel,
      seg: 9
    });
    value.patch(apply(r0, value5, value4 - .05), apply(r1, value5, value4 - .05), apply(r1, value3, value4 - .05), apply(r0, value3, value4 - .05), {
      color: scaleColor(glassSteel, .55),
      seg: 9
    });
    value.patch(apply(r1, value3, value4 - rise), apply(r1, value3, value4), apply(r0, value3, value4), apply(r0, value3, value4 - rise), {
      color: scaleColor(glassSteel, .85),
      seg: 9
    });
    value.patch(apply(r1 + .03, value3, value4 - .26), apply(r1 + .03, value3 + turn, value4 - .26 + rise), apply(r1 + .03, value3 + turn, value4 + .05 + rise), apply(r1 + .03, value3, value4 + .05), {
      color: glassSteel,
      seg: 9
    });
    if (index !== treadCount && index !== treadCount + 1) {
      const value6 = apply(r1 + .02, ry, value4);
      materials.lace.plane(.6, .92, {
        at: [value6[0], value6[1] + .5, value6[2]],
        ry,
        rect: laceUv("baluster", index % 2 === 1),
        color: glassSteel,
        seg: 99
      });
    }
    items.push(apply(r1 + .02, value3 + turn / 2, value4 + 1));
  }
  for (const [item, item2] of [[0, treadCount], [treadCount + 2, steps - 1]]) {
    value2.tube(smoothPath(items.slice(item, item2 + 1), (item2 - item) * 2), .036, {
      color: polishedBrass,
      sides: 6,
      seg: 9
    });
    for (const item3 of [item, item2]) {
      const item4 = items[item3];
      value.pipe([item4[0], item4[1] - 1.05, item4[2]], [item4[0], item4[1] + .1, item4[2]], .045, {
        color: glassSteel,
        sides: 8
      });
      value2.sphere(.075, {
        at: [item4[0], item4[1] + .16, item4[2]],
        color: polishedBrass,
        sides: 10
      });
    }
  }
  const value7 = spiralPoint(treadCount);
  court.b.group({
    at: [rotundaCenter[0], galleryY, rotundaCenter[2]],
    ry: value7.a + turn
  }, () => {
    value.box(1.2, .12, 6, {
      at: [0, -.06, r1 + 3],
      color: scaleColor(glassSteel, .8),
      seg: 1.6
    });
    for (const item5 of [-.56, .56]) {
      value.box(.07, .3, 6, {
        at: [item5, -.12, r1 + 3],
        color: glassSteel,
        seg: 2
      });
    }
    for (const item6 of [-.56, .56]) {
      ornamentalRail(court, materials, item6 > 0 ? [[item6, 0, r1 + 5.95], [item6, 0, r1 + .1]] : [[item6, 0, r1 + .1], [item6, 0, r1 + 5.95]], {
        panel: 2
      });
    }
  });
  const value8 = spiralPoint(steps - 1);
  const value9 = value8.y + .02;
  const value10 = 16;
  const value11 = value8.a + turn;
  const value12 = fullCircle * .62;
  const items2 = [];
  for (let index2 = 0; index2 < value10; index2++) {
    const value13 = value11 + value12 * index2 / value10;
    const value14 = value11 + value12 * (index2 + 1) / value10;
    const value15 = 2.35;
    value.patch(radialPoint(.7, value13, value9), radialPoint(value15, value13, value9), radialPoint(value15, value14, value9), radialPoint(.7, value14, value9), {
      color: glassSteel,
      seg: 9
    });
    value.patch(radialPoint(.7, value14, value9 - .1), radialPoint(value15, value14, value9 - .1), radialPoint(value15, value13, value9 - .1), radialPoint(.7, value13, value9 - .1), {
      color: scaleColor(glassSteel, .5),
      seg: 9
    });
    value.patch(radialPoint(value15, value13, value9 - .2), radialPoint(value15, value14, value9 - .2), radialPoint(value15, value14, value9 + .02), radialPoint(value15, value13, value9 + .02), {
      color: glassSteel,
      seg: 9
    });
    if (index2 % 4 === 0) {
      value.pipe(radialPoint(.5, value13, value9 - 1), radialPoint(value15 - .1, value13, value9 - .12), .04, {
        color: glassSteel,
        sides: 6,
        cap: false
      });
    }
    items2.push(radialPoint(value15, value13, value9));
  }
  items2.push(radialPoint(2.35, value11 + value12, value9));
  ornamentalRail(court, materials, items2, {
    panel: 1,
    posts: false
  });
}
function pondRim(court, materials, layer, radius, height) {
  const value = court.std("matte");
  const at = [rotundaCenter[0], 0, rotundaCenter[2]];
  value.lathe([[radius + .5, 0], [radius + .5, height - .1], [radius + .58, height - .08], [radius + .58, height], [radius, height], [radius, .1]], {
    at,
    color: "#a9a58f",
    top: "#bdb9a4",
    sides: 72
  });
  value.lathe([[layer, .1], [layer, .72], [layer + .07, .74], [layer + .07, .84], [layer - .24, .84], [layer - .24, .66]], {
    at,
    color: "#8f8d78",
    top: "#b5b19b",
    sides: 40
  });
  value.disc(layer - .2, {
    at: [at[0], .7, at[2]],
    color: "#2b2a1c",
    sides: 28
  });
  court.std("metal").torus(radius + .585, .02, {
    at: [at[0], height - .04, at[2]],
    color: agedBrass,
    sides: 72,
    tube: 5
  });
  const value2 = spiralStairs.a0 + .08;
  const value3 = 9;
  const apply = (first, second) => {
    const value5 = radius + 1.1 - (radius + 1.1 - spiralStairs.r1) * first;
    const value6 = radialPoint(value5, value2, .1 + .62 * Math.sin(Math.min(1, first * 1.25) * Math.PI * .62));
    return [value6[0] + Math.cos(value2) * second, value6[1], value6[2] - Math.sin(value2) * second];
  };
  const value4 = court.std("satin");
  for (let index = 0; index < value3; index++) {
    value4.patch(apply(index / value3, -.5), apply(index / value3, .5), apply((index + 1) / value3, .5), apply((index + 1) / value3, -.5), {
      color: scaleColor(glassSteel, .85),
      seg: 9
    });
    for (const item of [-.52, .52]) {
      value4.beam(apply(index / value3, item), apply((index + 1) / value3, item), .06, .2, {
        color: glassSteel,
        seg: 9
      });
    }
  }
  for (const item2 of [-.52, .52]) {
    const values = Array.from({
      length: 4
    }, (first, second) => apply(.06 + second * .28, item2));
    ornamentalRail(court, materials, item2 > 0 ? values : values.slice().reverse(), {
      h: .85,
      panel: 1.5
    });
  }
}
function buildConservatory(court, materials, uniforms) {
  buildNave(court, materials);
  buildGlassRoof(court, materials);
  buildWalkways(court, materials);
  buildEndArches(court, materials);
  buildRotunda(court, materials);
  pondRim(court, materials, uniforms.r0, uniforms.r1, uniforms.rim);
  addSpiralStairs(court, materials);
}
const gardenTimeGLSL = `
  uniform float uTime, uLightsOut; uniform vec3 uLightsColor;
  float kDark( float x, float s ) { return mix( 1.0, s, clamp( uLightsOut * 1.7 - 0.7 * smoothstep( -26.0, 26.0, x ), 0.0, 1.0 ) ); }`;
const gardenTimeUniforms = () => ({
  uTime: sharedSceneUniforms.uTime,
  uLightsOut: sharedSceneUniforms.uLightsOut,
  uLightsColor: sharedSceneUniforms.uLightsColor
});
function gardenParticles(count) {
  const instancedBufferGeometry = new InstancedBufferGeometry();
  instancedBufferGeometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  instancedBufferGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  instancedBufferGeometry.instanceCount = count;
  return instancedBufferGeometry;
}
function addShafts(court, uniforms, shafts) {
  const value = gardenParticles(shafts.length);
  const float32Array = new Float32Array(shafts.length * 4);
  const float32Array2 = new Float32Array(shafts.length * 4);
  const float32Array3 = new Float32Array(shafts.length * 2);
  shafts.forEach((item, index) => {
    const ratio = ((item.top ?? 13) - item.to[1]) / sunAxis[1];
    float32Array.set([item.to[0] + sunAxis[0] * ratio, item.to[1] + sunAxis[1] * ratio, item.to[2] + sunAxis[2] * ratio, item.w * .8], index * 4);
    float32Array2.set([item.to[0], item.to[1], item.to[2], item.w * 1.25], index * 4);
    float32Array3.set([court.rng.next(), item.k ?? 1], index * 2);
  });
  value.setAttribute("aA", new InstancedBufferAttribute(float32Array, 4));
  value.setAttribute("aB", new InstancedBufferAttribute(float32Array2, 4));
  value.setAttribute("aP", new InstancedBufferAttribute(float32Array3, 2));
  const shaderMaterial = new ShaderMaterial({
    name: "gh-shafts",
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    uniforms: {
      ...gardenTimeUniforms(),
      ...latticeUniforms,
      uRay: uniforms.ray,
      uSunC: uniforms.sunColor
    },
    vertexShader: `
      attribute vec4 aA, aB; attribute vec2 aP; varying vec3 vQ, vW; varying vec2 vP; ${gardenTimeGLSL}
      void main() {
        vec3 ax = aB.xyz - aA.xyz; float t = position.y * 0.5 + 0.5, r = mix( aA.w, aB.w, t ); vec3 p = mix( aA.xyz, aB.xyz, t ), side = normalize( cross( ax, cameraPosition - p ) );
        p += side * position.x * r; vW = p; vQ = vec3( position.x * r, t, r );
        float facing = abs( dot( normalize( ax ), normalize( cameraPosition - p ) ) ), d = distance( cameraPosition, p );
        vP = vec2( aP.x, aP.y * smoothstep( 0.97, 0.7, facing ) * smoothstep( 3.0, 9.0, d ) ); gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
      }`,
    fragmentShader: `
      #define K_LATTICE
      varying vec3 vQ, vW; varying vec2 vP; uniform float uRay; uniform vec3 uSunC; ${gardenTimeGLSL} ${latticeNoiseGLSL}
      void main() {
        float x = vQ.x / max( vQ.z, 1e-3 ), e = 1.0 - x * x; e *= e;
        // Glazing bars cut the shaft into strips; dust drifts through it; clouds pass over the sun.
        float strips = 0.38 + 0.62 * smoothstep( 0.25, 0.6, kNoise( vec2( vQ.x * 2.3 + vP.x * 40.0, vP.x * 9.0 ) ) );
        float dust = 0.6 + 0.8 * kNoise( vec3( vW.x * 0.55 + uTime * 0.10, vW.y * 0.5 - uTime * 0.05, vW.z * 0.5 + vP.x * 7.0 ) );
        float cloud = 0.72 + 0.28 * sin( uTime * 0.17 + vP.x * 6.28 ), along = smoothstep( 0.0, 0.22, vQ.y ) * ( 1.0 - 0.45 * vQ.y ) * smoothstep( 1.0, 0.72, vQ.y );
        vec3 day = uSunC * 0.80 * uRay * cloud, night = uLightsColor * 0.10 * smoothstep( 0.22, 0.05, abs( x ) ) * ( 0.6 + 0.4 * sin( uTime * 0.7 + vP.x * 40.0 ) );
        gl_FragColor = vec4( mix( day, night, smoothstep( 0.0, 1.0, uLightsOut ) ) * e * strips * dust * along * vP.y, 1.0 );
      }`
  });
  const mesh = new Mesh(value, shaderMaterial);
  mesh.name = "shafts";
  mesh.frustumCulled = false;
  mesh.renderOrder = 11;
  court.add(mesh, {
    reflect: false
  });
}
// Scale butterfly counts with density and blend two scatter origins, ignoring triggers for 9.5 seconds when the current strength is at least 80 percent of the requested strength.
function addButterflies(court, uniforms, zones, detail) {
  const butterflyRng = new SeededRandom("butterflies");
  const geometry = new InstancedBufferGeometry();
  const wingPositions = [];
  const wingIndices = [];
  for (const item of [-1, 1]) {
    const ratio = wingPositions.length / 3;
    wingPositions.push(item, 0, -1, item, 1, -1, item, 1, 1, item, 0, 1);
    wingIndices.push(ratio, ratio + 1, ratio + 2, ratio, ratio + 2, ratio + 3);
  }
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(wingPositions), 3));
  geometry.setIndex(wingIndices);
  const centersAndPhases = [];
  const flightParameters = [];
  const wingColors = [];
  for (const zone of zones) {
    const maxValue = Math.max(1, Math.round(zone.n * (.5 + .5 * court.quality.density)));
    for (let index = 0; index < maxValue; index++) {
      centersAndPhases.push(zone.at[0] + butterflyRng.range(-1, 1) * zone.box[0], zone.at[1] + butterflyRng.range(-1, 1) * zone.box[1], zone.at[2] + butterflyRng.range(-1, 1) * zone.box[2], butterflyRng.next());
      flightParameters.push(zone.r * butterflyRng.range(.7, 1.3), butterflyRng.range(.7, 1.25), butterflyRng.range(.075, .125) * (zone.size ?? 1), butterflyRng.next());
      newColor(butterflyRng.pick(detail)).toArray(wingColors, wingColors.length);
    }
  }
  const instanceAttribute = (first, second) => new InstancedBufferAttribute(new Float32Array(first), second);
  geometry.setAttribute("aA", instanceAttribute(centersAndPhases, 4));
  geometry.setAttribute("aB", instanceAttribute(flightParameters, 4));
  geometry.setAttribute("aC", instanceAttribute(wingColors, 3));
  geometry.instanceCount = centersAndPhases.length / 4;
  const scatterUniform = {
    value: [new Vector4(0, 0, -100, 0), new Vector4(0, 0, -100, 0)]
  };
  const {
    hemi: hemisphereLight,
    key: keyLight
  } = court.look;
  const wingMaterial = new ShaderMaterial({
    name: "gh-butterflies",
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: {
      ...gardenTimeUniforms(),
      uGo: scatterUniform,
      uBio: uniforms.bio,
      uLit: {
        value: newColor(hemisphereLight.sky).multiplyScalar(hemisphereLight.intensity * .3).add(newColor(keyLight.color).multiplyScalar(keyLight.intensity * .24))
      }
    },
    vertexShader: `
      attribute vec4 aA, aB; attribute vec3 aC; varying vec2 vQ; varying vec3 vC; varying float vK; uniform vec4 uGo[ 2 ]; uniform vec3 uLit; uniform float uBio; ${gardenTimeGLSL}
      vec3 path( float t ) { float s = aA.w * 6.283; return vec3( sin( t * 0.71 + s ) + sin( t * 1.63 + s * 2.0 ) * 0.45, sin( t * 1.1 + s * 3.0 ) * 0.42 + sin( t * 2.7 + s ) * 0.16, cos( t * 0.83 + s * 1.3 ) + sin( t * 1.9 + s ) * 0.4 ) * aB.x; }
      // Startled: up and away fast, back at leisure. x: taken off, y: share of the way.
      vec2 fright( vec4 g ) { float q = uTime - g.z - aB.w * 0.3 - distance( aA.xz, g.xy ) * 0.05, up = q > 0.0 ? smoothstep( 0.0, 1.1, q ) : 0.0; return vec2( up, up * ( 1.0 - smoothstep( 4.0, 10.0, q ) ) * g.w ); }
      vec3 flee( vec4 g, float s ) { return normalize( vec3( aA.x - g.x, 0.0, aA.z - g.y ) + vec3( cos( s * 5.0 ), 0.0, sin( s * 7.0 ) ) * 2.0 + 1e-3 ); }
      void main() {
        float t = uTime * aB.y + aA.w * 90.0, s = aA.w * 6.283;
        // A second fright takes over where the butterfly is, not from its flower: nothing jumps.
        vec2 f0 = fright( uGo[ 0 ] ), f1 = fright( uGo[ 1 ] ); f1.y *= 1.0 - f0.x;
        float e = f0.y + f1.y;
        vec3 away = flee( uGo[ 0 ], s ) * f0.y + flee( uGo[ 1 ], s ) * f1.y, goal = away * ( 2.2 + 2.0 * aB.w ) + vec3( 0.0, 1.6 + 2.4 * aB.w, 0.0 ) * e;
        // Those in the beds behind a basket swirl up over the rim, where everybody is looking.
        float bed = step( 13.0, abs( aA.x ) ) * step( aB.x, 0.01 ), whirl = t * 1.4 + s * 3.0;
        goal = mix( goal, ( vec3( -sign( aA.x ) * ( 2.4 + 2.6 * aB.w ), 2.7 + 1.9 * fract( aB.w * 7.3 ), aA.z * -0.72 ) + vec3( cos( whirl ), 0.35 * sin( whirl * 0.7 ), sin( whirl ) ) * ( 0.8 + 1.1 * aB.w ) ) * e, bed );
        vec3 p = aA.xyz + path( t ) + goal + ( path( t * 1.7 + 3.0 ) * 0.4 + vec3( sin( t * 3.0 + s ), sin( t * 4.1 ), cos( t * 3.4 + s ) ) * 0.35 ) * e;
        float fly = max( step( 0.01, aB.x ), smoothstep( 0.0, 0.05, e ) );
        vec3 v = path( t + 0.08 ) - path( t ); v += mix( away * ( uTime - uGo[ 0 ].z < 4.8 ? 1.0 : -1.0 ), vec3( -sin( whirl ), 0.0, cos( whirl ) ) * e, bed ) * 0.05;
        vec2 h = fly > 0.5 && dot( v.xz, v.xz ) > 1e-7 ? normalize( v.xz ) : vec2( cos( s ), sin( s ) );
        vec3 fw = normalize( vec3( h.x, fly > 0.5 ? 0.35 : 0.15, h.y ) ), sd = normalize( cross( fw, vec3( 0.0, 1.0, 0.0 ) ) ), up = cross( sd, fw );
        float glide = smoothstep( 0.55, 0.85, sin( t * 0.9 + s ) ) * ( 1.0 - e ), beat = sin( uTime * ( 15.0 + 6.0 * aB.w ) + s * 3.0 );
        float a = mix( 1.30 - 1.0 * smoothstep( -0.2, 0.9, sin( uTime * ( 0.8 + aB.w ) + s ) ), mix( 0.30 + 1.0 * beat, 0.45, glide ), fly );
        p.y += beat * 0.02 * fly;
        vec3 w = p + fw * position.z * aB.z * 0.95 + ( sd * position.x * cos( a ) + up * sin( a ) ) * position.y * aB.z * 1.15;
        vQ = position.yz; vK = aB.w; vC = aC * uLit * ( 0.8 + 0.3 * sin( a ) ) * kDark( p.x, 0.12 ) + aC * uBio * 1.5; gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 );
      }`,
    fragmentShader: `
      varying vec2 vQ; varying vec3 vC; varying float vK; uniform float uBio;
      void main() {
        // Fore and hind wing as two leaning ovals with a dark seam, veins and pale spots along the edge.
        vec2 a = mat2( 0.90, -0.43, 0.43, 0.90 ) * ( vQ - vec2( 0.50, 0.38 ) ), b = mat2( 0.86, 0.50, -0.50, 0.86 ) * ( vQ - vec2( 0.40, -0.42 ) );
        float f = length( a / vec2( 0.56, 0.40 ) ), h = length( b / vec2( 0.45, 0.37 ) ), d = min( f, h ), w = max( fwidth( d ), 1e-3 ), al = clamp( ( 1.0 - d ) / w + 0.5, 0.0, 1.0 );
        if ( al < 0.02 ) discard;
        float seam = smoothstep( 0.66, 0.84, d ), g = atan( vQ.y + 0.02, vQ.x + 0.12 ), vein = smoothstep( 0.90, 1.0, abs( cos( g * 5.0 ) ) ) * smoothstep( 0.2, 0.5, d );
        float spot = smoothstep( 0.55, 0.9, cos( g * 9.0 + vK * 6.0 ) ) * smoothstep( 0.09, 0.03, abs( d - 0.86 ) );
        vec3 c = vC * mix( 1.25, 0.8, d ); c = mix( c, vC * vec3( 0.10, 0.08, 0.10 ), max( seam, vein * 0.6 ) ); c = mix( c, vec3( dot( vC, vec3( 0.5 ) ) ) + vC * 0.3, spot );
        gl_FragColor = vec4( c, al );
      }`
  });
  const butterflyMesh = new Mesh(geometry, wingMaterial);
  butterflyMesh.name = "butterflies";
  butterflyMesh.frustumCulled = false;
  butterflyMesh.renderOrder = 9;
  court.add(butterflyMesh, {
    reflect: false
  });
  return {
    scatter(worldX, worldZ, strength) {
      const timeSeconds = sharedSceneUniforms.uTime.value;
      const [currentScatter, previousScatter] = scatterUniform.value;
      const elapsedSeconds = timeSeconds - currentScatter.z;
      if (!(elapsedSeconds >= 0 && elapsedSeconds < 9.5 && currentScatter.w >= strength * .8)) {
        previousScatter.copy(currentScatter);
        currentScatter.set(worldX, worldZ, timeSeconds, strength);
      }
    }
  };
}
function fillPond(court, uniforms, pond) {
  const items = [];
  const items2 = [];
  for (let index = 0; index <= 6; index++) {
    for (let index2 = 0; index2 <= 72; index2++) {
      const value = pond.r0 + (pond.r1 - pond.r0) * index / 6;
      const value2 = index2 / 72 * fullCircle;
      items.push(rotundaCenter[0] + Math.sin(value2) * value, pond.y, rotundaCenter[2] + Math.cos(value2) * value);
      if (index2 < 72 && index < 6) {
        const value3 = index2 + index * 73;
        items2.push(value3, value3 + 72 + 1, value3 + 72 + 2, value3, value3 + 72 + 2, value3 + 1);
      }
    }
  }
  const bufferGeometry = new BufferGeometry();
  bufferGeometry.setAttribute("position", new BufferAttribute(new Float32Array(items), 3));
  bufferGeometry.setAttribute("normal", new BufferAttribute(new Float32Array(items.length).map((item, index3) => index3 % 3 === 1 ? 1 : 0), 3));
  bufferGeometry.setIndex(items2);
  const value4 = Array.from({
    length: 4
  }, () => new Vector4(0, 0, -100, 0));
  const meshStandardMaterial = new MeshStandardMaterial({
    color: "#ffffff",
    roughness: .07,
    metalness: 0,
    envMapIntensity: 1.5
  });
  modifyShader(meshStandardMaterial, "gh-pond", material => {
    Object.assign(material.uniforms, {
      ...gardenTimeUniforms(),
      ...latticeUniforms,
      uDrop: {
        value: value4
      },
      uBio: uniforms.bio,
      uSun: uniforms.sun,
      uSunC: uniforms.sunColor,
      uDeep: {
        value: newColor("#10291f")
      },
      uShal: {
        value: newColor("#3f6a4c")
      }
    });
    material.vertexShader = material.vertexShader.replace(...appendChunk("common", "varying vec3 vWw;")).replace(...appendChunk("begin_vertex", "vWw = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;"));
    material.fragmentShader = material.fragmentShader.replace(...appendChunk("common", `
        #define K_LATTICE
        varying vec3 vWw; uniform float uTime, uLightsOut, uBio; uniform vec3 uLightsColor, uSun, uSunC, uDeep, uShal; uniform vec4 uDrop[ 4 ];
        ${latticeNoiseGLSL}
        float gCrest; vec2 gSlope;
        // Koi: a tapered body that bends as it swims in a circle under the pads.
        float koi( vec2 p, float r, float a, float len ) { vec2 q = vec2( sin( a ), cos( a ) ) * r, d = vec2( cos( a ), -sin( a ) ), w = p - q; float u = dot( w, d ) / len, v = dot( w, vec2( -d.y, d.x ) ) + 0.05 * sin( u * 5.0 - uTime * 5.0 ) * ( 0.5 - u ); return ( 1.0 - smoothstep( 0.03, 0.05, abs( v ) - 0.09 * max( 0.0, 1.0 - pow( abs( u - 0.15 ) * 1.3, 2.0 ) ) ) ) * step( abs( u ), 1.0 ); }`)).replace(...appendChunk("color_fragment", `{
        vec2 p = vWw.xz, c = p - vec2( ${rotundaCenter[0].toFixed(1)}, ${rotundaCenter[2].toFixed(1)} ); float n = kNoise( p * 0.7 + uTime * 0.05 );
        gSlope = ( vec2( kNoise( p * 1.9 + uTime * 0.31 ), kNoise( p * 1.9 + 31.0 - uTime * 0.27 ) ) + 0.5 * vec2( kNoise( p * 4.3 - uTime * 0.6 ), kNoise( p * 4.3 + 17.0 + uTime * 0.5 ) ) - 0.75 ) * 0.055;
        gCrest = 0.0;
        for ( int i = 0; i < 4; i++ ) {
          vec4 o = uDrop[ i ]; float t = uTime - o.z; vec2 w = p - o.xy; float d = length( w ), front = d - t * 0.95, amp = o.w * exp( -t * 0.55 ) * exp( -abs( front ) * 2.2 ) * step( 0.0, t );
          gSlope += w / max( d, 1e-3 ) * sin( front * 15.0 ) * amp * 0.30; gCrest += amp * max( 0.0, sin( front * 15.0 ) );
        }
        diffuseColor.rgb = mix( uDeep, uShal, 0.25 + 0.5 * n );
        float a = uTime * 0.16; vec3 red = vec3( 0.75, 0.20, 0.05 ), pale = vec3( 0.75, 0.68, 0.55 );
        diffuseColor.rgb = mix( diffuseColor.rgb, red, 0.8 * koi( c, 4.6, a, 0.42 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, pale, 0.7 * koi( c, 5.3, a * 1.2 + 0.5, 0.36 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, red, 0.7 * koi( c, 3.7, 2.2 - a * 1.1, 0.34 ) );
      }`)).replace(...appendChunk("normal_fragment_maps", "normal = normalize( ( viewMatrix * vec4( -gSlope.x, 1.0, -gSlope.y, 0.0 ) ).xyz );")).replace(...prependChunk("opaque_fragment", `{
        vec3 V = normalize( vWw - cameraPosition ), N = normalize( vec3( -gSlope.x, 1.0, -gSlope.y ) ), R = reflect( V, N ); float fr = 0.03 + 0.97 * pow( 1.0 - saturate( dot( -V, N ) ), 5.0 );
        // The low sun lies on the water behind the palm.
        float sp = pow( saturate( dot( R, uSun ) ), 90.0 ); outgoingLight += uSunC * ( sp * 5.0 + 0.10 * fr ) * ( 1.0 - uLightsOut );
        outgoingLight *= mix( 1.0, 0.35, uLightsOut );
        float pk = kNoise( vWw.xz * 1.3 - uTime * 0.1 ); outgoingLight += mix( vec3( 0.06, 0.95, 0.70 ), vec3( 0.30, 0.35, 1.0 ), kNoise( vWw.xz * 0.35 + 9.0 ) ) * uBio * ( 0.05 + 0.34 * pk * pk + 0.5 * smoothstep( 0.80, 0.92, kNoise( vWw.xz * 7.0 + uTime * 0.2 ) ) * pk + 1.6 * gCrest ) + uLightsColor * uLightsOut * 0.03 * fr;
      }`));
  });
  const mesh = new Mesh(bufferGeometry, meshStandardMaterial);
  mesh.name = "pond";
  mesh.receiveShadow = true;
  court.add(mesh, {
    reflect: false,
    box: new Box3(new Vector3(rotundaCenter[0] - pond.r1, 0, rotundaCenter[2] - pond.r1), new Vector3(rotundaCenter[0] + pond.r1, 1, rotundaCenter[2] + pond.r1))
  });
  let result = 0;
  let result2 = 0;
  const drop = (x, y, z) => {
    value4[result2].set(x, y, sharedSceneUniforms.uTime.value, z);
    result2 = (result2 + 1) % 3;
  };
  const seededRandom = new SeededRandom("drips");
  court.onFrame(value5 => {
    if (value5.time > result || result - value5.time > 9) {
      const value6 = seededRandom.range(-1.9, 1.9);
      const value7 = seededRandom.range(pond.r0 + .5, pond.r1 - .4);
      value4[3].set(rotundaCenter[0] + Math.sin(value6) * value7, rotundaCenter[2] + Math.cos(value6) * value7, value5.time, .5);
      result = value5.time + seededRandom.range(1.8, 3.6);
    }
  });
  return {
    drop
  };
}
function addTrickle(court, uniforms, options) {
  const planeGeometry = new PlaneGeometry(options.w, options.h, 8, 1);
  const shaderMaterial = new ShaderMaterial({
    name: "gh-trickle",
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: {
      ...gardenTimeUniforms(),
      ...latticeUniforms,
      uBio: uniforms.bio,
      uLit: {
        value: newColor("#dfe9d8").multiplyScalar(.8)
      }
    },
    vertexShader: "varying vec2 vQ; varying float vX; void main() { vQ = uv; vec4 w = modelMatrix * vec4( position, 1.0 ); vX = w.x; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `
      #define K_LATTICE
      varying vec2 vQ; varying float vX; uniform float uBio; uniform vec3 uLit; ${gardenTimeGLSL} ${latticeNoiseGLSL}
      void main() {
        float y = ( 1.0 - vQ.y ), t = uTime * 2.6, n = kNoise( vec2( vQ.x * 22.0, sqrt( y + 0.05 ) * 9.0 - t ) ) * 0.6 + kNoise( vec2( vQ.x * 51.0, sqrt( y + 0.05 ) * 16.0 - t * 1.6 ) ) * 0.4;
        float strands = smoothstep( 0.25, 0.7, kNoise( vec2( vQ.x * 9.0 + 3.0, 1.5 ) ) ), e = smoothstep( 0.0, 0.12, vQ.x ) * smoothstep( 1.0, 0.88, vQ.x );
        float a = e * ( 0.18 + 0.75 * smoothstep( 0.42, 0.75, n ) ) * ( 0.35 + 0.65 * strands );
        gl_FragColor = vec4( uLit * ( 0.65 + 0.6 * n ) * kDark( vX, 0.06 ) + vec3( 0.10, 0.95, 0.62 ) * uBio * n * 0.7, a );
      }`
  });
  const mesh = new Mesh(planeGeometry, shaderMaterial);
  mesh.position.set(...options.at);
  mesh.rotation.y = options.ry ?? 0;
  mesh.name = "trickle";
  mesh.renderOrder = 3;
  court.add(mesh, {
    reflect: false
  });
}
// Stagger five puffs per nozzle and allow another burst on one or both sides only after more than 7.5 seconds or a rewind past the previous start.
function addGardenMist(court, clouds) {
  const puffCount = clouds.length * 5;
  const geometry = gardenParticles(puffCount);
  const positionsAndDelays = new Float32Array(puffCount * 4);
  const mistRng = new SeededRandom("mist");
  for (let index = 0; index < puffCount; index++) {
    const cloud = clouds[Math.floor(index / 5)];
    positionsAndDelays.set([cloud[0], cloud[1], cloud[2], index % 5 / 5 + mistRng.next() * .12], index * 4);
  }
  geometry.setAttribute("aA", new InstancedBufferAttribute(positionsAndDelays, 4));
  const burstUniform = {
    value: new Vector3(-100, 1, 0)
  };
  const mistMesh = new Mesh(geometry, new ShaderMaterial({
    name: "gh-mist",
    transparent: true,
    depthWrite: false,
    uniforms: {
      ...gardenTimeUniforms(),
      ...latticeUniforms,
      uGo: burstUniform,
      uLit: {
        value: newColor("#fdf4da").multiplyScalar(.95)
      }
    },
    vertexShader: `
      attribute vec4 aA; varying vec2 vQ; varying vec4 vC; uniform vec3 uGo; uniform vec3 uLit; ${gardenTimeGLSL}
      void main() {
        // Every puff is blown twice, falls, spreads and thins out.
        float t = uTime - uGo.x - aA.w * 2.4, life = 4.2, cyc = floor( t / life ), a = fract( t / life ), on = step( 0.0, t ) * step( cyc, 0.5 ) * step( -0.5, uGo.z * sign( aA.x ) ), s = aA.w * 40.0 + aA.x;
        vec3 p = aA.xyz + vec3( sin( s ) * 0.9, -0.35, 1.0 ) * ( 1.0 - exp( -a * 3.0 ) ) * 1.5; p.y -= a * a * 1.7;
        float r = mix( 0.18, 1.55, sqrt( a ) ); vec4 v = viewMatrix * vec4( p, 1.0 ); v.xy += position.xy * r;
        vC = vec4( mix( uLit, uLightsColor * 0.25, uLightsOut ) * kDark( p.x, 0.5 ), 0.62 * uGo.y * smoothstep( 0.0, 0.08, a ) * pow( 1.0 - a, 1.3 ) * on ); vQ = position.xy; gl_Position = on > 0.5 ? projectionMatrix * v : vec4( 2.0, 2.0, 2.0, 1.0 );
      }`,
    fragmentShader: `
      #define K_LATTICE
      varying vec2 vQ; varying vec4 vC; uniform float uTime; ${latticeNoiseGLSL}
      void main() { float d = 1.0 - dot( vQ, vQ ); if ( d <= 0.0 ) discard; gl_FragColor = vec4( vC.rgb, vC.a * d * d * ( 0.55 + 0.9 * kNoise( vQ * 2.3 + uTime * 0.25 ) ) ); }`
  }));
  mistMesh.name = "mist";
  mistMesh.frustumCulled = false;
  mistMesh.renderOrder = 10;
  mistMesh.visible = false;
  court.add(mistMesh, {
    reflect: false
  });
  court.onFrame(value => {
    mistMesh.visible = value.time - burstUniform.value.x < 7.5 && value.time >= burstUniform.value.x;
  });
  return {
    run(strength = 1, sideSign = 0) {
      const timeSeconds = sharedSceneUniforms.uTime.value;
      if (timeSeconds - burstUniform.value.x > 7.5 || timeSeconds < burstUniform.value.x) {
        burstUniform.value.set(timeSeconds, strength, sideSign);
      }
    }
  };
}
function paintGardenPanorama(court) {
  const seededRandom = new SeededRandom("garden");
  const map = court.own(makeCanvasTexture(4096, 512, drawing => {
    const apply = (value6, value7, value8, value9, value10 = 1) => {
      drawing.fillStyle = cssColor(value9);
      for (let index3 = 0; index3 < 16; index3++) {
        const value11 = seededRandom.next() * fullCircle;
        const value12 = Math.sqrt(seededRandom.next()) * value8 * .72;
        const value13 = value8 * seededRandom.range(.24, .46);
        for (const item3 of [0, 4096, -4096]) {
          drawing.beginPath();
          drawing.ellipse(value6 + item3 + Math.cos(value11) * value12, value7 + Math.sin(value11) * value12 * value10, value13, value13 * .86, 0, 0, 7);
          drawing.fill();
        }
      }
    };
    [["#cfdcc6", 46, 40, 82, -30], ["#b1c8ab", 38, 38, 70, -8], ["#8fae8e", 30, 32, 60, 22]].forEach(([item3, item4, item5, item6, item7], index3) => {
      for (let index4 = 0; index4 < item4; index4++) {
        const value6 = (index4 + seededRandom.range(.1, .9)) / item4 * 4096;
        const value7 = seededRandom.next();
        const value8 = blendColors(item3, index3 === 2 ? "#6a9074" : "#a2bfa4", seededRandom.next() * .5);
        if (value7 < .22) {
          const value9 = item6 * seededRandom.range(1.3, 1.9);
          drawing.fillStyle = cssColor(value8);
          for (const item8 of [0, 4096, -4096]) {
            drawing.beginPath();
            drawing.ellipse(value6 + item8, 358.4 + item7 - value9 * .48, 15 + index3 * 3, value9 * .55, 0, 0, 7);
            drawing.fill();
          }
        } else {
          const value10 = seededRandom.range(item5, item6) * (value7 > .7 ? 1.2 : .9);
          drawing.fillStyle = cssColor(blendColors(value8, "#4a5a48", .35));
          drawing.fillRect(value6 - 4, 358.4 + item7 - value10 * .9, 8, value10);
          apply(value6, 358.4 + item7 - value10 * 1.15, value10, value8, value7 > .7 ? .62 : .95);
        }
      }
      const linearGradient2 = drawing.createLinearGradient(0, 358.4 + item7 - 60, 0, 358.4 + item7 + 40);
      linearGradient2.addColorStop(0, cssColor("#eef0da", 0));
      linearGradient2.addColorStop(1, cssColor("#eef0da", .85 - index3 * .2));
      drawing.fillStyle = linearGradient2;
      drawing.fillRect(0, 358.4 + item7 - 60, 4096, 100);
    });
    const linearGradient = drawing.createLinearGradient(0, 358.4, 0, 512);
    linearGradient.addColorStop(0, cssColor("#cfdcb8"));
    linearGradient.addColorStop(.35, cssColor("#a9c295"));
    linearGradient.addColorStop(1, cssColor("#7a9c74"));
    drawing.fillStyle = linearGradient;
    drawing.fillRect(0, 358.4 + 20, 4096, 512);
    for (let index2 = 0; index2 < 26; index2++) {
      const value5 = index2 / 26 * 4096;
      drawing.fillStyle = cssColor(blendColors("#6f8f62", "#5a7c56", seededRandom.next()));
      drawing.beginPath();
      drawing.roundRect(value5, 358.4 + 44 + index2 % 2 * 14, 4096 / 34, 30, 10);
      drawing.fill();
    }
  }, {
    repeat: true
  }));
  const value = 47;
  const value2 = 64;
  const items = [];
  const items2 = [];
  const items3 = [];
  for (let index = 0; index <= value2; index++) {
    const value3 = index / value2 * fullCircle;
    for (const [item, item2] of [[-3.5, 0], [22, 1]]) {
      items.push(Math.sin(value3) * value, item, Math.cos(value3) * value - 2);
      items2.push(index / value2 * 2, item2);
    }
    if (index < value2) {
      const value4 = index * 2;
      items3.push(value4, value4 + 1, value4 + 3, value4, value4 + 3, value4 + 2);
    }
  }
  const bufferGeometry = new BufferGeometry();
  bufferGeometry.setAttribute("position", new BufferAttribute(new Float32Array(items), 3));
  bufferGeometry.setAttribute("uv", new BufferAttribute(new Float32Array(items2), 2));
  bufferGeometry.setIndex(items3);
  const neonMaterial = createNeonMaterial({
    map,
    transparent: true,
    survives: .03,
    depthWrite: false,
    side: DoubleSide,
    fog: true
  });
  neonMaterial.forceSinglePass = true;
  const mesh = new Mesh(bufferGeometry, neonMaterial);
  mesh.name = "garden";
  mesh.renderOrder = -1;
  mesh.matrixAutoUpdate = false;
  court.add(mesh, {
    reflect: false
  });
}
function growthPath(stem, segments) {
  const items = [];
  const cosine = Math.cos(stem.yaw);
  const sine = Math.sin(stem.yaw);
  let items2 = [stem.at[0], stem.at[1], stem.at[2]];
  const value = stem.roll ?? 0;
  for (let index = 0; index <= segments; index++) {
    const value2 = stem.pitch - stem.bend * Math.pow(index / segments, 1.25);
    const items3 = [cosine * Math.cos(value2), Math.sin(value2), sine * Math.cos(value2)];
    const items4 = [-sine, 0, cosine];
    const value3 = crossProduct(items4, items3);
    const value4 = unitVector([items4[0] * Math.cos(value) + value3[0] * Math.sin(value), items4[1] * Math.cos(value) + value3[1] * Math.sin(value), items4[2] * Math.cos(value) + value3[2] * Math.sin(value)]);
    let result = crossProduct(value4, items3);
    if (result[1] < 0) {
      result = [-result[0], -result[1], -result[2]];
    }
    items.push({
      p: items2,
      d: items3,
      s: value4,
      n: result
    });
    items2 = scaledAdd(items2, items3, stem.len / segments);
  }
  return items;
}
const leafProfiles = {
  split: value => Math.pow(Math.max(0, 1 - value), .55) * (.72 + .62 * Math.sin(Math.min(1, value * 1.6) * Math.PI * .62)),
  banana: value => Math.pow(Math.max(0, Math.sin(Math.PI * (.05 + value * .93))), .5),
  heart: value => Math.pow(Math.max(0, 1 - value), .62) * (.62 + .72 * Math.sin(Math.min(1, value * 2.2 + .15) * Math.PI * .55)),
  blade: value => Math.pow(Math.max(0, Math.sin(Math.PI * (.03 + value * .95))), .75)
};
const leafResolution = (materials, count) => Math.max(3, Math.round(count * materials.lod));
// Mesh both sides of the curved midrib with increasing sway toward the tip and consume the random draws for skipped segments to preserve the seed sequence at lower detail.
function cutLeaf(layers, leafShape, midrib, halfWidth, color, rng, options = {}) {
  const leafLayer = layers.leaf;
  const fullSegmentCount = leafShape === "split" ? 6 : leafShape === "banana" ? 8 : 4;
  const segmentCount = leafResolution(layers, fullSegmentCount);
  const midribFrames = growthPath(midrib, segmentCount + 1);
  const widthProfile = leafProfiles[leafShape];
  const fold = options.fold ?? (leafShape === "banana" ? .42 : leafShape === "split" ? -.1 : .16);
  const brightness = options.k ?? 1;
  const baseSway = options.sway ?? .35;
  let vertexFraction = 0;
  leafLayer.begin({
    color,
    sway: () => baseSway + vertexFraction * .35
  });
  const sampleMidrib = value17 => {
    const maxValue = Math.max(0, Math.min(segmentCount + .999, value17 * (segmentCount + 1)));
    const rounded = Math.floor(maxValue);
    const value18 = maxValue - rounded;
    const midribFrame = midribFrames[rounded];
    const midribFrame2 = midribFrames[rounded + 1];
    const apply = (first, second) => [first[0] + (second[0] - first[0]) * value18, first[1] + (second[1] - first[1]) * value18, first[2] + (second[2] - first[2]) * value18];
    return {
      p: apply(midribFrame.p, midribFrame2.p),
      d: apply(midribFrame.d, midribFrame2.d),
      s: apply(midribFrame.s, midribFrame2.s),
      n: apply(midribFrame.n, midribFrame2.n)
    };
  };
  const addLeafVertex = (value17, value18, value19, value20, value21) => {
    const value22 = sampleMidrib(value17);
    const value23 = scaledAdd(scaledAdd(value22.p, value22.s, value18), value22.n, value19);
    vertexFraction = value17;
    return leafLayer.v(value23[0], value23[1], value23[2], value22.n[0] + value22.s[0] * value21 * .55, value22.n[1] + value22.s[1] * value21 * .55, value22.n[2] + value22.s[2] * value21 * .55, 0, 0, value20 * brightness);
  };
  const edgeAdvance = leafShape === "split" ? .1 : leafShape === "banana" ? .05 : .04;
  for (const item of [1, -1]) {
    for (let index = 0; index < segmentCount; index++) {
      const ratio = index / segmentCount;
      const ratio2 = (index + 1) / segmentCount;
      const value = leafShape === "split" ? .2 : leafShape === "banana" ? rng.next() ** 3 * .4 : 0;
      const value2 = widthProfile(ratio) * halfWidth;
      const value3 = widthProfile(ratio2) * halfWidth;
      const value4 = leafShape === "split" ? .42 : leafShape === "banana" ? .3 : .5;
      const value5 = ratio + (ratio2 - ratio) * value * .7;
      const value6 = ratio2 - (ratio2 - ratio) * value * .9;
      const value7 = 1 + (rng.next() - .5) * (leafShape === "banana" ? .16 : .05);
      const value8 = leafShape === "banana" ? rng.next() * .12 : 0;
      const value9 = addLeafVertex(ratio, 0, 0, .74 + .16 * ratio, 0);
      const value10 = addLeafVertex(ratio2, 0, 0, .74 + .16 * ratio2, 0);
      const value11 = addLeafVertex(ratio, item * value2 * value4, value2 * value4 * fold, .9, item);
      const value12 = addLeafVertex(ratio2, item * value3 * value4, value3 * value4 * fold, .92, item);
      if (item > 0) {
        leafLayer.quad(value9, value10, value12, value11);
      } else {
        leafLayer.quad(value9, value11, value12, value10);
      }
      const value13 = addLeafVertex(Math.min(1, value5 + edgeAdvance), item * (index === 0 ? value2 * .92 : value2) * value7, (value2 * fold - value2 * value2 * .5 - value8 * value2) * .8, 1.08, item);
      const value14 = addLeafVertex(Math.min(1, value6 + edgeAdvance), item * value3 * value7, (value3 * fold - value3 * value3 * .5 - value8 * value3) * .8, 1.16, item);
      const value15 = addLeafVertex(value5 * .6 + ratio * .4, item * value2 * value4 * 1.02, value2 * value4 * fold, .95, item);
      const value16 = addLeafVertex(value6 * .6 + ratio2 * .4, item * value3 * value4 * 1.02, value3 * value4 * fold, .97, item);
      if (item > 0) {
        leafLayer.quad(value15, value16, value14, value13);
      } else {
        leafLayer.quad(value15, value13, value14, value16);
      }
    }
    for (let index2 = (fullSegmentCount - segmentCount) * (leafShape === "banana" ? 3 : 1); index2 > 0; index2--) {
      rng.next();
    }
  }
  leafLayer.end();
}
function leafyPlant(materials, kind, options, random) {
  const value = options.n ?? 11;
  const value2 = options.leaf ?? options.h * .42;
  const value3 = options.colors ?? leafGreens;
  for (let index = 0; index < value; index++) {
    const ratio = (index + .5) / value;
    const value4 = index * 2.399963 + random.gauss() * .25;
    const value5 = options.h * (kind === "banana" ? .3 + .3 * ratio : .28 + .72 * ratio) * random.range(.92, 1.06);
    const value6 = (options.spread ?? .5) * options.h * (1.05 - .75 * ratio) * random.range(.7, 1.15);
    const at = [options.at[0] + Math.cos(value4) * value6, options.at[1] + value5, options.at[2] + Math.sin(value4) * value6];
    materials.leaf.tube(smoothPath([options.at, [options.at[0] + (at[0] - options.at[0]) * .3, options.at[1] + value5 * .72, options.at[2] + (at[2] - options.at[2]) * .3], at], options.h < .7 ? 2 : 4), value8 => (kind === "banana" ? .045 : .022) * (1.3 - value8 * .7), {
      color: blendColors(random.pick(value3), "#8a9a58", .4),
      sides: 3,
      cap: false,
      seg: 9,
      sway: (first, second) => Math.max(0, (second - options.at[1]) / options.h) * (options.sway ?? .35)
    });
    const value7 = varyColor(random.pick(value3), random, .012, .05, .025);
    const len = value2 * random.range(.85, 1.2) * (kind === "banana" ? 1.9 : 1);
    cutLeaf(materials, kind, {
      at,
      yaw: value4 + random.gauss() * .15,
      len,
      roll: random.gauss() * .2,
      pitch: kind === "banana" ? .95 + .35 * ratio : -.1 + .5 * ratio,
      bend: kind === "banana" ? 1.5 - .6 * ratio : .75
    }, value2 * (kind === "banana" ? .3 : kind === "heart" ? .42 : .52), value7, random, {
      sway: options.sway ?? .35,
      k: (options.dark ?? 1) * (.72 + .34 * ratio)
    });
  }
}
const monstera = (materials, options, random) => leafyPlant(materials, "split", options, random);
const banana = (materials, options, random) => leafyPlant(materials, "banana", options, random);
const philodendron = (materials, options, random) => leafyPlant(materials, "heart", options, random);
function bladePlant(materials, options, random) {
  const value = options.n ?? 12;
  for (let index = 0; index < value; index++) {
    const ratio = index / value;
    cutLeaf(materials, "blade", {
      at: options.at,
      yaw: index * 2.399963 + random.gauss() * .1,
      pitch: (options.pitch ?? .6) + .6 * ratio,
      len: options.r * random.range(.85, 1.15),
      bend: (options.bend ?? 1.1) * (1.1 - .4 * ratio)
    }, options.r * (options.w ?? .13), varyColor(random.pick(options.colors ?? limeGreens), random), random, {
      sway: .2,
      fold: .3,
      k: (options.dark ?? 1) * (.75 + .3 * ratio)
    });
  }
}
function fernPlant(materials, options, random) {
  const leaf = materials.leaf;
  const value = options.n ?? 11;
  const value2 = leafResolution(materials, options.pairs ?? 9);
  for (let index = 0; index < value; index++) {
    const ratio = index / value;
    const yaw = index * 2.399963 + random.gauss() * .12;
    const len = options.r * random.range(.8, 1.15);
    const value3 = growthPath({
      at: options.at,
      yaw,
      pitch: (options.lift ?? .75) + .45 * ratio,
      len,
      bend: 1.5 - .5 * ratio,
      roll: random.gauss() * .15
    }, 6);
    const value4 = (options.dark ?? 1) * (.7 + .34 * ratio);
    let result = 0;
    leaf.begin({
      color: varyColor(random.pick(options.colors ?? leafGreens), random, .012, .05, .025),
      sway: () => .08 + result * .5
    });
    const apply = value12 => {
      const minValue = Math.min(5, Math.floor(value12 * 6));
      const value13 = value12 * 6 - minValue;
      const value14 = value3[minValue];
      const value15 = value3[minValue + 1];
      return {
        a: value14,
        p: [value14.p[0] + (value15.p[0] - value14.p[0]) * value13, value14.p[1] + (value15.p[1] - value14.p[1]) * value13, value14.p[2] + (value15.p[2] - value14.p[2]) * value13]
      };
    };
    for (let index2 = 0; index2 < value2; index2++) {
      const value5 = .06 + .94 * index2 / value2;
      const value6 = .06 + .94 * (index2 + 1) / value2;
      const value7 = apply(value5);
      const value8 = apply(Math.min(1, value6));
      const value9 = len * .27 * Math.pow(Math.sin(Math.PI * (.12 + .86 * value5)), .8);
      for (const item of [1, -1]) {
        const value10 = scaledAdd(scaledAdd(scaledAdd(value7.p, value7.a.s, item * value9), value7.a.d, value9 * .55), value7.a.n, -value9 * .2);
        const items = [value7.a.n[0] + value7.a.s[0] * item * .4, value7.a.n[1] + .2, value7.a.n[2] + value7.a.s[2] * item * .4];
        result = value5;
        const value11 = leaf.v(value7.p[0], value7.p[1], value7.p[2], items[0], items[1], items[2], 0, 0, value4 * .72);
        leaf.v(value8.p[0], value8.p[1], value8.p[2], items[0], items[1], items[2], 0, 0, value4 * .84);
        result = Math.min(1, value5 + .15);
        leaf.v(value10[0], value10[1], value10[2], items[0], items[1], items[2], 0, 0, value4 * 1.16);
        if (item > 0) {
          leaf.tri(value11, value11 + 1, value11 + 2);
        } else {
          leaf.tri(value11, value11 + 2, value11 + 1);
        }
      }
    }
    leaf.end();
  }
}
function frondPlant(materials, options, random) {
  const value = options.n ?? 11;
  const value2 = options.r ?? options.h * .34;
  const leaf = materials.leaf;
  for (let index = 0; index < value; index++) {
    const ratio = (index + .5) / value;
    const value3 = index * 2.399963 + random.gauss() * .2;
    const value4 = .15 + 1.1 * ratio;
    const value5 = options.h * (.42 + .3 * ratio);
    const items = [options.at[0], options.at[1] + (options.trunk ?? 0), options.at[2]];
    const items2 = [items[0] + Math.cos(value3) * Math.cos(value4) * value5, items[1] + Math.sin(value4) * value5, items[2] + Math.sin(value3) * Math.cos(value4) * value5];
    const color = varyColor(random.pick(options.colors ?? leafGreens), random, .012, .05, .03);
    leaf.tube([items, items2], .02, {
      color: scaleColor(color, .9),
      sides: 4,
      cap: false,
      seg: 9,
      sway: (first, second) => Math.max(0, (second - items[1]) / options.h) * .4
    });
    const items3 = [Math.cos(value3), 0, Math.sin(value3)];
    const items4 = [-Math.sin(value3), 0, Math.cos(value3)];
    const value6 = value4 - .75;
    const items5 = [items3[0] * Math.cos(value6), Math.sin(value6), items3[2] * Math.cos(value6)];
    const value7 = unitVector(crossProduct(items4, items5));
    if (value7[1] < 0) {
      value7[0] *= -1;
      value7[1] *= -1;
      value7[2] *= -1;
    }
    const value8 = 13;
    const value9 = 2.5;
    let result = 0;
    leaf.begin({
      color,
      sway: () => .3 + result * .35
    });
    for (let index2 = 0; index2 < value8; index2++) {
      const value10 = ((index2 + .5) / value8 - .5) * value9 * 2;
      const value11 = value9 / value8 * .92;
      const value12 = value2 * (.72 + .28 * Math.cos(value10 * .55)) * random.range(.94, 1.06);
      const apply = (x, y, z) => {
        const value18 = scaledAdd(scaledAdd(items2, items5, Math.cos(x) * y), items4, Math.sin(x) * y);
        return [value18[0] + value7[0] * z, value18[1] + value7[1] * z - y * y * .32 / value2, value18[2] + value7[2] * z];
      };
      const apply2 = (x, y, z) => leaf.v(x[0], x[1], x[2], value7[0] + items4[0] * y, value7[1] + items4[1] * y + .3, value7[2] + items4[2] * y, 0, 0, z * (options.dark ?? 1) * (.75 + .3 * ratio));
      result = 0;
      const value13 = apply2(apply(value10, .02, 0), 0, .7);
      result = .6;
      const value14 = apply2(apply(value10 - value11, value12 * .62, 0), -.7, .92);
      const value15 = apply2(apply(value10, value12 * .66, .03), 0, 1.06);
      const value16 = apply2(apply(value10 + value11, value12 * .62, 0), .7, .86);
      result = 1;
      const value17 = apply2(apply(value10, value12, -.02), 0, 1.16);
      leaf.tri(value13, value15, value14);
      leaf.tri(value13, value16, value15);
      leaf.tri(value14, value15, value17);
      leaf.tri(value15, value16, value17);
    }
    leaf.end();
  }
}
function palmFrond(materials, options, random) {
  const leaf = materials.leaf;
  const value = leafResolution(materials, options.pairs ?? 20);
  for (let index = 0; index < options.n; index++) {
    const ratio = (index + .5) / options.n;
    const yaw = index * 2.399963 + random.gauss() * .08;
    const len = options.len * random.range(.9, 1.08) * (.86 + .14 * ratio);
    const items = growthPath({
      at: scaledAdd(options.at, [Math.cos(yaw), 0, Math.sin(yaw)], .12),
      yaw,
      pitch: (options.lift ?? .2) + .95 * ratio,
      len,
      bend: (options.droop ?? 1.5) * (1.12 - .35 * ratio)
    }, 10);
    const color = varyColor(random.pick(options.colors ?? leafGreens), random, .012, .05, .03);
    const value2 = (options.dark ?? 1) * (.62 + .42 * ratio);
    let result = 0;
    leaf.begin({
      color,
      sway: () => .12 + result * result * .95
    });
    for (let index2 = 0; index2 < value; index2++) {
      result = .1 + .9 * (index2 + .5) / value;
      const minValue = Math.min(9, Math.floor(result * 10));
      const value3 = result * 10 - minValue;
      const item = items[minValue];
      const item2 = items[minValue + 1];
      const items2 = [item.p[0] + (item2.p[0] - item.p[0]) * value3, item.p[1] + (item2.p[1] - item.p[1]) * value3, item.p[2] + (item2.p[2] - item.p[2]) * value3];
      const value4 = len * (options.leaflet ?? .26) * Math.pow(Math.sin(Math.PI * (.08 + .86 * Math.pow(result, .75))), .8);
      const value5 = len / value * .62;
      for (const item3 of [1, -1]) {
        const value6 = unitVector([item.s[0] * item3 + item.d[0] * .55, item.s[1] * item3 + item.d[1] * .55 + .1, item.s[2] * item3 + item.d[2] * .55]);
        const value7 = scaledAdd(items2, value6, value4 * .5);
        const value8 = scaledAdd(items2, value6, value4);
        value8[1] -= value4 * (.36 + .2 * result);
        const items3 = [item.n[0] + item.s[0] * item3 * .35, item.n[1] + .3, item.n[2] + item.s[2] * item3 * .35];
        const value9 = leaf.v(items2[0], items2[1], items2[2], items3[0], items3[1], items3[2], 0, 0, value2 * .74);
        const value10 = value5 * .5;
        leaf.v(value7[0] + item.d[0] * value10, value7[1] + item.d[1] * value10, value7[2] + item.d[2] * value10, items3[0], items3[1], items3[2], 0, 0, value2);
        leaf.v(value8[0], value8[1], value8[2], items3[0], items3[1], items3[2], 0, 0, value2 * 1.18);
        leaf.v(value7[0] - item.d[0] * value10, value7[1] - item.d[1] * value10, value7[2] - item.d[2] * value10, items3[0], items3[1], items3[2], 0, 0, value2 * .9);
        if (item3 > 0) {
          leaf.quad(value9, value9 + 1, value9 + 2, value9 + 3);
        } else {
          leaf.quad(value9, value9 + 3, value9 + 2, value9 + 1);
        }
      }
    }
    leaf.end();
    leaf.tube(options.len > 4 ? items.map(item4 => item4.p) : items.filter((item4, index3) => index3 % 2 === 0).map(item4 => item4.p), value11 => .05 * (options.len / 4.5) * (1.1 - value11 * .95), {
      color: blendColors(color, "#a8a860", .45),
      sides: options.len > 4 ? 4 : 3,
      cap: false,
      seg: 9,
      sway: (x, y, z) => {
        const ratio2 = Math.hypot(x - options.at[0], y - options.at[1], z - options.at[2]) / options.len;
        return .12 + ratio2 * ratio2 * .8;
      }
    });
  }
}
function plantPalm(court, materials, options, random) {
  const value = options.lean ?? .5;
  const value2 = options.yaw ?? 0;
  const at = [options.at[0] + Math.cos(value2) * value, options.at[1] + options.h, options.at[2] + Math.sin(value2) * value];
  court.std("matte").tube(smoothPath([options.at, [options.at[0] + Math.cos(value2) * value * .2, options.at[1] + options.h * .5, options.at[2] + Math.sin(value2) * value * .2], at], 12), value3 => .13 * (1.35 - .5 * value3) * (1 + Math.round(value3 * 26) % 2 * .12), {
    color: "#5d5140",
    top: "#8a7a5c",
    sides: 7,
    seg: 9
  });
  palmFrond(materials, {
    at,
    n: options.n ?? 11,
    len: options.len ?? 1.9,
    pairs: 13,
    dark: options.dark,
    lift: .25
  }, random);
}
function drawPetals(value, value2, value3, value4, value5, value6, value7) {
  const bloom = value.bloom;
  const items = [Math.sin(value3), .12, Math.cos(value3)];
  const items2 = [Math.cos(value3), 0, -Math.sin(value3)];
  const value8 = unitVector(crossProduct(items, items2));
  const apply = (x, y, z) => [value2[0] + items2[0] * x + value8[0] * y + items[0] * z, value2[1] + items2[1] * x + value8[1] * y + items[1] * z, value2[2] + items2[2] * x + value8[2] * y + items[2] * z];
  const apply2 = (value9, value10, value11, color, value12) => {
    const sine = Math.sin(value9);
    const cosine = Math.cos(value9);
    const apply3 = (x, y, z) => apply(sine * x + cosine * y, cosine * x - sine * y, z);
    bloom.begin({
      color,
      sway: .5
    });
    const apply4 = (first, second) => bloom.v(first[0], first[1], first[2], items[0], items[1] + .35, items[2], 0, 0, second * value7);
    const value13 = apply4(apply3(0, 0, value12), .78);
    apply4(apply3(value10 * .55, value11, value12 + value4 * .12), 1);
    apply4(apply3(value10, 0, value12 - value4 * .05), 1.06);
    apply4(apply3(value10 * .55, -value11, value12 + value4 * .12), 1);
    bloom.quad(value13, value13 + 1, value13 + 2, value13 + 3);
    bloom.end();
  };
  for (const item of [0, 2.25, -2.25]) {
    apply2(item, value4, value4 * .34, value5, 0);
  }
  for (const item2 of [1.2, -1.2]) {
    apply2(item2, value4 * 1.08, value4 * .55, value5, value4 * .06);
  }
  apply2(Math.PI, value4 * .62, value4 * .32, value6, value4 * .2);
}
function pottedFlowers(court, materials, options, random) {
  const value = options.h ?? .7;
  const value2 = options.size ?? .085;
  let result = options.at[1];
  if (options.pot !== false) {
    court.std("satin").lathe([[.07, 0], [.11, .14], [.125, .14], [.125, .17], [.1, .17]], {
      at: options.at,
      color: options.pot ?? "#a9603f",
      sides: 10
    });
    result += .14;
  }
  const at = [options.at[0], result, options.at[2]];
  bladePlant(materials, {
    at,
    r: .3,
    n: 5,
    w: .17,
    pitch: .35,
    bend: .9,
    colors: leafGreens
  }, random);
  const value3 = options.sprays ?? 2;
  for (let index = 0; index < value3; index++) {
    const value4 = (options.yaw ?? 0) + (index - (value3 - 1) / 2) * .9 + random.gauss() * .15;
    const sine = Math.sin(value4);
    const cosine = Math.cos(value4);
    const value5 = value * random.range(.85, 1.12);
    const value6 = smoothPath([at, [at[0] + sine * .06, result + value5 * .6, at[2] + cosine * .06], [at[0] + sine * value5 * .24, result + value5, at[2] + cosine * value5 * .24], [at[0] + sine * value5 * .58, result + value5 * .9, at[2] + cosine * value5 * .58]], 12);
    materials.leaf.tube(value6, .007, {
      color: "#5a7a3a",
      sides: 3,
      cap: false,
      seg: 9,
      sway: (first, second) => Math.max(0, (second - result) / value) * .45
    });
    const value7 = varyColor(options.color, random, .01, .05, .02);
    const value8 = 6;
    for (let index2 = 0; index2 < value8; index2++) {
      const value9 = value6[12 - Math.round(index2 * 1.05)];
      drawPetals(materials, [value9[0] + random.gauss() * .015, value9[1] - .02, value9[2] + .02], (options.yaw ?? 0) + random.gauss() * .35, value2 * (.78 + .32 * (index2 / value8)), value7, blendColors(value7, "#8a1f6a", .55), random.range(.9, 1.06));
    }
  }
}
function waterLily(value, value2, value3, value4, value5) {
  const bloom = value.bloom;
  for (let index = 0; index < 3; index++) {
    const value6 = 9 - index * 2;
    const value7 = [.32, .72, 1.1][index];
    for (let index2 = 0; index2 < value6; index2++) {
      const value8 = index2 / value6 * fullCircle + index * .5 + value5.gauss() * .05;
      const value9 = value3 * [1, .86, .62][index];
      const items = [Math.cos(value8) * Math.cos(value7), Math.sin(value7), Math.sin(value8) * Math.cos(value7)];
      const items2 = [-Math.sin(value8), 0, Math.cos(value8)];
      bloom.begin({
        color: blendColors(value4, "#fff4ee", .18 * index),
        sway: 0
      });
      const apply = (first, second) => bloom.v(first[0], first[1], first[2], items[0] * -.4, 1, items[2] * -.4, 0, 0, second);
      const value10 = scaledAdd(value2, items, value9 * .55);
      const value11 = apply([value2[0], value2[1], value2[2]], .7);
      apply(scaledAdd(value10, items2, value9 * .2), .95);
      apply([value2[0] + items[0] * value9, value2[1] + items[1] * value9 + value9 * .12, value2[2] + items[2] * value9], 1.1);
      apply(scaledAdd(value10, items2, -value9 * .2), .95);
      bloom.quad(value11, value11 + 1, value11 + 2, value11 + 3);
      bloom.end();
    }
  }
  bloom.sphere(value3 * .16, {
    at: [value2[0], value2[1] + value3 * .16, value2[2]],
    color: "#ffd26a",
    sides: 6
  });
}
function lilyPad(value, value2, value3, color, value4) {
  const leaf = value.leaf;
  const value5 = 22;
  leaf.begin({
    color,
    sway: 0
  });
  const value6 = leaf.v(value2[0], value2[1] + .004, value2[2], 0, 1, 0, 0, 0, .8);
  let result = -1;
  for (let index = 0; index <= value5; index++) {
    const value7 = value4 + .16 + (fullCircle - .32) * index / value5;
    const cosine = Math.cos(value7);
    const sine = Math.sin(value7);
    const value8 = index % 2 ? .84 : 1.06;
    const value9 = leaf.v(value2[0] + cosine * value3 * .93, value2[1] + .006, value2[2] + sine * value3 * .93, 0, 1, 0, 0, 0, value8);
    leaf.v(value2[0] + cosine * value3 * .95, value2[1] + .008, value2[2] + sine * value3 * .95, -cosine, .5, -sine, 0, 0, 1.1);
    leaf.v(value2[0] + cosine * value3, value2[1] + value3 * .09, value2[2] + sine * value3, cosine, .6, sine, 0, 0, 1.3);
    if (result >= 0) {
      leaf.tri(value6, value9, result);
      leaf.quad(result + 1, value9 + 1, value9 + 2, result + 2);
    }
    result = value9;
  }
  leaf.end();
}
function addPondPlants(court, materials, at, count, radius, color, random) {
  for (let index = 0; index < count; index++) {
    const value = at[0] + random.gauss() * radius;
    const value2 = at[2] + random.gauss() * radius * .5;
    const value3 = random.range(.1, .26);
    const value4 = value3 * random.range(.42, .6);
    court.std("matte").cyl(.014, .01, value3, {
      at: [value, at[1], value2],
      color: "#cfc6a8",
      sides: 5,
      cap: "none"
    });
    materials.bloom.lathe([[value4, 0], [value4 * .86, value4 * .32], [value4 * .45, value4 * .6], [.001, value4 * .68]], {
      at: [value, at[1] + value3 - value4 * .1, value2],
      color: varyColor(color, random),
      sides: 9
    });
  }
}
function clump(materials, options, random) {
  const leaf = materials.leaf;
  const cosine = Math.cos(options.ry ?? 0);
  const sine = Math.sin(options.ry ?? 0);
  const value = options.leaf ?? .3;
  const apply = (x, y, z) => [options.at[0] + cosine * x + sine * z, options.at[1] + y, options.at[2] - sine * x + cosine * z];
  const apply2 = (x, y, z) => [cosine * x + sine * z, y, -sine * x + cosine * z];
  for (let index = 0; index < options.n; index++) {
    const value2 = random.range(-options.w / 2, options.w / 2);
    const value3 = random.next() * options.h;
    if (options.inside && !options.inside(value2, value3)) {
      continue;
    }
    const value4 = Math.sin(value2 * .62 + value3 * .55 + Math.sin(value3 * .8 + value2 * .3) * 1.2 + options.at[0]) * .5 + .5;
    const minValue = Math.min(options.colors.length - 1, Math.floor((value4 + random.gauss() * .05) * options.colors.length));
    const color = varyColor(options.colors[Math.max(0, minValue)], random, .01, .04, .018);
    const matches = minValue % 2 === 0;
    const value5 = value * (matches ? 1.35 : .85) * random.range(.8, 1.2);
    const value6 = value5 * (matches ? .2 : .42);
    const value7 = random.gauss() * (matches ? .75 : .5);
    const value8 = unitVector(apply2(Math.sin(value7), -Math.cos(value7), .55));
    const value9 = unitVector(apply2(Math.cos(value7), Math.sin(value7), 0));
    const value10 = apply(value2, value3, .05 + random.next() * .12);
    const value11 = apply2(random.gauss() * .18, .5, 1);
    const value12 = (options.dark ?? 1) * random.range(.72, 1.08) * (.8 + .25 * (value3 / options.h));
    leaf.begin({
      color,
      sway: .1
    });
    const apply3 = (x, y, z) => leaf.v(x[0], x[1], x[2], value11[0] + value9[0] * z, value11[1], value11[2] + value9[2] * z, 0, 0, y * value12);
    const value13 = scaledAdd(value10, value8, value5 * .45);
    const value14 = scaledAdd(value10, value8, value5);
    value14[1] -= value5 * .12;
    const value15 = apply3(value10, .66, 0);
    apply3(scaledAdd(value13, value9, value6), 1, .4);
    apply3(value14, 1.14, 0);
    apply3(scaledAdd(value13, value9, -value6), .92, -.4);
    leaf.quad(value15, value15 + 1, value15 + 2, value15 + 3);
    leaf.end();
  }
}
function gardenBed(court, materials, options, random) {
  const {
    at,
    r: options2
  } = options;
  court.std("metal").pipe([at[0], options.top, at[2]], [at[0], at[1] + options2 * 1.6, at[2]], .012, {
    color: "#8a6a30",
    sides: 4,
    cap: false,
    seg: 9
  });
  for (let index = 0; index < 4; index++) {
    const value = index / 4 * fullCircle + .4;
    materials.fine.pipe([at[0], at[1] + options2 * 1.7, at[2]], [at[0] + Math.cos(value) * options2 * .95, at[1] + .02, at[2] + Math.sin(value) * options2 * .95], .008, {
      color: "#8a6a30",
      sides: 3,
      cap: false,
      seg: 9
    });
  }
  court.std("matte").lathe([[.02, -options2 * .78], [options2 * .6, -options2 * .58], [options2 * .92, -options2 * .2], [options2, .02], [options2 * .4, options2 * .18]], {
    at,
    color: "#38452a",
    top: "#55663a",
    sides: 12
  });
  const rounded = Math.round(24 * (options2 / .4));
  for (let index2 = 0; index2 < rounded; index2++) {
    const yaw = random.next() * fullCircle;
    const value2 = random.range(-.3, 1.2);
    const at2 = [at[0] + Math.cos(yaw) * Math.cos(value2) * options2 * .7, at[1] + Math.sin(value2) * options2 * .5, at[2] + Math.sin(yaw) * Math.cos(value2) * options2 * .7];
    cutLeaf(materials, "heart", {
      at: at2,
      yaw,
      pitch: value2 * .6 + .2,
      len: options2 * .8,
      bend: 1.1
    }, options2 * .27, varyColor(random.pick(limeGreens), random), random, {
      sway: .4,
      k: random.range(.75, 1.05)
    });
  }
  const rounded2 = Math.round(7 * (options2 / .4));
  for (let index3 = 0; index3 < rounded2; index3++) {
    const value3 = index3 / rounded2 * fullCircle + random.gauss() * .2;
    const value4 = options.trail * random.range(.45, 1);
    hedge(materials, [at[0] + Math.cos(value3) * options2 * .9, at[1] + .02, at[2] + Math.sin(value3) * options2 * .9], value4, value3, .14, random, {
      color: options.bloom,
      amount: .3
    });
  }
}
function hedge(value, value2, value3, value4, value5, value6, value7, value8 = leafGreens) {
  const maxValue = Math.max(3, Math.round(value3 / (value5 * .95)));
  const cosine = Math.cos(value4);
  const sine = Math.sin(value4);
  const apply = value17 => [value2[0] + cosine * .14 * Math.sin(Math.min(1, value17 * 2.2) * 1.5), value2[1] - value3 * value17, value2[2] + sine * .14 * Math.sin(Math.min(1, value17 * 2.2) * 1.5)];
  value.leaf.tube([apply(0), apply(.35), apply(1)], .008, {
    color: "#4d5a30",
    sides: 3,
    cap: false,
    seg: 9,
    sway: (first, second) => Math.min(1.1, (value2[1] - second) * .32)
  });
  for (let index = 0; index < maxValue; index++) {
    const ratio = (index + .6) / maxValue;
    const value9 = apply(ratio);
    const sway = Math.min(1.1, value3 * ratio * .32);
    for (const item of [1, -1]) {
      const value10 = value4 + item * 1.35 + value6.gauss() * .5;
      const value11 = value5 * (1.25 - .55 * ratio) * value6.range(.8, 1.2);
      const value12 = value7 && value6.chance(value7.amount * (.4 + ratio));
      const value13 = value12 ? value.bloom : value.leaf;
      const value14 = unitVector([Math.cos(value10), value12 ? -.1 : -.55, Math.sin(value10)]);
      const items = [-Math.sin(value10), 0, Math.cos(value10)];
      value13.begin({
        color: value12 ? varyColor(value7.color, value6, .012, .05, .03) : varyColor(value6.pick(value8), value6),
        sway
      });
      const items2 = [Math.cos(value10) * .5, .8, Math.sin(value10) * .5];
      const apply2 = (first, second) => value13.v(first[0], first[1], first[2], items2[0], items2[1], items2[2], 0, 0, second);
      const value15 = scaledAdd(value9, value14, value11 * .45);
      const value16 = apply2(value9, .7);
      apply2(scaledAdd(value15, items, value11 * .36), 1);
      apply2(scaledAdd(value9, value14, value11), 1.12);
      apply2(scaledAdd(value15, items, -value11 * .36), .92);
      value13.quad(value16, value16 + 1, value16 + 2, value16 + 3);
      value13.end();
    }
  }
}
function creeper(materials, from, to, width, random) {
  const distance = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const maxValue = Math.max(1, Math.round(distance / width.step));
  for (let index = 0; index <= maxValue; index++) {
    const maxValue2 = Math.max(0, Math.min(1, (index + random.gauss() * .3) / maxValue));
    const value = width.len(maxValue2) * random.range(.6, 1.15);
    if (!(value < .15)) {
      hedge(materials, [from[0] + (to[0] - from[0]) * maxValue2, from[1] + (to[1] - from[1]) * maxValue2, from[2] + (to[2] - from[2]) * maxValue2], value, random.next() * fullCircle, width.size ?? .13, random, width.bloom, width.colors);
    }
  }
}
function banyan(court, materials, at, height, random) {
  const value = court.std("matte");
  const items = [];
  for (let index = 0; index <= 44; index++) {
    const ratio = index / 44;
    items.push([at[0] + .1 * Math.sin(ratio * 2.6), at[1] + height * ratio, at[2]]);
  }
  value.tube(items, value9 => (.44 + .34 * Math.exp(-value9 * 7) - .06 * value9) * (1 + Math.round(value9 * 44) % 2 * .075), {
    color: "#5a4c3a",
    top: "#8d7d60",
    sides: 16,
    seg: 9,
    foot: .3
  });
  const at2 = [items[44][0], at[1] + height, at[2]];
  value.lathe([[.4, -1.1], [.56, -.7], [.5, -.2], [.3, .25], [.02, .5]], {
    at: at2,
    color: "#6e6a3a",
    top: "#8fa050",
    sides: 14
  });
  for (let index2 = 0; index2 < 26; index2++) {
    const value2 = index2 * 2.4;
    const value3 = -1.15 + index2 / 26 * 1;
    value.beam([at2[0] + Math.cos(value2) * .4, at2[1] + value3, at2[2] + Math.sin(value2) * .4], [at2[0] + Math.cos(value2) * .78, at2[1] + value3 + .34, at2[2] + Math.sin(value2) * .78], .14, .05, {
      color: index2 % 2 ? "#7d6c48" : "#655a3c"
    });
  }
  for (let index3 = 0; index3 < 9; index3++) {
    const value4 = index3 / 9 * fullCircle + .2;
    value.tube(smoothPath([[at[0] + Math.cos(value4) * .55, at[1] + .75, at[2] + Math.sin(value4) * .55], [at[0] + Math.cos(value4) * .95, at[1] + .32, at[2] + Math.sin(value4) * .95], [at[0] + Math.cos(value4 + .2) * 1.6, at[1] + .02, at[2] + Math.sin(value4 + .2) * 1.6]], 6), value9 => .13 * (1.1 - value9 * .75), {
      color: "#54473a",
      sides: 6,
      seg: 9,
      cap: false
    });
  }
  palmFrond(materials, {
    at: [at2[0], at2[1] + .1, at2[2]],
    n: 24,
    len: 5,
    pairs: 26,
    lift: .02,
    droop: 1.55,
    leaflet: .24,
    colors: ["#3b7a44", "#4b8c48", "#2f6b40"]
  }, random);
  for (let index4 = 0; index4 < 7; index4++) {
    const value5 = index4 / 7 * fullCircle + .5;
    const value6 = random.range(.4, .7);
    const value7 = smoothPath([[at2[0] + Math.cos(value5) * .4, at2[1] - .25, at2[2] + Math.sin(value5) * .4], [at2[0] + Math.cos(value5) * 1.05, at2[1] - .2, at2[2] + Math.sin(value5) * 1.05], [at2[0] + Math.cos(value5) * 1.35, at2[1] - .35 - value6, at2[2] + Math.sin(value5) * 1.35]], 8);
    materials.leaf.tube(value7, .025, {
      color: "#a88a3a",
      sides: 4,
      cap: false,
      seg: 9,
      sway: (first, second) => Math.max(0, at2[1] - second) * .12
    });
    for (let index5 = 0; index5 < 26; index5++) {
      const value8 = value7[3 + index5 % 6];
      materials.bloom.sphere(random.range(.05, .085), {
        at: [value8[0] + random.gauss() * .11, value8[1] + random.range(-.25, .1), value8[2] + random.gauss() * .11],
        color: varyColor(random.pick(["#e8913a", "#d9632f", "#f0b850"]), random),
        sides: 5,
        sway: .16
      });
    }
  }
}
const shadeLeaves = [...forestGreens, "#2a5a3a"];
const gardenRocks = [[17.6, 12.2], [19.6, 13.9]];
const orchidPink = "#e58fb8";
const orchidViolet = "#a06ad0";
const orchidCream = "#f3e4d2";
const orchidCoral = "#e8785a";
function plantRotunda(court, materials, random) {
  const items = [rotundaCenter[0], .7, rotundaCenter[2]];
  banyan(court, materials, items, 7.7, random);
  for (let index = 0; index < 9; index++) {
    const value = index / 9 * fullCircle + .3;
    fernPlant(materials, {
      at: radialPoint(2.28, value, .76),
      r: .55,
      n: 7,
      lift: .5,
      colors: leafGreens
    }, random);
  }
  [[.35, 5.3, .78], [.62, 4.55, .5], [.12, 4.6, .42], [-.32, 5.6, .7], [-.62, 5, .86], [-.42, 4.3, .4], [-.95, 5.7, .55], [1, 5.7, .62], [1.35, 5, .7], [-1.45, 5.2, .74], [2.2, 5.2, .7], [-2.3, 5.4, .7], [.02, 6.1, .34], [.82, 6.2, .36]].forEach(([item6, item7, item8], index5) => lilyPad(materials, radialPoint(item7, item6, pondLayout.y + .012), item8, index5 % 3 ? "#4f8a4a" : "#5f9a50", random.next() * fullCircle));
  for (const [item, item2, item3, item4] of [[.18, 5.35, .3, 0], [-.2, 5, .24, 1], [-.8, 5.45, .3, 0], [.75, 5.3, .27, 2], [1.2, 5.7, .26, 1], [-.5, 6.15, .22, 2], [-1.25, 5.9, .28, 0]]) {
    waterLily(materials, radialPoint(item2, item, pondLayout.y + .05), item3, [orchidPink, orchidCream, "#e9a5c4"][item4], random);
  }
  for (const item5 of [1.7, 2.3, -1.8, -2.5]) {
    bladePlant(materials, {
      at: radialPoint(6.2, item5, pondLayout.y),
      r: 1.3,
      n: 9,
      w: .05,
      pitch: 1.1,
      bend: .5,
      colors: leafGreens
    }, random);
  }
  const value2 = 17;
  for (let index2 = 0; index2 < value2; index2++) {
    const value3 = rotundaOpening + .22 + (fullCircle - rotundaOpening * 2 - .44) * index2 / (value2 - 1);
    const at = radialPoint(rotundaRadius - 1.05 + random.gauss() * .12, value3, .1);
    const value4 = index2 * 7 % 5;
    const value5 = random.range(2.1, 2.9);
    if (value4 === 0) {
      banana(materials, {
        at,
        h: value5 * 1.05,
        n: 7,
        leaf: .95,
        colors: forestGreens
      }, random);
    } else {
      if (value4 === 1 || value4 === 3) {
        monstera(materials, {
          at,
          h: value5 * .85,
          n: 11,
          leaf: .85,
          colors: forestGreens,
          spread: .45
        }, random);
      } else {
        if (value4 === 2) {
          frondPlant(materials, {
            at,
            h: value5,
            n: 9,
            r: .85,
            colors: forestGreens
          }, random);
        } else {
          plantPalm(court, materials, {
            at,
            h: 1.5,
            len: 1.4,
            n: 10,
            lean: .2
          }, random);
        }
      }
    }
  }
  for (let index3 = 0; index3 < 1300; index3++) {
    const value6 = rotundaOpening + .1 + random.next() * (fullCircle - rotundaOpening * 2 - .2);
    const value7 = random.next() ** 1.2 * (2.1 + .5 * Math.sin(value6 * 9) + .35 * Math.sin(value6 * 23));
    const value8 = radialPoint(rotundaRadius - .55 - .5 * (1 - value7 / 3) * random.next(), value6, .1 + value7);
    const value9 = random.range(.24, .4);
    const value10 = random.gauss() * .7;
    const items2 = [-Math.sin(value6), .45, -Math.cos(value6)];
    const value11 = Math.cos(value6) * Math.cos(value10);
    const value12 = -Math.sin(value6) * Math.cos(value10);
    const sine = Math.sin(value10);
    materials.leaf.begin({
      color: varyColor(random.pick(forestGreens), random, .012, .05, .02),
      sway: .12
    });
    const apply = (x, y, z) => materials.leaf.v(value8[0] + value11 * x - Math.sin(value6) * .18 * (y < 0 ? 1 : 0), value8[1] + sine * x + y, value8[2] + value12 * x - Math.cos(value6) * .18 * (y < 0 ? 1 : 0), items2[0], items2[1], items2[2], 0, 0, z * (.62 + .2 * value7));
    const value13 = apply(0, 0, .7);
    apply(-value9 * .42, -value9 * .5, .95);
    apply(0, -value9 * 1.15, 1.1);
    apply(value9 * .42, -value9 * .5, .9);
    materials.leaf.quad(value13, value13 + 1, value13 + 2, value13 + 3);
    materials.leaf.end();
  }
  plantPalm(court, materials, {
    at: radialPoint(7.62, 1.32, .1),
    h: 5.4,
    lean: .7,
    yaw: .4,
    len: 2.4,
    n: 13
  }, random);
  plantPalm(court, materials, {
    at: radialPoint(7.62, -1.22, .1),
    h: 4.7,
    lean: .8,
    yaw: 2.7,
    len: 2.3,
    n: 13
  }, random);
  plantPalm(court, materials, {
    at: radialPoint(7.62, -2.05, .1),
    h: 6.1,
    lean: .5,
    yaw: 3.6,
    len: 2.3,
    n: 12
  }, random);
  plantPalm(court, materials, {
    at: radialPoint(7.62, 2.2, .1),
    h: 4.3,
    lean: .5,
    yaw: 1,
    len: 2.2,
    n: 12
  }, random);
  const value14 = 22;
  for (let index4 = 0; index4 < value14; index4++) {
    const value15 = rotundaOpening + .18 + (fullCircle - rotundaOpening * 2 - .36) * index4 / value14;
    const value16 = rotundaOpening + .18 + (fullCircle - rotundaOpening * 2 - .36) * (index4 + 1) / value14;
    creeper(materials, radialPoint(8, value15, galleryY - .12), radialPoint(8, value16, galleryY - .12), {
      step: .38,
      size: .17,
      len: value17 => .55 + .6 * Math.max(0, Math.sin((index4 + value17) * 1.35)) ** 2,
      colors: limeGreens,
      bloom: index4 % 5 === 2 ? {
        color: orchidPink,
        amount: .4
      } : undefined
    }, random);
  }
}
function planterDisplay(court, materials, at, yaw, random) {
  court.b.group({
    at,
    ry: yaw
  }, () => {
    const value = court.std("satin");
    const values = [petals[0], petals[2], petals[1], petals[3], orchidCream, orchidCoral];
    for (let index = 0; index < 3; index++) {
      const value2 = 1.25 + index * .56;
      const value3 = -index * .62;
      const value4 = 4.6 - index * .7;
      value.box(value4, .05, .5, {
        at: [0, value2, value3],
        color: glassSteel,
        bevel: .01,
        seg: 1.6
      });
      materials.fine.box(value4, .09, .02, {
        at: [0, value2 - .05, value3 + .25],
        color: glassSteel
      });
      const rounded = Math.round(value4 / .62);
      for (let index2 = 0; index2 < rounded; index2++) {
        const at2 = [-value4 / 2 + .32 + (value4 - .64) * index2 / (rounded - 1) + random.gauss() * .03, value2 + .025, value3 + random.gauss() * .04];
        pottedFlowers(court, materials, {
          at: at2,
          h: random.range(.6, .82),
          color: values[(index2 * 5 + index * 2) % values.length],
          yaw: random.gauss() * .4,
          sprays: 1 + (index2 + index) % 2,
          size: .095,
          pot: index2 % 2 ? "#8f4f34" : "#4a6a5c"
        }, random);
      }
    }
    for (const item of [-1.9, 0, 1.9]) {
      value.beam([item, 0, .2], [item * .8, 2.4, -1.3], .06, .06, {
        color: glassSteel,
        seg: 1.4
      });
    }
    for (const item2 of [-1.9, 1.9]) {
      value.pipe([item2, 0, .2], [item2, 1.25, .2], .035, {
        color: glassSteel,
        sides: 8
      });
    }
  });
}
function plantOutcrop(court, materials, random, at, size) {
  const [at2,, at3] = at;
  const color = "#5d6354";
  const accent = "#48683a";
  [[-1.7, 0, 0, 1.9, 1.7, 1.5], [1.7, 0, 0, 1.9, 1.5, 1.5], [0, 0, -.6, 2.6, 2.1, 1.2], [-1.2, 1.3, -.5, 1.6, 1.3, 1.1], [1.25, 1.2, -.5, 1.5, 1.2, 1.1], [0, 1.9, -.8, 1.9, .8, 1], [-2.7, 0, .3, 1.2, .9, 1.1], [2.8, 0, .3, 1.3, .8, 1.1]].forEach(([item4, item5, item6, item7, item8, item9], index) => addBoulder(court, {
    at: [at2 + item4, item5, at3 + item6],
    ry: size.next() * .6 - .3,
    size: [item7, item8, item9],
    color,
    accent,
    seed: index + 3
  }));
  addTrickle(court, random, {
    at: [at2 + .05, 1.45, at3 + .2],
    w: .95,
    h: 2.3
  });
  for (const [item, item2, item3] of [[-1.9, 1.62, .9], [-.95, 2.45, .85], [.95, 2.4, .8], [2, 1.45, .9], [-2.7, .85, .8], [2.8, .75, .8], [.1, 2.75, .7]]) {
    fernPlant(materials, {
      at: [at2 + item, item2, at3 - .1 + size.gauss() * .1],
      r: item3,
      n: 10,
      lift: .8,
      colors: item2 > 2 ? limeGreens : leafGreens
    }, size);
  }
  addPondPlants(court, materials, [at2 - 1.6, .05, at3 + 1.05], 9, .45, "#c98a5a", size);
  addPondPlants(court, materials, [at2 + 1.9, .05, at3 + 1.05], 8, .4, "#a98ab8", size);
  addSteam(court, {
    at: [at2, .35, at3 + .6],
    count: 10,
    color: "#cfdac0",
    size: [.4, 1.7],
    velocity: [.1, .28, .1],
    life: 6,
    alpha: .12
  });
}
// Plant the beds and hanging baskets along the arches, scale wall foliage with density and place the trickle over the rocks, flower shelves, two Palm House signs and four botanical plates.
function gardenBoard(court, at, yaw, size) {
  const matteLayer = court.std("matte");
  for (const item of [-1, 1]) {
    matteLayer.box(16.6, .5, .2, {
      at: [item * (6.9 + 8.3), .25, -11.35],
      color: stoneTrim,
      seg: 1.6,
      foot: .3
    });
    matteLayer.box(16.6, .04, 3, {
      at: [item * (6.9 + 8.3), .42, -12.85],
      color: barkColor,
      seg: 1.6
    });
    court.std("metal").box(16.6, .03, .26, {
      at: [item * (6.9 + 8.3), .51, -11.35],
      color: agedBrass,
      seg: 3
    });
    for (let index = 0; index < 13; index++) {
      const value = item * (7.5 + index * 1.28) + size.gauss() * .12;
      const at2 = [value, .42, -12 + size.gauss() * .15];
      if (index % 3 === 0) {
        monstera(at, {
          at: at2,
          h: size.range(1.45, 1.8),
          n: 9,
          leaf: .62,
          colors: forestGreens,
          spread: .5,
          dark: .95
        }, size);
      } else {
        if (index % 3 === 1) {
          fernPlant(at, {
            at: [value, 1, -12.2],
            r: 1.1,
            n: 11,
            lift: .85,
            colors: forestGreens
          }, size);
        } else {
          philodendron(at, {
            at: at2,
            h: size.range(1.3, 1.6),
            n: 10,
            leaf: .5,
            colors: shadeLeaves,
            spread: .5,
            dark: .95
          }, size);
        }
      }
    }
    for (const [item2, item3, item4] of [[13.9, 0, 2.5], [15.6, 1, 2.3], [17.4, 2, 2.6], [19.2, 0, 2.7], [21, 1, 2.4], [22.8, 2, 2.8]]) {
      const at3 = [item * item2, .42, -13.4];
      if (item3 === 0) {
        banana(at, {
          at: at3,
          h: item4,
          n: 8,
          leaf: .95,
          colors: forestGreens,
          dark: .95
        }, size);
      } else {
        if (item3 === 1) {
          frondPlant(at, {
            at: at3,
            h: item4,
            n: 10,
            r: .85,
            colors: forestGreens,
            dark: .95
          }, size);
        } else {
          monstera(at, {
            at: at3,
            h: item4 * .92,
            n: 11,
            leaf: .85,
            colors: forestGreens,
            spread: .42,
            dark: .95
          }, size);
        }
      }
    }
    for (const [item5, item6, item7] of [[archWidths[1], archWidths[2], 1500], [archWidths[2], naveHalfWidth + .4, 700]]) {
      const value2 = item6 - item5 - .24;
      const ratio = item * (item5 + item6) / 2;
      const minValue = Math.min(value2 / 2, 2.98);
      const value3 = 6.86 - minValue;
      const apply = (first, second) => second < value3 || Math.hypot(first, second - value3) < minValue - .62;
      matteLayer.box(value2 + .2, 6.9, .12, {
        at: [ratio, 3.45, naveBackZ - .62],
        color: "#18281d",
        seg: 1.6
      });
      clump(at, {
        at: [ratio, .4, naveBackZ - .52],
        w: Math.min(value2, 5.3),
        h: 6.4,
        n: Math.round(item7 * (.6 + .4 * court.quality.density)),
        leaf: .36,
        colors: ["#1b4f2d", "#2b6538", "#215a34", "#386f39", "#184a2d"],
        inside: (first, second) => apply(first, second + .4),
        dark: .92
      }, size);
    }
    for (const [item8, item9, item10] of [[8.4, 0, 3], [10.2, 1, 2.6], [12, 2, 3]]) {
      const at4 = [item * item8, .05, -17.6 - item9 % 2 * .8];
      if (item9 === 0) {
        banana(at, {
          at: at4,
          h: item10,
          n: 8,
          leaf: 1.05,
          colors: leafGreens
        }, size);
      } else {
        if (item9 === 1) {
          frondPlant(at, {
            at: at4,
            h: item10,
            n: 11,
            r: .95,
            colors: leafGreens
          }, size);
        } else {
          monstera(at, {
            at: at4,
            h: item10,
            n: 11,
            leaf: .95,
            colors: leafGreens
          }, size);
        }
      }
    }
    plantPalm(court, at, {
      at: [item * 9.2, 0, -18.9],
      h: 5.6,
      lean: .5,
      yaw: item > 0 ? .3 : 2.8,
      len: 2.2,
      n: 13
    }, size);
    plantPalm(court, at, {
      at: [item * 12.2, 0, -19.1],
      h: 4.9,
      lean: .4,
      yaw: item > 0 ? 2.5 : .6,
      len: 2,
      n: 12
    }, size);
    for (const [item11, item12] of [[archWidths[0], archWidths[1]], [archWidths[1], archWidths[2]], [archWidths[2], naveHalfWidth]]) {
      creeper(at, [item * item11, 6.92, naveBackZ + .2], [item * item12, 6.92, naveBackZ + .2], {
        step: .33,
        size: .18,
        len: value6 => .35 + 2.1 * Math.abs(value6 * 2 - 1) ** 3.2,
        colors: limeGreens,
        bloom: {
          color: item > 0 ? orchidPink : orchidViolet,
          amount: .22
        }
      }, size);
    }
    creeper(at, [item * (archWidths[0] + .2), galleryY - .2, naveBackZ + .16], [item * (archWidths[1] - .2), galleryY - .2, naveBackZ + .16], {
      step: .33,
      size: .15,
      len: value6 => .35 + .4 * Math.sin(value6 * 9) ** 2,
      colors: leafGreens
    }, size);
    for (const [item13, item14, item15] of [[8.9, 5.55, .4], [11.6, 5.75, .36], [16.3, 5.2, .44], [21.6, 5.5, .4]]) {
      const matches = item13 < 13;
      const top = matches ? 6.88 : eaveHeight + .4;
      if (matches) {
        court.std("metal").pipe([item * item13, top - .12, naveBackZ + .05], [item * item13, top, -13.46], .018, {
          color: "#8a6a30",
          sides: 5,
          seg: 9
        });
      }
      gardenBed(court, at, {
        at: [item * item13, item14, -13.5],
        r: item15,
        top,
        bloom: [orchidPink, orchidCream, orchidCoral, orchidViolet][Math.round(item13) % 4],
        trail: 1.3
      }, size);
    }
  }
  plantOutcrop(court, at, yaw, [-10.2, .4, -13.1], size);
  clump(at, {
    at: [10.2, .4, naveBackZ - .3],
    w: 5.2,
    h: 2.85,
    n: Math.round(620 * (.6 + .4 * court.quality.density)),
    leaf: .38,
    colors: ["#1f4a30", "#26543a", "#1c4531"],
    dark: .9
  }, size);
  matteLayer.box(5.3, 2.8, .1, {
    at: [10.2, 1.8, naveBackZ - .42],
    color: "#16261b",
    seg: 1.6
  });
  planterDisplay(court, at, [10.2, .42, -12.75], 0, size);
  for (const item16 of [-1, 1]) {
    const value4 = item16 * 6.5;
    const value5 = -12.6;
    court.std("matte").lathe([[.36, 0], [.36, .12], [.2, .22], [.16, .34], [.42, .7], [.52, 1], [.58, 1.04], [.58, 1.12], [.44, 1.12], [.4, .98]], {
      at: [value4, 0, value5],
      color: "#a9a58f",
      sides: 20,
      foot: .3
    });
    frondPlant(at, {
      at: [value4, .95, value5],
      h: 1.9,
      n: 12,
      r: .72,
      colors: leafGreens
    }, size);
    creeper(at, [value4 - .4, 1.08, value5 + .4], [value4 + .4, 1.08, value5 + .4], {
      step: .16,
      size: .12,
      len: () => .6,
      colors: limeGreens,
      bloom: {
        color: orchidPink,
        amount: .4
      }
    }, size);
  }
  for (const item17 of [-1, 1]) {
    addSign(court, {
      at: [item17 * 10.2, 7.27, naveBackZ + .24],
      size: [3.9, .56],
      kind: "board",
      depth: .06,
      edge: agedBrass,
      draw: paintPalmHouse
    });
  }
  for (const [item18, item19] of [[-13, 0], [13, 1], [-19.6, 2], [19.6, 0]]) {
    addSign(court, {
      at: [item18, 2.78, naveBackZ + .24],
      size: [.86, 1.24],
      kind: "board",
      depth: .03,
      edge: "#6a5030",
      draw: (x, y, z) => paintPlantTag(x, y, z, item19)
    });
  }
}
function addBacklitPanel(court, at, yaw, size, draw, power) {
  const {
    rect: [value, value2, value3, value4],
    layer
  } = allocateSign(court, {
    kind: "light",
    size: [yaw * 2, yaw],
    ppm: draw,
    draw: size
  });
  const value5 = at * (naveHalfWidth - .03);
  const ratio = (naveBackZ + naveFrontZ) / 2;
  const value6 = 28;
  layer.begin(power);
  const value7 = layer.v(value5, 4.6, ratio, -at, 0, 0, (value + value3) / 2, value2);
  for (let index = 0; index <= value6; index++) {
    const value8 = index / value6 * Math.PI;
    const value9 = layer.v(value5, 4.6 + Math.sin(value8) * yaw, ratio + Math.cos(value8) * yaw * at, -at, 0, 0, value + (value3 - value) * (.5 + .5 * Math.cos(value8)), value2 + (value4 - value2) * Math.sin(value8));
    if (index) {
      layer.tri(value7, value9 - 1, value9);
    }
  }
  layer.end();
}
// Frame the planted entrances with Wrenfield Gardens on the negative X side and the Palm House on the positive side, then add the Nightshade banners, café tables and garden props.
function labelExhibits(court, materials, random) {
  const matteLayer = court.std("matte");
  for (const item of [-1, 1]) {
    const value = item * 22.3;
    for (const [item2, item3] of [[-10.6, -3.6], [3.6, 15.5]]) {
      matteLayer.box(.2, .5, item3 - item2, {
        at: [item * 20.9, .25, (item2 + item3) / 2],
        color: stoneTrim,
        seg: 1.8,
        foot: .3
      });
      matteLayer.box(2.4, .04, item3 - item2, {
        at: [item * 22.1, .42, (item2 + item3) / 2],
        color: barkColor,
        seg: 2
      });
      const rounded = Math.round((item3 - item2) / 1.55);
      for (let index = 0; index < rounded; index++) {
        const value2 = item2 + .7 + (item3 - item2 - 1.4) * index / Math.max(1, rounded - 1);
        const at = [value + random.gauss() * .25, .42, value2];
        const value3 = (index * 3 + (item > 0 ? 1 : 0)) % 4;
        const value4 = random.range(2.5, 3.5);
        if (value3 === 0) {
          banana(materials, {
            at,
            h: value4,
            n: 8,
            leaf: 1.15,
            colors: leafGreens
          }, random);
        } else {
          if (value3 === 1) {
            frondPlant(materials, {
              at,
              h: value4 * .95,
              n: 10,
              r: .95,
              colors: leafGreens
            }, random);
          } else {
            if (value3 === 2) {
              monstera(materials, {
                at,
                h: value4 * .85,
                n: 11,
                leaf: .95,
                colors: leafGreens
              }, random);
            } else {
              plantPalm(court, materials, {
                at,
                h: value4 * 1.1,
                len: 1.9,
                n: 12,
                lean: .4
              }, random);
            }
          }
        }
        if (index % 2 === 0) {
          fernPlant(materials, {
            at: [item * 21.35, .9, value2 + .5],
            r: 1,
            n: 10,
            lift: .8,
            colors: leafGreens
          }, random);
        }
      }
    }
    plantPalm(court, materials, {
      at: [item * 21.6, .4, -9.6],
      h: 6.4,
      len: 2.7,
      n: 14,
      lean: .8,
      yaw: item > 0 ? 2.4 : .7
    }, random);
    plantPalm(court, materials, {
      at: [item * 21.4, .4, 12.6],
      h: 5.6,
      len: 2.6,
      n: 14,
      lean: .7,
      yaw: item > 0 ? 3.4 : -.3
    }, random);
    const value5 = item * (naveHalfWidth - .3);
    const value6 = court.std("satin");
    for (const item4 of [-1.9, 1.9]) {
      value6.box(.34, 3.7, .34, {
        at: [value5, 1.85, item4 + 2.5 - 2.5],
        color: wroughtGreen,
        bevel: .03,
        seg: 1.4
      });
    }
    archSegment(value6, {
      at: [value5 - item * .05, 3.5, 0],
      ry: -item * Math.PI / 2,
      r: 1.9,
      w: .3,
      d: .36,
      color: wroughtGreen,
      n: 20
    });
    archSegment(court.std("metal"), {
      at: [value5 - item * .25, 3.5, 0],
      ry: -item * Math.PI / 2,
      r: 1.75,
      w: .05,
      d: .06,
      color: polishedBrass,
      n: 20
    });
    for (const item5 of [-.87, .87]) {
      value6.box(.08, 3.2, .1, {
        at: [value5, 1.6, item5 * 1.94],
        color: wroughtGreen
      });
      value6.box(.08, .9, 1.6, {
        at: [value5, .45, item5],
        color: "#235643",
        seg: 1
      });
      value6.box(.08, .12, 1.6, {
        at: [value5, 3.2, item5],
        color: wroughtGreen
      });
      court.std("metal").sphere(.05, {
        at: [value5 - item * .08, 1.15, item5 * .22],
        color: polishedBrass,
        sides: 8
      });
    }
    value6.box(.09, 3.2, .14, {
      at: [value5, 1.6, 0],
      color: wroughtGreen
    });
    creeper(materials, [value5 - item * .2, 5.3, -1.7], [value5 - item * .2, 5.3, 1.7], {
      step: .3,
      size: .18,
      len: value12 => .4 + 1.6 * Math.abs(value12 * 2 - 1) ** 2,
      colors: limeGreens,
      bloom: {
        color: item > 0 ? orchidViolet : orchidPink,
        amount: .35
      }
    }, random);
    addSign(court, {
      at: [value5 - item * .34, 4.35, 0],
      ry: -item * Math.PI / 2,
      size: [3.3, .8],
      kind: "board",
      depth: .06,
      edge: agedBrass,
      draw: item < 0 ? paintGardens : (x, y, z) => paintPalmHouse(x, y, z)
    });
  }
  addBacklitPanel(court, 1, 5.6, paintArchSign, 90, {
    color: newColor("#ffffff").multiplyScalar(.92),
    survives: .36,
    team: .1
  });
  addBacklitPanel(court, -1, 2.58, paintFanlight, 180, {
    color: newColor("#fff6e0").multiplyScalar(1.05),
    survives: .5,
    team: 1
  });
  for (const item6 of [-1, 1]) {
    const value7 = item6 * 19.9;
    const value8 = 9.6;
    addSign(court, {
      at: [value7, 4.3, value8],
      ry: -item6 * Math.PI / 2,
      size: [1.7, 3.4],
      kind: "cloth",
      ppm: 150,
      draw: paintNightshade
    });
    for (const item7 of [-1.02, 1.02]) {
      court.std("satin").cyl(.16, .12, .12, {
        at: [value7, 0, value8 + item7],
        color: wroughtGreen,
        sides: 10
      });
      court.std("satin").pipe([value7, 0, value8 + item7], [value7, 6.15, value8 + item7], .035, {
        color: wroughtGreen,
        sides: 8
      });
      court.std("metal").sphere(.07, {
        at: [value7, 6.2, value8 + item7],
        color: polishedBrass,
        sides: 8
      });
    }
    court.std("metal").pipe([value7, 6.03, value8 - 1.02], [value7, 6.03, value8 + 1.02], .026, {
      color: agedBrass,
      sides: 7
    });
    for (const [gardenRock, gardenRock2] of gardenRocks) {
      const at2 = [item6 * gardenRock, 0, gardenRock2];
      court.std("satin").lathe([[.26, 0], [.22, .03], [.03, .07], [.03, .7], [.1, .72]], {
        at: at2,
        color: glassSteel,
        sides: 12
      });
      court.std("satin").cyl(.42, .42, .03, {
        at: [at2[0], .72, at2[2]],
        color: glassSteel,
        sides: 20,
        bevel: .01
      });
      for (const item8 of [-1, 1]) {
        addStool(court, {
          at: [at2[0], 0, at2[2] + item8 * .72],
          ry: item8 > 0 ? Math.PI : 0,
          back: true,
          color: "#5f8a74",
          h: .45
        });
      }
      court.std("gloss").lathe([[.05, 0], [.07, .09], [.075, .1]], {
        at: [at2[0] - .12, .75, at2[2] + .14],
        color: "#e8dfc8",
        sides: 9
      });
      pottedFlowers(court, materials, {
        at: [at2[0] + .05, .75, at2[2] - .05],
        h: .38,
        color: item6 > 0 ? orchidViolet : orchidCoral,
        sprays: 1,
        size: .06
      }, random);
    }
    for (const [item9, item10] of [[16.2, 11.4], [17.2, 15.6], [20.4, 16.4]]) {
      const at3 = [item6 * item9, 0, item10];
      court.std("satin").lathe([[.3, 0], [.37, .42], [.41, .42], [.41, .5], [.34, .5]], {
        at: at3,
        color: "#a9603f",
        sides: 16,
        foot: .3
      });
      court.std("matte").pipe([at3[0], .45, at3[2]], [at3[0], 1.15, at3[2]], .035, {
        color: "#6d5a44",
        sides: 6
      });
      addFoliage(court, {
        at: [at3[0], 1.5, at3[2]],
        r: [.52, .48, .52],
        colors: leafGreens,
        n: 90,
        leaf: .2
      });
      for (let index2 = 0; index2 < 9; index2++) {
        const value9 = index2 * 2.4;
        const value10 = 1.2 + index2 * .07;
        const value11 = Math.sqrt(Math.max(.05, 1 - ((value10 - 1.5) / .48) ** 2)) * .54;
        materials.bloom.sphere(.055, {
          at: [at3[0] + Math.cos(value9) * value11, value10, at3[2] + Math.sin(value9) * value11],
          color: "#f0a030",
          sides: 6,
          sway: .4
        });
      }
    }
  }
  addSign(court, {
    at: [20.75, .72, -5.2],
    ry: -Math.PI / 2,
    rot: [-.25, -Math.PI / 2, 0],
    size: [1.7, .62],
    kind: "board",
    depth: .04,
    edge: agedBrass,
    draw: paintPoison
  });
  addTable(court, {
    at: [-19.6, 0, 6.4],
    ry: Math.PI / 2,
    w: 2.4,
    d: .8
  });
  for (let index3 = 0; index3 < 6; index3++) {
    court.std("satin").lathe([[.09, 0], [.14, .2], [.16, .2], [.16, .25], [.12, .25]], {
      at: [-19.6 + random.gauss() * .15, .76, 5.5 + index3 * .36],
      color: index3 % 2 ? "#a9603f" : "#8f4f34",
      sides: 10
    });
  }
  addBarrel(court, {
    at: [-19.7, 0, 8.4],
    open: true,
    color: "#3a5a4c"
  });
  addCrate(court, {
    at: [-19.6, 0, 4.5],
    color: "#7a6242"
  });
  addSign(court, {
    at: [-20.4, 3, 3.6],
    ry: Math.PI / 2,
    size: [1, 1],
    kind: "decal",
    ppm: 200,
    draw: paintMedallion
  });
  court.std("metal").pipe([-20.45, 0, 3.6], [-20.45, 2.6, 3.6], .05, {
    color: agedBrass,
    sides: 8
  });
  for (let index4 = 0; index4 < 12; index4++) {
    const at4 = [-20 + index4 * 3.64, 0, 21.4];
    if (index4 % 3 === 0) {
      banana(materials, {
        at: at4,
        h: 3.2,
        n: 7,
        leaf: 1.2,
        colors: forestGreens
      }, random);
    } else {
      if (index4 % 3 === 1) {
        frondPlant(materials, {
          at: at4,
          h: 3,
          n: 8,
          r: 1,
          colors: forestGreens
        }, random);
      } else {
        monstera(materials, {
          at: at4,
          h: 2.6,
          n: 8,
          leaf: 1,
          colors: forestGreens
        }, random);
      }
    }
  }
  for (const item11 of [-17.5, -8, 1.5, 11, 20.5]) {
    addFoliage(court, {
      at: [item11, .5, 20.6],
      r: [2.4, .9, .7],
      colors: forestGreens,
      n: 60,
      leaf: .4
    });
  }
  for (const item12 of [-1, 1]) {
    plantPalm(court, materials, {
      at: [item12 * 12.2, 0, 20.6],
      h: 5.2,
      len: 2.4,
      n: 12,
      lean: .4
    }, random);
  }
  matteLayer.box(46, .4, .2, {
    at: [0, .2, 20.1],
    color: scaleColor(stoneTrim, .9),
    seg: 4
  });
}
// Stretch transparent netting 5 cm outside the rear and two end boundaries and alternate between two timed contact slots, capping each ripple's force at 0.9.
function addGardenNetting(court) {
  const fenceHalfLength = courtDimensions.boundX + .05;
  const fenceHalfWidth = courtDimensions.boundZ + .05;
  const fenceHeight = courtDimensions.fenceH;
  const positions = [];
  const uvs = [];
  const normals = [];
  const indices = [];
  const appendPanel = (x, y, z, w) => {
    const distance = Math.hypot(y[0] - x[0], y[2] - x[2]);
    const rounded = Math.round(distance / .7);
    const value = 6;
    const ratio = positions.length / 3;
    for (let index = 0; index <= value; index++) {
      for (let index2 = 0; index2 <= rounded; index2++) {
        const ratio2 = index2 / rounded;
        const value2 = z + (fenceHeight - .1 - z) * index / value;
        positions.push(x[0] + (y[0] - x[0]) * ratio2, value2, x[2] + (y[2] - x[2]) * ratio2);
        uvs.push(distance * ratio2, value2);
        normals.push(...w);
      }
    }
    for (let index3 = 0; index3 < value; index3++) {
      for (let index4 = 0; index4 < rounded; index4++) {
        const value3 = ratio + index4 + index3 * (rounded + 1);
        indices.push(value3, value3 + 1, value3 + rounded + 2, value3, value3 + rounded + 2, value3 + rounded + 1);
      }
    }
  };
  appendPanel([-fenceHalfLength, 0, -fenceHalfWidth], [fenceHalfLength, 0, -fenceHalfWidth], .5, [0, 0, 1]);
  appendPanel([fenceHalfLength, 0, -fenceHalfWidth], [fenceHalfLength, 0, fenceHalfWidth], .5, [-1, 0, 0]);
  appendPanel([-fenceHalfLength, 0, fenceHalfWidth], [-fenceHalfLength, 0, -fenceHalfWidth], .5, [1, 0, 0]);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  const hitPositionsAndTimes = [new Vector4(0, 0, 0, -100), new Vector4(0, 0, 0, -100)];
  const forceUniform = {
    value: new Vector2(0, 0)
  };
  const netMaterial = new ShaderMaterial({
    name: "gh-netting",
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: {
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uHit: {
        value: hitPositionsAndTimes
      },
      uForce: forceUniform,
      uBrass: {
        value: newColor("#d9c48a")
      }
    },
    vertexShader: `
      varying vec2 vQ; varying float vWave, vD; uniform float uTime; uniform vec4 uHit[ 2 ]; uniform vec2 uForce;
      void main() {
        vec3 p = position; float w = 0.0;
        for ( int i = 0; i < 2; i++ ) { float t = uTime - uHit[ i ].w, d = distance( p, uHit[ i ].xyz ), k = i == 0 ? uForce.x : uForce.y; w += t < 0.0 ? 0.0 : k * exp( -t * 2.4 ) * sin( t * 17.0 - d * 2.2 ) * exp( -max( 0.0, d - t * 7.0 ) * 1.6 ) * exp( -d * 0.32 ); }
        w += 0.012 * sin( uTime * 1.1 + p.x * 0.7 + p.z * 0.9 ) * sin( p.y );
        p -= normal * w * 0.5; vWave = abs( w ); vQ = uv; vec4 v = viewMatrix * vec4( p, 1.0 ); vD = -v.z; gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `
      varying vec2 vQ; varying float vWave, vD; uniform float uLightsOut; uniform vec3 uLightsColor, uBrass;
      float bar( float x, float w ) { float f = fwidth( x ) + 1e-4; return smoothstep( w + f, w - f * 0.2, abs( fract( x ) - 0.5 ) ) * min( 1.0, w * 2.6 / f + 0.15 ); }
      void main() {
        // Diamonds of 10 cm. Beyond the size of a pixel the net becomes an even, very thin veil.
        vec2 q = vec2( vQ.x + vQ.y * 0.8, vQ.x - vQ.y * 0.8 ) / 0.15; float n = max( bar( q.x, 0.035 ), bar( q.y, 0.035 ) );
        float a = n * ( 0.30 + min( 0.6, vWave * 5.0 ) ) * smoothstep( 34.0, 14.0, vD );
        vec3 col = uBrass * mix( 0.42, 0.03, uLightsOut ) + uLightsColor * uLightsOut * ( 0.035 + vWave * 9.0 );
        gl_FragColor = vec4( col, a );
      }`
  });
  const netMesh = new Mesh(geometry, netMaterial);
  netMesh.name = "netting";
  netMesh.renderOrder = 7;
  court.add(netMesh, {
    reflect: false
  });
  let nextHitSlot = 0;
  court.on("fence", point => {
    hitPositionsAndTimes[nextHitSlot].set(point.x, point.y, point.z, sharedSceneUniforms.uTime.value);
    if (nextHitSlot) {
      forceUniform.value.y = Math.min(.9, .25 + point.v * .05);
    } else {
      forceUniform.value.x = Math.min(.9, .25 + point.v * .05);
    }
    nextHitSlot = 1 - nextHitSlot;
  });
}
function addNetPost(court, at, height) {
  const value = court.std("satin");
  const value2 = court.std("metal");
  const fenceH = courtDimensions.fenceH;
  value.lathe([[.06, .4], [.06, .62], [.03, .7], [.022, fenceH - .05]], {
    at: [at, 0, height],
    color: "#4a7462",
    sides: 8,
    cap: "none",
    seg: 2
  });
  value2.torus(.045, .014, {
    at: [at, .72, height],
    color: agedBrass,
    sides: 8,
    tube: 4
  });
  value2.lathe([[.03, fenceH - .06], [.055, fenceH - .02], [.062, fenceH + .05], [.04, fenceH + .12], [.004, fenceH + .2]], {
    at: [at, 0, height],
    color: polishedBrass,
    sides: 8
  });
}
function addGalleryLights(court) {
  const value = court.std("metal");
  const value2 = court.std("glow");
  for (const item of [-1, 1]) {
    for (const archWidth of archWidths) {
      const at = [item * archWidth, 3.78, naveBackZ + .62];
      value.tube(smoothPath([[at[0], 3.5, naveBackZ + .14], [at[0], 3.45, naveBackZ + .4], [at[0], 3.62, naveBackZ + .62]], 8), .02, {
        color: agedBrass,
        sides: 6
      });
      value.lathe([[.02, 0], [.075, .03], [.085, .06]], {
        at: [at[0], 3.6, at[2]],
        color: polishedBrass,
        sides: 10
      });
      value2.sphere(.12, {
        at,
        color: newColor("#ffdca0").multiplyScalar(2.1),
        sides: 12,
        survives: .5,
        team: 1
      });
      addHalo(court, at, .95, "#ffcf8a", .42, {
        survives: .4,
        team: 1
      });
      court.lamps.push({
        at: [at[0], at[1], at[2] + .25],
        color: "#ffd9a0",
        power: 3,
        range: 5,
        bounce: 0
      });
    }
    addLightStrip(court, [[item * (archWidths[0] + .25), galleryY + 1, naveBackZ + .14], [item * (archWidths[1] - .2), galleryY + 1, naveBackZ + .14]], {
      color: "#b08a48",
      r: .012,
      intensity: .3,
      survives: 6,
      team: 1
    });
  }
  const value3 = Array.from({
    length: 41
  }, (first, second) => {
    const value5 = second / 40 * Math.PI;
    const value6 = archWidths[0] - .17;
    return [Math.cos(value5) * value6, 4.4 + Math.sin(value5) * value6, naveBackZ + .27];
  });
  addLightStrip(court, value3, {
    color: "#c9a45a",
    r: .02,
    intensity: .3,
    survives: 8,
    team: 1
  });
  const value4 = rotundaOpening + .14;
  addLightStrip(court, Array.from({
    length: 25
  }, (first, second) => radialPoint(8, value4 + (fullCircle - value4 * 2) * second / 24, galleryY + 1)), {
    color: "#b08a48",
    r: .012,
    intensity: .3,
    survives: 5,
    team: 1
  });
}
const gardenTile = "#2f6650";
function addTilePath(value, value2, value3, value4, value5, value6 = {}) {
  const matches = Math.abs(value3[0] - value2[0]) > Math.abs(value3[2] - value2[2]);
  const value7 = Math.abs(matches ? value3[0] - value2[0] : value3[2] - value2[2]);
  const items = [(value2[0] + value3[0]) / 2, 0, (value2[2] + value3[2]) / 2];
  const apply = (x, y, z) => matches ? [x, y, z] : [z, y, x];
  value.b.layer("gh-tile", () => value.surface({
    roughness: .28,
    paint: .2,
    pattern: {
      kind: "tile",
      size: [.15, .15],
      gap: .006,
      gapColor: "#142c22",
      vary: .18,
      bump: .5
    }
  }), {
    cast: true
  }).box(...apply(value7, value5 - .06, value4), {
    at: [items[0], (value5 - .06) / 2, items[2]],
    color: gardenTile,
    seg: 1.4,
    foot: .3
  });
  value.std("satin").box(...apply(value7 + .04, .1, value4 + .06), {
    at: [items[0], .05, items[2]],
    color: glassInk,
    seg: 2
  });
  value.std("satin").box(...apply(value7 + .06, .06, value4 + .1), {
    at: [items[0], value5 - .035, items[2]],
    color: "#a9a893",
    bevel: .015,
    seg: 1.4
  });
  value.std("matte").box(...apply(value7 - .1, .02, value4 - .12), {
    at: [items[0], value5 - .004, items[2]],
    color: "#26351f",
    seg: 2
  });
  if (value6.glow) {
    const value8 = matches ? 0 : 1;
    const value9 = value4 / 2 + .056;
    const apply2 = value10 => value8 ? [items[0] - Math.sign(items[0]) * value9, value5 - .03, items[2] + value10] : [items[0] + value10, value5 - .03, items[2] - Math.sign(items[2]) * value9];
    addLightStrip(value, [apply2(-value7 / 2), apply2(value7 / 2)], {
      color: "#a8843e",
      r: .011,
      intensity: .3,
      survives: 7,
      team: 1
    });
  }
  return value5;
}
function addGardenBorder(court, materials) {
  const seededRandom = new SeededRandom("border");
  const boundX = courtDimensions.boundX;
  const boundZ = courtDimensions.boundZ;
  const value = addTilePath(court, [-boundX - .7, 0, -boundZ - .42], [boundX + .7, 0, -boundZ - .42], .58, .5, {
    glow: true
  });
  for (let index = 0; index <= 10; index++) {
    addNetPost(court, -boundX - .05 + (boundX + .05) * 2 * index / 10, -boundZ - .05);
  }
  for (let index2 = 0; index2 < 30; index2++) {
    const at = [-boundX - .3 + index2 / 29 * (boundX * 2 + .6) + seededRandom.gauss() * .12, value, -boundZ - .46 + seededRandom.gauss() * .05];
    const value2 = index2 % 5;
    if (value2 === 0 || value2 === 3) {
      fernPlant(materials, {
        at,
        r: seededRandom.range(.42, .56),
        n: 8,
        lift: .7,
        colors: forestGreens
      }, seededRandom);
    } else {
      if (value2 === 1) {
        bladePlant(materials, {
          at,
          r: seededRandom.range(.42, .55),
          n: 9,
          w: .15,
          colors: forestGreens,
          dark: .95
        }, seededRandom);
      } else {
        philodendron(materials, {
          at,
          h: seededRandom.range(.3, .44),
          n: 7,
          leaf: .2,
          colors: value2 === 2 ? ["#24523a", "#5a2f4a"] : forestGreens,
          spread: .7,
          dark: .95
        }, seededRandom);
      }
    }
  }
  for (const item of [-1, 1]) {
    const value3 = item * (boundX + .42);
    for (const [item2, item3] of [[-boundZ - .13, -.85], [.85, boundZ + .1]]) {
      const value4 = addTilePath(court, [value3, 0, item2], [value3, 0, item3], .58, .5, {
        glow: true
      });
      for (let index3 = 0; index3 < 9; index3++) {
        const value5 = item2 + .35 + (item3 - item2 - .7) * index3 / 8;
        const at2 = [value3 + seededRandom.gauss() * .05, value4, value5];
        if (index3 % 3 === 0) {
          fernPlant(materials, {
            at: at2,
            r: .5,
            n: 8,
            lift: .7,
            colors: forestGreens
          }, seededRandom);
        } else {
          if (index3 % 3 === 1) {
            philodendron(materials, {
              at: at2,
              h: .42,
              n: 8,
              leaf: .2,
              colors: item > 0 ? ["#2a5a3a", "#6a2f5a"] : forestGreens,
              spread: .7
            }, seededRandom);
          } else {
            bladePlant(materials, {
              at: at2,
              r: .5,
              n: 9,
              w: .15,
              colors: forestGreens
            }, seededRandom);
          }
        }
      }
    }
    for (let index4 = 0; index4 <= 6; index4++) {
      addNetPost(court, item * (boundX + .05), -boundZ - .05 + (boundZ + .05) * 2 * index4 / 6);
    }
  }
  for (const [item4, item5] of [[-13.9, -8.2], [-7, -1.3], [1.3, 7], [8.2, 13.9]]) {
    const value6 = addTilePath(court, [item4, 0, 9], [item5, 0, 9], .5, .36, {
      glow: true
    });
    for (let index5 = 0; index5 < 6; index5++) {
      const at3 = [item4 + .5 + (item5 - item4 - 1) * index5 / 5, value6, 9.04];
      if (index5 % 2) {
        fernPlant(materials, {
          at: at3,
          r: .42,
          n: 7,
          lift: .5,
          colors: forestGreens
        }, seededRandom);
      } else {
        bladePlant(materials, {
          at: at3,
          r: .4,
          n: 8,
          w: .15,
          colors: forestGreens
        }, seededRandom);
      }
    }
  }
  addGardenNetting(court);
}
function gardenSupports(hoop) {
  const {
    fixed,
    arm,
    c: hoop2
  } = hoop;
  const color = "#1f4c3a";
  const color2 = "#2c6650";
  const value = 14.42;
  const at = [12.12, 3.56, 0];
  fixed.cyl(.42, .34, .3, {
    at: [value, 0, 0],
    color: "#7f7c68",
    top: "#9b9782",
    sides: 16,
    bevel: .03,
    foot: .4
  });
  hoop2.std("metal").torus(.35, .025, {
    at: [hoop.side ? -value : value, .3, 0],
    color: polishedBrass,
    sides: 18,
    tube: 5
  });
  for (const item of [-1, 1]) {
    const apply = value4 => {
      const value5 = value4 * 5.2 + (item > 0 ? 0 : Math.PI);
      const value6 = .2 * (1 - .62 * value4);
      return [value + Math.cos(value5) * value6, .25 + value4 * 2.35, Math.sin(value5) * value6];
    };
    fixed.tube(smoothPath(Array.from({
      length: 9
    }, (first, second) => apply(second / 8)), 30), value4 => .082 - .02 * value4, {
      color: item > 0 ? color : color2,
      sides: 10,
      seg: 9
    });
  }
  fixed.cyl(.13, .13, .14, {
    at: [value, 2.52, 0],
    color: agedBrass,
    sides: 14,
    bevel: .03
  });
  arm.sphere(.12, {
    at: [value, 2.7, 0],
    color: polishedBrass,
    sides: 12
  });
  arm.tube(smoothPath([[value, 2.62, 0], [value + .06, 3.15, 0], [value - .22, 3.72, 0], [value - .95, 3.98, 0], [13, 3.86, 0], at], 26), value4 => .082 - .018 * value4, {
    color,
    sides: 12,
    seg: 9
  });
  arm.tube(smoothPath([[value - .02, 2.7, 0], [value - .5, 3.05, 0], [13.3, 3.2, 0], [12.6, 3.42, 0], at], 20), .045, {
    color: color2,
    sides: 10,
    seg: 9
  });
  const apply2 = (value4, value5, value6, value7, value8) => arm.tube(Array.from({
    length: 20
  }, (first, second) => {
    const ratio = second / 19;
    const value9 = value6 + value7 * ratio * 7.6;
    const value10 = value5 * (1 - .86 * ratio);
    return [value4[0] + Math.cos(value9) * value10, value4[1] + Math.sin(value9) * value10, value4[2]];
  }), value9 => value8 * (1 - .55 * value9), {
    color: color2,
    sides: 7,
    seg: 9
  });
  apply2([value - .42, 3.42, 0], .27, 1.9, 1, .03);
  apply2([13.18, 3.56, 0], .2, -1.2, -1, .026);
  apply2([value + .3, 3.55, 0], .24, 2.6, -1, .03);
  const apply3 = (x, y, z, w) => {
    arm.begin({
      color: blendColors(color2, agedBrass, .15)
    });
    const items = [Math.cos(y), Math.sin(y), w];
    const items2 = [-Math.sin(y), Math.cos(y), 0];
    const apply4 = (x2, y2, z2, w2) => arm.v(x[0] + items[0] * z * x2 + items2[0] * y2, x[1] + items[1] * z * x2 + items2[1] * y2, x[2] + items[2] * z * x2 + z2, 0, 0, w2);
    for (const item4 of [1, -1]) {
      const value4 = apply4(0, 0, 0, item4);
      apply4(.45, z * .22, .02, item4);
      apply4(1, 0, 0, item4);
      apply4(.45, -z * .22, .02, item4);
      if (item4 > 0) {
        arm.quad(value4, value4 + 3, value4 + 2, value4 + 1);
      } else {
        arm.quad(value4, value4 + 1, value4 + 2, value4 + 3);
      }
    }
    arm.end();
  };
  apply3([value + .02, 3.2, .03], .5, .42, .3);
  apply3([value - .1, 3.5, -.03], 1.5, .4, -.3);
  apply3([value - .9, 3.98, .03], 1.9, .38, .35);
  apply3([13, 3.9, -.03], 1.2, .3, -.4);
  arm.sphere(.105, {
    at,
    color: polishedBrass,
    sides: 12
  });
  const value2 = 11.58;
  const value3 = 3.45;
  for (const item2 of [value3 - .36, value3 + .36]) {
    arm.box(.05, .06, 1.73, {
      at: [value2, item2, 0],
      color,
      bevel: .01
    });
  }
  for (const item3 of [-.72, .72]) {
    arm.box(.05, .99, .06, {
      at: [value2, value3, item3],
      color,
      bevel: .01
    });
    arm.pipe([value2, value3 + .36, item3], at, .026, {
      color,
      sides: 8
    });
    arm.pipe([value2, value3 - .36, item3], at, .026, {
      color,
      sides: 8
    });
  }
  for (let index = 0; index < 6; index++) {
    fixed.sphere(.035, {
      at: [value + Math.cos(index / 6 * fullCircle) * .37, .24, Math.sin(index / 6 * fullCircle) * .37],
      color: scaleColor(agedBrass, 1.1),
      sides: 6
    });
  }
  return [value, 2.7, 0];
}
const glasshouseLook = {
  key: {
    color: "#fff7ec",
    intensity: 2.75,
    dir: [-.42, .84, .34]
  },
  fill: {
    color: "#ffd287",
    intensity: 1.15,
    dir: shaftAxis
  },
  hemi: {
    sky: "#c0dbe2",
    ground: "#64776a",
    intensity: 1.2
  },
  fog: {
    color: "#cbdccd",
    near: 22,
    far: 96
  },
  envIntensity: .5,
  rim: {
    color: "#fff2cc",
    intensity: .55
  },
  exposure: .92,
  bloom: {
    strength: .5,
    threshold: 1,
    radius: .78
  },
  grade: {
    ...neutralGrade,
    contrast: 1.07,
    saturation: 1.08,
    shadowTint: "#17474c",
    highlightTint: "#fff0cc",
    split: .12,
    vignette: .24
  }
};
const benchRow = (value, value2, items, kind, look) => items.map(item => {
  const value3 = radialPoint(value, item, value2);
  const value4 = .24;
  return {
    kind,
    a: [value3[0] - Math.cos(item) * value4, value2, value3[2] + Math.sin(item) * value4],
    b: [value3[0] + Math.cos(item) * value4, value2, value3[2] - Math.sin(item) * value4],
    spacing: .5,
    fill: 1,
    detail: 2,
    look
  };
});
const gardenCrowd = {
  zones: [{
    kind: "stand",
    a: [4.9, 0, -9.95],
    b: [13.9, 0, -9.95],
    rows: 2,
    rowGap: .68,
    rise: .06,
    spacing: .66,
    fill: .86
  }, {
    kind: "stand",
    a: [-13.9, 0, -9.95],
    b: [-4.9, 0, -9.95],
    rows: 2,
    rowGap: .68,
    rise: .06,
    spacing: .66,
    fill: .86
  }, {
    kind: "lean",
    a: [7.9, galleryY, naveBackZ - .2],
    b: [12.5, galleryY, naveBackZ - .2],
    spacing: .72,
    fill: .85,
    detail: 1
  }, {
    kind: "lean",
    a: [-12.5, galleryY, naveBackZ - .2],
    b: [-7.9, galleryY, naveBackZ - .2],
    spacing: .72,
    fill: .85,
    detail: 1
  }, ...benchRow(8.35, galleryY, [1.35, 1.62, 1.72, 2.05, 2.4, 2.5, 2.82, 3.3, 3.6, 3.95, 4.05, 4.4, 4.75, 4.86], "lean", [0, 2, 0]), ...[4, 8, 13, 20, 25, 30].map(item => {
    const value = spiralPoint(item);
    const value2 = radialPoint(1.6, value.a + spiralStairs.turn * .5, value.y);
    return {
      kind: "stand",
      a: [value2[0] - .05, value.y, value2[2]],
      b: [value2[0] + .05, value.y, value2[2]],
      spacing: .5,
      fill: 1,
      detail: 2,
      look: [0, 1, 4]
    };
  }), {
    kind: "seat",
    a: [15.95, 0, 1.6],
    b: [15.95, 0, 7.2],
    rows: 3,
    rowGap: .85,
    rise: .36,
    spacing: .76,
    fill: .86,
    team: 1
  }, {
    kind: "seat",
    a: [15.95, 0, -7.2],
    b: [15.95, 0, -1.6],
    rows: 3,
    rowGap: .85,
    rise: .36,
    spacing: .76,
    fill: .86,
    team: 1
  }, {
    kind: "seat",
    a: [-15.95, 0, 7.2],
    b: [-15.95, 0, 1.6],
    rows: 3,
    rowGap: .85,
    rise: .36,
    spacing: .76,
    fill: .86,
    team: 0
  }, {
    kind: "seat",
    a: [-15.95, 0, -1.6],
    b: [-15.95, 0, -7.2],
    rows: 3,
    rowGap: .85,
    rise: .36,
    spacing: .76,
    fill: .86,
    team: 0
  }, ...gardenRocks.flatMap(([value, value2]) => [-1, 1].flatMap(value3 => [-1, 1].map(item => ({
    kind: "seat",
    a: [value3 * value - .05, 0, value2 + item * .72],
    b: [value3 * value + .05, 0, value2 + item * .72],
    spacing: .5,
    fill: 1,
    detail: 1,
    look: [value3 * value * .8, 0, value2 - item * 3]
  })))), ...[[-12.4, 17.3, 1.5], [-9.1, 18.4, .8], [-6.3, 17.6, 2.1], [-2.6, 18.2, .7], [.6, 17.2, 1.4], [4.1, 18.3, 1.5], [7.8, 17.5, .8], [10.6, 18.1, 2.1]].map(([item, item2, item3]) => ({
    kind: "stand",
    a: [item, 0, item2],
    b: [item + item3, 0, item2 + .3],
    spacing: .7,
    fill: .95,
    detail: 2
  }))],
  tops: ["#8a8f74", "#b8ab8c", "#9c6a5c", "#7b7f9c", "#5f7f6c", "#a88a5a", "#8d8a80", "#6a5470", "#a3786e", "#50685c"],
  bottoms: ["#3d4438", "#5a5344", "#38424a", "#6d6652", "#2f3a34", "#4a3f4c"],
  accents: ["#c9a45a", "#d98aa8", "#8a5ac0", "#3f8a5a", "#d8cfae"],
  garments: {
    shirt: 3.4,
    dress: 2.4,
    longsleeve: 2,
    tee: 2,
    jersey: .9,
    vest: .8,
    jacket: .8,
    track: .6,
    varsity: .5,
    tank: .6,
    coat: .4
  },
  legs: {
    skirt: 1.5,
    pants: 4,
    shorts: 1,
    baggy: 1
  },
  headgear: {
    none: 6,
    straw: 1.2,
    bucket: 1.6,
    cap: 1,
    backcap: .6,
    scarf: .8,
    headband: .7,
    durag: .4
  },
  signs: ["GROW UP/OR GO HOME", "LEAF/THEM", "ROOT FOR/THORN", "NO PICKING/~EXCEPT YOU", "YOU ARE/COMPOST", "TELL IT/TO A FERN", "WRONG/POT", "BLOOM/ALREADY"],
  level: .6,
  phones: .4,
  rim: {
    color: "#ffe2a0",
    amount: .55
  },
  rush: {
    wall: -8.45,
    high: 4.15
  }
};
function gardenBenches(court) {
  const value = court.std("wood");
  const value2 = court.std("satin");
  for (const item of [-1, 1]) {
    for (const [item2, item3] of [[-7.6, -1.2], [1.2, 7.6]]) {
      for (let index = 0; index < 3; index++) {
        const value3 = item * (15.95 + index * .85);
        const value4 = index * .36;
        const ratio = (item2 + item3) / 2;
        const value5 = item3 - item2;
        if (index) {
          value2.box(.84, value4, value5, {
            at: [value3 + item * .02, value4 / 2, ratio],
            color: "#3f5a4c",
            seg: 1.4
          });
        }
        value.box(.34, .05, value5, {
          at: [value3, value4 + .43, ratio],
          color: "#8a7350",
          seg: 1.4
        });
        for (let index2 = 0; index2 <= 4; index2++) {
          value2.box(.3, .42, .05, {
            at: [value3, value4 + .21, item2 + .15 + (value5 - .3) * index2 / 4],
            color: "#24483a"
          });
        }
      }
    }
  }
}
const glassSkySettings = uniforms => ({
  uniforms: {
    uRay: uniforms.ray,
    uBio: uniforms.bio,
    uWave: uniforms.wave
  },
  head: `uniform float uRay, uBio;${leafMotionGLSL}`,
  body: `{
    float open1 = ( 1.0 - cov ) * ( 1.0 - fGap ), shade1 = mix( 1.0, lm.a, 0.6 );
    // Polished terrazzo is even from afar; its chips only show up close.
    vec3 calm = uBase * ( 1.0 + ( fCell.x - 0.5 ) * 0.05 ) * ( 1.0 + ( mac.b - 0.5 ) * 1.6 * uTone ) * shade1;
    diffuseColor.rgb = mix( diffuseColor.rgb, calm, 0.72 * open1 );
    float chip = smoothstep( 0.010, 0.002, foot );
    if ( chip > 0.0 ) {
      vec4 v = kVoro( P * 15.0, vec2( 1e5 ), 0.95 ); vec3 r = kHash3( v.zw + 0.5 ); float k = smoothstep( 0.02, 0.10, v.y - v.x ) * step( 0.45, r.x );
      vec3 tint = r.y < 0.4 ? vec3( 0.72, 0.80, 0.74 ) : r.y < 0.75 ? vec3( 1.16, 1.13, 1.05 ) : vec3( 1.02, 0.86, 0.78 );
      diffuseColor.rgb *= mix( vec3( 1.0 ), tint, k * chip * mix( 0.12, 0.42, open1 ) );
    }
    // Where the shafts land: the grid of the roof, softened by its height, and the shadow of leaves that never stand still.
    vec2 q = P + vec2( ${(sunAxis[0] / sunAxis[1] * 12).toFixed(3)}, ${(sunAxis[2] / sunAxis[1] * 12).toFixed(3)} );
    vec2 g = abs( fract( q / vec2( 3.1, 2.3 ) ) - 0.5 ) * vec2( 3.1, 2.3 );
    float grid = smoothstep( 1.50, 1.22, g.x ) * smoothstep( 1.10, 0.84, g.y ), leaf = smoothstep( 0.40, 0.62, kNoise( q * 0.27 + 3.0 ) ) * smoothstep( 0.30, 0.52, kNoise( q * 1.15 + vec2( sin( uTime * 0.5 ), cos( uTime * 0.37 ) ) * 0.12 ) );
    float play = mix( 1.0, 0.5, smoothstep( 1.12, 0.92, max( ax / HL, az / HW ) ) ), sunny = grid * leaf * play * uRay * lm.a;
    diffuseColor.rgb *= 1.0 + vec3( 0.66, 0.58, 0.38 ) * sunny * ( 1.0 - uLightsOut );

    if ( uLightsOut > 0.003 ) {
      vec4 mm = fMural( ( P - uMuralR.xy ) * uMuralR.zw, dPx * uMuralR.zw, dPy * uMuralR.zw );
      float brass = smoothstep( 0.13, 0.30, mm.r - mm.b ) * mm.a, leafK = mm.a * ( 1.0 - brass ), wave = fract( uTime * 0.16 - rC * 0.045 ), pulse = exp( -wave * 6.0 );
      float front = gWave( P, uTime );
      fGlow += uLightsColor * brass * ( 0.55 + 1.5 * pulse + 2.5 * front ) * uLightsOut;
      // The leaves of the inlay breathe with the plants around them.
      fGlow += vec3( 0.05, 0.62, 0.42 ) * leafK * uBio * ( 0.018 + 0.05 * pulse + 0.35 * front );
    }
  }`
});
const lightShafts = [{
  to: [2.5, 0, -11.5],
  w: 1.5,
  k: 1
}, {
  to: [-3.5, 0, -12.5],
  w: 1.9,
  k: 1.1
}, {
  to: [8.5, 0, -11],
  w: 1.3,
  k: .8
}, {
  to: [13.5, 0, -11.5],
  w: 1.7,
  k: .9
}, {
  to: [18.5, 0, -10],
  w: 1.4,
  k: .9
}, {
  to: [-9.5, 0, -11.5],
  w: 1.5,
  k: .9
}, {
  to: [-15, 0, -11],
  w: 1.7,
  k: 1
}, {
  to: [5, .4, -18.5],
  w: 1.6,
  k: 1.3,
  top: 14
}, {
  to: [-1.5, .4, -17],
  w: 1.3,
  k: 1.3,
  top: 14
}, {
  to: [1.5, .4, -24],
  w: 2.2,
  k: 1.4,
  top: 14
}, {
  to: [-19, 0, 2],
  w: 1.8
}, {
  to: [-18, 0, 8],
  w: 1.6
}, {
  to: [20, 0, -2],
  w: 1.6
}, {
  to: [21, 0, 6],
  w: 1.8
}];
const gardenHaze = [[-14, 3.4, -12.9, 22, 6, .12], [14, 3.4, -13, 24, 6, .1], [0, 2.6, -16.8, 15, 5, .1], [0, 6.5, -26, 20, 9, .2], [-20.5, 3.5, 1, 10, 7, .14], [20.8, 3.5, 1, 10, 7, .12]];
// Build Glasshouse with seed 605 and landmark [0, 6.2, -20], sharing the shutter and glow transitions across materials and routing scores, highlights and wins to the garden effects.
const buildGlasshouse = context => {
  const uniforms = plantUniforms();
  return buildCourtFromSpec(context, {
    id: "glasshouse",
    look: glasshouseLook,
    seed: 605,
    landmark: [0, 6.2, -20],
    sky: {
      zenith: "#58a4bd",
      mid: "#8fc9d4",
      horizon: "#d0e6da",
      midAt: .34,
      nadir: "#9fb2a0",
      glow: {
        color: "#ffcf7c",
        amount: .9,
        height: .5,
        dir: [-.36, 0, -.8],
        spread: 5
      },
      sun: {
        dir: shaftAxis,
        color: "#ffe0a0",
        size: .1,
        intensity: 0,
        halo: 0
      },
      clouds: [{
        kind: "wisp",
        color: "#fff6de",
        shade: "#b6ced0",
        rim: "#ffe0a0",
        rimK: .5,
        amount: .45,
        soft: .85,
        base: .12,
        opacity: .55
      }],
      survives: .02
    },
    floor: {
      surface: "terrazzo",
      color: mosaicStone,
      size: [74, 74],
      layout: {
        size: [2.2, 2.2],
        gap: .008,
        gapColor: "#9a7d42"
      },
      paint: {
        key: {
          color: "#658c75",
          alpha: .96
        },
        inside: {
          color: "#b3b9a4",
          alpha: .4
        },
        border: {
          color: "#2f5a48",
          alpha: .97
        },
        lines: "#1f4a39",
        keyLines: "#f6f0de"
      },
      lineWidth: .06,
      wear: .04,
      lineWear: .05,
      cracks: 0,
      stains: .15,
      scuffs: .22,
      chalk: .08,
      tone: .2,
      reflect: .6,
      blur: .3,
      sheen: .012,
      mural: {
        draw: paintGardenFloor,
        px: 4096,
        area: [27.4, 16.8],
        opacity: .96,
        edges: 0
      },
      glsl: glassSkySettings(uniforms),
      box: {
        min: [-24, 0, -14.5],
        max: [24, 14, 19.5],
        at: [0, 2.6, 0]
      }
    },
    hoops: {
      support: gardenSupports,
      board: "glass",
      steel: "#1f4c3a",
      accent: "#c9a45a",
      boardLines: "#f4efe0",
      decal: paintGlassBoard,
      net: {
        kind: "nylon",
        color: "#f1ecd8",
        tip: "#3f8f5a"
      }
    },
    crowd: gardenCrowd,
    build(court) {
      const layers = gardenMaterials(court, uniforms);
      buildConservatory(court, layers, pondLayout);
      paintGardenPanorama(court);
      plantRotunda(court, layers, court.rng);
      gardenBoard(court, layers, uniforms, court.rng);
      labelExhibits(court, layers, court.rng);
      gardenBenches(court);
      addGardenBorder(court, layers);
      addGalleryLights(court);
      const pond = fillPond(court, uniforms, pondLayout);
      const stairRailPoints = Array.from({
        length: spiralStairs.steps
      }, (first, second) => {
        const value = spiralPoint(second);
        return radialPoint(spiralStairs.r1 + .02, value.a + spiralStairs.turn / 2, value.y + 1.045);
      });
      for (const [item, item2] of [[0, treadCount], [treadCount + 2, spiralStairs.steps - 1]]) {
        addLightStrip(court, smoothPath(stairRailPoints.slice(item, item2 + 1), (item2 - item) * 2), {
          color: "#d8b060",
          r: .02,
          intensity: .35,
          survives: 9,
          team: 1
        });
      }
      addShafts(court, uniforms, lightShafts);
      const butterflies = addButterflies(court, uniforms, butterflyZones, ["#e8903a", "#f0b04a", "#5aa8d8", "#e58fb8", "#f3e4c8", "#9a6ad8", "#e8903a"]);
      for (const [item3, item4, item5, item6, item7, alpha] of gardenHaze) {
        addHaze(court, {
          at: [item3, item4, item5],
          size: [item6, item7],
          color: "#dde3c6",
          alpha
        });
      }
      addParticles(court, {
        kind: "dust",
        count: 260,
        color: "#ffe2a0",
        color2: "#f4f2d0"
      });
      const confetti = addBurst(court, {
        kind: "confetti",
        from: [[-11, 6.4, -8, 7, 3], [11, 6.4, -8, 7, 3], [0, 6.8, -9, 8, 3]],
        colors: ["#f0a3c8", "#fbeef2", "#d957a0", "#b48ae0"],
        count: 220,
        size: .05,
        velocity: [.3, -.2, .5],
        spread: .5,
        life: 7
      });
      const mist = addGardenMist(court, [-18.4, -15.6, -11.8, -8.8, 8.8, 11.8, 15.6, 18.4].map(item8 => [item8, 6, naveBackZ + .5]));
      let shutterProgress = 0;
      let bioluminescence = 0;
      let wasPastGlowThreshold = false;
      let rayImpulse = 0;
      let smoothedRayBoost = 0;
      let nextMistTime = -1;
      court.onFrame(value => {
        if (nextMistTime < 0 || nextMistTime > value.time + 40) {
          nextMistTime = value.time + 15;
        } else {
          if (value.time > nextMistTime) {
            mist.run(.7);
            nextMistTime = value.time + 34;
          }
        }
        shutterProgress = value.lightsOut > .5 ? Math.min(1, shutterProgress + value.dt * .95) : Math.max(0, shutterProgress - value.dt * .8);
        uniforms.shut.value = shutterProgress * shutterProgress * (3 - 2 * shutterProgress);
        const matches = shutterProgress > .55;
        bioluminescence += ((matches ? 1 : 0) - bioluminescence) * (1 - Math.exp(-value.dt * (matches ? 1.6 : 5)));
        uniforms.bio.value = bioluminescence;
        if (matches && !wasPastGlowThreshold) {
          addFoliageWave(uniforms, rotundaCenter[0], rotundaCenter[2], value.time, 1);
        }
        wasPastGlowThreshold = matches;
        rayImpulse *= Math.exp(-value.dt * .8);
        smoothedRayBoost += (rayImpulse - smoothedRayBoost) * (1 - Math.exp(-value.dt * 5));
        uniforms.ray.value = (1 + .12 * Math.sin(value.time * .23)) * (1 + .25 * value.hype) + smoothedRayBoost * (1 - shutterProgress);
      });
      const triggerGardenImpact = (x, y, z) => {
        butterflies.scatter(x, y, z);
        addFoliageWave(uniforms, x, y, sharedSceneUniforms.uTime.value, z);
        pond.drop(x * .25, rotundaCenter[2] + pondLayout.r1 - 1, z);
      };
      court.on(["dunk", "oop", "poster"], point => {
        triggerGardenImpact(point.x, point.z, 1);
        confetti.fire(.45);
      });
      court.on(["block", "ankles"], point => triggerGardenImpact(point.x, point.z, .6));
      court.on("score", value => {
        mist.run(.9, Math.sign(value.x));
        rayImpulse = Math.max(rayImpulse, .35);
      });
      court.on("lightsOut", () => {
        butterflies.scatter(rotundaCenter[0], rotundaCenter[2], 1);
        pond.drop(rotundaCenter[0] + 1, rotundaCenter[2] + pondLayout.r1 - 1.2, 1);
      });
      court.on("lightsOn", () => {
        rayImpulse = .9;
        mist.run(1);
        butterflies.scatter(rotundaCenter[0], rotundaCenter[2], .8);
      });
      court.on("win", () => {
        triggerGardenImpact(0, 0, 1);
        confetti.fire(1);
        mist.run(1.2);
        rayImpulse = .8;
      });
    }
  });
};

export { buildGlasshouse as build }
