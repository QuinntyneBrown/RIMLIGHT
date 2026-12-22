// venue or props. See issues 058.

import { appendChunk, cssColor, latticeNoiseGLSL, modifyShader, prependChunk, varyColor } from '../../render/geometry.js'
import { addNeon, addScoreboard, addSign, allocateSign, buildCourtFromSpec, distressPaint, environmentPaintText, paintHalftone, skyPresets } from '../shared/environment.js'
import { SeededRandom, blendColors, newColor, scaleColor } from '../../presentation/focus.js'
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, Euler, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, Matrix4, Mesh, PointLight, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three'
import { neutralGrade, sharedSceneUniforms } from '../../render/graphics.js'
import { hangingCurve, smoothPath } from '../shared/primitives.js'
import { addBurst, addHalo, addHaze, addLightCone, addParticles, addSmoke, addSparks, addSteam } from '../shared/hoops.js'
import { addLightStrip, addStringLights } from '../props/lights.js'
import { addAirConditioner, addBarrel, addBench, addCrate, addPlanter, addStool, addTable, addUmbrella, addWaterTower, fenceLayer, patternLayer } from '../props/props.js'
import { addSkyline, addWindow } from '../props/city.js'
import { addScooter } from '../props/vehicles.js'
import { addSteelColumn, addTruss } from '../props/steel.js'
import foodPaths from '../../data/courts/venues/lantern/foodPaths.json' with {type:'json'}
import lanternMotionGLSL from '../../shaders/lanternMotionGLSL.glsl?raw'
import lanternGlowVertexGLSL from '../../shaders/lanternGlowVertexGLSL.glsl?raw'

