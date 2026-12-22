// Appearance textures, model generator and cache. See issues 079, 076.

import { CourtLighting, createScreenPass, neutralGrade, sharedSceneUniforms } from '../render/graphics.js'
import { Color, Euler, HalfFloatType, MathUtils, PerspectiveCamera, Quaternion, Scene, Vector2, Vector3, WebGLRenderTarget } from 'three'
import portraitPoses from '../data/athletes/portrait-renderer/portraitPoses.json' with {type:'json'}
import portraitFragment from '../shaders/portraitFragment.glsl?raw'

const warmRimColor = "#ff6a12";
const coolRimColor = "#1896ff";
const portraitLighting = {
  key: {
    color: "#fff0de",
    intensity: 3.05,
    dir: [0, .48, 1]
  },
  fill: {
    color: "#a9bcff",
    intensity: .5,
    dir: [.9, .2, .6]
  },
  hemi: {
    sky: "#aab8f0",
    ground: "#6b4c58",
    intensity: 1.2
  },
  fog: {
    color: "#000000",
    near: 90,
    far: 100
  },
  envIntensity: .35,
  rim: {
    color: coolRimColor,
    intensity: 4
  },
  exposure: 1.02,
  bloom: {
    strength: 0,
    threshold: 1,
    radius: 0
  },
  grade: neutralGrade
};
const defaultPortraitPoses = [{
  face: "smug",
  much: .7,
  chin: 3,
  tilt: 5,
  drop: 5
}, {
  face: "grin",
  much: .7,
  chin: 3,
  tilt: -6,
  lean: 4
}, {
  face: "neutral",
  chin: 5,
  tilt: 3,
  lean: -4,
  body: 44
}, {
  face: "smug",
  much: .5,
  chin: -5,
  tilt: 7,
  lean: 8,
  drop: 7
}, {
  face: "grin",
  much: .45,
  chin: 5,
  tilt: 4,
  body: 42,
  shrug: 3
}];
const portraitRadians = Math.PI / 180;
const portraitFov = 17;
const portraitEyeLine = .36;
const portraitBorder = .025;
// Sample the silhouette alpha every four pixels to fit the second render, flip its rows for WebP output and use finally to restore render state and release the temporary model, lights and render targets.
function renderPortrait(athlete, model, renderer, width, height) {
  const scene = new Scene();
  const savedUniforms = {
    rim: sharedSceneUniforms.uEnvRim.value.clone(),
    rimK: sharedSceneUniforms.uEnvRimStrength.value,
    lo: sharedSceneUniforms.uLightsOut.value,
    px: sharedSceneUniforms.uPx.value,
    res: sharedSceneUniforms.uResolution.value.clone()
  };
  const previousTarget = renderer.getRenderTarget();
  const previousColor = renderer.getClearColor(new Color());
  const previousAlpha = renderer.getClearAlpha();
  const lighting = new CourtLighting(scene, 2048);
  const shadowCamera = lighting.key.shadow.camera;
  shadowCamera.left = -.9;
  shadowCamera.right = .9;
  shadowCamera.top = .9;
  shadowCamera.bottom = -.9;
  const renderTarget = new WebGLRenderTarget(width * 2, height * 2, {
    type: HalfFloatType,
    samples: 4
  });
  const outputTarget = new WebGLRenderTarget(width, height, {
    depthBuffer: false
  });
  const pass = createScreenPass(portraitFragment, {
    tSrc: {
      value: renderTarget.texture
    },
    uTexel: {
      value: new Vector2(1 / (width * 2), 1 / (height * 2))
    },
    uExposure: {
      value: portraitLighting.exposure
    }
  });
  try {
    const value = portraitPoses[athlete.id] ?? defaultPortraitPoses[[...athlete.id].reduce((first, text) => (first * 31 + text.charCodeAt(0)) % 9973, 11) % defaultPortraitPoses.length];
    const value2 = athlete.hand === "L" ? 1 : -1;
    const {
      rig
    } = model;
    const {
      head
    } = rig.bones;
    sharedSceneUniforms.uLightsOut.value = 0;
    sharedSceneUniforms.uPx.value = height * 2 / 1080;
    sharedSceneUniforms.uResolution.value.set(width * 2, height * 2);
    lighting.setLook(portraitLighting);
    model.setShadow(true);
    model.setTeamLight(warmRimColor, portraitLighting.rim.intensity);
    scene.add(model.root);
    const apply = (x, y, z, w) => rig.bones[x].rotation.set(y * portraitRadians, z * value2 * portraitRadians, w * value2 * portraitRadians);
    const {
      lean: value3 = 0,
      drop: value4 = 0,
      shrug: value5 = 0
    } = value;
    const [value6, value7] = value2 > 0 ? ["R", "L"] : ["L", "R"];
    model.root.rotation.y = value2 * (value.body ?? 34) * portraitRadians;
    apply("spine", value3 * .5, 0, value4 * .5);
    apply("chest", value3 * .5, 0, value4 * .5);
    apply("neck", -value3 * .4, 0, -value4 * .5);
    for (const [item, item2] of [[value6, -1], [value7, 1]]) {
      apply(`clav${item}`, 0, 0, item2 * (value5 - 3));
      apply(`arm${item}`, 6 - value3, 0, item2 * 13);
      apply(`fore${item}`, -24, -item2 * 10, 0);
    }
    model.root.updateMatrixWorld(true);
    const value8 = value2 * (value.head ?? 20) * portraitRadians;
    const value9 = new Quaternion().setFromEuler(new Euler(-(value.chin ?? 0) * portraitRadians, value8, -value2 * (value.tilt ?? 0) * portraitRadians, "YXZ"));
    head.quaternion.copy(head.parent.getWorldQuaternion(new Quaternion()).invert().multiply(value9));
    model.root.updateMatrixWorld(true);
    const point = new Vector3().setFromMatrixPosition(head.matrixWorld);
    const perspectiveCamera = new PerspectiveCamera(portraitFov, width / height, .1, 50);
    model.setExpression("neutral");
    model.setGaze(new Vector3(point.x, point.y + .1, 3));
    for (let index = 0; index < 60; index++) {
      model.update(1 / 30);
    }
    const value10 = !portraitPoses[athlete.id] && value.face === "grin" && (athlete.look.face.eyes === "hooded" || athlete.look.face.eyes === "narrow");
    model.setExpression(value.face);
    for (let index2 = -Math.log(1.002 - (value.much ?? 1) * (value10 ? .5 : 1)) / 17; index2 > 0; index2 -= .1) {
      model.update(Math.min(index2, .1));
    }
    lighting.key.position.set(Math.sin(value8 * .9), .32, Math.cos(value8 * .9)).multiplyScalar(6).add(point);
    lighting.key.target.position.copy(point);
    lighting.group.updateMatrixWorld(true);
    renderer.setClearColor(0, 0);
    const apply2 = (x, y, z) => {
      const ratio5 = x / 2 / Math.tan(portraitFov / 2 * portraitRadians);
      perspectiveCamera.position.set(y, z - .06, point.z + ratio5);
      perspectiveCamera.lookAt(y, z, point.z);
      perspectiveCamera.updateMatrixWorld(true);
      renderer.setRenderTarget(renderTarget);
      renderer.clear();
      renderer.render(scene, perspectiveCamera);
      pass.render(renderer, outputTarget);
      const uint8Array = new Uint8Array(width * height * 4);
      renderer.readRenderTargetPixels(outputTarget, 0, 0, width, height, uint8Array);
      return uint8Array;
    };
    const value11 = 1.3;
    const value12 = 4;
    const value13 = apply2(value11, point.x, point.y);
    const value14 = .6 * athlete.body.head * (.9 + .1 * (athlete.body.height / 1.9));
    let value142 = value14;
    let result = point.x;
    const apply3 = value16 => ((value16 + .5) / width - .5) * value11 * (width / height);
    const apply4 = value16 => ((value16 + .5) / height - .5) * value11;
    let result2 = 0;
    let ratio = 1 / 0;
    let ratio2 = -1 / 0;
    for (let index3 = 0; index3 < height; index3 += value12) {
      let result3 = 0;
      let ratio3 = 1 / 0;
      let ratio4 = -1 / 0;
      for (let index4 = 0; index4 < width; index4 += value12) {
        if (value13[(index3 * width + index4) * 4 + 3] > 127) {
          result3++;
          ratio3 = Math.min(ratio3, apply3(index4));
          ratio4 = Math.max(ratio4, apply3(index4));
        }
      }
      if (result3 * value12 > .035 * width) {
        result2 = Math.max(result2, apply4(index3));
      }
      if (apply4(index3) > -portraitEyeLine * value14 && result3) {
        ratio = Math.min(ratio, ratio3);
        ratio2 = Math.max(ratio2, ratio4);
      }
    }
    value142 = Math.max(value142, result2 / (1 - portraitEyeLine - portraitBorder), Math.min((ratio2 - ratio) * (height / width) / .99, value14 * 1.22));
    result = point.x + MathUtils.clamp((ratio + ratio2) / 2, -.06, .06);
    const value15 = apply2(value142, result, point.y + (.5 - portraitEyeLine) * value142);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    const imageData = context.createImageData(width, height);
    for (let index5 = 0; index5 < height; index5++) {
      imageData.data.set(value15.subarray((height - 1 - index5) * width * 4, (height - index5) * width * 4), index5 * width * 4);
    }
    context.putImageData(imageData, 0, 0);
    return canvas.toDataURL("image/webp", .9);
  } finally {
    renderer.setRenderTarget(previousTarget);
    renderer.setClearColor(previousColor, previousAlpha);
    sharedSceneUniforms.uEnvRim.value.copy(savedUniforms.rim);
    sharedSceneUniforms.uEnvRimStrength.value = savedUniforms.rimK;
    sharedSceneUniforms.uLightsOut.value = savedUniforms.lo;
    sharedSceneUniforms.uPx.value = savedUniforms.px;
    sharedSceneUniforms.uResolution.value.copy(savedUniforms.res);
    lighting.dispose();
    renderTarget.dispose();
    outputTarget.dispose();
    pass.material.dispose();
    model.dispose();
  }
}

export { renderPortrait }
