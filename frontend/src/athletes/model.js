// Appearance textures, model generator and cache. See issues 079, 076.

import { BufferGeometry, Float32BufferAttribute, Matrix4, Mesh, MeshBasicMaterial, MeshDepthMaterial, SkinnedMesh, Sphere, Vector3 } from 'three'
import { createAthleteRig } from './rig.js'
import { createAthleteBodyFields } from './proportions.js'
import { AthleteSkinSkeleton, athleteBoneIndex, baseSkinBoneCount, mirrorBoneIndex } from './skeleton.js'
import { allocateHandTextures, buildSkinnedFingers, createHandPose } from './fingers.js'
import { AttachmentDynamics } from './dynamics.js'
import { createAthleteWeightSamplers } from './weights.js'
import { AthleteAtlas, colorBrightness, fillAtlasPatch } from './atlas.js'
import { AthleteMeshBuilder, combineAthleteGeometry } from './mesh.js'
import { fabricIndex } from './weave.js'
import { buildEarMesh, buildHeadSkin, createHeadFields, earTextureHeight, earTextureWidth, faceTextureMaxY, faceTextureMinY, faceTextureWidth } from './head.js'
import { TorsoSurface } from './torso.js'
import { ClothingBuilder } from './clothing.js'
import { HeadwearBuilder, indexAccessoriesByType, resolveHairClearance } from './headwear.js'
import { makeScalpCullingTest, prepareHairline } from './hairline.js'
import { buildGarmentCoverage } from './surfaces.js'
import { buildAthleteShoes, buildAthleteSocks } from './footwear.js'
import { assembleBodyAccessories } from './waist.js'
import { registerAthleteColliders } from './colliders.js'
import { smoothBodyStep } from './fields.js'
import { hasLimbMarks, paintFace, paintLeg, paintLimbMarks, paintSkinDetails, paintTattoo, paintTorso, paintUpperArm } from './paint.js'
import { armToPalmLength, buildArmMesh, buildLegMesh, buildTorsoMesh, tintGlove } from './body.js'
import { shirtClearanceFactor } from './fabric.js'
import { BodyFlexUniforms, applySleeveDepthBias } from './arm-depth.js'
import { bladeStartDistance } from './blade.js'
import { paintScalpAndBeard } from './scalp.js'
import { blendNeckAndHead } from './neck.js'
import { HairMeshBuilder } from './strands.js'
import { buildFacialHair } from './beard.js'
import { buildAndTuckHair } from './hair.js'
import { fitMeshToHead } from './features.js'
import { sharedToonUniforms } from '../render/toon.js'
import { AthleteExpression, FacialDeformation } from './expression.js'
import { createAthleteHeadMaterial, createAthleteInkMaterial, createAthleteMaterial } from './materials.js'
import { AthleteBoneMatrices } from './bone-matrices.js'
import { ContactShadow } from './contact-shadow.js'

