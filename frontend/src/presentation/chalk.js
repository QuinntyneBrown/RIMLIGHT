// Ball, marks, action indicators, particles and effect controller. See issues 090.

import { BufferGeometry, CanvasTexture, Float32BufferAttribute, Group, Mesh, MeshLambertMaterial } from 'three'
import { floorOverlays } from './floor-overlays.js'
import { clamp, saturate } from '../match/math.js'
import { courtDimensions } from '../catalog/rules.js'
import chalkOutlines from '../data/presentation/chalk/chalkOutlines.json' with {type:'json'}

const chalkLimit = 3;
const chalkWidth = 2.5;
const chalkResolution = 512;
const chalkDelay = .55;
const chalkRevealSeconds = .5;
const chalkSegments = 24;
const chalkStagger = .4;
const chalkRadius = 4;
const chalkTicks = chalkRadius * 2 + 1;
const chalkColor = "#efe9dd";
const chalkTints = {
  pier: "#241a30",
  glasshouse: "#8e2450"
};
const tauntLabels = ["FELL FOR IT", "WAS HERE", "LIVES HERE NOW", "AGAIN"];
// Reuse three chalk outlines, avoiding court lines and revealing each fall over 0.5 s after a 0.55 s delay.
class ChalkMarks {
  group = new Group();
  marks = [];
  dust;
  drawn = 0;
  constructor() {
    this.group.name = "chalk";
    for (let index16 = 0; index16 < chalkLimit; index16++) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = chalkResolution;
      const context = canvas.getContext("2d", {
        willReadFrequently: true
      });
      const map = new CanvasTexture(canvas);
      map.anisotropy = 8;
      const mesh = new Mesh(chalkGeometry(), new MeshLambertMaterial({
        map,
        color: chalkColor,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
      }));
      mesh.receiveShadow = true;
      mesh.visible = false;
      mesh.renderOrder = 1;
      mesh.name = "outline";
      floorOverlays.add(mesh);
      this.group.add(mesh);
      this.marks.push({
        mesh,
        g: context,
        who: -1,
        at: 0,
        x: 0,
        z: 0,
        due: 0,
        least: 0,
        pose: 0,
        words: "",
        name: ""
      });
    }
    this.dust = this.marks[0].g.createPattern(chalkNoise(), "repeat");
    for (const mark of this.marks) {
      mark.name = "RIMLIGHT";
      mark.words = tauntLabels[0];
      this.draw(mark);
    }
  }
  add(athleteId, x, z, match) {
    if (match.replaying) {
      return;
    }
    const {
      marks
    } = this;
    const previous = marks.find(item26 => item26.who === athleteId);
    const nearby = marks.find(item26 => item26.who >= 0 && Math.hypot(item26.mesh.position.x - x, item26.mesh.position.z - z) < 1.7);
    const mark = previous ?? nearby ?? marks.find(item26 => item26.who < 0) ?? marks.reduce((first, second) => first.at < second.at ? first : second);
    mark.who = athleteId;
    mark.at = match.view.time + chalkDelay;
    mark.x = x;
    mark.z = z;
    mark.due = chalkTicks + 1;
    mark.least = 1 / 0;
    mark.name = match.cfg.athletes[athleteId].nick.toUpperCase();
    mark.words = previous ? tauntLabels[tauntLabels.length - 1] : tauntLabels[this.drawn % (tauntLabels.length - 1)];
    mark.pose = this.drawn++ % chalkOutlines.length;
    mark.mesh.visible = false;
    mark.mesh.material.color.set(chalkTints[match.cfg.court] ?? chalkColor);
    mark.mesh.position.set(x, .01, z);
    const eye = match.camera.position;
    const toEyeX = eye.x - x;
    const toEyeZ = eye.z - z;
    mark.mesh.rotation.y = Math.abs(toEyeZ) >= Math.abs(toEyeX) * .7 ? toEyeZ >= 0 ? 0 : Math.PI : Math.sign(toEyeX) * Math.PI / 2;
  }
  place(mark, row) {
    const {
      mesh
    } = mark;
    const cosYaw = Math.cos(mesh.rotation.y);
    const sinYaw = Math.sin(mesh.rotation.y);
    const rowOffset = (row - chalkRadius) * chalkStagger;
    const candidateZ = clamp(mark.z + rowOffset, 1.3 - courtDimensions.boundZ, courtDimensions.boundZ - 1.3);
    for (let index16 = -chalkRadius; index16 <= chalkRadius; index16++) {
      const value4 = clamp(mark.x + index16 * chalkStagger, 1.3 - courtDimensions.boundX, courtDimensions.boundX - 1.3);
      let result2 = Math.sqrt((value4 - mark.x) ** 2 + (candidateZ - mark.z) ** 2) * 5;
      for (let index17 = -1.1; index17 < 1.15; index17 += .2) {
        for (let index18 = -1.05; index18 < 1.15 && result2 < mark.least; index18 += .2) {
          if (overlapsCourtLine(value4 + index17 * cosYaw + index18 * sinYaw, candidateZ - index17 * sinYaw + index18 * cosYaw)) {
            result2 += index18 > .3 ? 4 : .6;
          }
        }
      }
      if (result2 < mark.least) {
        mark.least = result2;
        mesh.position.set(value4, .01, candidateZ);
      }
    }
    mesh.updateMatrix();
    mesh.matrixWorldNeedsUpdate = true;
  }
  update(scene) {
    const now = scene.view.time;
    for (const mark of this.marks) {
      if (mark.who < 0) {
        continue;
      }
      if (!scene.replaying && now < mark.at - chalkDelay - 1) {
        mark.who = -1;
        mark.mesh.visible = false;
        continue;
      }
      if (mark.due > 0) {
        mark.due--;
        if (mark.due > 0) {
          this.place(mark, mark.due - 1);
        } else {
          this.draw(mark);
        }
      }
      const value4 = saturate((now - mark.at) / chalkRevealSeconds);
      mark.mesh.visible = value4 > 0 && mark.due === 0;
      mark.mesh.geometry.setDrawRange(0, Math.ceil(value4 * chalkSegments) * 6);
    }
  }
  draw(mark) {
    const {
      g: context,
      mesh
    } = mark;
    const pixelsPerMeter = chalkResolution / chalkWidth;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, chalkResolution, chalkResolution);
    context.fillStyle = context.strokeStyle = "#fff";
    context.lineCap = context.lineJoin = "round";
    context.setTransform(pixelsPerMeter, 0, 0, pixelsPerMeter, chalkResolution / 2, chalkResolution / 2);
    const {
      bones,
      stars
    } = chalkOutlines[mark.pose];
    const strokeBones = value5 => {
      for (const [bone, ...bone2] of bones) {
        context.lineWidth = bone + value5;
        context.beginPath();
        context.moveTo(bone2[0], bone2[1]);
        if (bone2.length === 2) {
          context.lineTo(bone2[0] + .001, bone2[1]);
        }
        for (let index17 = 2; index17 < bone2.length; index17 += 2) {
          context.lineTo(bone2[index17], bone2[index17 + 1]);
        }
        context.stroke();
      }
    };
    context.save();
    context.scale(.92, .92);
    strokeBones(.2);
    context.translate(0, .045);
    strokeBones(.2);
    context.translate(0, -.022);
    context.globalCompositeOperation = "destination-out";
    strokeBones(.07);
    context.globalCompositeOperation = "source-over";
    context.lineWidth = .03;
    for (const [star, star2] of stars) {
      context.beginPath();
      for (let index16 = 0; index16 <= 5; index16++) {
        const value4 = index16 * 2.5133 - 1.5708;
        context[index16 ? "lineTo" : "moveTo"](star + Math.cos(value4) * .08, star2 + Math.sin(value4) * .105);
      }
      context.stroke();
    }
    context.restore();
    context.textAlign = "left";
    context.textBaseline = "alphabetic";
    const drawText = (values2, y, z) => {
      context.font = "400 100px 'Sedgwick Ave Display'";
      const items = [0];
      for (let index17 = 1; index17 <= values2.length; index17++) {
        items.push(context.measureText(values2.slice(0, index17)).width);
      }
      const minValue = Math.min(z / 72, 2.2 / Math.max(1, items[values2.length]));
      const apply3 = value5 => Math.min(value5 * 1.7, z / 72);
      let minValue2 = minValue;
      let result2 = traceOutline(mesh, values2, items, minValue2, y, apply3(minValue2) * 72);
      for (; !result2 && minValue2 > minValue * .75;) {
        minValue2 *= .92;
        result2 = traceOutline(mesh, values2, items, minValue2, y, apply3(minValue2) * 72);
      }
      if (!result2) {
        minValue2 = minValue;
        result2 = items.map(item29 => (item29 - items[values2.length] / 2) * minValue2);
      }
      context.save();
      context.translate(0, y);
      context.rotate(-.03);
      for (let index18 = 0; index18 < values2.length; index18++) {
        context.save();
        context.translate(result2[index18], 0);
        context.scale(minValue2, apply3(minValue2));
        context.fillText(values2[index18], 0, 0);
        context.restore();
      }
      context.restore();
    };
    drawText(mark.name, .78, .44);
    drawText(mark.words, 1.14, .27);
    context.globalCompositeOperation = "destination-out";
    context.lineCap = "butt";
    context.lineWidth = .13;
    context.save();
    context.rotate(mesh.rotation.y);
    context.translate(-mesh.position.x, -mesh.position.z);
    const {
      halfLength,
      halfWidth,
      hoopX,
      arcR: arcRadius,
      keyHalfW: keyHalfWidth,
      keyLength,
      ftR: freeThrowRadius,
      centerR: centerRadius
    } = courtDimensions;
    context.strokeRect(-halfLength, -halfWidth, halfLength * 2, halfWidth * 2);
    context.beginPath();
    context.moveTo(0, -halfWidth);
    context.lineTo(0, halfWidth);
    context.stroke();
    context.beginPath();
    context.arc(0, 0, centerRadius, 0, 7);
    context.stroke();
    for (const item26 of [-1, 1]) {
      context.strokeRect(item26 > 0 ? halfLength - keyLength : -halfLength, -keyHalfWidth, keyLength, keyHalfWidth * 2);
      for (const [item27, item28] of [[hoopX, arcRadius], [halfLength - keyLength, freeThrowRadius], [hoopX, 1.25]]) {
        context.beginPath();
        context.arc(item26 * item27, 0, item28, 0, 7);
        context.stroke();
      }
    }
    context.restore();
    context.setTransform(1, 0, 0, 1, 0, 0);
    if (this.dust) {
      context.fillStyle = this.dust;
      context.fillRect(0, 0, chalkResolution, chalkResolution);
    }
    context.globalCompositeOperation = "source-over";
    mesh.material.map.needsUpdate = true;
  }
  dispose() {
    for (const {
      mesh
    } of this.marks) {
      floorOverlays.delete(mesh);
      mesh.geometry.dispose();
      mesh.material.map.dispose();
      mesh.material.dispose();
    }
  }
}
function overlapsCourtLine(x, z) {
  const {
    halfLength,
    halfWidth,
    hoopX,
    arcR,
    keyHalfW,
    keyLength,
    ftR,
    centerR
  } = courtDimensions;
  const value = Math.abs(x);
  const value2 = Math.abs(z);
  const value3 = .12;
  if (value > halfLength + value3 || value2 > halfWidth + value3) {
    return false;
  }
  const magnitude = Math.sqrt((value - hoopX) ** 2 + z * z);
  const magnitude2 = Math.sqrt((value - halfLength + keyLength) ** 2 + z * z);
  return value < value3 || Math.abs(value - halfLength) < value3 || Math.abs(value2 - halfWidth) < value3 || Math.abs(Math.sqrt(x * x + z * z) - centerR) < value3 || Math.abs(magnitude - arcR) < value3 || Math.abs(magnitude - 1.25) < value3 || Math.abs(magnitude2 - ftR) < value3 || value > halfLength - keyLength - value3 && value2 < keyHalfW + value3 && (Math.abs(value2 - keyHalfW) < value3 || Math.abs(value - halfLength + keyLength) < value3);
}
function traceOutline(mark, outline, value, value2, value3, value4) {
  const {
    x: position,
    z: position2
  } = mark.position;
  const cosine = Math.cos(mark.rotation.y);
  const sine = Math.sin(mark.rotation.y);
  const value5 = value[outline.length] * value2;
  const apply = (first, second) => {
    for (let index5 = .1; index5 < 1; index5 += .4) {
      for (let index6 = 0; index6 <= 1; index6 += .5) {
        const value8 = first + second * index5;
        const value9 = value3 - value4 * index6;
        if (overlapsCourtLine(position + value8 * cosine + value9 * sine, position2 - value8 * sine + value9 * cosine)) {
          return true;
        }
      }
    }
    return false;
  };
  let result = null;
  let ratio = 1 / 0;
  for (let index = -value5 / 2, index2 = 0; index <= 1.16 - value5 && ratio > 0; index = -1.14 + .07 * index2++) {
    const items = [];
    let index3 = index;
    for (let index4 = 0; index4 < outline.length; index4++) {
      const value6 = (value[index4 + 1] - value[index4]) * value2;
      if (outline[index4] !== " ") {
        for (; index3 < 1.2 && apply(index3, value6);) {
          index3 += .04;
        }
      }
      items.push(index3);
      index3 += value6;
    }
    const value7 = index3 - index - value5 + Math.abs(index3 + index) * .3;
    if (index3 < 1.17 && value7 < ratio) {
      ratio = value7 < .001 ? 0 : value7;
      result = items;
    }
  }
  return result;
}
function chalkGeometry() {
  const bufferGeometry = new BufferGeometry();
  const items = [];
  const items2 = [];
  const items3 = [];
  const items4 = [];
  const ratio = chalkWidth / 2;
  for (let index = 0; index <= chalkSegments; index++) {
    const ratio2 = index / chalkSegments;
    const value = (ratio2 - .5) * chalkWidth;
    items.push(value, 0, -ratio, value, 0, ratio);
    items2.push(0, 1, 0, 0, 1, 0);
    items3.push(ratio2, 1, ratio2, 0);
    if (index < chalkSegments) {
      const value2 = index * 2;
      items4.push(value2, value2 + 1, value2 + 3, value2, value2 + 3, value2 + 2);
    }
  }
  bufferGeometry.setAttribute("position", new Float32BufferAttribute(items, 3));
  bufferGeometry.setAttribute("normal", new Float32BufferAttribute(items2, 3));
  bufferGeometry.setAttribute("uv", new Float32BufferAttribute(items3, 2));
  bufferGeometry.setIndex(items4);
  return bufferGeometry;
}
function chalkNoise() {
  const canvas = document.createElement("canvas");
  const value = 128;
  canvas.width = canvas.height = value;
  const context = canvas.getContext("2d", {
    willReadFrequently: true
  });
  const imageData = context.createImageData(value, value);
  for (let index = 3; index < imageData.data.length; index += 4) {
    const randomValue = Math.random();
    imageData.data[index] = randomValue < .55 ? 20 + randomValue * 60 : randomValue < .85 ? 110 : 235;
  }
  context.putImageData(imageData, 0, 0);
  return canvas;
}

export { ChalkMarks }