const marketInk = "#140b12";
const lanternRed = "#ff3a22";
const lanternGold = "#ffb340";
const bambooGold = "#d8ab5c";
const ricePaper = "#f4e4c4";
const marketWood = "#4a2c20";
const jadeLight = "#8fe8d4";
const foodIcons = ["bowl", "dumpling", "fish", "egg", "chilli", "kettle", "corn", "skewer", "bun", "umbrella", "key", "cat", "flame", "spoons", "ice", "cup"];
function drawMarketIcon(ctx, icon, x, y, size, fill, stroke, angle = 0) {
  const foodPath = foodPaths[icon];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size / 100, size / 100);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.fillStyle = ctx.strokeStyle = cssColor(fill);
  ctx.lineWidth = 7;
  if (foodPath.line) {
    ctx.stroke(new Path2D(foodPath.line));
  }
  ctx.fill(new Path2D(foodPath.fill));
  ctx.fillStyle = ctx.strokeStyle = cssColor(stroke);
  if (foodPath.cut) {
    ctx.fill(new Path2D(foodPath.cut));
  }
  ctx.lineWidth = 4.6;
  if (foodPath.cutLine) {
    ctx.stroke(new Path2D(foodPath.cutLine));
  }
  if (icon === "egg") {
    ctx.strokeStyle = cssColor(fill);
    ctx.lineWidth = 5;
    ctx.stroke(new Path2D(foodPath.line));
  }
  ctx.restore();
}
// Return a sign painter that draws a gradient, accent stripes and an icon medallion, moving the centred title up when a subtitle is present.
function drawStallBoard(sign) {
  return (drawing, y, z) => {
    const linearGradient = drawing.createLinearGradient(0, 0, 0, z);
    linearGradient.addColorStop(0, cssColor(sign.bg, 1));
    linearGradient.addColorStop(1, cssColor(sign.bg, .72));
    drawing.fillStyle = marketInk;
    drawing.fillRect(0, 0, y, z);
    drawing.fillStyle = linearGradient;
    drawing.fillRect(0, 0, y, z);
    const color = sign.accent ?? sign.fg;
    drawing.fillStyle = cssColor(color);
    drawing.fillRect(0, z * .045, y, z * .035);
    drawing.fillRect(0, z * .92, y, z * .035);
    const value = z * .4;
    const value2 = z * .58;
    drawing.beginPath();
    drawing.arc(value2, z / 2, value, 0, 7);
    drawing.fill();
    drawMarketIcon(drawing, sign.icon, value2, z / 2, value * 1.42, sign.bg, color);
    const value3 = value2 + value + z * .14;
    const value4 = y - value3 - z * .18;
    if (sign.second) {
      environmentPaintText(drawing, sign.text, value3 + value4 / 2, z * .37, value4, z * .42, {
        color: sign.fg,
        width: "semi-expanded"
      });
      environmentPaintText(drawing, sign.second, value3 + value4 / 2, z * .755, value4 * .94, z * .18, {
        color,
        width: "expanded",
        weight: 700
      });
    } else {
      environmentPaintText(drawing, sign.text, value3 + value4 / 2, z * .5, value4, z * .52, {
        color: sign.fg,
        width: "semi-expanded"
      });
    }
  };
}
function drawStallBanner(sign) {
  return (drawing, y, z) => {
    drawing.fillStyle = cssColor(sign.bg);
    drawing.fillRect(0, 0, y, z);
    const value = sign.accent ?? sign.fg;
    drawing.strokeStyle = cssColor(value);
    drawing.lineWidth = y * .045;
    drawing.strokeRect(y * .07, y * .07, y * .86, z - y * .14);
    drawMarketIcon(drawing, sign.icon, y / 2, y * .62, y * .66, value, sign.bg);
    drawing.save();
    drawing.translate(y / 2, y * 1.12 + (z - y * 1.3) / 2);
    drawing.rotate(Math.PI / 2);
    environmentPaintText(drawing, sign.text, 0, 0, z - y * 1.5, y * .56, {
      color: sign.fg,
      width: "semi-expanded"
    });
    drawing.restore();
  };
}
function paintMenu(text, background, foreground, seed) {
  return (drawing, y, z) => {
    const seededRandom = new SeededRandom(seed);
    drawing.fillStyle = cssColor(background);
    drawing.fillRect(0, 0, y, z);
    const ratio = z / (text.length + .35);
    text.forEach(([item, item2], index) => {
      const value = ratio * (index + .65);
      drawMarketIcon(drawing, item, ratio * .62, value, ratio * .74, foreground, background);
      environmentPaintText(drawing, item2, y - ratio * .72, value, ratio * 1.05, ratio * .5, {
        font: "tag",
        color: foreground
      });
      drawing.strokeStyle = cssColor(foreground, .55);
      drawing.lineWidth = ratio * .05;
      drawing.beginPath();
      for (let index2 = ratio * 1.22; index2 < y - ratio * 1.4; index2 += ratio * .1) {
        drawing.lineTo(index2, value + seededRandom.gauss() * ratio * .09);
      }
      drawing.stroke();
    });
  };
}
const stallSign = (text, icon, bg, fg, accent) => ({
  text,
  icon,
  bg,
  fg,
  second: accent
});
const stallNames = [stallSign("THE WET NOODLE", "bowl", "#5e2226", "#c9a86a"), stallSign("SOUP & SONS", "spoons", "#1f3a52", "#c8b58c", "MOSTLY SOUP"), stallSign("FRIED, MAYBE", "flame", "#7a4a1c", "#e0c79a"), stallSign("OPEN TILL SORRY", "cup", "#27403c", "#c9b98e"), stallSign("THE BENT LADLE", "kettle", "#46233c", "#d0a772"), stallSign("SALT? YES.", "egg", "#8a6a32", "#3a1a18"), stallSign("HOT FRIDAYS", "chilli", "#6e1f1c", "#dcb878"), stallSign("NINTH BROTH", "bowl", "#25305a", "#c4b084", "EIGHT WERE PRACTICE"), stallSign("SMALL FISH", "fish", "#24505a", "#d2c49c", "BIG LIES"), stallSign("DUMPLINGS ETC.", "dumpling", "#7a3a22", "#e2cda0"), stallSign("THE LAST SKEWER", "skewer", "#2c2440", "#c99a5c"), stallSign("CAT’S CHOICE", "cat", "#5a4a2c", "#d8c498"), stallSign("BEANS BY MAIL", "cup", "#7a4a1c", "#e0c79a"), stallSign("THE CORN ERA", "corn", "#2a4634", "#d8b24e"), stallSign("CRAB TUESDAYS", "fish", "#6e2a24", "#dcb878", "NO REFUNDS WEDNESDAYS"), stallSign("BUNS, PLURAL", "bun", "#3a2848", "#d8b88a"), stallSign("UMBRELLA SOUP", "umbrella", "#1f3a52", "#c8a468"), stallSign("ICE, EVENTUALLY", "ice", "#24505a", "#cfd2b4"), stallSign("LOCAL FLAME", "flame", "#5e2226", "#e0a850"), stallSign("ONE LONG TABLE", "spoons", "#5a3a20", "#d8c498")];
function drawPriceCard(sign, index) {
  return (drawing, y, z) => {
    const seededRandom = new SeededRandom(sign.text);
    drawing.fillStyle = cssColor(sign.bg);
    drawing.fillRect(0, 0, y, z);
    drawing.fillStyle = cssColor(marketInk, .22);
    drawing.fillRect(0, z * .72, y, z * .28);
    drawing.strokeStyle = cssColor(sign.fg, .62);
    drawing.lineWidth = z * .028;
    drawing.strokeRect(z * .09, z * .09, y - z * .18, z * .82);
    const value = index ? y - z * .62 : z * .62;
    drawMarketIcon(drawing, sign.icon, value, z * .5, z * .56, blendColors(sign.fg, sign.bg, .22), sign.bg);
    const value2 = index ? z * .25 : z * 1.05;
    const value3 = y - z * 1.32;
    environmentPaintText(drawing, sign.text, value2 + value3 / 2, z * (sign.second ? .41 : .5), value3, z * (sign.second ? .36 : .44), {
      color: blendColors(sign.fg, sign.bg, .15),
      width: "semi-expanded"
    });
    if (sign.second) {
      environmentPaintText(drawing, sign.second, value2 + value3 / 2, z * .73, value3 * .8, z * .13, {
        color: blendColors(sign.fg, sign.bg, .3),
        width: "expanded",
        weight: 700
      });
    }
    for (let index2 = 0; index2 < 46; index2++) {
      const matches = seededRandom.next() < .75;
      const value4 = seededRandom.next() * y;
      const value5 = matches ? seededRandom.next() < .5 ? seededRandom.next() * z * .12 : z - seededRandom.next() * z * .14 : seededRandom.next() * z;
      const value6 = (.4 + seededRandom.next() * seededRandom.next() * 3) * (matches ? 1.3 : .7);
      drawing.fillStyle = cssColor(seededRandom.next() < .6 ? "#1b1216" : "#5a3524", .85);
      drawing.beginPath();
      for (let index3 = 0; index3 < 6; index3++) {
        const value7 = index3 / 6 * 6.283;
        const value8 = value6 * (.5 + seededRandom.next() * .8);
        drawing.lineTo(value4 + Math.cos(value7) * value8 * 1.4, value5 + Math.sin(value7) * value8);
      }
      drawing.fill();
      if (seededRandom.next() < .35) {
        const linearGradient = drawing.createLinearGradient(0, value5, 0, value5 + z * .5);
        linearGradient.addColorStop(0, cssColor("#1b1216", .4));
        linearGradient.addColorStop(1, cssColor("#1b1216", 0));
        drawing.fillStyle = linearGradient;
        drawing.fillRect(value4 - .5, value5, .6 + seededRandom.next() * 1.6, z * .5);
      }
    }
  };
}
function paintMarketTrim(ctx, width, height) {
  ctx.fillStyle = "#2a0f16";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#4a151a";
  ctx.fillRect(height * .09, height * .09, width - height * .18, height * .82);
  paintHalftone(ctx, height * .09, height * .09, width - height * .18, height * .82, "#631b1c", height * .09, .05, .75);
  ctx.strokeStyle = "#b8863c";
  ctx.lineWidth = height * .022;
  ctx.strokeRect(height * .13, height * .13, width - height * .26, height * .74);
}
const ringMarket = (ctx, x, y, radius, width, color) => {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 6.2832);
  ctx.lineWidth = width;
  ctx.strokeStyle = cssColor(color);
  ctx.stroke();
};
const fillMarketDisc = (ctx, x, y, radius, color) => {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 6.2832);
  ctx.fillStyle = cssColor(color);
  ctx.fill();
};
function paintMarketFloor(ctx) {
  ctx.lineCap = ctx.lineJoin = "round";
  const color = "#8f6a35";
  const text = "#5d4730";
  for (const item of [-1, 1]) {
    ctx.save();
    ctx.translate(item * 970, 0);
    for (const [item2, item3, item4] of [[24, 7, color], [40, 3, text]]) {
      const value = 270 - item2;
      const value2 = 220 - item2;
      const value3 = 34;
      ctx.beginPath();
      ctx.moveTo(-value + value3, -value2);
      for (const [item5, item6] of [[value - value3, -value2], [value - value3, -value2 + value3], [value, -value2 + value3], [value, value2 - value3], [value - value3, value2 - value3], [value - value3, value2], [-value + value3, value2], [-value + value3, value2 - value3], [-value, value2 - value3], [-value, -value2 + value3], [-value + value3, -value2 + value3]]) {
        ctx.lineTo(item5, item6);
      }
      ctx.closePath();
      ctx.lineWidth = item3;
      ctx.strokeStyle = item4;
      ctx.stroke();
    }
    environmentPaintText(ctx, item > 0 ? "1" : "2", item * -14, 0, 190, 250, {
      color: "#7a2a28",
      width: "expanded"
    });
    environmentPaintText(ctx, "TABLE", item * -14, 152, 120, 24, {
      color,
      width: "expanded"
    });
    ctx.restore();
  }
  fillMarketDisc(ctx, 0, 0, 170, "#241018");
  fillMarketDisc(ctx, 0, 0, 163, "#5e1c1e");
  ringMarket(ctx, 0, 0, 158, 5, color);
  ringMarket(ctx, 0, 0, 119, 4, color);
  for (let index = 0; index < 18; index++) {
    const value4 = index / 18 * 6.2832;
    drawMarketIcon(ctx, foodIcons[index * 7 % 16], Math.sin(value4) * 138.5, -Math.cos(value4) * 138.5, 27, "#c08a42", "#5e1c1e", value4);
  }
  fillMarketDisc(ctx, 0, 0, 114, "#2a1512");
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 112, 0, 6.2832);
  ctx.clip();
  paintHalftone(ctx, -112, -112, 224, 224, "#472316", 13, 0, .62);
  for (const [item7, item8] of [[15, "#2a1512"], [8.5, "#a98a52"]]) {
    ctx.lineWidth = item7;
    ctx.strokeStyle = item8;
    for (let index2 = 0; index2 < 7; index2++) {
      ctx.beginPath();
      for (let index3 = -120; index3 <= 120; index3 += 6) {
        const value5 = -70 + index2 * 21 + Math.sin(index3 * .045 + index2 * 1.9) * 15 + Math.sin(index3 * .021 + index2 * .7) * 12;
        if (index3 === -120) {
          ctx.moveTo(index3, value5);
        } else {
          ctx.lineTo(index3, value5);
        }
      }
      ctx.stroke();
    }
  }
  ctx.save();
  ctx.translate(-42, -34);
  ctx.rotate(-.5);
  ctx.fillStyle = "#2a1512";
  ctx.beginPath();
  ctx.ellipse(3, 5, 41, 33, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#b8a888";
  ctx.beginPath();
  ctx.ellipse(0, 0, 39, 31, 0, 0, 7);
  ctx.fill();
  fillMarketDisc(ctx, 3, 0, 17, "#b5722a");
  ctx.restore();
  for (const [item9, item10] of [[44, 38], [66, 14]]) {
    fillMarketDisc(ctx, item9 + 2, item10 + 4, 25, "#2a1512");
    fillMarketDisc(ctx, item9, item10, 24, "#9c4038");
    fillMarketDisc(ctx, item9, item10, 18, "#c0b096");
  }
  const seededRandom = new SeededRandom("scallion");
  for (let index4 = 0; index4 < 26; index4++) {
    const value6 = seededRandom.next() * 6.283;
    const value7 = Math.sqrt(seededRandom.next()) * 100;
    ringMarket(ctx, Math.sin(value6) * value7, Math.cos(value6) * value7, 5.2, 3, "#4f7a4c");
  }
  ctx.restore();
  for (const [item11, item12] of [[232, 214], [262, 246]]) {
    ctx.beginPath();
    ctx.moveTo(item11 - 7, 235);
    ctx.lineTo(item11 + 7, 235);
    ctx.lineTo(item12 + 3, -225);
    ctx.lineTo(item12 - 3, -225);
    ctx.closePath();
    ctx.fillStyle = "#7a2a24";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(item11 - 7, 235);
    ctx.lineTo(item11 + 7, 235);
    ctx.lineTo(item11 + 4.5, 170);
    ctx.lineTo(item11 - 7.5, 170);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  environmentPaintText(ctx, "LANTERN ROW", -420, 575, 640, 74, {
    color: "#8a6a3c",
    width: "expanded"
  });
  environmentPaintText(ctx, "EAT FIRST. DRY YOUR HANDS.", 455, 594, 460, 30, {
    color: "#6a4c34",
    width: "expanded",
    weight: 700
  });
  environmentPaintText(ctx, "FORTY KITCHENS, ONE TABLE", 0, -610, 560, 30, {
    color: "#5c4433",
    width: "expanded",
    weight: 700
  });
  ctx.fillStyle = "#1a1026";
  ctx.beginPath();
  ctx.rect(-1332, -792, 2 * 1240 + 184, 2 * 700 + 184);
  ctx.rect(-1244, -704, 2 * 1240 + 8, 2 * 700 + 8);
  ctx.fill("evenodd");
  ctx.strokeStyle = text;
  ctx.lineWidth = 5;
  ctx.strokeRect(-1328, -788, 2 * 1240 + 176, 2 * 700 + 176);
  let result = 0;
  const apply = (x, y, z) => {
    drawMarketIcon(ctx, foodIcons[(result * 5 + 3) % 16], x, y, 44, result % 3 ? "#6b3a30" : "#8a6a36", "#1a1026", z);
    result++;
  };
  for (let index5 = 0; index5 < 37; index5++) {
    const value8 = -1207 + index5 / 36 * 2414;
    apply(value8, -747, 0);
    apply(value8, 747, 0);
  }
  for (let index6 = 0; index6 < 20; index6++) {
    const value9 = -667 + index6 / 19 * 1334;
    apply(-1287, value9, 0);
    apply(1287, value9, 0);
  }
}
function paintMarketBoard(ctx, side) {
  ctx.fillStyle = cssColor("#8f1f1c");
  ctx.beginPath();
  ctx.rect(-92, -55, 184, 110);
  ctx.roundRect(-81, -44, 162, 88, 9);
  ctx.fill("evenodd");
  drawMarketIcon(ctx, side ? "fish" : "bowl", -60, 17, 30, "#a8322a", ricePaper);
  drawMarketIcon(ctx, side ? "chilli" : "egg", 60, 17, 28, "#a8322a", ricePaper);
  environmentPaintText(ctx, `TABLE ${side + 1}`, 0, -34, 70, 10, {
    color: "#8f1f1c",
    width: "expanded"
  });
  distressPaint(ctx, 184, 110, .05, new SeededRandom(`board${side}`), true);
}
const paintMarketWindow = index => (drawing, y, z) => {
  const linearGradient = drawing.createLinearGradient(0, 0, 0, z);
  linearGradient.addColorStop(0, "#c23420");
  linearGradient.addColorStop(1, "#8a1c18");
  drawing.fillStyle = linearGradient;
  drawing.fillRect(0, 0, y, z);
  drawing.fillStyle = "#e6cfa0";
  drawing.beginPath();
  drawing.arc(y / 2, z * .52, y * .36, 0, 7);
  drawing.fill();
  environmentPaintText(drawing, index, y / 2, z * .525, y * .5, y * .42, {
    color: "#9c241c",
    width: "semi-expanded"
  });
  drawing.fillStyle = "rgba(40,6,6,0.28)";
  for (const item of [.12, .38, .7, .93]) {
    drawing.fillRect(y * item, 0, y * .035, z);
  }
  drawing.fillStyle = "#e6cfa0";
  drawing.fillRect(0, z * .94, y, z * .018);
};
function paintSlowEgg(ctx, width, height) {
  ctx.fillStyle = "#23504e";
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.translate(width / 2, height * .43);
  ctx.fillStyle = "#2f6660";
  for (let index = 0; index < 24; index += 2) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, height, index / 24 * 6.2832, (index + 1) / 24 * 6.2832);
    ctx.fill();
  }
  ctx.scale(width * .0085, width * .0085);
  ctx.fillStyle = "#16302f";
  ctx.beginPath();
  ctx.ellipse(2, 5, 40, 47, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#bba67c";
  ctx.beginPath();
  ctx.ellipse(0, 0, 39, 46, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#cf7f26";
  ctx.beginPath();
  ctx.arc(0, 8, 20, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#e8a63e";
  ctx.beginPath();
  ctx.arc(-4, 3, 13, 0, 7);
  ctx.fill();
  ctx.restore();
  environmentPaintText(ctx, "THE SLOW EGG", width / 2, height * .09, width * .86, height * .075, {
    color: "#e2d2ae",
    width: "expanded"
  });
  environmentPaintText(ctx, "READY", width / 2, height * .79, width * .7, height * .08, {
    color: "#e8a63e",
    width: "expanded"
  });
  environmentPaintText(ctx, "WHEN IT IS READY", width / 2, height * .89, width * .82, height * .06, {
    color: "#e2d2ae",
    width: "expanded"
  });
  distressPaint(ctx, width, height, .22, new SeededRandom("egg wall"));
}
function paintCatPoster(ctx, width, height) {
  ctx.fillStyle = "#6a1f1e";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#c8862c";
  ctx.beginPath();
  ctx.arc(width * .5, height * .4, width * .42, 0, 7);
  ctx.fill();
  ctx.save();
  ctx.translate(width * .5, height * .47);
  ctx.scale(width / 130, width / 130);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.fillStyle = "#1c1420";
  ctx.fill(new Path2D("M-30 58C-46 40 -42 6 -26 -12C-34 -24 -34 -40 -30 -56L-15 -45C-6 -48 6 -48 15 -45L30 -56C34 -40 34 -24 26 -12C42 6 46 40 30 58Z"));
  ctx.strokeStyle = "#1c1420";
  ctx.lineWidth = 11;
  ctx.stroke(new Path2D("M28 50C58 50 62 20 48 6"));
  ctx.fillStyle = "#efc552";
  ctx.fill(new Path2D("M-20 -28C-16 -36 -9 -36 -5 -28C-9 -23 -16 -23 -20 -28ZM5 -28C9 -36 16 -36 20 -28C16 -23 9 -23 5 -28Z"));
  ctx.fillStyle = "#1c1420";
  ctx.fill(new Path2D("M-14 -34h3v12h-3ZM11 -34h3v12h-3Z"));
  ctx.strokeStyle = "#e2d2ae";
  ctx.lineWidth = 2;
  ctx.stroke(new Path2D("M0 -20V-16M-6 -12C-3 -10 -1 -12 0 -16C1 -12 3 -10 6 -12M-12 -18L-30 -22M-12 -15L-30 -13M12 -18L30 -22M12 -15L30 -13"));
  ctx.fillStyle = "#e2d2ae";
  ctx.fill(new Path2D("M-27 22H27C26 42 14 50 8 52L7 57H-7L-8 52C-14 50 -26 42 -27 22Z"));
  ctx.fillStyle = "#b8322a";
  ctx.fillRect(-26, 27, 52, 5);
  ctx.restore();
  environmentPaintText(ctx, "CAT UPSTAIRS", width / 2, height * .075, width * .86, height * .07, {
    color: "#e2d2ae",
    width: "expanded"
  });
  environmentPaintText(ctx, "FEEDS YOU", width / 2, height * .86, width * .66, height * .065, {
    color: "#efc552",
    width: "expanded"
  });
  environmentPaintText(ctx, "NOT THE OTHER WAY ROUND", width / 2, height * .94, width * .86, height * .04, {
    color: "#e2d2ae",
    width: "expanded"
  });
  distressPaint(ctx, width, height, .22, new SeededRandom("cat wall"));
}
const lanternTints = {
  red: new Color(.86, .022, .006),
  rose: new Color(.9, .075, .018),
  gold: new Color(.95, .33, .022),
  cream: new Color(.92, .58, .24),
  moon: new Color(.66, .47, .25)
};
const lanternVertexGLSL = `
  attribute float aPart; attribute float aIcon;
  varying vec3 vN, vW, vLife; varying vec4 vC; varying vec4 vS; varying float vI; ${lanternMotionGLSL}
  void main() {
    float R = aDim.x, H = aDim.y, p = aDim.z, k = pow( 1.0 - pow( 0.42, p ), 1.0 / p ), cap = R * 0.15;
    float len = R * 1.15, L = aAt.w + cap + H; vec3 l, n; float t = position.y;
    if ( aPart < 0.5 ) {
      float q = abs( t ) * k, rr = pow( max( 1.0 - pow( q, p ), 0.0 ), 1.0 / p ), dr = -sign( t ) * k * pow( q, p - 1.0 ) * pow( max( 1.0 - pow( q, p ), 1e-4 ), 1.0 / p - 1.0 );
      l = vec3( position.x * rr * R, t * H, position.z * rr * R ); n = normalize( vec3( position.x * H, -dr * R, position.z * H ) );
    } else if ( aPart < 1.5 ) { l = vec3( position.x * R * 0.45, sign( t ) * ( H + ( abs( t ) - 1.0 ) * cap ), position.z * R * 0.45 ); n = normal; }
    else if ( aPart < 2.5 ) { l = vec3( position.x * 0.008, mix( H + cap, L, t ), position.z * 0.008 ); n = normal; }
    else { l = vec3( position.x * R * 0.10, -H - cap - t * len, position.z * R * 0.10 ); n = normal; }
    float push, spin = aIcon >= 0.0 ? 0.35 * sin( uTime * 0.37 + aDim.w * 30.0 ) : aDim.w * 6.28 + 0.5 * sin( uTime * 0.31 + aDim.w * 50.0 );
    vec2 a = lnSwing( L, push ), sp = vec2( cos( spin ), sin( spin ) );
    l.xz = mat2( sp.x, -sp.y, sp.y, sp.x ) * l.xz; n.xz = mat2( sp.x, -sp.y, sp.y, sp.x ) * n.xz;
    if ( aPart > 2.5 ) a *= 1.0 + 0.5 * t;
    vW = aAt.xyz + lnTurn( l - vec3( 0.0, L, 0.0 ), a ); vN = lnTurn( n, a );
    vLife = lnLife( push ); vC = aCol; vS = vec4( t, atan( position.x, position.z ), aPart, H / R ); vI = aIcon;
    gl_Position = projectionMatrix * viewMatrix * vec4( vW, 1.0 );
  }`;
const lanternFragmentGLSL = `
  varying vec3 vN, vW, vLife; varying vec4 vC; varying vec4 vS; varying float vI;
  uniform sampler2D tIcon; uniform vec3 uFogC, uLightsColor; uniform vec2 uFogR; uniform float uTime, uOut; ${latticeNoiseGLSL}
  void main() {
    vec3 V = cameraPosition - vW; float dist = length( V ); V /= dist; vec3 n = normalize( vN ); float nv = clamp( dot( n, V ), 0.0, 1.0 ), t = vS.x; vec3 col;
    if ( vS.z < 0.5 ) {
      // Bamboo hoops under the paper, a glued seam now and then.
      float hoops = t * vS.w * 3.6, fw = fwidth( hoops ), rib = kPulse( hoops + 0.09, 0.18, fw ), near = 1.0 - smoothstep( 0.25, 0.75, fw );
      float seam = kLine( ( fract( vS.y * 0.9549 ) - 0.5 ), 0.05, fwidth( vS.y ) );
      // Where the eye looks through the paper at the flame it is hottest; toward the rim it sees more and more paper.
      float core = exp( -pow( abs( t + 0.16 ) * 1.75, 2.0 ) ) * nv * nv * nv;
      vec3 paper = vC.rgb, hot = paper * 2.1 + vec3( 0.62, 0.30, 0.055 );
      col = mix( paper * ( 0.12 + 0.68 * nv * nv ), hot, core ) * ( 1.0 - ( 0.42 * rib + 0.14 * seam ) * near );
      float ink = 0.0;
      if ( vI >= 0.0 ) { vec2 q = vec2( vS.y * 0.72, t * 0.78 * vS.w ); if ( abs( q.x ) < 0.5 && abs( q.y ) < 0.5 ) { vec2 c = vec2( mod( vI, 4.0 ), floor( vI / 4.0 ) ); ink = texture2D( tIcon, ( vec2( c.x, 3.0 - c.y ) + q + 0.5 ) / 4.0 ).r; } }
      col *= 1.0 - 0.86 * ink;
      vec3 lit = col * vLife.x;
      float d2 = exp( -( pow( t + 0.42, 2.0 ) * 11.0 + ( 1.0 - nv ) * 5.0 ) ), fl = 0.65 + 0.35 * kNoise( vec2( uTime * 5.0 + vC.r * 91.0, vW.x * 7.0 ) );
      lit += vec3( 1.0, 0.20, 0.035 ) * 0.62 * d2 * fl * vLife.z;
      lit += uLightsColor * vLife.y * ( 0.12 + 0.88 * nv * nv ) * ( 1.0 - 0.45 * rib * near ) * ( 1.0 - 0.7 * ink );
      // Wet paper keeps a cold line of sky along its top.
      col = lit + vec3( 0.020, 0.026, 0.055 ) * pow( 1.0 - nv, 2.0 ) * smoothstep( -0.2, 0.9, n.y ) * ( 1.0 - 0.8 * uOut );
    } else if ( vS.z < 1.5 ) col = vec3( 0.016, 0.010, 0.012 ) + vC.rgb * 0.05 * vLife.x * ( 1.0 - abs( n.y ) ) + ( n.y < -0.5 ? vec3( 1.2, 0.62, 0.2 ) * vLife.x : vec3( 0.0 ) );
    else if ( vS.z < 2.5 ) col = vec3( 0.012, 0.010, 0.014 );
    else col = ( vC.rgb * 0.30 * ( 1.0 - 0.6 * t ) * vLife.x + uLightsColor * 0.10 * vLife.y ) + vec3( 0.012, 0.006, 0.006 );
    col = mix( col, uFogC, smoothstep( uFogR.x, uFogR.y, dist ) * 0.62 * ( 1.0 - uOut * 0.8 ) );
    gl_FragColor = vec4( col, 1.0 );
  }`;
const lanternLightGLSL = `
  varying vec2 vQ; varying vec3 vC; ${lanternMotionGLSL} uniform vec3 uLightsColor;
  void main() {
    float R = aDim.x, L = aAt.w + R * 0.15 + aDim.y, push; vec2 a = lnSwing( L, push ); vec3 life = lnLife( push ), w = aAt.xyz + lnTurn( vec3( 0.0, -L, 0.0 ), a );
    vec4 v = viewMatrix * vec4( w, 1.0 ); float d = -v.z; v.z += R * 1.1;
    // Wet air carries the light further than the paper is wide.
    v.xy += position.xy * R * vec2( 3.0, 2.7 + 0.35 * aDim.y / R ); vQ = position.xy;
    vC = ( mix( aCol.rgb, vec3( 1.0, 0.42, 0.10 ), 0.32 ) * life.x + uLightsColor * life.y * 0.75 ) * smoothstep( 1.0, 4.0, d ) * mix( 1.0, 1.7, smoothstep( 24.0, 60.0, d ) );
    gl_Position = projectionMatrix * v;
  }`;
const lanternDropGLSL = `
  varying vec2 vQ; varying vec3 vC;
  void main() { float d = length( vQ ); if ( d >= 1.0 ) discard; float g = 1.0 - d; gl_FragColor = vec4( vC * ( 0.16 * g * g + 0.10 * g * g * g * g ), 1.0 ); }`;
const lanternGlowFragmentGLSL = `
  varying vec2 vQ; varying vec3 vC;
  void main() { gl_FragColor = vec4( vC * ( 1.0 - abs( vQ.x ) ) * ( 1.0 - vQ.y * vQ.y ), 1.0 ); }`;
function lanternGeometry(detail) {
  const items = [];
  const items2 = [];
  const items3 = [];
  const items4 = [];
  const [value, value2] = detail === 0 ? [12, 6] : detail === 1 ? [9, 4] : [6, 3];
  const apply = (value5, value6, value7, value8, value9, value10, value11) => {
    items.push(value5, value6, value7);
    items2.push(value8, value9, value10);
    items3.push(value11);
    return items3.length - 1;
  };
  const apply2 = (values2, y, z) => {
    const length2 = items3.length;
    for (const item of values2) {
      for (let index3 = 0; index3 <= y; index3++) {
        const value5 = index3 / y * Math.PI * 2 - Math.PI;
        apply(Math.sin(value5), item, Math.cos(value5), Math.sin(value5), 0, Math.cos(value5), z);
      }
    }
    for (let index4 = 0; index4 < values2.length - 1; index4++) {
      for (let index5 = 0; index5 < y; index5++) {
        const value6 = length2 + index5 + index4 * (y + 1);
        items4.push(value6, value6 + 1, value6 + y + 2, value6, value6 + y + 2, value6 + y + 1);
      }
    }
  };
  const apply3 = (x, y, z) => {
    const value5 = Math.sign(x);
    const value6 = apply(0, x, 0, 0, value5, 0, z);
    for (let index3 = 0; index3 <= y; index3++) {
      const value7 = index3 / y * Math.PI * 2;
      apply(Math.sin(value7), x, Math.cos(value7), 0, value5, 0, z);
    }
    for (let index4 = 0; index4 < y; index4++) {
      if (value5 > 0) {
        items4.push(value6, value6 + 1 + index4, value6 + 2 + index4);
      } else {
        items4.push(value6, value6 + 2 + index4, value6 + 1 + index4);
      }
    }
  };
  apply2(Array.from({
    length: value2 + 1
  }, (first, second) => Math.sin((second / value2 - .5) * Math.PI)), value, 0);
  if (detail < 2) {
    const value3 = detail ? 5 : 8;
    apply2([1, 2], value3, 1);
    apply2([-2, -1], value3, 1);
    apply3(-2, value3, 1);
    if (!detail) {
      apply3(2, value3, 1);
    }
    apply2([0, 1], 3, 2);
  }
  if (detail === 0) {
    const length = items3.length;
    const values = [0, .2, .36, 1];
    const items5 = [.12, .12, .95, .75];
    values.forEach((item, index3) => {
      for (let index4 = 0; index4 <= 3; index4++) {
        const value5 = index4 / 3 * Math.PI * 2;
        apply(Math.sin(value5) * items5[index3], item, Math.cos(value5) * items5[index3], Math.sin(value5), 0, Math.cos(value5), 3);
      }
    });
    for (let index = 0; index < values.length - 1; index++) {
      for (let index2 = 0; index2 < 3; index2++) {
        const value4 = length + index2 + index * 4;
        items4.push(value4, value4 + 5, value4 + 1, value4, value4 + 4, value4 + 5);
      }
    }
  }
  const bufferGeometry = new BufferGeometry();
  bufferGeometry.setAttribute("position", new Float32BufferAttribute(items, 3));
  bufferGeometry.setAttribute("normal", new Float32BufferAttribute(items2, 3));
  bufferGeometry.setAttribute("aPart", new Float32BufferAttribute(items3, 1));
  bufferGeometry.setIndex(items4);
  return bufferGeometry;
}
// Keep the droplet mesh eligible for drawing while any shock is strictly less than 3.2 seconds old, reading the timestamp from the third vector component.
const activeRipple = ripple => sharedSceneUniforms.uTime.value - ripple.z < 3.2;
// Batch lanterns by detail level, keep the last three shocks, ramp darkness up in 1.5 s or down in 1.1 s and exponentially decay the stronger of the current and incoming flashes.
class LanternStrings {
  constructor(court, colors) {
    this.c = court;
    this.uni = {
      uTime: sharedSceneUniforms.uTime,
      uHype: sharedSceneUniforms.uHype,
      uBeat: sharedSceneUniforms.uBeat,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uOut: {
        value: 0
      },
      uFlash: {
        value: 0
      },
      uShock: {
        value: this.shock
      },
      uHeart: {
        value: new Vector2(...colors)
      },
      uFogC: {
        value: newColor(court.look.fog.color)
      },
      uFogR: {
        value: new Vector2(court.look.fog.near, court.look.fog.far)
      },
      tIcon: {
        value: null
      }
    };
  }
  rows = [[], [], []];
  shock = [0, 1, 2].map(() => new Vector4(0, 0, -100, 0));
  next = 0;
  drops = null;
  uni;
  count = 0;
  hang(at, options = {}) {
    const radius = options.r ?? .24;
    const worldPosition = this.c.b.world(at);
    const paperColor = lanternTints[options.paper ?? "red"];
    const rng = this.c.rng;
    const brightness = rng.range(.86, 1.14);
    this.rows[options.lod ?? 0].push(worldPosition[0], worldPosition[1], worldPosition[2], options.drop ?? .12, radius, radius * (options.tall ?? .86), options.shape ?? 2.2, rng.next(), paperColor.r * brightness, paperColor.g * brightness, paperColor.b * brightness, options.dead ? .03 : 1, options.icon ? foodIcons.indexOf(options.icon) : -1);
    this.count++;
  }
  rope(from, to, options) {
    const {
      c: court
    } = this;
    const spanLength = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const cablePoints = hangingCurve(from, to, options.sag ?? spanLength * .07, Math.max(6, Math.round(spanLength / 1.1)));
    if (options.rope !== false) {
      court.std("metal").tube(cablePoints, .011, {
        color: options.rope ?? "#1c1219",
        sides: 3,
        cap: false,
        seg: 9
      });
    }
    const slotCount = Math.max(1, Math.round(spanLength / options.gap));
    const [minDrop, maxDrop] = options.drop ?? [.06, .2];
    for (let index = 0; index < slotCount; index++) {
      const value = (index + .5 + court.rng.range(-.16, .16)) / slotCount * (cablePoints.length - 1);
      const minValue = Math.min(cablePoints.length - 2, Math.floor(value));
      const value2 = value - minValue;
      const items = [cablePoints[minValue][0] + (cablePoints[minValue + 1][0] - cablePoints[minValue][0]) * value2, cablePoints[minValue][1] + (cablePoints[minValue + 1][1] - cablePoints[minValue][1]) * value2, cablePoints[minValue][2] + (cablePoints[minValue + 1][2] - cablePoints[minValue][2]) * value2];
      if (options.skip?.(items) || court.rng.chance(.04)) {
        continue;
      }
      const value3 = court.rng.next();
      this.hang(items, {
        lod: options.lod,
        r: options.r[0] + (options.r[1] - options.r[0]) * value3 * value3,
        drop: court.rng.range(minDrop, maxDrop),
        paper: options.papers[(index * 5 + this.count % 3) % options.papers.length],
        tall: (options.tall ?? .86) * court.rng.range(.92, 1.1),
        shape: options.shape ?? (court.rng.chance(.2) ? 4.4 : 2.2),
        icon: options.icons && index % options.icons === 1 ? court.rng.pick(foodIcons) : undefined,
        dead: court.rng.chance(.012) && value3 < .5
      });
    }
  }
  finish() {
    const {
      c: court,
      uni: uniforms
    } = this;
    const atlasSize = 512;
    const iconCanvas = document.createElement("canvas");
    iconCanvas.width = iconCanvas.height = atlasSize;
    const iconContext = iconCanvas.getContext("2d");
    iconContext.fillStyle = "#000";
    iconContext.fillRect(0, 0, atlasSize, atlasSize);
    foodIcons.forEach((item3, index3) => drawMarketIcon(iconContext, item3, (index3 % 4 + .5) * (atlasSize / 4), (Math.floor(index3 / 4) + .5) * (atlasSize / 4), atlasSize * .2, "#ffffff", "#000000"));
    const iconTexture = court.own(new CanvasTexture(iconCanvas));
    iconTexture.anisotropy = 4;
    uniforms.tIcon.value = iconTexture;
    const lowDetail = court.quality.detail === 0;
    const lanternMaterial = new ShaderMaterial({
      name: "lanterns",
      vertexShader: lanternVertexGLSL,
      fragmentShader: lanternFragmentGLSL,
      uniforms
    });
    const addInstances = (values, value, value2, renderOrder, name) => {
      const ratio = values.length / 13;
      if (!ratio) {
        return;
      }
      const instancedBufferGeometry = new InstancedBufferGeometry();
      for (const [item3, item4] of Object.entries(value.attributes)) {
        instancedBufferGeometry.setAttribute(item3, item4);
      }
      instancedBufferGeometry.setIndex(value.index);
      const instancedInterleavedBuffer = new InstancedInterleavedBuffer(new Float32Array(values), 13);
      instancedBufferGeometry.setAttribute("aAt", new InterleavedBufferAttribute(instancedInterleavedBuffer, 4, 0));
      instancedBufferGeometry.setAttribute("aDim", new InterleavedBufferAttribute(instancedInterleavedBuffer, 4, 4));
      instancedBufferGeometry.setAttribute("aCol", new InterleavedBufferAttribute(instancedInterleavedBuffer, 4, 8));
      instancedBufferGeometry.setAttribute("aIcon", new InterleavedBufferAttribute(instancedInterleavedBuffer, 1, 12));
      instancedBufferGeometry.instanceCount = ratio;
      const mesh = new Mesh(instancedBufferGeometry, value2);
      mesh.name = name;
      mesh.renderOrder = renderOrder;
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      court.add(mesh);
    };
    this.rows.forEach((item3, index3) => addInstances(item3, lanternGeometry(lowDetail ? Math.min(2, index3 + 1) : index3), lanternMaterial, 0, `lanterns:${index3}`));
    const billboardQuad = new BufferGeometry();
    billboardQuad.setAttribute("position", new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    billboardQuad.setIndex([0, 1, 2, 0, 2, 3]);
    const dropInstances = [];
    for (const row of this.rows) {
      for (let index = 0; index < row.length; index += 13) {
        if (row[index + 2] > -18 && Math.abs(row[index]) < 26) {
          for (let index2 = 0; index2 < 1 + 2 * court.quality.density; index2++) {
            dropInstances.push(row[index] + court.rng.gauss() * row[index + 4] * .5, row[index + 1] - row[index + 3] - row[index + 5] * 2, row[index + 2] + court.rng.gauss() * row[index + 4] * .5, court.rng.next(), row[index + 8] * .6, row[index + 9] * .6, row[index + 10] * .6);
          }
        }
      }
    }
    const dropGeometry = new InstancedBufferGeometry();
    for (const [item, item2] of Object.entries(billboardQuad.attributes)) {
      dropGeometry.setAttribute(item, item2);
    }
    dropGeometry.setIndex(billboardQuad.index);
    const dropBuffer = new InstancedInterleavedBuffer(new Float32Array(dropInstances), 7);
    dropGeometry.setAttribute("aAt", new InterleavedBufferAttribute(dropBuffer, 4, 0));
    dropGeometry.setAttribute("aCol", new InterleavedBufferAttribute(dropBuffer, 3, 4));
    dropGeometry.instanceCount = dropInstances.length / 7;
    this.drops = new Mesh(dropGeometry, new ShaderMaterial({
      name: "lantern drops",
      vertexShader: lanternGlowVertexGLSL,
      fragmentShader: lanternGlowFragmentGLSL,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending
    }));
    this.drops.name = "lanterns:drops";
    this.drops.frustumCulled = false;
    this.drops.renderOrder = 12;
    this.drops.visible = false;
    court.add(this.drops);
    addInstances(this.rows.flat(), billboardQuad, new ShaderMaterial({
      name: "lantern glow",
      vertexShader: lanternLightGLSL,
      fragmentShader: lanternDropGLSL,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending
    }), 11, "lanterns:glow");
  }
  hit(x, z, strength) {
    this.shock[this.next].set(x, z, sharedSceneUniforms.uTime.value, strength);
    this.next = (this.next + 1) % 3;
  }
  update(dt, darkness) {
    const darknessUniform = this.uni.uOut;
    const darknessDelta = darkness - darknessUniform.value;
    darknessUniform.value += Math.max(-dt / 1.1, Math.min(dt / 1.5, darknessDelta));
    this.uni.uFlash.value *= Math.exp(-dt * 2.2);
    if (this.drops) {
      this.drops.visible = this.shock.some(activeRipple);
    }
  }
  flash(amount) {
    this.uni.uFlash.value = Math.max(this.uni.uFlash.value, amount);
  }
}
const roomColors = ["#3a1a16", "#5a2a1e", "#22303a", "#4a3a1e", "#2a3a2c", "#6a2420"];
const stockColors = ["#c8402c", "#e0a23a", "#3f7a78", "#ead9b4", "#7a8a3a", "#a8566a"];
function drawSilhouette(ctx, x, y, scale, color, path) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.fill(new Path2D("M-30 100C-32 40 -26 18 -8 12H8C26 18 32 40 30 100Z"));
  ctx.fillStyle = path ? "#1c1012" : "#a8704a";
  ctx.beginPath();
  ctx.ellipse(0, -8, 13, 16, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#1c1012";
  ctx.beginPath();
  ctx.ellipse(0, path ? -9 : -14, 14, path ? 16 : 11, 0, 0, 7);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,232,190,0.75)";
  ctx.lineWidth = 2.4;
  ctx.stroke(new Path2D("M-26 34C-24 24 -18 17 -9 14M26 34C24 24 18 17 9 14M-10 -20C-6 -26 6 -26 10 -20"));
  ctx.restore();
}
function paintRoom(seed) {
  return (drawing, y, z) => {
    const seededRandom = new SeededRandom(`room${seed}`);
    const linearGradient = drawing.createLinearGradient(0, 0, 0, z);
    linearGradient.addColorStop(0, "#fbe6c0");
    linearGradient.addColorStop(.5, "#bb8458");
    linearGradient.addColorStop(1, "#3a2019");
    drawing.fillStyle = linearGradient;
    drawing.fillRect(0, 0, y, z);
    const value = seed % 2 ? [.18, .5, .82] : [.3, .72];
    for (const item of value) {
      const radialGradient = drawing.createRadialGradient(item * y, z * .16, 0, item * y, z * .16, z * .8);
      radialGradient.addColorStop(0, "rgba(255,248,222,1)");
      radialGradient.addColorStop(.28, "rgba(255,230,176,0.5)");
      radialGradient.addColorStop(1, "rgba(255,214,150,0)");
      drawing.fillStyle = radialGradient;
      drawing.fillRect(0, 0, y, z);
    }
    const apply = (x, y2, z2, w) => {
      for (let index4 = y * .03; index4 < y * .94;) {
        const value6 = seededRandom.range(8, 19);
        const value7 = z * seededRandom.range(y2, z2);
        if (seededRandom.chance(.88)) {
          drawing.fillStyle = cssColor(seededRandom.pick(seededRandom.chance(.5) ? roomColors : stockColors), .88);
          if (seededRandom.chance(w)) {
            drawing.beginPath();
            drawing.roundRect(index4, x * z - value7, value6, value7, value6 * .34);
            drawing.fill();
            drawing.fillStyle = cssColor("#2a1410", .9);
            drawing.fillRect(index4 + value6 * .2, x * z - value7 - 2.2, value6 * .6, 4);
            drawing.fillStyle = "rgba(255,240,205,0.5)";
            drawing.fillRect(index4 + value6 * .18, x * z - value7 * .8, value6 * .13, value7 * .5);
          } else {
            drawing.fillRect(index4, x * z - value7, value6, value7);
          }
        }
        index4 += value6 + seededRandom.range(1.5, 5);
      }
      drawing.fillStyle = "#341711";
      drawing.fillRect(y * .012, x * z, y * .976, z * .017);
    };
    if (seed === 0) {
      apply(.36, .06, .13, .9);
      apply(.53, .06, .12, .8);
      apply(.7, .06, .12, .3);
      drawSilhouette(drawing, y * .36, z * .5, 1.12, "#5a2420", false);
    } else if (seed === 1) {
      apply(.33, .07, .14, 1);
      for (let index = 0; index < 5; index++) {
        const value2 = y * (.1 + index * .2);
        drawing.fillStyle = index % 2 ? "#c8402c" : "#ead9b4";
        drawing.fillRect(value2 - 17, z * .37, 34, z * .17);
        drawMarketIcon(drawing, foodIcons[index * 3 % 16], value2, z * .455, z * .12, index % 2 ? "#ffe2a8" : "#5a1a14", index % 2 ? "#c8402c" : "#ead9b4");
      }
      for (const [item2, item3, item4] of [[.17, 1, "#2c3a52"], [.31, .94, "#6a2a24"], [.6, 1.04, "#3a4a34"], [.86, .98, "#5a3a52"]]) {
        drawSilhouette(drawing, y * item2, z * .62, item3, item4, true);
      }
    } else if (seed === 2) {
      for (let index2 = y * .02; index2 < y * .96; index2 += 13) {
        const value3 = z * seededRandom.range(.2, .32);
        drawing.fillStyle = cssColor(blendColors(seededRandom.pick(seededRandom.chance(.6) ? stockColors : roomColors), "#d8a070", .15), .95);
        drawing.beginPath();
        drawing.roundRect(index2, value3, 11.4, z * .78 - value3, 5);
        drawing.fill();
        drawing.fillStyle = "rgba(255,240,210,0.28)";
        drawing.fillRect(index2 + 2.5, value3 + 5, 2, z * .7 - value3);
      }
      drawing.fillStyle = "#341711";
      drawing.fillRect(0, z * .77, y, z * .03);
      drawSilhouette(drawing, y * .66, z * .5, 1.14, "#26405a", false);
    } else {
      apply(.34, .05, .11, .6);
      for (let index3 = 0; index3 < 13; index3++) {
        const value4 = y * (.05 + index3 * .075);
        const value5 = z * seededRandom.range(.1, .2);
        drawing.strokeStyle = "#4a2018";
        drawing.lineWidth = 1.4;
        drawing.beginPath();
        drawing.moveTo(value4, z * .36);
        drawing.lineTo(value4, z * .4);
        drawing.stroke();
        drawing.fillStyle = seededRandom.pick(["#a8321f", "#c8742a", "#7a2a1c", "#d8b070"]);
        drawing.beginPath();
        drawing.roundRect(value4 - 5, z * .4, 10, value5, 5);
        drawing.fill();
      }
      drawSilhouette(drawing, y * .24, z * .52, 1.1, "#e2d4b8", false);
      drawSilhouette(drawing, y * .76, z * .55, 1.06, "#7a2a24", false);
      const radialGradient2 = drawing.createRadialGradient(y * .5, z * .62, 0, y * .5, z * .62, z * .4);
      radialGradient2.addColorStop(0, "rgba(255,244,222,0.75)");
      radialGradient2.addColorStop(1, "rgba(255,236,206,0)");
      drawing.fillStyle = radialGradient2;
      drawing.fillRect(0, 0, y, z);
    }
    for (const item5 of value) {
      drawing.fillStyle = "#2a120e";
      drawing.fillRect(item5 * y - .8, 0, 1.6, z * .1);
      drawing.fill(new Path2D(`M${item5 * y - 14} ${z * .155}C${item5 * y - 10} ${z * .1} ${item5 * y + 10} ${z * .1} ${item5 * y + 14} ${z * .155}Z`));
      drawing.fillStyle = "#fffaf0";
      drawing.beginPath();
      drawing.arc(item5 * y, z * .165, 6.5, 0, 7);
      drawing.fill();
    }
    drawing.fillStyle = "rgba(30,10,8,0.55)";
    drawing.fillRect(0, z * .86, y, z * .14);
  };
}
function paintMerchandise(seed) {
  return (drawing, y, z) => {
    const seededRandom = new SeededRandom(`goods${seed}`);
    const values = [["#d8562a", 5.4], ["#e8b43a", 5], ["#7aa040", 4.4], ["#c8322a", 4.6], ["#e8dcc0", 5.2], ["#6a3a6a", 5], ["#d88a3a", 6], ["#4a7a3a", 6.4]];
    const value = 8;
    for (let index = 0; index < value; index++) {
      const value2 = index / value * y;
      const ratio = y / value;
      const [value3, value4] = values[(index * 3 + seed * 5) % values.length];
      drawing.fillStyle = "#6a4028";
      drawing.fillRect(value2, 0, ratio, z);
      drawing.fillStyle = cssColor(blendColors(value3, "#1c0c0c", .72));
      drawing.fillRect(value2 + 3, 3, ratio - 6, z - 9);
      for (let index2 = 6; index2 < z - 7; index2 += value4 * 1.45) {
        for (let index3 = value2 + 3 + value4; index3 < value2 + ratio - value4; index3 += value4 * 1.75) {
          const value5 = index3 + seededRandom.gauss() * 1.1 + index2 / value4 % 2 * value4 * .4;
          const value6 = index2 + seededRandom.gauss();
          drawing.fillStyle = cssColor(blendColors(value3, "#2a0e0c", seededRandom.range(.05, .4)));
          drawing.beginPath();
          drawing.arc(value5, value6, value4, 0, 7);
          drawing.fill();
          drawing.fillStyle = cssColor(blendColors(value3, "#fff0d0", .45), .75);
          drawing.beginPath();
          drawing.arc(value5 - value4 * .25, value6 - value4 * .35, value4 * .34, 0, 7);
          drawing.fill();
        }
      }
      if (index % 2 === seed % 2) {
        drawing.fillStyle = "#efe0b8";
        drawing.fillRect(value2 + ratio * .3, z * .12, ratio * .42, z * .26);
        environmentPaintText(drawing, `${1 + seededRandom.int(4)}.-`, value2 + ratio * .51, z * .25, ratio * .36, z * .2, {
          font: "tag",
          color: "#8a1c14"
        });
      }
    }
    drawing.fillStyle = "#8a5a38";
    drawing.fillRect(0, z - 6, y, 6);
  };
}
const marketAtlases = new WeakMap();
function getMarketAtlas(court) {
  let result = marketAtlases.get(court);
  if (!result) {
    result = {
      rooms: [0, 1, 2, 3].map(item => allocateSign(court, {
        size: [4.6, 2.6],
        kind: "light",
        ppm: 86,
        draw: paintRoom(item)
      })),
      goods: [0, 1, 2].map(item => allocateSign(court, {
        size: [4.6, .62],
        kind: "board",
        ppm: 100,
        draw: paintMerchandise(item)
      }))
    };
    marketAtlases.set(court, result);
  }
  return result;
}
function drawWindowSign(text, icon, detail, bg, fg) {
  return (drawing, y, z) => {
    drawing.fillStyle = bg;
    drawing.fillRect(0, 0, y, z);
    drawing.strokeStyle = fg;
    drawing.lineWidth = y * .018;
    drawing.strokeRect(y * .05, y * .05, y * .9, z - y * .1);
    environmentPaintText(drawing, text, y / 2, y * .26, y * .78, y * .2, {
      color: fg,
      width: "expanded"
    });
    environmentPaintText(drawing, icon, y / 2, z - y * .26, y * .78, y * .2, {
      color: fg,
      width: "expanded"
    });
    const value = y * .44;
    const ratio = (z - y * .88) / detail.length;
    const minValue = Math.min(ratio * .88, y * .74);
    detail.forEach((item, index) => {
      const value2 = value + ratio * (index + .5);
      drawing.fillStyle = fg;
      drawing.beginPath();
      drawing.arc(y / 2, value2, minValue / 2, 0, 7);
      drawing.fill();
      drawMarketIcon(drawing, item, y / 2, value2, minValue * .66, bg, fg);
    });
  };
}
const marketBoneCount = 92;
const jointMatrix = new Euler();
const jointRotation = new Matrix4();
class MarketRig {
  constructor(court) {
    this.c = court;
    const options = {
      uRig: {
        value: this.m
      }
    };
    this.layer = court.b.layer("rig", () => modifyShader(court.surface({
      roughness: .75,
      paint: .25,
      wet: .1
    }), "rig", material => {
      Object.assign(material.uniforms, options);
      material.vertexShader = material.vertexShader.replace(...appendChunk("common", `attribute float aSway; uniform mat4 uRig[ ${marketBoneCount} ]; flat varying float vEye;`)).replace(...appendChunk("beginnormal_vertex", "mat4 rigM = uRig[ int( aSway + 0.1 ) ]; objectNormal = mat3( rigM ) * objectNormal; vEye = step( 0.25, fract( aSway ) );")).replace(...appendChunk("begin_vertex", "transformed = ( rigM * vec4( transformed, 1.0 ) ).xyz;"));
      material.fragmentShader = material.fragmentShader.replace(...appendChunk("common", "flat varying float vEye;")).replace(...prependChunk("opaque_fragment", "outgoingLight += vEye * vec3( 0.75, 0.95, 0.25 ) * mix( 0.5, 2.4, uLightsOut );"));
    }), {
      sway: true,
      cast: false,
      occlude: false,
      seg: 9
    });
  }
  m = Array.from({
    length: marketBoneCount
  }, () => new Matrix4());
  pivot = [];
  yaw = [];
  layer;
  bone(at, yaw = 0) {
    const value = this.c.b.world(at);
    this.pivot.push(new Vector3(value[0], value[1], value[2]));
    this.yaw.push(yaw);
    if (this.pivot.length > marketBoneCount) {
      throw new Error("lantern/rig: too many bones");
    }
    return this.pivot.length - 1;
  }
  pose(index, x, y, z, yaw = 0, pitch = 0, roll = 0, parent = -1) {
    const rotation = this.m[index];
    const point = this.pivot[index];
    const value = this.yaw[index];
    rotation.makeRotationFromEuler(jointMatrix.set(x, y, z, "YXZ"));
    if (value) {
      rotation.premultiply(jointRotation.makeRotationY(value)).multiply(jointRotation.makeRotationY(-value));
    }
    const elements = rotation.elements;
    const value2 = point.x;
    const value3 = point.y;
    const value4 = point.z;
    const cosine = Math.cos(value);
    const sine = Math.sin(value);
    elements[12] = value2 - (elements[0] * value2 + elements[4] * value3 + elements[8] * value4) + yaw * cosine + roll * sine;
    elements[13] = value3 - (elements[1] * value2 + elements[5] * value3 + elements[9] * value4) + pitch;
    elements[14] = value4 - (elements[2] * value2 + elements[6] * value3 + elements[10] * value4) + roll * cosine - yaw * sine;
    if (parent >= 0) {
      rotation.premultiply(this.m[parent]);
    }
  }
  at(index) {
    return this.pivot[index];
  }
}
function addVendor(court, rig, options, yaw = 0) {
  const layer = rig.layer;
  const value = options.h ?? 1;
  const value2 = rig.bone([0, .95 * value, 0], yaw);
  const value3 = 1.42 * value;
  const value4 = rig.bone([-.21, value3, .02], yaw);
  const left = rig.bone([.21, value3, .02], yaw);
  const color = newColor(options.skin);
  const options2 = {
    sway: value2
  };
  layer.lathe([[.17, .72 * value], [.185, .95 * value], [.2, 1.2 * value], [.19, 1.38 * value], [.1, 1.47 * value], [.055, 1.5 * value]], {
    ...options2,
    color: options.shirt,
    sides: 10,
    squash: .68
  });
  layer.patch([-.15, .72 * value, .128], [.15, .72 * value, .128], [.1, 1.34 * value, .142], [-.1, 1.34 * value, .142], {
    ...options2,
    color: options.apron,
    nu: 1,
    nv: 2
  });
  layer.pipe([0, 1.44 * value, 0], [0, 1.58 * value, .01], .05, {
    ...options2,
    color: scaleColor(color, .85),
    sides: 7,
    cap: false
  });
  court.b.group({
    at: [0, 1.67 * value, .015]
  }, () => {
    layer.sphere(.115, {
      ...options2,
      color,
      sides: 10,
      scale: [.9, 1.12, 1]
    });
    layer.sphere(.022, {
      ...options2,
      at: [0, -.01, .115],
      color: scaleColor(color, .9),
      sides: 5
    });
    for (const item of [-.04, .04]) {
      layer.sphere(.013, {
        ...options2,
        at: [item, .022, .102],
        color: "#120c0c",
        sides: 5
      });
    }
    layer.box(.05, .012, .01, {
      ...options2,
      at: [0, -.055, .103],
      color: scaleColor(color, .45)
    });
    const color2 = options.hair ?? "#17100f";
    if (options.hat !== "bald") {
      layer.sphere(.121, {
        ...options2,
        at: [0, .022, -.014],
        color: color2,
        sides: 10,
        scale: [.95, 1.06, .98]
      });
    }
    if (options.hat === "band") {
      layer.torus(.108, .02, {
        ...options2,
        at: [0, .055, 0],
        rot: [.12, 0, 0],
        color: options.hatColor,
        sides: 12,
        tube: 5
      });
    }
    if (options.hat === "cap") {
      layer.sphere(.124, {
        ...options2,
        at: [0, .045, -.006],
        color: options.hatColor,
        sides: 10,
        scale: [.96, .92, 1]
      });
      layer.box(.15, .014, .1, {
        ...options2,
        at: [0, .055, .14],
        rot: [.2, 0, 0],
        color: options.hatColor,
        bevel: .006
      });
    }
    if (options.hat === "bun") {
      layer.sphere(.06, {
        ...options2,
        at: [0, .15, -.03],
        color: color2,
        sides: 8
      });
    }
    if (options.hat === "paper") {
      layer.lathe([[.112, .03], [.12, .13], [.1, .17], [.02, .175]], {
        ...options2,
        color: options.hatColor,
        sides: 10
      });
    }
  });
  const apply = (x, sway, at) => {
    const options4 = {
      sway
    };
    const items2 = [x * .29, 1.17 * value, .1];
    layer.tube(smoothPath([[x * .2, value3, 0], [x * .27, 1.3 * value, .03], items2], 4), value5 => .06 - value5 * .012, {
      ...options4,
      color: options.shirt,
      sides: 6
    });
    layer.tube([items2, at], value5 => .042 - value5 * .01, {
      ...options4,
      color,
      sides: 6
    });
    layer.sphere(.043, {
      ...options4,
      at,
      color,
      sides: 6
    });
  };
  const items = [-.17, 1.2 * value, .42];
  apply(-1, value4, items);
  apply(1, left, [.17, 1.16 * value, .4]);
  const options3 = {
    sway: value4
  };
  if (options.job === "ladle" || options.job === "wok") {
    layer.pipe(items, [-.05, 1.08 * value, .78], .01, {
      ...options3,
      color: "#9aa0a8",
      sides: 5
    });
    layer.sphere(.055, {
      ...options3,
      at: [-.04, 1.07 * value, .82],
      color: "#9aa0a8",
      sides: 7,
      scale: [1, .6, 1]
    });
  } else {
    if (options.job === "chop") {
      layer.box(.012, .09, .2, {
        ...options3,
        at: [items[0], items[1] - .03, items[2] + .13],
        color: "#aeb4bc"
      });
    } else {
      if (options.job === "fan") {
        layer.pipe(items, [items[0], items[1] + .02, items[2] + .14], .009, {
          ...options3,
          color: "#a8763f",
          sides: 5
        });
        layer.cyl(.13, .13, .008, {
          ...options3,
          at: [items[0], items[1] + .04, items[2] + .26],
          rot: [.2, 0, 0],
          color: "#d8b070",
          sides: 10
        });
      }
    }
  }
  return {
    body: value2,
    right: value4,
    left,
    job: options.job,
    phase: court.rng.next() * 6.28,
    hot: 0,
    up: 0
  };
}
// Reduce the cook’s excitement by 0.45 per second and blend from the usual work motion into a raised-arm cheer while the remaining level exceeds 0.12.
function updateVendor(rig, vendor, time, dt) {
  vendor.hot = Math.max(0, vendor.hot - dt * .45);
  const phase = vendor.phase;
  const bodyTurn = Math.sin(time * .31 + phase) * .5 + Math.sin(time * .13 + phase * 2.7) * .35;
  const bodyLean = .05 + .03 * Math.sin(time * .9 + phase);
  rig.pose(vendor.body, bodyLean, bodyTurn * .5, Math.sin(time * 1.1 + phase) * .02, Math.sin(time * .37 + phase) * .12, vendor.hot * .06 * Math.abs(Math.sin(time * 8)));
  const workCycle = Math.sin(time * (vendor.job === "chop" ? 11 : vendor.job === "fan" ? 9 : 3.1) + phase);
  let rightPitch = 0;
  let rightYaw = 0;
  let rightRoll = 0;
  if (vendor.job === "chop") {
    rightPitch = -.12 + .2 * Math.max(0, workCycle);
  } else {
    if (vendor.job === "fan") {
      rightPitch = .1 * workCycle;
      rightYaw = .35 * workCycle;
    } else {
      if (vendor.job === "wave") {
        rightPitch = -2.1;
        rightRoll = -.2 + .35 * Math.sin(time * 5);
      } else {
        rightPitch = .07 * Math.cos(time * 3.1 + phase);
        rightYaw = .26 * workCycle;
      }
    }
  }
  const wokLift = vendor.job === "wok" ? Math.max(0, Math.sin(time * 2.3 + phase)) ** 3 : 0;
  vendor.up += ((vendor.hot > .12 ? 1 : 0) - vendor.up) * (1 - Math.exp(-dt * 13));
  const cheerWeight = vendor.up;
  const workWeight = 1 - cheerWeight;
  rig.pose(vendor.right, rightPitch * workWeight + cheerWeight * (-1.9 + .25 * Math.sin(time * 9)), rightYaw * workWeight, rightRoll * workWeight - .25 * cheerWeight, 0, 0, 0, vendor.body);
  rig.pose(vendor.left, (-.35 * wokLift + .04 * Math.sin(time * 1.7 + phase)) * workWeight + cheerWeight * (-1.9 + .25 * Math.cos(time * 9)), .08 * Math.sin(time * .8 + phase) * workWeight, .25 * cheerWeight, 0, 0, 0, vendor.body);
}
function addCat(court, rig, options) {
  const layer = rig.layer;
  const sway = rig.bone([0, 0, 0], options.yaw);
  const value = rig.bone([0, options.lie ? .2 : .36, options.lie ? .17 : .06], options.yaw);
  const value2 = rig.bone([0, .05, -.15], options.yaw);
  const color = newColor(options.color);
  const color2 = options.belly ?? scaleColor(color, 1.5);
  const options2 = {
    sway
  };
  if (options.lie) {
    layer.sphere(.13, {
      ...options2,
      at: [0, .1, -.02],
      color,
      sides: 9,
      scale: [.95, .75, 1.75]
    });
    for (const item of [-.07, .07]) {
      layer.sphere(.045, {
        ...options2,
        at: [item, .035, .2],
        color: color2,
        sides: 6,
        scale: [.8, .7, 1.5]
      });
    }
  } else {
    layer.lathe([[.12, 0], [.135, .06], [.12, .17], [.085, .28], [.06, .36]], {
      ...options2,
      color,
      sides: 10
    });
    layer.sphere(.075, {
      ...options2,
      at: [0, .2, .062],
      color: color2,
      sides: 7,
      scale: [.8, 1.5, .6]
    });
    for (const item2 of [-.045, .045]) {
      layer.pipe([item2, .22, .09], [item2, .015, .12], .026, {
        ...options2,
        color,
        sides: 6
      });
    }
  }
  const options3 = {
    sway: value
  };
  court.b.group({
    at: [0, options.lie ? .22 : .42, options.lie ? .21 : .075]
  }, () => {
    layer.sphere(.088, {
      ...options3,
      color,
      sides: 9,
      scale: [1.08, .92, .95]
    });
    layer.sphere(.035, {
      ...options3,
      at: [0, -.022, .075],
      color: color2,
      sides: 6,
      scale: [1.2, .8, .8]
    });
    for (const item3 of [-1, 1]) {
      layer.cyl(.036, .002, .075, {
        ...options3,
        at: [item3 * .052, .055, 0],
        rot: [0, 0, -item3 * .18],
        color,
        sides: 4,
        cap: "none"
      });
      layer.sphere(.0145, {
        sway: value + .5,
        at: [item3 * .036, .012, .078],
        color: "#b8d84a",
        sides: 6
      });
    }
  });
  layer.tube(smoothPath(options.lie ? [[.02, .06, -.2], [.16, .04, -.24], [.2, .03, -.08], [.17, .04, .05]] : [[0, .04, -.12], [.05, .03, -.24], [.16, .05, -.25], [.2, .2, -.2], [.16, .3, -.18]], 8), value3 => .026 - value3 * .008, {
    sway: value2,
    color,
    sides: 6
  });
  return {
    head: value,
    tail: value2,
    hop: 0,
    phase: court.rng.next() * 9,
    yaw: options.yaw ?? 0,
    ry: 0,
    rx: 0
  };
}
function updateCat(rig, cat, time, dt, ball) {
  const point = rig.at(cat.head);
  const dx = ball.x - point.x;
  const dz = ball.z - point.z;
  let result = Math.atan2(dx, dz) - cat.yaw;
  result = Math.max(-1.25, Math.min(1.25, Math.atan2(Math.sin(result), Math.cos(result))));
  const maxValue = Math.max(-.5, Math.min(.75, Math.atan2(point.y - ball.y, Math.hypot(dx, dz)) * 1.3));
  const value = Math.abs(result - cat.ry);
  const value2 = 1 - Math.exp(-dt * (value > .16 ? 9 : 1.2));
  cat.ry += (result - cat.ry) * value2;
  cat.rx += (maxValue - cat.rx) * value2;
  cat.hop = Math.max(0, cat.hop - dt * 2.2);
  const value3 = cat.hop > 0 ? Math.sin(cat.hop * Math.PI) * .34 : 0;
  rig.pose(cat.head - 1, 0, 0, 0, 0, value3);
  rig.pose(cat.head, cat.rx, cat.ry, Math.sin(time * .7 + cat.phase) * .06, 0, 0, 0, cat.head - 1);
  rig.pose(cat.tail, 0, Math.sin(time * 1.3 + cat.phase) * .3 + Math.sin(time * 3.7 + cat.phase) * .1 * (value > .1 ? 2 : 1), 0, 0, 0, 0, cat.head - 1);
}
const bambooColor = "#c89a5c";
const cookwareSteel = "#a9afb8";
function addSteamers(court, at, width, count, options = {}) {
  const value = court.std("matte");
  const [at2, at3, at4] = at;
  const value2 = width * .46;
  for (let index = 0; index < count; index++) {
    const top = varyColor(bambooColor, court.rng, .008, .04, .03);
    value.cyl(width, width, value2 * .92, {
      at: [at2 + court.rng.gauss() * .008, at3 + index * value2, at4],
      color: scaleColor(top, .8),
      top,
      sides: 14,
      cap: "none"
    });
    value.cyl(width * 1.035, width * 1.035, value2 * .24, {
      at: [at2, at3 + index * value2 + value2 * .7, at4],
      color: scaleColor(top, 1.15),
      sides: 14,
      cap: "top"
    });
  }
  const value3 = at3 + count * value2;
  if (options.lid !== false) {
    value.lathe([[width * 1.04, 0], [width * 1.02, .05], [width * .72, width * .3], [width * .2, width * .42], [.01, width * .43]], {
      at: [at2, value3, at4],
      color: scaleColor(bambooColor, .85),
      top: scaleColor(bambooColor, 1.1),
      sides: 14
    });
    value.torus(width * .16, width * .05, {
      at: [at2, value3 + width * .45, at4],
      rot: [Math.PI / 2, 0, 0],
      color: scaleColor(bambooColor, .6),
      sides: 8,
      tube: 4
    });
  } else {
    for (let index2 = 0; index2 < 6; index2++) {
      const value4 = index2 * 1.047;
      const value5 = index2 ? width * .55 : 0;
      court.std("satin").sphere(width * .28, {
        at: [at2 + Math.sin(value4) * value5, value3 + .01, at4 + Math.cos(value4) * value5],
        color: "#efe2c8",
        sides: 6,
        scale: [1, .7, 1]
      });
    }
  }
  if (options.steam !== 0) {
    addSteam(court, {
      at: [at2, value3 + .1, at4],
      color: blendColors("#ffd9b0", "#ffffff", .35).multiplyScalar(.42),
      count: 9,
      velocity: [.1, .75, .12],
      size: [width * .8, width * 4.4],
      life: 3.4,
      alpha: (options.steam ?? 1) * .36
    });
  }
}
function addPot(court, at, radius, height, options = {}) {
  const color = options.color ?? cookwareSteel;
  court.std("metal").lathe([[radius * .96, 0], [radius, .02], [radius, height], [radius * 1.05, height + .012], [radius * 1.05, height + .03], [radius * .95, height + .03], [radius * .94, height - .05]], {
    at,
    color,
    sides: 16,
    foot: .4
  });
  for (const item of [-1, 1]) {
    court.std("metal").torus(.05, .011, {
      at: [at[0] + item * (radius + .02), at[1] + height * .8, at[2]],
      rot: [Math.PI / 2, 0, 0],
      color: scaleColor(color, .7),
      sides: 8,
      tube: 4
    });
  }
  court.std("gloss").disc(radius * .95, {
    at: [at[0], at[1] + height - .045, at[2]],
    color: options.soup ?? "#9c5a22",
    sides: 16
  });
  if (options.steam !== 0) {
    addSteam(court, {
      at: [at[0], at[1] + height, at[2]],
      color: blendColors("#ffcf98", "#ffffff", .3).multiplyScalar(.42),
      count: 10,
      velocity: [.08, .8, .1],
      size: [radius * .8, radius * 4.4],
      life: 3.6,
      alpha: (options.steam ?? 1) * .36
    });
  }
}
const stackBowls = (court, at, count, color) => {
  for (let index = 0; index < count; index++) {
    court.std("satin").lathe([[.038, 0], [.09, .062]], {
      at: [at[0] + court.rng.gauss() * .004, at[1] + index * .03, at[2]],
      color: index % 2 ? color : scaleColor(color, .8),
      sides: 9
    });
  }
};
const arrangeBottles = (court, at, width, count, colors) => {
  const value = court.std("gloss");
  for (let index = 0; index < count; index++) {
    const ratio = (index + .5 + court.rng.range(-.2, .2)) / count;
    const value2 = court.rng.range(.16, .26);
    const at2 = [at[0] + (width[0] - at[0]) * ratio, at[1] + (width[1] - at[1]) * ratio, at[2] + (width[2] - at[2]) * ratio];
    const color = court.rng.pick(colors);
    value.lathe([[.032, 0], [.034, value2 * .62], [.013, value2 * .8], [.012, value2]], {
      at: at2,
      color,
      sides: 6
    });
    value.disc(.014, {
      at: [at2[0], at2[1] + value2, at2[2]],
      color: "#e9dfc8",
      sides: 5
    });
  }
};
const hangGoods = (court, left, right, y, z, count, colors) => {
  for (let index = 0; index < count; index++) {
    const value = left + (index + .5) / count * (right - left);
    const color = colors[index % colors.length];
    const value2 = 5 + court.rng.int(3);
    for (let index2 = 0; index2 < value2; index2++) {
      court.std("satin").sphere(.034 * court.rng.range(.8, 1.2), {
        at: [value + court.rng.gauss() * .016, y - .06 - index2 * .055, z + court.rng.gauss() * .016],
        color: varyColor(color, court.rng, .01, .05, .05),
        sides: 5,
        scale: [.8, 1.3, .8]
      });
    }
  }
};
// Arrange food, cookware and heat effects on the 1.05 m counter by stall type, using the fallback for umbrellas and keys and omitting hanging goods at plain stalls.
function buildCounter(court, stall, width, detail) {
  const matte = court.std("matte");
  const satin = court.std("satin");
  const glow = court.std("glow");
  const counterHeight = 1.05;
  const usableHalfWidth = width / 2 - .2;
  const buildCharcoalGrill = (first, second) => {
    court.std("metal").box(second - first, .16, .36, {
      at: [(first + second) / 2, counterHeight + .08, -.34],
      color: "#33343b",
      bevel: .012
    });
    for (let index19 = 0, index20 = Math.round((second - first) / .13); index19 < index20; index19++) {
      for (const item5 of [-.42, -.27]) {
        glow.sphere(.05, {
          at: [first + (index19 + .5) / index20 * (second - first), counterHeight + .145, item5],
          color: blendColors("#ff3a0c", "#ffb050", court.rng.next() * .6).multiplyScalar(court.rng.range(.7, 2.2)),
          sides: 5,
          scale: [1, .5, 1],
          fx: "twinkle",
          survives: 2
        });
      }
    }
    addHalo(court, [(first + second) / 2, counterHeight + .25, -.25], .9, "#ff5a1c", .3, {
      fx: "twinkle",
      survives: .9,
      core: .2
    });
    addHalo(court, [(first + second) / 2, counterHeight + .65, -.95], 1.5, "#ff5414", .1, {
      fx: "twinkle",
      survives: 7,
      core: 0
    });
    court.lamps.push({
      at: court.b.world([(first + second) / 2, counterHeight + .5, -.1]),
      color: "#ff6a2a",
      power: 2.6,
      range: 4,
      bounce: 0
    });
  };
  if (stall === "noodle") {
    addPot(court, [-usableHalfWidth + .42, counterHeight, -.36], .27, .4, {
      soup: "#b0672a"
    });
    addPot(court, [-usableHalfWidth + 1.06, counterHeight, -.36], .24, .34, {
      soup: "#c8923a"
    });
    for (let index = 0; index < 3; index++) {
      court.std("metal").cyl(.05, .065, .1, {
        at: [-usableHalfWidth + .92 + index * .14, counterHeight + .34, -.3 - index % 2 * .12],
        color: "#c9ced6",
        sides: 8,
        cap: "none"
      });
    }
    for (let index2 = 0; index2 < 5; index2++) {
      stackBowls(court, [usableHalfWidth - .14 - index2 * .2, counterHeight, -.12], 3 + court.rng.int(3), index2 % 2 ? "#d9cdb4" : "#b8382c");
    }
    court.std("metal").lathe([[.03, .12], [.2, .17], [.3, .29], [.31, .3]], {
      at: [usableHalfWidth - .76, counterHeight, -.46],
      color: "#2a2b33",
      sides: 16
    });
    court.std("metal").cyl(.17, .2, .12, {
      at: [usableHalfWidth - .76, counterHeight, -.46],
      color: "#3a3c46",
      sides: 12
    });
    for (let index3 = 0; index3 < 12; index3++) {
      glow.sphere(.022, {
        at: [usableHalfWidth - .76 + Math.sin(index3 * .524) * .19, counterHeight + .125, -.46 + Math.cos(index3 * .524) * .19],
        color: newColor("#5a9aff").multiplyScalar(2.4),
        sides: 5,
        scale: [.8, 1.5, .8],
        fx: "twinkle",
        survives: 1
      });
    }
    addSparks(court, {
      at: [usableHalfWidth - .76, counterHeight + .24, -.46],
      count: 9,
      size: [.16, .05],
      velocity: [0, .7, 0],
      life: .55,
      alpha: .7
    });
    for (let index4 = 0; index4 < 7; index4++) {
      satin.torus(.05, .027, {
        at: [-.18 + index4 % 4 * .13, counterHeight + .03, -.36 - (index4 > 3 ? .13 : 0)],
        color: "#e0c078",
        sides: 8,
        tube: 4
      });
    }
  } else if (stall === "steamer") {
    addSteamers(court, [-usableHalfWidth + .34, counterHeight, -.36], .29, 5);
    addSteamers(court, [-usableHalfWidth + 1, counterHeight, -.4], .29, 7, {
      steam: 1.2
    });
    addSteamers(court, [-usableHalfWidth + 1.62, counterHeight, -.34], .26, 3, {
      lid: false,
      steam: .7
    });
    if (!detail) {
      addSteamers(court, [usableHalfWidth - .34, counterHeight, -.38], .29, 6);
    }
  } else if (stall === "grill") {
    buildCharcoalGrill(-usableHalfWidth + .05, usableHalfWidth - .75);
    for (let index5 = 0, index6 = Math.round((width - 1.2) / .105); index5 < index6; index5++) {
      const value = -usableHalfWidth + .14 + index5 * .105;
      satin.pipe([value, counterHeight + .2, -.02], [value, counterHeight + .19, -.58], .005, {
        color: "#c8a468",
        sides: 3,
        cap: false
      });
      for (let index7 = 0; index7 < 4; index7++) {
        satin.sphere(.03, {
          at: [value, counterHeight + .205, -.2 - index7 * .075],
          color: varyColor(court.rng.pick(["#a8482a", "#c8752f", "#7a3a22", "#8a9a3a"]), court.rng),
          sides: 5
        });
      }
    }
    addSmoke(court, {
      at: [-.3, counterHeight + .25, -.35],
      color: newColor("#a86a4a").multiplyScalar(.5),
      count: 14,
      velocity: [.25, .9, .05],
      size: [.2, 1.1],
      life: 4,
      alpha: .16
    });
    arrangeBottles(court, [usableHalfWidth - .6, counterHeight, -.16], [usableHalfWidth, counterHeight, -.16], 5, ["#8a1f16", "#c8842a", "#3a2014"]);
  } else if (stall === "egg") {
    for (let index8 = 0; index8 < 2; index8++) {
      for (let index9 = 0; index9 < 6; index9++) {
        for (let index10 = 0; index10 < 3; index10++) {
          satin.sphere(.034, {
            at: [-usableHalfWidth + .2 + index9 * .085, counterHeight + .05 + index8 * .02, -.16 - index10 * .085 - index8 * .28],
            color: index8 ? "#d8b088" : "#efe4d0",
            sides: 6,
            scale: [1, 1.25, 1]
          });
        }
      }
    }
    court.std("metal").lathe([[.12, 0], [.24, .05], [.26, .055]], {
      at: [.35, counterHeight + .1, -.36],
      color: "#23242a",
      sides: 16
    });
    court.std("metal").cyl(.17, .17, .1, {
      at: [.35, counterHeight, -.36],
      color: "#4a4c54",
      sides: 12
    });
    satin.cyl(.13, .13, .012, {
      at: [.35, counterHeight + .125, -.36],
      color: "#efe8d8",
      sides: 11
    });
    satin.sphere(.05, {
      at: [.36, counterHeight + .135, -.35],
      color: "#ffa82a",
      sides: 8,
      scale: [1, .55, 1]
    });
    addSparks(court, {
      at: [.35, counterHeight + .03, -.32],
      count: 8,
      size: [.1, .03],
      velocity: [0, .35, .04],
      life: .5,
      alpha: .5
    });
    addSteam(court, {
      at: [.35, counterHeight + .2, -.36],
      color: newColor("#ffd9b0").multiplyScalar(.36),
      count: 8,
      size: [.12, .8],
      life: 3,
      alpha: .2
    });
    addPot(court, [usableHalfWidth - .4, counterHeight, -.38], .23, .26, {
      soup: "#5a2a14",
      steam: .8,
      color: "#7a2a22"
    });
  } else if (stall === "corn") {
    buildCharcoalGrill(-usableHalfWidth + .1, usableHalfWidth - .5);
    for (let index11 = 0; index11 < 9; index11++) {
      const value2 = -usableHalfWidth + .26 + index11 * ((width - 1.2) / 9);
      satin.lathe([[.012, -.12], [.036, -.09], [.04, .02], [.028, .1], [.008, .13]], {
        at: [value2, counterHeight + .21, -.34],
        rot: [Math.PI / 2, court.rng.gauss() * .15, 0],
        color: varyColor("#f2b63a", court.rng, .01, .05, .04),
        sides: 8
      });
    }
    for (let index12 = 0; index12 < 12; index12++) {
      satin.lathe([[.01, -.12], [.04, -.06], [.034, .08], [.006, .15]], {
        at: [usableHalfWidth - .2 + court.rng.range(-.13, .13), counterHeight + .05 + index12 % 3 * .07, -.35 + court.rng.range(-.2, .2)],
        rot: [Math.PI / 2, court.rng.range(-.6, .6), 0],
        color: varyColor("#8a9a3a", court.rng),
        sides: 6
      });
    }
    addSmoke(court, {
      at: [0, counterHeight + .25, -.35],
      color: newColor("#a87a4a").multiplyScalar(.45),
      count: 10,
      size: [.16, 1],
      life: 3.8,
      alpha: .13
    });
  } else if (stall === "tea") {
    for (let index13 = 0; index13 < 3; index13++) {
      const value3 = -usableHalfWidth + .42 + index13 * .72;
      const color = ["#b8783a", "#8a2a22", "#c9a24a"][index13];
      court.std("metal").cyl(.15, .13, .08, {
        at: [value3, counterHeight, -.36],
        color: "#2a2b31",
        sides: 10
      });
      addSparks(court, {
        at: [value3, counterHeight + .05, -.36],
        count: 6,
        size: [.1, .03],
        velocity: [0, .25, 0],
        life: .4,
        alpha: .45
      });
      court.std("gloss").lathe([[.13, .1], [.2, .15], [.21, .24], [.13, .34], [.06, .37]], {
        at: [value3, counterHeight, -.36],
        color,
        sides: 14
      });
      court.std("gloss").sphere(.026, {
        at: [value3, counterHeight + .39, -.36],
        color: "#1b1518",
        sides: 7
      });
      court.std("gloss").tube(smoothPath([[value3 + .17, counterHeight + .18, -.36], [value3 + .27, counterHeight + .24, -.34], [value3 + .32, counterHeight + .36, -.33]], 6), value8 => .032 - value8 * .017, {
        color,
        sides: 7
      });
      court.std("metal").tube(smoothPath([[value3 - .12, counterHeight + .33, -.36], [value3 - .12, counterHeight + .52, -.36], [value3 + .12, counterHeight + .52, -.36], [value3 + .12, counterHeight + .33, -.36]], 10), .01, {
        color: "#d0a860",
        sides: 5
      });
      addSteam(court, {
        at: [value3 + .33, counterHeight + .4, -.33],
        color: newColor("#ffe0b8").multiplyScalar(.4),
        count: 8,
        velocity: [.3, .55, .05],
        size: [.05, .6],
        life: 2.2,
        alpha: .26
      });
    }
    for (let index14 = 0; index14 < 10; index14++) {
      satin.lathe([[.03, 0], [.044, .09]], {
        at: [-usableHalfWidth + .2 + index14 * ((width - .8) / 10), counterHeight, -.09],
        color: index14 % 3 ? "#e4d6b8" : "#b8382c",
        sides: 8
      });
    }
  } else if (stall === "ice") {
    ["#ff5a7a", "#ffb93a", "#7fe06a", "#5ad0e8", "#d88aff", "#ff7a3a"].forEach((item5, index19) => {
      const value8 = -usableHalfWidth + .24 + index19 * .27;
      glow.cyl(.075, .075, .26, {
        at: [value8, counterHeight + .03, -.24],
        color: scaleColor(item5, .42),
        top: scaleColor(item5, .9),
        sides: 10,
        survives: .12
      });
      court.std("metal").cyl(.08, .08, .04, {
        at: [value8, counterHeight + .29, -.24],
        color: "#c9ced6",
        sides: 10
      });
      court.std("metal").cyl(.082, .082, .03, {
        at: [value8, counterHeight, -.24],
        color: "#c9ced6",
        sides: 10
      });
    });
    satin.box(.5, .62, .42, {
      at: [usableHalfWidth - .35, counterHeight + .31, -.38],
      color: "#d8e4e4",
      bevel: .05
    });
    court.std("metal").torus(.15, .016, {
      at: [usableHalfWidth - .06, counterHeight + .4, -.38],
      rot: [0, 0, Math.PI / 2],
      color: "#c9ced6",
      sides: 14,
      tube: 5
    });
    satin.sphere(.13, {
      at: [usableHalfWidth - .35, counterHeight + .13, -.1],
      color: "#eef8f8",
      sides: 8,
      scale: [1, .8, 1]
    });
    addSteam(court, {
      at: [usableHalfWidth - .35, counterHeight + .1, -.05],
      color: newColor("#9fe8e0").multiplyScalar(.3),
      count: 7,
      velocity: [.02, -.1, .22],
      size: [.12, .5],
      life: 2.6,
      alpha: .2
    });
  } else if (stall === "bun") {
    const value4 = -usableHalfWidth + .1;
    const value5 = usableHalfWidth - .7;
    court.std("metal").box(value5 - value4, .05, .5, {
      at: [(value4 + value5) / 2, counterHeight + .025, -.34],
      color: "#b98a3c",
      bevel: .01
    });
    court.std("metal").box(value5 - value4, .05, .5, {
      at: [(value4 + value5) / 2, counterHeight + .74, -.34],
      color: "#b98a3c",
      bevel: .01
    });
    glow.box(value5 - value4 - .1, .02, .05, {
      at: [(value4 + value5) / 2, counterHeight + .7, -.2],
      color: "#ffd9a0",
      survives: .04
    });
    court.lamps.push({
      at: court.b.world([(value4 + value5) / 2, counterHeight + .62, -.05]),
      color: "#ffc27a",
      power: 1.4,
      range: 2.2,
      bounce: 0
    });
    for (const item of [.06, .38]) {
      if (item > .1) {
        satin.box(value5 - value4, .012, .44, {
          at: [(value4 + value5) / 2, counterHeight + item, -.34],
          color: "#c8ccd2"
        });
      }
      for (let index15 = 0, index16 = Math.round((value5 - value4) / .155); index15 < index16; index15++) {
        for (const item2 of [-.2, -.36]) {
          satin.sphere(.07, {
            at: [value4 + .08 + index15 * .155, counterHeight + item + .05, item2],
            color: varyColor(item > .1 ? "#e8b470" : "#f0e2c8", court.rng, .006, .04, .03),
            sides: 7,
            scale: [1, .72, 1]
          });
        }
      }
    }
    for (const item3 of [value4, value5]) {
      for (const item4 of [-.1, -.58]) {
        court.std("metal").box(.025, .7, .025, {
          at: [item3, counterHeight + .38, item4],
          color: "#b98a3c"
        });
      }
    }
    addSteamers(court, [usableHalfWidth - .34, counterHeight, -.38], .27, 4);
  } else {
    for (let index17 = 0; index17 < 9; index17++) {
      const value6 = -usableHalfWidth + .2 + index17 * .27;
      const color2 = court.rng.pick(["#c8322a", "#e8b13a", "#2f6f7a", "#e6dcc6", "#6a3a7a", "#1f2a4a"]);
      satin.lathe([[.004, 0], [.034, .1], [.045, .5], [.02, .62]], {
        at: [value6, .4, .14],
        rot: [.12, 0, court.rng.gauss() * .06],
        color: color2,
        sides: 7
      });
      satin.pipe([value6, .98, .21], [value6, 1.16, .23], .009, {
        color: "#3a2a20",
        sides: 5
      });
    }
    const value7 = allocateSign(court, {
      size: [1.6, .7],
      draw: paintMenu([["key", "2.-"], ["key", "3.50"], ["umbrella", "6.-"]], "#e8d8b0", "#3a1a1c", "keys")
    });
    value7.layer.plane(1.6, .7, {
      at: [.3, counterHeight + .5, -.3],
      rot: [-.12, 0, 0],
      rect: value7.rect
    });
    for (let index18 = 0; index18 < 26; index18++) {
      court.std("metal").box(.018, .07, .004, {
        at: [-usableHalfWidth + .12 + index18 % 13 * .07, counterHeight + .55 - Math.floor(index18 / 13) * .13, -.16],
        rot: [0, court.rng.range(-.5, .5), 0],
        color: court.rng.pick(["#d8b050", "#b9bec4", "#c8843a"])
      });
    }
  }
  if (!detail && stall !== "keys") {
    hangGoods(court, usableHalfWidth - .95, usableHalfWidth - .1, 2.72, -.05, 4, stall === "corn" ? ["#b8862a"] : ["#8a1c14", "#a89c84", "#8a1c14", "#9a5a1c"]);
    matte.box(.3, .02, .2, {
      at: [usableHalfWidth - .28, counterHeight + .01, -.16],
      color: "#8a5a33"
    });
  }
}
// Build the counter, roof, lamps, illuminated sign and wares in stall coordinates, reverse the menu on the right and return the cooks rigged with the stall yaw.
function buildFoodStall(court, strings, options) {
  const width = options.w ?? 3.2;
  const woodColor = options.wood ?? "#5a3423";
  const yaw = options.ry ?? 0;
  const cooks = [];
  const wood = court.std("wood");
  const matte = court.std("matte");
  const satin = court.std("satin");
  const glow = court.std("glow");
  court.b.group({
    at: options.at,
    ry: options.ry
  }, () => {
    const ratio = width / 2;
    for (const item of [-ratio + .05, ratio - .05]) {
      for (const item2 of [.02, -2.2]) {
        wood.box(.09, item2 > 0 ? 3 : 3.35, .09, {
          at: [item, item2 > 0 ? 1.5 : 1.675, item2],
          color: scaleColor(woodColor, .8),
          bevel: .01,
          foot: .4
        });
      }
    }
    matte.box(width - .1, .34, 1.35, {
      at: [0, .17, -1.45],
      color: "#241a1c",
      skip: "-y"
    });
    wood.box(width, .98, .06, {
      at: [0, .49, -.03],
      color: woodColor,
      foot: .5,
      bevel: .01
    });
    for (const item3 of [-ratio + .03, ratio - .03]) {
      wood.box(.06, .98, .7, {
        at: [item3, .49, -.35],
        color: woodColor,
        foot: .5
      });
    }
    satin.box(width + .12, .055, .84, {
      at: [0, 1.02, -.33],
      color: blendColors(woodColor, "#c8b08a", .35),
      bevel: .012,
      seg: .8
    });
    const value = court.std("cloth");
    const rounded = Math.round(width / .32);
    for (let index = 0; index < rounded; index++) {
      const value2 = -ratio + .04 + index / rounded * (width - .08);
      const value3 = value2 + (width - .08) / rounded;
      value.patch([value2, .3, .05], [value3, .3, .05], [value3, .97, .025], [value2, .97, .025], {
        color: scaleColor(options.colors[index % 2], .62),
        foot: .4,
        nu: 1,
        nv: 2
      });
    }
    addLightStrip(court, [[-ratio - .04, .985, .095], [ratio + .04, .985, .095]], {
      color: options.light,
      r: .011,
      intensity: 1.1,
      survives: .85,
      team: 1
    });
    if (options.tiles) {
      patternLayer(court, {
        kind: "tile",
        size: [.17, .17],
        gap: .012,
        gapColor: "#1c1a22",
        bump: .6
      }, {
        roughness: .24
      }).box(width - .1, 2.9, .05, {
        at: [0, 1.6, -2.22],
        color: options.tiles,
        seg: .9
      });
    } else {
      wood.box(width - .1, 2.9, .05, {
        at: [0, 1.6, -2.22],
        color: blendColors(woodColor, "#8a5a3a", .4),
        seg: .9
      });
    }
    for (const item4 of [1.72, 2.2]) {
      satin.box(width - .24, .03, .26, {
        at: [0, item4, -2.06],
        color: blendColors(woodColor, "#d8b080", .3)
      });
      if (item4 < 2) {
        arrangeBottles(court, [-ratio + .2, item4 + .015, -2.04], [ratio - .2, item4 + .015, -2.04], options.plain ? 7 : 13, ["#8a1f16", "#c8842a", "#3a5a2a", "#e6d8b8", "#6a2a1a", "#2f5a6a"]);
      } else {
        for (let index2 = 0, index3 = Math.round(width / .3); index2 < index3; index2++) {
          stackBowls(court, [-ratio + .28 + index2 * .3, item4 + .015, -2.04], 2 + court.rng.int(4), court.rng.pick(["#e0d4bc", "#b8382c", "#2f5a6a", "#d8a04a"]));
        }
      }
    }
    const value4 = options.plain ? 2 : 3;
    for (let index4 = 0; index4 < value4; index4++) {
      const value5 = ((index4 + .5) / value4 - .5) * (width - .5);
      court.std("metal").pipe([value5, 2.6, -.42], [value5, 2.98, -.42], .005, {
        color: "#15121a",
        sides: 3,
        cap: false
      });
      glow.sphere(.052, {
        at: [value5, 2.54, -.42],
        color: blendColors(options.light, "#ffffff", .35).multiplyScalar(4.2),
        sides: 8,
        survives: .03
      });
      addHalo(court, [value5, 2.54, -.38], .42, options.light, .42, {
        survives: .03
      });
    }
    court.lamps.push({
      at: court.b.world([0, 2.5, -.75]),
      color: options.light,
      power: (options.power ?? 7) * 1.08,
      range: 5.6,
      bounce: 0
    });
    court.lamps.push({
      at: court.b.world([0, 2.35, .5]),
      color: options.light,
      power: (options.power ?? 7) * .75,
      range: 7.5,
      dir: stallDirection(court, [0, -.32, 1]),
      angle: 80,
      bounce: 0
    });
    const value6 = .72;
    const value7 = -2.45;
    if (options.roof === "tile") {
      buildStallRoof(court, {
        at: [0, 3.02, value6],
        w: width + .44,
        run: value6 - value7,
        rise: .86,
        color: options.colors[0]
      });
    } else {
      const value8 = options.roof === "stripe" ? Math.round(width / .36) : 1;
      const value9 = options.roof === "tarp" ? .16 : .03;
      for (let index5 = 0; index5 < value8; index5++) {
        const value10 = -ratio - .16 + index5 / value8 * (width + .32);
        const value11 = value10 + (width + .32) / value8;
        const color = options.colors[index5 % 2];
        const value12 = options.roof === "tarp" ? 8 : 1;
        const value13 = 6;
        const apply = (first, second) => {
          const value24 = value10 + (value11 - value10) * first;
          const ratio3 = (value24 + ratio) / width;
          return [value24, 2.98 + .52 * second - value9 * 4 * second * (1 - second) - (options.roof === "tarp" ? .12 * Math.sin(Math.max(0, Math.min(1, ratio3)) * Math.PI) : 0), value6 + (value7 - value6) * second];
        };
        value.begin({
          color
        }, 2.9, 3.6);
        const vertexCount = value.vertexCount;
        for (let index6 = 0; index6 <= value13; index6++) {
          for (let index7 = 0; index7 <= value12; index7++) {
            const value14 = apply(index7 / value12, index6 / value13);
            value.v(value14[0], value14[1], value14[2], 0, 1, .18);
          }
        }
        for (let index8 = 0; index8 < value13; index8++) {
          for (let index9 = 0; index9 < value12; index9++) {
            const value15 = vertexCount + index9 + index8 * (value12 + 1);
            value.quad(value15, value15 + 1, value15 + value12 + 2, value15 + value12 + 1);
          }
        }
        const value16 = options.roof === "tarp" ? 9 : 1;
        for (let index10 = 0; index10 < value16; index10++) {
          const value17 = value10 + index10 / value16 * (value11 - value10);
          const value18 = value17 + (value11 - value10) / value16;
          const value19 = apply((index10 + .5) / value16, 0)[1];
          let result = value.v(value17, value19, value6, 0, 0, 1);
          const value20 = value.v((value17 + value18) / 2, value19, value6, 0, 0, 1);
          for (let index11 = 0; index11 <= 4; index11++) {
            const ratio2 = index11 / 4;
            const value21 = value.v(value17 + (value18 - value17) * ratio2, value19 - .16 - Math.sin(ratio2 * Math.PI) * .07, value6 + .01, 0, 0, 1, 0, 0, .9);
            value.tri(value20, result, value21);
            result = value21;
          }
          value.tri(value20, result, value.v(value18, value19, value6, 0, 0, 1));
        }
        value.end();
      }
      for (const item5 of [-ratio - .1, ratio + .1]) {
        wood.beam([item5, 2.95, value6 - .02], [item5, 3.47, value7 + .05], .05, .06, {
          color: scaleColor(woodColor, .7)
        });
      }
      wood.beam([-ratio - .16, 2.95, value6 - .03], [ratio + .16, 2.95, value6 - .03], .05, .05, {
        color: scaleColor(woodColor, .7)
      });
    }
    const value22 = .62;
    const minValue = Math.min(width - .1, 3.1);
    court.b.group({
      at: [0, options.roof === "tile" ? 3.62 : 3.4, value6 + .02],
      rot: [.06, 0, 0]
    }, () => {
      addSign(court, {
        size: [minValue, value22],
        kind: "light",
        depth: .15,
        edge: "#241318",
        intensity: 1,
        draw: drawStallBoard(options.sign),
        ppm: options.plain ? 120 : 190,
        survives: .05,
        fx: court.rng.chance(.2) ? "flicker" : undefined
      });
      addHalo(court, [0, 0, .1], 1.5, options.sign.bg, .12, {
        core: 0
      });
      for (const item7 of [-minValue / 2 + .25, minValue / 2 - .25]) {
        court.std("metal").box(.035, .5, .035, {
          at: [item7, -.45, -.06],
          color: "#1c1620"
        });
      }
    });
    if (!options.plain) {
      court.lamps.push({
        at: court.b.world([0, 3.45, value6 + .9]),
        color: options.sign.bg,
        power: 1.5,
        range: 4.5,
        bounce: 0
      });
    }
    if (options.menu) {
      for (const item6 of options.plain ? [-1] : [-1, 1]) {
        const value23 = item6 < 0 ? options.menu : [...options.menu].reverse();
        addSign(court, {
          at: [item6 * (ratio - .34), 2.5, .06],
          size: [.5, .66],
          kind: "light",
          intensity: .42,
          survives: .12,
          draw: paintMenu(value23, item6 < 0 ? "#ffd890" : "#d8301c", item6 < 0 ? "#4a1410" : "#ffd890", `${options.sign.text}${item6}`)
        });
      }
    }
    buildCounter(court, options.food, width, !!options.plain);
    for (let index12 = 0; index12 < (options.stools ?? 0); index12++) {
      addStool(court, {
        at: [((index12 + .5) / options.stools - .5) * (width - .3), 0, .62],
        color: index12 % 2 ? "#c23a2a" : "#d8a23a",
        h: .45
      });
    }
    for (const cook of options.cooks) {
      court.b.group({
        at: [cook.x, .34, -1.05]
      }, () => cooks.push(addVendor(court, strings, cook, yaw)));
    }
  });
  return cooks;
}
const stallDirection = (court, vector) => {
  const value = court.b.world([0, 0, 0]);
  const value2 = court.b.world(vector);
  return [value2[0] - value[0], value2[1] - value[1], value2[2] - value[2]];
};
function buildStallRoof(court, options) {
  const value = court.b.layer("tiles", () => court.surface({
    roughness: .34,
    paint: .35,
    wet: .55,
    metalness: .05
  }), {
    cast: true,
    seg: 1.4
  });
  const maxValue = Math.max(2, Math.round(options.w / (options.pitch ?? .24)));
  const distance = Math.hypot(options.run, options.rise);
  const angle = Math.atan2(options.rise, options.run);
  court.b.group({
    at: options.at,
    ry: options.ry
  }, () => {
    court.b.group({
      rot: [angle, 0, 0]
    }, () => {
      const color = scaleColor(options.color, .55);
      value.box(options.w, .05, distance, {
        at: [0, -.02, -distance / 2],
        color,
        skip: "-y",
        seg: 1.2
      });
      const ratio = options.w / maxValue;
      for (let index = 0; index < maxValue; index++) {
        const value2 = -options.w / 2 + (index + .5) * ratio;
        const color2 = varyColor(options.color, court.rng, .012, .05, .035);
        const maxValue2 = Math.max(1, Math.round(distance / .72));
        const value3 = ratio * .36;
        value.begin({
          color: color2
        });
        const value4 = 5;
        for (let index2 = 0; index2 < maxValue2; index2++) {
          const value5 = -(index2 / maxValue2) * distance;
          const value6 = -((index2 + 1) / maxValue2) * distance;
          const vertexCount = value.vertexCount;
          for (const [item, item2] of [[value5, 1.12], [value6, .94]]) {
            for (let index3 = 0; index3 <= value4; index3++) {
              const value7 = index3 / value4 * Math.PI - Math.PI / 2;
              value.v(value2 + Math.sin(value7) * value3 * item2, Math.cos(value7) * value3 * item2, item, Math.sin(value7), Math.cos(value7), .08, 0, 0, .8 + .3 * ((index2 * 7 + index * 3) % 5) / 4);
            }
          }
          for (let index4 = 0; index4 < value4; index4++) {
            value.quad(vertexCount + index4, vertexCount + index4 + 1, vertexCount + value4 + 2 + index4, vertexCount + value4 + 1 + index4);
          }
          if (!index2) {
            const value8 = value.v(value2, 0, 0, 0, 0, 1, 0, 0, 1.3);
            for (let index5 = 0; index5 < value4; index5++) {
              const value9 = index5 / value4 * Math.PI - Math.PI / 2;
              const value10 = (index5 + 1) / value4 * Math.PI - Math.PI / 2;
              const value11 = value.v(value2 + Math.sin(value9) * value3 * 1.12, Math.cos(value9) * value3 * 1.12, .004, 0, 0, 1, 0, 0, 1.3);
              const value12 = value.v(value2 + Math.sin(value10) * value3 * 1.12, Math.cos(value10) * value3 * 1.12, .004, 0, 0, 1, 0, 0, 1.3);
              value.tri(value8, value12, value11);
            }
          }
        }
        value.end();
      }
      if (options.ridge !== false) {
        value.lathe([[.075, 0], [.085, .05], [.085, options.w - .05], [.075, options.w]], {
          at: [-options.w / 2, .05, -distance],
          rot: [0, 0, -Math.PI / 2],
          color: scaleColor(options.color, .8),
          sides: 8
        });
      }
    });
    court.std("wood").box(options.w, .11, .04, {
      at: [0, -.09, -.02],
      color: "#3a2019"
    });
    patternLayer(court, {
      kind: "plank"
    }).patch([-options.w / 2, -.06, 0], [-options.w / 2, options.rise - .06, -options.run], [options.w / 2, options.rise - .06, -options.run], [options.w / 2, -.06, 0], {
      color: "#3a2118"
    });
  });
}
function stockCounter(court, options) {
  const value = court.std("satin");
  const value2 = court.std("glow");
  const color = options.light ?? "#ffb860";
  court.b.group({
    at: options.at,
    ry: options.ry
  }, () => {
    court.std("wood").box(1.5, .62, .78, {
      at: [0, .74, 0],
      color: options.color,
      bevel: .015,
      foot: .4
    });
    value.box(1.62, .05, .9, {
      at: [0, 1.07, 0],
      color: blendColors(options.color, "#d8b888", .5),
      bevel: .01
    });
    for (const item of [-.5, .5]) {
      for (const item2 of [-.42, .42]) {
        court.std("matte").torus(.29, .03, {
          at: [item, .32, item2],
          color: "#17141c",
          sides: 18,
          tube: 5
        });
        for (let index = 0; index < 6; index++) {
          court.std("metal").pipe([item, .32, item2], [item + Math.sin(index * 1.047) * .28, .32 + Math.cos(index * 1.047) * .28, item2], .008, {
            color: "#8a7a5a",
            sides: 3,
            cap: false
          });
        }
      }
    }
    for (const item3 of [-.3, .3]) {
      court.std("metal").pipe([.75, .9, item3], [1.35, .98, item3], .018, {
        color: "#8a7a5a",
        sides: 5
      });
    }
    const value3 = 12;
    const value4 = court.std("cloth");
    court.std("metal").pipe([-.3, 1.05, -.2], [-.3, 2.62, -.2], .022, {
      color: "#c8b48a",
      sides: 6
    });
    for (let index2 = 0; index2 < value3; index2++) {
      const value5 = index2 / value3 * 6.2832;
      const value6 = (index2 + 1) / value3 * 6.2832;
      const value7 = 1.18;
      const apply = (x, y, z) => [-.3 + Math.sin(x) * value7 * y, z, -.2 + Math.cos(x) * value7 * y];
      const color2 = options.shade[index2 % 2];
      value4.patch(apply(value5, 1, 2.2), apply(value6, 1, 2.2), apply(value6, .02, 2.62), apply(value5, .02, 2.62), {
        color: color2,
        nu: 1,
        nv: 2
      });
      value4.patch(apply(value5, 1, 2.02), apply(value6, 1, 2.02), apply(value6, 1, 2.2), apply(value5, 1, 2.2), {
        color: scaleColor(color2, .86),
        nu: 1,
        nv: 1
      });
    }
    value2.sphere(.06, {
      at: [.12, 1.96, .12],
      color: blendColors(color, "#ffffff", .35).multiplyScalar(4.5),
      sides: 8,
      survives: .03
    });
    addHalo(court, [.12, 1.96, .16], .7, color, .5, {
      survives: .03
    });
    court.lamps.push({
      at: court.b.world([.12, 1.85, .2]),
      color,
      power: 5.4,
      range: 6,
      bounce: 0
    });
    if (options.load === "steam") {
      addSteamers(court, [-.42, 1.09, .05], .24, 4, {
        steam: 1.3
      });
      addSteamers(court, [.1, 1.09, -.05], .24, 6, {
        steam: 1.3
      });
      stackBowls(court, [.55, 1.09, .2], 7, "#b8382c");
    } else if (options.load === "corn") {
      for (let index3 = 0; index3 < 16; index3++) {
        value.lathe([[.012, -.12], [.04, -.08], [.042, .03], [.01, .13]], {
          at: [-.6 + index3 % 8 * .16, 1.14 + Math.floor(index3 / 8) * .07, .16 - Math.floor(index3 / 8) * .1],
          rot: [Math.PI / 2, 0, 0],
          color: varyColor("#f2b63a", court.rng),
          sides: 7
        });
      }
      addSmoke(court, {
        at: [0, 1.25, 0],
        color: newColor("#a87a4a").multiplyScalar(.4),
        count: 8,
        size: [.16, .9],
        life: 3.4,
        alpha: .13
      });
    } else {
      for (let index4 = 0; index4 < 18; index4++) {
        value.lathe([[.03, 0], [.045, .1]], {
          at: [-.62 + index4 % 9 * .155, 1.095, .24 - Math.floor(index4 / 9) * .16],
          color: court.rng.pick(["#e4d6b8", "#b8382c", "#e8b13a", "#2f7f80"]),
          sides: 8
        });
      }
    }
  });
}
const roomHeight = 3.7;
const windowHeight = 2.75;
function addWindowBoxes(court, x, y, z, width, count) {
  const value = court.std("satin");
  const value2 = court.std("leaf");
  for (let index = 0; index < count; index++) {
    const value3 = x + (index + .5 + court.rng.range(-.25, .25)) / count * (y - x);
    const value4 = court.rng.range(.08, .13);
    value.cyl(value4 * .8, value4, value4 * 1.7, {
      at: [value3, z, width],
      color: varyColor(court.rng.pick(["#a5522f", "#3a5a6a", "#c8a06a", "#7a2f28"]), court.rng),
      sides: 8
    });
    const value5 = court.rng.pick(["#3f7a44", "#5a8a3a", "#2f6a50", "#7a8a3a"]);
    for (let index2 = 0; index2 < 11; index2++) {
      const value6 = index2 * 2.4 + index;
      const value7 = value4 * court.rng.range(2.2, 5);
      const value8 = value4 * court.rng.range(1.2, 3.2);
      value2.begin({
        color: varyColor(value5, court.rng, .02, .06, .05),
        sway: (first, second) => Math.max(0, second - z) * .6
      });
      const value9 = value2.v(value3, z + value4 * 1.6, width, 0, 1, .3);
      const value10 = value2.v(value3 + Math.sin(value6) * value8 * .5 + .03, z + value4 * 1.6 + value7 * .7, width + Math.cos(value6) * value8 * .5, Math.sin(value6), .6, Math.cos(value6));
      const value11 = value2.v(value3 + Math.sin(value6) * value8 * .5 - .03, z + value4 * 1.6 + value7 * .7, width + Math.cos(value6) * value8 * .5 + .02, Math.sin(value6), .6, Math.cos(value6));
      const value12 = value2.v(value3 + Math.sin(value6) * value8, z + value4 * 1.6 + value7 * .85, width + Math.cos(value6) * value8, Math.sin(value6), .8, Math.cos(value6));
      value2.tri(value9, value10, value11);
      value2.tri(value10, value12, value11);
      value2.end();
    }
  }
}
function addMarketWindow(court, x, y, width, height, options, seed, detail) {
  const value = court.std("satin");
  const color = options.trim ?? "#c9b48e";
  court.b.group({
    at: [x, y, 0]
  }, () => {
    value.box(width + .16, height + .16, .06, {
      color: scaleColor(color, .7),
      skip: "-z"
    });
    if (seed) {
      addWindow(court, [0, 0, .034], width, height, {
        lit: seed,
        intensity: court.rng.range(.5, 1.15),
        survives: .03,
        fx: court.rng.chance(.05) ? "flicker" : undefined
      });
    } else {
      court.std("glow").plane(width, height, {
        at: [0, 0, .034],
        color: "#05070f",
        top: "#1a2748",
        survives: .5,
        seg: 9
      });
    }
    value.box(.035, height, .03, {
      at: [0, 0, .045],
      color,
      skip: "-z"
    });
    value.box(width, .035, .03, {
      at: [0, height * .22, .045],
      color,
      skip: "-z"
    });
    if (options.detail) {
      court.std("matte").box(width + .36, .07, .17, {
        at: [0, -height / 2 - .1, .07],
        color: scaleColor(color, .8),
        skip: "-z"
      });
    }
    const value2 = court.rng.next();
    for (const item of [-1, 1]) {
      const value3 = value2 < .62 ? 2.75 : value2 < .86 ? 1.1 : seed ? .5 : .04;
      const ratio = width / 2;
      court.b.group({
        at: [item * (width / 2 + .02), 0, .07],
        ry: -item * value3
      }, () => {
        detail.box(ratio - .02, height, .035, {
          at: [-item * ratio / 2, 0, 0],
          color: varyColor(options.shutter, court.rng, .004, .03, .02),
          seg: 9,
          skip: options.detail ? "" : "-z"
        });
        if (options.detail === 2) {
          for (const item2 of [-height / 2 + .04, height * .08, height / 2 - .04]) {
            value.box(ratio - .02, .07, .045, {
              at: [-item * ratio / 2, item2, 0],
              color: scaleColor(options.shutter, 1.2)
            });
          }
        }
      });
    }
  });
}
const hangingBanner = [[-.17, -.62], [.17, -.62], [.18, -.21], [.3, -.31], [.37, -.19], [.16, 0], [.06, -.035], [-.06, -.035], [-.16, 0], [-.37, -.19], [-.3, -.31], [-.18, -.21]];
const clothColors = ["#a8552c", "#8a2f2a", "#2c4a66", "#b8842e", "#6a4a34", "#3f5f4c", "#c09a62"];
function hangCurtain(court, start, end, height, z) {
  const value = court.std("cloth");
  const rng = court.rng;
  court.std("metal").tube([[start, height, z], [(start + end) / 2, height - .09, z], [end, height, z]], .007, {
    color: "#b8ac98",
    sides: 3,
    cap: false
  });
  for (let index = start + .4; index < end - .3; index += rng.range(.62, .86)) {
    const value2 = height - .09 * (1 - Math.abs((2 * index - start - end) / (end - start)));
    const color = varyColor(rng.pick(clothColors), rng, .01, .05, .04);
    court.b.group({
      at: [index, value2, z]
    }, () => {
      const sway = (first, second) => Math.max(0, -second) * .5;
      if (rng.chance(.6)) {
        value.prism(hangingBanner, .03, {
          color,
          sway,
          scale: rng.range(.85, 1.15),
          crease: 90
        });
      } else {
        const value3 = rng.range(.7, 1);
        value.plane(rng.range(.42, .62), value3, {
          at: [0, -value3 / 2, 0],
          color,
          seg: .3,
          bend: .05,
          sway: (first, second) => (value3 / 2 - second) * .5
        });
      }
    });
  }
}
function shingledRoof(court, width, depth, height) {
  const value = patternLayer(court, {
    kind: "shingle",
    size: [.3, .34],
    uv: true
  }, {
    roughness: .8
  });
  const maxValue = Math.max(2, Math.round(width / 1.6));
  value.begin({
    color: height
  }, depth, depth + 1.5);
  const vertexCount = value.vertexCount;
  for (let index = 0; index < 3; index++) {
    for (let index2 = 0; index2 <= maxValue; index2++) {
      value.v((index2 / maxValue - .5) * width, depth + .05 + index * .725, .5 - index * 1.5, 0, .35, .94, index2 / maxValue * width, index * 1.67);
    }
  }
  for (let index3 = 0; index3 < 2; index3++) {
    for (let index4 = 0; index4 < maxValue; index4++) {
      const value2 = vertexCount + index4 + index3 * (maxValue + 1);
      value.quad(value2, value2 + 1, value2 + maxValue + 2, value2 + maxValue + 1);
    }
  }
  value.end();
}
function buildTenement(court, options) {
  const {
    w: options2,
    detail
  } = options;
  const value = roomHeight + options.floors * windowHeight + .35;
  const value2 = court.std("matte");
  const value3 = court.std("satin");
  const value4 = court.std("glow");
  const rng = court.rng;
  const value5 = options.trim ?? "#c9b48e";
  const value6 = patternLayer(court, {
    kind: "plaster",
    size: [2.2, 2.2],
    gap: .14,
    gapColor: "#4a3630"
  }, {
    streaks: {
      color: "#17131c",
      amount: .42,
      scale: 1.4
    }
  });
  const value7 = patternLayer(court, {
    kind: "shutter",
    size: [1, .072],
    gap: .006
  }, {
    roughness: .7
  });
  const value8 = options.lights ?? ["#ffb45a", "#ffcf8a", "#ff8f3c", "#ffd9a0"];
  court.b.group({
    at: options.at,
    ry: options.ry
  }, () => {
    value6.box(options2, value, 5, {
      at: [0, value / 2, -2.5],
      color: options.color,
      foot: .25,
      skip: "-y-z",
      seg: detail ? 1.2 : 2.4
    });
    for (const item of [-options2 / 2 + .1, options2 / 2 - .1]) {
      value6.box(.24, value + .5, .36, {
        at: [item, (value + .5) / 2, .02],
        color: scaleColor(options.color, .82),
        foot: .3,
        skip: "-y-z",
        seg: detail ? 1.3 : 3
      });
    }
    const value9 = roomHeight - .55;
    if (options.shop) {
      const color = newColor(options.shop);
      const marketAtlas = getMarketAtlas(court);
      const value10 = rng.pick(marketAtlas.rooms);
      const value11 = rng.pick(marketAtlas.goods);
      value10.layer.plane(options2 - .6, value9 - .5, {
        at: [0, (value9 + .5) / 2, .03],
        rect: value10.rect,
        color: color.clone().multiplyScalar(1.05),
        survives: .02
      });
      value2.box(options2 - .5, .78, .5, {
        at: [0, .39, .3],
        color: scaleColor(options.shutter, .6),
        foot: .4,
        skip: "-y-z"
      });
      value11.layer.plane(options2 - .5, .62, {
        at: [0, .98, .36],
        rot: [-.92, 0, 0],
        rect: value11.rect,
        color: "#ffffff",
        seg: 1.4
      });
      value2.box(options2 - .5, .05, .04, {
        at: [0, .8, .62],
        color: scaleColor(options.shutter, .9),
        skip: "-z"
      });
      if (detail) {
        court.lamps.push({
          at: court.b.world([0, 2.4, 1.1]),
          color,
          power: detail === 2 ? 5 : 8,
          range: detail === 2 ? 6 : 7.5,
          bounce: 0
        });
      }
    } else {
      patternLayer(court, {
        kind: "shutter"
      }).box(options2 - .6, value9 - .1, .06, {
        at: [0, value9 / 2, .03],
        color: scaleColor(varyColor("#6a6f78", rng), .8),
        foot: .5,
        skip: "-y-z"
      });
      value3.box(options2 - .55, .26, .2, {
        at: [0, value9 + .05, .1],
        color: "#3a3c46",
        skip: "-z"
      });
    }
    for (const item2 of [-options2 / 2 + .24, options2 / 2 - .24]) {
      value2.box(.3, roomHeight - .3, .3, {
        at: [item2, (roomHeight - .3) / 2, .14],
        color: scaleColor(value5, .6),
        foot: .45,
        bevel: detail ? .02 : 0,
        skip: "-y-z"
      });
    }
    value2.box(options2, .34, .24, {
      at: [0, roomHeight - .36, .1],
      color: scaleColor(options.shutter, .8),
      skip: "-z"
    });
    if (options.awning) {
      const maxValue = Math.max(4, Math.round(options2 / .42));
      const value12 = court.std("cloth");
      for (let index = 0; index < maxValue; index++) {
        const value13 = -options2 / 2 + .15 + index / maxValue * (options2 - .3);
        const value14 = value13 + (options2 - .3) / maxValue;
        const color2 = options.awning[index % 2];
        value12.patch([value13, roomHeight - 1.15, 1.5], [value14, roomHeight - 1.15, 1.5], [value14, roomHeight - .42, .12], [value13, roomHeight - .42, .12], {
          color: color2,
          nu: 1,
          nv: 2
        });
        value12.patch([value13, roomHeight - 1.36, 1.5], [value14, roomHeight - 1.36, 1.5], [value14, roomHeight - 1.15, 1.5], [value13, roomHeight - 1.15, 1.5], {
          color: scaleColor(color2, .85),
          nu: 1,
          nv: 1
        });
      }
    }
    if (options.pent) {
      buildStallRoof(court, {
        at: [0, 3.95, 1.35],
        w: options2 - .05,
        run: 1.35,
        rise: .72,
        color: options.roof ?? "#5c3a3c",
        pitch: detail === 2 ? .25 : .5,
        ridge: false
      });
    }
    const maxValue2 = Math.max(1, Math.round((options2 - .6) / 1.95));
    for (let index2 = 0; index2 < options.floors; index2++) {
      const value15 = roomHeight + index2 * windowHeight + (options.pent && index2 === 0 ? .55 : .2);
      if (index2 || !options.pent) {
        value2.box(options2 + .04, .13, .16, {
          at: [0, roomHeight + index2 * windowHeight + .02, .05],
          color: scaleColor(value5, .62),
          skip: "-z"
        });
      }
      for (let index3 = 0; index3 < maxValue2; index3++) {
        const value16 = ((index3 + .5) / maxValue2 - .5) * (options2 - .6);
        const value17 = options.pent && index2 === 0 ? 1.5 : 1.75;
        addMarketWindow(court, value16, value15 + value17 / 2 + .22, .92, value17, options, rng.chance(options.lit ?? .45) ? rng.pick(value8) : null, value7);
        if (detail === 2 && rng.chance(.24) && options.balcony !== index2) {
          addAirConditioner(court, {
            at: [value16 + .02, value15 - .28, .3],
            size: [.66, .44, .34]
          });
        }
      }
      if (options.balcony === index2) {
        const value18 = roomHeight + index2 * windowHeight + .12;
        value2.box(options2 - .2, .13, 1, {
          at: [0, value18, .5],
          color: scaleColor(value5, .75),
          bevel: .015,
          skip: "-z"
        });
        const value19 = court.std("metal");
        const color3 = "#2a2630";
        value19.pipe([-options2 / 2 + .14, value18 + 1, .95], [options2 / 2 - .14, value18 + 1, .95], .024, {
          color: color3,
          sides: 6
        });
        value19.pipe([-options2 / 2 + .14, value18 + .16, .95], [options2 / 2 - .14, value18 + .16, .95], .014, {
          color: color3,
          sides: 4,
          cap: false
        });
        for (const item3 of [-options2 / 2 + .14, options2 / 2 - .14]) {
          value19.pipe([item3, value18 + 1, .02], [item3, value18 + 1, .95], .02, {
            color: color3,
            sides: 5
          });
        }
        const rounded = Math.round((options2 - .3) / (detail === 2 ? .16 : .3));
        for (let index4 = 0; index4 <= rounded; index4++) {
          const value20 = -options2 / 2 + .14 + index4 / rounded * (options2 - .28);
          value19.pipe([value20, value18 + .06, .95], [value20, value18 + 1, .95], index4 % 8 ? .0085 : .02, {
            color: color3,
            sides: 3,
            cap: false,
            seg: 9
          });
        }
        if (detail === 2) {
          addWindowBoxes(court, -options2 / 2 + .4, options2 / 2 - .4, value18 + .07, .78, 4 + rng.int(4));
        }
        if (options.washing) {
          hangCurtain(court, -options2 / 2 + .3, options2 / 2 - .3, value18 + 1.95, .8);
        }
      }
    }
    if (options.gable) {
      const side = options.gable.side;
      addSign(court, {
        at: [side * (options2 / 2 + .02), 1.5 + (value - 1.9) / 2, -2.5],
        ry: side * Math.PI / 2,
        size: [4.7, value - 1.9],
        kind: "decal",
        ppm: 90,
        draw: options.gable.draw
      });
      if (options.gable.light !== null) {
        for (const item4 of [-1.4, -3.6]) {
          court.std("metal").tube(smoothPath([[side * options2 / 2, value - .05, item4], [side * (options2 / 2 + .5), value + .25, item4], [side * (options2 / 2 + .95), value + .02, item4]], 6), .02, {
            color: "#1c1420",
            sides: 5
          });
          value4.sphere(.07, {
            at: [side * (options2 / 2 + .95), value - .08, item4],
            color: newColor("#ffc27a").multiplyScalar(4),
            sides: 7,
            survives: .03
          });
          court.lamps.push({
            at: court.b.world([side * (options2 / 2 + 1.1), value - .3, item4]),
            color: options.gable.light ?? "#ffb868",
            power: 6.5,
            range: 9,
            bounce: 0
          });
        }
      }
    }
    if (detail) {
      const value21 = (rng.chance(.5) ? 1 : -1) * (options2 / 2 - .36);
      court.std("metal").pipe([value21, .2, .09], [value21, value - .2, .09], .05, {
        color: "#3a3440",
        sides: 6,
        cap: false
      });
      court.std("metal").tube(smoothPath([[-options2 / 2, roomHeight + .1, .2], [-options2 * .1, roomHeight + .02, .24], [options2 / 2, roomHeight + .16, .2]], 6), .018, {
        color: "#120f18",
        sides: 4,
        cap: false
      });
    }
    const color4 = options.roof ?? "#5c3a3c";
    if (detail === 2) {
      buildStallRoof(court, {
        at: [0, value + .1, .55],
        w: options2 - .16,
        run: 3,
        rise: 1.45,
        color: color4,
        pitch: .27
      });
    } else {
      shingledRoof(court, options2 - .2, value, color4);
    }
    const value22 = detail === 2 ? .36 : .29;
    value2.box(options2 - .3, value22 + .05, .08, {
      at: [0, value + value22 / 2 - .025, .02],
      color: scaleColor(value5, .5),
      skip: "-y-z"
    });
    if (detail === 2) {
      for (let index5 = 0, index6 = Math.round(options2 / .55); index5 < index6; index5++) {
        value2.box(.07, .1, .44, {
          at: [-options2 / 2 + .3 + index5 * (options2 - .6) / (index6 - 1), value + .1, .27],
          color: scaleColor(options.shutter, .55),
          skip: "-z"
        });
      }
    }
    for (const item5 of [-options2 / 2 + .1, options2 / 2 - .1]) {
      value6.prism([[.62, 0], [.62, .26], [-2.6, 1.85], [-2.6, 0]], .26, {
        at: [item5, value - .05, 0],
        ry: -Math.PI / 2,
        color: scaleColor(options.color, .7)
      });
    }
    if (detail === 2 && rng.chance(.7)) {
      const value23 = rng.range(-options2 * .3, options2 * .3);
      court.std("metal").pipe([value23, value + 1.2, -2.4], [value23, value + 3.2, -2.4], .016, {
        color: "#2c2a34",
        sides: 4
      });
      for (let index7 = 0; index7 < 5; index7++) {
        court.std("metal").pipe([value23 - .45 + index7 * .05, value + 2.5 + index7 * .13, -2.4], [value23 + .45 - index7 * .05, value + 2.5 + index7 * .13, -2.4], .009, {
          color: "#2c2a34",
          sides: 3
        });
      }
    }
  });
}
function addStoreSign(court, at, size, draw, options = {}) {
  court.b.group({
    at,
    ry: options.ry
  }, () => {
    const collection = {
      size: [size[0], size[1]],
      kind: "light",
      draw: drawStallBanner(draw),
      ppm: options.ppm ?? 90,
      intensity: options.intensity ?? .95,
      fx: options.fx,
      survives: options.survives ?? .04,
      team: options.team
    };
    const value = addSign(court, {
      ...collection,
      at: [0, 0, .09]
    });
    value.layer.plane(size[0], size[1], {
      at: [0, 0, -.09],
      ry: Math.PI,
      rect: value.rect,
      color: newColor("#ffffff").multiplyScalar(options.intensity ?? .95),
      survives: options.survives ?? .04,
      team: options.team
    });
    court.std("satin").box(size[0] + .05, size[1] + .05, .17, {
      color: "#1c1420"
    });
    court.std("metal").box(.05, .05, .06, {
      at: [0, size[1] / 2 + .06, 0],
      color: "#1c1420"
    });
    if (options.lamp) {
      court.lamps.push({
        at: court.b.world([0, 0, 1]),
        color: draw.bg,
        power: 2.2,
        range: 5,
        bounce: 0
      });
    }
  });
}
const facadeColors = ["#8a5a3c", "#7a3f3a", "#3f5a66", "#9a7c52", "#454a78", "#6a4a5c", "#8f6a48", "#36585a"];
const shutterColors = ["#2f5a58", "#7a2f28", "#3a3f6a", "#5a6a3a", "#8a5a2a", "#4a2a3a"];
const parasolColors = [["#b8322a", "#e8d2a4"], ["#c8842a", "#5a2420"], ["#2f5a66", "#d8c8a0"], ["#7a2a3a", "#d89a3a"]];
function furnishStreet(court, options) {
  const rng = court.rng;
  for (const item of [-1, 1]) {
    let from = options.from;
    let result = item > 0 ? 3 : 0;
    let result2 = item > 0 ? Math.ceil(options.signs.length / 2) : 0;
    for (; from > options.to;) {
      const value = rng.range(4.8, 6.2);
      const ratio = (options.from - from) / (options.from - options.to);
      const value2 = item * (options.half - options.narrow * ratio);
      const floors = rng.chance(.55) ? 2 : rng.chance(.4) ? 3 : 1;
      buildTenement(court, {
        at: [value2, 0, from - value / 2],
        ry: -item * Math.PI / 2,
        w: value,
        floors,
        color: facadeColors[result % facadeColors.length],
        shutter: shutterColors[(result * 5 + 1) % shutterColors.length],
        roof: varyColor("#54363a", rng),
        detail: ratio < .45 ? options.detail ?? 1 : 0,
        shop: rng.chance(.86) ? rng.pick(["#ffb050", "#ffc87a", "#ff7a34", "#ffd9a0"]) : null,
        awning: parasolColors[result * 3 % parasolColors.length],
        lit: .5,
        balcony: rng.chance(.55) ? 0 : undefined,
        washing: ratio < .4 && rng.chance(.5)
      });
      if (options.signs.length && ratio < .86) {
        const sign = options.signs[result2++ % options.signs.length];
        const value3 = rng.range(1.9, 2.7);
        addStoreSign(court, [value2 - item * .95, rng.range(4.6, 5.4) + value3 / 2 - .6, from - .8], [.74, value3], sign, {
          ppm: ratio < .4 ? 110 : 60,
          fx: rng.chance(.18) ? "flicker" : undefined,
          lamp: ratio < .35
        });
      }
      from -= value + .06;
      result++;
    }
  }
}
function buildPuppet(court, rig, sway, color, height, style) {
  const layer = rig.layer;
  const value = 10;
  layer.pipe([0, height - .78, 0], [0, height + .06, 0], .011, {
    sway,
    color: "#b8b0a0",
    sides: 5
  });
  for (let index = 0; index < value; index++) {
    const value2 = index / value * 6.2832;
    const value3 = (index + 1) / value * 6.2832;
    const ratio = (value2 + value3) / 2;
    layer.begin({
      sway,
      color: style[index % 2]
    }, height - .3, height);
    const apply = (value15, value16, value17, value18, value19 = 1) => layer.v(Math.sin(value15) * color * value16, height + value17, Math.cos(value15) * color * value16, Math.sin(value15) * (1 - value18), value18, Math.cos(value15) * (1 - value18), 0, 0, value19);
    const value4 = apply(ratio, 0, 0, 1);
    const value5 = apply(value2, .55, -.075, .8, .94);
    const value6 = apply(ratio, .54, -.085, .8);
    const value7 = apply(value3, .55, -.075, .8, .94);
    const value8 = apply(value2, 1, -.27, .45, .9);
    const value9 = apply(ratio, .94, -.245, .45, .96);
    const value10 = apply(value3, 1, -.27, .45, .9);
    layer.tri(value4, value5, value6);
    layer.tri(value4, value6, value7);
    layer.quad(value5, value8, value9, value6);
    layer.quad(value6, value9, value10, value7);
    const apply2 = (x, y, z) => layer.v(Math.sin(x) * color * y, height + z - .012, Math.cos(x) * color * y, 0, -1, 0, 0, 0, .5);
    const value11 = apply2(ratio, 0, 0);
    const value12 = apply2(value2, 1, -.27);
    const value13 = apply2(ratio, .94, -.245);
    const value14 = apply2(value3, 1, -.27);
    layer.tri(value11, value13, value12);
    layer.tri(value11, value14, value13);
    layer.end();
  }
}
function addPuppet(court, rig, at, yaw, size = .56, offset = [.12, 0, .05]) {
  let bone = 0;
  court.b.group({
    at
  }, () => {
    bone = rig.bone([0, 1.25, 0]);
    court.b.group({
      rot: offset
    }, () => buildPuppet(court, rig, bone, size, 2.18, yaw));
  });
  return {
    bone,
    phase: court.rng.next() * 6.28,
    pop: 0
  };
}
function updatePuppet(rig, puppet, time, dt) {
  puppet.pop = Math.max(0, puppet.pop - dt * 1.6);
  const value = Math.abs(Math.sin((1 - puppet.pop) * 9)) * puppet.pop * .35;
  rig.pose(puppet.bone, Math.sin(time * .9 + puppet.phase) * .05, Math.sin(time * .5 + puppet.phase) * .2, Math.sin(time * 1.2 + puppet.phase * 2) * .05, 0, value + Math.sin(time * 1.4 + puppet.phase) * .012);
}
function addWalker(court, rig, path, speed, options) {
  const layer = rig.layer;
  const iterator = court.rng;
  const color = options.skin ?? "#9a6a4a";
  const color2 = iterator.pick(["#c8322a", "#e0a23a", "#d8c8a4", "#2f6a70", "#7a4a7a"]);
  const color3 = iterator.pick(["#1b1824", "#26304c", "#3a2c2a"]);
  const color4 = scaleColor(options.coat, .86);
  let result = 0;
  let legs = [0, 0];
  court.b.group({
    at: path,
    scale: iterator.range(.93, 1.05)
  }, () => {
    result = rig.bone([0, 0, 0]);
    const options2 = {
      sway: result
    };
    const apply = value => {
      const sway = rig.bone([value, .82, 0]);
      layer.tube([[value, .82, 0], [value, .1, 0]], value2 => .082 - value2 * .026, {
        sway,
        color: color3,
        sides: 6
      });
      layer.box(.09, .08, .24, {
        sway,
        at: [value, .045, .045],
        color: "#120e16",
        bevel: .02
      });
      return sway;
    };
    legs = [apply(-.085), apply(.085)];
    layer.lathe([[.19, .52], [.225, .54], [.195, .86], [.17, 1.02], [.2, 1.26], [.185, 1.39], [.07, 1.47]], {
      ...options2,
      color: options.coat,
      sides: 10,
      squash: .68,
      foot: .25
    });
    layer.box(.012, .8, .012, {
      ...options2,
      at: [.03, .98, .133],
      color: scaleColor(options.coat, .5)
    });
    layer.torus(.078, .034, {
      ...options2,
      at: [0, 1.455, .004],
      color: color2,
      sides: 9,
      tube: 5
    });
    layer.sphere(.115, {
      ...options2,
      at: [0, 1.62, .02],
      color,
      sides: 9,
      scale: [.92, 1.12, 1]
    });
    for (const item of [-.04, .04]) {
      layer.sphere(.013, {
        ...options2,
        at: [item, 1.64, .124],
        color: "#120c0c",
        sides: 5
      });
    }
    const apply2 = (x, y, at) => {
      layer.tube(smoothPath([[x * .19, 1.37, 0], y, at], 4), value => .06 - value * .014, {
        ...options2,
        color: color4,
        sides: 6
      });
      layer.sphere(.042, {
        ...options2,
        at,
        color,
        sides: 6
      });
    };
    const color5 = iterator.pick(["#17100f", "#2a1a14", "#8a8078", "#3a1c12"]);
    if (options.umbrella) {
      layer.sphere(.121, {
        ...options2,
        at: [0, 1.645, -.014],
        color: color5,
        sides: 9,
        scale: [.96, 1.06, 1]
      });
      if (iterator.chance(.4)) {
        layer.sphere(.058, {
          ...options2,
          at: [0, 1.76, -.05],
          color: color5,
          sides: 7
        });
      }
      apply2(-1, [-.27, 1.15, .06], [-.1, 1.22, .25]);
      court.b.group({
        at: [-.1, 0, .26],
        rot: [-.05, 0, .03]
      }, () => {
        layer.pipe([0, 1.12, 0], [0, 1.36, 0], .017, {
          ...options2,
          color: "#5a3a24",
          sides: 5
        });
        buildPuppet(court, rig, result, .6, 2.1, options.umbrella);
      });
    } else {
      layer.sphere(.142, {
        ...options2,
        at: [0, 1.635, -.032],
        color: color4,
        sides: 9,
        scale: [.98, 1.12, 1]
      });
      apply2(-1, [-.27, 1.12, -.03], [-.2, .93, .08]);
    }
    apply2(1, [.27, 1.12, -.02], [.25, .86, .05]);
    layer.box(.1, .24, .16, {
      ...options2,
      at: [.265, .68, .05],
      color: "#b89a68",
      bevel: .01
    });
    layer.box(.105, .06, .165, {
      ...options2,
      at: [.265, .77, .05],
      color: color2
    });
  });
  const way = new Vector3(speed[0] - path[0], speed[1] - path[1], speed[2] - path[2]);
  return {
    bone: result,
    legs,
    way,
    len: way.length(),
    speed: options.speed ?? 1.1,
    offset: options.offset ?? iterator.next() * 40
  };
}
function updateWalker(rig, walker, time) {
  const value = walker.len / walker.speed + 3;
  const value2 = (time + walker.offset) % (2 * value);
  const value3 = value2 < value ? 0 : 1;
  const value4 = value2 - value3 * value;
  const minValue = Math.min(1, value4 / (value - 3));
  const value5 = value3 ? 1 - minValue : minValue;
  const minValue2 = Math.min(1, Math.max(0, (value4 - value + .9) / .9));
  const value6 = minValue2 * minValue2 * (3 - 2 * minValue2);
  const minValue3 = Math.min(1, Math.min(minValue, 1 - minValue) * walker.len * 2.5);
  const value7 = (time + walker.offset) * walker.speed * 4.4;
  rig.pose(walker.bone, .03 * minValue3, Math.atan2(walker.way.x, walker.way.z) + Math.PI * (value3 + value6), Math.sin(value7) * .03 * minValue3, walker.way.x * value5, walker.way.y * value5 + (Math.abs(Math.cos(value7)) - 1) * .028 * minValue3, walker.way.z * value5);
  const value8 = Math.sin(value7) * .44 * minValue3;
  rig.pose(walker.legs[0], value8, 0, 0, 0, 0, 0, walker.bone);
  rig.pose(walker.legs[1], -value8, 0, 0, 0, 0, 0, walker.bone);
}
// Return a time-based updater that moves the scooter and rider along the spline at 7.5 m/s, hides them for seven seconds after each pass and reverses the heading on the return leg.
function animateScooter(court, path) {
  const scooter = court.part({
    at: [path[0][0], 0, path[0][2]],
    cast: false
  }, () => {
    addScooter(court, {
      color: "#d8a02a",
      box: "#c8322a",
      seat: "#1b1520"
    });
    const value = court.std("satin");
    value.lathe([[.3, .72], [.27, .9], [.2, 1.2], [.19, 1.36], [.08, 1.46]], {
      at: [-.4, .06, 0],
      color: "#e8b830",
      sides: 10,
      squash: .95
    });
    value.tube(smoothPath([[-.32, 1.38, .17], [-.05, 1.2, .27], [.3, 1.04, .32]], 5), .055, {
      color: "#e8b830",
      sides: 6
    });
    value.tube(smoothPath([[-.32, 1.38, -.17], [-.05, 1.2, -.27], [.3, 1.04, -.32]], 5), .055, {
      color: "#e8b830",
      sides: 6
    });
    for (const item of [-.16, .16]) {
      value.tube(smoothPath([[-.4, .84, item], [.02, .78, item * 1.35], [.12, .34, item]], 5), .07, {
        color: "#23283f",
        sides: 6
      });
    }
    value.sphere(.145, {
      at: [-.34, 1.66, 0],
      color: "#c8322a",
      sides: 12
    });
    value.box(.06, .09, .2, {
      at: [-.21, 1.64, 0],
      color: "#15161c",
      bevel: .02
    });
    const value2 = court.std("glow");
    value2.sphere(.062, {
      at: [.56, .98, 0],
      color: newColor("#fff0c8").multiplyScalar(9),
      sides: 8,
      survives: 1
    });
    value2.box(.02, .06, .12, {
      at: [-.95, .62, 0],
      color: newColor("#ff2a1a").multiplyScalar(4),
      survives: 1
    });
    addHalo(court, [.6, .98, 0], 1.5, "#ffe6b0", .8, {
      survives: 1
    });
    addLightCone(court, {
      at: [.62, .96, 0],
      to: [7.5, .1, 0],
      r0: .06,
      r: 1.3,
      color: "#ffe2a8",
      intensity: .34,
      falloff: 1.2,
      survives: 1
    });
    addHalo(court, [-.98, .62, 0], .5, "#ff2a1a", .6, {
      survives: 1
    });
  });
  const route = new CatmullRomCurve3(path.map(item => new Vector3(item[0], item[1], item[2])), false, "centripetal");
  route.arcLengthDivisions = 120;
  const routeLength = route.getLength();
  const position = new Vector3();
  const direction = new Vector3();
  const speed = 7.5;
  const legSeconds = routeLength / speed + 7;
  return value => {
    const value2 = value % (2 * legSeconds);
    const matches = value2 >= legSeconds;
    const ratio = (matches ? value2 - legSeconds : value2) * speed / routeLength;
    scooter.visible = ratio < 1;
    if (!scooter.visible) {
      return;
    }
    scooter.scale.setScalar(Math.max(.001, Math.min(1, ratio * 14, (1 - ratio) * 14)));
    const value3 = matches ? 1 - ratio : ratio;
    route.getPointAt(Math.max(0, value3 - .001), position);
    route.getPointAt(Math.min(1, value3 + .001), direction).sub(position);
    if (matches) {
      direction.multiplyScalar(-1);
    }
    route.getPointAt(value3, position);
    scooter.position.set(position.x, 0, position.z);
    scooter.rotation.set(0, Math.atan2(-direction.z, direction.x), 0);
  };
}
function stringFlags(court, from, to) {
  const value = court.std("cloth");
  const distance = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const ratio = (to[0] - from[0]) / distance;
  const ratio2 = (to[2] - from[2]) / distance;
  for (let index = court.rng.range(.2, .7); index < distance - .5; index += court.rng.range(.7, 1.7)) {
    const value2 = 2 + court.rng.int(4);
    for (let index2 = 0; index2 < value2 && index < distance - .3; index2++) {
      const value3 = court.rng.range(.09, .14);
      const value4 = court.rng.range(.16, .3);
      const value5 = court.rng.gauss() * .02;
      const value6 = from[0] + ratio * index;
      const value7 = from[2] + ratio2 * index;
      const value8 = from[1] - .01;
      value.patch([value6 + value5, value8 - value4, value7 + .012], [value6 + ratio * value3 + value5, value8 - value4, value7 + ratio2 * value3 + .012], [value6 + ratio * value3, value8, value7 + ratio2 * value3], [value6, value8, value7], {
        color: court.rng.pick(["#e2cf9e", "#d8c08a", "#e8dab4", "#e0a23a", "#c8583a"]),
        nu: 1,
        nv: 1,
        sway: (first, second) => (value8 - second) * 2.2
      });
      index += value3 + .03;
    }
  }
}
const stackMarketCrates = (court, at, count, yaw = 0) => {
  for (let index = 0; index < count; index++) {
    addCrate(court, {
      at: [at[0] + court.rng.gauss() * .03, at[1] + index * .3, at[2]],
      ry: yaw + court.rng.gauss() * .06,
      size: [.52, .29, .36],
      plastic: true,
      color: varyColor(court.rng.pick(["#a8322a", "#2f5a6a", "#c8902a", "#3a5a3a"]), court.rng)
    });
  }
};
const addParasol = (court, at, colors) => addUmbrella(court, {
  at,
  color: colors[0],
  accent: colors[1],
  r: 1.25,
  h: 2.35,
  tilt: .06
});
// Launch 90 sky lanterns with up to 2.6 seconds of stagger on each win and hide their mesh on the first frame more than 26 seconds after the latest launch.
function addSkyLanterns(court) {
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const instancePositionsAndDelays = new Float32Array(360);
  for (let index = 0; index < 90; index++) {
    const value = court.rng.next();
    instancePositionsAndDelays.set([court.rng.range(-26, 26) * (.7 + value), 6 + court.rng.range(0, 4) + value * 4, -19 - value * 30, court.rng.next()], index * 4);
  }
  geometry.setAttribute("aAt", new InstancedBufferAttribute(instancePositionsAndDelays, 4));
  geometry.instanceCount = 90;
  const launchTimeUniform = {
    value: -1e3
  };
  const mesh = new Mesh(geometry, new ShaderMaterial({
    name: "sky lanterns",
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: sharedSceneUniforms.uTime,
      uStart: launchTimeUniform
    },
    vertexShader: `
      attribute vec4 aAt; varying vec2 vQ; varying float vK; uniform float uTime, uStart;
      void main() {
        float t = uTime - uStart - aAt.w * 2.6; vec3 p = aAt.xyz; float s = 0.30 + 0.12 * fract( aAt.w * 7.0 );
        p.y += max( t, 0.0 ) * ( 1.1 + 0.6 * fract( aAt.w * 13.0 ) ) * smoothstep( 0.0, 1.2, t ); p.x += sin( t * 0.5 + aAt.w * 40.0 ) * 0.5 + t * 0.12; p.z += cos( t * 0.4 + aAt.w * 30.0 ) * 0.4;
        vec4 v = viewMatrix * vec4( p, 1.0 ); float a = 0.10 * sin( t * 0.9 + aAt.w * 20.0 ), c = cos( a ), n = sin( a ); v.xy += mat2( c, n, -n, c ) * ( position.xy * vec2( s * 1.5, s * 1.8 ) );
        vQ = position.xy * vec2( 1.5, 1.8 / 1.25 ); vK = smoothstep( 0.0, 0.8, t ) * ( 1.0 - smoothstep( 16.0, 22.0, t ) ) * ( 0.85 + 0.15 * sin( uTime * 11.0 + aAt.w * 90.0 ) ); gl_Position = projectionMatrix * v; if ( t <= 0.0 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
      }`,
    fragmentShader: `
      varying vec2 vQ; varying float vK;
      void main() {
        // A paper bag, wider at the top, burning at its mouth.
        vec2 q = vQ; float w = 0.62 + 0.14 * q.y - 0.10 * smoothstep( 0.55, 1.0, q.y ), d = max( abs( q.x ) - w, abs( q.y ) - 1.0 ), body = smoothstep( 0.04, -0.03, d );
        float fire = exp( -dot( ( q - vec2( 0.0, -0.75 ) ) * vec2( 1.1, 0.75 ), ( q - vec2( 0.0, -0.75 ) ) * vec2( 1.1, 0.75 ) ) * 1.5 ), glow = exp( -dot( q, q ) * 1.7 ) * 0.22;
        vec3 col = mix( vec3( 0.75, 0.16, 0.03 ), vec3( 2.3, 1.2, 0.36 ), fire ) * body + vec3( 1.0, 0.36, 0.08 ) * glow * ( 1.0 - body );
        gl_FragColor = vec4( col * vK, 1.0 );
      }`,
    blending: AdditiveBlending
  }));
  mesh.name = "sky lanterns";
  mesh.frustumCulled = mesh.visible = false;
  mesh.renderOrder = 9;
  court.add(mesh);
  court.onFrame(() => {
    if (mesh.visible && sharedSceneUniforms.uTime.value - launchTimeUniform.value > 26) {
      mesh.visible = false;
    }
  });
  return {
    fire: () => {
      launchTimeUniform.value = sharedSceneUniforms.uTime.value;
      mesh.visible = true;
    }
  };
}
const marketShade = court => scaleColor(blendColors(court.rng.pick(["#8a2f2a", "#2c3a62", "#3f5a5a", "#b88a3a", "#5a3a5c", "#6a5a48"]), "#1a1626", .25), 1);
const rippleCount = 8;
// Cycle through eight timestamped floor impacts whose rings perturb the wet stone normals for up to three seconds at 1.5 m/s below strength one or 8.5 m/s otherwise.
class PuddleRipples {
  slot = Array.from({
    length: rippleCount
  }, () => new Vector4(0, 0, -100, 0));
  next = 0;
  uniforms = {
    uRing: {
      value: this.slot
    }
  };
  static head = `uniform vec4 uRing[ ${rippleCount} ];`;
  static body = `
    for ( int i = 0; i < ${rippleCount}; i++ ) {
      vec4 u = uRing[ i ]; float tau = uTime - u.z;
      if ( tau > 0.0 && tau < 3.0 ) {
        vec2 d = P - u.xy; float r = length( d ), big = step( 1.0, u.w ), w = r - tau * mix( 1.5, 8.5, big );
        float e = exp( -w * w * mix( 60.0, 0.9, big ) - tau * mix( 2.6, 1.1, big ) ) * min( u.w, 1.0 ) * smoothstep( 0.02, 0.12, r );
        fN.xz += d / max( r, 0.02 ) * sin( w * mix( 30.0, 5.2, big ) ) * e * mix( 0.16, 0.13, big );
      }
    }
    fN = normalize( fN );`;
  drop(x, z, strength) {
    this.slot[this.next].set(x, z, sharedSceneUniforms.uTime.value, strength);
    this.next = (this.next + 1) % rippleCount;
  }
}
const festivalColors = ["red", "gold", "red", "cream", "rose", "red", "gold"];
function addMarketArcade(court, options) {
  const value = court.std("wood");
  const value2 = court.std("matte");
  const value3 = court.std("satin");
  const value4 = court.std("glow");
  const value5 = 17.4;
  const ratio = value5 / 2;
  const value6 = patternLayer(court, {
    kind: "plaster",
    size: [2.2, 2.2],
    gap: .14,
    gapColor: "#4a3630"
  }, {
    streaks: {
      color: "#17131c",
      amount: .42,
      scale: 1.4
    }
  });
  court.b.group({
    at: [-18.9, 0, -.4],
    ry: Math.PI / 2
  }, () => {
    patternLayer(court, {
      kind: "tile",
      size: [.17, .17],
      gap: .012,
      gapColor: "#1c1a22",
      bump: .6
    }, {
      roughness: .24
    }).box(value5, 1.7, .1, {
      at: [0, .85, -4.2],
      color: "#2c6058",
      seg: 1
    });
    value6.box(value5, 2, .1, {
      at: [0, 2.7, -4.2],
      color: "#a87a4a",
      seg: 1
    });
    value2.box(value5, .1, 4.4, {
      at: [0, .05, -2],
      color: "#3a2420",
      seg: 1.2
    });
    patternLayer(court, {
      kind: "plank"
    }).box(value5, .1, 4.4, {
      at: [0, 3.52, -2],
      color: "#5a3826",
      seg: 1.2
    });
    for (const item of [-7.2, -3.6, 0, 3.6, 7.2]) {
      value4.sphere(.13, {
        at: [item, 2.75, -1.6],
        color: newColor("#ffd08a").multiplyScalar(3.2),
        sides: 10,
        survives: .03
      });
      addHalo(court, [item, 2.75, -1.5], .9, "#ffb052", .5, {
        survives: .03
      });
      court.std("metal").pipe([item, 2.86, -1.6], [item, 3.48, -1.6], .008, {
        color: "#1c1418",
        sides: 3
      });
      court.lamps.push({
        at: court.b.world([item, 2.6, -1.4]),
        color: "#ffb052",
        power: 8,
        range: 6.5,
        bounce: 0
      });
      addSign(court, {
        at: [item + 1.2, 2.55, -4.13],
        size: [1.5, .95],
        kind: "board",
        draw: paintMenu([["bowl", "4.-"], ["dumpling", "3.-"], ["egg", "1.-"]], court.rng.pick(["#e8d6a8", "#b8402c", "#23404a"]), "#2a1418", `tran${item}`)
      });
    }
    for (let index = 0; index < 7; index++) {
      const value7 = -7.6 + index * 2.5;
      addTable(court, {
        at: [value7, .1, -1.5],
        w: 1.2,
        d: .8,
        color: "#6a3a26"
      });
      for (const item2 of [-.75, .75]) {
        addStool(court, {
          at: [value7 + item2, .1, -1.5],
          color: index % 2 ? "#b8382c" : "#d8a23a"
        });
      }
      for (let index2 = 0; index2 < 3; index2++) {
        value3.lathe([[.035, 0], [.082, .05], [.092, .066]], {
          at: [value7 - .35 + index2 * .33, .87, -1.5 + court.rng.gauss() * .1],
          color: court.rng.pick(["#e0d4bc", "#b8382c", "#2f5a6a"]),
          sides: 9
        });
      }
    }
    addPot(court, [5.2, .95, -3.4], .34, .5, {
      soup: "#b0672a",
      steam: 1.2
    });
    addPot(court, [6.1, .95, -3.4], .3, .42, {
      soup: "#c8923a",
      steam: 1.2
    });
    value.box(3.2, .9, .8, {
      at: [5.8, .5, -3.4],
      color: "#5a2a20"
    });
    const items = [..."TRAN"].map(item11 => allocateSign(court, {
      size: [.68, .96],
      kind: "cloth",
      ppm: 130,
      draw: paintMarketWindow(item11)
    }));
    for (let index3 = 0; index3 <= 5; index3++) {
      const value8 = -ratio + .15 + index3 / 5 * (value5 - .3);
      value.box(.2, 3.5, .2, {
        at: [value8, 1.75, 0],
        color: marketWood,
        bevel: .02,
        foot: .4
      });
      for (const item3 of [-1, 1]) {
        if (Math.abs(value8 + item3) < ratio) {
          value.beam([value8 + item3 * .08, 2.9, 0], [value8 + item3 * .6, 3.42, 0], .09, .09, {
            color: scaleColor(marketWood, 1.1)
          });
        }
      }
      if (index3 < 5) {
        items.forEach((item11, index8) => {
          const value11 = value8 + .28 + index8 * .74;
          const value12 = value11 + .68;
          item11.layer.patch([value11, 2.46, .03], [value12, 2.46, .03], [value12, 3.42, 0], [value11, 3.42, 0], {
            color: "#ffffff",
            rect: item11.rect,
            nu: 2,
            nv: 3,
            sway: (first, second) => Math.max(0, 3.4 - second) * .5
          });
        });
      }
    }
    for (const item4 of [-7, -2.4, 2.4, 7]) {
      court.lamps.push({
        at: court.b.world([item4, 3.2, 1.3]),
        color: "#ffcf96",
        power: 2.6,
        range: 4,
        bounce: 0
      });
    }
    value2.box(value5 + .3, .2, 1.7, {
      at: [0, 3.66, .75],
      color: "#4a2a20",
      bevel: .02,
      seg: 1
    });
    value.box(value5 + .3, .34, .07, {
      at: [0, 3.7, 1.62],
      color: "#7a2a22",
      seg: 1.2
    });
    addLightStrip(court, [[-ratio - .1, 3.54, 1.66], [ratio + .1, 3.54, 1.66]], {
      color: "#ffb052",
      r: .014,
      intensity: 1.2,
      survives: .8,
      team: 1
    });
    court.std("metal").pipe([-ratio, 4.76, 1.5], [ratio, 4.76, 1.5], .03, {
      color: "#c89a4c",
      sides: 6
    });
    for (let index4 = 0; index4 <= 58; index4++) {
      const value9 = -ratio + index4 / 58 * value5;
      value.box(index4 % 6 ? .028 : .07, .98, index4 % 6 ? .028 : .07, {
        at: [value9, 4.26, 1.5],
        color: "#7a2a22",
        seg: 9
      });
    }
    addSign(court, {
      at: [0, 4.28, 1.62],
      size: [7.6, 1],
      kind: "light",
      depth: .12,
      edge: "#241318",
      intensity: 1,
      ppm: 130,
      draw: drawStallBoard({
        text: "TRAN & DAUGHTER",
        second: "THE DAUGHTER COOKS. ASK ANYONE.",
        icon: "bowl",
        bg: "#d8301c",
        fg: "#ffe6b4",
        accent: "#ffc24e"
      }),
      survives: .05
    });
    court.lamps.push({
      at: court.b.world([0, 4.3, 2.6]),
      color: "#ff5a34",
      power: 7,
      range: 8,
      bounce: 0
    });
    value6.box(value5, 4.36, .3, {
      at: [0, 5.83, -.15],
      color: "#7a3a34",
      seg: 1.1
    });
    for (let index5 = 0; index5 < 6; index5++) {
      const value10 = -ratio + 1.55 + index5 * ((value5 - 3.1) / 5);
      value3.box(1.5, 2.3, .08, {
        at: [value10, 4.95, .04],
        color: "#c8a468"
      });
      for (const item5 of [-.33, .33]) {
        addWindow(court, [value10 + item5, 4.92, .09], .64, 2.12, {
          lit: index5 % 3 === 1 ? "#ffce86" : "#ffae52",
          intensity: .95,
          survives: .03
        });
      }
      for (const item6 of [-.33, 0, .33]) {
        value3.box(.04, 2.12, .03, {
          at: [value10 + item6, 4.92, .1],
          color: "#8a5a34"
        });
      }
      for (const item7 of [4.4, 5.2]) {
        value3.box(1.3, .04, .03, {
          at: [value10, item7, .1],
          color: "#8a5a34"
        });
      }
      for (const item8 of [-1, 1]) {
        patternLayer(court, {
          kind: "shutter",
          size: [1, .072],
          gap: .006
        }, {
          roughness: .7
        }).box(.62, 2.2, .04, {
          at: [value10 + item8 * 1.06, 4.95, .07],
          color: "#2f5a58"
        });
      }
      if (index5 % 2) {
        court.lamps.push({
          at: court.b.world([value10 - 1.4, 5.2, 1.2]),
          color: "#ffb052",
          power: 4,
          range: 6,
          bounce: 0
        });
      }
    }
    buildStallRoof(court, {
      at: [0, 7.15, 2],
      w: value5 + 1.2,
      run: 4.6,
      rise: 2,
      color: "#4a4f62",
      pitch: .3
    });
    court.b.group({
      at: [-3.4, 8.1, -1.3]
    }, () => {
      value6.box(5.6, 2.96, 3, {
        at: [0, 1.48, -1.5],
        color: "#8a5a3c",
        skip: "-y-z",
        seg: 1.2
      });
      for (const item11 of [-1.5, 0, 1.5]) {
        value3.box(1.16, 1.36, .06, {
          at: [item11, 1.5, .02],
          color: "#c8a468",
          skip: "-z"
        });
        addWindow(court, [item11, 1.5, .056], 1, 1.2, {
          lit: item11 ? "#ffb860" : "#ffd9a0",
          intensity: .9,
          survives: .03
        });
        value3.box(.04, 1.2, .03, {
          at: [item11, 1.5, .07],
          color: "#8a5a34",
          skip: "-z"
        });
        value3.box(1, .04, .03, {
          at: [item11, 1.7, .07],
          color: "#8a5a34",
          skip: "-z"
        });
      }
      buildStallRoof(court, {
        at: [0, 2.72, .7],
        w: 6.2,
        run: 3.4,
        rise: 1.3,
        color: "#5a3a3e",
        pitch: .3
      });
      court.lamps.push({
        at: court.b.world([0, 2.2, 1.6]),
        color: "#ffa850",
        power: 5,
        range: 7,
        bounce: 0
      });
    });
    addWaterTower(court, {
      at: [4.3, 8.4, -1.5],
      r: .72,
      h: 1.15,
      legs: .6
    });
    for (const [item9, item10] of [[1.7, 1.5], [2.5, 1.15]]) {
      court.std("metal").lathe([[.17, 0], [.17, item10], [.27, item10 + .02], [.24, item10 + .2], [.05, item10 + .34]], {
        at: [item9, 8.5, -1.6],
        color: "#6a6f78",
        sides: 12
      });
      addSteam(court, {
        at: [item9, 8.8 + item10, -1.6],
        color: "#8a7a80",
        count: 9,
        velocity: [.25, .9, .1],
        size: [.25, 1.9],
        life: 4.6,
        alpha: .17
      });
    }
    for (let index6 = 0; index6 < 12; index6++) {
      value.beam([-ratio + .3 + index6 * ((value5 - .6) / 11), 6.75, .1], [-ratio + .3 + index6 * ((value5 - .6) / 11), 7.02, 1.9], .08, .12, {
        color: marketWood
      });
    }
    for (let index7 = 0; index7 < 11; index7++) {
      options.hang([-ratio + .5 + index7 * ((value5 - 1) / 10), 7, 1.75], {
        r: index7 % 5 === 2 ? .36 : .25,
        drop: .12 + index7 % 2 * .14,
        paper: festivalColors[index7 % 7],
        icon: index7 % 5 === 2 ? "bowl" : undefined,
        shape: index7 % 5 === 2 ? 2.2 : 3.4
      });
    }
    addNeon(court, {
      at: [6.6, 8.9, .6],
      paths: ["M-1.1 0H1.1C1.05 .62 .62 .95 .32 1.02L.28 1.18H-.28L-.32 1.02C-.62 .95 -1.05 .62 -1.1 0Z", "M-.7 -.1C-.7 -.4 -.34 -.4 -.34 -.1M-.16 -.1C-.16 -.44 .26 -.44 .26 -.1", "M.1 -.2L.86 -1.12M.34 -.1L1.12 -.9"],
      colors: ["#ff4a2a", "#ffd27a", "#ffb040"],
      color: "#ff4a2a",
      size: .86,
      back: "#1c1018",
      survives: 1.1,
      team: 1,
      light: 1
    });
  });
}
function buildFarShops(court) {
  buildTenement(court, {
    at: [-29, 0, -16.5],
    ry: Math.PI / 2,
    w: 13,
    floors: 2,
    color: "#6a4a4c",
    shutter: "#3a3f6a",
    roof: "#4a3a44",
    detail: 0,
    shop: "#ffb050",
    lit: .7
  });
  buildTenement(court, {
    at: [36, 0, -19],
    ry: -Math.PI / 2,
    w: 13,
    floors: 2,
    color: "#8a5a3c",
    shutter: "#2f5a58",
    roof: "#4a3a44",
    detail: 0,
    shop: "#ffc87a",
    lit: .7
  });
  for (const [item, item2] of [[-26.5, -15], [33.4, -17.5]]) {
    court.lamps.push({
      at: [item, 4.4, item2],
      color: "#ff8a40",
      power: 8,
      range: 9,
      bounce: 0
    });
  }
}
// Line the positive X street with seeded shopfronts and alternating signs, string lanterns across the road and park three scooters near the entrance.
function assembleNightMarket(court, strings, rig) {
  const rng = court.rng;
  const shopLightColors = ["#ffb050", "#ffd9a0", "#ff7a34", "#ffc87a"];
  const facadeColors2 = ["#3f5a66", "#8a5a3c", "#6a4a5c", "#9a7c52", "#7a3f3a", "#454a78"];
  const shutterColors2 = ["#7a2f28", "#2f5a58", "#b8863c", "#3a3f6a"];
  for (const item of [-1, 1]) {
    let result = item < 0 ? 19.6 : 18.6;
    for (let index = 0; result < 58; index++) {
      const value = rng.range(5, 6.2);
      const value2 = index + (item > 0 ? 3 : 0);
      buildTenement(court, {
        at: [result + value / 2, 0, item < 0 ? -3.6 : 6.6],
        ry: item < 0 ? 0 : Math.PI,
        w: value,
        floors: value2 % 3 === 1 ? 3 : 2,
        color: facadeColors2[value2 % 6],
        shutter: shutterColors2[value2 * 3 % 4],
        roof: "#4a3a44",
        detail: index < 1 ? 2 : index < 4 ? 1 : 0,
        shop: index % 4 === 3 ? null : shopLightColors[value2 % 4],
        awning: [["#2f5a66", "#d8c8a0"], ["#b8322a", "#e8d2a4"], ["#c8842a", "#5a2420"]][value2 % 3],
        balcony: value2 % 2 ? 0 : undefined,
        washing: value2 % 4 === 1,
        lit: .5,
        gable: index ? undefined : item < 0 ? {
          side: -1,
          draw: paintSlowEgg
        } : {
          side: 1,
          draw: paintCatPoster
        }
      });
      const value3 = rig[(index * 2 + (item > 0 ? 1 : 0)) % rig.length];
      addStoreSign(court, [result + .7, 5.5 + rng.range(-.3, .5), item < 0 ? -2.6 : 5.6], [.74, 2.3], value3, {
        ry: -Math.PI / 2,
        ppm: index < 3 ? 100 : 60,
        fx: index === 1 ? "flicker" : undefined,
        lamp: index < 2
      });
      result += value + .05;
    }
  }
  buildTenement(court, {
    at: [65, 0, 1.5],
    ry: -Math.PI / 2,
    w: 13,
    floors: 3,
    color: "#6a4a4c",
    shutter: "#3a3f6a",
    roof: "#4a3a44",
    detail: 0,
    shop: "#ffc87a",
    lit: .8
  });
  court.std("satin").patch([45.9, -.01, 8], [66, -.01, 8], [66, -.01, -5], [45.9, -.01, -5], {
    color: "#1a2440"
  });
  for (let index2 = 18.4; index2 < 34; index2 += 2.2) {
    strings.rope([index2, 6.9, -3.4], [index2 + .3, 6.8, 6.4], {
      gap: .95,
      r: [.19, .27],
      sag: .9,
      papers: festivalColors,
      lod: index2 < 26 ? 0 : 1,
      icons: 5
    });
  }
  for (let index3 = 35.5; index3 < 60; index3 += 3) {
    strings.rope([index3, 6.8, -3.4], [index3, 6.8, 6.4], {
      gap: 1,
      r: [.2, .27],
      sag: 1,
      papers: festivalColors,
      lod: 2,
      rope: false
    });
  }
  for (const item2 of [22, 30, 40, 51]) {
    court.lamps.push({
      at: [item2, 5.4, 1.5],
      color: "#ff7a3a",
      power: 12,
      range: 12,
      bounce: 0
    });
  }
  addHaze(court, {
    at: [50, 4, 1.5],
    size: [15, 10],
    color: "#7a3018",
    alpha: .16
  });
  for (const [item3, item4, item5] of [[46, 6, .1], [60, 9, .26]]) {
    addHalo(court, [item3, 3.4, 1.5], item4, "#ff8232", item5, {
      core: .3,
      survives: .05
    });
  }
  stockCounter(court, {
    at: [23.5, 0, .2],
    ry: Math.PI / 2 + .4,
    color: "#2f5a66",
    shade: ["#d8a23a", "#a8281e"],
    load: "cups"
  });
  [["#b8402c", "#e8c23a"], ["#2f6a70", "#c8322a"], ["#d8a23a", "#3a2a4a"]].forEach(([color, box], index4) => addScooter(court, {
    at: [18.1 + index4 * .95, 0, -5.2 + index4 * .12],
    ry: 1.25 + index4 * .08,
    color,
    box
  }));
  buildTenement(court, {
    at: [19.4, 0, 14.6],
    ry: -Math.PI / 2,
    w: 5.6,
    floors: 2,
    color: "#46627a",
    shutter: "#b8863c",
    roof: "#4a3a44",
    detail: 1,
    shop: "#ffb050",
    awning: ["#b8322a", "#e8d2a4"],
    lit: .6,
    balcony: 0,
    washing: true
  });
  buildTenement(court, {
    at: [19.4, 0, 20.1],
    ry: -Math.PI / 2,
    w: 5.2,
    floors: 1,
    color: "#8f6a48",
    shutter: "#2f5a58",
    roof: "#4a3a44",
    detail: 1,
    shop: null,
    lit: .5
  });
  stackMarketCrates(court, [17.9, 0, 9.9], 4, .3);
  stackMarketCrates(court, [18.5, 0, 10.2], 2, .1);
  addParasol(court, [19.6, 0, 11.6], ["#a8281e", "#e2c890"]);
  addTable(court, {
    at: [19.3, 0, 11.2],
    color: "#6a3a26"
  });
  for (const item6 of [-.7, .7]) {
    addStool(court, {
      at: [19.3 + item6, 0, 11.5],
      color: "#d8a23a"
    });
  }
}
function addFoodCarts(court, options) {
  const value = court.std("wood");
  const value2 = court.std("satin");
  const rng = court.rng;
  for (let index = 0; index < 8; index++) {
    const value3 = -12.3 + index * 3.52;
    const value4 = 9.15 + index % 2 * .05;
    value.box(3.3, .07, .62, {
      at: [value3, .72, value4],
      color: "#3a221c",
      bevel: .012,
      seg: 1.1
    });
    value.box(3.3, .5, .05, {
      at: [value3, .42, value4 - .27],
      color: "#2c1a1c",
      seg: 1.1,
      foot: .4
    });
    for (const item of [-1.5, 1.5]) {
      value.box(.07, .7, .55, {
        at: [value3 + item, .35, value4],
        color: "#2c1a1c",
        foot: .4
      });
    }
    addLightStrip(court, [[value3 - 1.64, .745, value4 - .318], [value3 + 1.64, .745, value4 - .318]], {
      color: bambooGold,
      r: .011,
      intensity: .22,
      survives: 7,
      team: 1
    });
    addLightStrip(court, [[value3 - 1.64, .745, value4 + .318], [value3 + 1.64, .745, value4 + .318]], {
      color: bambooGold,
      r: .009,
      intensity: .12,
      survives: 7,
      team: 1
    });
    if (index % 3 === 1) {
      addBench(court, {
        at: [value3, 0, value4 + .75],
        ry: Math.PI,
        w: 2.2,
        color: "#3a221c"
      });
    }
    for (let index2 = 0; index2 < 4; index2++) {
      if (rng.chance(.6)) {
        value2.lathe([[.035, 0], [.04, .012], [.082, .05], [.092, .066]], {
          at: [value3 - 1.2 + index2 * .75 + rng.gauss() * .1, .756, value4 + rng.gauss() * .12],
          color: rng.pick(["#8a7a62", "#6a2a24", "#2c4a52"]),
          sides: 10
        });
      }
    }
  }
  for (const [item2, item3] of [[-6.9, 2], [6.4, 2], [13.4, 2]]) {
    stackMarketCrates(court, [item2, 0, 10.1], item3, .2);
  }
  buildTenement(court, {
    at: [-19.3, 0, 11.4],
    ry: Math.PI / 2,
    w: 5.4,
    floors: 2,
    color: "#3f5a66",
    shutter: "#b8863c",
    roof: "#4a3a44",
    detail: 1,
    shop: "#ff9a44",
    awning: ["#c8842a", "#5a2420"],
    lit: .6,
    balcony: 0
  });
  buildTenement(court, {
    at: [-19.3, 0, 17.2],
    ry: Math.PI / 2,
    w: 6,
    floors: 3,
    color: "#8a5a3c",
    shutter: "#7a2f28",
    roof: "#4a3a44",
    detail: 1,
    shop: "#ffc87a",
    awning: ["#2f5a66", "#d8c8a0"],
    lit: .5
  });
  let result = -30;
  [["#454a78", 2, null], ["#8a5a3c", 2, "#ffb050"], ["#7a3f3a", 3, "#ffc87a"], ["#3f5a66", 2, null], ["#9a7c52", 2, "#ff8a3c"], ["#6a4a5c", 3, "#ffd9a0"], ["#36585a", 2, null], ["#8f6a48", 2, "#ffb050"], ["#7a3a3a", 2, null], ["#4a5270", 3, "#ffc87a"]].forEach(([color, floors, shop], index3) => {
    const value5 = 5.4 + index3 % 3 * .5;
    buildTenement(court, {
      at: [result + value5 / 2, 0, 22.4],
      ry: Math.PI,
      w: value5,
      floors,
      color,
      shutter: ["#2f5a58", "#c8a468", "#7a2f28", "#3a3f6a"][index3 % 4],
      roof: "#4a3a44",
      detail: Math.abs(result + value5 / 2) > 17 ? 0 : 1,
      shop,
      awning: index3 % 2 ? ["#b8322a", "#e8d2a4"] : ["#2f5a66", "#d8c8a0"],
      lit: .5,
      balcony: index3 % 3 === 1 ? 0 : undefined,
      washing: index3 % 3 === 1
    });
    result += value5 + .05;
  });
  for (const item4 of [18.2, 20.2]) {
    for (const [item5, item6] of [[-22, -11], [-11, 0], [0, 11], [11, 22]]) {
      options.rope([item5, 6.3 + (item4 - 18) * .3, item4], [item6, 6.3 + (item4 - 18) * .3, item4], {
        gap: 1.05,
        r: [.19, .28],
        sag: .95,
        papers: festivalColors,
        lod: 1
      });
    }
  }
  for (const item7 of [-15, -5, 5, 15]) {
    court.lamps.push({
      at: [item7, 5.2, 18.8],
      color: "#ff6a34",
      power: 9,
      range: 10,
      bounce: 0
    });
  }
  stockCounter(court, {
    at: [-9.5, 0, 19.9],
    ry: Math.PI - .15,
    color: "#7a2a22",
    shade: ["#e2c890", "#2f5a66"],
    load: "corn"
  });
  stockCounter(court, {
    at: [8.2, 0, 20],
    ry: Math.PI + .2,
    color: "#3a5a3a",
    shade: ["#a8281e", "#e2c890"],
    load: "steam"
  });
  addBarrel(court, {
    at: [-15.8, 0, 10.2],
    h: .86,
    color: "#5a2a22"
  });
  addPlanter(court, {
    at: [16.2, 0, 11.3],
    size: [.9, .5, .5],
    color: "#4a4450"
  });
}
const archRed = "#7a2a24";
function buildLanternArch(court, z, halfWidth) {
  const value = court.std("metal");
  for (const item of [-halfWidth, halfWidth]) {
    addSteelColumn(court, {
      at: [item, 0, z],
      h: 6.55 - .05,
      w: .46,
      d: .42,
      color: archRed,
      laced: true,
      rivet: false,
      band: {
        h: 1.5,
        color: "#2a1a2a"
      }
    });
    value.sphere(.17, {
      at: [item, 6.55 + .98, z],
      color: bambooGold,
      sides: 12
    });
  }
  addTruss(court, [-halfWidth - .2, 6.55 + .4, z], [halfWidth + .2, 6.55 + .4, z], {
    h: .72,
    w: .42,
    bay: .78,
    color: archRed,
    style: "angle"
  });
  addStringLights(court, {
    path: [[-halfWidth, 6.55 + .02, z + .27], [0, 6.55 + .02, z + .27], [halfWidth, 6.55 + .02, z + .27]],
    sag: .02,
    gap: .42,
    colors: ["#ffc061"],
    size: .042,
    fx: "chase",
    intensity: .8,
    light: .5,
    aura: .8,
    survives: .03
  });
  const value2 = 6.55 + 1.5;
  addSign(court, {
    at: [0, value2, z + .08],
    size: [10.3, 1.42],
    kind: "board",
    depth: .1,
    edge: "#3a1218",
    ppm: 100,
    draw: paintMarketTrim
  });
  addNeon(court, {
    at: [0, value2, z + .2],
    text: "LANTERN ROW",
    size: .86,
    color: "#ffc24e",
    tube: .036,
    intensity: 2.1,
    tracking: .26,
    survives: 1.3,
    team: 1,
    light: .35,
    aura: .55
  });
  addStringLights(court, {
    path: [[-5.2, value2 - .76, z + .2], [5.2, value2 - .76, z + .2]],
    sag: .001,
    gap: .3,
    colors: ["#ff5a30"],
    size: .032,
    fx: "chase",
    intensity: .75,
    light: 0,
    aura: .5,
    cable: "#2a0f16",
    survives: .03
  });
  addStringLights(court, {
    path: [[-5.2, value2 + .76, z + .2], [5.2, value2 + .76, z + .2]],
    sag: .001,
    gap: .3,
    colors: ["#ff5a30"],
    size: .032,
    fx: "chase",
    intensity: .75,
    light: 0,
    aura: .5,
    cable: "#2a0f16",
    survives: .03
  });
  for (const item2 of [-4.4, -1.5, 1.5, 4.4]) {
    value.pipe([item2, 6.55 + .76, z - .02], [item2, value2 + .6, z - .02], .035, {
      color: "#2a1a22",
      sides: 5
    });
  }
}
function paintCentralLantern(ctx, width, height) {
  const linearGradient = ctx.createLinearGradient(0, 0, 0, height);
  linearGradient.addColorStop(0, "#ff4a20");
  linearGradient.addColorStop(.45, "#ee2614");
  linearGradient.addColorStop(1, "#9c100c");
  ctx.fillStyle = linearGradient;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#ffd074";
  ctx.fillRect(0, 0, width, height * .05);
  ctx.fillRect(0, height * .085, width, height * .016);
  ctx.fillRect(0, height * .545, width, height * .02);
  ctx.fillRect(0, height * .9, width, height * .1);
  for (let index = 0; index < 9; index++) {
    drawMarketIcon(ctx, foodIcons[(index * 3 + 1) % 16], (index + .5) / 9 * width, height * .32, height * .33, "#ffdc92", "#ee2a16");
  }
  for (let index2 = 0; index2 < 18; index2++) {
    const value = (index2 + .5) / 18 * width;
    const ratio = width / 38;
    ctx.beginPath();
    ctx.moveTo(value - ratio, height * .9);
    ctx.bezierCurveTo(value - ratio, height * .72, value - ratio * .55, height * .64, value, height * .6);
    ctx.bezierCurveTo(value + ratio * .55, height * .64, value + ratio, height * .72, value + ratio, height * .9);
    ctx.fillStyle = index2 % 2 ? "#ff6a2c" : "#ffa23c";
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(60,4,4,0.34)";
  ctx.lineWidth = height * .008;
  for (const item of [.12, .235, .36, .49, .62, .76]) {
    ctx.beginPath();
    ctx.moveTo(0, height * item);
    ctx.lineTo(width, height * item);
    ctx.stroke();
  }
  for (let index3 = 0; index3 < 18; index3++) {
    ctx.beginPath();
    ctx.moveTo(width * index3 / 18, height * .05);
    ctx.lineTo(width * index3 / 18, height * .9);
    ctx.stroke();
  }
}
const centralRadius = 2.1;
const centralOffset = -1.55;
const envelopeProfile = [[1, 0], [.99, .14], [.965, .34], [.925, .58], [.865, .84], [.78, 1.09], [.67, 1.31], [.545, 1.48], [.43, 1.58], [.37, 1.62], [.355, 1.75], [.37, 1.9]];
// Wrap the sign artwork around two halves of the glowing noodle bowl and return the complete suspended assembly so it can sway about its anchor.
function addGiantLantern(court, at) {
  const glowSettings = {
    survives: 1.15,
    team: 1,
    phase: 0
  };
  return court.part({
    at,
    cast: false
  }, () => {
    const value = allocateSign(court, {
      size: [7.2, 2.4],
      kind: "light",
      ppm: 200,
      draw: paintCentralLantern
    });
    const layer = value.layer;
    const [rect, rect2, rect3, rect4] = value.rect;
    const items = [0];
    for (let index = 1; index < envelopeProfile.length; index++) {
      items.push(items[index - 1] + Math.hypot((envelopeProfile[index][0] - envelopeProfile[index - 1][0]) * centralRadius, envelopeProfile[index][1] - envelopeProfile[index - 1][1]));
    }
    const item = items[items.length - 1];
    const value2 = 24;
    for (const item2 of [0, 1]) {
      layer.begin({
        color: newColor("#ffffff"),
        ...glowSettings
      }, centralOffset - 1.9, centralOffset);
      const vertexCount = layer.vertexCount;
      envelopeProfile.forEach(([item20, item21], index8) => {
        const ratio = items[index8] / item;
        for (let index9 = 0; index9 <= value2; index9++) {
          const value16 = (index9 / value2 - .5) * Math.PI + item2 * Math.PI;
          const cosine2 = Math.cos((index9 / value2 - .5) * Math.PI);
          const value17 = .2 + 1.22 * Math.pow(cosine2, 1.5) * Math.exp(-Math.pow((ratio - .36) * 1.55, 2));
          layer.v(Math.sin(value16) * item20 * centralRadius, centralOffset - item21, Math.cos(value16) * item20 * centralRadius, Math.sin(value16), -.35, Math.cos(value16), rect + (rect3 - rect) * (index9 / value2), rect4 - (rect4 - rect2) * ratio, value17);
        }
      });
      for (let index2 = 0; index2 < envelopeProfile.length - 1; index2++) {
        for (let index3 = 0; index3 < value2; index3++) {
          const value3 = vertexCount + index3 + index2 * (value2 + 1);
          layer.quad(value3 + value2 + 1, value3 + value2 + 2, value3 + 1, value3);
        }
      }
      layer.end();
    }
    const value4 = court.std("glow");
    const apply = (first, second) => ({
      color: newColor(first).multiplyScalar(second),
      ...glowSettings
    });
    value4.torus(centralRadius + .015, .06, {
      at: [0, centralOffset + .01, 0],
      sides: 48,
      tube: 6,
      ...apply("#ffcb6a", 1.15)
    });
    value4.disc(centralRadius * .97, {
      at: [0, centralOffset - .14, 0],
      sides: 32,
      ...apply("#ff8a34", .6)
    });
    for (let index4 = 0; index4 < 18; index4++) {
      const value5 = court.rng.range(-1.35, 1.35);
      const value6 = court.rng.range(.3, 1.45);
      const value7 = Math.sin(value5) * value6 * 1.12;
      const value8 = Math.cos(value5) * value6;
      value4.tube(smoothPath([[value7 - .8, centralOffset - .1, value8 * .7], [value7 - .32, centralOffset + court.rng.range(.14, .42), value8 * .8], [value7 + .27, centralOffset + court.rng.range(.08, .36), value8 * .86], [value7 + .78, centralOffset - .12, value8 * .74]], 10), .056, {
        sides: 5,
        cap: false,
        ...apply("#ffdf9c", court.rng.range(.55, 1))
      });
    }
    for (let index5 = 0; index5 < 4; index5++) {
      const value9 = .36 + index5 * .08;
      const value10 = centralRadius + .05;
      const sine = Math.sin(value9);
      const cosine = Math.cos(value9);
      value4.tube(smoothPath([[sine * (value10 - .6), centralOffset + .05, cosine * (value10 - .6)], [sine * (value10 - .1), centralOffset + .13, cosine * (value10 - .1)], [sine * (value10 + .05), centralOffset - .12, cosine * (value10 + .05)], [sine * (value10 - .03), centralOffset - .5 - index5 % 3 * .24, cosine * (value10 - .03)]], 9), .052, {
        sides: 6,
        ...apply("#ffe2a4", 1)
      });
    }
    for (let index6 = 0; index6 < 10; index6++) {
      const value11 = .5 + (index6 - 4.5) * .056;
      const value12 = .62 + index6 % 3 * .07;
      const value13 = court.rng.gauss() * .14;
      value4.tube(smoothPath([[value11 * 1.05 - .1 + value13, centralOffset + .02, value12], [value11 - .03, centralOffset + .42, value12], [value11 + .03, centralOffset + .86, value12], [value11 + .02, centralOffset + 1.24, value12], [value11 + .07, centralOffset + 1.38, value12 - .12]], 10), .047, {
        sides: 5,
        ...apply("#ffdf9c", .7 + index6 % 3 * .17)
      });
    }
    for (const [item3, item4, item5, item6, item7] of [[.08, 1.12, 2.95, 1.72, .86], [.3, 1.42, 2.8, 2.38, .56]]) {
      value4.tube([[item3, centralOffset + item4, item7], [item5, centralOffset + item6, item7 + .1]], value16 => .034 + value16 * .028, {
        sides: 8,
        ...apply("#e04a22", .75),
        top: newColor("#ffb04a").multiplyScalar(.8)
      });
    }
    for (const [item8, item9, item10, item11] of [[-1.12, .26, 1.12, -.3], [-.46, .2, 1.46, -.06]]) {
      court.b.group({
        at: [item8, centralOffset + item9, item10],
        rot: [-.3, item11 * 1.2, item11]
      }, () => {
        value4.sphere(.4, {
          sides: 16,
          scale: [.86, 1.12, .35],
          ...apply("#fff0d2", .95)
        });
        value4.sphere(.19, {
          at: [0, -.03, .09],
          sides: 12,
          scale: [1, 1, .5],
          ...apply("#ff9a1e", 1.7)
        });
      });
    }
    for (const [item12, item13, item14] of [[1.18, .17, 1.1], [1.5, .27, .8]]) {
      court.b.group({
        at: [item12, centralOffset + item13, item14],
        rot: [1.05, .5, 0]
      }, () => {
        value4.cyl(.32, .32, .05, {
          sides: 18,
          ...apply("#ff3a50", 1)
        });
        value4.cyl(.25, .25, .056, {
          sides: 18,
          ...apply("#ffe9d8", .9)
        });
      });
    }
    for (let index7 = 0; index7 < 10; index7++) {
      const value14 = court.rng.range(-1.2, 1.2);
      value4.torus(.09, .028, {
        at: [Math.sin(value14) * 1.4, centralOffset + .24 + court.rng.range(0, .14), Math.cos(value14) * 1.35],
        rot: [court.rng.range(.6, 1.4), court.rng.range(-1, 1), 0],
        sides: 10,
        tube: 5,
        ...apply("#7ddc58", .85)
      });
    }
    for (const [item15, item16, item17] of [[-1.3, 1.25, 1], [-.72, 1.7, -1], [-.2, 1.2, 1]]) {
      const value15 = centralOffset + .55;
      value4.tube(smoothPath([[item15, value15, .2], [item15 + .2 * item17, value15 + item16 * .28, .2], [item15 - .18 * item17, value15 + item16 * .6, .2], [item15 + .1 * item17, value15 + item16, .2]], 14), value16 => .08 * Math.sin(Math.PI * (.12 + value16 * .86)) + .008, {
        sides: 6,
        ...apply("#ffe6c0", .78)
      });
    }
    for (const item18 of [-1.55, 1.55]) {
      for (const item19 of [-.9, .9]) {
        court.std("metal").pipe([item18 * .66, 0, item19 * .2], [item18, centralOffset + .04, item19], .014, {
          color: "#2a1a1e",
          sides: 4
        });
      }
    }
    addHalo(court, [0, centralOffset - .7, .4], 4.6, "#ff5a22", .13, {
      core: 0,
      survives: 1,
      team: 1
    });
  });
}
function lightGiantLantern(court, at) {
  court.lamps.push({
    at: [at[0], at[1] - 3.9, at[2] + .6],
    color: "#ff8a40",
    power: 13,
    range: 12.5
  });
  court.lamps.push({
    at: [at[0], at[1] - 1.4, at[2] + 2.4],
    color: "#ff6a34",
    power: 7,
    range: 11,
    bounce: 0
  });
  addSteam(court, {
    at: [at[0], at[1] - 1.1, at[2]],
    color: blendColors("#ff9a5a", "#ffd9a8", .5).multiplyScalar(.3),
    count: 14,
    velocity: [.12, .7, .05],
    size: [.7, 2.2],
    life: 5,
    alpha: .12
  });
}
function lanternSupports(hoop) {
  const at = [12.15, 3.62, 0];
  const {
    c: hoop2,
    fixed,
    arm,
    steel: color,
    accent
  } = hoop;
  const color2 = scaleColor(accent, .8);
  hoop2.std("matte").lathe([[.44, 0], [.44, .24], [.4, .3], [.3, .32]], {
    at: [14.35, 0, 0],
    color: "#4a4658",
    sides: 14,
    foot: .4
  });
  fixed.lathe([[.27, .3], [.26, .36], [.14, .4], [.12, .5], [.105, .6]], {
    at: [14.35, 0, 0],
    color,
    sides: 14
  });
  fixed.pipe([14.35, .5, 0], [14.35, 2.55, 0], .095, {
    color,
    sides: 14,
    cap: false
  });
  for (const item of [.62, 1.5, 2.42]) {
    fixed.lathe([[.1, 0], [.128, .03], [.128, .09], [.1, .12]], {
      at: [14.35, item, 0],
      color: color2,
      sides: 14
    });
  }
  for (let index = 0; index < 6; index++) {
    fixed.torus(.099, .011, {
      at: [14.35, 1 + index * .022, 0],
      rot: [Math.PI / 2, 0, 0],
      color: "#5a1a16",
      sides: 12,
      tube: 4
    });
  }
  arm.tube(smoothPath([[14.35, 2.55, 0], [14.35, 3, 0], [14.35 - .18, 3.5, 0], [14.35 - .75, 3.76, 0], [12.9, 3.72, 0], at], 20), .08, {
    color,
    sides: 12
  });
  arm.sphere(.12, {
    at,
    color: color2,
    sides: 12
  });
  arm.tube(smoothPath([[14.35 - .04, 2.72, 0], [14.35 - .36, 2.98, 0], [14.35 - .86, 3.22, 0], [14.35 - 1.12, 3.5, 0], [14.35 - .98, 3.68, 0], [14.35 - .78, 3.6, 0], [14.35 - .82, 3.44, 0], [14.35 - .95, 3.46, 0]], 22), value => .034 - value * .012, {
    color,
    sides: 8
  });
  arm.sphere(.042, {
    at: [14.35 - .95, 3.46, 0],
    color: color2,
    sides: 8
  });
  arm.pipe([14.35, 2.95, 0], [14.35, 4.12, 0], .05, {
    color,
    sides: 10,
    r1: .03
  });
  arm.sphere(.075, {
    at: [14.35, 4.16, 0],
    color: color2,
    sides: 10
  });
  for (const item2 of [-.36, .36]) {
    arm.box(.05, .06, 1.73, {
      at: [11.58, 3.45 + item2, 0],
      color
    });
    for (const item3 of [-.72, .72]) {
      arm.pipe([11.58, 3.45 + item2, item3], at, .026, {
        color,
        sides: 6
      });
    }
  }
  for (const item4 of [-.72, .72]) {
    arm.box(.05, .99, .06, {
      at: [11.58, 3.45, item4],
      color
    });
  }
  hoop2.std("satin").lathe([[.17, .62], [.185, .68], [.185, 1.42], [.17, 1.48]], {
    at: [14.35, 0, 0],
    color: "#7a1f1c",
    sides: 14
  });
  return [14.35, 2.6, 0];
}
const lanternLook = {
  key: {
    color: "#ffe6cc",
    intensity: 2.2,
    dir: [-.42, .86, .5]
  },
  fill: {
    color: "#ff5a30",
    intensity: 1.1,
    dir: [.3, .06, -.95]
  },
  hemi: {
    sky: "#3a56b8",
    ground: "#3a1a28",
    intensity: 2.8
  },
  fog: {
    color: "#10132c",
    near: 18,
    far: 95
  },
  envIntensity: .35,
  rim: {
    color: "#ff7a44",
    intensity: .7
  },
  exposure: 1.1,
  bloom: {
    strength: .75,
    threshold: .9,
    radius: .72
  },
  grade: {
    ...neutralGrade,
    contrast: 1.08,
    saturation: .92,
    shadowTint: "#1a2c50",
    highlightTint: "#ffdcb4",
    split: .15,
    vignette: .26,
    grain: .14
  }
};
const frontStallsZ = -11.4;
const rearStallsZ = -15.6;
const backStreetZ = -17.4;
const centralLightPost = [0, 6.55, rearStallsZ];
const wireColumns = [-13.8, -9.9, -5.7, 5.7, 9.9, 13.8];
const wireHeight = 5.15;
const wireColors = ["red", "red", "gold", "red", "rose", "red", "cream", "red", "gold", "red", "rose"];
const crossWireColors = ["gold", "red", "cream", "gold", "rose", "red", "gold"];
const marketCrowd = {
  tops: ["#2b2438", "#3a2030", "#1f2a4a", "#5a2a2a", "#6a5a48", "#2a3a44", "#8a3a2a", "#3a3350", "#a07a4a", "#22202e", "#7a2f3a", "#40485a"],
  bottoms: ["#16131e", "#1d1a2a", "#22263a", "#2a2026", "#191722"],
  accents: [lanternRed, lanternGold, ricePaper, "#4a7a8a", jadeLight],
  garments: {
    jacket: 3,
    hoodie: 3,
    puffer: 2,
    coat: 1.6,
    track: 1.6,
    longsleeve: 1.4,
    varsity: 1,
    tee: 1,
    jersey: .8,
    shirt: .8,
    vest: .6
  },
  legs: {
    pants: 5,
    baggy: 2,
    skirt: .8,
    leggings: 1
  },
  headgear: {
    none: 5,
    cap: 1.4,
    beanie: 1.6,
    hood: 2,
    bucket: .8,
    scarf: .8,
    durag: .7,
    headphones: .6
  },
  signs: ["EAT/FIRST", "ONE MORE/BOWL", "NOT IN/MY SOUP", "YOU CALL/THAT HOT?", "RAIN/CHECK", "BRICK/OVEN", "SLURP OR/SIT DOWN", "SOGGY/JUMPER"],
  level: .6,
  rim: {
    color: "#ff9a50",
    amount: .65
  },
  rush: {
    wall: -8.62,
    high: 4.2
  },
  zones: [{
    kind: "stand",
    a: [-16.4, 0, -9.35],
    b: [-11, 0, -9.35],
    rows: 2
  }, {
    kind: "seat",
    a: [-10.8, 0, -9.35],
    b: [-7, 0, -9.35],
    rows: 1
  }, {
    kind: "stand",
    a: [-6.6, 0, -9.35],
    b: [-2, 0, -9.35],
    rows: 2
  }, {
    kind: "stand",
    a: [2, 0, -9.35],
    b: [6.6, 0, -9.35],
    rows: 2
  }, {
    kind: "seat",
    a: [7, 0, -9.35],
    b: [10.8, 0, -9.35],
    rows: 1
  }, {
    kind: "stand",
    a: [11, 0, -9.35],
    b: [16.4, 0, -9.35],
    rows: 2
  }, {
    kind: "stand",
    a: [15.3, 0, -7.4],
    b: [15.3, 0, -1.6],
    rows: 2
  }, {
    kind: "stand",
    a: [15.3, 0, 1.6],
    b: [15.3, 0, 8],
    rows: 2
  }, {
    kind: "stand",
    a: [-15.3, 0, 8],
    b: [-15.3, 0, 1.6],
    rows: 2
  }, {
    kind: "stand",
    a: [-15.3, 0, -1.6],
    b: [-15.3, 0, -7.4],
    rows: 2
  }, {
    kind: "seat",
    a: [-21.15, .1, 7.4],
    b: [-21.15, .1, -8],
    rows: 1,
    detail: 1,
    fill: .8,
    spacing: 1.2
  }, {
    kind: "stand",
    a: [13, 0, 17.9],
    b: [-13, 0, 17.9],
    rows: 1,
    detail: 2,
    fill: .7,
    spacing: .75
  }]
};
const foodStand = (text, subtitle, icon, bg, fg, accent) => ({
  text,
  second: subtitle,
  icon,
  bg,
  fg,
  accent
});
const marketStands = [foodStand("THE SLOW EGG", undefined, "egg", "#ffb23c", "#4a1416"), foodStand("TWO SPOONS", undefined, "spoons", "#c4261c", "#ffdf9c"), foodStand("FISH O’CLOCK", undefined, "fish", "#1f6f7a", "#ffe6b0"), foodStand("LATE BUNS", undefined, "bun", "#ffd98a", "#7a1f1a"), foodStand("KETTLE & CO", undefined, "kettle", "#7a1a2c", "#ffc25a"), foodStand("DUMPLING LAW", undefined, "dumpling", "#e8402a", "#fff0cc"), foodStand("NIGHT CORN", undefined, "corn", "#ffc23a", "#3a1a10"), foodStand("KEYS, SOUP", undefined, "key", "#254a7a", "#ffd98a"), foodStand("CAT UPSTAIRS", undefined, "cat", "#f0dcb4", "#a8241c"), foodStand("LAST CALL", undefined, "cup", "#b8321f", "#ffe2a8")];
const streetModules = Array.from({
  length: 11
}, (first, second) => [second % 2 ? .104 : .088, second * .0115]);
// Place 12 advertising boards along the stall side and seven along each end, continuing the sign sequence around the corners and leaving the centre fence span free of fabric strips.
function addMarketFence(court) {
  const wood = court.std("wood");
  const satin = court.std("satin");
  const meshColor = "#8a6f4e";
  const fenceMesh = fenceLayer(court, {
    mesh: .15,
    gauge: .0065
  });
  let boardIndex = 0;
  const buildBoardRun = (value2, value3, ry, value4, value5) => court.b.group({
    at: [value2, 0, value3],
    ry
  }, () => {
    const ratio = value4 / value5;
    for (let index2 = 0; index2 < value5; index2++) {
      const value6 = (index2 + .5) * ratio;
      const stallName = stallNames[(boardIndex * 7 + 2) % stallNames.length];
      addSign(court, {
        at: [value6, .5, 0],
        size: [ratio - .1, .8],
        kind: "board",
        depth: .05,
        edge: "#2a1a1c",
        ppm: 150,
        draw: drawPriceCard(stallName, boardIndex % 2 > 0)
      });
      wood.box(.1, .98, .1, {
        at: [value6 - ratio / 2, .49, -.02],
        color: "#5a3a28",
        foot: .4
      });
      boardIndex++;
    }
    wood.box(.1, .98, .1, {
      at: [value4, .49, -.02],
      color: "#5a3a28",
      foot: .4
    });
    wood.box(value4 + .1, .05, .13, {
      at: [value4 / 2, .945, 0],
      color: "#6a4630",
      bevel: .01,
      seg: 1.1
    });
    addLightStrip(court, [[0, .975, .055], [value4, .975, .055]], {
      color: bambooGold,
      r: .009,
      intensity: .3,
      survives: 4.5,
      team: 1
    });
  });
  buildBoardRun(-13.95, -8.56, 0, 27.9, 12);
  buildBoardRun(-13.95, 8.55, Math.PI / 2, 17.1, 7);
  buildBoardRun(13.95, -8.55, -Math.PI / 2, 17.1, 7);
  const buildPost = (x, y, z) => {
    wood.cyl(.085, .07, z, {
      at: [x, 0, y],
      color: "#6a4430",
      sides: 8,
      foot: .4
    });
    for (const [item3, item4] of [[1.35, lanternRed], [z - .5, bambooGold]]) {
      satin.lathe(streetModules, {
        at: [x, item3, y],
        color: scaleColor(item4, .6),
        sides: 8
      });
    }
    satin.sphere(.1, {
      at: [x, z + .05, y],
      color: bambooGold,
      sides: 8
    });
  };
  for (const wireColumn of wireColumns) {
    buildPost(wireColumn, -8.74, wireHeight);
  }
  for (let index = 0; index < wireColumns.length - 1; index++) {
    const wireColumn2 = wireColumns[index];
    const wireColumn3 = wireColumns[index + 1];
    fenceMesh.patch([wireColumn2, .95, -8.64], [wireColumn3, .95, -8.64], [wireColumn3, 4.2, -8.64], [wireColumn2, 4.2, -8.64], {
      color: meshColor,
      rect: [wireColumn2, 0, wireColumn3, 3.25]
    });
    court.std("matte").tube([[wireColumn2, 4.2, -8.64], [(wireColumn2 + wireColumn3) / 2, 4.16, -8.64], [wireColumn3, 4.2, -8.64]], .015, {
      color: meshColor,
      sides: 4,
      cap: false
    });
    if (index !== 2) {
      stringFlags(court, [wireColumn2 + .12, 4.19, -8.61], [wireColumn3 - .12, 4.19, -8.61]);
    }
  }
  for (const item of [-1, 1]) {
    const value = item * 13.99;
    for (const item2 of [-4.3, 4.3, 8.65]) {
      buildPost(value + item * .1, item2, 4.3);
    }
    fenceMesh.patch([value, .95, 8.6], [value, .95, -8.6], [value, 3.6, -8.6], [value, 3.6, 8.6], {
      color: meshColor,
      rect: [0, 0, 17.2, 2.65]
    });
    court.std("matte").tube([[value, 3.6, 8.6], [value, 3.57, 4.3], [value, 3.6, 0], [value, 3.57, -4.3], [value, 3.6, -8.6]], .015, {
      color: meshColor,
      sides: 4,
      cap: false
    });
  }
}
// Span the fence and stalls with lanterns on either side of the central gap, add individual icon lanterns and omit the cable geometry on the most distant cross-street strings.
function lightMarketStreets(court, strings) {
  const stallSideSpans = [[-24, -3.1], [3.1, 24]];
  for (let index = 0; index < wireColumns.length - 1; index++) {
    if (index !== 2) {
      strings.rope([wireColumns[index], wireHeight - .08, -8.78], [wireColumns[index + 1], wireHeight - .08, -8.78], {
        gap: .62,
        r: [.13, .18],
        sag: .5,
        papers: wireColors,
        icons: 4,
        drop: [.03, .12]
      });
    }
  }
  for (const [stallSideSpan, stallSideSpan2] of stallSideSpans) {
    const value = Math.sign(stallSideSpan + stallSideSpan2);
    const apply = value2 => stallSideSpan + (stallSideSpan2 - stallSideSpan) * value2;
    for (const [item, item2, sag, gap, item3] of [[-10.6, 6.2, .85, .82, [.19, .27]], [-12.5, 6.75, .9, .86, [.2, .3]], [-14.3, 7.3, .8, .9, [.2, .3]]]) {
      for (const [item4, item5] of [[0, .36], [.36, .7], [.7, 1]]) {
        strings.rope([apply(item4), item2, item], [apply(item5), item2, item], {
          gap,
          r: item3,
          sag,
          papers: value > 0 ? wireColors : [...wireColors].reverse(),
          icons: 5,
          lod: item > -11 && Math.abs(apply((item4 + item5) / 2)) < 15 ? 0 : 1
        });
      }
    }
  }
  for (const [item6, item7, item8, item9, icon] of [[-4.6, 7, -13.2, .44, "cat"], [5, 7.2, -13.4, .46, "fish"], [10.9, 6.7, -12, .42, "bowl"], [-11, 6.7, -12.1, .42, "chilli"], [17.6, 7, -13, .46, "kettle"], [-17.4, 7, -13, .46, "dumpling"]]) {
    strings.hang([item6, item7, item8], {
      r: item9,
      drop: .3,
      paper: item6 < 0 ? "gold" : "cream",
      icon,
      tall: .9
    });
  }
  for (const wireColumn of wireColumns) {
    court.std("metal").tube([[wireColumn, 4.9, -8.74], [wireColumn, 5.02, -8.5], [wireColumn, 4.98, -8.3]], .014, {
      color: "#1c1219",
      sides: 5
    });
    strings.hang([wireColumn, 4.98, -8.3], {
      r: .24,
      drop: .1,
      paper: "red",
      shape: 3.6,
      tall: 1.15
    });
  }
  for (const item10 of [-1, 1]) {
    for (const [item11, item12, drop] of [[13, .15, .16], [13.62, .19, .3]]) {
      strings.hang([item10 * item11, 3.68, 0], {
        r: item12,
        drop,
        paper: item12 > .17 ? "red" : "gold",
        shape: 2.4
      });
    }
  }
  for (const wireColumn2 of wireColumns) {
    strings.rope([wireColumn2, wireHeight, -8.8], [wireColumn2 * 1.12, 8, -17.2], {
      gap: 1,
      r: [.16, .24],
      sag: .7,
      papers: crossWireColors,
      lod: 1
    });
  }
  for (let index2 = -18; index2 > -36; index2 -= 2.1) {
    strings.rope([-6.6, 7.2, index2], [6.6, 7.1, index2 + .3], {
      gap: .9,
      r: [.19, .27],
      sag: 1,
      papers: wireColors,
      lod: 1,
      icons: 6
    });
  }
  for (let index3 = -37; index3 > -72; index3 -= 3) {
    strings.rope([-6, 7, index3], [6, 7, index3], {
      gap: .95,
      r: [.2, .27],
      sag: 1.1,
      papers: crossWireColors,
      lod: 2,
      rope: false
    });
  }
}
// Place eight stalls in pairs from the centre out at z = -11.4 m, collect their ten cooks in order and frame the receding street with the Lantern Row gate and shopfronts.
function buildStreetFront(court, strings, rig, options) {
  const stallPosition = value => [value, 0, frontStallsZ];
  options.push(...buildFoodStall(court, strings, {
    at: stallPosition(-8.9),
    sign: foodStand("SECOND DINNER", "NOODLES TILL THE POT IS EMPTY", "bowl", "#d8301c", "#ffe6b4", "#ffc24e"),
    roof: "stripe",
    colors: ["#c8322a", "#ead7ae"],
    light: "#ffb052",
    power: 7.5,
    food: "noodle",
    tiles: "#2b5f5c",
    menu: [["bowl", "4.-"], ["egg", "1.-"], ["chilli", "0.50"]],
    cooks: [{
      x: -.55,
      skin: "#c98d62",
      shirt: "#e6dcc8",
      apron: "#b8322a",
      hat: "band",
      hatColor: "#e8b23a",
      job: "ladle"
    }, {
      x: .85,
      skin: "#8a5a3c",
      shirt: "#2f4a5e",
      apron: "#e2d6bc",
      hat: "bun",
      hatColor: "#c8322a",
      job: "wok",
      h: .95
    }]
  }), ...buildFoodStall(court, strings, {
    at: stallPosition(8.9),
    sign: foodStand("BIG BATCH", "ONE POT. EVERYBODY.", "flame", "#ffb636", "#5a1414", "#a81f18"),
    roof: "tile",
    colors: ["#7a3a34", "#e8b23a"],
    light: "#ffa648",
    power: 7.5,
    food: "grill",
    menu: [["skewer", "2.-"], ["corn", "1.50"], ["cup", "1.-"]],
    cooks: [{
      x: -.6,
      skin: "#6a4028",
      shirt: "#b8322a",
      apron: "#1f1a22",
      hat: "bald",
      hatColor: "#000000",
      job: "fan",
      h: 1.08
    }, {
      x: .75,
      skin: "#d8a27a",
      shirt: "#e2d6bc",
      apron: "#7a2a24",
      hat: "paper",
      hatColor: "#efe6d0",
      job: "chop"
    }]
  }), ...buildFoodStall(court, strings, {
    at: stallPosition(-12.6),
    sign: foodStand("STEAM DEPT.", "DUMPLINGS & RELATED MATTERS", "dumpling", "#f2dcae", "#7a1d1a", "#c8322a"),
    roof: "tile",
    colors: ["#3f5358", "#c8322a"],
    light: "#ffc27a",
    food: "steamer",
    tiles: "#7f8f78",
    menu: [["dumpling", "3.-"], ["bun", "2.-"]],
    cooks: [{
      x: .2,
      skin: "#dba980",
      shirt: "#dfe2e0",
      apron: "#dfe2e0",
      hat: "cap",
      hatColor: "#c8322a",
      job: "ladle"
    }]
  }), ...buildFoodStall(court, strings, {
    at: stallPosition(12.6),
    sign: foodStand("GOOD BURNT THINGS", undefined, "skewer", "#a81f1a", "#ffd98a", "#ffb23c"),
    roof: "stripe",
    colors: ["#c8882a", "#6a1f1f"],
    light: "#ff9a3c",
    food: "grill",
    menu: [["skewer", "2.50"], ["chilli", "0.-"]],
    cooks: [{
      x: .1,
      skin: "#a5714c",
      shirt: "#22202c",
      apron: "#c8882a",
      hat: "band",
      hatColor: "#efe6d0",
      job: "fan"
    }]
  }), ...buildFoodStall(court, strings, {
    at: stallPosition(-16.4),
    sign: foodStand("CORN, PROBABLY", undefined, "corn", "#ffc23a", "#4a1c10", "#7a2a14"),
    roof: "tarp",
    colors: ["#2f5f66", "#2f5f66"],
    light: "#ffb85c",
    food: "corn",
    menu: [["corn", "1.50"]],
    plain: true,
    cooks: [{
      x: .1,
      skin: "#7a4c30",
      shirt: "#e0b040",
      apron: "#2f5f66",
      hat: "cap",
      hatColor: "#2f5f66",
      job: "fan"
    }]
  }), ...buildFoodStall(court, strings, {
    at: stallPosition(16.4),
    sign: foodStand("COLD SPOT", "SHAVED ICE, SHORT TEMPER", "ice", "#8fe8d4", "#123c46", "#0f5a5e"),
    roof: "stripe",
    colors: ["#bfeee0", "#2f7f80"],
    light: "#a8f0dc",
    power: 5.5,
    food: "ice",
    tiles: "#a8c4bc",
    menu: [["ice", "2.-"]],
    cooks: [{
      x: .3,
      skin: "#e0b494",
      shirt: "#2f7f80",
      apron: "#e8f2ee",
      hat: "bun",
      hatColor: "#000000",
      job: "wave"
    }]
  }), ...buildFoodStall(court, strings, {
    at: stallPosition(-20.2),
    sign: foodStand("UMBRELLAS", "ALSO KEYS", "umbrella", "#c8322a", "#ffe6b4", "#ffc24e"),
    roof: "stripe",
    colors: ["#31406e", "#d8c8a0"],
    light: "#ffc27a",
    food: "keys",
    plain: true,
    cooks: [{
      x: -.3,
      skin: "#caa07a",
      shirt: "#4a4058",
      apron: "#8a5a3a",
      hat: "cap",
      hatColor: "#4a4058",
      job: "chop"
    }]
  }), ...buildFoodStall(court, strings, {
    at: stallPosition(20.2),
    sign: foodStand("THE LATE KETTLE", undefined, "kettle", "#7a1a2c", "#ffcf7a", "#ffb23c"),
    roof: "tarp",
    colors: ["#7a2a3a", "#7a2a3a"],
    light: "#ffb052",
    food: "tea",
    plain: true,
    cooks: [{
      x: .2,
      skin: "#6a4028",
      shirt: "#7a2a3a",
      apron: "#d8b070",
      hat: "bun",
      hatColor: "#000000",
      job: "ladle"
    }]
  }));
  buildLanternArch(court, rearStallsZ, 7);
  const buildShopfrontRow = (x, y, z) => {
    let result = x;
    for (const item of z) {
      buildTenement(court, {
        ...item,
        at: [result + y * item.w / 2, 0, backStreetZ],
        detail: 2
      });
      result += y * (item.w + .04);
    }
  };
  buildShopfrontRow(7.6, 1, [{
    w: 5.6,
    floors: 2,
    color: "#9a6a42",
    shutter: "#2f5a58",
    balcony: 0,
    lit: .6,
    washing: true,
    gable: {
      side: -1,
      draw: drawWindowSign("HOT", "HOTTER", ["chilli", "flame"], "#5a1c1c", "#d8a24e"),
      light: null
    }
  }, {
    w: 5.2,
    floors: 3,
    color: "#6f3a3c",
    shutter: "#c8a468",
    balcony: 1,
    lit: .5
  }, {
    w: 5.8,
    floors: 2,
    color: "#46627a",
    shutter: "#7a2f28",
    balcony: 0,
    lit: .55,
    washing: true
  }, {
    w: 5.4,
    floors: 1,
    color: "#8f7248",
    shutter: "#3a3f6a",
    lit: .5
  }]);
  buildShopfrontRow(-7.6, -1, [{
    w: 5.4,
    floors: 3,
    color: "#4e5468",
    shutter: "#b8863c",
    balcony: 1,
    lit: .55,
    washing: true,
    gable: {
      side: 1,
      draw: drawWindowSign("EAT", "THEN PLAY", ["bowl", "dumpling", "egg"], "#1f4448", "#d8b878"),
      light: null
    }
  }, {
    w: 5.8,
    floors: 2,
    color: "#8a4a3a",
    shutter: "#2f5a58",
    balcony: 0,
    lit: .6
  }, {
    w: 5.2,
    floors: 2,
    color: "#a07c50",
    shutter: "#6a2f3a",
    lit: .5,
    balcony: 1
  }, {
    w: 5.6,
    floors: 1,
    color: "#3f5a5c",
    shutter: "#8a5a2a",
    lit: .5
  }]);
  buildCentralMarket(court, rig);
}
function buildCentralMarket(court, options) {
  furnishStreet(court, {
    half: 7.4,
    narrow: 1.4,
    from: -23.4,
    to: -74,
    signs: marketStands
  });
  buildTenement(court, {
    at: [0, 0, -78],
    w: 13,
    floors: 3,
    color: "#6a4a4c",
    shutter: "#3a3f6a",
    detail: 0,
    shop: "#ffc87a",
    lit: .8
  });
  stockCounter(court, {
    at: [-3.1, 0, -20.6],
    ry: .25,
    color: "#7a2a22",
    shade: ["#c8322a", "#ecd9a8"],
    load: "steam"
  });
  stockCounter(court, {
    at: [3.7, 0, -26],
    ry: -.3,
    color: "#2f5a5a",
    shade: ["#e0a23a", "#5a1f24"],
    load: "corn"
  });
  stockCounter(court, {
    at: [-2.6, 0, -34],
    ry: .2,
    color: "#5a3a2a",
    shade: ["#2f6a70", "#ecd9a8"],
    load: "cups"
  });
  stockCounter(court, {
    at: [3.2, 0, -43],
    ry: -.2,
    color: "#7a2a22",
    shade: ["#c8322a", "#e0a23a"],
    load: "steam"
  });
  addHaze(court, {
    at: [0, 4.4, -52],
    size: [16, 10],
    color: "#7a3018",
    alpha: .16
  });
  for (const [item, item2, item3] of [[-42, 6, .08], [-56, 9, .12]]) {
    addHalo(court, [0, 3.4, item], item2, "#ff8232", item3, {
      core: .3,
      survives: .05
    });
  }
  options.hang([.9, 8.4, -50], {
    r: 2.4,
    tall: .97,
    drop: .5,
    paper: "moon",
    shape: 2
  });
  addHalo(court, [.9, 5.2, -49], 7.5, "#ffb868", .15, {
    core: 0,
    survives: .03
  });
}
const wetSlabsGLSL = `{
  // Low places that have not drained. They lie where the bowl stands upside down for the street and broadcast cameras.
  float low = min( length( ( P - vec2( 2.7, 0.3 ) ) / vec2( 2.0, 1.25 ) ), min( length( ( P - vec2( -3.1, 0.2 ) ) / vec2( 2.1, 1.2 ) ), length( ( P - vec2( 0.7, -3.0 ) ) / vec2( 2.4, 1.1 ) ) ) );
  float pool = smoothstep( 0.10, 0.17, 1.0 - low + ( kNoise( P * 1.1 + 7.0 ) - 0.5 ) * 0.75 + ( kNoise( P * 3.7 ) - 0.5 ) * 0.16 );
  diffuseColor.rgb *= 1.0 - 0.4 * pool * ( 1.0 - fPud ); fPud = max( fPud, pool ); fN = normalize( mix( fN, vec3( 0.0, 1.0, 0.0 ), pool * 0.85 ) ); fRough = mix( fRough, 0.03, pool );
  float row = floor( P.y / uLay.y ), wob = kHash( row + 2.0 ), cx = P.x / uLay.x + wob * 7.0; cx += sin( cx * 2.1 + wob * 20.0 ) * 0.16;
  vec2 lc = vec2( fract( cx ), fract( P.y / uLay.y ) ); lc = min( lc, 1.0 - lc ) * uLay.xy;
  float edge = min( lc.x, lc.y ) + ( kNoise( P * 4.0 ) - 0.5 ) * 0.12, dish = smoothstep( 0.0, 0.09, edge ) * ( 1.0 - fPud );
  float full = smoothstep( 0.42, 0.70, fCell.y * 0.5 + mac.r * 0.6 - 0.08 * mid ) * dish, dry = covL * 0.75 + cov * 0.25;
  fRough = mix( mix( fRough, 0.42, dish * 0.6 ), 0.045, full * ( 1.0 - covL * 0.6 ) );
  fRough = mix( fRough, 0.5, dry * ( 1.0 - 0.75 * fPud ) );
  fPud = max( fPud, full * 0.7 );
  diffuseColor.rgb *= 1.0 - 0.25 * full;
  ${PuddleRipples.body}
}`;
// Build the rain-soaked night court with seed 1140, finish the hanging lanterns after placing the streets and register frame and play reactions on this court instance.
const buildLanternRow = context => {
  const ripples = new PuddleRipples();
  return buildCourtFromSpec(context, {
    id: "lantern",
    look: lanternLook,
    seed: 1140,
    landmark: [0, 4.3, rearStallsZ],
    sky: {
      ...skyPresets.night,
      zenith: "#040a20",
      mid: "#08163a",
      horizon: "#15224c",
      nadir: "#0a0a14",
      glow: {
        color: "#ff7a3a",
        amount: .2,
        height: .16,
        dir: [0, 0, -1],
        spread: 1.4
      },
      stars: .1,
      moon: undefined,
      clouds: [{
        kind: "high",
        color: "#172c5c",
        shade: "#050c22",
        rim: "#3a4f86",
        rimK: .22,
        amount: .55,
        soft: .7,
        base: .05,
        opacity: .85
      }]
    },
    floor: {
      surface: "stone",
      color: "#34587a",
      size: [92, 150],
      layout: {
        kind: "slabs",
        size: [1.15, .7],
        gap: .014,
        vary: .2,
        gapColor: "#0a0c16"
      },
      paint: {
        key: {
          color: "#7a2026",
          alpha: .9
        },
        inside: {
          color: "#1d2850",
          alpha: .4
        },
        lines: "#f4e2b4"
      },
      lineWidth: .075,
      wear: .26,
      cracks: .2,
      stains: .3,
      scuffs: .2,
      tone: .3,
      damp: 1,
      puddles: .34,
      calm: 1,
      ripples: .4,
      reflect: .42,
      blur: .5,
      streak: .6,
      fresnel: 3,
      sheen: .03,
      mural: {
        draw: paintMarketFloor,
        px: 4096,
        area: [27.4, 16.8],
        opacity: .94,
        edges: .55
      },
      glsl: {
        head: PuddleRipples.head,
        body: wetSlabsGLSL,
        uniforms: ripples.uniforms
      },
      box: {
        min: [-22, 0, -17],
        max: [22, 10, 18],
        at: [0, 2.6, 0]
      }
    },
    hoops: {
      support: lanternSupports,
      board: "wood",
      boardColor: ricePaper,
      boardLines: "#9c2420",
      steel: "#a8281e",
      accent: bambooGold,
      decal: paintMarketBoard,
      net: {
        kind: "nylon",
        color: "#efe2c6",
        tip: lanternRed
      }
    },
    crowd: marketCrowd,
    style: {
      wet: .3,
      backlight: {
        color: "#ff7a3a",
        amount: .16
      }
    },
    build(court) {
      const streetRig = new MarketRig(court);
      const lanterns = new LanternStrings(court, [centralLightPost[0], centralLightPost[2]]);
      const cooks = [];
      court.root.getObjectByName("signs")?.material.color.set("#a08468");
      addMarketFence(court);
      buildStreetFront(court, streetRig, lanterns, cooks);
      addMarketArcade(court, lanterns);
      assembleNightMarket(court, lanterns, marketStands);
      addFoodCarts(court, lanterns);
      buildFarShops(court);
      lightMarketStreets(court, lanterns);
      const suspendedBowl = addGiantLantern(court, centralLightPost);
      lightGiantLantern(court, centralLightPost);
      lanterns.finish();
      addScoreboard(court, {
        at: [4.75, 4.75, rearStallsZ + .3],
        size: [2.3, 1.15],
        style: "flip",
        case: "#4a151a",
        colors: ["#ff8a1f", "#4fc3ff", lanternGold]
      });
      for (const item of [3.85, 5.65]) {
        court.std("metal").pipe([item, 5.4, rearStallsZ + .25], [item, 6.6, rearStallsZ + .1], .02, {
          color: "#1c1219",
          sides: 5
        });
      }
      for (const [item2, item3, item4, count, item5] of [[7.2, 3.6, -13.9, 14, 1], [-10.8, 3.4, -13.9, 14, 1], [2.4, 0, -13.2, 10, .5], [-4.8, 0, -17.5, 9, .6], [15, 3.4, -13.9, 10, .9]]) {
        addSteam(court, {
          at: [item2, item3, item4],
          color: "#a8664a",
          count,
          velocity: [.16, .95, .05],
          size: [.35, 2.3],
          life: 5,
          alpha: .17 * item5
        });
      }
      for (let index = -21; index <= 21; index += 6) {
        court.lamps.push({
          at: [index, 5.9, -12.4],
          color: "#ff5a2a",
          power: 5,
          range: 8,
          bounce: 0
        });
      }
      for (const item6 of [-20, -27, -35, -45, -57]) {
        court.lamps.push({
          at: [0, 5.6, item6],
          color: "#ff7a3a",
          power: 14,
          range: 13,
          bounce: 0
        });
      }
      addParticles(court, {
        kind: "rain",
        count: 1100,
        color: "#8a9ad8",
        color2: "#ffb27a",
        velocity: [.5, -9.5, .15]
      });
      addSkyline(court, {
        radius: [94, 150],
        layers: 3,
        arc: [-140, 140],
        height: [16, 40],
        width: [8, 18],
        color: "#0a0f22",
        haze: {
          color: "#14204a",
          amount: .5
        },
        lit: .3,
        glow: .5,
        windows: ["#ff9a48", "#ffc27a", "#d8a888"]
      });
      const cats = [];
      const placeCat = (at, y, z = 0) => court.b.group({
        at,
        ry: z,
        scale: 1.3
      }, () => cats.push(addCat(court, streetRig, {
        ...y,
        yaw: z
      })));
      placeCat([10.1, 3.93, frontStallsZ + .72], {
        color: "#d8853a",
        belly: "#f4e6cc"
      }, -.1);
      placeCat([14.2, 3.93, frontStallsZ + .72], {
        color: "#2a2630",
        belly: "#d8cfc0",
        lie: true
      }, .3);
      placeCat([-11.4, 3.95, frontStallsZ + .72], {
        color: "#cfc6b8",
        belly: "#f4eee2"
      }, -.1);
      placeCat([-7.7, 3.93, frontStallsZ + .72], {
        color: "#c87a34",
        belly: "#efe0c4",
        lie: true
      }, -.3);
      placeCat([-18.9 + 2.3, 7.25, -5.2], {
        color: "#b8642c",
        belly: "#f0dcc0"
      }, Math.PI / 2);
      const umbrellas = [];
      const umbrellaPalettes = [["#a8281e", "#d8c296"], ["#22406a", "#2f6a78"], ["#d89a30", "#7a2a20"], ["#2f6a60", "#d8c296"], ["#5a2430", "#c8a468"], ["#1c2c48", "#24465a"], ["#c8b48a", "#a8281e"]];
      [[-15.2, -10.25], [-12.9, -10.3], [-5.7, -10.2], [-3.3, -10.3], [3.2, -10.3], [5.4, -10.2], [12.3, -10.3], [14.4, -10.2], [16.2, -5.6], [16.3, 3.6], [16.2, 6.4], [-16.3, -5.4], [-16.2, 4.4]].forEach(([item8, item9], index2) => umbrellas.push(addPuppet(court, streetRig, [item8, 0, item9], umbrellaPalettes[index2 % umbrellaPalettes.length], .58 + index2 % 3 * .05, [.14, 0, index2 * 5 % 7 * .03 - .09])));
      const pedestrians = [];
      [[-4.4, -19, -5, -40], [4.7, -20, 5, -36], [-1, -19.2, -.6, -46], [2.4, -30, 1.2, -19.6], [-4.9, -33, -4.4, -18.6], [.6, -24, 1, -52], [5.1, -18.6, 4.6, -30], [-6.6, -16.9, 6.3, -17.3], [6.4, -18.2, -6.2, -18]].forEach(([item8, item9, item10, item11], index2) => pedestrians.push(addWalker(court, streetRig, [item8, 0, item9], [item10, 0, item11], {
        coat: marketShade(court),
        umbrella: index2 % 4 === 3 ? undefined : umbrellaPalettes[index2 * 3 % umbrellaPalettes.length],
        skin: ["#9a6a4a", "#d8a27a", "#6a4028", "#c98d62"][index2 % 4],
        speed: .8 + index2 % 4 * .16,
        offset: index2 * 7.3
      })));
      const updateScooter = animateScooter(court, [[1.6, 0, -64], [1.7, 0, -30], [1.9, 0, -21], [4.2, 0, -16.3], [8.5, 0, -14.75], [20, 0, -14.7], [29, 0, -14.2], [34.5, 0, -12.6], [36, 0, -9.4]]);
      const skyLanterns = addSkyLanterns(court);
      for (const item7 of [-7.4, 7.4]) {
        court.practical(new PointLight("#ffdcb4", 26, 11, 1.7)).position.set(item7, 5.9, 2.6);
      }
      const bowlLight = court.practical(new PointLight("#ff7a34", 60, 17, 1.6), 1);
      bowlLight.position.set(0, 3.4, -13.2);
      const baseBowlLightColor = bowlLight.color.clone();
      const stoveLight = court.practical(new PointLight("#ff8a3a", 90, 13, 1.6), 1);
      stoveLight.position.set(-8.2, 2.2, -11.2);
      const stallFlames = court.part({
        at: [0, 1.3, frontStallsZ - .45],
        reflect: true,
        cast: false
      }, () => {
        for (const item8 of [-8.24, 7.9, 8.5]) {
          addSparks(court, {
            at: [item8, 0, 0],
            count: 20,
            velocity: [0, 2.3, 0],
            size: [.42, .12],
            life: .7,
            alpha: .95
          });
        }
      });
      const sparks = addBurst(court, {
        kind: "sparks",
        from: [[-8.24, 1.6, -11.9, .2, .1], [8.2, 1.5, -11.8, .7, .1]],
        count: 130,
        velocity: [0, 3.6, .5],
        spread: 1.5,
        life: 1.6
      });
      const blockConfetti = addBurst(court, {
        kind: "confetti",
        from: [[-7.8, 4.1, -8.5, 2, .05], [7.8, 4.1, -8.5, 2, .05], [-11.8, 4.1, -8.5, 1.9, .05], [11.8, 4.1, -8.5, 1.9, .05]],
        colors: ["#e2cf9e", "#e8dab4", "#e0a23a", "#c8583a"],
        count: 110,
        velocity: [0, 1.6, 1.3],
        spread: .9,
        size: .055,
        life: 5
      });
      const winConfetti = addBurst(court, {
        kind: "confetti",
        from: [[-9, 5.4, -8.6, 5, .3], [9, 5.4, -8.6, 5, .3], [0, 7.5, 0, 11, 2.5]],
        colors: [lanternRed, lanternGold, ricePaper, jadeLight, "#ff8a1f", "#4fc3ff"],
        count: 420,
        velocity: [0, 4.2, 1.2]
      });
      let flameBurstLevel = 0;
      let smoothedFlameLevel = 0;
      court.onFrame(value => {
        lanterns.update(value.dt, value.lightsOut);
        for (const cook of cooks) {
          updateVendor(streetRig, cook, value.time, value.dt);
        }
        for (const cat of cats) {
          updateCat(streetRig, cat, value.time, value.dt, value.ball);
        }
        for (const umbrella of umbrellas) {
          updatePuppet(streetRig, umbrella, value.time, value.dt);
        }
        for (const pedestrian of pedestrians) {
          updateWalker(streetRig, pedestrian, value.time);
        }
        updateScooter(value.time);
        const time = value.time;
        suspendedBowl.rotation.z = Math.sin(time * .5) * .02;
        flameBurstLevel = Math.max(0, flameBurstLevel - value.dt * .7);
        smoothedFlameLevel += (Math.min(1, flameBurstLevel * 1.6) - smoothedFlameLevel) * (1 - Math.exp(-value.dt * 16));
        stallFlames.visible = smoothedFlameLevel > .02;
        stallFlames.scale.set(1, smoothedFlameLevel * 1.2, 1);
        court.dim(stoveLight, .16 + .05 * Math.sin(time * 13) * Math.sin(time * 7.1) + smoothedFlameLevel * .84);
        bowlLight.color.copy(baseBowlLightColor).lerp(value.lightsColor, value.lightsOut);
        court.dim(bowlLight, .9 + .1 * Math.sin(time * 1.3) - value.lightsOut * (.45 - .45 * Math.exp(-(time / 2.4 % 1) * 5)));
      });
      const triggerShockAndRipple = (x, y, z) => {
        lanterns.hit(x, y, z);
        ripples.drop(x, y, 1);
      };
      court.on(["dunk", "oop", "poster"], point => {
        triggerShockAndRipple(point.x, point.z, 1);
        flameBurstLevel = 1;
        sparks.fire();
        for (const cook of cooks) {
          cook.hot = 1;
        }
        for (const umbrella of umbrellas) {
          umbrella.pop = 1;
        }
        for (const cat of cats) {
          cat.hop = 1;
        }
      });
      court.on("block", point => {
        blockConfetti.fire();
        lanterns.hit(point.x, point.z, .5);
      });
      court.on("score", point => {
        lanterns.flash(.8);
        lanterns.hit(point.x, point.z, .35);
      });
      court.on(["ankles", "knocked"], point => {
        ripples.drop(point.x, point.z, 1);
        for (const cat of cats) {
          cat.hop = 1;
        }
      });
      court.on("dribble", point => ripples.drop(point.x, point.z, .55));
      court.on(["bounce", "land"], point => ripples.drop(point.x, point.z, .85));
      court.on("lightsOut", () => {
        sparks.fire(.6);
        flameBurstLevel = .8;
      });
      court.on("lightsOn", () => {
        lanterns.flash(1.4);
        lanterns.hit(centralLightPost[0], centralLightPost[2], .6);
      });
      court.on("win", () => {
        skyLanterns.fire();
        winConfetti.fire();
        triggerShockAndRipple(0, 0, 1);
        for (const cook of cooks) {
          cook.hot = 3;
        }
      });
    }
  });
};

export { buildLanternRow as build }
