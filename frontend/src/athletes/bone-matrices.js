// Compose world transforms from local translations and quaternions. See issues 073.

import { Matrix4, SkinnedMesh } from 'three'

// Update rig and finger transforms before matrix-driven bones, then pack each world matrix times its inverse bind into the bone texture only when dirty.
class AthleteBoneMatrices {
  constructor(rig, bones, skeleton, firstMatrixDrivenBone) {
    this.rig = rig;
    this.skeleton = skeleton;
    this.free = firstMatrixDrivenBone;
    const {
      root
    } = rig;
    const boneCount = bones.length;
    const indexByBone = new Map(bones.map((item26, index16) => [item26, index16]));
    this.world = bones.map(object => object.matrixWorld.elements);
    this.above = bones.map(item26 => item26.parent.matrixWorld.elements);
    this.up = Int16Array.from(bones, value4 => indexByBone.get(value4.parent) ?? -1);
    this.pos = bones.map(item26 => item26.position);
    this.rot = bones.map(item26 => item26.quaternion);
    this.own = bones.map(item26 => item26.matrix.elements);
    this.was = new Float64Array(rig.list.length * 7).fill(NaN);
    this.moved = new Uint8Array(rig.list.length);
    this.inv = new Float64Array(boneCount * 16);
    skeleton.boneInverses.forEach((item26, index16) => item26.toArray(this.inv, index16 * 16));
    skeleton.computeBoneTexture();
    skeleton.update = () => this.pack();
    for (const bone of bones) {
      if (bone.parent === root) {
        bone.visible = false;
        this.mine.add(bone);
      }
    }
    for (const bone2 of bones) {
      bone2.quaternion._onChange(ignoreRotationChange);
    }
    root.updateMatrixWorld = () => this.core();
  }
  world;
  above;
  up;
  pos;
  rot;
  own;
  was;
  base = new Float64Array(12).fill(NaN);
  moved;
  inv;
  back = new Matrix4();
  mine = new Set();
  stale = true;
  dirty = true;
  hold(object, transformSource = this.rig.root) {
    this.rig.root.add(object);
    this.mine.add(object);
    object.matrixAutoUpdate = object.matrixWorldAutoUpdate = false;
    object.matrixWorld = transformSource.matrixWorld;
    if (object instanceof SkinnedMesh) {
      object.bindMatrixInverse = this.back;
    }
  }
  core() {
    const {
      root
    } = this.rig;
    const {
      base: previousRoot,
      was: previousTransforms,
      world: worldMatrices,
      above: parentMatrices,
      up: parentIndices,
      pos: positions2,
      rot: rotations2,
      moved,
      mine: managedObjects
    } = this;
    const rootMatrix = root.matrixWorld.elements;
    const rigBoneCount = moved.length;
    if (root.matrixAutoUpdate) {
      root.updateMatrix();
    }
    if (root.parent) {
      root.matrixWorld.multiplyMatrices(root.parent.matrixWorld, root.matrix);
    } else {
      root.matrixWorld.copy(root.matrix);
    }
    root.matrixWorldNeedsUpdate = false;
    let rootMoved = 0;
    let rigMoved = 0;
    for (let index16 = 0, index17 = 0; index16 < 16; index16 += 4) {
      for (let index18 = 0; index18 < 3; index18++, index17++) {
        if (previousRoot[index17] !== rootMatrix[index16 + index18]) {
          previousRoot[index17] = rootMatrix[index16 + index18];
          rootMoved = 1;
        }
      }
    }
    if (rootMoved) {
      this.back.copy(root.matrixWorld).invert();
    }
    for (let index19 = 0, index20 = 0; index19 < rigBoneCount; index19++, index20 += 7) {
      const point = positions2[index19];
      const point2 = rotations2[index19];
      const parentIndice = parentIndices[index19];
      if (!(parentIndice < 0 ? rootMoved : moved[parentIndice]) && previousTransforms[index20] === point.x && previousTransforms[index20 + 1] === point.y && previousTransforms[index20 + 2] === point.z && previousTransforms[index20 + 3] === point2.x && previousTransforms[index20 + 4] === point2.y && previousTransforms[index20 + 5] === point2.z && previousTransforms[index20 + 6] === point2.w) {
        moved[index19] = 0;
        continue;
      }
      previousTransforms[index20] = point.x;
      previousTransforms[index20 + 1] = point.y;
      previousTransforms[index20 + 2] = point.z;
      previousTransforms[index20 + 3] = point2.x;
      previousTransforms[index20 + 4] = point2.y;
      previousTransforms[index20 + 5] = point2.z;
      previousTransforms[index20 + 6] = point2.w;
      moved[index19] = rigMoved = 1;
      composeBoneWorldMatrix(point, point2, parentMatrices[index19], worldMatrices[index19]);
    }
    if (rootMoved || rigMoved) {
      this.stale = this.dirty = true;
    }
    if (root.children.length !== managedObjects.size) {
      for (const item26 of root.children) {
        if (!managedObjects.has(item26)) {
          item26.updateMatrixWorld(true);
        }
      }
    }
  }
  inner() {
    const {
      pos: positions2,
      rot: rotations2,
      above: parentMatrices,
      world: worldMatrices,
      free: firstMatrixDrivenBone
    } = this;
    for (let index16 = this.moved.length; index16 < firstMatrixDrivenBone; index16++) {
      composeBoneWorldMatrix(positions2[index16], rotations2[index16], parentMatrices[index16], worldMatrices[index16]);
    }
    this.dirty = true;
  }
  outer() {
    const {
      own: localMatrices,
      above: parentMatrices,
      world: worldMatrices
    } = this;
    for (let index16 = this.free; index16 < worldMatrices.length; index16++) {
      const parentMatrice = parentMatrices[index16];
      const localMatrice = localMatrices[index16];
      const worldMatrice = worldMatrices[index16];
      const value4 = parentMatrice[0];
      const value5 = parentMatrice[1];
      const value6 = parentMatrice[2];
      const value7 = parentMatrice[4];
      const value8 = parentMatrice[5];
      const value9 = parentMatrice[6];
      const value10 = parentMatrice[8];
      const value11 = parentMatrice[9];
      const value12 = parentMatrice[10];
      for (let index17 = 0; index17 < 12; index17 += 4) {
        const value13 = localMatrice[index17];
        const value14 = localMatrice[index17 + 1];
        const value15 = localMatrice[index17 + 2];
        worldMatrice[index17] = value4 * value13 + value7 * value14 + value10 * value15;
        worldMatrice[index17 + 1] = value5 * value13 + value8 * value14 + value11 * value15;
        worldMatrice[index17 + 2] = value6 * value13 + value9 * value14 + value12 * value15;
      }
      const value16 = localMatrice[12];
      const value17 = localMatrice[13];
      const value18 = localMatrice[14];
      worldMatrice[12] = value4 * value16 + value7 * value17 + value10 * value18 + parentMatrice[12];
      worldMatrice[13] = value5 * value16 + value8 * value17 + value11 * value18 + parentMatrice[13];
      worldMatrice[14] = value6 * value16 + value9 * value17 + value12 * value18 + parentMatrice[14];
    }
    this.stale = false;
    this.dirty = true;
  }
  pack() {
    if (this.stale) {
      this.inner();
      this.outer();
    }
    if (!this.dirty) {
      return;
    }
    this.dirty = false;
    const {
      world: worldMatrices,
      inv: inverseBinds
    } = this;
    const boneMatrices = this.skeleton.boneMatrices;
    for (let index16 = 0, index17 = 0; index16 < worldMatrices.length; index16++, index17 += 16) {
      const worldMatrice = worldMatrices[index16];
      const value4 = worldMatrice[0];
      const value5 = worldMatrice[1];
      const value6 = worldMatrice[2];
      const value7 = worldMatrice[4];
      const value8 = worldMatrice[5];
      const value9 = worldMatrice[6];
      const value10 = worldMatrice[8];
      const value11 = worldMatrice[9];
      const value12 = worldMatrice[10];
      for (let index18 = index17; index18 < index17 + 12; index18 += 4) {
        const inverseBind = inverseBinds[index18];
        const inverseBind2 = inverseBinds[index18 + 1];
        const inverseBind3 = inverseBinds[index18 + 2];
        boneMatrices[index18] = value4 * inverseBind + value7 * inverseBind2 + value10 * inverseBind3;
        boneMatrices[index18 + 1] = value5 * inverseBind + value8 * inverseBind2 + value11 * inverseBind3;
        boneMatrices[index18 + 2] = value6 * inverseBind + value9 * inverseBind2 + value12 * inverseBind3;
      }
      const inverseBind4 = inverseBinds[index17 + 12];
      const inverseBind5 = inverseBinds[index17 + 13];
      const inverseBind6 = inverseBinds[index17 + 14];
      const inverseBind7 = inverseBinds[index17 + 15];
      boneMatrices[index17 + 12] = value4 * inverseBind4 + value7 * inverseBind5 + value10 * inverseBind6 + worldMatrice[12] * inverseBind7;
      boneMatrices[index17 + 13] = value5 * inverseBind4 + value8 * inverseBind5 + value11 * inverseBind6 + worldMatrice[13] * inverseBind7;
      boneMatrices[index17 + 14] = value6 * inverseBind4 + value9 * inverseBind5 + value12 * inverseBind6 + worldMatrice[14] * inverseBind7;
      boneMatrices[index17 + 15] = inverseBind7;
    }
    this.skeleton.boneTexture.needsUpdate = true;
  }
}
const ignoreRotationChange = () => {};
function composeBoneWorldMatrix(position, rotation, parent, out) {
  const x = position.x;
  const y = position.y;
  const z = position.z;
  const qx = rotation.x;
  const qy = rotation.y;
  const qz = rotation.z;
  const qw = rotation.w;
  const twiceX = qx + qx;
  const twiceY = qy + qy;
  const twiceZ = qz + qz;
  const xx = qx * twiceX;
  const xy = qx * twiceY;
  const xz = qx * twiceZ;
  const yy = qy * twiceY;
  const yz = qy * twiceZ;
  const zz = qz * twiceZ;
  const wx = qw * twiceX;
  const wy = qw * twiceY;
  const wz = qw * twiceZ;
  const value = parent[0];
  const value2 = parent[1];
  const value3 = parent[2];
  const value4 = parent[4];
  const value5 = parent[5];
  const value6 = parent[6];
  const value7 = parent[8];
  const value8 = parent[9];
  const value9 = parent[10];
  let result = 1 - (yy + zz);
  let result2 = xy + wz;
  let result3 = xz - wy;
  out[0] = value * result + value4 * result2 + value7 * result3;
  out[1] = value2 * result + value5 * result2 + value8 * result3;
  out[2] = value3 * result + value6 * result2 + value9 * result3;
  result = xy - wz;
  result2 = 1 - (xx + zz);
  result3 = yz + wx;
  out[4] = value * result + value4 * result2 + value7 * result3;
  out[5] = value2 * result + value5 * result2 + value8 * result3;
  out[6] = value3 * result + value6 * result2 + value9 * result3;
  result = xz + wy;
  result2 = yz - wx;
  result3 = 1 - (xx + yy);
  out[8] = value * result + value4 * result2 + value7 * result3;
  out[9] = value2 * result + value5 * result2 + value8 * result3;
  out[10] = value3 * result + value6 * result2 + value9 * result3;
  out[12] = value * x + value4 * y + value7 * z + parent[12];
  out[13] = value2 * x + value5 * y + value8 * z + parent[13];
  out[14] = value3 * x + value6 * y + value9 * z + parent[14];
}

export { AthleteBoneMatrices }
