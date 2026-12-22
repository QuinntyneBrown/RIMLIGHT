// Ball, marks, action indicators, particles and effect controller. See issues 090.

import { Group, LinearMipmapLinearFilter, Mesh, MeshLambertMaterial, PlaneGeometry, SRGBColorSpace, Vector4, WebGLRenderTarget } from 'three'
import { effectClock } from './effect-pool.js'
import { posterAspect } from '../render/graphics.js'
import { clamp, saturate } from '../match/math.js'

const printLimit = 3;
const printWidth = 1.6;
const printHeight = printWidth * 4 / 3;
const printDelay = 2.2;
const printRevealSeconds = .24;
const printPositions = [9, 7.3, 5.6];
const defaultPrintWall = {
  z: 8.39,
  top: 2.5
};
const printWalls = {
  deepend: {
    z: 8.39,
    top: 2.12
  },
  pier: {
    z: 8.77,
    top: 2.5
  },
  crown: {
    z: 8.56,
    top: 2.5
  }
};
class WallPrints {
  group = new Group();
  sheets = [];
  asked = -9;
  last = -9;
  no = 0;
  constructor() {
    this.group.name = "prints";
    const value4 = new PlaneGeometry(printWidth, printHeight).translate(0, -printHeight / 2, 0);
    for (let index16 = 0; index16 < printLimit; index16++) {
      const into = new WebGLRenderTarget(384, 512, {
        depthBuffer: false,
        generateMipmaps: true,
        minFilter: LinearMipmapLinearFilter,
        colorSpace: SRGBColorSpace
      });
      into.texture.anisotropy = 4;
      const mesh = new Mesh(value4, new MeshLambertMaterial({
        map: into.texture,
        alphaTest: .5,
        color: "#d9d4ca",
        emissive: "#fff",
        emissiveMap: into.texture,
        emissiveIntensity: .22
      }));
      mesh.name = "print";
      mesh.receiveShadow = true;
      mesh.visible = false;
      this.group.add(mesh);
      this.sheets.push({
        mesh,
        into,
        crop: new Vector4(),
        seed: 0,
        at: -1,
        side: 0,
        place: 0
      });
    }
  }
  want() {
    if (effectClock.uT.value - this.last > 3) {
      this.asked = effectClock.uT.value;
    }
  }
  take(context, y, point) {
    const matches = effectClock.uT.value - this.asked < .5;
    this.asked = -9;
    if (!matches) {
      return null;
    }
    this.last = effectClock.uT.value;
    const {
      sheets
    } = this;
    const value4 = sheets.find(item29 => item29.at < 0) ?? sheets.reduce((first, second) => first.at < second.at ? first : second);
    const ratio = posterAspect / y.camera.aspect;
    const ratio2 = Math.max(0, ratio - (point.y - point.x) - .09) / 2;
    const ratio3 = (point.x + point.y) / 2;
    value4.crop.set(ratio3 + clamp(y.hit.x - ratio3, -ratio2, ratio2) - ratio / 2, 0, ratio, 1);
    if (ratio > 1) {
      value4.crop.set(0, .5 - .5 / ratio, 1, 1 / ratio);
    }
    value4.at = -1;
    value4.side = y.side;
    value4.place = Math.max(0, printPositions.findIndex((item29, index16) => !sheets.some(item30 => item30.at >= 0 && item30.side === y.side && item30.place === index16)));
    value4.at = context.view.time + printDelay;
    value4.seed = this.no++ * 5.37 % 40;
    value4.mesh.visible = false;
    const {
      z: value5,
      top
    } = printWalls[context.cfg.court] ?? defaultPrintWall;
    value4.mesh.position.set(printPositions[value4.place] * value4.side, top + this.no * .37 % .2, -value5);
    value4.mesh.rotation.z = (this.no * .61 % 1 - .5) * .14;
    value4.mesh.scale.y = 0;
    return value4;
  }
  update(scene) {
    const time = scene.view.time;
    for (const sheet of this.sheets) {
      if (sheet.at < 0) {
        continue;
      }
      if (!scene.replaying && time < sheet.at - printDelay - 1) {
        sheet.at = -1;
        sheet.mesh.visible = false;
        continue;
      }
      const value4 = saturate((time - sheet.at) / printRevealSeconds);
      sheet.mesh.visible = value4 > 0;
      if (!(!value4 || value4 === sheet.mesh.scale.y)) {
        sheet.mesh.scale.y = value4;
        sheet.mesh.updateMatrix();
        sheet.mesh.matrixWorldNeedsUpdate = true;
      }
    }
  }
  dispose() {
    this.sheets[0].mesh.geometry.dispose();
    for (const {
      mesh,
      into
    } of this.sheets) {
      mesh.material.dispose();
      into.dispose();
    }
  }
}

export { WallPrints }