// Share one depth material across body meshes for the combined head and body shadow pass and keep it alive when individual models are disposed.
const athleteShadowDepth = new MeshDepthMaterial();
// Select the color and relief atlas width and height in pixels and the initial packing density multiplier for detail levels 0 through 3.
const atlasSizes = [[1024, 512, 1], [1024, 1024, 1], [2048, 2048, 2], [4096, 2048, 3]];
// Build the rig, clothing, skin and head in stages, bind body, head and ink to one skeleton, then learn facial deformations before returning the model and its per-instance cleanup.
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
      mat: fabricIndex.skin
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
    prepareHairline(head, def);
    const outfit = yield* buildGarmentCoverage(clothes, def);
    yield;
    const legEndDistance = buildAthleteSocks(clothes, def, outfit.hem, hasRightLeg);
    yield;
    yield* buildAthleteShoes(clothes, def, outfit.hem, hasRightLeg);
    yield;
    yield* assembleBodyAccessories(clothes, accessories, outfit, def);
    registerAthleteColliders(clothes, head, outfit);
    bodyMesh.pen = skinPen;
    yield;
    const makeHemShade = (first, second) => (first2, second2) => {
      const value2 = .42 * smoothBodyStep(first + second, first, -second2);
      return [1 - value2 * .7, 1 - value2, 1 - value2 * .85];
    };
    const highDetailSkin = detail > 1;
    const torsoPatch = detail ? atlas.rect(.9, .8, highDetailSkin ? 380 : 180, (drawing, y, z) => {
      fillAtlasPatch(drawing, y, def.look.skin);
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
      paintTorso(drawing, z, y, body, def, value2 => y.h * (1 - value2), seed, highDetailSkin);
    }) : null;
    const torsoRange = yield* buildTorsoMesh(bodyMesh, body, weights, detail, outfit.torso, (value2, value3, value4, value5, value6) => shirtClearanceFactor * height * outfit.under(value2, value3, value4, value5, value6), torsoPatch);
    bodyMesh.tint(torsoRange, (x, y, z) => {
      if (y < head.oy - .07 * height) {
        return 1;
      }
      const ratio = head.bind(x, y + 1.6 * head.sc, z + 2.2 * head.sc) / head.sc;
      const value2 = .25 * smoothBodyStep(2.6, -.4, ratio) * smoothBodyStep(-2.5 * head.sc, .5 * head.sc, z);
      return [1 - value2 * .55, 1 - value2 * .72, 1 - value2 * .62];
    });
    bodyMesh.tint(torsoRange, (x, y, z) => 1 - .5 * smoothBodyStep(.03 * height, .004 * height, body.armB(x, y, z)) * smoothBodyStep(dims.shoulderY - .012 * height, dims.shoulderY - .034 * height, y));
    bodyMesh.each(torsoRange, value2 => {
      bodyMesh.srf[value2 * 3] = 0;
    });
    yield;
    const armPatchLength = armToPalmLength(body) + .035 * height;
    const palmLightening = smoothBodyStep(.62, .26, colorBrightness(def.look.skin));
    const allocateArmPatch = (first, second) => detail ? atlas.rect(.28, armPatchLength, highDetailSkin ? 540 : 260, (x, y, z) => {
      if (second) {
        paintTattoo(x, y, def, second.color, seed + (first === "l" ? 0 : 1), .035 * height, dims.upperArm, dims.foreArm);
      } else {
        fillAtlasPatch(x, y, def.look.skin);
      }
      paintUpperArm(x, z, y, body, def, first, .035 * height, seed, highDetailSkin);
    }) : null;
    const leftArmPatch = allocateArmPatch("l", accessories.tattoo_l);
    const rightArmPatch = accessories.tattoo_l || accessories.tattoo_r || hasLimbMarks(def.look, "arm") ? allocateArmPatch("r", accessories.tattoo_r) : leftArmPatch;
    const fitSkinUnderWraps = (x, y, z, w) => {
      const values = clothes.wraps.filter(item5 => item5.limb === z && item5.side !== -w);
      const value2 = .014 * height;
      const {
        pos,
        nrm
      } = bodyMesh;
      if (values.length) {
        bodyMesh.drop(x, value3 => values.some(item5 => y[value3 - x.v0] > item5.from + value2 && y[value3 - x.v0] < item5.to - value2));
        bodyMesh.each(x, value3 => {
          const value4 = .0028 * height * Math.max(...values.map(item5 => smoothBodyStep(0, .007 * height, Math.min(y[value3 - x.v0] - item5.from, item5.to - y[value3 - x.v0]))));
          for (let index3 = value3 * 3; index3 < value3 * 3 + 3; index3++) {
            pos[index3] -= nrm[index3] * value4;
          }
        });
        bodyMesh.tint(x, (x2, y2, z2, w2) => {
          const value3 = .5 * Math.max(...values.map(item5 => smoothBodyStep(.016 * height, 0, Math.max(item5.from - y[w2 - x.v0], y[w2 - x.v0] - item5.to))));
          return [1 - value3 * .5, 1 - value3 * .72, 1 - value3 * .62];
        });
      }
    };
    const measureLimbDistances = value2 => {
      const float32Array = new Float32Array(value2.v1 - value2.v0);
      bodyMesh.each(value2, (x, y, z) => {
        float32Array[x - value2.v0] = -z;
      });
      return float32Array;
    };
    yield;
    const leftArmRange = yield* buildArmMesh(bodyMesh, body, weights, detail, leftArmPatch, outfit.arm, palmLightening);
    const armDistances = measureLimbDistances(leftArmRange);
    if (outfit.arm > 0) {
      bodyMesh.tint(leftArmRange, makeHemShade(outfit.arm + .03 * height, .03 * height));
    }
    if (outfit.arm > 0 && outfit.arm < dims.upperArm) {
      bodyMesh.each(leftArmRange, value2 => {
        const value3 = .005 * height * smoothBodyStep(outfit.arm + .045 * height, outfit.arm + .02 * height, armDistances[value2 - leftArmRange.v0]);
        bodyMesh.pos[value2 * 3] -= bodyMesh.nrm[value2 * 3] * value3;
        bodyMesh.pos[value2 * 3 + 2] -= bodyMesh.nrm[value2 * 3 + 2] * value3;
      });
    }
    bodyMesh.move(leftArmRange, skin.bind[athleteBoneIndex.armL]);
    if (outfit.arm > 0) {
      applySleeveDepthBias(bodyMesh, leftArmRange, skin.bind[athleteBoneIndex.armL], outfit.arm + .03 * height);
    }
    const {
      r: leftFingerRange,
      roots: fingerRootWeights
    } = yield* buildSkinnedFingers(bodyMesh, body, detail, allocateHandTextures(atlas, body, def.look, detail), palmLightening);
    bodyMesh.move(leftFingerRange, skin.bind[athleteBoneIndex.armL]);
    const rightArmRange = bodyMesh.mirror(leftArmRange, mirrorBoneIndex, rightArmPatch ?? undefined);
    fitSkinUnderWraps(leftArmRange, armDistances, "arm", 1);
    fitSkinUnderWraps(rightArmRange, armDistances, "arm", -1);
    const rightFingerRange = bodyMesh.mirror(leftFingerRange, mirrorBoneIndex);
    const wristDistance = dims.upperArm + dims.foreArm;
    const palmGloveWeights = armDistances.map(item5 => smoothBodyStep(wristDistance, wristDistance + .1 * dims.palm, item5));
    for (const [item2, item3, item4] of [[accessories.gloves ?? accessories.glove_l, leftArmRange, leftFingerRange], [accessories.gloves ?? accessories.glove_r, rightArmRange, rightFingerRange]]) {
      if (item2) {
        tintGlove(bodyMesh, item3, palmGloveWeights, def.look.skin, item2.color);
        tintGlove(bodyMesh, item4, fingerRootWeights, def.look.skin, item2.color);
      }
    }
    yield;
    const legStartDistance = Math.min(outfit.leg, legEndDistance - .03 * height);
    const allocateLegPatch = (first, second) => {
      const minValue = Math.min(legStartDistance, second - .03 * height);
      if (!detail || second - minValue < .06 * height) {
        return null;
      }
      return atlas.rect(.36, second - minValue, highDetailSkin ? 420 : 200, (x, y, z) => paintLeg(x, z, y, body, def, first, -minValue, seed, highDetailSkin));
    };
    const buildLeg = function* (first, second) {
      const value2 = yield* buildLegMesh(bodyMesh, body, weights, detail, second, Math.min(legStartDistance, first - .03 * height), first, outfit.hem - outfit.open, outfit.open);
      const value3 = measureLimbDistances(value2);
      bodyMesh.each(value2, (x, y, z, w) => {
        const value4 = 1 - Math.min(.7, outfit.lap(-z, Math.atan2(y, w)) / (Math.hypot(y, w) || 1));
        bodyMesh.pos[x * 3] *= value4;
        bodyMesh.pos[x * 3 + 2] *= value4;
      });
      if (outfit.open) {
        bodyMesh.each(value2, value4 => {
          bodyMesh.ink[value4] *= smoothBodyStep(outfit.hem - .04 * height, outfit.hem - .015 * height, value3[value4 - value2.v0]);
        });
      }
      bodyMesh.tint(value2, makeHemShade(outfit.hem, .05 * height));
      bodyMesh.move(value2, skin.bind[athleteBoneIndex.thighL]);
      applySleeveDepthBias(bodyMesh, value2, skin.bind[athleteBoneIndex.thighL], outfit.hem);
      return {
        r: value2,
        s: value3
      };
    };
    const leftLegPatch = allocateLegPatch("l", legEndDistance);
    const leftLeg2 = yield* buildLeg(legEndDistance, leftLegPatch);
    const rightLegPatch = hasRightLeg && hasLimbMarks(def.look, "leg") ? allocateLegPatch("r", legEndDistance) : leftLegPatch;
    if (hasRightLeg) {
      fitSkinUnderWraps(bodyMesh.mirror(leftLeg2.r, mirrorBoneIndex, rightLegPatch ?? undefined), leftLeg2.s, "leg", -1);
    } else {
      const value = bladeStartDistance(clothes);
      clothes.flip((yield* buildLeg(value, allocateLegPatch("r", value))).r);
    }
    fitSkinUnderWraps(leftLeg2.r, leftLeg2.s, "leg", 1);
    yield;
    const headMesh = new AthleteMeshBuilder(6e3, 3e4);
    headMesh.pen = {
      ...bodyMesh.pen,
      spec: .1,
      gloss: .4,
      bone: athleteBoneIndex.head
    };
    const faceTexelDensity = detail > 2 ? 22 : 15;
    const facePatch = atlas.rect(faceTextureWidth, faceTextureMaxY - faceTextureMinY, faceTexelDensity, function* (x, y, z) {
      paintFace(x, y, def, head, z);
      yield;
      yield* paintScalpAndBeard(x, y, def, head, z);
    });
    const faceRange = yield* buildHeadSkin(headMesh, head, detail, facePatch, makeScalpCullingTest(def.look.hair.style, head, headwear2.lid));
    yield;
    yield* blendNeckAndHead(bodyMesh, torsoRange, headMesh, faceRange, body, head);
    yield;
    headMesh.mirror(buildEarMesh(headMesh, head, detail, atlas.rect(earTextureWidth, earTextureHeight, faceTexelDensity, (x, y, z) => paintSkinDetails(x, y, def, z))), value2 => value2);
    yield;
    const {
      hair,
      facialHair
    } = def.look;
    const strands = new HairMeshBuilder(headMesh, head, body, skin, dynamics, atlas, detail, hair.color, hair.tips, seed, headwear2, Math.max(.5, outfit.coat / head.sc));
    yield* buildFacialHair(strands, facialHair);
    yield;
    const hairBuilder = new HeadwearBuilder(headMesh, head, strands, atlas, detail, def);
    hairBuilder.soft(accessories);
    const faceVertices = headMesh.nv;
    yield;
    yield* buildAndTuckHair(strands, hair.style);
    yield;
    hairBuilder.build(accessories);
    yield;
    fitMeshToHead(headMesh, head, {
      v0: faceRange.v0,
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
    const matrices = new AthleteBoneMatrices(rig, skin.bones, skeleton, baseSkinBoneCount);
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
      setTeamLight(first, value2 = 1.5) {
        if (first === null) {
          uniforms.uTeamRimStrength.value = 0;
        } else {
          uniforms.uTeamRim.value.set(first);
          uniforms.uTeamRimStrength.value = value2;
        }
      },
      setExpression(value2) {
        expression.set(value2);
      },
      setGaze(value2) {
        expression.look(value2);
      },
      update(value2) {
        matrices.core();
        skin.drive();
        matrices.inner();
        dynamics.update(value2);
        matrices.outer();
        flex.update();
        contact.update();
        if (scheduler.mine(expression.update(value2, rig.bones.head), value2)) {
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
// Advance at least one step per fixed or dynamically budgeted slice and return null after a frame wait if demand lapses, leaving any partial registrations intact.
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
// Schedule pending facial deformations on a shared 8 ms cadence, favor longer waits among recent requests and bypass throttling after 0.07 seconds of accumulated delay.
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
    const nowMs = this.asked = performance.now();
    if (this.late < .07) {
      if (nowMs < ExpressionScheduler.next) {
        return false;
      }
      for (const item26 of ExpressionScheduler.all) {
        if (item26 !== this && item26.late >= 0 && nowMs - item26.asked < 50 && item26.late + dt > this.late + 1e-6 && item26.asked < nowMs - 4) {
          return false;
        }
      }
    }
    ExpressionScheduler.next = Math.max(nowMs - 8, ExpressionScheduler.next) + 8;
    this.late = -1;
    return true;
  }
  leave() {
    ExpressionScheduler.all.splice(ExpressionScheduler.all.indexOf(this), 1);
  }
}
// Return torso skin weights for a belly spring at fullness 0.3 or higher and a chest spring when fullness exceeds 0.55 and the body shape's fem factor is below 0.5.
function addTorsoMasses(skin, dynamics, body) {
  const {
    h: height,
    y: heightAtFraction
  } = body;
  const bellyFullness = body.spec.belly;
  const influences = [];
  const addSpringInfluence = (value, value2, value3, value4, value5, value6, most) => {
    const bone = skin.add(value, value2, [0, value3, .05 * height]);
    dynamics.mass(bone, {
      stiff: 420,
      damp: 13,
      most
    });
    influences.push({
      bone,
      at: (x, y, z) => value6 * smoothBodyStep(1, .3, Math.hypot(x / value4, (y - value3) / value5)) * smoothBodyStep(-.01 * height, .05 * height, z)
    });
  };
  if (!(bellyFullness < .3)) {
    addSpringInfluence("belly", athleteBoneIndex.spine, heightAtFraction(.6) - .012 * height * bellyFullness, .13 * height, .12 * height, .85, .016 * height * (.4 + .6 * bellyFullness));
    if (bellyFullness > .55 && body.fem < .5) {
      addSpringInfluence("chest", athleteBoneIndex.chest, heightAtFraction(.733), .1 * height, .055 * height, .7, .008 * height);
    }
  }
  return influences;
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
