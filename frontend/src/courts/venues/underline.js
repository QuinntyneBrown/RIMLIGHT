// venue or props. See issues 051.

import { neutralGrade } from '../../render/graphics.js'
import { addNeon, addSign, allocateSign, buildCourtFromSpec, distressPaint, environmentPaintText, paintDrips, paintGlow, paintHalftone, paintStarburst, paintTag, skyPresets } from '../shared/environment.js'
import { SeededRandom, blendColors, newColor } from '../../presentation/focus.js'
import { addBurst, addHalo, addHaze, addParticles, addSparks, addSteam } from '../shared/hoops.js'
import { Color, DataTexture, LinearFilter, RGBAFormat, SpotLight } from 'three'
import { addGirder, addSteelColumn } from '../props/steel.js'
import { addFireGlow, addLightStrip, addPendantLamp, addStreetLamp } from '../props/lights.js'
import { addBarrel, addBench, addBoombox, addCrate, addFence, addPallet, addRailing, addSpeaker, addStairs, addStool, addTable, addTires, addTrafficCone, addTrashBin, addWall, patternLayer } from '../props/props.js'
import { addBuilding, addShopfront, addSkyline } from '../props/city.js'
import { addCar, addVan } from '../props/vehicles.js'
import { addClothesline, hangSneakers } from '../props/cloth.js'
import { addPigeons } from '../props/nature.js'
import { bakedLightScale } from '../shared/primitives.js'

