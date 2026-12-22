// Appearance textures, model generator and cache. See issues 079, 076.

import { BufferGeometry, Float32BufferAttribute, Matrix4, Mesh, MeshBasicMaterial, MeshDepthMaterial, SkinnedMesh, Sphere, Vector3 } from 'three'
import { createAthleteRig } from './rig.js'
import { AthleteAtlas, colorBrightness, createAthleteBodyFields, proportionsHelper1, proportionsHelper6, proportionsSettings2 } from './proportions.js'
import { AthleteMeshBuilder, AthleteSkinSkeleton, BodyFlexUniforms, buildHeadSkin, combineAthleteGeometry, createAthleteWeightSamplers, createHeadFields, skeletonHelper12, skeletonHelper13, skeletonHelper4, skeletonLimit10, skeletonLimit6, skeletonLimit7, skeletonLimit8, skeletonLimit9 } from './skeleton.js'
import { AthleteBoneMatrices, HairMeshBuilder, buildSkinnedFingers, createHandPose, featuresHelper1, featuresHelper10, featuresHelper15, featuresHelper34, featuresHelper96, featuresHelper99, featuresLimit4 } from './features.js'
import { AttachmentDynamics, dynamicsHelper18, dynamicsHelper19 } from './dynamics.js'
import { ClothingBuilder, TorsoSurface, buildAthleteShoes, buildAthleteSocks, clothingHelper10, clothingHelper11, clothingHelper7, clothingHelper8, clothingHelper9 } from './clothing.js'
import { HeadwearBuilder, buildAndTuckHair, indexAccessoriesByType, resolveHairClearance } from './hair.js'
import { ContactShadow, buildGarmentCoverage } from './surfaces.js'
import { hasLimbMarks, paintFace, paintLeg, paintLimbMarks, paintSkinDetails, paintTattoo, paintTorso, paintUpperArm } from './paint.js'
import { facesHelper5, facesValue1, facesValue2 } from './faces.js'
import { AthleteExpression, FacialDeformation, accessoriesHelper3 } from './accessories.js'
import { sharedToonUniforms } from '../render/toon.js'
import { createAthleteHeadMaterial, createAthleteInkMaterial, createAthleteMaterial } from './materials.js'

