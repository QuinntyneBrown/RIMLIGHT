// venue or props. See issues 047.

import { SeededRandom, blendColors, newColor, scaleColor } from '../../presentation/focus.js'
import { makeGlowMaterial } from '../shared/primitives.js'
import { appendChunk, cssColor, latticeNoiseGLSL, makeCanvasTexture, modifyShader, varyColor } from '../../render/geometry.js'
import { addAirConditioner, addWaterTower, patternLayer } from './props.js'
import { addNeon, addSign, environmentPaintText } from '../shared/environment.js'
import { Box3, BufferAttribute, BufferGeometry, Mesh, MeshBasicMaterial, Vector2, Vector3 } from 'three'
import { sharedSceneUniforms } from '../../render/graphics.js'

const roomAtlasGrid = [8, 4];
function paintRoomAtlas(ctx, width, height) {
  const random = new SeededRandom("rooms");
  const tileWidth = width / roomAtlasGrid[0];
  const tileHeight = height / roomAtlasGrid[1];
  for (let index = 0; index < roomAtlasGrid[1]; index++) {
    for (let index2 = 0; index2 < roomAtlasGrid[0]; index2++) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(index2 * tileWidth, index * tileHeight, tileWidth, tileHeight);
      ctx.clip();
      ctx.translate(index2 * tileWidth, index * tileHeight);
      const linearGradient = ctx.createLinearGradient(0, 0, 0, tileHeight);
      linearGradient.addColorStop(0, "#fff6e6");
      linearGradient.addColorStop(.55, "#d9c8ac");
      linearGradient.addColorStop(1, "#8c7a66");
      ctx.fillStyle = linearGradient;
      ctx.fillRect(0, 0, tileWidth, tileHeight);
      const value = (index2 + index * 3) % 8;
      const apply = value9 => `rgba(26,18,16,${value9})`;
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      if (value % 2) {
        ctx.beginPath();
        ctx.arc(tileWidth * random.range(.3, .7), tileHeight * .16, tileWidth * .09, 0, 7);
        ctx.fill();
        ctx.fillStyle = apply(.35);
        ctx.fillRect(tileWidth * .5, 0, 1.5, tileHeight * .1);
      }
      ctx.fillStyle = apply(.32);
      if (value === 0 || value === 5) {
        for (let index3 = 0; index3 < 3; index3++) {
          ctx.fillRect(tileWidth * .12, tileHeight * (.42 + index3 * .16), tileWidth * .76, 2);
          for (let index4 = .14; index4 < .84; index4 += random.range(.03, .08)) {
            ctx.fillStyle = apply(random.range(.15, .5));
            const value2 = random.range(.05, .12);
            ctx.fillRect(tileWidth * index4, tileHeight * (.42 + index3 * .16 - value2), tileWidth * .035, tileHeight * value2);
          }
          ctx.fillStyle = apply(.32);
        }
      }
      if (value === 1 || value === 4) {
        ctx.fillRect(tileWidth * .18, tileHeight * .3, tileWidth * .24, tileHeight * .22);
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.fillRect(tileWidth * .21, tileHeight * .33, tileWidth * .18, tileHeight * .16);
      }
      ctx.fillStyle = apply(.72);
      if (value === 2 || value === 6) {
        const value3 = tileWidth * random.range(.35, .65);
        ctx.beginPath();
        ctx.arc(value3, tileHeight * .5, tileWidth * .085, 0, 7);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(value3 - tileWidth * .19, tileHeight);
        ctx.quadraticCurveTo(value3 - tileWidth * .19, tileHeight * .62, value3, tileHeight * .6);
        ctx.quadraticCurveTo(value3 + tileWidth * .19, tileHeight * .62, value3 + tileWidth * .19, tileHeight);
        ctx.fill();
      }
      if (value === 3 || value === 5) {
        const value4 = tileWidth * random.range(.2, .8);
        ctx.fillRect(value4 - tileWidth * .07, tileHeight * .86, tileWidth * .14, tileHeight * .14);
        for (let index5 = 0; index5 < 9; index5++) {
          ctx.beginPath();
          ctx.ellipse(value4 + random.gauss() * tileWidth * .09, tileHeight * (.74 + random.gauss() * .06), tileWidth * .05, tileHeight * .03, random.next() * 3, 0, 7);
          ctx.fill();
        }
      }
      if (value === 7) {
        const value5 = tileWidth * .62;
        ctx.beginPath();
        ctx.ellipse(value5, tileHeight * .93, tileWidth * .12, tileHeight * .07, 0, 0, 7);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(value5 + tileWidth * .1, tileHeight * .86, tileWidth * .055, 0, 7);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(value5 + tileWidth * .06, tileHeight * .84);
        ctx.lineTo(value5 + tileWidth * .07, tileHeight * .79);
        ctx.lineTo(value5 + tileWidth * .1, tileHeight * .82);
        ctx.lineTo(value5 + tileWidth * .13, tileHeight * .79);
        ctx.lineTo(value5 + tileWidth * .145, tileHeight * .84);
        ctx.fill();
      }
      const value6 = (index2 * 5 + index) % 6;
      if (value6 < 2) {
        ctx.fillStyle = `rgba(${value6 ? "150,96,70" : "232,214,188"},0.82)`;
        for (const item of [0, 1]) {
          ctx.beginPath();
          const value7 = item ? tileWidth : 0;
          const value8 = item ? tileWidth * (.72 - value6 * .08) : tileWidth * (.28 + value6 * .08);
          ctx.moveTo(value7, 0);
          ctx.lineTo(value8, 0);
          ctx.quadraticCurveTo(value8 + (item ? 1 : -1) * tileWidth * .02, tileHeight * .6, value8 + (item ? 1 : -1) * tileWidth * .1, tileHeight);
          ctx.lineTo(value7, tileHeight);
          ctx.fill();
        }
        ctx.strokeStyle = "rgba(40,24,18,0.18)";
        for (let index6 = 0; index6 < tileWidth; index6 += tileWidth * .05) {
          if (!(index6 > tileWidth * .3 && index6 < tileWidth * .7)) {
            ctx.beginPath();
            ctx.moveTo(index6, 0);
            ctx.lineTo(index6, tileHeight);
            ctx.stroke();
          }
        }
      }
      if (value6 === 2) {
        ctx.fillStyle = "rgba(60,46,38,0.5)";
        for (let index7 = 0; index7 < tileHeight * .7; index7 += tileHeight * .035) {
          ctx.fillRect(0, index7, tileWidth, tileHeight * .017);
        }
      }
      if (value6 === 3) {
        ctx.fillStyle = "rgba(238,220,186,0.92)";
        ctx.fillRect(0, 0, tileWidth, tileHeight * random.range(.25, .65));
      }
      ctx.restore();
    }
  }
}
function roomLayer(court) {
  return court.b.layer("rooms", () => makeGlowMaterial({
    map: court.own(makeCanvasTexture(1024, 640, paintRoomAtlas))
  }), {
    glow: true,
    uv: true
  });
}
// Use plain glass for dark windows at Lantern Row and sample two random atlas coordinates only for lit panes, cropping the room image to the pane aspect ratio.
function addWindow(court, at, width, height, options = {}) {
  if (!options.lit) {
    court.std("gloss").plane(width, height, {
      at,
      color: options.glass ?? "#12161d",
      seg: 9
    });
    return;
  }
  const tileColumn = court.rng.int(roomAtlasGrid[0]);
  const tileRow = court.rng.int(roomAtlasGrid[1]);
  const widthFraction = Math.min(1, width / height / (128 / 160));
  const heightFraction = Math.min(1, height / width / (160 / 128));
  const leftU = (tileColumn + (1 - widthFraction) / 2 + .01) / roomAtlasGrid[0];
  const bottomV = 1 - (tileRow + 1 - .01) / roomAtlasGrid[1];
  roomLayer(court).plane(width, height, {
    at,
    rect: [leftU, bottomV, leftU + (widthFraction - .02) / roomAtlasGrid[0], bottomV + (heightFraction - .02) / roomAtlasGrid[1]],
    seg: 9,
    color: newColor(options.lit).multiplyScalar(options.intensity ?? 1.1),
    fx: options.fx,
    survives: options.survives ?? .02
  });
}
// Build the facade at The Underline one floor at a time from the ground offset, visiting bays left to right to preserve the order of random lighting and clutter choices.
function addBuilding(court, options) {
  const {
    w: width,
    h: height
  } = options;
  const depth = options.d ?? 6;
  const random = court.rng;
  const color = options.color ?? "#8a4a38";
  const groundFloor = options.ground ?? 0;
  const floorHeight = options.floor ?? 3.1;
  const [windowWidth, windowHeight] = options.window ?? [1, 1.6];
  const frameColor = options.frame ?? "#d8cfc0";
  const wallLayer = patternLayer(court, options.pattern ?? {
    kind: "brick"
  }, {
    streaks: options.streaks
  });
  const matte = court.std("matte");
  const satin = court.std("satin");
  const lightColors = options.lights ?? ["#ffc27a", "#ffd9a0", "#ffb060", "#cfe4ff"];
  court.b.group({
    at: options.at,
    ry: options.ry,
    rot: options.rot,
    scale: options.scale
  }, () => {
    wallLayer.box(width, height, depth, {
      at: [0, height / 2, -depth / 2],
      color,
      foot: .3,
      skip: "-y-z",
      seg: 1.6
    });
    const floors = Math.floor((height - groundFloor - .5) / floorHeight);
    const maxValue = Math.max(1, Math.floor((width - .5) / (options.bay ?? 1.9)));
    const apply = value5 => (value5 + .5 - maxValue / 2) * (width / maxValue) * .98;
    for (let index = 0; index < floors; index++) {
      const value = groundFloor + index * floorHeight + (floorHeight - windowHeight) * .5 + .12;
      if (options.band) {
        matte.box(width + .06, .16, .1, {
          at: [0, groundFloor + index * floorHeight + .02, .03],
          color: options.band,
          bevel: .02,
          seg: 3
        });
      }
      for (let index2 = 0; index2 < maxValue; index2++) {
        const value2 = apply(index2);
        const value3 = random.chance(options.lit ?? .4);
        const lit = value3 ? random.pick(lightColors) : null;
        court.b.group({
          at: [value2, value + windowHeight / 2, 0]
        }, () => {
          satin.box(windowWidth + .14, windowHeight + .14, .07, {
            color: frameColor,
            seg: 9,
            foot: .1,
            skip: "-z"
          });
          addWindow(court, [0, 0, .038], windowWidth, windowHeight, {
            lit,
            intensity: (options.glow ?? 1) * random.range(.55, 1.25),
            survives: options.survives,
            fx: value3 && random.chance(.06) ? "flicker" : undefined
          });
          const apply2 = (x, y, z, w) => satin.box(z, w, .03, {
            at: [x, y, .05],
            color: frameColor,
            seg: 9,
            skip: "-z"
          });
          if (options.style === "wide") {
            apply2(-windowWidth / 6, 0, .04, windowHeight);
            apply2(windowWidth / 6, 0, .04, windowHeight);
          } else if (options.style === "grid") {
            for (const item of [-.25, 0, .25]) {
              apply2(item * windowWidth, 0, .025, windowHeight);
            }
            for (const item2 of [-.25, 0, .25]) {
              apply2(0, item2 * windowHeight, windowWidth, .025);
            }
          } else {
            if (options.style !== "plain") {
              apply2(0, .02, windowWidth, .05);
              apply2(0, windowHeight * .26, .03, windowHeight * .46);
            }
          }
          if (options.sill !== false) {
            matte.box(windowWidth + .32, .09, .2, {
              at: [0, -windowHeight / 2 - .1, .07],
              color: options.sill ?? scaleColor(frameColor, .8),
              seg: 9,
              skip: "-z"
            });
            matte.box(windowWidth + .3, .16, .12, {
              at: [0, windowHeight / 2 + .14, .04],
              color: options.sill ?? scaleColor(frameColor, .85),
              seg: 9,
              skip: "-z"
            });
          }
          if (random.chance((options.clutter ?? .3) * .45)) {
            addAirConditioner(court, {
              at: [0, -windowHeight / 2 - .04, .22],
              size: [.62, .42, .42]
            });
          } else if (random.chance((options.clutter ?? .3) * .3)) {
            for (let index5 = 0; index5 < 3; index5++) {
              satin.cyl(.07, .09, .14, {
                at: [-.3 + index5 * .3, -windowHeight / 2 - .05, .13],
                color: random.pick(["#b5553a", "#c8a98a", "#8a4a38"]),
                sides: 8
              });
              satin.sphere(.13, {
                at: [-.3 + index5 * .3, -windowHeight / 2 + .19, .13],
                color: varyColor("#3f6b3a", random),
                sides: 7
              });
            }
          }
        });
      }
    }
    if (random.chance((options.clutter ?? .3) * 1.5)) {
      const value4 = (random.chance(.5) ? 1 : -1) * (width / 2 - .2);
      court.std("metal").pipe([value4, .1, .09], [value4, height - .2, .09], .055, {
        color: scaleColor(color, .6),
        sides: 7
      });
      for (let index3 = 1.2; index3 < height; index3 += 2.2) {
        court.std("metal").box(.17, .05, .1, {
          at: [value4, index3, .07],
          color: scaleColor(color, .5),
          seg: 9
        });
      }
    }
    if (options.cornice !== false) {
      const color2 = options.cornice ?? scaleColor(color, .7);
      matte.prism([[0, 0], [.12, 0], [.16, .14], [.34, .24], [.4, .42], [.4, .5], [0, .5]], width + .3, {
        at: [0, height - .42, 0],
        ry: -Math.PI / 2,
        color: color2,
        crease: 20
      });
      const rounded = Math.round(width / .55);
      for (let index4 = 0; index4 < rounded; index4++) {
        matte.box(.13, .2, .2, {
          at: [(index4 + .5 - rounded / 2) * (width / rounded), height - .34, .14],
          color: scaleColor(color2, .9),
          seg: 9,
          skip: "-z+y"
        });
      }
    }
    if (options.escape) {
      addFireEscape(court, {
        at: [apply(options.escape.bay) + width / maxValue * .5, groundFloor, 0],
        w: Math.min(3.6, width / maxValue * 2 - .2),
        floors,
        floor: floorHeight,
        color: options.escape.color
      });
    }
    if (options.roof === "tank") {
      addWaterTower(court, {
        at: [width * random.range(-.25, .25), height, -depth * .5]
      });
    }
    if (options.roof === "box") {
      patternLayer(court, options.pattern ?? {
        kind: "brick"
      }, {
        streaks: options.streaks
      }).box(width * .3, 2.2, 2.4, {
        at: [width * random.range(-.25, .25), height + 1.1, -depth * .55],
        color: scaleColor(color, .85),
        skip: "-y"
      });
    }
  });
}
function addFireEscape(court, options) {
  const width = options.w ?? 3.2;
  const floorHeight = options.floor ?? 3.1;
  const depth = options.d ?? 1;
  const color = options.color ?? "#23262a";
  const metal = court.std("metal");
  court.b.group({
    at: options.at,
    ry: options.ry,
    rot: options.rot,
    scale: options.scale
  }, () => {
    for (let index = 0; index < options.floors; index++) {
      const value = index * floorHeight + .55;
      for (let index2 = 0; index2 < 6; index2++) {
        metal.box(width, .025, .07, {
          at: [0, value, .1 + index2 * ((depth - .1) / 6) + .05],
          color,
          seg: 9
        });
      }
      for (const item of [-width / 2, width / 2]) {
        metal.box(.04, .06, depth, {
          at: [item, value - .02, depth / 2],
          color,
          seg: 9
        });
        metal.pipe([item, value - .6, .02], [item, value, depth * .9], .018, {
          color,
          sides: 4
        });
        metal.pipe([item, value + .95, .05], [item, value + .95, depth], .016, {
          color,
          sides: 4
        });
      }
      metal.pipe([-width / 2, value + .95, depth], [width / 2, value + .95, depth], .018, {
        color,
        sides: 5
      });
      metal.pipe([-width / 2, value + .5, depth], [width / 2, value + .5, depth], .01, {
        color,
        sides: 4
      });
      const rounded = Math.round(width / .24);
      for (let index3 = 0; index3 <= rounded; index3++) {
        metal.pipe([-width / 2 + index3 / rounded * width, value, depth], [-width / 2 + index3 / rounded * width, value + .95, depth], .008, {
          color,
          sides: 4,
          cap: false
        });
      }
      if (index < options.floors - 1) {
        const value2 = index % 2 ? -1 : 1;
        for (const item2 of [depth * .45, depth * .85]) {
          metal.beam([-value2 * width * .38, value, item2], [value2 * width * .3, value + floorHeight, item2], .02, .12, {
            color,
            seg: 9
          });
        }
        for (let index4 = 1; index4 < 11; index4++) {
          const ratio = index4 / 11;
          metal.box(.17, .02, depth * .4, {
            at: [-value2 * width * .38 + value2 * width * .68 * ratio, value + floorHeight * ratio, depth * .65],
            color,
            seg: 9
          });
        }
        metal.pipe([-value2 * width * .38, value + .85, depth * .87], [value2 * width * .3, value + floorHeight + .85, depth * .87], .013, {
          color,
          sides: 4
        });
      }
    }
  });
}
// Alternate two colors across the sloping panels at Saltwater Pier and tessellate each hanging edge in five steps.
function addAwning(court, options) {
  const depth = options.d ?? 1.1;
  const drop = options.drop ?? .55;
  const stripes = options.stripes ?? Math.max(4, Math.round(options.w / .28));
  const cloth = court.std("cloth");
  court.b.group({
    at: options.at,
    ry: options.ry,
    rot: options.rot,
    scale: options.scale
  }, () => {
    for (let index = 0; index < stripes; index++) {
      const value = -options.w / 2 + index / stripes * options.w;
      const value2 = value + options.w / stripes;
      const color = options.colors[index % 2];
      cloth.patch([value, -drop, depth], [value2, -drop, depth], [value2, 0, 0], [value, 0, 0], {
        color,
        nv: 3,
        nu: 1
      });
      cloth.begin({
        color: scaleColor(color, .92)
      }, -drop - .3, -drop);
      const apply = (first, second) => cloth.v(first, second, depth, 0, .1, 1);
      const value3 = apply(value, -drop);
      const value4 = apply(value2, -drop);
      const value5 = 5;
      let result = apply(value, -drop - .14);
      cloth.tri(value3, result, value4);
      for (let index2 = 1; index2 <= value5; index2++) {
        const ratio = index2 / value5;
        const value6 = apply(value + (value2 - value) * ratio, -drop - .14 - (options.scallop === false ? .05 : Math.sin(ratio * Math.PI) * .08));
        cloth.tri(result, value6, value4);
        result = value6;
      }
      cloth.end();
    }
    const value7 = court.std("metal");
    for (const item of [-options.w / 2 + .05, options.w / 2 - .05]) {
      value7.pipe([item, -drop - .02, depth - .03], [item, -drop - .12, .02], .014, {
        color: "#6a6e74",
        sides: 5
      });
    }
  });
}
// Install signage before checking the shutter at The Underline so closed shops retain their signs but skip the display, door, interior lamp, awning and neon.
function addShopfront(court, options) {
  const height = options.h ?? 3.6;
  const width = options.w;
  const signHeight = .72;
  const openingHeight = height - signHeight;
  const sillHeight = .42;
  const color = options.color ?? "#2f4a44";
  const lightColor = options.light ?? "#ffd9a0";
  const matte = court.std("matte");
  const satin = court.std("satin");
  const glow = court.std("glow");
  const rng = court.rng;
  court.b.group({
    at: options.at,
    ry: options.ry,
    rot: options.rot,
    scale: options.scale
  }, () => {
    for (const item of [-width / 2 + .11, width / 2 - .11]) {
      matte.box(.22, height, .62, {
        at: [item, height / 2, -.19],
        color,
        bevel: .02,
        foot: .4
      });
      matte.box(.28, .3, .68, {
        at: [item, .15, -.19],
        color: scaleColor(color, .7),
        bevel: .02
      });
    }
    matte.box(width, .1, .72, {
      at: [0, height + .03, -.15],
      color: scaleColor(color, .8),
      bevel: .02
    });
    if (options.sign) {
      const sign = options.sign;
      addSign(court, {
        at: [0, openingHeight + signHeight / 2, .14],
        size: [width - .1, signHeight - .06],
        depth: .08,
        edge: scaleColor(color, .6),
        kind: sign.lit ? "light" : "board",
        intensity: 1.15,
        survives: sign.survives,
        team: sign.team,
        fx: sign.fx,
        ppm: 150,
        draw: (drawing, y, z) => {
          drawing.fillStyle = cssColor(sign.bg ?? color);
          drawing.fillRect(0, 0, y, z);
          if (sign.draw) {
            sign.draw(drawing, y, z);
          } else {
            if (sign.text) {
              environmentPaintText(drawing, sign.text, y / 2, z / 2, y * .88, z * .62, {
                color: sign.fg ?? "#f4efe6",
                font: sign.font
              });
            }
          }
        }
      });
      if (sign.lit) {
        court.lamps.push({
          at: court.b.world([0, openingHeight + signHeight / 2, .7]),
          color: sign.bg ?? lightColor,
          power: 1.6,
          range: 5,
          bounce: 0
        });
      }
    } else {
      matte.box(width, signHeight, .3, {
        at: [0, openingHeight + signHeight / 2, 0],
        color,
        bevel: .02
      });
    }
    const value = width - .44;
    if (options.state === "shutter") {
      patternLayer(court, {
        kind: "shutter"
      }).box(value, openingHeight, .06, {
        at: [0, openingHeight / 2, -.12],
        color: options.shutter ?? "#7d8285",
        foot: .4,
        skip: "-y-z"
      });
      if (options.tag) {
        addSign(court, {
          at: [0, openingHeight / 2 - .05, -.085],
          size: [value - .1, openingHeight - .35],
          kind: "decal",
          draw: options.tag
        });
      }
      return;
    }
    const value2 = scaleColor(lightColor, .75);
    glow.plane(value, openingHeight - sillHeight, {
      at: [0, (openingHeight + sillHeight) / 2, -.47],
      color: scaleColor(value2, .55),
      top: scaleColor(value2, 1.25),
      seg: 9,
      survives: .02
    });
    glow.box(value * .86, .03, .08, {
      at: [0, openingHeight - .09, -.3],
      color: blendColors(lightColor, "#ffffff", .5).multiplyScalar(4),
      seg: 9,
      survives: .02
    });
    matte.box(value, sillHeight, .5, {
      at: [0, sillHeight / 2, -.2],
      color: scaleColor(color, .85),
      foot: .4,
      bevel: .01
    });
    if (options.goods !== "none") {
      const rounded = Math.floor(value / .3);
      for (const [item2, item3] of options.goods === "counter" ? [[sillHeight, -.22]] : [[sillHeight, -.22], [sillHeight + .62, -.38], [sillHeight + 1.18, -.38]]) {
        if (item2 > sillHeight) {
          satin.box(value, .03, .24, {
            at: [0, item2, item3],
            color: "#5a4636",
            seg: 9
          });
        }
        for (let index = 0; index < rounded; index++) {
          if (rng.chance(.22)) {
            continue;
          }
          const value3 = rng.range(.14, .42);
          const color2 = scaleColor(varyColor(rng.pick(["#c8442c", "#e8c23a", "#3c7a72", "#e9e2d2", "#7a4a2f", "#3d5a8a", "#c86a8a"]), rng), .9);
          if (rng.chance(.4)) {
            satin.cyl(.08, .07, value3, {
              at: [-value / 2 + (index + .5) * (value / rounded), item2 + .015, item3],
              color: color2,
              sides: 8
            });
          } else {
            satin.box(.2, value3, .16, {
              at: [-value / 2 + (index + .5) * (value / rounded), item2 + .015 + value3 / 2, item3],
              color: color2,
              seg: 9
            });
          }
        }
      }
    }
    for (let index2 = 0, index3 = Math.max(1, Math.round(value / 1.5)); index2 <= index3; index2++) {
      satin.box(.055, openingHeight - sillHeight, .06, {
        at: [-value / 2 + index2 / index3 * value, (openingHeight + sillHeight) / 2, .02],
        color: scaleColor(color, .6),
        bevel: .01,
        seg: 9
      });
    }
    satin.box(value, .06, .07, {
      at: [0, openingHeight - .5, .02],
      color: scaleColor(color, .6),
      seg: 9
    });
    if (options.door !== "none") {
      const value4 = (options.door === "left" ? -1 : 1) * (value / 2 - .5);
      matte.box(1, openingHeight - .02, .09, {
        at: [value4, openingHeight / 2, .02],
        color: scaleColor(color, 1.25),
        bevel: .015,
        foot: .3
      });
      glow.plane(.7, openingHeight - 1.1, {
        at: [value4, openingHeight / 2 + .35, .068],
        color: scaleColor(lightColor, .6),
        top: scaleColor(lightColor, 1),
        seg: 9,
        survives: .02
      });
      court.std("metal").pipe([value4 + .38 * (options.door === "left" ? 1 : -1), .95, .12], [value4 + .38 * (options.door === "left" ? 1 : -1), 1.35, .12], .016, {
        color: "#c9a24a",
        sides: 6
      });
    }
    court.lamps.push({
      at: court.b.world([0, 1.7, .75]),
      color: lightColor,
      power: options.power ?? 6,
      range: 8,
      dir: worldDirection(court, [0, -.25, 1]),
      angle: 85
    });
    if (options.awning) {
      addAwning(court, {
        at: [0, openingHeight + .02, .16],
        w: width - .1,
        d: options.awning.d ?? .95,
        colors: options.awning.colors
      });
    }
    if (options.neon) {
      addNeon(court, {
        ...options.neon,
        at: options.neon.at ?? [0, (openingHeight + sillHeight) / 2 + .2, .08]
      });
    }
  });
}
const worldDirection = (court, direction) => {
  const origin = court.b.world([0, 0, 0]);
  const point = court.b.world(direction);
  return [point[0] - origin[0], point[1] - origin[1], point[2] - origin[2]];
};
// Use a separate seeded stream to arrange towers in arcs at The Deep End, packing window seed, haze, lit fraction and height into aB for the shared skyline mesh.
function addSkyline(court, options) {
  const random = new SeededRandom(`skyline:${options.seed ?? 1}`);
  const positions = [];
  const normals = [];
  const colors = [];
  const uvs = [];
  const buildingAttributes = [];
  const indices = [];
  const [innerRadius, outerRadius] = options.radius ?? [60, 150];
  const layerCount = options.layers ?? 3;
  const [startAngleDegrees, endAngleDegrees] = options.arc ?? [-110, 110];
  const [minHeight, maxHeight] = options.height ?? [14, 46];
  const [minWidth, maxWidth] = options.width ?? [9, 20];
  const origin = options.at ?? [0, 0, 0];
  const hazeColor = newColor(options.haze.color);
  const windowColors = (options.windows ?? ["#ffc27a", "#ffe0b0", "#cfe0ff"]).map(newColor);
  const appendBuildingBlock = (value14, value15, value16, value17, value18, value19, value20, color, value21, value22, value23) => {
    const cosine = Math.cos(value20);
    const sine = Math.sin(value20);
    for (const [item, item2, item3, item4] of [[0, 1, value17, value19 / 2], [1, 0, value19, value17 / 2], [-1, 0, value19, value17 / 2]]) {
      const ratio3 = positions.length / 3;
      for (const [item5, item6] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
        const value24 = item * item4 + item2 * item5 * item3 * .5;
        const value25 = item2 * item4 - item * item5 * item3 * .5;
        positions.push(value14 + value24 * cosine + value25 * sine, value15 + item6 * value18, value16 - value24 * sine + value25 * cosine);
        normals.push(item * cosine + item2 * sine, 0, -item * sine + item2 * cosine);
        colors.push(color.r, color.g, color.b);
        uvs.push((item5 * .5 + .5) * item3, item6 * value18);
        buildingAttributes.push(value21, value22, value23, value18);
      }
      indices.push(ratio3, ratio3 + 1, ratio3 + 2, ratio3, ratio3 + 2, ratio3 + 3);
    }
    const ratio4 = positions.length / 3;
    for (const [item7, item8] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
      const value26 = item7 * value17 * .5;
      const value27 = item8 * value19 * .5;
      positions.push(value14 + value26 * cosine + value27 * sine, value15 + value18, value16 - value26 * sine + value27 * cosine);
      normals.push(0, 1, 0);
      colors.push(color.r, color.g, color.b);
      uvs.push(-9, -9);
      buildingAttributes.push(value21, value22, 0, value18);
    }
    indices.push(ratio4, ratio4 + 1, ratio4 + 2, ratio4, ratio4 + 2, ratio4 + 3);
  };
  const beaconPositions = [];
  for (let index = 0; index < layerCount; index++) {
    const value = layerCount > 1 ? index / (layerCount - 1) : 0;
    const value2 = innerRadius + (outerRadius - innerRadius) * value;
    let ratio = startAngleDegrees * Math.PI / 180;
    const value3 = options.haze.amount * (.35 + .65 * value);
    for (; ratio < endAngleDegrees * Math.PI / 180;) {
      const value4 = random.range(minWidth, maxWidth) * (1 + value * .6);
      const ratio2 = value4 / value2;
      const value5 = ratio + ratio2 / 2;
      const value6 = value2 * random.range(.94, 1.08);
      const value7 = (minHeight + (maxHeight - minHeight) * Math.pow(random.next(), 1.6)) * (.55 + .75 * value);
      const value8 = origin[0] + Math.sin(value5) * value6;
      const value9 = origin[2] - Math.cos(value5) * value6;
      const value10 = varyColor(options.color, random, .012, .05, .03);
      const value11 = random.next();
      const value12 = (options.lit ?? .35) * random.range(.4, 1.5);
      const value13 = -value5;
      appendBuildingBlock(value8, origin[1], value9, value4 * .97, value7, value4 * random.range(.7, 1), value13, value10, value11, value3, value12);
      if (random.chance(.45)) {
        appendBuildingBlock(value8, origin[1] + value7, value9, value4 * random.range(.45, .7), value7 * random.range(.12, .35), value4 * .5, value13, value10, value11, value3, value12);
      } else {
        if (random.chance(.6)) {
          appendBuildingBlock(value8 + random.gauss() * value4 * .12, origin[1] + value7, value9, value4 * .24, 2.4, value4 * .24, value13, scaleColor(value10, .8), value11, value3, 0);
        }
      }
      if (random.chance(.16) && value > .3) {
        appendBuildingBlock(value8, origin[1] + value7, value9, .5, value7 * .4, .5, value13, value10, value11, value3, 0);
        beaconPositions.push([value8, origin[1] + value7 * 1.42, value9]);
      }
      ratio += ratio2 * random.range(.98, 1.25);
    }
  }
  const geometry = new BufferGeometry();
  const makeFloatAttribute = (first, second) => new BufferAttribute(new Float32Array(first), second);
  geometry.setAttribute("position", makeFloatAttribute(positions, 3));
  geometry.setAttribute("normal", makeFloatAttribute(normals, 3));
  geometry.setAttribute("color", makeFloatAttribute(colors, 3));
  geometry.setAttribute("uv", makeFloatAttribute(uvs, 2));
  geometry.setAttribute("aB", makeFloatAttribute(buildingAttributes, 4));
  geometry.setIndex(indices);
  const sunDirection = new Vector3(...(options.sun ?? court.look.key.dir)).normalize();
  const ambientColor = newColor(court.look.hemi.sky).multiplyScalar(court.look.hemi.intensity * .32);
  const keyColor = newColor(court.look.key.color).multiplyScalar(court.look.key.intensity * .3);
  const material = modifyShader(new MeshBasicMaterial({
    vertexColors: true,
    fog: false
  }), "skyline", material2 => {
    Object.assign(material2.uniforms, {
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uHaze: {
        value: hazeColor
      },
      uSun: {
        value: sunDirection
      },
      uAmb: {
        value: ambientColor
      },
      uKey: {
        value: keyColor
      },
      uW: {
        value: [0, 1, 2].map(item => windowColors[item % windowColors.length].clone().multiplyScalar(options.glow ?? 1.1))
      },
      uSk: {
        value: new Vector2(options.survives ?? .25, (options.lit ?? .35) > 0 ? 1 : 0)
      }
    });
    material2.vertexShader = material2.vertexShader.replace(...appendChunk("common", "attribute vec4 aB; flat varying vec4 vB; varying vec2 vQ; varying vec3 vN2; varying float vX;")).replace(...appendChunk("begin_vertex", "vB = aB; vQ = uv; vN2 = normal; vX = position.x;"));
    material2.fragmentShader = material2.fragmentShader.replace(...appendChunk("common", `flat varying vec4 vB; varying vec2 vQ; varying vec3 vN2; varying float vX; uniform float uTime, uLightsOut; uniform vec3 uHaze, uSun, uAmb, uKey, uW[ 3 ]; uniform vec2 uSk; ${latticeNoiseGLSL}`)).replace(...appendChunk("color_fragment", `
        vec3 base = diffuseColor.rgb, lit1 = vec3( 0.0 );
        if ( vQ.y > 0.0 ) {
          float s = vB.x; vec2 S = mix( vec2( 1.7, 3.0 ), vec2( 2.8, 3.6 ), kHash( s * 91.0 ) ), D = mix( vec2( 0.42, 0.42 ), vec2( 0.86, 0.48 ), step( 0.6, kHash( s * 37.0 ) ) );
          vec2 q = vQ / S, fw = fwidth( q ), id = floor( q ); float w = kPulse( q.x - ( 1.0 - D.x ) * 0.5, D.x, fw.x ) * kPulse( q.y - 0.3, D.y, fw.y );
          w *= step( 1.0, q.y ) * step( vQ.y, vB.w - 1.2 );
          vec3 h = kHash3( id + s * 317.0 ); float on = step( h.x, vB.z + 0.25 * step( 0.86, kHash( vec2( id.y, s * 71.0 ) ) ) ), far = smoothstep( 0.35, 1.2, max( fw.x, fw.y ) );
          on = mix( on, vB.z, far );
          // Closer in: storey bands, a blind drawn to somewhere, a mullion, the lamp near the ceiling.
          float close = 1.0 - smoothstep( 0.06, 0.22, max( fw.x, fw.y ) ); vec2 in1 = clamp( vec2( ( fract( q.x ) - ( 1.0 - D.x ) * 0.5 ) / D.x, ( fract( q.y ) - 0.3 ) / D.y ), 0.0, 1.0 ); vec3 h2 = kHash3( id * 1.31 + s * 173.0 );
          float room = ( 0.7 + 0.6 * in1.y ) * mix( 1.0, 0.5, step( 1.0 - 0.75 * h2.x * step( 0.5, h2.y ), in1.y ) ) * ( 1.0 - 0.75 * kLine( in1.x - 0.5, 0.05, fw.x / D.x ) * step( 0.35, kHash( s * 53.0 ) ) );
          base *= 1.0 - 0.16 * close * kPulse( q.y - 0.02, 0.10, fw.y );
          base = mix( base, base * 0.55, w * 0.8 );
          vec3 wc = h.y < 0.5 ? uW[ 0 ] : h.y < 0.8 ? uW[ 1 ] : uW[ 2 ];
          lit1 = wc * w * on * mix( 1.0, room, close ) * ( 0.35 + 0.9 * h.z ) * mix( 1.0, uSk.x, clamp( uLightsOut * 1.7 - 0.7 * smoothstep( -60.0, 60.0, vX ), 0.0, 1.0 ) );
        }
        vec3 shaded = base * ( uAmb * ( 0.7 + 0.3 * clamp( vQ.y / vB.w, 0.0, 1.0 ) ) + uKey * max( 0.0, dot( normalize( vN2 ), uSun ) ) ) * mix( 1.0, 0.2, uLightsOut );
        float hz = clamp( vB.y * ( 1.25 - 0.5 * clamp( vQ.y / 40.0, 0.0, 1.0 ) ), 0.0, 1.0 );
        diffuseColor.rgb = mix( shaded, uHaze * mix( 1.0, 0.12, uLightsOut ), hz ) + lit1 * ( 1.0 - hz * 0.75 );`));
  });
  const skylineMesh = new Mesh(geometry, material);
  skylineMesh.name = "skyline";
  skylineMesh.matrixAutoUpdate = false;
  court.add(skylineMesh, {
    box: new Box3().setFromBufferAttribute(geometry.getAttribute("position"))
  });
  if (options.beacons !== false) {
    for (const at of beaconPositions) {
      court.std("glow").box(.9, .9, .9, {
        at,
        color: scaleColor("#ff3b2a", 4),
        fx: "blink",
        survives: 1,
        seg: 9
      });
    }
  }
  return skylineMesh;
}

export { addAwning, addBuilding, addShopfront, addSkyline, addWindow }
