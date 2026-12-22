// Garment presets, fit, motion parameters and cuff painting. See issues 075.

import { fabricIndex } from './weave.js'
import { mixBodyValue } from './fields.js'
import { shadeColor } from './atlas.js'
import { reliefColor } from './seams.js'
import garmentDynamics from '../data/athletes/fabric/garmentDynamics.json' with {type:'json'}

const fabricByGarment = {
  tank: fabricIndex.mesh,
  tee: fabricIndex.cotton,
  cutoff: fabricIndex.cotton,
  hoodie: fabricIndex.fleece,
  hoodie_sl: fabricIndex.fleece,
  crop: fabricIndex.cotton,
  longsleeve: fabricIndex.cotton,
  tank_over_tee: fabricIndex.mesh,
  vest: fabricIndex.nylon,
  track_jacket: fabricIndex.nylon,
  overalls: fabricIndex.denim,
  shorts: fabricIndex.mesh,
  long_shorts: fabricIndex.mesh,
  short_shorts: fabricIndex.satin,
  joggers: fabricIndex.fleece,
  tights_shorts: fabricIndex.satin,
  cargo_shorts: fabricIndex.denim,
  track_pants: fabricIndex.nylon
};
const foldStyles = {
  mesh: {
    wide: .024,
    high: .0095,
    crisp: .15,
    many: 1
  },
  cotton: {
    wide: .0265,
    high: .0105,
    crisp: .3,
    many: .8
  },
  fleece: {
    wide: .041,
    high: .0155,
    crisp: 0,
    many: .4
  },
  nylon: {
    wide: .026,
    high: .0125,
    crisp: 1,
    many: .9
  },
  denim: {
    wide: .034,
    high: .0115,
    crisp: .75,
    many: .3
  }
};
const foldStyleForFabric = fabric => fabric === fabricIndex.mesh || fabric === fabricIndex.satin ? foldStyles.mesh : fabric === fabricIndex.fleece ? foldStyles.fleece : fabric === fabricIndex.nylon ? foldStyles.nylon : fabric === fabricIndex.denim ? foldStyles.denim : foldStyles.cotton;
const shirtClearanceFactor = .0045;
const baseHangLevel = .62;
const waistLevelForBody = body => .585 - body.spec.belly * .012;
const torsoLevel = level => level < .752 ? (level - .5) / .252 * .56 : .56 + (level - .752) / .04 * .28;
const hemAngles = [0, 1, 2, 3, 4, 5, 6, 7].map(item => item * Math.PI / 4);
const sleeveArcAngles = [0, 1, 2, 3, 4, 5, 6].map(item => mixBodyValue(.4, Math.PI * 2 - .4, item / 6));
function paintRibbedCuff(ctx, patch, top, bottom, color, reliefCtx) {
  ctx.fillStyle = color;
  ctx.fillRect(-.01, top, patch.w + .02, bottom - top);
  ctx.fillStyle = shadeColor(color, .72);
  const ribCount = Math.max(1, Math.round(patch.w / .0085));
  const spacing = patch.w / ribCount;
  for (let index = 0; index <= ribCount; index++) {
    if (ctx.fillRect(index * spacing - .0013, top, .0026, bottom - top), reliefCtx) {
      for (const [item, item2] of [[.0052, -.35], [.0026, -.95]]) {
        reliefCtx.fillStyle = reliefColor(item2);
        reliefCtx.fillRect(index * spacing - item / 2, top, item, bottom - top);
      }
    }
  }
  const value = top < 0 ? bottom - .003 : top;
  ctx.fillRect(-.01, value, patch.w + .02, .003);
  if (reliefCtx) {
    reliefCtx.fillStyle = reliefColor(-1.1);
    reliefCtx.fillRect(-.01, value, patch.w + .02, .0022);
  }
}

export { baseHangLevel, fabricByGarment, foldStyleForFabric, foldStyles, garmentDynamics, hemAngles, paintRibbedCuff, shirtClearanceFactor, sleeveArcAngles, torsoLevel, waistLevelForBody }
