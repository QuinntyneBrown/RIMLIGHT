// Knee pads, compression sleeves and tape on the leg. See issues 077.

import { LimbBandBuilder, bandAccent, bandBackAngle, bandFrontAngle, bandInnerAngle, bandOuterAngle, bandPattern, contrastTrim, forMatchingSides, paintPadShadow, patchFullTurn, polygonBandRadius } from './bands.js'
import { sockOverlapFactor, sockStartDistance } from './footwear.js'
import { crewCrestPath, paintRibs, paintThread, shadeFabricEdges, variantFromId } from './trim.js'
import { colorBrightness, fillAtlasPatch, shadeColor } from './atlas.js'
import { fabricIndex } from './weave.js'
import { mixBodyValue, smoothBodyFalloff, smoothBodyStep } from './fields.js'
import { bandThickness, paintBandEdge, paintBandSeam, paintPadPatch, paintSleevePattern } from './arms.js'
import { blurReliefFill, paintClothStitches, polylinePath, quadraticPath, reliefColor } from './seams.js'

function buildLegAccessories(outfit, accessories, coverage, athlete) {
  const {
    b: body,
    g: mesh
  } = outfit;
  const height = body.h;
  const thigh = body.d.thigh;
  const shin = body.d.shin;
  const matches = athlete.look.bottom.type === "tights_shorts";
  const limbBandBuilder = new LimbBandBuilder(outfit, true, () => matches ? .0028 * height : 0);
  const {
    crew,
    id
  } = athlete;
  if (matches || coverage.leg < thigh * 1.4) {
    forMatchingSides(undefined, accessories.legsleeve_l, accessories.legsleeve_r, (first, side) => {
      const value = bandAccent(first);
      const value2 = matches ? Math.max(thigh * .6, coverage.hem - .02 * height) : Math.min(thigh * .72, coverage.leg);
      const minValue = Math.min(thigh + shin * .94, sockStartDistance(outfit, athlete.look.shoes, coverage.hem) + sockOverlapFactor * height);
      const value3 = mesh.begin();
      const value4 = variantFromId(id, 6);
      const value5 = .029 * height;
      const value6 = .036 * height;
      const edge = polygonBandRadius(6, 0, .12);
      const value7 = shadeColor(first.color, .6);
      outfit.dye(first.color, .12, .45, .8, fabricIndex.satin);
      limbBandBuilder.tube({
        side,
        rows: outfit.n(9, 6),
        H: minValue - value2,
        dens: 460,
        worn: [value2, minValue],
        edge: .0022,
        at: (x, y, z) => {
          z[0] = mixBodyValue(minValue, value2, x);
          z[1] = height * (.0025 + 9e-4 * smoothBodyStep(minValue - .014 * height, minValue - .01 * height, z[0]) - .0012 * smoothBodyFalloff(z[0], thigh + .004 * height, .04 * height) * Math.max(0, -Math.cos(y)) * (.5 + .5 * Math.sin(z[0] / height * 380 + value4)));
        },
        paint: (x, y, z, callback) => {
          const apply = value8 => value8 - value2;
          const apply2 = value8 => {
            value8.moveTo(0, 0);
            value8.bezierCurveTo(.01, y.h * .3, -.012, y.h * .65, 0, y.h);
          };
          fillAtlasPatch(x, y, first.color);
          paintSleevePattern(x, z, y, bandPattern(first), callback(bandOuterAngle - .35), apply(thigh + .05 * height), apply(minValue - .022 * height), apply(thigh + shin * .42), value, first.color);
          paintPadShadow(x, callback(bandFrontAngle), apply(thigh), value5, value6, edge);
          for (const item of [bandInnerAngle + .35, bandBackAngle - .5]) {
            paintBandSeam(x, z, callback(item), apply2, value7);
          }
          for (const [item2, item3, item4] of [[-1, -.02, .03], [1, -.004, .034], [-1, .014, .03]]) {
            paintThread(x, z, callback(bandBackAngle) + item2 * .003, apply(thigh + item3 * height), callback(bandBackAngle) + item2 * item4, apply(thigh + item3 * 1.6 * height), .006, value7, -1.4);
          }
          paintBandEdge(x, z, y, value, .017);
        }
      });
      outfit.dye(value, .05, .4, .6, fabricIndex.rubber);
      limbBandBuilder.pad({
        s: thigh,
        a: bandFrontAngle,
        w: value5,
        d: value6,
        edge,
        lift: .0064 * height,
        dome: .002 * height,
        base: .0015 * height,
        dens: 760,
        paint: (x, y, z) => paintPadPatch(x, y, z, value, first.color, .0185, crew)
      });
      limbBandBuilder.wear(value3, side);
    });
  }
  forMatchingSides(accessories.knees, accessories.knee_l, accessories.knee_r, (first, side) => {
    const value = bandAccent(first, .62);
    const value2 = shadeColor(value, .82);
    const value3 = thigh - .062 * height;
    const value4 = thigh + .058 * height;
    const value5 = mesh.begin();
    const value6 = .0325 * height;
    const value7 = .0385 * height;
    const edge = polygonBandRadius(6, Math.PI / 6, .3);
    const value8 = shadeColor(first.color, .6);
    outfit.dye(first.color, 0, .3, .8, fabricIndex.rib);
    limbBandBuilder.tube({
      side,
      rows: outfit.n(7, 6),
      H: value4 - value3,
      dens: 520,
      worn: [value3, value4],
      at: (x, y, z) => {
        z[0] = mixBodyValue(value4, value3, x);
        z[1] = height * (bandThickness(x, .0038, .0026) + .0024 * Math.max(0, Math.cos(y)) ** 2 * smoothBodyFalloff(x, .5, .24));
      },
      paint: (drawing, y, z, callback) => {
        fillAtlasPatch(drawing, y, first.color);
        paintRibs(drawing, z, y, .0068, .9, shadeColor(first.color, .7));
        paintPadShadow(drawing, callback(bandFrontAngle), y.h * .5, value6, value7, edge, .6);
        for (const item2 of [.1, .9]) {
          drawing.fillStyle = value;
          drawing.fillRect(-.01, y.h * item2 - .004, y.w + .02, .008);
        }
        for (const [item3, item4] of [[-1, -.014], [1, .002], [-1, .018]]) {
          paintThread(drawing, z, callback(bandBackAngle) + item3 * .002, y.h / 2 + item4 * height, callback(bandBackAngle) + item3 * .03, y.h / 2 + item4 * 1.5 * height, .006, value8, -1.6);
        }
        shadeFabricEdges(drawing, y, .06);
      }
    });
    outfit.dye(value2, .05, .4, .6, fabricIndex.nylon);
    for (const item of [-.024, .026]) {
      limbBandBuilder.ribbon([[thigh + item * .7 * height, .75], [thigh + item * height, bandOuterAngle], [thigh + item * 1.25 * height, bandBackAngle], [thigh + item * height, bandBackAngle + bandOuterAngle], [thigh + item * .7 * height, patchFullTurn - .75]], .0062 * height, .0022 * height, {
        cols: outfit.n(12, 8),
        base: .0036 * height,
        dens: 560,
        paint: (drawing, y, z) => {
          const value9 = y.w * .2;
          fillAtlasPatch(drawing, y, value2);
          for (const item2 of [.16, .84]) {
            paintClothStitches(drawing, z, polylinePath([[0, y.h * item2], [y.w, y.h * item2]]), contrastTrim(value2, .6));
          }
          shadeFabricEdges(drawing, y, .16, .24, .4);
          drawing.fillStyle = first.color;
          drawing.fillRect(value9, 0, .018, y.h);
          blurReliefFill(z, y, value10 => {
            value10.rect(value9, 0, .018, y.h);
          }, 1.4);
          drawing.fillStyle = value8;
          for (let index = 0; index < 4; index++) {
            drawing.fillRect(value9 + .003 + index * .0036, y.h * .24, .0014, y.h * .52);
          }
        }
      });
    }
    outfit.dye(value, .22, .6, .8, fabricIndex.rubber);
    limbBandBuilder.pad({
      s: thigh,
      a: bandFrontAngle,
      w: value6,
      d: value7,
      edge,
      lift: .0125 * height,
      dome: .0045 * height,
      base: .003 * height,
      dens: 820,
      paint: (x, y, z) => {
        const ratio = y.w / 2;
        const ratio2 = y.h / 2;
        const value9 = shadeColor(value, colorBrightness(value) > .25 ? .62 : 1.5);
        const callback = crewCrestPath(crew, ratio, ratio2, .0115);
        const value10 = polylinePath(Array.from({
          length: 36
        }, (first2, second) => {
          const value11 = second / 36 * patchFullTurn;
          const value12 = edge(value11) * .8;
          return [ratio + Math.cos(value11) * value12 * value6, ratio2 - Math.sin(value11) * value12 * value7];
        }), true);
        const apply = callback2 => {
          x.strokeStyle = value9;
          z.strokeStyle = reliefColor(-1.8);
          for (const item5 of [x, z]) {
            item5.lineWidth = .0024;
            item5.lineCap = "round";
            item5.beginPath();
            callback2(item5);
            item5.stroke();
          }
        };
        fillAtlasPatch(x, y, value);
        apply(value10);
        for (const item2 of [-1, 1]) {
          for (const item3 of [.36, .55]) {
            apply(quadraticPath([[ratio - value6 * .5, ratio2 + item2 * item3 * value7], [ratio, ratio2 + item2 * (item3 + .1) * value7], [ratio + value6 * .5, ratio2 + item2 * item3 * value7]]));
          }
        }
        x.fillStyle = first.color;
        x.beginPath();
        callback(x);
        x.fill("evenodd");
        blurReliefFill(z, y, callback, 1);
        x.fillStyle = shadeColor(value, .4);
        for (const item4 of [-1, 1]) {
          x.beginPath();
          x.arc(ratio + item4 * value6 * .88, ratio2, .0022, 0, patchFullTurn);
          x.fill();
        }
      }
    });
    limbBandBuilder.wear(value5, side);
  });
}

export { buildLegAccessories }
