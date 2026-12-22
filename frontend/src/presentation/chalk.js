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
  add(who, y, z, context) {
    if (context.replaying) {
      return;
    }
    const {
      marks
    } = this;
    const value4 = marks.find(item28 => item28.who === who);
    const value5 = marks.find(item28 => item28.who >= 0 && Math.hypot(item28.mesh.position.x - y, item28.mesh.position.z - z) < 1.7);
    const point = value4 ?? value5 ?? marks.find(item28 => item28.who < 0) ?? marks.reduce((first, second) => first.at < second.at ? first : second);
    point.who = who;
    point.at = context.view.time + chalkDelay;
    point.x = y;
    point.z = z;
    point.due = chalkTicks + 1;
    point.least = 1 / 0;
    point.name = context.cfg.athletes[who].nick.toUpperCase();
    point.words = value4 ? tauntLabels[tauntLabels.length - 1] : tauntLabels[this.drawn % (tauntLabels.length - 1)];
    point.pose = this.drawn++ % chalkOutlines.length;
    point.mesh.visible = false;
    point.mesh.material.color.set(chalkTints[context.cfg.court] ?? chalkColor);
    point.mesh.position.set(y, .01, z);
    const point2 = context.camera.position;
    const value6 = point2.x - y;
    const value7 = point2.z - z;
    point.mesh.rotation.y = Math.abs(value7) >= Math.abs(value6) * .7 ? value7 >= 0 ? 0 : Math.PI : Math.sign(value6) * Math.PI / 2;
  }
  place(point, second) {
    const {
      mesh
    } = point;
    const cosine = Math.cos(mesh.rotation.y);
    const sine = Math.sin(mesh.rotation.y);
    const value4 = (second - chalkRadius) * chalkStagger;
    const value5 = clamp(point.z + value4, 1.3 - courtDimensions.boundZ, courtDimensions.boundZ - 1.3);
    for (let index16 = -chalkRadius; index16 <= chalkRadius; index16++) {
      const value6 = clamp(point.x + index16 * chalkStagger, 1.3 - courtDimensions.boundX, courtDimensions.boundX - 1.3);
      let result2 = Math.sqrt((value6 - point.x) ** 2 + (value5 - point.z) ** 2) * 5;
      for (let index17 = -1.1; index17 < 1.15; index17 += .2) {
        for (let index18 = -1.05; index18 < 1.15 && result2 < point.least; index18 += .2) {
          if (overlapsCourtLine(value6 + index17 * cosine + index18 * sine, value5 - index17 * sine + index18 * cosine)) {
            result2 += index18 > .3 ? 4 : .6;
          }
        }
      }
      if (result2 < point.least) {
        point.least = result2;
        mesh.position.set(value6, .01, value5);
      }
    }
    mesh.updateMatrix();
    mesh.matrixWorldNeedsUpdate = true;
  }
  update(scene) {
    const time = scene.view.time;
    for (const mark of this.marks) {
      if (mark.who < 0) {
        continue;
      }
      if (!scene.replaying && time < mark.at - chalkDelay - 1) {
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
      const value4 = saturate((time - mark.at) / chalkRevealSeconds);
      mark.mesh.visible = value4 > 0 && mark.due === 0;
      mark.mesh.geometry.setDrawRange(0, Math.ceil(value4 * chalkSegments) * 6);
    }
  }
  draw(entry) {
    const {
      g: drawing,
      mesh
    } = entry;
    const ratio = chalkResolution / chalkWidth;
    drawing.setTransform(1, 0, 0, 1, 0, 0);
    drawing.clearRect(0, 0, chalkResolution, chalkResolution);
    drawing.fillStyle = drawing.strokeStyle = "#fff";
    drawing.lineCap = drawing.lineJoin = "round";
    drawing.setTransform(ratio, 0, 0, ratio, chalkResolution / 2, chalkResolution / 2);
    const {
      bones,
      stars
    } = chalkOutlines[entry.pose];
    const apply3 = value5 => {
      for (const [bone, ...bone2] of bones) {
        drawing.lineWidth = bone + value5;
        drawing.beginPath();
        drawing.moveTo(bone2[0], bone2[1]);
        if (bone2.length === 2) {
          drawing.lineTo(bone2[0] + .001, bone2[1]);
        }
        for (let index17 = 2; index17 < bone2.length; index17 += 2) {
          drawing.lineTo(bone2[index17], bone2[index17 + 1]);
        }
        drawing.stroke();
      }
    };
    drawing.save();
    drawing.scale(.92, .92);
    apply3(.2);
    drawing.translate(0, .045);
    apply3(.2);
    drawing.translate(0, -.022);
    drawing.globalCompositeOperation = "destination-out";
    apply3(.07);
    drawing.globalCompositeOperation = "source-over";
    drawing.lineWidth = .03;
    for (const [star, star2] of stars) {
      drawing.beginPath();
      for (let index16 = 0; index16 <= 5; index16++) {
        const value4 = index16 * 2.5133 - 1.5708;
        drawing[index16 ? "lineTo" : "moveTo"](star + Math.cos(value4) * .08, star2 + Math.sin(value4) * .105);
      }
      drawing.stroke();
    }
    drawing.restore();
    drawing.textAlign = "left";
    drawing.textBaseline = "alphabetic";
    const apply4 = (values2, y, z) => {
      drawing.font = "400 100px 'Sedgwick Ave Display'";
      const items = [0];
      for (let index17 = 1; index17 <= values2.length; index17++) {
        items.push(drawing.measureText(values2.slice(0, index17)).width);
      }
      const minValue = Math.min(z / 72, 2.2 / Math.max(1, items[values2.length]));
      const apply5 = value5 => Math.min(value5 * 1.7, z / 72);
      let minValue2 = minValue;
      let result2 = traceOutline(mesh, values2, items, minValue2, y, apply5(minValue2) * 72);
      for (; !result2 && minValue2 > minValue * .75;) {
        minValue2 *= .92;
        result2 = traceOutline(mesh, values2, items, minValue2, y, apply5(minValue2) * 72);
      }
      if (!result2) {
        minValue2 = minValue;
        result2 = items.map(item31 => (item31 - items[values2.length] / 2) * minValue2);
      }
      drawing.save();
      drawing.translate(0, y);
      drawing.rotate(-.03);
      for (let index18 = 0; index18 < values2.length; index18++) {
        drawing.save();
        drawing.translate(result2[index18], 0);
        drawing.scale(minValue2, apply5(minValue2));
        drawing.fillText(values2[index18], 0, 0);
        drawing.restore();
      }
      drawing.restore();
    };
    apply4(entry.name, .78, .44);
    apply4(entry.words, 1.14, .27);
    drawing.globalCompositeOperation = "destination-out";
    drawing.lineCap = "butt";
    drawing.lineWidth = .13;
    drawing.save();
    drawing.rotate(mesh.rotation.y);
    drawing.translate(-mesh.position.x, -mesh.position.z);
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
    drawing.strokeRect(-halfLength, -halfWidth, halfLength * 2, halfWidth * 2);
    drawing.beginPath();
    drawing.moveTo(0, -halfWidth);
    drawing.lineTo(0, halfWidth);
    drawing.stroke();
    drawing.beginPath();
    drawing.arc(0, 0, centerR, 0, 7);
    drawing.stroke();
    for (const item28 of [-1, 1]) {
      drawing.strokeRect(item28 > 0 ? halfLength - keyLength : -halfLength, -keyHalfW, keyLength, keyHalfW * 2);
      for (const [item29, item30] of [[hoopX, arcR], [halfLength - keyLength, ftR], [hoopX, 1.25]]) {
        drawing.beginPath();
        drawing.arc(item28 * item29, 0, item30, 0, 7);
        drawing.stroke();
      }
    }
    drawing.restore();
    drawing.setTransform(1, 0, 0, 1, 0, 0);
    if (this.dust) {
      drawing.fillStyle = this.dust;
      drawing.fillRect(0, 0, chalkResolution, chalkResolution);
    }
    drawing.globalCompositeOperation = "source-over";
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
