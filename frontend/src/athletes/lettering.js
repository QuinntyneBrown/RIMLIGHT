// Cloth patterns, jersey lettering, labels and stitched edges. See issues 075.

import { colorBrightness, fillAtlasPatch, paintAthleteNumber, shadeColor } from './atlas.js'
import { blurReliefFill, paintClothSeam, paintClothStitches, polylinePath, reliefColor } from './seams.js'
import { AppearanceRandom, clampBodyValue, mixBodyValue, smoothBodyStep } from './fields.js'

// Fill the base color first and position trim and accent motifs from the panel layout, using seeded randomness for scattered prints.
function paintGarmentPattern(colorCtx, rect, pattern, palette, layout, random, reliefCtx) {
  const {
    base,
    trim,
    accent
  } = palette;
  const width = rect.w;
  const hem = layout.hem;
  fillAtlasPatch(colorCtx, rect, base);
  const fillPolygon = (first, fillStyle) => {
    colorCtx.fillStyle = fillStyle;
    colorCtx.beginPath();
    for (const [item9, item10] of first) {
      colorCtx.lineTo(item9, item10);
    }
    colorCtx.closePath();
    colorCtx.fill();
  };
  const fillBand = (x, y, fillStyle) => {
    colorCtx.fillStyle = fillStyle;
    colorCtx.fillRect(-.01, x, width + .02, y);
  };
  const eachPanel = callback => {
    for (const item9 of layout.bottom ? layout.sides : [layout.front, layout.back]) {
      callback(item9, item9 === layout.back ? -1 : 1);
    }
  };
  switch (pattern) {
    case "solid":
      if (layout.bottom && hem > .8) {
        for (const side of layout.sides) {
          for (const item of side < .01 ? [0, width] : [side]) {
            for (const item2 of [-.033, .013]) {
              colorCtx.fillStyle = trim;
              colorCtx.fillRect(item + item2, -.01, .02, rect.h + .02);
            }
          }
        }
      }
      break;
    case "sides":
      {
        const value = layout.flank ? layout.flank + .007 : layout.bottom ? .058 : .05;
        const value2 = layout.flank ? Math.max(.09, value * 1.3) : value * 1.75;
        const value3 = .01;
        const value4 = .012;
        const value5 = trim === base ? accent : trim;
        for (const side2 of layout.sides) {
          for (const item3 of side2 < .01 ? [0, width] : [side2]) {
            fillPolygon([[item3 - value, -.01], [item3 + value, -.01], [item3 + value2, hem + .02], [item3 - value2, hem + .02]], accent);
            for (const item4 of [1, -1]) {
              fillPolygon([[item3 + item4 * (value + value3), -.01], [item3 + item4 * (value + value3 + value4), -.01], [item3 + item4 * (value2 + value3 + value4), hem + .02], [item3 + item4 * (value2 + value3), hem + .02]], value5);
              if (reliefCtx) {
                paintGarmentSeam(colorCtx, reliefCtx, polylinePath([[item3 + item4 * value, -.01], [item3 + item4 * value2, hem + .02]]), base);
              }
            }
          }
        }
        break;
      }
    case "hoops":
      {
        const value6 = layout.bottom ? 2 : 4;
        const value7 = .056;
        const value8 = layout.bottom ? hem - .24 : layout.chest - .056;
        for (let index = 0; index < value6; index++) {
          fillBand(value8 + index * .122 - .007, value7 + .014, trim);
          fillBand(value8 + index * .122, value7, accent);
        }
        break;
      }
    case "pinstripes":
      colorCtx.fillStyle = accent;
      for (let index2 = .026; index2 < width; index2 += .052) {
        colorCtx.fillRect(index2, -.01, .009, rect.h + .02);
      }
      break;
    case "chestband":
      {
        const value9 = layout.bottom ? hem - .15 : layout.chest - .08;
        const value10 = layout.bottom ? .07 : .35;
        fillBand(value9 - .024, value10 + .048, trim);
        fillBand(value9 - .011, value10 + .022, base);
        fillBand(value9, value10, accent);
        break;
      }
    case "sash":
      eachPanel((first, second) => {
        const apply9 = (first2, second2) => {
          const value35 = first - second * .17;
          const value36 = first + second * .2;
          return [[value35 + second * first2, -.02], [value35 + second * (first2 + second2), -.02], [value36 + second * (first2 + second2), hem + .02], [value36 + second * first2, hem + .02]];
        };
        fillPolygon(apply9(-.034, .198), trim);
        fillPolygon(apply9(-.02, .17), accent);
      });
      break;
    case "halves":
      {
        const value11 = layout.bottom ? width * .5 : layout.front;
        const value12 = layout.bottom ? width : layout.back;
        colorCtx.fillStyle = accent;
        colorCtx.fillRect(value11, -.01, value12 - value11, rect.h + .02);
        colorCtx.fillStyle = trim;
        for (const item5 of [value11, value12]) {
          colorCtx.fillRect(item5 - .005, -.01, .01, rect.h + .02);
        }
        break;
      }
    case "checker":
      {
        const value13 = Math.ceil(hem / .06);
        colorCtx.fillStyle = accent;
        for (let index3 = 0; index3 < value13; index3++) {
          const value14 = clampBodyValue(1.25 - index3 / (value13 * (layout.bottom ? .9 : .62)), 0, 1) * .06;
          if (value14 > .004) {
            for (let index4 = index3 % 2 * .06; index4 < width + .06; index4 += .06 * 2) {
              colorCtx.fillRect(index4 + (.06 - value14) / 2, hem - (index3 + 1) * .06 + (.06 - value14) / 2, value14 + 4e-4, value14 + 4e-4);
            }
          }
        }
        break;
      }
    case "zigzag":
      {
        const apply = (x, y, z) => {
          const items2 = [];
          const maxValue = Math.max(2, Math.round(width / .082 / 2) * 2);
          const ratio = width / maxValue;
          for (let index28 = -1; index28 <= maxValue + 1; index28++) {
            items2.push([index28 * ratio, x + (index28 % 2 ? 0 : .066)]);
          }
          for (let index29 = maxValue + 1; index29 >= -1; index29--) {
            items2.push([index29 * ratio, x + y + (index29 % 2 ? 0 : .066)]);
          }
          fillPolygon(items2, z);
        };
        const value15 = layout.bottom ? hem - .23 : hem - .26;
        apply(value15, .018, trim);
        apply(value15 + .034, .062, accent);
        apply(value15 + .112, .018, trim);
        if (!layout.bottom) {
          apply(layout.chest - .2, .022, accent);
        }
        break;
      }
    case "fade":
      {
        const value16 = layout.bottom ? .25 : .42;
        const value17 = .86;
        const value18 = .026;
        colorCtx.fillStyle = accent;
        colorCtx.fillRect(-.01, hem * value17, width + .02, rect.h);
        for (let index5 = hem * value16, index6 = 0; index5 < hem * value17 + value18; index5 += value18 * .866, index6++) {
          const value19 = Math.sqrt(clampBodyValue((index5 - hem * value16) / (hem * (value17 - value16)), 0, 1)) * value18 * .66;
          for (let index7 = index6 % 2 * value18 * .5; index7 < width + value18; index7 += value18) {
            colorCtx.beginPath();
            colorCtx.arc(index7, index5, value19, 0, 7);
            colorCtx.fill();
          }
        }
        break;
      }
    case "splatter":
      {
        const apply2 = (x, y, z, fillStyle) => {
          colorCtx.fillStyle = fillStyle;
          colorCtx.beginPath();
          const value35 = 13;
          for (let index28 = 0; index28 <= value35; index28++) {
            const value36 = index28 / value35 * Math.PI * 2;
            const value37 = z * (index28 % 2 ? random.range(.55, .78) : random.range(.95, 1.35));
            colorCtx.lineTo(x + Math.cos(value36) * value37, y + Math.sin(value36) * value37);
          }
          colorCtx.fill();
          for (let index29 = 0; index29 < 9; index29++) {
            const value38 = random.next() * 6.28;
            const value39 = z * random.range(1.4, 2.6);
            const value40 = z * random.range(.06, .2);
            colorCtx.beginPath();
            colorCtx.ellipse(x + Math.cos(value38) * value39, y + Math.sin(value38) * value39, value40 * 1.6, value40, value38, 0, 7);
            colorCtx.fill();
          }
          if (random.next() < .5) {
            colorCtx.fillRect(x - z * .1, y, z * .16, z * random.range(1.6, 2.8));
          }
        };
        const value20 = random.next();
        const value21 = random.next();
        for (let index8 = 0; index8 < (layout.bottom ? 8 : 15); index8++) {
          apply2((value20 + index8 * .7549) % 1 * width, mixBodyValue(.04, hem, Math.pow((value21 + index8 * .5698) % 1, .8)), index8 % 3 ? random.range(.02, .034) : random.range(.052, .075), index8 % 3 === 2 ? trim : accent);
        }
        break;
      }
    case "waves":
      {
        const apply3 = (value35, value36, value37, value38, fillStyle) => {
          const maxValue = Math.max(2, Math.round(width / value37));
          const ratio = width / maxValue;
          colorCtx.fillStyle = fillStyle;
          colorCtx.beginPath();
          colorCtx.moveTo(-.01, rect.h + .01);
          for (let index28 = -1; index28 <= maxValue; index28++) {
            const value39 = (index28 + value38) * ratio;
            colorCtx.lineTo(value39, value35 + value36);
            colorCtx.bezierCurveTo(value39 + ratio * .35, value35 + value36, value39 + ratio * .55, value35, value39 + ratio * .8, value35 - value36 * .2);
            colorCtx.bezierCurveTo(value39 + ratio * .68, value35 + value36 * .3, value39 + ratio * .75, value35 + value36 * .8, value39 + ratio, value35 + value36);
          }
          colorCtx.lineTo(width + .02, rect.h + .01);
          colorCtx.fill();
        };
        const value22 = hem - (layout.bottom ? .23 : .27);
        apply3(value22, .056, .19, 0, accent);
        apply3(value22 + .068, .05, .17, .4, base);
        apply3(value22 + .1, .05, .17, .4, trim === accent ? shadeColor(accent, .8) : trim);
        apply3(value22 + .155, .04, .15, .15, shadeColor(base, .82));
        break;
      }
    case "flames":
      {
        const apply4 = value35 => layout.bottom ? .8 : clampBodyValue(hem / .5, .7, 1) * mixBodyValue(.3, 1.1, smoothBodyStep(.3 * layout.panel, .62 * layout.panel, Math.min(Math.abs(value35 - layout.front), Math.abs(value35 - layout.back))));
        const apply5 = (x, fillStyle, z) => {
          const appearanceRandom = new AppearanceRandom(z);
          const rounded = Math.round(width / .115);
          const ratio = width / rounded;
          colorCtx.fillStyle = fillStyle;
          colorCtx.beginPath();
          colorCtx.moveTo(-.01, rect.h + .01);
          colorCtx.lineTo(-.01, hem - .03);
          for (let index28 = 0; index28 < rounded; index28++) {
            const value35 = index28 * ratio;
            const value36 = (index28 % 2 ? appearanceRandom.range(.1, .14) : appearanceRandom.range(.18, .25)) * x * apply4(value35 + ratio * .4);
            const value37 = appearanceRandom.range(-.012, .018);
            colorCtx.bezierCurveTo(value35 + ratio * .1, hem - value36 * .35, value35 + ratio * .42 + value37, hem - value36 * .45, value35 + ratio * .36 + value37, hem - value36);
            colorCtx.bezierCurveTo(value35 + ratio * .8 + value37, hem - value36 * .6, value35 + ratio * .7, hem - value36 * .25, value35 + ratio, hem - .03);
          }
          colorCtx.lineTo(width + .01, rect.h + .01);
          colorCtx.fill();
        };
        apply5(1, trim, 5);
        apply5(.82, accent, 5);
        apply5(.42, shadeColor(accent, 1.45, "#fff6cf"), 5);
        break;
      }
    case "leaves":
      {
        const apply6 = (value35, value36, value37, value38, fillStyle) => {
          colorCtx.save();
          colorCtx.translate(value35, value36);
          colorCtx.rotate(value38);
          colorCtx.fillStyle = fillStyle;
          colorCtx.beginPath();
          colorCtx.moveTo(0, -value37);
          colorCtx.quadraticCurveTo(value37 * .62, -value37 * .15, 0, value37);
          colorCtx.quadraticCurveTo(-value37 * .62, -value37 * .15, 0, -value37);
          colorCtx.fill();
          colorCtx.strokeStyle = base;
          colorCtx.lineWidth = value37 * .07;
          colorCtx.beginPath();
          colorCtx.moveTo(0, -value37 * .8);
          colorCtx.lineTo(0, value37 * 1.15);
          for (const item9 of [-.4, 0, .4]) {
            colorCtx.moveTo(-value37 * .3, (item9 - .25) * value37);
            colorCtx.lineTo(0, item9 * value37);
            colorCtx.lineTo(value37 * .3, (item9 - .25) * value37);
          }
          colorCtx.stroke();
          colorCtx.restore();
        };
        for (let index9 = .02, index10 = 0; index9 < rect.h + .05; index9 += .145 * .8, index10++) {
          for (let index11 = index10 % 2 * .145 * .5; index11 < width + .03; index11 += .145) {
            apply6(index11 + random.range(-.012, .012), index9 + random.range(-.012, .012), random.range(.052, .07), random.next() * 6.28, (index10 + Math.round(index11 / .145)) % 3 === 0 && trim !== base ? shadeColor(accent, 1.2) : accent);
          }
        }
        break;
      }
    case "bolts":
      {
        const apply7 = (value35, value36, value37, value38, value39) => fillPolygon([[-.12, -1], [.42, -1], [.14, -.22], [.5, -.22], [-.3, 1], [-.06, .08], [-.42, .08]].map(([item9, item10]) => [value35 + item9 * value37 * value38, value36 + item10 * value37]), value39);
        const items = [];
        const apply8 = (x, y, z) => {
          apply7(x, y, z * 1.13, 1, trim);
          apply7(x, y, z, 1, accent);
          items.push([x, y, z]);
        };
        if (layout.bottom) {
          for (const side3 of layout.sides) {
            apply8(side3 < .01 ? width * .02 : side3, hem - .17, .15);
          }
        } else {
          for (const side4 of layout.sides) {
            for (const item6 of side4 < .01 ? [.012, width + .012] : [side4]) {
              apply8(item6, hem * .64, .26);
            }
          }
        }
        for (let index12 = 0, index13 = 0; index12 < 60 && index13 < (layout.bottom ? 4 : 6); index12++) {
          const value23 = random.range(.02, width - .02);
          const value24 = random.range(.05, hem - .04);
          const value25 = random.range(.036, .05);
          const value26 = random.next() < .5 ? 1 : -1;
          if (!(!layout.bottom && value24 > layout.chest - .12 && value24 < layout.chest + .33 && Math.min(Math.abs(value23 - layout.front), Math.abs(value23 - layout.back)) < layout.panel * .62 || items.some(([item9, item10, item11]) => Math.abs(value23 - item9) < (value25 + item11) * .6 && Math.abs(value24 - item10) < (value25 + item11) * 1.1))) {
            apply7(value23, value24, value25, value26, index13++ % 3 ? accent : trim);
            items.push([value23, value24, value25 * 2]);
          }
        }
        break;
      }
    case "tiles":
      {
        for (let index14 = hem - Math.ceil(hem / .07) * .07, index15 = 0; index14 < rect.h; index14 += .07, index15++) {
          for (let index16 = 0, index17 = 0; index16 < width; index16 += .07, index17++) {
            const value27 = random.next();
            colorCtx.fillStyle = value27 < .24 ? accent : value27 < .42 ? shadeColor(base, 1.24) : value27 < .54 ? shadeColor(base, .86) : base;
            colorCtx.fillRect(index16, index14, .07, .07);
          }
        }
        colorCtx.fillStyle = shadeColor(base, 1.4, "#ffffff");
        for (let index18 = 0; index18 < width; index18 += .07) {
          colorCtx.fillRect(index18 - .0028, -.01, .0056, rect.h + .02);
        }
        for (let index19 = hem - Math.ceil(hem / .07) * .07; index19 < rect.h; index19 += .07) {
          colorCtx.fillRect(-.01, index19 - .0028, width + .02, .0056);
        }
        break;
      }
    case "grid":
      {
        colorCtx.fillStyle = accent;
        for (let index20 = .076 / 2; index20 < width; index20 += .076) {
          colorCtx.fillRect(index20 - .0036, -.01, .0072, rect.h + .02);
        }
        for (let index21 = 0; index21 < rect.h; index21 += .076) {
          colorCtx.fillRect(-.01, index21 - .0036, width + .02, .0072);
        }
        colorCtx.fillStyle = trim;
        for (let index22 = 0, index23 = 0; index22 < rect.h; index22 += .076, index23++) {
          for (let index24 = .076 / 2, index25 = 0; index24 < width; index24 += .076, index25++) {
            if ((index23 + index25 * 2) % 5 === 0) {
              colorCtx.fillRect(index24 - .011, index22 - .011, .022, .022);
            }
          }
        }
        break;
      }
    case "camo":
      for (const [item7, item8] of [[accent, 17], [shadeColor(base, .7), 13], [trim, 8]]) {
        colorCtx.fillStyle = item7;
        for (let index26 = 0; index26 < item8 * (width / 1.1); index26++) {
          const value28 = random.next() * width;
          const value29 = random.next() * rect.h;
          const value30 = random.range(.03, .06) * (item7 === trim ? .6 : 1);
          colorCtx.beginPath();
          for (let index27 = 0; index27 <= 8; index27++) {
            const value31 = index27 / 8 * 6.283;
            const value32 = value30 * random.range(.6, 1.35);
            const value33 = value28 + Math.cos(value31) * value32 * 1.7;
            const value34 = value29 + Math.sin(value31) * value32;
            if (index27) {
              colorCtx.quadraticCurveTo(value28 + Math.cos(value31 - .4) * value32 * 2.2, value29 + Math.sin(value31 - .4) * value32 * 1.2, value33, value34);
            } else {
              colorCtx.moveTo(value33, value34);
            }
          }
          colorCtx.fill();
        }
      }
      break;
    case "rays":
      eachPanel(value35 => {
        const value36 = layout.bottom ? hem + .02 : hem - .05;
        const value37 = 15;
        const value38 = layout.bottom ? width * .5 : width * .25;
        colorCtx.save();
        colorCtx.beginPath();
        colorCtx.rect(value35 - value38, -.02, value38 * 2, rect.h + .04);
        colorCtx.clip();
        for (let index28 = 0; index28 < value37; index28 += 2) {
          const value39 = Math.PI + index28 / value37 * Math.PI;
          const value40 = Math.PI + (index28 + 1) / value37 * Math.PI;
          fillPolygon([[value35, value36], [value35 + Math.cos(value39) * 1.2, value36 + Math.sin(value39) * 1.2], [value35 + Math.cos(value40) * 1.2, value36 + Math.sin(value40) * 1.2]], accent);
        }
        for (const [item9, item10] of [[base, .1], [trim, .082]]) {
          colorCtx.fillStyle = item9;
          colorCtx.beginPath();
          colorCtx.arc(value35, value36, item10, Math.PI, 0);
          colorCtx.fill();
        }
        colorCtx.restore();
      });
      break;
  }
}
// Choose contrasting fill and outline colors and fit lettering and numbers to the available front and back panels above the hem.
function paintJerseyLettering(colorCtx, layout, lettering) {
  const {
    base,
    trim,
    accent
  } = lettering.dye;
  const scale = lettering.size;
  const simplePattern = lettering.pattern === "solid" || lettering.pattern === "sides" || lettering.pattern === "pinstripes";
  const contrast = value5 => Math.abs(colorBrightness(value5) - colorBrightness(lettering.base));
  const bestDye = [trim, accent, base].reduce((first, second) => contrast(second) > contrast(first) + .12 ? second : first, trim);
  const darker = colorBrightness(bestDye) < colorBrightness(lettering.base);
  const ink = darker && contrast(bestDye) < .3 ? shadeColor(bestDye, .72) : bestDye;
  const outline = lettering.pattern === "halves" || lettering.pattern === "sash" ? darker ? "#fbf6ea" : shadeColor(ink, .3) : [accent, trim, base].find(item2 => contrast(item2) > .12 && Math.abs(colorBrightness(item2) - colorBrightness(ink)) > .12) ?? (darker ? shadeColor(ink, .45) : shadeColor(colorBrightness(lettering.base) > .35 ? lettering.base : ink, .55));
  const drawText = (values2, value5, value6, value7, value8, value9) => {
    const value10 = value7 * (value9 ? .062 : .08);
    const stretch = values2.length > (value9 ? 1 : 5) ? 80 : 118;
    const tall = .9;
    const gap = value9 ? 0 : 3;
    if (!simplePattern) {
      paintAthleteNumber(colorCtx, values2, value5 + value10 * .5, value6 + value10 * .5, value7, value8, {
        fill: base,
        stroke: lettering.base,
        line: value10 * 2,
        stretch,
        tall,
        gap
      });
    }
    paintAthleteNumber(colorCtx, values2, value5 + value10, value6 + value10, value7, value8, {
      fill: outline,
      stroke: value9 ? outline : undefined,
      line: value10 * .8,
      stretch,
      tall,
      gap
    });
    if (value9) {
      paintAthleteNumber(colorCtx, values2, value5, value6, value7, value8, {
        fill: outline,
        stroke: outline,
        line: value10 * .8,
        stretch,
        tall,
        gap
      });
    }
    paintAthleteNumber(colorCtx, values2, value5, value6, value7, value8, {
      fill: ink,
      stretch,
      tall,
      gap,
      hole: value9 ? lettering.base : undefined
    });
    if (lettering.e) {
      paintAthleteNumber(lettering.e, values2, value5, value6, value7, value8, {
        fill: reliefColor(.3),
        stroke: reliefColor(.3),
        line: value10 * .8,
        stretch,
        tall,
        gap
      });
      paintAthleteNumber(lettering.e, values2, value5, value6, value7, value8, {
        fill: reliefColor(.65),
        stretch,
        tall,
        gap,
        hole: value9 ? reliefColor(0) : undefined
      });
    }
  };
  const drawNumber = (x, y, z, w) => {
    const minValue = Math.min(z, layout.hem - .026 - y);
    drawText(lettering.number, x, y + minValue * .5, minValue, w, true);
  };
  const chest = layout.chest;
  if (layout.front > 0) {
    if (lettering.hood && lettering.low && lettering.text) {
      drawText(lettering.text, layout.front, chest + .232 * scale, .07 * scale, layout.panel * .94, false);
      if (lettering.number) {
        drawText(lettering.number, layout.front + .115 * scale, chest + .03 * scale, .085 * scale, .09 * scale, true);
      }
    } else if (lettering.low && !lettering.small) {
      if (lettering.text) {
        drawText(lettering.text, layout.front, Math.min(chest + .335 * scale, layout.hem - .1 * scale), .058 * scale, layout.panel * .79, false);
      }
      if (lettering.number) {
        drawNumber(layout.front, chest + (lettering.text ? .085 : .32) * scale, (lettering.text ? .165 : .205) * scale, layout.panel * .84);
      }
    } else if (lettering.small) {
      if (lettering.number) {
        drawText(lettering.number, layout.front, chest - .01 * scale, .18 * scale * lettering.small, layout.panel * .42, false);
      }
    } else if (lettering.text) {
      const values = lettering.text.length > 7 ? lettering.text.split(" ") : [lettering.text];
      const value = values.length > 1 ? .066 : 0;
      const value2 = lettering.hood ? .064 : 0;
      values.forEach((item2, index) => drawText(item2, layout.front, chest + ((value ? -.03 : -.012) + value * index + value2) * scale, (value ? .058 : .07) * scale, layout.panel * .9, false));
      if (lettering.number) {
        drawNumber(layout.front, chest + ((value ? .02 : .044) + value + value2) * scale, (value ? .16 : lettering.hood ? .15 : .175) * scale, layout.panel * .86);
      }
    } else {
      if (lettering.number) {
        drawNumber(layout.front, chest + (lettering.hood ? .027 : -.028) * scale, (lettering.hood ? .205 : .225) * scale, layout.panel * .92);
      }
    }
  }
  const backTop = chest + (lettering.hood ? .08 : -.068) * scale;
  const backBand = layout.front < 0 && lettering.pattern === "chestband";
  if (backBand) {
    const apply = (...value5) => {
      for (const [item2, item3, item4] of value5) {
        colorCtx.fillStyle = item4;
        colorCtx.fillRect(-.01, item2, 9, item3 - item2);
      }
    };
    const value3 = chest + .012 * scale;
    const value4 = layout.hem - .13;
    apply([value3, chest + .3, base], [value3 + .011, value3 + .024, trim], [value4 - .024, value4 + .084, trim], [value4 - .011, value4 + .071, base], [value4, value4 + .06, accent]);
  }
  const nameShift = lettering.low && lettering.small ? .055 : 0;
  if (lettering.number) {
    drawNumber(layout.back, backTop + (backBand ? .118 : lettering.name ? .072 - nameShift : .02) * scale, (nameShift ? .225 : .255) * scale, layout.panel * 1.02);
  }
  if (lettering.name) {
    drawText(lettering.name, layout.back, backTop + (nameShift ? .292 : .028) * scale, .056 * scale, layout.panel * .86, false);
  }
  if (lettering.worn) {
    for (const item of [layout.front, layout.back]) {
      paintWornLettering(colorCtx, lettering.e, lettering.worn, item, chest + .11 * scale, layout.panel * .46, .16 * scale, lettering.base);
    }
  }
}
function paintWornLettering(colorCtx, reliefCtx, random, x, y, halfWidth, halfHeight, color) {
  const traceScratches = drawing => {
    for (const [scratch, scratch2, scratch3] of scratches) {
      drawing.moveTo(scratch, scratch2);
      for (const [item3, item4] of scratch3) {
        drawing.lineTo(scratch + item3, scratch2 + item4);
      }
    }
  };
  const scratches = [];
  for (let index = 0; index < 64; index++) {
    const items = [];
    const value = random.next() < .6 ? 0 : 1.3;
    const value2 = 3 + Math.floor(random.next() * 4);
    for (let index2 = 0, index3 = 0, index4 = 0; index2 < value2; index2++) {
      const value3 = value + random.range(-.7, .7);
      const value4 = random.range(.004, .011);
      items.push([index3 += Math.cos(value3) * value4, index4 += Math.sin(value3) * value4]);
    }
    scratches.push([x + random.range(-halfWidth, halfWidth), y + random.range(-halfHeight, halfHeight), items]);
  }
  for (const [item, item2] of [[colorCtx, color], [reliefCtx, reliefColor(0)]]) {
    if (item) {
      item.strokeStyle = item2;
      item.lineWidth = .0017;
      item.lineCap = "butt";
      item.lineJoin = "miter";
      item.beginPath();
      traceScratches(item);
      item.stroke();
    }
  }
  colorCtx.fillStyle = color;
  for (let index5 = 0; index5 < 26; index5++) {
    const value5 = x + random.range(-halfWidth, halfWidth);
    const value6 = y + random.range(-halfHeight, halfHeight);
    const value7 = random.range(.0012, .0036);
    colorCtx.beginPath();
    for (let index6 = 0; index6 < 5; index6++) {
      colorCtx.lineTo(value5 + Math.cos(index6 * 1.26) * value7 * random.range(.5, 1.3), value6 + Math.sin(index6 * 1.26) * value7 * random.range(.5, 1.3));
    }
    colorCtx.fill();
  }
}
// Split UV segments at gaps and wrap crossings, then offset each run along its normal while converting to canvas coordinates.
function createOffsetSeamPath(rect, segments, offset = 0) {
  const runs = [];
  let run = [];
  let lastU = NaN;
  let lastV = NaN;
  for (let index = 0; index < segments.length; index += 4) {
    if (Math.abs(segments[index] - segments[index + 2]) > rect.w * .5) {
      lastU = NaN;
      continue;
    }
    if (Math.hypot(segments[index] - lastU, segments[index + 1] - lastV) > 1e-4 || lastU !== lastU) {
      runs.push(run = [[segments[index], segments[index + 1]]]);
    }
    run.push([lastU = segments[index + 2], lastV = segments[index + 3]]);
  }
  const paths = runs.map(items => polylinePath(items.map(([item, item2], index2) => {
    const item3 = items[Math.max(0, index2 - 1)];
    const item4 = items[Math.min(items.length - 1, index2 + 1)];
    const value = item4[0] - item3[0];
    const value2 = item4[1] - item3[1];
    const ratio = offset / (Math.hypot(value, value2) || 1);
    return [item - value2 * ratio, rect.h - item2 - value * ratio];
  })));
  return value => {
    for (const path of paths) {
      path(value);
    }
  };
}
// Shade the seam and indent the relief map before painting extra rows of stitches in a contrasting thread color.
function paintGarmentSeam(colorCtx, reliefCtx, path, fabric, stitchPaths = []) {
  paintClothSeam(colorCtx, reliefCtx, path, {
    deep: .75,
    wide: .0026,
    shade: shadeColor(fabric, colorBrightness(fabric) > .3 ? .72 : .5)
  });
  for (const stitchPath of stitchPaths) {
    paintClothStitches(colorCtx, reliefCtx, stitchPath, shadeColor(fabric, colorBrightness(fabric) > .5 ? .8 : 1.28));
  }
}
// Invert UV height for the canvas and skip segments spanning more than half the panel width so strokes stop at the wrap seam.
function strokeGarmentEdges(context, rect, segments, width, color, extraWidth = 0) {
  context.strokeStyle = color;
  context.lineWidth = (width * (width < .01 ? 1 : 1.5) + extraWidth) * 2;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  for (let index = 0; index < segments.length; index += 4) {
    if (!(Math.abs(segments[index] - segments[index + 2]) > rect.w * .5)) {
      context.moveTo(segments[index], rect.h - segments[index + 1]);
      context.lineTo(segments[index + 2], rect.h - segments[index + 3]);
    }
  }
  context.stroke();
}
// Stroke the optional outer stripe before the main trim and layer progressively narrower relief strokes along the same edges.
function paintGarmentTrim(colorCtx, reliefCtx, rect, segments, width, trim, outerStripe) {
  if (outerStripe) {
    strokeGarmentEdges(colorCtx, rect, segments, width, outerStripe, .0055);
  }
  strokeGarmentEdges(colorCtx, rect, segments, width, trim);
  strokeGarmentEdges(reliefCtx, rect, segments, width, reliefColor(-.8), outerStripe ? .0068 : .0012);
  if (outerStripe) {
    strokeGarmentEdges(reliefCtx, rect, segments, width, reliefColor(.25), .0055);
  }
  strokeGarmentEdges(reliefCtx, rect, segments, width, reliefColor(-.3), 4e-4);
  strokeGarmentEdges(reliefCtx, rect, segments, width, reliefColor(.55), -6e-4);
}
function paintFabricLabel(colorCtx, reliefCtx, patch, x, y, width, height, color, trim, artwork) {
  const rect = value => value.rect(x - width / 2, y - height / 2, width, height);
  colorCtx.fillStyle = "rgba(50,30,80,.35)";
  colorCtx.fillRect(x - width / 2 - .0012, y - height / 2 - 8e-4, width + .0032, height + .0036);
  colorCtx.fillStyle = color;
  colorCtx.beginPath();
  rect(colorCtx);
  colorCtx.fill();
  blurReliefFill(reliefCtx, patch, rect, .7, 6e-4);
  colorCtx.strokeStyle = trim;
  colorCtx.lineWidth = .0011;
  colorCtx.strokeRect(x - width / 2 + .003, y - height / 2 + .003, width - .006, height - .006);
  if (typeof artwork == "string") {
    paintAthleteNumber(colorCtx, artwork, x, y, height * .42, width * .74, {
      fill: trim,
      tall: .9
    });
  } else {
    colorCtx.fillStyle = trim;
    colorCtx.beginPath();
    artwork(colorCtx);
    colorCtx.fill("evenodd");
  }
}
function paintHemStitch(ctx, patch, y, color, reliefCtx) {
  if (reliefCtx) {
    for (const item of [0, .0042]) {
      paintClothStitches(ctx, reliefCtx, polylinePath([[-.01, y + item], [patch.w + .01, y + item]]), color);
    }
    return;
  }
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = .0016;
  ctx.setLineDash([.006, .004]);
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(patch.w, y);
  ctx.stroke();
  ctx.restore();
}

export { createOffsetSeamPath, paintFabricLabel, paintGarmentPattern, paintGarmentSeam, paintGarmentTrim, paintHemStitch, paintJerseyLettering, strokeGarmentEdges }