const athleteShadowDepth = new MeshDepthMaterial();
const atlasSizes = [[1024, 512, 1], [1024, 1024, 1], [2048, 2048, 2], [4096, 2048, 3]];
function* assembleAthlete(def, options2) {
  let complete = false;
  const cleanup = [];
  function release() {
    for (const dispose of cleanup.splice(0)) dispose();
  }
  try {
    const detail = options2.detail ?? 2;
    let seed = 7;
    for (const item of def.id) {
      seed = (seed * 31 + item.charCodeAt(0)) % 9973;
    }
    const rig = createAthleteRig(def.body);
    const body = createAthleteBodyFields(def, rig.dims);
    const skin = new AthleteSkinSkeleton(rig, createHandPose(body));
    const dynamics = new AttachmentDynamics(skin.bones, skin.bind, rig.root, seed);
    const weights = createAthleteWeightSamplers(rig, addTorsoMasses(skin, dynamics, body));
    yield;
    const atlas = new AthleteAtlas(...atlasSizes[detail]);
    cleanup.push(() => atlas.dispose());
    const skinUV = atlas.swatch(def.look.skin);
    const bodyMesh = new AthleteMeshBuilder();
    bodyMesh.pen = {
      ...bodyMesh.pen,
      u: skinUV[0],
      v: skinUV[1],
      spec: .13,
      gloss: .5,
      skin: 1,
      mat: proportionsSettings2.skin
    };
    const head = createHeadFields(def, body);
    const torso = new TorsoSurface(body, detail);
    yield;
    const clothes = new ClothingBuilder(bodyMesh, body, weights, skin, dynamics, atlas, torso, detail, seed);
    const skinPen = {
      ...bodyMesh.pen
    };
    const accessories = indexAccessoriesByType(def.look.acc);
    const headwear2 = resolveHairClearance(accessories);
    const hasRightLeg = !accessories.blade_r;
    const height = body.h;
    const dims = body.d;
    if (headwear2.band && headwear2.band(0) > 15) {
      head.band = headwear2.band;
    }
    featuresHelper1(head, def);
    const outfit = yield* buildGarmentCoverage(clothes, def);
    yield;
    const athleteSocks = buildAthleteSocks(clothes, def, outfit.hem, hasRightLeg);
    yield;
    yield* buildAthleteShoes(clothes, def, outfit.hem, hasRightLeg);
    yield;
    yield* dynamicsHelper18(clothes, accessories, outfit, def);
    dynamicsHelper19(clothes, head, outfit);
    bodyMesh.pen = skinPen;
    yield;
    const apply = (first, second) => (first2, second2) => {
      const value19 = .42 * proportionsHelper6(first + second, first, -second2);
      return [1 - value19 * .7, 1 - value19, 1 - value19 * .85];
    };
    const matches = detail > 1;
    const value = detail ? atlas.rect(.9, .8, matches ? 380 : 180, (drawing, y, z) => {
      proportionsHelper1(drawing, y, def.look.skin);
      if (accessories.tattoo_neck) {
        const options3 = {
          ...y,
          w: .42,
          h: .2
        };
        drawing.save();
        drawing.scale(y.w / options3.w, .24 * y.h / options3.h);
        paintLimbMarks(drawing, options3, def, accessories.tattoo_neck.color);
        drawing.restore();
      }
      paintTorso(drawing, z, y, body, def, value19 => y.h * (1 - value19), seed, matches);
    }) : null;
    const value2 = yield* clothingHelper7(bodyMesh, body, weights, detail, outfit.torso, (value19, value20, value21, value22, value23) => featuresLimit4 * height * outfit.under(value19, value20, value21, value22, value23), value);
    bodyMesh.tint(value2, (x, y, z) => {
      if (y < head.oy - .07 * height) {
        return 1;
      }
      const ratio = head.bind(x, y + 1.6 * head.sc, z + 2.2 * head.sc) / head.sc;
      const value19 = .25 * proportionsHelper6(2.6, -.4, ratio) * proportionsHelper6(-2.5 * head.sc, .5 * head.sc, z);
      return [1 - value19 * .55, 1 - value19 * .72, 1 - value19 * .62];
    });
    bodyMesh.tint(value2, (x, y, z) => 1 - .5 * proportionsHelper6(.03 * height, .004 * height, body.armB(x, y, z)) * proportionsHelper6(dims.shoulderY - .012 * height, dims.shoulderY - .034 * height, y));
    bodyMesh.each(value2, value19 => {
      bodyMesh.srf[value19 * 3] = 0;
    });
    yield;
    const value3 = clothingHelper8(body) + .035 * height;
    const value4 = proportionsHelper6(.62, .26, colorBrightness(def.look.skin));
    const apply2 = (first, second) => detail ? atlas.rect(.28, value3, matches ? 540 : 260, (x, y, z) => {
      if (second) {
        paintTattoo(x, y, def, second.color, seed + (first === "l" ? 0 : 1), .035 * height, dims.upperArm, dims.foreArm);
      } else {
        proportionsHelper1(x, y, def.look.skin);
      }
      paintUpperArm(x, z, y, body, def, first, .035 * height, seed, matches);
    }) : null;
    const value5 = apply2("l", accessories.tattoo_l);
    const value6 = accessories.tattoo_l || accessories.tattoo_r || hasLimbMarks(def.look, "arm") ? apply2("r", accessories.tattoo_r) : value5;
    const apply3 = (x, y, z, w) => {
      const values = clothes.wraps.filter(item5 => item5.limb === z && item5.side !== -w);
      const value19 = .014 * height;
      const {
        pos,
        nrm
      } = bodyMesh;
      if (values.length) {
        bodyMesh.drop(x, value20 => values.some(item5 => y[value20 - x.v0] > item5.from + value19 && y[value20 - x.v0] < item5.to - value19));
        bodyMesh.each(x, value20 => {
          const value21 = .0028 * height * Math.max(...values.map(item5 => proportionsHelper6(0, .007 * height, Math.min(y[value20 - x.v0] - item5.from, item5.to - y[value20 - x.v0]))));
          for (let index3 = value20 * 3; index3 < value20 * 3 + 3; index3++) {
            pos[index3] -= nrm[index3] * value21;
          }
        });
        bodyMesh.tint(x, (x2, y2, z2, w2) => {
          const value20 = .5 * Math.max(...values.map(item5 => proportionsHelper6(.016 * height, 0, Math.max(item5.from - y[w2 - x.v0], y[w2 - x.v0] - item5.to))));
          return [1 - value20 * .5, 1 - value20 * .72, 1 - value20 * .62];
        });
      }
    };
    const apply4 = value19 => {
      const float32Array = new Float32Array(value19.v1 - value19.v0);
      bodyMesh.each(value19, (x, y, z) => {
        float32Array[x - value19.v0] = -z;
      });
      return float32Array;
    };
    yield;
    const value7 = yield* clothingHelper9(bodyMesh, body, weights, detail, value5, outfit.arm, value4);
    const items = apply4(value7);
    if (outfit.arm > 0) {
      bodyMesh.tint(value7, apply(outfit.arm + .03 * height, .03 * height));
    }
    if (outfit.arm > 0 && outfit.arm < dims.upperArm) {
      bodyMesh.each(value7, value19 => {
        const value20 = .005 * height * proportionsHelper6(outfit.arm + .045 * height, outfit.arm + .02 * height, items[value19 - value7.v0]);
        bodyMesh.pos[value19 * 3] -= bodyMesh.nrm[value19 * 3] * value20;
        bodyMesh.pos[value19 * 3 + 2] -= bodyMesh.nrm[value19 * 3 + 2] * value20;
      });
    }
    bodyMesh.move(value7, skin.bind[facesValue1.armL]);
    if (outfit.arm > 0) {
      skeletonHelper4(bodyMesh, value7, skin.bind[facesValue1.armL], outfit.arm + .03 * height);
    }
    const {
      r: value8,
      roots
    } = yield* buildSkinnedFingers(bodyMesh, body, detail, featuresHelper96(atlas, body, def.look, detail), value4);
    bodyMesh.move(value8, skin.bind[facesValue1.armL]);
    const value9 = bodyMesh.mirror(value7, facesHelper5, value6 ?? undefined);
    apply3(value7, items, "arm", 1);
    apply3(value9, items, "arm", -1);
    const value10 = bodyMesh.mirror(value8, facesHelper5);
    const value11 = dims.upperArm + dims.foreArm;
    const items2 = items.map(item5 => proportionsHelper6(value11, value11 + .1 * dims.palm, item5));
    for (const [item2, item3, item4] of [[accessories.gloves ?? accessories.glove_l, value7, value8], [accessories.gloves ?? accessories.glove_r, value9, value10]]) {
      if (item2) {
        clothingHelper10(bodyMesh, item3, items2, def.look.skin, item2.color);
        clothingHelper10(bodyMesh, item4, roots, def.look.skin, item2.color);
      }
    }
    yield;
    const minValue = Math.min(outfit.leg, athleteSocks - .03 * height);
    const apply5 = (first, second) => {
      const minValue2 = Math.min(minValue, second - .03 * height);
      if (!detail || second - minValue2 < .06 * height) {
        return null;
      }
      return atlas.rect(.36, second - minValue2, matches ? 420 : 200, (x, y, z) => paintLeg(x, z, y, body, def, first, -minValue2, seed, matches));
    };
    const apply6 = function* (first, second) {
      const value19 = yield* clothingHelper11(bodyMesh, body, weights, detail, second, Math.min(minValue, first - .03 * height), first, outfit.hem - outfit.open, outfit.open);
      const value20 = apply4(value19);
      bodyMesh.each(value19, (x, y, z, w) => {
        const value21 = 1 - Math.min(.7, outfit.lap(-z, Math.atan2(y, w)) / (Math.hypot(y, w) || 1));
        bodyMesh.pos[x * 3] *= value21;
        bodyMesh.pos[x * 3 + 2] *= value21;
      });
      if (outfit.open) {
        bodyMesh.each(value19, value21 => {
          bodyMesh.ink[value21] *= proportionsHelper6(outfit.hem - .04 * height, outfit.hem - .015 * height, value20[value21 - value19.v0]);
        });
      }
      bodyMesh.tint(value19, apply(outfit.hem, .05 * height));
      bodyMesh.move(value19, skin.bind[facesValue1.thighL]);
      skeletonHelper4(bodyMesh, value19, skin.bind[facesValue1.thighL], outfit.hem);
      return {
        r: value19,
        s: value20
      };
    };
    const value12 = apply5("l", athleteSocks);
    const value13 = yield* apply6(athleteSocks, value12);
    const value14 = hasRightLeg && hasLimbMarks(def.look, "leg") ? apply5("r", athleteSocks) : value12;
    if (hasRightLeg) {
      apply3(bodyMesh.mirror(value13.r, facesHelper5, value14 ?? undefined), value13.s, "leg", -1);
    } else {
      const value15 = accessoriesHelper3(clothes);
      clothes.flip((yield* apply6(value15, apply5("r", value15))).r);
    }
    apply3(value13.r, value13.s, "leg", 1);
    yield;
    const headMesh = new AthleteMeshBuilder(6e3, 3e4);
    headMesh.pen = {
      ...bodyMesh.pen,
      spec: .1,
      gloss: .4,
      bone: facesValue1.head
    };
    const value16 = detail > 2 ? 22 : 15;
    const value17 = atlas.rect(skeletonLimit8, skeletonLimit7 - skeletonLimit6, value16, function* (x, y, z) {
      paintFace(x, y, def, head, z);
      yield;
      yield* featuresHelper15(x, y, def, head, z);
    });
    const value18 = yield* buildHeadSkin(headMesh, head, detail, value17, featuresHelper10(def.look.hair.style, head, headwear2.lid));
    yield;
    yield* featuresHelper99(bodyMesh, value2, headMesh, value18, body, head);
    yield;
    headMesh.mirror(skeletonHelper12(headMesh, head, detail, atlas.rect(skeletonLimit9, skeletonLimit10, value16, (x, y, z) => paintSkinDetails(x, y, def, z))), value19 => value19);
    yield;
    const {
      hair,
      facialHair
    } = def.look;
    const strands = new HairMeshBuilder(headMesh, head, body, skin, dynamics, atlas, detail, hair.color, hair.tips, seed, headwear2, Math.max(.5, outfit.coat / head.sc));
    yield* featuresHelper34(strands, facialHair);
    yield;
    const hairBuilder = new HeadwearBuilder(headMesh, head, strands, atlas, detail, def);
    hairBuilder.soft(accessories);
    const faceVertices = headMesh.nv;
    yield;
    yield* buildAndTuckHair(strands, hair.style);
    yield;
    hairBuilder.build(accessories);
    yield;
    skeletonHelper13(headMesh, head, {
      v0: value18.v0,
      v1: headMesh.nv,
      i1: headMesh.ni
    });
    for (const {
      ni,
      idx,
      ink,
      noHull
    } of [bodyMesh, headMesh]) {
      for (let index = 0; index < ni; index += 3) {
        if (noHull[index / 3] === 0 && ink[idx[index]] + ink[idx[index + 1]] + ink[idx[index + 2]] < .001) {
          noHull[index / 3] = 1;
        }
      }
    }
    yield;
    yield* atlas.finish([bodyMesh, headMesh]);
    const bodyGeometry = yield* bodyMesh.finish(false);
    yield;
    const headGeometry = yield* headMesh.finish(true);
    yield;
    const geometry = combineAthleteGeometry(headGeometry, bodyGeometry);
    cleanup.push(() => geometry.head.dispose());
    cleanup.push(() => geometry.body.dispose());
    cleanup.push(() => geometry.ink.dispose());
    yield;
    const uniforms = sharedToonUniforms();
    const expression = new AthleteExpression(def, head, seed);
    const flex = new BodyFlexUniforms(skin.bones, dynamics);
    const bodyMaterial = createAthleteMaterial(atlas, uniforms, {
      body: flex.u,
      face: expression.neck
    });
    cleanup.push(() => bodyMaterial.dispose());
    const headMaterial = createAthleteHeadMaterial(atlas, uniforms, expression.u, expression.gaze);
    cleanup.push(() => headMaterial.dispose());
    const inkMaterial = createAthleteInkMaterial(flex.u);
    cleanup.push(() => inkMaterial.dispose());
    const skeleton = skin.finish();
    cleanup.push(() => skeleton.dispose());
    const matrices = new AthleteBoneMatrices(rig, skin.bones, skeleton, facesValue2);
    yield;
    dynamics.update(0);
    dynamics.reset();
    matrices.outer();
    flex.update();
    yield;
    const bounds = new Sphere(new Vector3(0, .55 * height, 0), 1.4 * height);
    const bindMesh = (name, y, z) => {
      const skinnedMesh = new SkinnedMesh(y, z);
      skinnedMesh.name = name;
      skinnedMesh.bind(skeleton, new Matrix4());
      skinnedMesh.boundingSphere = bounds;
      matrices.hold(skinnedMesh);
      return skinnedMesh;
    };
    const bodySurface = bindMesh("body", geometry.body, bodyMaterial);
    const headSurface = bindMesh("head", geometry.head, headMaterial);
    bodySurface.receiveShadow = headSurface.receiveShadow = true;
    bindMesh("ink", geometry.ink, inkMaterial);
    bodySurface.castShadow = true;
    bodySurface.customDepthMaterial = athleteShadowDepth;
    const {
      start,
      count
    } = geometry.body.drawRange;
    bodySurface.onBeforeShadow = () => {
      geometry.body.setDrawRange(0, geometry.whole);
    };
    bodySurface.onAfterShadow = () => {
      geometry.body.setDrawRange(start, count);
    };
    const contact = new ContactShadow(rig);
    cleanup.push(() => contact.dispose());
    matrices.hold(contact.mesh);
    const lens = createGlassesLens(hairBuilder, head.sc);
    cleanup.push(() => lens?.geometry.dispose());
    cleanup.push(() => lens?.material.dispose());
    if (lens) {
      matrices.hold(lens, rig.bones.head);
    }
    let deformCount = 0;
    for (let index2 = 0; index2 < faceVertices; index2++) {
      deformCount = Math.max(deformCount, headGeometry.remap[index2] + 1);
    }
    const deformation = new FacialDeformation(geometry.head, head, deformCount, body.torso);
    const scheduler = new ExpressionScheduler();
    cleanup.push(() => scheduler.leave());
    yield* deformation.learn();
    complete = true;
    return {
      def,
      rig,
      root: rig.root,
      setTeamLight(first, value19 = 1.5) {
        if (first === null) {
          uniforms.uTeamRimStrength.value = 0;
        } else {
          uniforms.uTeamRim.value.set(first);
          uniforms.uTeamRimStrength.value = value19;
        }
      },
      setExpression(value19) {
        expression.set(value19);
      },
      setGaze(value19) {
        expression.look(value19);
      },
      update(value19) {
        matrices.core();
        skin.drive();
        matrices.inner();
        dynamics.update(value19);
        matrices.outer();
        flex.update();
        contact.update();
        if (scheduler.mine(expression.update(value19, rig.bones.head), value19)) {
          deformation.apply(expression.acts);
        }
      },
      setShadow(visible) {
        bodySurface.castShadow = contact.mesh.visible = visible;
      },
      dispose() {
        release();
      },
      resetMotion() {
        dynamics.reset();
      }
    };
  } finally {
    if (!complete) release();
  }
}
async function buildAthleteModel(def, options = {}, budgetMs = 5, keepBuilding = () => true) {
  const iterator = assembleAthlete(def, options);
  try {
    do {
      const deadline = performance.now() + (typeof budgetMs === 'number' ? budgetMs : budgetMs());
      do {
        const step = iterator.next();
        if (step.done) return step.value;
      } while (performance.now() < deadline);
      await new Promise(resolve => requestAnimationFrame(resolve));
    } while (keepBuilding());
    return null;
  } finally {
    iterator.return();
  }
}
class ExpressionScheduler {
  static all = [];
  static next = 0;
  late = -1;
  asked = 0;
  constructor() {
    ExpressionScheduler.all.push(this);
  }
  mine(changed, dt) {
    if (this.late < 0) {
      if (!changed) {
        return false;
      }
      this.late = 0;
    }
    this.late += dt;
    const value4 = this.asked = performance.now();
    if (this.late < .07) {
      if (value4 < ExpressionScheduler.next) {
        return false;
      }
      for (const item28 of ExpressionScheduler.all) {
        if (item28 !== this && item28.late >= 0 && value4 - item28.asked < 50 && item28.late + dt > this.late + 1e-6 && item28.asked < value4 - 4) {
          return false;
        }
      }
    }
    ExpressionScheduler.next = Math.max(value4 - 8, ExpressionScheduler.next) + 8;
    this.late = -1;
    return true;
  }
  leave() {
    ExpressionScheduler.all.splice(ExpressionScheduler.all.indexOf(this), 1);
  }
}
function addTorsoMasses(skin, dynamics, body) {
  const {
    h: body2,
    y: body3
  } = body;
  const belly = body.spec.belly;
  const items = [];
  const apply = (value, value2, value3, value4, value5, value6, most) => {
    const bone = skin.add(value, value2, [0, value3, .05 * body2]);
    dynamics.mass(bone, {
      stiff: 420,
      damp: 13,
      most
    });
    items.push({
      bone,
      at: (x, y, z) => value6 * proportionsHelper6(1, .3, Math.hypot(x / value4, (y - value3) / value5)) * proportionsHelper6(-.01 * body2, .05 * body2, z)
    });
  };
  if (!(belly < .3)) {
    apply("belly", facesValue1.spine, body3(.6) - .012 * body2 * belly, .13 * body2, .12 * body2, .85, .016 * body2 * (.4 + .6 * belly));
    if (belly > .55 && body.fem < .5) {
      apply("chest", facesValue1.chest, body3(.733), .1 * body2, .055 * body2, .7, .008 * body2);
    }
  }
  return items;
}
// Scale the lens positions for the head bone and return a transparent mesh at render order 2 with depth writes off, or null for an empty index list.
function createGlassesLens(hairBuilder, scale) {
  const {
    p: positions2,
    c: colors,
    i: indices
  } = hairBuilder.lens;
  if (!indices.length) {
    return null;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions2.map(item => item * scale), 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 4));
  geometry.setIndex(indices);
  const lensMesh = new Mesh(geometry, new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false
  }));
  lensMesh.renderOrder = 2;
  return lensMesh;
}

export { buildAthleteModel }