const railInk = "#15120f";
const railCream = "#efe6d4";
const sodiumOrange = "#ff9836";
const gantrySteel = "#47565f";
const darkGantrySteel = "#28343b";
const railOchre = "#c98a2c";
const railTeal = "#1f7480";
const railRust = "#a8412c";
const railMint = "#b8f2de";
// Balance amber fill and rim light against blue skylight, fade the street into fog from 20 to 90 metres and grade shadows teal and highlights warm.
const underlineLook = {
  key: {
    color: "#fff0e0",
    intensity: 2.1,
    dir: [-.42, .86, .5]
  },
  fill: {
    color: "#ff8c38",
    intensity: .5,
    dir: [.3, .42, -.86]
  },
  hemi: {
    sky: "#3f8fc0",
    ground: "#1f3a44",
    intensity: 3.1
  },
  fog: {
    color: "#141f28",
    near: 20,
    far: 90
  },
  envIntensity: .35,
  rim: {
    color: "#ffae66",
    intensity: .6
  },
  exposure: 1.15,
  bloom: {
    strength: .75,
    threshold: .9,
    radius: .72
  },
  grade: {
    ...neutralGrade,
    contrast: 1.08,
    saturation: 1.06,
    shadowTint: "#16405c",
    highlightTint: "#ffd2a0",
    split: .2,
    vignette: .34,
    grain: .15
  }
};
const gantryColumns = [-17, -8.5, 0, 8.5, 17];
const frontGantryZ = -10.4;
const platformZ = -11.7;
const trackZ = -14.85;
const shopLineZ = -20;
const deckHeight = 2.95;
const platformHeight = deckHeight + 1.05;
const trainHeight = deckHeight + .3;
const gantryHeight = 9.7;
const paintRailPath = (ctx, path, fill, stroke, width = 3) => {
  const path2D = new Path2D(path);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(path2D);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke(path2D);
  }
};
const discPath = (x, y, radius) => `M${x - radius} ${y}a${radius} ${radius} 0 1 0 ${2 * radius} 0a${radius} ${radius} 0 1 0 ${-2 * radius} 0`;
function offsetRoute(points, distance) {
  return points.map((item, index) => {
    const apply = (first, second) => {
      const distance2 = Math.hypot(second[0] - first[0], second[1] - first[1]);
      return [(second[0] - first[0]) / distance2, (second[1] - first[1]) / distance2];
    };
    const value = apply(points[Math.max(0, index - 1)], points[Math.max(1, index)]);
    const value2 = apply(points[Math.min(points.length - 2, index)], points[Math.min(points.length - 1, index + 1)]);
    const ratio = distance / (1 + value[0] * value2[0] + value[1] * value2[1]);
    return [item[0] + (value[1] + value2[1]) * ratio, item[1] - (value[0] + value2[0]) * ratio];
  });
}
// Draw three parallel routes across the centre U, label five stops and surround the court with four rows of dots in a gold border.
function paintSubwayMap(ctx) {
  const routePoints = [[-1380, -338], [-655, -338], [-210, 107], [210, 107], [565, 462], [1380, 462]];
  const drawStation = (value2, value3, value4, value5, value6, value7, value8) => {
    ctx.save();
    ctx.translate(value2, value3);
    ctx.rotate(value4);
    ctx.beginPath();
    ctx.roundRect(-17, -52, 34, 104, 17);
    ctx.fillStyle = railCream;
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = railInk;
    ctx.stroke();
    ctx.restore();
    environmentPaintText(ctx, value5, value2 + value6, value3 + value7, value8, 25, {
      color: "#c9bfa8",
      width: "expanded"
    });
  };
  ctx.fillStyle = "#14191b";
  ctx.beginPath();
  ctx.arc(0, 0, 170, 0, 7);
  ctx.fill();
  ctx.save();
  ctx.clip();
  paintHalftone(ctx, -170, -170, 340, 340, "#1f3a38", 15, .7, 0);
  ctx.restore();
  [["#8f3524", -29], ["#a87425", 0], ["#2a7d72", 29]].forEach(([strokeStyle, item3]) => {
    const values = offsetRoute(routePoints, item3);
    ctx.beginPath();
    ctx.moveTo(values[0][0], values[0][1]);
    for (let index4 = 1; index4 < values.length - 1; index4++) {
      ctx.arcTo(values[index4][0], values[index4][1], values[index4 + 1][0], values[index4 + 1][1], 90);
    }
    ctx.lineTo(values[values.length - 1][0], values[values.length - 1][1]);
    ctx.strokeStyle = railInk;
    ctx.lineWidth = 31;
    ctx.stroke();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 24;
    ctx.stroke();
  });
  environmentPaintText(ctx, "U", 0, -36, 150, 160, {
    color: railCream,
    width: "expanded"
  });
  drawStation(-940, -338, 0, "FOUNDRY ROW", 0, -78, 250);
  drawStation(-432, -115, -Math.PI / 4, "NINTH & NOWHERE", 176, -40, 250);
  drawStation(388, 285, -Math.PI / 4, "GANTRY ST", 160, -44, 200);
  drawStation(760, 462, 0, "MERCY YARD", 0, 78, 220);
  drawStation(1090, 462, 0, "SALT GATE", 0, 78, 190);
  environmentPaintText(ctx, "THE UNDERLINE", -365, 560, 620, 70, {
    color: "#a89f8c",
    width: "expanded"
  });
  ctx.fillStyle = "#a87425";
  ctx.fillRect(-675, 612, 620, 15);
  ctx.fillStyle = "#a5742a";
  const courtHalfLengthCm = 1240;
  const courtHalfWidthCm = 700;
  ctx.beginPath();
  ctx.rect(-courtHalfLengthCm - 84, -courtHalfWidthCm - 84, 2 * courtHalfLengthCm + 168, 2 * courtHalfWidthCm + 168);
  ctx.rect(-courtHalfLengthCm - 24, -courtHalfWidthCm - 24, 2 * courtHalfLengthCm + 48, 2 * courtHalfWidthCm + 48);
  ctx.fill("evenodd");
  ctx.fillStyle = "#6e4a1c";
  ctx.beginPath();
  const addBorderDot = (first, second) => {
    ctx.moveTo(first + 3.6, second);
    ctx.arc(first, second, 3.6, 0, 7);
  };
  for (let index = 0; index < 4; index++) {
    const value = 33 + index * 14;
    for (let index2 = -courtHalfLengthCm - 76; index2 <= courtHalfLengthCm + 76; index2 += 14) {
      for (const item of [-1, 1]) {
        addBorderDot(index2, item * (courtHalfWidthCm + value));
      }
    }
    for (let index3 = -courtHalfWidthCm - 20; index3 <= courtHalfWidthCm + 20; index3 += 14) {
      for (const item2 of [-1, 1]) {
        addBorderDot(item2 * (courtHalfLengthCm + value), index3);
      }
    }
  }
  ctx.fill();
}
const playerStencil = {
  ball: discPath(70, 62, 41),
  arm: "M22 262C26 214 34 172 44 136C47 122 54 112 66 110C80 108 90 116 88 130C84 150 78 168 77 188C75 218 79 240 88 262",
  head: "M78 236C74 214 86 198 102 198C118 198 126 210 125 226C124 246 112 258 98 258",
  body: "M22 262C10 310 22 352 30 420M88 262C112 262 122 280 122 306C124 346 116 380 112 420"
};
const pigeonStencil = {
  body: "M36 420C14 350 20 270 48 224C40 190 38 158 52 134C64 114 98 112 108 138C114 160 106 186 110 212C130 268 126 350 112 420",
  crown: "M50 116L42 72L62 92L76 58L90 92L112 70L106 116",
  beak: "M50 150L20 164L52 170",
  eye: discPath(74, 146, 10)
};
const boltStencil = {
  spine: "M66 440C-6 410 4 352 64 334S136 272 70 236S-2 170 44 128C54 118 62 110 66 98",
  head: "M44 112C30 84 44 52 74 46C96 42 112 50 108 62L78 78L106 92C102 108 72 122 44 112",
  bolt: "M92 56L112 34L98 34L122 6"
};
const railPosters = [{
  lines: [discPath(65, 74, 46), "M8 410L8 150M122 410L122 150"],
  paint(drawing, y, z) {
    drawing.fillStyle = "#152c36";
    drawing.fillRect(0, 0, y, z);
    paintStarburst(drawing, 65, 74, 420, 18, "#1d4351");
    paintRailPath(drawing, discPath(65, 74, 46), railOchre);
    paintRailPath(drawing, discPath(65, 74, 30), railInk);
    environmentPaintText(drawing, "U", 65, 72, 34, 34, {
      color: railCream
    });
    [["LATE", railCream], ["NIGHT", railOchre], ["LATE", railCream], ["TRAIN", "#d2583a"]].forEach(([item, color], index) => environmentPaintText(drawing, item, y / 2, 172 + index * 67, y - 22, 56, {
      color,
      stretch: true,
      width: "condensed"
    }));
  }
}, {
  lines: [boltStencil.spine, boltStencil.head, boltStencil.bolt],
  paint(drawing, y, z, w) {
    drawing.fillStyle = "#7c2e20";
    drawing.fillRect(0, 0, y, z);
    paintHalftone(drawing, 0, 0, y, z, "#4e1d17", 11, 0, .85);
    const apply = (x, y2, z2 = [], lineDashOffset = 0) => {
      drawing.setLineDash(z2);
      drawing.lineDashOffset = lineDashOffset;
      drawing.lineCap = "butt";
      paintRailPath(drawing, boltStencil.spine, undefined, x, y2);
      drawing.setLineDash([]);
    };
    apply(railInk, 60);
    apply(railOchre, 50);
    apply("#e8b04a", 26, [4, 22]);
    apply(railTeal, 50, [9, 35], 12);
    apply(railCream, 9, [9, 35], 12);
    paintRailPath(drawing, boltStencil.head, railOchre, railInk, 7);
    paintRailPath(drawing, "M60 66a7 7 0 1 0 14 0a7 7 0 1 0 -14 0", railCream, railInk, 4);
    paintRailPath(drawing, "M65 66a3 3 0 1 0 6 0a3 3 0 1 0 -6 0", railInk);
    paintRailPath(drawing, boltStencil.bolt, undefined, railInk, 13);
    paintRailPath(drawing, boltStencil.bolt, undefined, "#ffe08a", 7);
    paintGlow(drawing, 100, 20, 26, "#ffb84a", w, .3);
  }
}, {
  lines: [playerStencil.ball, playerStencil.arm, playerStencil.head, playerStencil.body],
  paint(drawing, y, z) {
    drawing.fillStyle = "#11394a";
    drawing.fillRect(0, 0, y, z);
    paintStarburst(drawing, 70, 62, 520, 22, "#1a5264", .07);
    paintRailPath(drawing, discPath(70, 62, 58), "#e2b765");
    paintRailPath(drawing, playerStencil.ball, "#e07a26", railInk, 5);
    paintRailPath(drawing, "M29 62L111 62M70 21C52 44 52 80 70 103M70 21C88 44 88 80 70 103", undefined, railInk, 4);
    const text = "#8f4f31";
    paintRailPath(drawing, `${playerStencil.body.split("M88")[0]}L112 420C116 380 124 346 122 306C122 280 112 262 88 262Z`, railCream, railInk, 5);
    paintRailPath(drawing, "M30 420C24 380 14 340 16 300L34 300C36 350 42 380 46 420Z", railRust);
    paintRailPath(drawing, "M112 420C116 380 124 346 122 300L106 300C108 350 100 380 98 420Z", railRust);
    environmentPaintText(drawing, "3", 71, 338, 40, 62, {
      color: railRust
    });
    paintRailPath(drawing, playerStencil.head, text, railInk, 5);
    paintRailPath(drawing, "M80 214C82 196 98 188 114 194C128 200 130 214 126 226C118 212 98 206 80 214Z", railInk);
    paintRailPath(drawing, "M112 232L122 230M104 246L116 246", undefined, railInk, 4);
    paintRailPath(drawing, `${playerStencil.arm}Z`, text, railInk, 5);
    for (const [item, item2, item3, item4] of [[52, 122, 34, 98], [62, 114, 52, 92], [74, 112, 74, 90], [86, 118, 98, 94]]) {
      paintRailPath(drawing, `M${item} ${item2}L${item3} ${item4}`, undefined, railInk, 16);
    }
    for (const [item5, item6, item7, item8] of [[52, 122, 34, 98], [62, 114, 52, 92], [74, 112, 74, 90], [86, 118, 98, 94]]) {
      paintRailPath(drawing, `M${item5} ${item6}L${item7} ${item8}`, undefined, text, 11);
    }
    paintRailPath(drawing, "M34 178L82 178", undefined, railOchre, 12);
  }
}, {
  lines: [pigeonStencil.body, pigeonStencil.crown, pigeonStencil.beak, pigeonStencil.eye],
  paint(drawing, y, z) {
    drawing.fillStyle = railOchre;
    drawing.fillRect(0, 0, y, z);
    paintStarburst(drawing, 76, 140, 520, 16, "#a8701f", .1);
    paintRailPath(drawing, discPath(76, 140, 66), "#e8c069");
    const text = `${pigeonStencil.body}Z`;
    paintRailPath(drawing, text, "#50626f", railInk, 6);
    drawing.save();
    drawing.clip(new Path2D(text));
    ["#2f9a86", "#7d3d63", "#2f9a86", "#7d3d63", "#3b8a93"].forEach((item, index) => paintRailPath(drawing, `M10 ${196 + index * 17}C50 ${216 + index * 17} 90 ${216 + index * 17} 130 ${190 + index * 17}`, undefined, item, 18));
    paintRailPath(drawing, "M62 270C110 262 128 320 118 430L70 430C52 380 48 310 62 270Z", "#33424e", railInk, 5);
    paintRailPath(drawing, "M66 330C90 324 110 330 124 340M66 362C90 356 110 362 124 372", undefined, railCream, 9);
    drawing.restore();
    paintRailPath(drawing, `${pigeonStencil.beak}Z`, "#e07a26", railInk, 5);
    paintRailPath(drawing, discPath(74, 146, 15), railCream, railInk, 4);
    paintRailPath(drawing, pigeonStencil.eye, "#f0701e");
    paintRailPath(drawing, discPath(74, 146, 4.5), railInk);
    paintRailPath(drawing, `${pigeonStencil.crown}Z`, "#f0c24a", railInk, 5);
    paintRailPath(drawing, discPath(76, 104, 5) + discPath(60, 106, 3.5) + discPath(94, 106, 3.5), railRust);
  }
}, {
  lines: ["M12 396L12 24L118 24L118 396", "M65 300L65 400M35 330L65 298L95 330"],
  paint(drawing, y, z) {
    drawing.fillStyle = "#1b2229";
    drawing.fillRect(0, 0, y, z);
    paintHalftone(drawing, 0, 160, y, z - 160, railRust, 12, 0, .9);
    [["RIDE", railCream, 72], ["OR", railOchre, 60], ["FLY", railCream, 96]].reduce((first, [value, color, value2]) => {
      environmentPaintText(drawing, value, y / 2, first + value2 / 2, y - 36, value2, {
        color,
        stretch: true,
        width: "condensed"
      });
      return first + value2 + 12;
    }, 38);
    paintRailPath(drawing, "M65 300L65 410M35 332L65 298L95 332", undefined, railOchre, 14);
  }
}];
function paintLookupMural(ctx, width, height) {
  const random = new SeededRandom("lookup");
  ctx.fillStyle = "#184a45";
  ctx.fillRect(0, 0, width, height);
  paintStarburst(ctx, width * .42, height * 1.1, width, 26, "#1f5d56", .05);
  paintHalftone(ctx, 0, height * .45, width, height * .55, "#123632", 26, 0, .8);
  const value = height * .48;
  const value2 = height * .66;
  const apply = (first, second) => {
    paintRailPath(ctx, discPath(first + 16, value + 16, second), railRust);
    paintRailPath(ctx, discPath(first, value, second), railCream);
    paintRailPath(ctx, discPath(first + second * .05, value - second * .24, second * .58), "#e07a26");
    paintRailPath(ctx, discPath(first + second * .07, value - second * .32, second * .32), railInk);
    paintRailPath(ctx, discPath(first + second * .2, value - second * .5, second * .1), railCream);
    paintRailPath(ctx, `M${first - second * 1.02} ${value - second * .32}A${second * 1.02} ${second * 1.02} 0 0 1 ${first + second * 1.02} ${value - second * .32}L${first + second * .94} ${value - second * .36}Q${first} ${value - second * 1.12} ${first - second * .94} ${value - second * .2}Z`, railOchre);
  };
  const shadow = {
    color: railRust,
    x: 16,
    y: 16
  };
  environmentPaintText(ctx, "L", width * .075, value, width * .12, value2, {
    color: railCream,
    shadow,
    stretch: true
  });
  apply(width * .235, value2 * .5);
  apply(width * .405, value2 * .5);
  environmentPaintText(ctx, "K", width * .565, value, width * .13, value2, {
    color: railCream,
    shadow,
    stretch: true
  });
  environmentPaintText(ctx, "U", width * .75, value, width * .13, value2, {
    color: "#e9b24a",
    shadow,
    stretch: true
  });
  environmentPaintText(ctx, "P", width * .905, value, width * .12, value2, {
    color: "#e9b24a",
    shadow,
    stretch: true
  });
  paintDrips(ctx, width * .03, width * .97, value + value2 * .52, railRust, random, {
    n: 34,
    length: 60,
    width: 5
  });
  environmentPaintText(ctx, "NOBODY DOWN HERE DOES", width * .5, height * .93, width * .5, height * .07, {
    color: "#d9c9a4",
    width: "expanded"
  });
  distressPaint(ctx, width, height, .1, random);
}
// Subtract each panel's distance along the fence in centimetres so the stripes, five captions and U badges line up across posts.
function paintTrainAds(ctx, width, height, offset) {
  ctx.fillStyle = "#182126";
  ctx.fillRect(0, 0, width, height);
  ctx.translate(-offset, 0);
  ["#5a2419", "#66481c", "#1d4a4a"].forEach((fillStyle, index3) => {
    ctx.fillStyle = fillStyle;
    ctx.fillRect(0, 8 + index3 * 5, 2800, 3.4);
  });
  for (let index = 140, index2 = 0; index < 2800; index += 560, index2++) {
    environmentPaintText(ctx, ["GANTRY STREET", "ALL NIGHT", "THIRD RAIL", "NO EXCUSES", "LAST STOP"][index2], index + 175, height * .6, 330, height * .42, {
      color: "#33434a",
      width: "expanded"
    });
    paintRailPath(ctx, discPath(index + 420, height * .6, height * .22), "#33434a");
    environmentPaintText(ctx, "U", index + 420, height * .595, height * .21, height * .24, {
      color: "#182126"
    });
  }
}
function paintRailTags(ctx, width, height) {
  const random = new SeededRandom("crew");
  paintGlow(ctx, width * .3, height * .5, height * .75, "#1f6f66", random, .75);
  paintGlow(ctx, width * .7, height * .5, height * .75, "#1f6f66", random, .75);
  environmentPaintText(ctx, "THIRD", width * .33, height * .36, width * .6, height * .5, {
    color: railOchre,
    stroke: {
      color: railInk,
      width: 16
    },
    shadow: {
      color: railRust,
      x: 14,
      y: 18
    },
    skew: .16,
    stretch: true
  });
  environmentPaintText(ctx, "RAIL", width * .68, height * .7, width * .52, height * .46, {
    color: railCream,
    stroke: {
      color: railInk,
      width: 16
    },
    shadow: {
      color: railRust,
      x: 14,
      y: 18
    },
    skew: .16,
    stretch: true
  });
  paintRailPath(ctx, `M${width * .18} ${height * .98}L${width * .3} ${height * .66}L${width * .24} ${height * .68}L${width * .36} ${height * .44}`, undefined, railInk, 40);
  paintRailPath(ctx, `M${width * .18} ${height * .98}L${width * .3} ${height * .66}L${width * .24} ${height * .68}L${width * .36} ${height * .44}`, undefined, "#ffd05a", 22);
  paintDrips(ctx, width * .1, width * .9, height * .8, railInk, random, {
    n: 20,
    length: 70,
    width: 5
  });
  paintTag(ctx, "junie rode free", width * .86, height * .2, width * .2, height * .14, railCream, random);
}
// Paint the Third Rail stripe on each wooden backboard with DOWNTOWN on side 0 and UPTOWN on side 1.
function paintDestination(ctx, uptown) {
  ctx.fillStyle = railTeal;
  ctx.fillRect(-92, 38, 184, 17);
  ctx.fillStyle = railOchre;
  ctx.fillRect(-92, 33, 184, 5);
  environmentPaintText(ctx, uptown ? "UPTOWN" : "DOWNTOWN", -58, 46.5, 50, 8, {
    color: railCream,
    width: "expanded"
  });
  environmentPaintText(ctx, "THIRD RAIL", 60, 46.5, 46, 8, {
    color: railCream,
    width: "expanded"
  });
}
const platformCrowd = {
  tops: ["#24262d", "#36433e", "#5e3426", "#b8a688", "#29474e", "#6d5029", "#402630", "#7b7f83", "#c4611f", "#1f222a", "#8a3426", "#30402f"],
  bottoms: ["#1b1d23", "#26282f", "#33332f", "#27303f", "#40382f", "#141519"],
  accents: ["#ff8a1f", "#e8dfcc", "#3fa59a", "#b8402c", "#d8b04a"],
  garments: {
    hoodie: 4,
    puffer: 2.2,
    track: 1.8,
    varsity: 1.6,
    jacket: 1.6,
    jersey: 1.2,
    tee: 1,
    longsleeve: 1,
    coat: .7,
    vest: .6,
    shirt: .4,
    dress: .2
  },
  headgear: {
    none: 3,
    beanie: 2.2,
    cap: 2,
    backcap: 1,
    hood: 1.4,
    durag: 1.2,
    headphones: .7,
    bucket: .8,
    scarf: .4
  },
  signs: ["THIRD/RAIL", "NEXT STOP/THE RIM", "EXPRESS/ONLY", "MISSED MY/TRAIN/FOR THIS?", "STAND CLEAR/OF THE/BRICKS", "STAY OFF/THE TRACKS", "THIS IS/YOUR STOP", "TOO LOUD/FOR EXCUSES"],
  level: .64,
  phones: .6,
  rim: {
    color: "#ffa552",
    amount: .85
  },
  rush: {
    wall: -8.55,
    high: 4.2
  },
  cast: [{
    who: "climber",
    at: [7.7, 1.1, -8.86]
  }, {
    who: "drummer",
    at: [15.05, 0, -6.6]
  }],
  zones: [{
    kind: "dangle",
    a: [-10.9, 4.2, -8.55],
    b: [-9.6, 4.2, -8.55],
    fill: 1,
    spacing: .62,
    detail: 1
  }, {
    kind: "stand",
    a: [-16, 0, -9.35],
    b: [-5.7, 0, -9.35]
  }, {
    kind: "stand",
    a: [-3.1, 0, -9.35],
    b: [16, 0, -9.35]
  }, {
    kind: "stand",
    a: [-15.9, .18, -10.1],
    b: [-9.7, .18, -10.1],
    rows: 2,
    rise: .2,
    detail: 2
  }, {
    kind: "stand",
    a: [-7.3, .18, -10.1],
    b: [-1.2, .18, -10.1],
    rows: 2,
    rise: .2,
    detail: 2
  }, {
    kind: "stand",
    a: [1.2, .18, -10.1],
    b: [7.3, .18, -10.1],
    rows: 2,
    rise: .2,
    detail: 2
  }, {
    kind: "stand",
    a: [9.7, .18, -10.1],
    b: [15.9, .18, -10.1],
    rows: 2,
    rise: .2,
    detail: 2
  }, {
    kind: "lean",
    a: [3.9, platformHeight, platformZ - .42],
    b: [20.6, platformHeight, platformZ - .42],
    spacing: .92,
    fill: .8,
    look: [4, 0, 0]
  }, {
    kind: "seat",
    a: [15.75, .17, -9.3],
    b: [15.75, .17, -4.7],
    rows: 7,
    rowGap: .9,
    rise: .522,
    spacing: .72,
    fill: .72,
    look: [4, 0, 0]
  }, {
    kind: "stand",
    a: [15.2, 0, 1.7],
    b: [15.2, 0, 8],
    rows: 2
  }, {
    kind: "stand",
    a: [-15.2, 0, 8],
    b: [-15.2, 0, 1.6],
    rows: 2
  }, {
    kind: "stand",
    a: [-15.2, 0, -5.9],
    b: [-15.2, 0, -8.6],
    rows: 2
  }, {
    kind: "stand",
    a: [13, 0, 17.9],
    b: [-13, 0, 17.9],
    spacing: .7,
    fill: .8
  }]
};
const carLength = 15.4;
const trainCars = 5;
const trainLength = carLength * trainCars;
const trainSpeed = 17;
const trainInterval = 35;
const firstTrain = 9;
// Space five cars 15.4 metres apart, alternate seeded passenger windows and attach white headlights and red tail lights so the whole train moves as one part.
function buildTrain(court) {
  const interior = "#ffe2b0";
  return court.part({
    at: [-260, trainHeight, trackZ],
    cast: false
  }, value => {
    const value2 = court.std("metal");
    const value3 = court.std("glow");
    const items = [0, 1, 2].map(item4 => allocateSign(court, {
      kind: "light",
      size: [2.6, .95],
      ppm: 90,
      draw: (drawing, y, z) => {
        const linearGradient = drawing.createLinearGradient(0, 0, 0, z);
        linearGradient.addColorStop(0, "#fff3d6");
        linearGradient.addColorStop(.5, "#f7d79c");
        linearGradient.addColorStop(1, "#c98f4e");
        drawing.fillStyle = linearGradient;
        drawing.fillRect(0, 0, y, z);
        drawing.fillStyle = "#fffbe8";
        drawing.fillRect(0, 4, y, 7);
        const seededRandom = new SeededRandom(`riders${item4}`);
        for (let index2 = 0; index2 < 7; index2++) {
          if (seededRandom.chance(.25)) {
            continue;
          }
          const value5 = (index2 + seededRandom.range(.25, .75)) * (y / 7);
          const value6 = seededRandom.range(26, 48);
          drawing.fillStyle = seededRandom.pick(["#3a2a22", "#2a3034", "#4a2f24", "#231f22"]);
          drawing.beginPath();
          drawing.arc(value5, value6, 9.5, 0, 7);
          drawing.fill();
          drawing.beginPath();
          drawing.roundRect(value5 - 17, value6 + 10, 34, 80, 13);
          drawing.fill();
          if (seededRandom.chance(.4)) {
            drawing.fillRect(value5 + 11, 8, 4, value6 + 10);
          }
        }
        drawing.fillStyle = "#4b4f50";
        for (const item5 of [y * .335, y * .665]) {
          drawing.fillRect(item5 - 2.5, 0, 5, z);
        }
      }
    }));
    const values = [[1.3, .95], [1.36, 1.15], [1.36, 3], [1.26, 3.34], [.92, 3.62], [.4, 3.74]];
    const items2 = [...values, ...values.slice().reverse().map(item4 => [-item4[0], item4[1]])];
    for (let index = 0; index < trainCars; index++) {
      const value4 = -carLength * (index + .5);
      value.group({
        at: [value4, 0, 0]
      }, () => {
        value2.prism(items2, carLength - .5, {
          ry: Math.PI / 2,
          color: "#7f8a8c",
          crease: 24,
          seg: 3
        });
        value2.box(carLength - 1.4, .45, 2.1, {
          at: [0, .72, 0],
          color: "#1c1e20",
          seg: 9
        });
        for (const item4 of [-4.8, 4.8]) {
          value2.box(2.7, .42, 1.9, {
            at: [item4, .42, 0],
            color: "#141517",
            seg: 9
          });
          for (const item5 of [-.9, .9]) {
            for (const item6 of [-.8, .8]) {
              value2.cyl(.38, .38, .12, {
                at: [item4 + item5, .38, item6 - .06],
                rot: [Math.PI / 2, 0, 0],
                color: "#2a2c2e",
                sides: 12,
                seg: 9
              });
            }
          }
        }
        for (const item7 of [1, -1]) {
          value.group({
            ry: item7 > 0 ? 0 : Math.PI
          }, () => {
            for (const item8 of [1.2, 1.32, 1.44, 1.56]) {
              value2.box(carLength - .6, .035, .03, {
                at: [0, item8, 1.365],
                color: "#99a4a6",
                seg: 9
              });
            }
            value2.box(carLength - .56, .19, .02, {
              at: [0, 1.76, 1.364],
              color: "#1f7a70",
              seg: 9
            });
            value2.box(carLength - .56, .05, .022, {
              at: [0, 1.9, 1.364],
              color: railOchre,
              seg: 9
            });
            for (const item9 of [-4.75, 0, 4.75]) {
              value2.box(1.42, 2.06, .03, {
                at: [item9, 2.02, 1.37],
                color: "#a5afb0",
                bevel: .01,
                seg: 9
              });
              for (const item10 of [-.34, .34]) {
                value3.plane(.44, .92, {
                  at: [item9 + item10, 2.38, 1.39],
                  color: blendColors(interior, "#ffffff", .2).multiplyScalar(1.35),
                  seg: 9,
                  survives: .85,
                  team: 1
                });
              }
              value2.box(.02, 2, .036, {
                at: [item9, 2.02, 1.37],
                color: "#33383a",
                seg: 9
              });
            }
            [-2.38, 2.38].forEach((item11, index2) => {
              value2.box(2.86, 1.1, .03, {
                at: [item11, 2.38, 1.36],
                color: "#4b5254",
                bevel: .01,
                seg: 9
              });
              const item12 = items[(index + index2 + (item7 > 0 ? 0 : 1)) % 3];
              item12.layer.plane(2.6, .95, {
                at: [item11, 2.38, 1.385],
                rect: item12.rect,
                color: newColor("#ffffff").multiplyScalar(1.7),
                seg: 9,
                survives: .85,
                team: 1
              });
            });
          });
        }
        value2.box(.5, 2.5, 2.2, {
          at: [carLength / 2, 2.1, 0],
          color: "#17181a",
          seg: 9
        });
      });
    }
    for (const [item, item2] of [[-.24, 1], [-trainLength + .24, -1]]) {
      for (const item3 of [-.85, .85]) {
        value3.sphere(.13, {
          at: [item + item2 * .02, 1.4, item3],
          color: item2 > 0 ? "#fff0cc" : "#ff4a2a",
          scale: [.4, 1, 1],
          sides: 10,
          survives: 1,
          team: .7
        });
        addHalo(court, [item + item2 * .3, 1.4, item3], 1.5, item2 > 0 ? "#ffe2b0" : "#ff3a1f", .8, {
          survives: 1,
          team: .7
        });
      }
    }
  });
}
// Project two bands of window light per car through a 256 by 2 texture, tint the spotlight during lights out and clear the texture once as the train fades.
function trainHeadlights(court) {
  const pixels = new Uint8Array(2048);
  const map = court.own(new DataTexture(pixels, 256, 2, RGBAFormat));
  map.minFilter = map.magFilter = LinearFilter;
  map.needsUpdate = true;
  const lampTint = newColor("#ffd9a0");
  const light = court.practical(new SpotLight(lampTint, 13, 0, .24, .5, 0), 1);
  light.position.set(0, 38, -92);
  light.target.position.set(0, .4, -.5);
  light.map = map;
  court.root.add(light.target);
  light.target.updateMatrixWorld();
  const sampleWindowBand = value => {
    const value2 = Math.max(0, Math.min(1, (value - .16) / .07)) - Math.max(0, Math.min(1, (value - .7) / .07));
    return value2 * value2 * (3 - 2 * value2);
  };
  let wasProjecting = false;
  return (x, y, z) => {
    court.dim(light, z);
    if (z <= 0) {
      if (wasProjecting) {
        pixels.fill(0);
        map.needsUpdate = true;
        wasProjecting = false;
      }
      return;
    }
    wasProjecting = true;
    light.color.copy(lampTint).lerp(trainLightColor, trainDarkness.value);
    for (let index = 0; index < 256; index++) {
      const value = (.5 - index / 255) * 46;
      const value2 = (x - value) * y;
      const value3 = value2 > 0 && value2 < trainLength ? Math.round(sampleWindowBand(value2 / carLength * 2 % 1) * 255) : 0;
      pixels[index * 4] = pixels[index * 4 + 1] = pixels[index * 4 + 2] = pixels[(index + 256) * 4] = pixels[(index + 256) * 4 + 1] = pixels[(index + 256) * 4 + 2] = value3;
    }
    map.needsUpdate = true;
  };
}
const trainLightColor = new Color();
const trainDarkness = {
  value: 0
};
// Pair each of the five steel columns with its seeded mural, traced neon and amber pendant, leaving only the second pendant on a flicker cycle.
function buildGantry(court) {
  gantryColumns.forEach((item, index) => {
    addSteelColumn(court, {
      at: [item, 0, frontGantryZ],
      h: gantryHeight,
      w: 1.5,
      d: .9,
      color: gantrySteel,
      band: {
        h: .9,
        color: darkGantrySteel
      }
    });
    const railPoster = railPosters[index];
    const value = 1.3;
    const value2 = 4.2;
    const value3 = 5.28;
    const value4 = frontGantryZ + .46;
    addSign(court, {
      at: [item, value3 - value2 / 2, value4],
      size: [value, value2],
      kind: "decal",
      ppm: 230,
      draw: (x, y, z) => {
        railPoster.paint(x, y, z, new SeededRandom(index));
        distressPaint(x, y, z, .16, new SeededRandom(index + 9));
      }
    });
    addNeon(court, {
      at: [item, value3, value4 + .02],
      paths: railPoster.lines,
      origin: [65, 0],
      size: .01,
      tube: .017,
      color: "#8a9a96",
      intensity: .2,
      survives: 15,
      team: 1,
      aura: 0,
      light: 0
    });
    court.std("metal").pipe([item, 5.75, value4], [item, 5.95, value4 + 1.1], .035, {
      color: darkGantrySteel,
      sides: 8
    });
    addPendantLamp(court, {
      at: [item, 5.66, value4 + 1.1],
      drop: .12,
      r: .3,
      color: sodiumOrange,
      metal: darkGantrySteel,
      power: 21,
      range: 9,
      angle: 62,
      halo: 1.25,
      haloK: .9,
      beam: 4.6,
      beamK: .34,
      fx: index === 1 ? "flicker" : "steady"
    });
  });
}
// Place a glowing ground fixture and aim two amber lamps along the column at heights of 0.35 and 3.4 metres above its base, boosting the upper lamp by half.
function addFootlight(court, at, direction, power) {
  const [x, y, z] = at;
  court.std("satin").box(.26, .16, .2, {
    at: [x, y + .08, z],
    color: "#1c2023",
    bevel: .02,
    seg: 9
  });
  court.std("glow").box(.2, .012, .14, {
    at: [x, y + .166, z],
    color: newColor("#ffb060").multiplyScalar(3),
    seg: 9
  });
  for (const [item, item2] of [[.35, 1], [3.4, 1.5]]) {
    court.lamps.push({
      at: [x + direction[0] * item, y + item, z + direction[2] * item * .6],
      color: sodiumOrange,
      power: power * item2,
      range: 8,
      dir: direction,
      angle: 48,
      bounce: 0
    });
  }
}
// Build the track behind the court with its girders, sleepers and rails, then add the covered platform, illuminated Gantry Street sign and cage lamps below the deck.
function buildPlatform(court) {
  const metal = court.std("metal");
  const concrete = court.std("matte");
  const girderCenterY = deckHeight + .5;
  addGirder(court, [-22, girderCenterY, platformZ], [24, girderCenterY, platformZ], {
    h: 1,
    w: .5,
    color: gantrySteel,
    bay: 2.1,
    rivet: "front",
    rivetR: .034
  });
  addGirder(court, [-46, girderCenterY, platformZ], [-22, girderCenterY, platformZ], {
    h: 1,
    w: .5,
    color: gantrySteel,
    bay: 3,
    rivet: false,
    seg: 3
  });
  addGirder(court, [24, girderCenterY, platformZ], [48, girderCenterY, platformZ], {
    h: 1,
    w: .5,
    color: gantrySteel,
    bay: 3,
    rivet: false,
    seg: 3
  });
  addGirder(court, [-46, girderCenterY, -16.5], [48, girderCenterY, -16.5], {
    h: 1,
    w: .4,
    color: darkGantrySteel,
    bay: 4.2,
    rivet: false,
    seg: 4
  });
  for (let index = -21; index <= 23; index += 2.1) {
    metal.box(.2, .36, 4.5, {
      at: [index, deckHeight + .2, -14.1],
      color: darkGantrySteel,
      seg: 2.2,
      skip: "+y"
    });
  }
  concrete.box(94, .08, 4.6, {
    at: [1, deckHeight + .42, -14.1],
    color: "#24211f",
    seg: 4
  });
  for (let index2 = -40; index2 < 42; index2 += .75) {
    concrete.box(.26, .14, 2.6, {
      at: [index2, trainHeight - .13, trackZ],
      color: "#3a2c22",
      skip: "-y",
      seg: 3
    });
  }
  for (const item of [-.72, .72]) {
    metal.box(94, .12, .08, {
      at: [1, trainHeight - .03, trackZ + item],
      color: "#8b7a68",
      seg: 4
    });
  }
  for (const item2 of [-12.75, -4.25, 4.25, 12.75, 21.25]) {
    for (const item3 of [platformZ - .3, -16.2]) {
      addSteelColumn(court, {
        at: [item2, 0, item3],
        h: deckHeight,
        w: .5,
        d: .42,
        color: darkGantrySteel,
        head: false,
        rivet: false
      });
    }
  }
  const platformStartX = 3.3;
  const platformEndX = 27;
  concrete.box(platformEndX - platformStartX, .16, 1.5, {
    at: [(platformStartX + platformEndX) / 2, platformHeight - .08, platformZ - .8],
    color: "#6d6a66",
    seg: 1.2
  });
  concrete.box(platformEndX - platformStartX, .02, .28, {
    at: [(platformStartX + platformEndX) / 2, platformHeight + .01, platformZ - 1.38],
    color: railOchre,
    seg: 2
  });
  addRailing(court, {
    path: [[platformStartX, platformHeight, platformZ - .05], [22.1, platformHeight, platformZ - .05]],
    h: 1.02,
    style: "bars",
    color: "#223b37",
    spacing: 2.1,
    r: .036
  });
  addRailing(court, {
    path: [[platformStartX, platformHeight, platformZ - .05], [platformStartX, platformHeight, platformZ - 1.4]],
    h: 1.02,
    style: "bars",
    color: "#223b37",
    r: .036
  });
  patternLayer(court, {
    kind: "corrugated"
  }).box(platformEndX - platformStartX + 1, .06, 2.1, {
    at: [(platformStartX + platformEndX) / 2, platformHeight + 3, platformZ - .75],
    color: "#4a5a58",
    seg: 1.4
  });
  for (let index3 = 5.2; index3 < platformEndX; index3 += 4.4) {
    metal.pipe([index3, platformHeight, platformZ - 1], [index3, platformHeight + 3, platformZ - 1], .055, {
      color: gantrySteel,
      sides: 8
    });
    addPendantLamp(court, {
      at: [index3 + 2.2, platformHeight + 2.86, platformZ - .8],
      style: "tube",
      color: "#dff2e2",
      power: 7,
      range: 6,
      beam: 0,
      halo: 1.1,
      haloK: .35,
      fx: index3 > 9 && index3 < 10 ? "flicker" : "steady"
    });
  }
  addBench(court, {
    at: [15.4, platformHeight, platformZ - 1.05],
    ry: Math.PI
  });
  ((at, y, ry = 0) => addSign(court, {
    kind: "light",
    at,
    ry,
    size: [y, y * .17],
    depth: .1,
    edge: "#1a1c1d",
    intensity: 1.15,
    survives: .9,
    team: .6,
    ppm: 230,
    draw: (drawing, y2, z) => {
      drawing.fillStyle = "#12302d";
      drawing.fillRect(0, 0, y2, z);
      drawing.fillStyle = "#e8a23a";
      drawing.fillRect(0, z * .86, y2, z * .14);
      environmentPaintText(drawing, "GANTRY STREET", y2 * .56, z * .44, y2 * .76, z * .46, {
        color: "#fff3da",
        width: "expanded"
      });
      paintRailPath(drawing, discPath(z * .62, z * .43, z * .31), "#fff3da");
      environmentPaintText(drawing, "U", z * .62, z * .42, z * .3, z * .34, {
        color: "#12302d"
      });
    }
  }))([4.3, girderCenterY, platformZ + .3], 4.1);
  court.lamps.push({
    at: [4.3, girderCenterY, platformZ + 1.3],
    color: "#ffe0a8",
    power: 1.6,
    range: 4,
    bounce: 0
  });
  for (const item4 of [-19, -14.9, -10.6, -6.4, -2.1, 2.1, 6.4, 10.6, 14.9, 19]) {
    addPendantLamp(court, {
      at: [item4, deckHeight - .2, platformZ - .95],
      style: "cage",
      color: sodiumOrange,
      power: 12,
      range: 6.5,
      angle: 72,
      halo: 1,
      haloK: .9,
      beam: 2.6,
      beamK: .34
    });
  }
  addLightStrip(court, [[-30, deckHeight + .02, platformZ + .27], [32, deckHeight + .02, platformZ + .27]], {
    color: "#8a7a66",
    r: .022,
    intensity: .1,
    survives: 34,
    team: 1
  });
}
// Use the shared city builders for six facades, eight storefronts and the skyline, and animate three of the nine laundromat drums at different speeds.
function buildStationStreet(court) {
  const facadeZ = shopLineZ - .5;
  const windowColors = ["#ffb765", "#ffd19a", "#ff9a4a", "#cfe8e0"];
  addBuilding(court, {
    at: [-25, 0, facadeZ],
    w: 12,
    h: 13,
    color: "#5a3226",
    frame: "#6a5f55",
    ground: 3.6,
    lit: .3,
    lights: windowColors
  });
  addBuilding(court, {
    at: [-13.4, 0, facadeZ],
    w: 11,
    h: 11,
    color: "#4a4c49",
    frame: "#5b6462",
    pattern: {
      kind: "block"
    },
    ground: 3.6,
    style: "wide",
    window: [1.5, 1.4],
    bay: 2.4,
    lit: .45,
    lights: windowColors
  });
  addBuilding(court, {
    at: [-2, 0, facadeZ],
    w: 11.6,
    h: 14,
    color: "#6b3b2a",
    frame: "#75685a",
    ground: 3.6,
    escape: {
      bay: 1,
      color: "#1d2423"
    },
    lit: .4,
    lights: windowColors
  });
  addBuilding(court, {
    at: [9.3, 0, facadeZ],
    w: 10.8,
    h: 12,
    color: "#4c5a52",
    frame: "#77705f",
    pattern: {
      kind: "plaster",
      gapColor: "#5a3b2e"
    },
    ground: 3.6,
    lit: .5,
    lights: windowColors
  });
  addBuilding(court, {
    at: [20.6, 0, facadeZ],
    w: 11.6,
    h: 14,
    color: "#54302a",
    frame: "#645a50",
    ground: 3.6,
    lit: .35,
    lights: windowColors
  });
  addBuilding(court, {
    at: [32.4, 0, facadeZ],
    w: 11.6,
    h: 10,
    color: "#46483f",
    frame: "#5b6462",
    ground: 3.6,
    lit: .4,
    lights: windowColors
  });
  const storefrontPosition = value2 => [value2, 0, shopLineZ];
  const makeShutterTag = (first, second) => (x, y, z) => paintTag(x, first, y / 2, z / 2, y * .84, z * .4, second, new SeededRandom(first), railInk);
  addShopfront(court, {
    at: storefrontPosition(-24),
    w: 6,
    state: "shutter",
    color: "#3a2a24",
    sign: {
      text: "GANTRY GLASS",
      bg: "#232624",
      fg: "#a89a80"
    },
    tag: makeShutterTag("no signal", "#c98a2c")
  });
  addShopfront(court, {
    at: storefrontPosition(-16),
    w: 5.2,
    color: "#5a2a20",
    light: "#ffad58",
    power: 9,
    goods: "counter",
    sign: {
      text: "THIRD SHIFT DINER",
      bg: "#7a2b1f",
      fg: "#ffe2b0",
      lit: true
    },
    neon: {
      text: "EATS",
      size: .42,
      color: "#ff5a36",
      at: [-.8, 2.05, .08]
    }
  });
  addShopfront(court, {
    at: storefrontPosition(-10.4),
    w: 5,
    state: "shutter",
    color: "#2c3a38",
    sign: {
      text: "PIGEON BROS. KEYS",
      bg: "#1f3a38",
      fg: railOchre
    },
    tag: makeShutterTag("coo", "#50a79a")
  });
  addShopfront(court, {
    at: storefrontPosition(-4.8),
    w: 5,
    color: "#33302c",
    light: "#ff8a4a",
    power: 7,
    sign: {
      text: "RADIO HOSPITAL",
      bg: "#1d1f22",
      fg: "#ffb060"
    },
    neon: {
      text: "ON AIR",
      size: .34,
      color: "#ff4a30",
      at: [.2, 2.05, .08],
      flicker: [3]
    }
  });
  addShopfront(court, {
    at: storefrontPosition(.7),
    w: 5,
    state: "shutter",
    color: "#4a3a2a",
    sign: {
      text: "LEFT LUGGAGE",
      bg: "#3a2a1f",
      fg: "#c9b48a"
    },
    tag: makeShutterTag("lost my jumper", railCream)
  });
  addShopfront(court, {
    at: storefrontPosition(9.2),
    w: 10.2,
    color: "#27504a",
    light: railMint,
    power: 26,
    goods: "none",
    door: "none",
    sign: {
      text: "SPIN CYCLE 24H",
      bg: "#0f3d38",
      fg: "#d8fff0",
      lit: true
    },
    neon: {
      text: "WASH",
      size: .5,
      color: "#58f0c8",
      at: [-2.9, 2, .08]
    }
  });
  addShopfront(court, {
    at: storefrontPosition(18),
    w: 5.4,
    color: "#4a2c22",
    light: "#ffc070",
    power: 8,
    sign: {
      text: "TOKENS & CHARMS",
      bg: "#5a2a1c",
      fg: "#ffd890",
      lit: true
    }
  });
  addShopfront(court, {
    at: storefrontPosition(24),
    w: 5.4,
    state: "shutter",
    color: "#2a2d2c",
    sign: {
      text: "NIGHT BUS CAFE",
      bg: "#26302e",
      fg: "#b8a37a"
    },
    tag: makeShutterTag("wake me up", "#c8502f")
  });
  const satin = court.std("satin");
  for (let index = 0; index < 9; index++) {
    const value = 5 + index * 1.05;
    satin.box(.95, 1.1, .4, {
      at: [value, .97, shopLineZ - .24],
      color: "#c9d8d2",
      bevel: .03,
      seg: 9
    });
    satin.torus(.3, .045, {
      at: [value, .95, shopLineZ - .03],
      rot: [Math.PI / 2, 0, 0],
      color: "#6f7f7b",
      sides: 20,
      tube: 6
    });
  }
  [1, 4, 7].forEach((item, index2) => {
    const value2 = court.part({
      at: [5 + item * 1.05, .95, shopLineZ - .02],
      reflect: false,
      cast: false
    }, () => {
      const value3 = court.std("glow");
      value3.disc(.27, {
        rot: [Math.PI / 2, 0, 0],
        color: "#5fa898",
        sides: 18,
        survives: .03
      });
      for (let index3 = 0; index3 < 4; index3++) {
        value3.sphere(.1, {
          at: [Math.cos(index3 * 1.7) * .14, Math.sin(index3 * 1.7) * .14, .01],
          scale: [1, .7, .2],
          color: ["#e8613a", "#f2e6cc", "#2c4a6a", "#d8a83a"][index3],
          sides: 8,
          survives: .03
        });
      }
    });
    court.onFrame(value3 => {
      value2.rotation.z = -value3.time * (5 + index2) - Math.sin(value3.time * .6 + index2) * 2;
    });
  });
  addSkyline(court, {
    at: [0, 0, 0],
    radius: [52, 95],
    arc: [-180, 180],
    layers: 2,
    height: [14, 34],
    color: "#2a2622",
    haze: {
      color: "#3a2417",
      amount: .7
    },
    lit: .25,
    windows: ["#ffb765", "#ffd9a8"],
    beacons: true
  });
}
// Span the court with five girders, two overhead tracks, far supports and six hanging lights in a part that casts no shadows.
function buildTracks(court) {
  court.part({
    at: [0, 0, 0],
    cast: false
  }, () => {
    const value = court.std("metal");
    const value2 = court.std("matte");
    for (const gantryColumn of gantryColumns) {
      addGirder(court, [gantryColumn, gantryHeight + .62, -11.4], [gantryColumn, gantryHeight + .62, 20.4], {
        h: 1.24,
        w: .6,
        color: gantrySteel,
        bay: 2.6,
        rivet: false
      });
    }
    for (const item of [-7, -4.6, 1.4, 3.8]) {
      value.box(80, .7, .3, {
        at: [0, gantryHeight + 1.1, item],
        color: darkGantrySteel,
        seg: 3,
        skip: "+y"
      });
    }
    for (const item2 of [-5.8, 2.6]) {
      for (let index = -36; index < 36; index += .8) {
        value2.box(.28, .2, 3.3, {
          at: [index, gantryHeight + 1.55, item2],
          color: "#33271f",
          seg: 3.4,
          skip: "+y"
        });
      }
      for (const item3 of [-.72, .72]) {
        value.box(76, .14, .09, {
          at: [0, gantryHeight + 1.72, item2 + item3],
          color: "#7a6a5a",
          seg: 4
        });
      }
    }
    for (const gantryColumn2 of gantryColumns) {
      addSteelColumn(court, {
        at: [gantryColumn2, 0, 19.6],
        h: gantryHeight,
        w: 1.2,
        d: .8,
        color: gantrySteel,
        band: {
          h: .9,
          color: darkGantrySteel
        },
        rivet: false
      });
    }
    for (const item4 of [-8.5, 0, 8.5]) {
      for (const item5 of [-3.4, 4.2]) {
        addPendantLamp(court, {
          at: [item4, gantryHeight - 1, item5],
          drop: .7,
          r: .46,
          color: "#ffbf78",
          metal: darkGantrySteel,
          power: 60,
          range: 17,
          angle: 48,
          halo: 1.9,
          haloK: .8,
          beam: 7.4,
          beamK: .11,
          beamR: 3.4
        });
      }
    }
  });
}
// Connect the right side to the platform with 23 steps, the lit Gantry Street entrance sign and three lamps aimed at the LOOK UP mural.
function buildStationSteps(court) {
  addStairs(court, {
    at: [15.3, 0, -7],
    ry: -Math.PI / 2,
    w: 5.4,
    steps: 23,
    rise: platformHeight / 23,
    color: "#77736d",
    edge: railOchre,
    rail: "#223b37"
  });
  court.std("matte").box(5, .2, 9.6, {
    at: [24.6, platformHeight - .1, -8.9],
    color: "#6d6a66",
    seg: 1.4
  });
  addSign(court, {
    kind: "light",
    at: [22.2, platformHeight + 2.5, -7],
    ry: -Math.PI / 2,
    size: [5.4, .95],
    depth: .16,
    edge: "#1a1c1d",
    intensity: 1.35,
    survives: .95,
    team: .7,
    draw: (drawing, y, z) => {
      drawing.fillStyle = "#0f2f2b";
      drawing.fillRect(0, 0, y, z);
      drawing.fillStyle = "#e8a23a";
      drawing.fillRect(0, z * .87, y, z * .13);
      environmentPaintText(drawing, "GANTRY STREET", y * .57, z * .36, y * .74, z * .36, {
        color: "#fff3da",
        width: "expanded"
      });
      environmentPaintText(drawing, "LOOP TRAINS  ALL NIGHT", y * .57, z * .71, y * .62, z * .15, {
        color: "#e8a23a",
        width: "expanded"
      });
      paintRailPath(drawing, discPath(z * .6, z * .44, z * .33), "#fff3da");
      environmentPaintText(drawing, "U", z * .6, z * .43, z * .32, z * .38, {
        color: "#0f2f2b"
      });
    }
  });
  for (const item of [-9.55, -4.45]) {
    court.std("metal").box(.18, 3.2, .18, {
      at: [22.3, platformHeight + 1.5, item],
      color: gantrySteel
    });
  }
  court.lamps.push({
    at: [21.2, platformHeight + 2.3, -7],
    color: "#ffe0a8",
    power: 9,
    range: 10,
    dir: [-.6, -.8, 0],
    angle: 75
  });
  for (const item2 of [-9.9, -4.1]) {
    addStreetLamp(court, {
      at: [15.2, 0, item2],
      style: "globe",
      h: 2.7,
      color: "#ffc27a",
      metal: darkGantrySteel,
      power: 8
    });
  }
  addWall(court, {
    from: [23.4, 12],
    to: [23.4, -4],
    h: 7.6,
    d: .6,
    color: "#6a5a4e",
    pattern: {
      kind: "brick"
    },
    streaks: {
      color: "#1a1613",
      amount: .5
    }
  });
  addSign(court, {
    at: [23.05, 3.9, 4.1],
    ry: -Math.PI / 2,
    size: [13.4, 5.2],
    kind: "decal",
    ppm: 150,
    draw: paintLookupMural
  });
  for (const item3 of [-.5, 4.1, 8.7]) {
    addPendantLamp(court, {
      at: [22, 7.3, item3],
      r: .32,
      color: sodiumOrange,
      metal: darkGantrySteel,
      power: 22,
      range: 11,
      dir: [.35, -1, 0],
      halo: 1.2,
      beam: 4.6,
      beamK: .14
    });
  }
  addTrashBin(court, {
    at: [14.75, 0, -3.2]
  });
  addCrate(court, {
    at: [14.8, 0, 1],
    plastic: true,
    color: railRust
  });
}
// Place the OHM BOY van, speaker stacks, radio table and burning barrel beside the Third Rail mural using the shared vehicle and street props.
function buildSoundSystem(court) {
  addWall(court, {
    from: [-23.4, -10],
    to: [-23.4, 13],
    h: 6.6,
    d: .6,
    color: "#5a4a42",
    pattern: {
      kind: "brick"
    },
    streaks: {
      color: "#1a1613",
      amount: .5
    }
  });
  addSign(court, {
    at: [-23.05, 3.5, .6],
    ry: Math.PI / 2,
    size: [12, 4.4],
    kind: "decal",
    ppm: 130,
    draw: paintRailTags
  });
  for (const item of [-3.2, .6, 4.4]) {
    addPendantLamp(court, {
      at: [-22, 6.4, item],
      r: .32,
      color: sodiumOrange,
      metal: darkGantrySteel,
      power: 20,
      range: 10,
      dir: [-.35, -1, 0],
      halo: 1.2,
      beam: 4.2,
      beamK: .14
    });
  }
  addVan(court, {
    at: [-17.1, 0, -3.1],
    ry: Math.PI / 2,
    color: "#a89878",
    accent: "#1f5f58",
    speakers: true,
    glow: "#ff7a30",
    lights: "park",
    survives: .2,
    art: (x, y, z) => {
      environmentPaintText(x, "OHM BOY", y * .36, z * .42, y * .6, z * .42, {
        color: railRust,
        shadow: {
          color: railOchre,
          x: 5,
          y: 5
        },
        skew: .14
      });
      environmentPaintText(x, "SOUND SYSTEM", y * .36, z * .78, y * .5, z * .13, {
        color: railInk,
        width: "expanded"
      });
    }
  });
  for (const [item2, scale] of [[-6.2, 1.15], [-.1, 1.15]]) {
    addSpeaker(court, {
      at: [-15.7, 0, item2],
      ry: Math.PI / 2,
      scale,
      cones: 2,
      accent: railOchre
    });
    addSpeaker(court, {
      at: [-15.7, 1.15, item2],
      ry: Math.PI / 2,
      scale: scale * .85,
      accent: railOchre
    });
  }
  addTable(court, {
    at: [-15.4, 0, -3.1],
    ry: Math.PI / 2,
    w: 1.8,
    cloth: "#2a2622"
  });
  addBoombox(court, {
    at: [-15.4, .76, -2.7],
    ry: Math.PI / 2
  });
  addBarrel(court, {
    at: [-15.6, 0, 9.9],
    open: true,
    color: "#5a3a28"
  });
  addSparks(court, {
    at: [-15.6, .8, 9.9],
    count: 26
  });
  addFireGlow(court, [-15.6, 1.3, 9.9], 11);
  addTires(court, {
    at: [-17, 0, 11.2]
  });
  addPallet(court, {
    at: [-14.2, 0, 11.4],
    ry: .5
  });
}
// Leave the centre barrier bay open for the courtside table and frame the street beyond with fencing, shops, parked cars and lamps.
function buildRoadBarriers(court) {
  const concrete = court.std("matte");
  const profile = [[-.3, 0], [.3, 0], [.3, .12], [.13, .34], [.08, .82], [-.08, .82], [-.13, .34], [-.3, .12]];
  for (let index = 0; index < 9; index++) {
    const value = -12.4 + index * 3.1;
    if (index === 4) {
      continue;
    }
    const value2 = 9.1 + index % 2 * .06;
    concrete.prism(profile, 2.9, {
      at: [value, 0, value2],
      ry: Math.PI / 2,
      color: index % 3 ? "#8a857d" : "#9a6a2a",
      foot: .4,
      crease: 20,
      seg: 1.2
    });
    for (const item of [-1, 1]) {
      addLightStrip(court, [[value - 1.38, .8, value2 + item * .083], [value + 1.38, .8, value2 + item * .083]], {
        color: "#b98a4a",
        r: .011,
        intensity: .22,
        survives: 7,
        team: 1
      });
    }
    if (index % 2) {
      addSign(court, {
        at: [value, .58, 9.1 - .13 + .06],
        ry: Math.PI,
        rot: [.1, 0, 0],
        size: [2.3, .36],
        kind: "decal",
        draw: (x, y, z) => paintTag(x, ["sit down", "low road", "who?", "last call"][index >> 1], y / 2, z / 2, y * .8, z * .9, [railCream, railOchre, "#50a79a", "#c8502f"][index >> 1], new SeededRandom(index))
      });
    }
  }
  addTable(court, {
    at: [0, 0, 9.4],
    w: 2.2,
    cloth: "#1f4a44"
  });
  for (const item2 of [-.6, .6]) {
    addStool(court, {
      at: [item2, 0, 10.1]
    });
  }
  for (const item3 of [-7.4, 6.1]) {
    addCrate(court, {
      at: [item3, 0, 10],
      plastic: true,
      color: "#2a5f58"
    });
  }
  addTrafficCone(court, {
    at: [13.2, 0, 8.9]
  });
  addTrafficCone(court, {
    at: [-13.4, 0, 8.9]
  });
  addFence(court, {
    path: [[-22, 17.3], [22, 17.3]],
    h: 3,
    color: darkGantrySteel,
    spacing: 2.8,
    tarp: {
      h: 1,
      color: "#20282a"
    }
  });
  addBuilding(court, {
    at: [-12, 0, 25],
    ry: Math.PI,
    w: 22,
    h: 12,
    color: "#4a3028",
    lit: .3,
    bay: 2.6
  });
  addBuilding(court, {
    at: [12, 0, 25],
    ry: Math.PI,
    w: 22,
    h: 10,
    color: "#3f4440",
    pattern: {
      kind: "block"
    },
    lit: .35,
    bay: 2.6
  });
  for (const item4 of [-1, 1]) {
    addBuilding(court, {
      at: [item4 * 35, 0, 17],
      ry: -item4 * Math.PI / 2,
      w: 24,
      h: item4 > 0 ? 14 : 11,
      color: item4 > 0 ? "#54302a" : "#4a4c49",
      ground: 3.4,
      lit: .45,
      bay: 2.4,
      clutter: 0
    });
    addShopfront(court, {
      at: [item4 * 34.5, 0, 14.5],
      ry: -item4 * Math.PI / 2,
      w: 7,
      color: "#33302c",
      light: item4 > 0 ? "#ffb060" : railMint,
      power: 12,
      door: "none",
      sign: {
        text: item4 > 0 ? "ALL NIGHT GROCER" : "FISH & FUSES",
        bg: item4 > 0 ? "#5a2a1c" : "#0f3d38",
        fg: "#ffe2b0",
        lit: true
      }
    });
    addStreetLamp(court, {
      at: [item4 * 27, 0, 14.6],
      ry: -item4 * Math.PI / 2,
      style: "cobra",
      color: sodiumOrange,
      metal: darkGantrySteel,
      power: 30
    });
    addCar(court, {
      at: [item4 * 29.4, 0, 18],
      ry: Math.PI / 2,
      color: item4 > 0 ? "#7a2b1f" : "#c9b48a"
    });
  }
  for (const item5 of [-11, 0, 11]) {
    addPendantLamp(court, {
      at: [item5, 5.2, 18.4],
      drop: 4.4,
      r: .32,
      color: sodiumOrange,
      metal: darkGantrySteel,
      power: 16,
      range: 10,
      beamK: .14
    });
  }
}
// Build the night court with seed 110, alternate train directions on a 35-second timer and raise lamp flicker to at least 0.4 on a block.
const buildUnderline = context => buildCourtFromSpec(context, {
  id: "underline",
  look: underlineLook,
  seed: 110,
  sky: {
    ...skyPresets.night,
    zenith: "#0a1c28",
    mid: "#17323f",
    horizon: "#3d2a1e",
    nadir: "#17120f",
    glow: {
      color: "#ff8a30",
      amount: .14,
      height: .25
    },
    stars: .12,
    moon: undefined,
    clouds: [{
      kind: "high",
      color: "#33434a",
      shade: "#10202a",
      rim: "#a07a4e",
      rimK: .3,
      amount: .5,
      soft: .7,
      base: .05,
      opacity: .85
    }]
  },
  floor: {
    surface: "asphalt",
    color: "#34454f",
    size: [84, 68],
    paint: {
      key: {
        color: "#1b5a66",
        alpha: .96
      },
      inside: {
        color: "#223a42",
        alpha: .5
      },
      lines: "#efe5d0"
    },
    lineWidth: .07,
    wear: .26,
    cracks: .4,
    stains: .35,
    scuffs: .35,
    chalk: .15,
    tone: .3,
    damp: .9,
    puddles: .38,
    calm: .6,
    ripples: .25,
    reflect: 1.05,
    blur: .25,
    streak: .5,
    fresnel: 3,
    sheen: .08,
    mural: {
      draw: paintSubwayMap,
      px: 4096,
      area: [27.4, 16.8],
      opacity: .94,
      edges: .55
    },
    box: {
      min: [-20, 0, -12],
      max: [22, 10, 18],
      at: [0, 2.6, 0]
    }
  },
  hoops: {
    support: "truss",
    poleX: 14.5,
    board: "wood",
    boardColor: "#d8ccb2",
    boardLines: "#1b5c55",
    steel: gantrySteel,
    accent: railOchre,
    decal: paintDestination,
    net: {
      kind: "chain"
    }
  },
  crowd: platformCrowd,
  style: {
    wet: .25,
    backlight: {
      color: "#ff9a4a",
      amount: .16
    }
  },
  build(court) {
    buildGantry(court);
    buildPlatform(court);
    buildStationStreet(court);
    buildTracks(court);
    buildStationSteps(court);
    buildSoundSystem(court);
    buildRoadBarriers(court);
    for (const item of [-1, 1]) {
      addSteelColumn(court, {
        at: [item * 14.95, 0, 0],
        ry: Math.PI / 2,
        h: gantryHeight,
        w: .95,
        d: .9,
        color: gantrySteel,
        band: {
          h: 1.9,
          color: railOchre
        }
      });
      for (const item2 of [-1.75, 1.75]) {
        addFootlight(court, [item * 15, 0, item2], [0, 1, -item2 * .22], 9);
      }
    }
    const chainLinkStyle = {
      color: darkGantrySteel,
      wire: "#6f7c7c",
      post: .045,
      mesh: .1,
      gauge: .009
    };
    addFence(court, {
      path: [[-13.95, -8.55], [-12.75, -8.55], [12.75, -8.55], [13.95, -8.55]],
      h: 4.2,
      spacing: 2.84,
      tarp: {
        h: .95,
        color: "#182126",
        art: paintTrainAds
      },
      ...chainLinkStyle
    });
    for (const item3 of [-1, 1]) {
      addFence(court, {
        path: [[item3 * 13.95, -8.55], [item3 * 13.95, 8.6]],
        h: 3.05,
        spacing: 2.86,
        ...chainLinkStyle
      });
    }
    court.std("metal").box(27.6, .1, .09, {
      at: [0, .24, -8.32],
      color: "#6d5a4a",
      bevel: .015,
      seg: 1.2
    });
    for (let index = -13.5; index <= 13.5; index += 1.5) {
      court.std("satin").lathe([[.075, 0], [.075, .05], [.045, .07], [.06, .11], [.04, .14], [.05, .19]], {
        at: [index, 0, -8.32],
        color: "#b9b2a2",
        sides: 9
      });
    }
    addLightStrip(court, [[-13.8, .3, -8.32], [13.8, .3, -8.32]], {
      color: "#c87a3a",
      r: .02,
      intensity: .3,
      survives: 14,
      team: 1
    });
    court.std("metal").box(1.9, .03, .7, {
      at: [-4.4, .015, -9.35],
      color: "#2a2c2d"
    });
    for (let index2 = 0; index2 < 11; index2++) {
      court.std("metal").box(.05, .03, .6, {
        at: [-5.2 + index2 * .16, .035, -9.35],
        color: "#4a4d4e",
        seg: 9
      });
    }
    addSteam(court, {
      at: [-4.4, .05, -9.4],
      count: 26,
      color: "#d8a878",
      size: [.3, 1.7],
      velocity: [.1, 1.15, .02],
      life: 4.6,
      alpha: .17
    });
    addSteam(court, {
      at: [12.2, 0, -12.6],
      count: 12,
      color: "#b88a60",
      alpha: .13
    });
    court.lamps.push({
      at: [-4.4, .5, -9.6],
      color: sodiumOrange,
      power: 3,
      range: 4
    });
    const leftShoeWire = addClothesline(court, [-8.5, 5.5, frontGantryZ + .5], [0, 5.7, frontGantryZ + .5], {
      sag: .55
    });
    hangSneakers(court, leftShoeWire, [.3, .42], [railCream, railRust]);
    const rightShoeWire = addClothesline(court, [0, 5.6, frontGantryZ + .5], [8.5, 5.5, frontGantryZ + .5], {
      sag: .4
    });
    hangSneakers(court, rightShoeWire, [.72], ["#e0a03a"]);
    for (const [item4, item5, item6, item7, item8, alpha] of [[-12, 2.2, -12.8, 20, 5, .16], [6, 2, -12.9, 24, 4.4, .12], [-20, 3, -4, 14, 7, .18], [20.5, 3, 2, 12, 7, .15]]) {
      addHaze(court, {
        at: [item4, item5, item6],
        size: [item7, item8],
        color: "#a8602c",
        alpha
      });
    }
    addHaze(court, {
      at: [0, 6.2, -17.6],
      size: [64, 9],
      color: "#22343f",
      alpha: .42
    });
    addHaze(court, {
      at: [0, 8, -8],
      size: [40, 6],
      color: "#3a4a50",
      alpha: .12
    });
    addParticles(court, {
      kind: "dust",
      count: 260,
      color: "#ffb870",
      color2: "#ffe0b8"
    });
    const pigeons = addPigeons(court, {
      zones: [[-6.5, 0, 15.2, 2.5, 1], [8.5, 0, 15.4, 2.5, 1], [-3, platformHeight, platformZ - .4, 2.5, .1], [0, gantryHeight + 1.7, -8, 8, .3]],
      count: 26,
      color: "#76808c"
    });
    const dustBurst = addBurst(court, {
      kind: "dust",
      from: gantryColumns.map(item9 => [item9 + 4, gantryHeight + .2, -4, 4, 7]),
      count: 130
    });
    const train = buildTrain(court);
    const updateTrainProjection = trainHeadlights(court);
    let trainStartTime = -1;
    let trainDirection = 1;
    let nextTrainTime = -1;
    let wasLightsOut = false;
    let impactFlicker = 0;
    const scheduleTrain = value => {
      trainStartTime = value;
      trainDirection = -trainDirection;
      nextTrainTime = value + trainInterval;
    };
    court.onFrame(value => {
      trainLightColor.copy(value.lightsColor);
      trainDarkness.value = value.lightsOut;
      const matches = value.lightsOut > .5;
      if (matches && !wasLightsOut && trainStartTime < 0) {
        scheduleTrain(value.time + .9);
      }
      wasLightsOut = matches;
      if (nextTrainTime < 0) {
        nextTrainTime = value.time + firstTrain;
      }
      if (trainStartTime < 0 && value.time >= nextTrainTime) {
        scheduleTrain(value.time);
      }
      const value2 = value.time - trainStartTime;
      const value3 = 58;
      const value4 = trainStartTime >= 0 && value2 >= 0;
      const value5 = trainDirection * (-value3 + value2 * trainSpeed);
      if (value4 && value2 * trainSpeed > trainLength + value3 * 2) {
        trainStartTime = -1;
      }
      train.visible = value4;
      train.position.x = value4 ? value5 : -260;
      train.rotation.y = trainDirection > 0 ? 0 : Math.PI;
      const value6 = value4 ? Math.max(0, Math.min(1, (value3 - Math.abs(value5 - trainDirection * trainLength / 2) + trainLength / 2) / 20)) : 0;
      updateTrainProjection(value5, trainDirection, value6);
      impactFlicker = Math.max(0, impactFlicker - value.dt * 1.1);
      const value7 = value6 * .12 * (.5 + .5 * Math.sin(value.time * 31));
      bakedLightScale.value = (1 - value7) * (impactFlicker > 0 ? 1 - impactFlicker * (.25 + .6 * (Math.sin(value.time * 47) > .1 ? 1 : 0)) : 1);
    });
    court.on(["dunk", "oop", "poster"], () => {
      pigeons.burst();
      dustBurst.fire();
      impactFlicker = 1;
    });
    court.on("block", () => {
      impactFlicker = Math.max(impactFlicker, .4);
    });
  }
});

export { buildUnderline as build }
