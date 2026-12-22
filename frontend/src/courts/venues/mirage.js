// venue or props. See issues 056.

import { blendColors, newColor, scaleColor } from '../../presentation/focus.js'
import { AdditiveBlending, BackSide, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, Group, InstancedBufferAttribute, InstancedBufferGeometry, MathUtils, Mesh, Object3D, Quaternion, ShaderMaterial, SphereGeometry, SpotLight, Vector2, Vector3, Vector4 } from 'three'
import { neutralGrade, sharedSceneUniforms } from '../../render/graphics.js'
import { hangingCurve, smoothPath } from '../shared/primitives.js'
import { appendChunk, flushCanvas, latticeNoiseGLSL, latticeUniforms, makeCanvasTexture, modifyShader } from '../../render/geometry.js'
import { addMovingLights } from '../props/nature.js'
import { addShrub } from '../props/plants.js'
import { addBoulder, addFence, addSpeaker, addTires, addVendingMachine, addWall, patternLayer } from '../props/props.js'
import { addNeon, addSign, buildCourtFromSpec, environmentPaintText } from '../shared/environment.js'
import { addBurst, addHalo, addHaze, addParticles, addSmoke, addSparks } from '../shared/hoops.js'
import { addFireGlow, addFixture, addLightStrip, addStringLights } from '../props/lights.js'
import headlightVertexGLSL from '../../shaders/headlightVertexGLSL.glsl?raw'
import beamVertexGLSL from '../../shaders/beamVertexGLSL.glsl?raw'
import mesaRows from '../../data/courts/venues/mirage/mesaRows.json' with {type:'json'}

const driveInChrome = "#c9c4c0";
const tireBlack = "#17151a";
const driveInInk = "#171226";
const headlightFragmentGLSL = `
  varying vec2 vP; varying vec4 vC;
  void main() {
    float r = length( vP ), core = smoothstep( 0.30, 0.20, r ), glow = exp( -r * 4.6 ) * 0.42, edge = smoothstep( 1.0, 0.55, max( abs( vP.x ) / 1.7, abs( vP.y ) ) );
    // The old lens smears light sideways.
    float streak = exp( -abs( vP.y ) * 26.0 ) * exp( -abs( vP.x ) * 2.1 ) * 0.42 * vC.a;
    gl_FragColor = vec4( vC.rgb * ( core * 1.5 + ( glow + streak ) * edge ), 1.0 );
  }`;
const beamFragmentGLSL = `
  varying vec3 vQ; varying vec4 vC;
  void main() { float s = 1.0 - min( 1.0, abs( vQ.x ) / max( vQ.z, 1e-4 ) ), e = s * s * ( 3.0 - 2.0 * s ), a = 1.0 - vQ.y; gl_FragColor = vec4( vC.rgb * e * a * a * smoothstep( 0.0, 0.04, vQ.y ), 1.0 ); }`;
// Batch all lamps and only positive-length beams, then decay each flash exponentially while waiting 0.36 seconds for the next pulse in the sequence.
class DriveInLights {
  at = [];
  dir = [];
  col = [];
  beam = [];
  honk = {
    value: 0
  };
  left = 0;
  wait = 0;
  strength = 0;
  add(at, direction, color, size, intensity, beam, phase) {
    const directionLength = Math.hypot(direction[0], direction[1], direction[2]) || 1;
    const lampColor = newColor(size).multiplyScalar(intensity);
    this.at.push(at[0], at[1], at[2], color);
    this.dir.push(direction[0] / directionLength, direction[1] / directionLength, direction[2] / directionLength, beam);
    this.col.push(lampColor.r, lampColor.g, lampColor.b, phase);
    this.beam.push(lampColor.r * .045, lampColor.g * .045, lampColor.b * .045, phase);
  }
  finish(court) {
    const addInstancedMesh = (name, vertexShader, fragmentShader, value, renderOrder, callback) => {
      const length = this.at.length / 4;
      const apply = value2 => new InstancedBufferAttribute(Float32Array.from(value2.filter((item, index) => callback(index >> 2))), 4);
      const instancedBufferGeometry = new InstancedBufferGeometry();
      instancedBufferGeometry.setAttribute("position", new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
      instancedBufferGeometry.setIndex([0, 1, 2, 0, 2, 3]);
      instancedBufferGeometry.setAttribute("aAt", apply(this.at));
      instancedBufferGeometry.setAttribute("aDir", apply(this.dir));
      instancedBufferGeometry.setAttribute("aCol", apply(value));
      instancedBufferGeometry.instanceCount = Array.from({
        length
      }, (first, second) => second).filter(callback).length;
      const mesh = new Mesh(instancedBufferGeometry, new ShaderMaterial({
        name,
        vertexShader,
        fragmentShader,
        uniforms: {
          uLightsOut: sharedSceneUniforms.uLightsOut,
          uTime: sharedSceneUniforms.uTime,
          uHonk: this.honk
        },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        side: DoubleSide
      }));
      mesh.name = name;
      mesh.renderOrder = renderOrder;
      mesh.frustumCulled = false;
      court.add(mesh, {
        reflect: false
      });
    };
    addInstancedMesh("headlamps", headlightVertexGLSL, headlightFragmentGLSL, this.col, 12, () => true);
    addInstancedMesh("headbeams", beamVertexGLSL, beamFragmentGLSL, this.beam, 11, value => this.beam[value * 4 + 3] > 0);
  }
  flash(duration, strength = 1) {
    this.left = duration;
    this.wait = 0;
    this.strength = strength;
  }
  update(dt) {
    if (this.left > 0) {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.wait = .36;
        this.left--;
        this.honk.value = this.strength;
      }
    }
    this.honk.value *= Math.exp(-dt * 7);
    return this.honk.value;
  }
}
function roundCarSection(profile, sides, exponent = 4.4, taper = .94) {
  const items = [];
  const ratio = (profile[2] + profile[3]) / 2;
  const ratio2 = (profile[3] - profile[2]) / 2;
  for (let index = 0; index < sides; index++) {
    const value = index / sides * Math.PI * 2 + Math.PI / sides;
    const cosine = Math.cos(value);
    const sine = Math.sin(value);
    const value2 = Math.sign(cosine) * Math.abs(cosine) ** (2 / exponent);
    const value3 = Math.sign(sine) * Math.abs(sine) ** (2 / exponent);
    items.push([profile[0], ratio + value3 * ratio2, value2 * profile[1] * (1 - (1 - taper) * (value3 * .5 + .5))]);
  }
  return items.reverse();
}
const cometBody = [[-2.62, .72, .5, .86], [-2.56, .86, .4, .94], [-2.3, .94, .32, .98], [-1.4, .96, .27, .98], [0, .96, .26, .95], [1.3, .96, .27, .91], [2.05, .93, .3, .88], [2.36, .87, .36, .84], [2.46, .78, .44, .78]];
const cometRoof = [[-1.55, .8, .8, .94, .98], [-1.05, .82, .66, .96, 1.35], [-.7, .82, .68, .96, 1.42], [.15, .82, .68, .95, 1.42], [.38, .82, .66, .94, 1.36], [.9, .8, .8, .92, .96]];
const longCarBody = [[-2.42, .8, .74, .96, 1.1], [-2.28, .82, .7, .96, 1.42], [-2.05, .83, .71, .96, 1.5], [.15, .82, .7, .95, 1.5], [.38, .82, .67, .94, 1.43], [.94, .8, .8, .92, .96]];
const pickupCab = [[-.52, .78, .7, 1.06, 1.5], [-.42, .82, .7, 1.06, 1.66], [-.2, .82, .71, 1.06, 1.72], [.3, .82, .71, 1.05, 1.72], [.5, .82, .68, 1.04, 1.64], [.98, .8, .8, 1.02, 1.06]];
function fitWheel(court, x, z, height, far) {
  const value = z > 0 ? 1 : -1;
  const sides = far ? 10 : 12;
  court.b.group({
    at: [x, height, z],
    rot: [value * Math.PI / 2, 0, 0]
  }, () => {
    const value2 = court.std("matte");
    value2.lathe(far ? [[height * .94, -.08], [height, .03], [height * .86, .1]] : [[height * .9, -.1], [height, -.06], [height, .06], [height * .86, .1]], {
      color: tireBlack,
      sides
    });
    value2.lathe([[height * .86, .1], [height * .6, .105]], {
      color: "#e9ddc6",
      sides
    });
    court.std("metal").lathe(far ? [[height * .6, .1], [.01, .135]] : [[height * .6, .1], [height * .5, .075], [height * .24, .12], [.01, .135]], {
      color: driveInChrome,
      sides
    });
  });
}
function fitGrille(court, kind, x, height, width, size, color) {
  const value = court.std("metal");
  court.std("satin").box(.08, size, width, {
    at: [x - .03, height, 0],
    color: "#0c0a10",
    bevel: .03
  });
  if (kind === "teeth") {
    const value2 = color ? 5 : 9;
    for (let index = 0; index < value2; index++) {
      value.box(.06, size * .86, width / value2 * .55, {
        at: [x + .02, height, ((index + .5) / value2 - .5) * width * .94],
        color: driveInChrome,
        bevel: .012
      });
    }
  }
  if (kind === "bars") {
    for (let index2 = 0; index2 < 3; index2++) {
      value.box(.05, .035, width * .98, {
        at: [x + .02, height + (index2 - 1) * size * .3, 0],
        color: driveInChrome,
        bevel: .01
      });
    }
  }
  if (kind === "mesh") {
    for (let index3 = 0; index3 < 7; index3++) {
      value.box(.03, size * .9, .018, {
        at: [x + .015, height, ((index3 + .5) / 7 - .5) * width],
        color: driveInChrome,
        seg: 9
      });
    }
    for (let index4 = 0; index4 < 3; index4++) {
      value.box(.03, .018, width * .96, {
        at: [x + .02, height + (index4 - 1) * size * .28, 0],
        color: driveInChrome,
        seg: 9
      });
    }
  }
  if (kind === "oval") {
    value.box(.05, .05, width, {
      at: [x + .03, height, 0],
      color: driveInChrome,
      bevel: .015
    });
    value.sphere(.11, {
      at: [x + .03, height, 0],
      scale: [.8, 1, 1],
      color: driveInChrome,
      sides: 10
    });
    court.std("gloss").sphere(.055, {
      at: [x + .1, height, 0],
      color: "#b3271e",
      sides: 8
    });
  }
}
function carBody(court, car, lights, options) {
  const value = court.std("gloss");
  const value2 = court.std("metal");
  const value3 = car.far ?? false;
  const value4 = value3 ? 12 : 18;
  const matches = car.kind === "bubble";
  const matches2 = car.kind === "hauler";
  const value5 = matches2 ? .1 : 0;
  const value6 = matches ? [1.12, .93, .47] : [2.545, .74 + value5, .7];
  const value7 = matches ? .11 : .128;
  court.b.group({
    at: car.at,
    ry: car.ry
  }, () => {
    const apply = (items, color, value12, value13, value14 = value4) => value.loft(items.map(item7 => roundCarSection([item7[0], item7[1], item7[2] + value5, item7[3] + value5], value14, value12, value13)), {
      color,
      foot: .35
    });
    if (matches) {
      apply([[-1.5, .42, .5, .8], [-1.42, .64, .38, .95], [-1, .76, .28, 1.05], [0, .79, .25, 1.06], [.75, .76, .27, 1], [1.2, .66, .33, .86], [1.4, .46, .44, .7]], car.color, 3, .86);
      value.sphere(.7, {
        at: [-.2, .98, 0],
        scale: [1.18, .86, .94],
        color: driveInInk,
        sides: value3 ? 12 : 16
      });
      value.sphere(.5, {
        at: [-.32, 1.29, 0],
        scale: [1.1, .62, 1.02],
        color: car.accent,
        sides: 14
      });
      value2.torus(.68, .022, {
        at: [-.2, 1.05, 0],
        scale: [1.18, 1, .94],
        color: driveInChrome,
        sides: 20,
        tube: 4
      });
      fitGrille(court, "bars", 1.38, .58, .5, .16, true);
      value2.tube(smoothPath([[1.12, .42, -.7], [1.42, .42, -.42], [1.48, .42, 0], [1.42, .42, .42], [1.12, .42, .7]], 9), .045, {
        color: driveInChrome,
        sides: 6,
        seg: 9
      });
      for (const item of [1, -1]) {
        for (const item2 of [-.88, .82]) {
          fitWheel(court, item2, item * .68, .25, value3);
        }
        value.sphere(value7 * 1.35, {
          at: [value6[0] - .1, value6[1], item * value6[2]],
          scale: [1.5, 1, 1],
          color: car.color,
          sides: 10
        });
      }
    } else {
      const value8 = matches2 ? cometBody.map(item7 => item7[0] < -.4 ? [item7[0], item7[1], item7[2], Math.min(item7[3], .74)] : item7) : cometBody;
      apply(value8, car.color);
      apply([[.72, .5, .78, .98], [1.2, .5, .78, 1], [1.9, .44, .76, .97], [2.28, .38, .72, .92], [2.44, .3, .68, .84]], car.color, 3, .8, 12);
      value2.box(1.5, .025, .03, {
        at: [1.62, .995 + value5, 0],
        rot: [0, 0, -.035],
        color: driveInChrome,
        seg: 9
      });
      if (!value3) {
        value2.prism([[2.2, .96], [2.62, 1.06], [2.5, 1], [2.34, .93]], .03, {
          at: [0, value5, 0],
          color: driveInChrome
        });
      }
      for (const item3 of [1, -1]) {
        court.b.group({
          at: [0, 0, item3 * .74]
        }, () => {
          apply([[.2, .12, .6, .92], [.9, .19, .55, .98], [1.9, .2, .52, 1], [2.36, .19, .54, .97], [2.58, .17, .6, .93]], car.color, 3, .9, value3 ? 8 : 12);
        });
        if (!matches2) {
          value.prism([[-.7, .93], [-1.9, 1.17], [-2.78, 1.33], [-2.62, .86], [-2, .9]], .075, {
            at: [0, 0, item3 * .85],
            color: car.accent,
            bevel: .02
          });
          court.std("glow").lathe([[.075, 0], [.066, .05], [0, .15]], {
            at: [-2.64, .98, item3 * .85],
            rot: [0, 0, Math.PI / 2],
            color: scaleColor("#ff2a14", 1.5),
            sides: 8,
            survives: .02
          });
          if (!value3) {
            value2.torus(.08, .014, {
              at: [-2.64, .98, item3 * .85],
              rot: [0, 0, Math.PI / 2],
              color: driveInChrome,
              sides: 10,
              tube: 4
            });
          }
        }
        for (const item4 of [-1.5, 1.52]) {
          fitWheel(court, item4, item3 * .88, matches2 ? .37 : .33, value3);
        }
        if (!value3) {
          value2.box(3.7, .03, .02, {
            at: [-.15, .7 + value5, item3 * .962],
            color: driveInChrome,
            seg: 9
          });
        }
      }
      fitGrille(court, car.grille ?? "teeth", 2.46, .57 + value5, 1.02, .22, value3);
      const apply2 = (first, second) => {
        value2.tube(smoothPath([[first - second * .3, .4 + value5, -.93], [first, .4 + value5, -.74], [first + second * .07, .4 + value5, 0], [first, .4 + value5, .74], [first - second * .3, .4 + value5, .93]], value3 ? 7 : 11), .066, {
          color: driveInChrome,
          sides: 6,
          seg: 9
        });
        if (second > 0 && !value3) {
          for (const item7 of [-.36, .36]) {
            value2.sphere(.085, {
              at: [first + .09, .45 + value5, item7],
              scale: [1.5, 1, 1],
              color: driveInChrome,
              sides: 8
            });
          }
        }
      };
      apply2(2.56, 1);
      apply2(-2.7, -1);
      carRoof(court, car, value4, value3);
    }
    for (const item5 of [1, -1]) {
      const at = [value6[0], value6[1], item5 * value6[2]];
      value.cyl(value7 * .95, value7 * .8, .045, {
        at: [at[0] - .01, at[1], at[2]],
        rot: [0, 0, -Math.PI / 2],
        color: "#efe2c8",
        sides: value3 ? 10 : 14,
        cap: "top"
      });
      value2.torus(value7 * 1.06, .022, {
        at,
        rot: [0, 0, -Math.PI / 2],
        color: driveInChrome,
        sides: value3 ? 9 : 14,
        tube: value3 ? 3 : 4
      });
      if (car.lights) {
        const value9 = court.b.world([at[0] + .05, at[1], at[2]]);
        const value10 = court.b.world([at[0] + 1.05, at[1] - .05, at[2] + item5 * .04]);
        lights.add(value9, [value10[0] - value9[0], value10[1] - value9[1], value10[2] - value9[2]], value7 * 3.9, "#ffdca6", value3 ? 1.3 : 1.7, options + (item5 > 0 ? .015 : 0), value3 ? 0 : 4.6);
      }
    }
    if (car.lights) {
      const at2 = court.b.world([value6[0] + .2, value6[1], 0]);
      const value11 = court.b.world([value6[0] + 1.2, value6[1] - .13, 0]);
      court.lamps.push({
        at: at2,
        color: "#ffe2b4",
        power: value3 ? 7 : 13,
        range: value3 ? 9 : 12,
        dir: [value11[0] - at2[0], value11[1] - at2[1], value11[2] - at2[2]],
        angle: 34,
        bounce: 0
      });
      for (const item6 of [1, -1]) {
        if (!matches) {
          court.std("glow").box(.02, .05, .13, {
            at: [2.5, .53 + value5, item6 * .68],
            color: scaleColor("#ff8a1e", 1.4),
            survives: .02
          });
        }
      }
    }
    court.std("glow").box(.02, .03, .62, {
      at: matches ? [.6, 1.08, 0] : [.86, .985 + value5, 0],
      color: scaleColor("#ffb45a", .4),
      survives: 4,
      team: 1
    });
  });
}
function carRoof(court, car, lights, options) {
  const value = court.std("gloss");
  const value2 = court.std("satin");
  const value3 = court.std("metal");
  if (car.kind === "drop") {
    value2.box(2.1, .03, 1.5, {
      at: [-.35, .965, 0],
      color: "#120e16"
    });
    for (const item of [-.12, -1]) {
      value.box(.5, .16, 1.4, {
        at: [item, .97, 0],
        color: car.accent,
        bevel: .06
      });
      value.box(.16, .36, 1.4, {
        at: [item - .3, 1.1, 0],
        rot: [0, 0, .2],
        color: car.accent,
        bevel: .06
      });
    }
    court.std("matte").box(.42, .16, 1.5, {
      at: [-1.62, 1.04, 0],
      color: "#e8d9bc",
      bevel: .05
    });
    const value4 = smoothPath([[.5, 1.34, -.74], [.66, 1.37, -.45], [.7, 1.38, 0], [.66, 1.37, .45], [.5, 1.34, .74]], 9);
    value3.tube(value4, .022, {
      color: driveInChrome,
      sides: 5,
      seg: 9
    });
    for (const item2 of [-1, 1]) {
      value3.pipe([.86, .94, item2 * .78], [.5, 1.34, item2 * .74], .022, {
        color: driveInChrome,
        sides: 5
      });
    }
    value3.torus(.19, .014, {
      at: [.36, 1.1, -.38],
      rot: [0, 0, 1.05],
      color: "#f0e4cc",
      sides: 14,
      tube: 4
    });
    return;
  }
  const items = car.kind === "wagon" ? longCarBody : car.kind === "hauler" ? pickupCab : cometRoof;
  value.loft(items.map(item10 => roundCarSection([item10[0], item10[1], item10[3] - .05, item10[4]], lights, 5, item10[2] / item10[1])), {
    color: driveInInk
  });
  const items2 = items.filter(item10 => item10[4] > item10[3] + .3);
  value.loft(items2.map((item10, index) => roundCarSection([item10[0] + (index === 0 ? -.04 : index === items2.length - 1 ? .12 : 0), item10[2] + .035, item10[4] - .075, item10[4] + .03], lights, 3.4, .86)), {
    color: car.accent
  });
  const item3 = items[items.length - 1];
  const value5 = items2[items2.length - 1];
  for (const item4 of [1, -1]) {
    if (value3.pipe([item3[0] - .03, item3[3] + .01, item4 * (item3[1] - .01)], [value5[0] + .06, value5[4] - .03, item4 * value5[2]], .024, {
      color: driveInChrome,
      sides: 5
    }), !options) {
      for (const item5 of car.kind === "wagon" ? [-.4, -1.35, -2.2] : [-.42]) {
        value.box(.09, value5[4] - value5[3] - .03, .03, {
          at: [item5, (value5[4] + value5[3]) / 2, item4 * ((value5[1] + value5[2]) / 2 + .004)],
          rot: [item4 * -.27, 0, 0],
          color: car.accent
        });
      }
    }
  }
  if (car.kind === "wagon" && !options) {
    for (const item6 of [1, -1]) {
      court.std("wood").box(2.5, .24, .02, {
        at: [-1.15, .83, item6 * .955],
        color: "#8a5228",
        seg: 9
      });
    }
    for (const item7 of [-.5, .5]) {
      value3.pipe([-1.9, 1.62, item7], [.1, 1.62, item7], .018, {
        color: driveInChrome,
        sides: 5
      });
    }
    court.std("matte").box(.8, .3, .62, {
      at: [-1.3, 1.76, -.12],
      color: "#7a3b2a",
      bevel: .05
    });
    court.std("matte").box(.52, .22, .44, {
      at: [-.55, 1.72, .2],
      ry: .2,
      color: "#1f8f8a",
      bevel: .04
    });
    court.std("matte").cyl(.12, .12, .96, {
      at: [-.1, 1.76, -.48],
      rot: [Math.PI / 2, 0, 0],
      color: "#e8b13e",
      sides: 9
    });
  }
  if (car.kind === "hauler") {
    court.std("wood").box(1.96, .05, 1.62, {
      at: [-1.6, .87, 0],
      color: "#6e4a30"
    });
    const items3 = [[-2.6, .84], [-.6, .84], [-.6, 1.28], [-2.5, 1.22]];
    for (const item8 of [1, -1]) {
      value.prism(items3, .08, {
        at: [0, 0, item8 * .86],
        color: car.color,
        bevel: .025
      });
    }
    value.box(.44, .06, 1.62, {
      at: [-2.84, .84, 0],
      color: blendColors(car.color, "#1a1016", .25),
      bevel: .015
    });
    for (const item9 of [1, -1]) {
      value3.pipe([-2.58, 1.2, item9 * .8], [-3.02, .88, item9 * .8], .008, {
        color: driveInChrome,
        sides: 4
      });
      court.std("glow").box(.04, .2, .09, {
        at: [-2.64, 1.02, item9 * .88],
        color: scaleColor("#ff2a14", 1.5),
        survives: .02
      });
    }
  }
}
const cometTurquoise = "#1f9d96";
const cometSand = "#e6d3ae";
const cometRed = "#d9502f";
const cometGold = "#d0922a";
const cometMint = "#86bfa4";
const cometWine = "#7c2030";
const cometPlum = "#4b2a58";
const cometPink = "#d57d78";
const frontRowY = .28;
const backRowY = .86;
const frontCars = [[-21.7, "comet", cometRed, cometSand, "teeth", 1], [-18.4, "hauler", cometMint, cometSand, "bars", 0], [-15.2, "wagon", cometSand, cometWine, "mesh", 1], [-12.1, "comet", cometTurquoise, cometSand, "bars", 1], [-9.1, "drop", cometWine, cometSand, "oval", 0], [-6.3, "bubble", cometGold, cometSand, "bars", 0], [-3.5, "comet", cometSand, cometRed, "mesh", 1], [-.3, "hauler", cometRed, cometSand, "bars", 0], [2.9, "comet", cometMint, cometSand, "teeth", 1], [6, "drop", cometGold, cometPlum, "bars", 1], [8.8, "bubble", cometPink, cometSand, "bars", 0], [11.6, "comet", cometWine, cometSand, "oval", 1], [14.8, "hauler", cometTurquoise, cometSand, "bars", 0], [18, "wagon", cometGold, cometSand, "teeth", 1], [21.2, "comet", cometPlum, cometPink, "bars", 1]];
const backCars = [[-13.6, "comet", cometGold, cometSand, "bars", 1], [-10.2, "wagon", cometTurquoise, cometSand, "teeth", 0], [-6.9, "comet", cometWine, cometPink, "bars", 1], [-3.7, "drop", cometSand, cometTurquoise, "bars", 0], [-.5, "comet", cometPlum, cometSand, "teeth", 1], [2.8, "comet", cometRed, cometSand, "bars", 0], [6.1, "wagon", cometMint, cometSand, "bars", 1], [9.4, "drop", cometWine, cometSand, "teeth", 0], [12.6, "comet", cometSand, cometRed, "bars", 1]];
const carYaw = (x, z) => -x * .0105 + Math.sin(z * 12.9) * .05;
const placeCars = (cars, depth, height, back) => cars.map(([item, kind, color, accent, grille, item2], index) => {
  const back2 = kind === "hauler";
  const value = depth - (back2 ? .42 : kind === "bubble" ? -1 : 0) + Math.sin(index * 7.7) * .16;
  return {
    at: [item, height, value],
    ry: (back2 ? Math.PI / 2 : -Math.PI / 2) + carYaw(item, index),
    kind,
    color,
    accent,
    grille,
    lights: !back2,
    far: back,
    back: back2,
    hood: !!item2
  };
});
const frontRow = placeCars(frontCars, -13.95, frontRowY, false);
const backRow = placeCars(backCars, -20.7, backRowY, true);
const distantCars = [[-17, "comet", cometTurquoise, cometSand], [-12.6, "hauler", cometGold, cometSand], [-7.6, "wagon", cometWine, cometSand], [7.4, "comet", cometSand, cometTurquoise], [12.2, "drop", cometRed, cometSand], [17, "comet", cometMint, cometPlum]].map(([item, kind, color, accent], index) => ({
  at: [item, 0, 21.4 + Math.sin(index * 5.1) * .4],
  ry: Math.PI / 2 + Math.sin(index * 3.3) * .06,
  kind,
  color,
  accent,
  grille: "bars",
  lights: true,
  far: true
}));
const carPoint = (car, x, y, z) => {
  const cosine = Math.cos(car.ry);
  const sine = Math.sin(car.ry);
  return [car.at[0] + x * cosine + z * sine, car.at[1] + y, car.at[2] - x * sine + z * cosine];
};
const carSeats = [...frontRow.flatMap(value => value.back ? [{
  kind: "dangle",
  a: carPoint(value, -3, .88, .75),
  b: carPoint(value, -3, .88, -.75),
  spacing: .7,
  detail: 1
}, {
  kind: "stand",
  a: carPoint(value, -2.2, .9, .7),
  b: carPoint(value, -2.2, .9, -.7),
  rows: 2,
  rowGap: .9,
  spacing: .68,
  fill: .85,
  detail: 1
}] : value.kind === "drop" ? [{
  kind: "seat",
  a: carPoint(value, -.95, 1.12, .66),
  b: carPoint(value, -.95, 1.12, -.66),
  spacing: .6,
  detail: 1
}, ...(value.hood ? [{
  kind: "seat",
  a: carPoint(value, 2.06, .93, .76),
  b: carPoint(value, 2.06, .93, -.76),
  spacing: .7,
  detail: 1
}] : [])] : value.hood ? [{
  kind: "seat",
  a: carPoint(value, 2.06, .93, .76),
  b: carPoint(value, 2.06, .93, -.76),
  spacing: .7,
  detail: 1
}] : []), ...frontRow.slice(0, -1).map((item, index) => {
  const ratio = (item.at[0] + frontRow[index + 1].at[0]) / 2;
  return {
    kind: "stand",
    a: [ratio - .35, frontRowY * .9, -11.55],
    b: [ratio + .35, frontRowY * .9, -11.55],
    rows: 2,
    rowGap: .85,
    spacing: .62,
    fill: .72,
    detail: 1
  };
}), {
  kind: "stand",
  a: [-15, 0, -10.05],
  b: [15, 0, -10.05],
  spacing: 1.18,
  fill: .62
}, ...backRow.filter(item => item.hood).map(item => ({
  kind: "seat",
  a: carPoint(item, 2.06, .93, .76),
  b: carPoint(item, 2.06, .93, -.76),
  spacing: .7,
  detail: 2
})), ...distantCars.map(item => ({
  kind: "seat",
  a: carPoint(item, 2.06, .93, .76),
  b: carPoint(item, 2.06, .93, -.76),
  spacing: .7,
  detail: 2
})), {
  kind: "stand",
  a: [-15.4, backRowY * .95, -17.75],
  b: [14.4, backRowY * .95, -17.75],
  spacing: 1.05,
  fill: .68,
  detail: 2
}];
function buildParking(court) {
  const driveInLights = new DriveInLights();
  const values = [...frontRow, ...backRow];
  values.forEach((item, index) => carBody(court, item, driveInLights, .04 + .62 * (index * 7 % values.length / values.length)));
  distantCars.forEach((item, index) => carBody(court, item, driveInLights, .1 + index * .09));
  return driveInLights;
}
const smoothDunes = MathUtils.smoothstep;
// Return ground height in metres at world X and Z, blending the two raised parking rows into rolling dunes beyond the lot.
function duneHeight(x, z) {
  const absX = Math.abs(x);
  const depthTowardScreen = -z;
  const parkingRise = (smoothDunes(depthTowardScreen, 10.6, 11.4) * frontRowY + smoothDunes(depthTowardScreen, 16.8, 17.8) * (backRowY - frontRowY) - smoothDunes(depthTowardScreen, 23.6, 27) * backRowY) * (1 - smoothDunes(absX, 23.4, 29));
  const duneWeight = Math.max(smoothDunes(absX, 33, 58), smoothDunes(depthTowardScreen, 34, 58), smoothDunes(z, 30, 52));
  const duneWave = .5 + .5 * Math.sin(x * .071 + 1.3 + Math.sin(z * .053) * 1.4) * Math.cos(z * .083 - .7 + Math.sin(x * .037) * 1.2);
  const rippleWave = .5 + .5 * Math.sin(x * .19 + z * .13) * Math.sin(z * .21 - x * .07 + 2);
  return parkingRise + duneWeight * (.25 + 2.1 * duneWave * duneWave + .7 * rippleWave) - .08 * (1 - duneWeight);
}
const sandColor = "#a66c4e";
const sandPaintGLSL = `{
  vec2 q = vRlWorld.xz; float fq = max( fwidth( q.x ), fwidth( q.y ) ), n = kFbm( q * 0.23 + 3.0 );
  // Ripples run across the wind and die out where they get smaller than a pixel.
  float rp = q.y * 3.1 + q.x * 0.9 + 3.6 * kNoise( q * 0.45 ), rk = ( 1.0 - smoothstep( 0.05, 0.22, fq ) ) * smoothstep( 0.42, 0.62, n );
  diffuseColor.rgb *= 1.0 + 0.13 * rk * sin( rp * 3.4 );
  diffuseColor.rgb *= mix( vec3( 0.80, 0.78, 0.86 ), vec3( 1.12, 1.05, 0.95 ), n );
  diffuseColor.rgb *= 1.0 - 0.35 * smoothstep( 0.70, 0.78, kNoise( q * 5.3 ) ) * ( 1.0 - smoothstep( 0.03, 0.12, fq ) );
}`;
function buildSand(court) {
  const value = court.b.layer("sand", () => {
    const value6 = court.surface({
      roughness: .96,
      paint: .4
    });
    return modifyShader(value6, "mirage-sand", value7 => {
      value7.fragmentShader = value7.fragmentShader.replace(...appendChunk("map_fragment", sandPaintGLSL));
    });
  }, {
    occlude: false,
    seg: 99
  });
  const value2 = .4;
  const apply = (first, second) => {
    const value6 = duneHeight(first, second);
    const value7 = 1 - Math.max(smoothDunes(Math.abs(first), 24, 34), smoothDunes(-second, 26, 36));
    value.tint(sandColor, 1 - .3 * value7);
    return value.v(first, value6, second, duneHeight(first - value2, second) - duneHeight(first + value2, second), 2 * value2, duneHeight(first, second - value2) - duneHeight(first, second + value2));
  };
  const value3 = Array.from({
    length: 43
  }, (first, second) => -31.5 + second * 1.5);
  const items = [-10.3, -10.8, -11.4, -12.6, -13.8, -15, -16.2, -16.8, -17.3, -17.8, -19, -20.2, -21.4, -22.6, -23.6, -24.7, -25.8, -27.2];
  const apply2 = (items2, items3, callback) => {
    value.begin({
      color: sandColor
    });
    const items4 = items3.map(item => items2.map(item2 => callback(item2, item)));
    for (let index = 0; index < items3.length - 1; index++) {
      for (let index2 = 0; index2 < items2.length - 1; index2++) {
        value.quad(items4[index][index2], items4[index][index2 + 1], items4[index + 1][index2 + 1], items4[index + 1][index2]);
      }
    }
    value.end();
  };
  apply2(value3, items, apply);
  const value4 = court.quality.detail ? 84 : 48;
  const value5 = Array.from({
    length: value4 + 1
  }, (first, second) => second / value4 * Math.PI * 2);
  apply2(value5, [30, 35, 41, 48, 56, 66, 80, 100, 130, 180, 260], (first, second) => apply(Math.sin(first) * second, -Math.cos(first) * second));
}
// Combine 42 mesas into one mesh with three haze bands and reduce radial segments at detail zero without moving the mesas.
function buildMesas(court) {
  const positions = [];
  const normals = [];
  const mesaAttributes = [];
  const triangleIndices = [];
  const radiusHeightProfile = [[1.95, -.06], [1.5, .16], [1.13, .39], [1.04, .4], [1, .68], [.95, .7], [.92, .985], [.84, 1], [0, 1.02]];
  const lowDetail = court.quality.detail === 0;
  mesaRows.forEach((item, index) => item.forEach(([item2, item3, item4, item5], index2) => {
    const rounded = Math.round([30, 24, 18][index] * (lowDetail ? .6 : 1));
    const value = index * 31 + index2 * 7.7;
    const ratio = item2 * Math.PI / 180;
    const value2 = Math.sin(ratio) * item3;
    const value3 = -Math.cos(ratio) * item3;
    const ratio2 = positions.length / 3;
    const apply = value13 => 1 + .16 * Math.sin(value13 * 2 + value) + .11 * Math.sin(value13 * 3 + value * 2.3) + .06 * Math.sin(value13 * 5 + value * 1.7);
    const apply2 = value13 => .075 * Math.sin(value13 * 9 + value * 3.1) + .05 * Math.sin(value13 * 14 + value);
    const apply3 = (first, second) => {
      const value13 = first > 2 ? 1 : first / 5;
      const value14 = item4 * radiusHeightProfile[first][0] * (apply(second) + apply2(second) * value13);
      const value15 = first > 5 ? .035 * Math.sin(second * 2 + value * 4) + .02 * Math.sin(second * 6 + value) : 0;
      return [value2 + Math.cos(second) * value14 * 1.15, (radiusHeightProfile[first][1] + value15) * item5 - .5, value3 + Math.sin(second) * value14 * .8];
    };
    for (let index3 = 0; index3 < radiusHeightProfile.length; index3++) {
      for (let index4 = 0; index4 <= rounded; index4++) {
        const value4 = index4 / rounded * Math.PI * 2;
        const value5 = apply3(index3, value4);
        const value6 = apply3(index3, value4 + .08);
        const value7 = apply3(index3, value4 - .08);
        const value8 = apply3(Math.max(0, index3 - 1), value4);
        const value9 = apply3(Math.min(radiusHeightProfile.length - 1, index3 + 1), value4);
        const items = [value6[0] - value7[0], value6[1] - value7[1], value6[2] - value7[2]];
        const items2 = [value9[0] - value8[0], value9[1] - value8[1], value9[2] - value8[2]];
        const value10 = index3 > 6 ? [0, 1, 0] : [items2[1] * items[2] - items2[2] * items[1], items2[2] * items[0] - items2[0] * items[2], items2[0] * items[1] - items2[1] * items[0]];
        const value11 = Math.hypot(value10[0], value10[1], value10[2]) || 1;
        positions.push(value5[0], value5[1], value5[2]);
        normals.push(value10[0] / value11, value10[1] / value11, value10[2] / value11);
        mesaAttributes.push(value4 * item4, Math.max(0, radiusHeightProfile[index3][1]), index, value);
        if (index3 < radiusHeightProfile.length - 1 && index4 < rounded) {
          const value12 = ratio2 + index3 * (rounded + 1) + index4;
          triangleIndices.push(value12, value12 + rounded + 1, value12 + rounded + 2, value12, value12 + rounded + 2, value12 + 1);
        }
      }
    }
  }));
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("aM", new Float32BufferAttribute(mesaAttributes, 4));
  geometry.setIndex(triangleIndices);
  const mesas = new Mesh(geometry, new ShaderMaterial({
    name: "mesas",
    side: DoubleSide,
    toneMapped: false,
    fog: false,
    uniforms: {
      ...latticeUniforms,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uSun: {
        value: new Vector3(.8, .34, -.5).normalize()
      }
    },
    vertexShader: "attribute vec4 aM; varying vec4 vM; varying vec3 vN, vW; void main() { vM = aM; vN = normal; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4( position, 1.0 ); }",
    fragmentShader: `
      varying vec4 vM; varying vec3 vN, vW; uniform float uLightsOut; uniform vec3 uSun;
      #define K_LATTICE
      ${latticeNoiseGLSL}
      void main() {
        vec3 N = normalize( vN ), V = normalize( cameraPosition - vW ); float px = fwidth( vW.y ), y = vW.y, s = vM.x, cliff = smoothstep( 0.36, 0.42, vM.y );
        // Beds of rock, thick and thin, that run level through every mountain.
        float wob = kNoise( vec2( s * 0.06, vM.w ) ) * 1.6 + kNoise( vec2( s * 0.23, vM.w + 5.0 ) ) * 0.5, bed = kNoise( vec2( y * 0.38 + wob * 0.5, vM.z * 9.0 + 2.0 ) ), seam = kNoise( vec2( y * 1.25 + wob, 31.0 + vM.z ) );
        vec3 rock = mix( vec3( 0.300, 0.085, 0.080 ), vec3( 0.420, 0.150, 0.095 ), smoothstep( 0.40, 0.56, bed ) ); rock = mix( rock, vec3( 0.560, 0.270, 0.170 ), smoothstep( 0.70, 0.80, seam ) * cliff * 0.7 * ( 1.0 - smoothstep( 0.5, 1.5, px ) ) );
        // Flutes in the cliff, gullies in the scree.
        float fl = kNoise( vec2( s * 0.55, y * 0.05 + vM.w ) ) * 0.6 + kNoise( vec2( s * 1.4, y * 0.09 + vM.w * 2.0 ) ) * 0.4, gu = kNoise( vec2( s * 0.8 + y * 0.12, vM.w + 40.0 ) );
        float lit = dot( N, uSun ) * 1.15 + ( mix( gu, fl, cliff ) - 0.5 ) * 0.75, t = clamp( lit * 2.6, 0.0, 2.0 ), tone = ( floor( t ) + smoothstep( 0.30, 0.70, fract( t ) ) ) * 0.5;
        vec3 col = rock * ( vec3( 0.34, 0.21, 0.50 ) + vec3( 1.10, 0.42, 0.17 ) * tone );
        // Sun from behind catches the edges.
        col += vec3( 0.80, 0.22, 0.06 ) * pow( 1.0 - abs( dot( N, V ) ), 5.0 ) * smoothstep( -0.2, 0.5, N.x ) * 0.8;
        // Air: thicker with distance and toward the ground, and warmer toward the place where the sun went down.
        float warm = 0.5 + 0.5 * dot( normalize( vW.xz ), vec2( 0.42, -0.90 ) ), hz = clamp( ( vM.z < 0.5 ? 0.20 : vM.z < 1.5 ? 0.50 : 0.78 ) + 0.30 * exp( -max( y, 0.0 ) * 0.22 ), 0.0, 0.95 );
        vec3 air = mix( vec3( 0.17, 0.050, 0.140 ), vec3( 0.60, 0.120, 0.075 ), warm * warm );
        gl_FragColor = vec4( mix( col * mix( 1.0, 0.035, uLightsOut ), air * mix( 1.0, 0.045, uLightsOut ), hz ), 1.0 );
      }`
  }));
  mesas.name = "mesas";
  mesas.frustumCulled = false;
  court.add(mesas, {
    reflect: false
  });
}
function addDesertPlant(court, at, height, radius, color, sides = 6) {
  const value = court.std("matte");
  const value2 = .16 + height * .022;
  const value3 = color % 2 ? "#7ba382" : "#6a9578";
  const apply = (values, y, point = new Vector3(1, 0, 0)) => {
    const value4 = values.length - 1;
    const items = values.map((item, index) => {
      const value5 = values[Math.max(0, index - 1)];
      const value6 = values[Math.min(value4, index + 1)];
      const value7 = new Vector3(value6[0] - value5[0], value6[1] - value5[1], value6[2] - value5[2]).normalize();
      const point2 = new Vector3().crossVectors(value7, point);
      const value8 = y * (index === value4 ? .3 : index === value4 - 1 ? .82 : 1);
      return Array.from({
        length: sides * 2
      }, (first, second) => {
        const value9 = -second / (sides * 2) * Math.PI * 2;
        const value10 = value8 * (second % 2 ? .76 : 1.1);
        return [item[0] + (point.x * Math.cos(value9) + point2.x * Math.sin(value9)) * value10, item[1] + (point.y * Math.cos(value9) + point2.y * Math.sin(value9)) * value10, item[2] + (point.z * Math.cos(value9) + point2.z * Math.sin(value9)) * value10];
      });
    });
    value.loft(items, {
      color: scaleColor(value3, .8),
      top: scaleColor(value3, 1.35),
      cap: "end"
    });
  };
  court.b.group({
    at,
    ry: color * 1.9
  }, () => {
    apply([[0, -.1, 0], [0, height * .5, 0], [0, height - value2 * .7, 0], [0, height - value2 * .2, 0], [0, height, 0]], value2);
    for (let index = 0; index < radius; index++) {
      const value4 = index / radius * Math.PI * 2 + Math.sin(color * 3.1 + index) * .5;
      const cosine = Math.cos(value4);
      const sine = Math.sin(value4);
      const value5 = height * (height > 6 ? .5 : .38) + height * .1 * Math.abs(Math.sin(color + index * 2.3));
      const value6 = value2 * 3;
      const value7 = height * (.24 + .14 * Math.abs(Math.cos(color * 1.7 + index)));
      const value8 = value2 * .68;
      const value9 = value5 + value7;
      apply([...smoothPath([[cosine * value2 * .4, value5, sine * value2 * .4], [cosine * value6 * .75, value5 + .03, sine * value6 * .75], [cosine * value6, value5 + value2 * 1.6, sine * value6], [cosine * value6, value9 - value8 * .8, sine * value6]], 6), [cosine * value6, value9 - value8 * .25, sine * value6], [cosine * value6, value9, sine * value6]], value8, new Vector3(-sine, 0, cosine));
    }
  });
}
function addPylon(court, at) {
  const value = court.std("metal");
  const color = "#6f5a62";
  const value2 = 8.2;
  court.b.group({
    at
  }, () => {
    const apply = (first, second) => {
      const value5 = 1.15 - second / value2 * .9;
      return [value5 * (first === 0 || first === 3 ? 1 : -1), second, value5 * (first < 2 ? 1 : -1)];
    };
    for (let index = 0; index < 4; index++) {
      value.beam(apply(index, 0), apply(index, value2), .1, .1, {
        color
      });
      for (let index2 = 0; index2 < 4; index2++) {
        const value4 = .4 + index2 * 1.95;
        value.beam(apply(index, value4), apply((index + 1) % 4, value4 + 1.95), .045, .045, {
          color
        });
        value.beam(apply((index + 1) % 4, value4), apply(index, value4 + 1.95), .045, .045, {
          color
        });
        value.beam(apply(index, value4 + 1.95), apply((index + 1) % 4, value4 + 1.95), .05, .05, {
          color
        });
      }
    }
    court.std("satin").cyl(1.9, 1.9, 1.5, {
      at: [4.2, 0, .4],
      color: "#5d6f70",
      top: "#86999a",
      sides: 20
    });
    for (const item of [.4, 1.1]) {
      value.torus(1.92, .03, {
        at: [4.2, item, .4],
        color: "#4a4048",
        sides: 20,
        tube: 4
      });
    }
  });
  const at2 = [at[0], at[1] + value2 + .2, at[2] + .5];
  const group = court.part({
    at: at2,
    cast: false
  }, value4 => {
    const value5 = court.std("satin");
    value5.beam([0, 0, 0], [0, 0, -2.6], .07, .07, {
      color
    });
    value4.group({
      ry: Math.PI / 2
    }, () => value5.prism([[2.2, -.5], [3.5, -.75], [3.5, .75], [2.2, .5]], .03, {
      color: "#c8502f"
    }));
  });
  const value3 = court.part({
    at: [0, 0, 0],
    cast: false
  }, value4 => {
    const value5 = court.std("satin");
    for (let index = 0; index < 16; index++) {
      value4.group({
        rot: [0, 0, index / 16 * Math.PI * 2]
      }, () => value5.box(.36, 1.25, .02, {
        at: [0, 1.12, 0],
        rot: [0, .5, 0],
        color: index % 4 ? "#a99aa0" : "#c8502f"
      }));
    }
    for (const item of [.55, 1.45]) {
      value5.torus(item, .025, {
        rot: [Math.PI / 2, 0, 0],
        color,
        sides: 24,
        tube: 4
      });
    }
    value5.cyl(.14, .14, .2, {
      at: [0, 0, -.1],
      rot: [Math.PI / 2, 0, 0],
      color,
      sides: 8
    });
  });
  group.add(value3);
  let result = 0;
  court.onFrame(value4 => {
    const value5 = 1 + .5 * Math.sin(value4.time * .31) + .25 * Math.sin(value4.time * .83 + 1);
    result += value4.dt * 1.5 * value5;
    value3.rotation.z = -result;
    group.rotation.y = .45 + .12 * Math.sin(value4.time * .23);
  });
}
function addPowerLines(court, start, direction, height, count) {
  const value = court.std("matte");
  const value2 = court.std("metal");
  const value3 = Math.atan2(20.4, direction[0]) + Math.PI / 2;
  const apply = (first, second) => {
    const value7 = start[0] + direction[0] * first;
    const value8 = start[1] + direction[1] * first;
    return [value7 + Math.cos(value3) * second, duneHeight(value7, value8) + count - .55, value8 - Math.sin(value3) * second];
  };
  for (let index = 0; index < height; index++) {
    const value4 = start[0] + direction[0] * index;
    const value5 = start[1] + direction[1] * index;
    const maxValue = Math.max(0, duneHeight(value4, value5));
    const value6 = Math.sin(index * 7.3) * .02;
    court.b.group({
      at: [value4, maxValue - .2, value5],
      rot: [value6, value3, Math.cos(index * 4.1) * .022]
    }, () => {
      value.cyl(.17, .11, count, {
        color: "#3d2a30",
        top: "#5a3c3a",
        sides: 7
      });
      for (const item2 of [count - .5, count - 1.35]) {
        value.box(item2 > count - 1 ? 2.7 : 1.7, .13, .12, {
          at: [0, item2, .1],
          color: "#4a3236"
        });
        for (const item3 of item2 > count - 1 ? [-1.2, 0, 1.2] : [-.7, .7]) {
          court.std("gloss").cyl(.05, .035, .16, {
            at: [item3, item2 + .06, .1],
            color: "#5fb8a8",
            sides: 6
          });
        }
      }
      if (index === 0) {
        court.std("satin").cyl(.26, .26, .85, {
          at: [.42, count - 2.5, 0],
          color: "#6d7480",
          sides: 12
        });
        value2.pipe([0, count - 2, 0], [.4, count - 1.7, 0], .03, {
          color: "#4a4048"
        });
      }
    });
    if (index < height - 1) {
      for (const item of [-1.2, 0, 1.2]) {
        value2.tube(hangingCurve(apply(index, item), apply(index + 1, item), .7, 8), .014 + index * .006, {
          color: "#22182a",
          sides: 3,
          cap: false,
          seg: 99
        });
      }
    }
  }
  return apply(0, 0);
}
function addDustDevils(court) {
  const values = [[21, -74, 15, .1], [-30, -88, 19, .45], [66, -60, 15, .8], [-58, 46, 18, .3]];
  const instancedBufferGeometry = new InstancedBufferGeometry();
  instancedBufferGeometry.setAttribute("position", new Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  instancedBufferGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  instancedBufferGeometry.setAttribute("aD", new InstancedBufferAttribute(Float32Array.from(values.flat()), 4));
  instancedBufferGeometry.instanceCount = values.length;
  const mesh = new Mesh(instancedBufferGeometry, new ShaderMaterial({
    name: "dust devils",
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: {
      ...latticeUniforms,
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uLit: {
        value: newColor("#ff9a5c")
      },
      uShade: {
        value: newColor("#7c3f5c")
      }
    },
    vertexShader: `
      attribute vec4 aD; uniform float uTime; varying vec3 vQ;
      void main() {
        float t = uTime * 0.045 + aD.w * 6.28; vec3 b = vec3( aD.x + sin( t * 1.7 ) * 17.0 + sin( t * 4.1 ) * 3.0, 0.0, aD.y + sin( t * 2.3 + 1.0 ) * 8.0 );
        // Each one fades in, wanders for a while and falls apart.
        float life = fract( uTime / 47.0 + aD.w ), k = smoothstep( 0.0, 0.12, life ) * smoothstep( 1.0, 0.86, life );
        vec3 e = cameraPosition - b; vec2 r = normalize( vec2( e.z, -e.x ) ); float h = aD.z * ( 0.75 + 0.25 * k );
        vec3 p = b + vec3( r.x, 0.0, r.y ) * position.x * h * 0.52; p.y = position.y * h - 0.4; vQ = vec3( position.x, position.y, k ); gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
      }`,
    fragmentShader: `
      varying vec3 vQ; uniform float uTime, uLightsOut; uniform vec3 uLit, uShade, uLightsColor;
      #define K_LATTICE
      ${latticeNoiseGLSL}
      void main() {
        float v = vQ.y, t = uTime, bend = ( 0.16 * sin( v * 3.4 - t * 0.9 ) + 0.07 * sin( v * 8.0 - t * 1.7 ) ) * ( 0.25 + v ), w = 0.075 + 0.26 * v * sqrt( v ) + 0.12 * exp( -v * 20.0 ), d = ( vQ.x - bend ) / w;
        float col = 0.0, lit = 0.0;
        if ( abs( d ) < 1.0 ) {
          // Front and back of a turning drum, in ribbons that climb.
          float a = asin( d ), z = sqrt( 1.0 - d * d ), f = kNoise( vec2( a * 1.5 + t * 2.6 - v * 7.0, v * 5.0 - t * 0.9 ) ), b = kNoise( vec2( a * 1.5 - t * 2.6 + v * 7.0 + 9.0, v * 5.0 - t * 0.9 + 4.0 ) );
          col = smoothstep( 0.0, 0.8, z ) * ( 0.45 + 0.55 * smoothstep( 0.2, 0.8, f * 0.65 + b * 0.35 ) ) * smoothstep( 1.0, 0.45, v ); lit = 0.45 + 0.42 * d + ( f - 0.5 ) * 0.9;
        }
        // Dust thrown up at the foot.
        float s = length( vec2( vQ.x * 1.5, ( v - 0.02 ) * 7.0 ) ), skirt = smoothstep( 0.9, 0.0, s ) * ( 0.5 + 0.5 * kNoise( vec2( vQ.x * 6.0 - t * 1.5, v * 20.0 ) ) );
        float al = clamp( col * 0.80 + skirt * 0.6, 0.0, 0.86 ) * vQ.z; if ( al < 0.004 ) discard;
        vec3 k = mix( mix( uShade, uLit, clamp( lit, 0.0, 1.0 ) ), uShade * 0.05 + uLightsColor * 0.10 * lit, uLightsOut ); gl_FragColor = vec4( k, al );
      }`
  }));
  mesh.name = "dust devils";
  mesh.renderOrder = 6;
  mesh.frustumCulled = false;
  court.add(mesh, {
    reflect: false
  });
}
// Start the tumbleweed 36 percent along its path, roll and bounce it to the end and hide it until travel exceeds 135 percent of the path length.
function addTumbleweed(court) {
  const tumbleweed = court.part({
    at: [0, -50, 0]
  }, () => {
    const value = court.std("matte");
    const iterator = court.rng;
    for (let index = 0; index < 46; index++) {
      const value2 = iterator.next() * 6.2832;
      const value3 = Math.acos(iterator.range(-1, 1));
      const value4 = .44 * iterator.range(.62, 1.04);
      const value5 = iterator.range(1.1, 2.6);
      const value6 = iterator.next() * 6.2832;
      const vector3 = new Vector3(Math.sin(value3) * Math.cos(value2), Math.cos(value3), Math.sin(value3) * Math.sin(value2));
      const point = new Vector3(-vector3.y, vector3.x, 0).normalize().applyAxisAngle(vector3, value6);
      const value7 = Array.from({
        length: 6
      }, (first, second) => {
        const value8 = second / 5 * value5;
        const value9 = value4 * (1 - .1 * second * iterator.next() * .6);
        return [(vector3.x * Math.cos(value8) + point.x * Math.sin(value8)) * value9, (vector3.y * Math.cos(value8) + point.y * Math.sin(value8)) * value9, (vector3.z * Math.cos(value8) + point.z * Math.sin(value8)) * value9];
      });
      value.tube(value7, value8 => .012 * (1.2 - value8 * .7), {
        color: iterator.pick(["#b98a56", "#94683e", "#d3a868", "#7a5238"]),
        sides: 3,
        cap: false,
        seg: 9
      });
    }
  });
  const path = new CatmullRomCurve3([[46, -52], [34, -33], [27, -17], [19, -10.6], [13, -9.32], [0, -9.26], [-13, -9.32], [-20, -9.9], [-33, -16], [-58, -34], [-84, -48]].map(([item, item2]) => new Vector3(item, 0, item2)));
  const pathLength = path.getLength();
  const segmentCount = 260;
  const pathSamplesXZ = Float32Array.from(path.getSpacedPoints(segmentCount).flatMap(point => [point.x, point.z]));
  const rollRotation = new Quaternion();
  const rollAxis = new Vector3();
  let distanceTravelled = pathLength * .36;
  let bounceCount = 0;
  let bouncePhase = 0;
  let bounceScale = .7;
  let bounceDistance = 3;
  court.onFrame(value => {
    const value2 = 4.3 + 1.6 * Math.sin(value.time * .7) + .9 * Math.sin(value.time * 1.9);
    distanceTravelled += value2 * value.dt;
    bouncePhase += value2 * value.dt / bounceDistance;
    if (bouncePhase >= 1) {
      bouncePhase -= 1;
      bounceCount++;
      const value3 = Math.sin(bounceCount * 12.99) * 43758.5 % 1;
      bounceScale = .35 + .95 * Math.abs(value3);
      bounceDistance = 2 + 2.4 * bounceScale;
    }
    if (distanceTravelled > pathLength * 1.35) {
      distanceTravelled = 0;
    }
    const value4 = Math.min(.9999, distanceTravelled / pathLength) * segmentCount;
    const value5 = Math.floor(value4) * 2;
    const value6 = pathSamplesXZ[value5 + 2] - pathSamplesXZ[value5];
    const value7 = pathSamplesXZ[value5 + 3] - pathSamplesXZ[value5 + 1];
    const value8 = pathSamplesXZ[value5] + value6 * (value4 % 1);
    const value9 = pathSamplesXZ[value5 + 1] + value7 * (value4 % 1);
    tumbleweed.visible = distanceTravelled < pathLength;
    tumbleweed.position.set(value8, Math.max(0, duneHeight(value8, value9)) + .44 * .94 + 4 * bounceScale * .86 * bouncePhase * (1 - bouncePhase), value9);
    rollAxis.set(value7, 0, -value6).normalize();
    rollRotation.setFromAxisAngle(rollAxis, value2 * value.dt / .44 * (.55 + .4 * Math.abs(bouncePhase - .5)));
    tumbleweed.quaternion.premultiply(rollRotation);
  });
}
// Build sand and mesas before the windmill, power lines, dust devils, tumbleweed and distant traffic, then place cacti and scatter shrubs and rocks outside the reserved areas.
function buildDesert(court) {
  buildSand(court);
  buildMesas(court);
  addPylon(court, [-19.8, 0, -44]);
  addPowerLines(court, [25.4, -26.8], [3.4, -20.4], 8, 8.6);
  addDustDevils(court);
  addTumbleweed(court);
  ((x, y, z, w) => addMovingLights(court, {
    from: [x, 3.1, y],
    to: [z, 2.6, w],
    count: 11,
    speed: 21,
    size: .62,
    color: "#ffe6b8",
    back: "#ff3a1a",
    lane: 3.4,
    intensity: 2.2,
    survives: .7
  }))(150, -52, -150, -96);
  const shrubColors = ["#7d8a66", "#94996f", "#66765c"];
  [[14.4, -27.4, 6.4, 3], [-27.5, -29, 6.3, 2], [23.2, -29.5, 7.2, 3], [-29.5, -13, 4.8, 3], [32.5, -20, 4.4, 2], [-33, -30, 5.8, 3], [38, 4, 5.2, 3], [-36, 8, 5, 2], [22.6, 24.5, 4.2, 3], [44, -40, 6.2, 3]].forEach(([item, item2, item3, item4], index) => addDesertPlant(court, [item, Math.max(0, duneHeight(item, item2)) - .05, item2], item3, item4, index));
  for (let seed = 0; seed < 28; seed++) {
    const ry = seed * 2.39996;
    const value = 27 + seed % 9 * 3.6;
    const value2 = Math.sin(ry) * value * 1.12;
    const value3 = -Math.cos(ry) * value;
    if (!(Math.abs(value2) < 25 && value3 < -9 && value3 > -36 || value2 > 17 && value2 < 36 && value3 > -25 && value3 < 24 || value2 < -17 && value2 > -31 && value3 > 5 && value3 < 20)) {
      if (seed % 3) {
        addShrub(court, {
          at: [value2, Math.max(0, duneHeight(value2, value3)) - .04, value3],
          ry,
          size: [.9 + seed % 4 * .35, .55 + seed % 3 * .22, .9],
          colors: shrubColors,
          leaf: .2
        });
      } else {
        addBoulder(court, {
          at: [value2, Math.max(0, duneHeight(value2, value3)) - .22, value3],
          ry,
          size: [1.5 + seed % 5 * .5, .6 + seed % 4 * .2, 1.3],
          color: scaleColor("#b07a5c", .9 + seed % 4 * .08),
          seed
        });
      }
    }
  }
}
const orbitOffset = 1110;
const orbitRadius = 620;
const ticketCream = "#e4cfa8";
const ticketInk = "#2b1733";
const ticketPalette = {
  out: "#5f474a",
  day: "#6f574c",
  night: "#574655",
  key: "#1f7a78",
  border: ticketInk
};
const circleTicket = (ctx, x, y, radius) => {
  ctx.moveTo(x + radius, y);
  ctx.arc(x, y, radius, 0, 7);
};
function paintOrbits(ctx) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(-1240, -700, 2480, 1400);
  circleTicket(ctx, -orbitOffset, 0, orbitRadius);
  circleTicket(ctx, orbitOffset, 0, orbitRadius);
  circleTicket(ctx, 0, 0, 170);
  ctx.clip("evenodd");
  const values = ["#7a5a55", "#725350", "#7f5f59", "#755652", "#785854", "#6f514f"];
  const apply = (first, second) => first * 82 - 40 + 46 * Math.sin(second * .0026 + first * .42) + 20 * Math.sin(second * .0061 - first * .9) + 7 * Math.sin(second * .017 + first * 2.1);
  for (let index = -11; index < 11; index++) {
    ctx.beginPath();
    for (let index2 = -1250; index2 <= 1250; index2 += 25) {
      ctx.lineTo(index2, apply(index, index2));
    }
    for (let index3 = 1250; index3 >= -1250; index3 -= 25) {
      ctx.lineTo(index3, apply(index + 1, index3));
    }
    ctx.fillStyle = values[(index + 22) % values.length];
    ctx.fill();
  }
  for (const [item, item2] of [[-7, 20], [-3, 30], [1, 14], [4, 44], [7, 22]]) {
    ctx.beginPath();
    for (let index4 = -1250; index4 <= 1250; index4 += 25) {
      ctx.lineTo(index4, apply(item, index4) + item2 + 6 * Math.sin(index4 * .009 + item));
    }
    ctx.strokeStyle = "rgba(206,170,150,0.22)";
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  ctx.restore();
}
function paintCorners(ctx) {
  for (const item of [-1, 1]) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(item < 0 ? -1240 : orbitOffset - orbitRadius, -700, (item < 0, 1240 - orbitOffset + orbitRadius), 1400);
    ctx.clip();
    ctx.beginPath();
    circleTicket(ctx, item * orbitOffset, 0, orbitRadius);
    ctx.clip();
    ctx.fillStyle = item < 0 ? ticketPalette.day : ticketPalette.night;
    ctx.fillRect(-1250, -700, 2500, 1400);
    if (item < 0) {
      ctx.fillStyle = "#7b6152";
      for (let index = 0; index < 22; index++) {
        const value = index / 22 * 6.2832;
        ctx.beginPath();
        ctx.moveTo(-orbitOffset, 0);
        ctx.arc(-orbitOffset, 0, orbitRadius + 10, value, value + .143);
        ctx.fill();
      }
      ctx.fillStyle = "#86695a";
      ctx.beginPath();
      circleTicket(ctx, -orbitOffset, 0, 330);
      ctx.fill();
    } else {
      [[620, "#62505f"], [520, "#695665"], [420, "#5f4d5c"], [330, "#6d5a69"]].forEach(([item5, fillStyle]) => {
        ctx.fillStyle = fillStyle;
        ctx.beginPath();
        circleTicket(ctx, orbitOffset, 0, item5);
        ctx.fill();
      });
      ctx.fillStyle = "rgba(226,190,160,0.30)";
      for (const [item2, item3, item4] of [[600, -150, 13], [660, 250, 9], [760, -420, 10], [700, 60, 6], [560, 110, 7], [860, 470, 12], [930, -520, 7]]) {
        paintSparkle(ctx, item2, item3, item4 * 1.6);
      }
    }
    ctx.restore();
  }
}
function paintSparkle(ctx, x, y, radius) {
  ctx.beginPath();
  for (let index = 0; index < 8; index++) {
    const value = index / 8 * 6.2832 - 1.5708;
    const value2 = index % 2 ? radius * .3 : radius;
    ctx.lineTo(x + Math.cos(value) * value2, y + Math.sin(value) * value2);
  }
  ctx.fill();
}
function paintCenterStar(ctx) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 170, 0, 7);
  ctx.clip();
  ctx.fillStyle = "#b9762f";
  ctx.fillRect(-170, -170, 170, 340);
  ctx.fillStyle = "#c98a3a";
  for (let index = 0; index < 9; index++) {
    const value = Math.PI / 2 + (index + .25) / 9 * Math.PI;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 175, value, value + .17);
    ctx.fill();
  }
  ctx.fillStyle = "#35245a";
  ctx.fillRect(0, -170, 170, 340);
  ctx.beginPath();
  ctx.arc(0, 0, 92, Math.PI / 2, -Math.PI / 2);
  ctx.fillStyle = "#c4512f";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 60, Math.PI / 2, -Math.PI / 2);
  ctx.fillStyle = ticketCream;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 92, -Math.PI / 2, Math.PI / 2);
  ctx.fillStyle = ticketCream;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-18, 0, 78, -Math.PI / 2, Math.PI / 2);
  ctx.fillStyle = "#35245a";
  ctx.fill();
  ctx.fillStyle = ticketCream;
  for (const [item, item2, item3] of [[118, -78, 15], [132, 40, 9], [84, 112, 12], [58, -128, 8]]) {
    paintSparkle(ctx, item, item2, item3);
  }
  ctx.restore();
}
function paintTicketKeys(ctx) {
  for (const item of [-1, 1]) {
    ctx.fillStyle = ticketPalette.key;
    ctx.beginPath();
    ctx.rect(item < 0 ? -1240 : 700, -220, 540, 440);
    circleTicket(ctx, item * 700, 0, 180);
    ctx.fill();
    ctx.fillStyle = "#237f7c";
    ctx.beginPath();
    circleTicket(ctx, item * 700, 0, 180);
    ctx.fill();
    ctx.strokeStyle = "rgba(16,70,76,0.55)";
    ctx.lineWidth = 7;
    ctx.beginPath();
    circleTicket(ctx, item * 700, 0, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(item * 700 - 180, 0);
    ctx.lineTo(item * 700 + 180, 0);
    ctx.moveTo(item * 700, -180);
    ctx.lineTo(item * 700, 180);
    ctx.stroke();
    ["5", "4", "3", "2", "1"].forEach((item2, index) => environmentPaintText(ctx, item2, item * (index ? 818 + index * 82 : 700), 0, index ? 62 : 110, index ? 118 : 170, {
      color: index ? "#176c6e" : "#12595f",
      width: "condensed",
      stretch: item2 !== "1"
    }));
  }
}
function paintLateShow(ctx) {
  ctx.fillStyle = ticketInk;
  ctx.beginPath();
  ctx.rect(-1350, -810, 2 * 1240 + 220, 2 * 700 + 220);
  ctx.rect(-1240, -700, 2 * 1240, 2 * 700);
  ctx.fill("evenodd");
  ctx.fillStyle = "rgba(214,184,140,0.58)";
  const apply = (x, y, z) => {
    ctx.beginPath();
    ctx.roundRect(x - (z ? 5.5 : 9), y - (z ? 9 : 5.5), z ? 11 : 18, z ? 18 : 11, 3.5);
    ctx.fill();
  };
  for (const item of [-1, 1]) {
    for (let index = -1332; index <= 1332; index += 34.07) {
      apply(index, item * 714, false);
      apply(index, item * 796, false);
    }
    for (let index2 = -666; index2 <= 666; index2 += 33.2) {
      apply(item * 1254, index2, true);
      apply(item * 1336, index2, true);
    }
  }
  const items = ["#7a3a3c", "#285e63", "#8a5a2c", "#4a3264"];
  let result = 0;
  const apply2 = (value2, value3, value4, value5, value6) => {
    ctx.fillStyle = items[result % 4];
    ctx.beginPath();
    ctx.roundRect(value2 - value4 / 2, value3 - value5 / 2, value4, value5, 6);
    ctx.fill();
    if (value6) {
      environmentPaintText(ctx, value6, value2, value3, value4 * .86, value5 * .56, {
        color: ticketCream,
        width: "expanded"
      });
    } else {
      paintIcon(ctx, result, value2, value3, Math.min(value4, value5) * .38);
    }
    result++;
  };
  for (const item2 of [-1, 1]) {
    const value = item2 * 755;
    (item2 < 0 ? ["THE LATE SHOW", "MIRAGE DRIVE-IN", "OLD ROUTE 44"] : ["MIRAGE DRIVE-IN", "MILE 118", "OLD ROUTE 44"]).forEach((item4, index4) => apply2((index4 - 1) * 830, value, 330, 58, item4));
    for (const item3 of [-1180, -1080, -580, -480, -350, -250, 250, 350, 480, 580, 1080, 1180]) {
      apply2(item3, value, 88, 58);
    }
    for (let index3 = -560; index3 <= 560; index3 += 112) {
      apply2(item2 * 1295, index3, 58, 96);
    }
  }
}
function paintIcon(ctx, icon, x, y, size) {
  switch (ctx.save(), ctx.translate(x, y), ctx.scale(size / 10, size / 10), ctx.fillStyle = ctx.strokeStyle = "rgba(228,207,168,0.85)", ctx.lineWidth = 2.6, ctx.beginPath(), icon % 6) {
    case 0:
      ctx.arc(0, 0, 5, 0, 7);
      ctx.fill();
      ctx.beginPath();
      for (let index = 0; index < 8; index++) {
        const value = index * .785;
        ctx.moveTo(Math.cos(value) * 7, Math.sin(value) * 7);
        ctx.lineTo(Math.cos(value) * 10.5, Math.sin(value) * 10.5);
      }
      ctx.stroke();
      break;
    case 1:
      ctx.moveTo(0, 10);
      ctx.lineTo(0, -10);
      ctx.moveTo(0, 3);
      ctx.lineTo(-6, 3);
      ctx.lineTo(-6, -4);
      ctx.moveTo(0, 0);
      ctx.lineTo(6, 0);
      ctx.lineTo(6, -6);
      ctx.lineWidth = 3.6;
      ctx.stroke();
      break;
    case 2:
      ctx.arc(-5, 4, 4, 0, 7);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-3, 1);
      ctx.lineTo(10, -9);
      ctx.moveTo(-1, 4);
      ctx.lineTo(9, -3);
      ctx.stroke();
      break;
    case 3:
      ctx.moveTo(-11, 4);
      ctx.lineTo(-10, -1);
      ctx.lineTo(-4, -2);
      ctx.lineTo(-1, -6);
      ctx.lineTo(5, -6);
      ctx.lineTo(7, -2);
      ctx.lineTo(11, -4);
      ctx.lineTo(11, 4);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-5, 5, 2.8, 0, 7);
      ctx.arc(6, 5, 2.8, 0, 7);
      ctx.fill();
      break;
    case 4:
      ctx.moveTo(-10, 0);
      ctx.quadraticCurveTo(0, -10, 10, 0);
      ctx.quadraticCurveTo(0, 10, -10, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 3.4, 0, 7);
      ctx.fill();
      break;
    default:
      paintSparkle(ctx, 0, 0, 11);
  }
  ctx.restore();
}
function paintTicketFloor(ctx) {
  paintOrbits(ctx);
  paintCorners(ctx);
  paintTicketKeys(ctx);
  paintCenterStar(ctx);
  paintLateShow(ctx);
}
const motelInk = "#23163a";
const motelCream = "#f0dcb4";
const motelTeal = "#1f938d";
const motelRed = "#d9502f";
const motelGold = "#e0a030";
const motelPurple = "#4a2a56";
const motelBrick = {
  kind: "block",
  size: [.46, .23],
  gapColor: "#8d6a58",
  vary: .14
};
function addMarqueeBulbs(court, path, options) {
  const value = court.std("glow");
  const value2 = options.gap ?? .2;
  const value3 = options.r ?? .05;
  const color = blendColors(options.color ?? "#ffd27a", "#ffffff", .25).multiplyScalar(options.k ?? 2.6);
  let result = 0;
  let ratio = value2 / 2;
  let result2 = options.from ?? 0;
  for (let index = 0; index < path.length - 1; index++) {
    const value4 = path[index];
    const value5 = path[index + 1];
    const distance = Math.hypot(value5[0] - value4[0], value5[1] - value4[1], value5[2] - value4[2]);
    for (; ratio <= result + distance;) {
      const ratio2 = (ratio - result) / distance;
      const at = [value4[0] + (value5[0] - value4[0]) * ratio2, value4[1] + (value5[1] - value4[1]) * ratio2, value4[2] + (value5[2] - value4[2]) * ratio2];
      const phase = result2 / (options.wave ?? 7) % 1;
      const options2 = {
        at,
        color,
        sides: 6,
        fx: "chase",
        phase,
        survives: options.survives ?? .03,
        team: 1
      };
      if (options.flat) {
        value.lathe([[value3, -value3 * .4], [value3 * .7, value3 * .5], [.002, value3 * .8]], {
          ...options2,
          rot: [Math.PI / 2, 0, 0]
        });
      } else {
        value.sphere(value3, options2);
      }
      if (options.aura && result2 % 2 === 0) {
        addHalo(court, [at[0], at[1], at[2] + value3], value3 * 5, options.color ?? "#ffd27a", .3 * options.aura, {
          fx: "chase",
          phase,
          survives: options.survives ?? .03,
          team: 1,
          core: .2
        });
      }
      result2++;
      ratio += value2;
    }
    result += distance;
  }
}
function addMotelSign(court, at, yaw) {
  const value = court.std("satin");
  const value2 = court.std("metal");
  court.b.group({
    at,
    ry: yaw
  }, () => {
    value.prism([[1.5, 0], [2.2, 0], [2.5, 9.7], [2, 9.95], [1.35, 6]], .42, {
      at: [0, 0, -.2],
      color: scaleColor(motelTeal, .8),
      top: motelTeal,
      bevel: .05,
      seg: 1.4
    });
    value2.pipe([-1.75, 0, -.2], [-1.75, 7.9, -.2], .09, {
      color: "#3a2c48",
      sides: 10
    });
    for (const item of [5.2, 7.3]) {
      value2.beam([-1.75, item, -.2], [1.7, item, -.2], .1, .1, {
        color: "#3a2c48"
      });
    }
    value.prism([[0, 0], ...Array.from({
      length: 17
    }, (first, second) => [Math.cos(second / 16 * Math.PI) * .92, Math.sin(second / 16 * Math.PI) * .92])], .2, {
      at: [-.35, 7.72, 0],
      color: motelGold,
      top: motelRed,
      bevel: .03
    });
    addNeon(court, {
      at: [-.35, 8.62, .14],
      origin: [0, -.9],
      size: 1,
      tube: .028,
      light: .4,
      color: "#ffc04a",
      fx: "chase",
      intensity: 2.4,
      paths: Array.from({
        length: 7
      }, (first, second) => {
        const value5 = Math.PI * (1 - (second + .5) / 7);
        const apply2 = value6 => `${(Math.cos(value5) * value6).toFixed(3)} ${(-Math.sin(value5) * value6).toFixed(3)}`;
        return `M${apply2(1.08)} L${apply2(1.55)}`;
      })
    });
    const items = [[-3.05, .1], [-2.6, .98], [2.75, .8], [2.95, -.1], [2.5, -.86], [-2.8, -.98]];
    value.prism(items.map(([item8, item9]) => [item8 * 1.03, item9 * 1.1]), .2, {
      at: [-.1, 6.55, 0],
      color: motelCream,
      bevel: .04
    });
    value.prism(items.map(([item8, item9]) => [item8 * .985, item9 * .98]), .24, {
      at: [-.1, 6.55, .02],
      color: "#8f2f2c",
      top: "#b8412f",
      bevel: .03
    });
    addNeon(court, {
      at: [-.15, 6.55, .2],
      text: "LAST LIGHT",
      size: .72,
      tube: .029,
      color: "#ffd9a0",
      intensity: 2.6,
      tracking: .2,
      slant: .1,
      light: .7
    });
    [..."MOTEL"].forEach((item8, index2) => addSign(court, {
      at: [-1.72 + index2 * .86, 5 + (index2 % 2 ? .1 : -.04), .12],
      rot: [0, 0, (index2 % 2 ? -1 : 1) * .05],
      size: [.78, .86],
      kind: "light",
      intensity: 1,
      depth: .14,
      edge: index2 % 2 ? motelRed : motelTeal,
      ppm: 110,
      draw: (drawing, y, z) => {
        drawing.fillStyle = index2 % 2 ? "#ffd089" : "#ffe9c8";
        drawing.fillRect(0, 0, y, z);
        environmentPaintText(drawing, item8, y / 2, z / 2, y * .62, z * .7, {
          color: motelInk,
          width: "expanded"
        });
      }
    }));
    value.box(3.5, .62, .12, {
      at: [-.12, 4.14, -.06],
      color: "#1d1230",
      bevel: .03
    });
    addNeon(court, {
      at: [.42, 4.14, .05],
      text: "VACANCY",
      size: .4,
      tube: .021,
      color: "#ff6a48",
      intensity: 2.8,
      light: .2
    });
    addNeon(court, {
      at: [-1.42, 4.14, .05],
      text: "NO",
      size: .4,
      tube: .021,
      color: "#ff6a48",
      intensity: 2.8,
      light: 0,
      fx: "flicker",
      survives: 1.1,
      team: 1
    });
    const items2 = smoothPath([[-2.7, 8.6, 0], [-1.2, 9.85, 0], [1.3, 10.1, 0], [3.35, 8.8, 0], [3.95, 6.4, 0], [3.35, 4.2, 0], [1.9, 3.2, 0], [.2, 2.95, 0]], 26);
    const apply = (first, second) => {
      const items3 = [];
      const items4 = [];
      items2.forEach((item8, index2) => {
        const value5 = items2[Math.min(index2 + 1, items2.length - 1)];
        const value6 = items2[Math.max(index2 - 1, 0)];
        const distance = Math.hypot(value5[0] - value6[0], value5[1] - value6[1]);
        const ratio = -(value5[1] - value6[1]) / distance;
        const ratio2 = (value5[0] - value6[0]) / distance;
        const value7 = first * (.55 + .45 * (index2 / items2.length));
        items3.push([item8[0] + ratio * value7, item8[1] + ratio2 * value7]);
        items4.unshift([item8[0] - ratio * value7, item8[1] - ratio2 * value7]);
      });
      return {
        a: items3,
        b: items4,
        z: second
      };
    };
    for (const {
      a: item2,
      b: item3,
      z: item4
    } of [apply(.33, 0), apply(.25, .05)]) {
      for (let index = 0; index < item2.length - 1; index++) {
        const color = item4 ? motelPurple : motelGold;
        const value3 = item3.length - 1 - index;
        for (const item5 of [1, -1]) {
          value.patch(...(item5 > 0 ? [[...item2[index + 1], .1 + item4], [...item2[index], .1 + item4], [...item3[value3], .1 + item4], [...item3[value3 - 1], .1 + item4]] : [[...item2[index], -.1 - item4], [...item2[index + 1], -.1 - item4], [...item3[value3 - 1], -.1 - item4], [...item3[value3], -.1 - item4]]), {
            color,
            nu: 1,
            nv: 1
          });
        }
        if (!item4) {
          for (const item6 of [item2, item3]) {
            const value4 = item6 === item2 ? index : value3 - 1;
            value.patch([...item6[value4], .1], [...item6[value4 + 1], .1], [...item6[value4 + 1], -.1], [...item6[value4], -.1], {
              color: motelGold,
              nu: 1,
              nv: 1
            });
          }
        }
      }
    }
    value.prism([[.45, 2.1], [.45, 3.8], [-.95, 2.86]], .24, {
      color: motelGold,
      bevel: .03
    });
    value.prism([[.36, 2.28], [.36, 3.62], [-.72, 2.87]], .32, {
      color: motelPurple
    });
    addMarqueeBulbs(court, items2.map(item8 => [item8[0], item8[1], .2]), {
      gap: .235,
      r: .055,
      aura: 1,
      flat: true
    });
    addMarqueeBulbs(court, [[-.42, 2.88, .2], [.22, 3.34, .2], [.22, 2.44, .2], [-.36, 2.86, .2]], {
      gap: .235,
      r: .055,
      aura: 1,
      from: 3,
      flat: true
    });
    for (const item7 of [[3.4, 7.4, 1.2], [2.6, 3.6, 1.2], [-1.8, 9, 1.2]]) {
      court.lamps.push({
        at: court.b.world(item7),
        color: "#ffc27a",
        power: 8,
        range: 9,
        bounce: 0
      });
    }
  });
}
const paintMotelWindow = index => (drawing, y, z) => {
  const value = ["#ffc478", "#7fb8d8", "#ff9a6a", "#ffd9a0"][index % 4];
  drawing.fillStyle = value;
  drawing.fillRect(0, 0, y, z);
  drawing.fillStyle = "rgba(255,255,240,0.55)";
  drawing.beginPath();
  drawing.ellipse(y * (.3 + .1 * (index % 3)), z * .45, y * .2, z * .3, 0, 0, 7);
  drawing.fill();
  drawing.fillStyle = "rgba(60,24,40,0.75)";
  if (index % 4 === 1) {
    drawing.fillRect(y * .55, z * .5, y * .24, z * .2);
    drawing.fillRect(y * .5, z * .72, y * .34, z * .28);
  } else {
    if (index % 4 === 2) {
      drawing.beginPath();
      drawing.arc(y * .62, z * .4, z * .13, 0, 7);
      drawing.fill();
      drawing.beginPath();
      drawing.ellipse(y * .62, z * .95, y * .13, z * .42, 0, 0, 7);
      drawing.fill();
    } else {
      drawing.fillRect(y * .42, z * .78, y * .4, z * .22);
      drawing.fillRect(y * .27, z * .55, y * .035, z * .45);
      drawing.beginPath();
      drawing.moveTo(y * .2, z * .58);
      drawing.lineTo(y * .24, z * .36);
      drawing.lineTo(y * .33, z * .36);
      drawing.lineTo(y * .37, z * .58);
      drawing.fill();
    }
  }
  for (const item of [0, 1]) {
    for (let index2 = 0; index2 < 5; index2++) {
      drawing.fillStyle = index2 % 2 ? "#a8433c" : "#7c2c38";
      const value2 = item ? y - (index2 + 1) * y * .045 : index2 * y * .045;
      drawing.fillRect(value2, 0, y * .047, z);
    }
  }
};
function buildMotel(court) {
  const value = court.std("satin");
  const value2 = court.std("metal");
  const value3 = court.std("matte");
  court.b.group({
    at: [24.6, .12, -21.6],
    ry: -.32
  }, () => {
    value3.box(7.6 + 1.8, .3, 4.6 + 2, {
      at: [0, 0, .6],
      color: "#8a6a5c",
      bevel: .04
    });
    value3.box(7.6, 2.75, .2, {
      at: [0, 2.75 / 2 + .1, -4.6 / 2],
      color: "#7c4636"
    });
    patternLayer(court, motelBrick).box(.5, 2.75 + .9, 4.6 + 1.1, {
      at: [-7.6 / 2 + .1, 2.75 / 2 + .4, .2],
      color: "#a06a54"
    });
    value3.box(.2, 2.75, 4.6, {
      at: [7.6 / 2, 2.75 / 2 + .1, 0],
      color: "#7c4636"
    });
    addSign(court, {
      at: [.3, 2.75 / 2 + .12, 4.6 / 2 - .1],
      size: [7.6 - .6, 2.75],
      kind: "light",
      intensity: .5,
      ppm: 90,
      survives: .03,
      draw: (drawing, y, z) => {
        const linearGradient = drawing.createLinearGradient(0, 0, 0, z);
        linearGradient.addColorStop(0, "#ffb868");
        linearGradient.addColorStop(1, "#c8603a");
        drawing.fillStyle = linearGradient;
        drawing.fillRect(0, 0, y, z);
        drawing.fillStyle = "#5f2c34";
        drawing.fillRect(y * .08, z * .62, y * .34, z * .38);
        drawing.fillStyle = "#ffe9c0";
        drawing.fillRect(y * .07, z * .59, y * .36, z * .04);
        for (let index2 = 0; index2 < 18; index2++) {
          drawing.fillStyle = index2 % 5 ? "#8a4a30" : "#ffefc8";
          drawing.fillRect(y * (.12 + index2 % 6 * .04), z * (.16 + Math.floor(index2 / 6) * .11), y * .024, z * .07);
        }
        drawing.fillStyle = "#3c1f34";
        drawing.beginPath();
        drawing.arc(y * .26, z * .41, z * .07, 0, 7);
        drawing.fill();
        drawing.beginPath();
        drawing.ellipse(y * .26, z * .62, y * .035, z * .15, 0, 0, 7);
        drawing.fill();
        drawing.fillStyle = motelTeal;
        drawing.beginPath();
        drawing.ellipse(y * .76, z * .86, y * .1, z * .09, 0, 0, 7);
        drawing.fill();
        drawing.fillRect(y * .67, z * .64, y * .18, z * .2);
        drawing.fillStyle = "#4c7a54";
        for (let index3 = 0; index3 < 7; index3++) {
          drawing.beginPath();
          drawing.ellipse(y * .92 + Math.cos(index3) * 22, z * .6 + Math.sin(index3 * 2.1) * 34, 10, 34, index3 * .7, 0, 7);
          drawing.fill();
        }
        drawing.fillStyle = "#2c1830";
        for (const item7 of [0, .2, .4, .6, .8, .985]) {
          drawing.fillRect(y * item7, 0, 9, z);
        }
        drawing.fillRect(0, z * .2, y, 5);
        drawing.fillRect(0, 0, y, 7);
      }
    });
    const value4 = 6;
    const ratio = (7.6 + 2.4) / value4;
    for (let index = 0; index < value4; index++) {
      const value5 = -5 + index * ratio;
      const value6 = value5 + ratio / 2;
      const value7 = 2.75 + .16;
      const value8 = 4.6 / 2 + 1.5;
      const value9 = -4.6 / 2 - .5;
      for (const [item, item2, item3, item4] of [[value5, value7, value6, value7 + .72], [value6, value7 + .72, value5 + ratio, value7]]) {
        value.patch([item, item2, value8], [item3, item4, value8], [item3, item4, value9], [item, item2, value9], {
          color: index % 2 ? motelCream : "#e0bf92",
          nu: 1,
          nv: 3
        });
        value.patch([item3, item4 - .12, value8], [item, item2 - .12, value8], [item, item2 - .12, value9], [item3, item4 - .12, value9], {
          color: "#b08468",
          nu: 1,
          nv: 3
        });
        value.patch([item, item2 - .12, value8], [item3, item4 - .12, value8], [item3, item4, value8], [item, item2, value8], {
          color: motelTeal,
          nu: 1,
          nv: 1
        });
      }
    }
    const value10 = Array.from({
      length: value4 * 2 + 1
    }, (first, second) => [-10 / 2 + second * ratio / 2, 2.75 + .08 + second % 2 * .72, 4.6 / 2 + 1.54]);
    court.std("glow").tube(value10, .028, {
      color: scaleColor("#4ff0dc", 2.1),
      sides: 5,
      seg: 9
    });
    for (const item5 of [-4.6, 4.6]) {
      value2.pipe([item5, .1, 4.6 / 2 + 1.2], [item5, 2.75 + .3, 4.6 / 2 + 1.3], .05, {
        color: "#d9c6a4",
        sides: 8
      });
    }
    addNeon(court, {
      at: [-2.4, 2.75 - .32, 4.6 / 2 + .02],
      text: "OFFICE",
      size: .34,
      tube: .016,
      color: "#ff6a4a",
      light: .2
    });
    for (const item6 of [-2.4, .4, 3]) {
      addFixture(court, [item6, 2.75 - .1, 4.6 / 2 + .7], {
        color: "#ffc27a",
        power: 15,
        range: 9,
        halo: .5,
        haloK: .35,
        beam: 0
      });
    }
    addVendingMachine(court, {
      at: [7.6 / 2 + .9, .15, 4.6 / 2 - .4],
      glow: "#63e0d0",
      color: motelRed
    });
  });
  const items = [motelTeal, motelRed, motelGold, motelTeal, motelRed, motelGold];
  court.b.group({
    at: [29.4, 0, -.5],
    ry: -Math.PI / 2
  }, () => {
    const value4 = 4.3999999999999995;
    value3.box(26.4 + 1.4, .22, 3.2, {
      at: [0, .05, 1.2],
      color: "#8f6c5e",
      bevel: .03
    });
    value3.box(26.4, 2.8, 3.6, {
      at: [0, 2.8 / 2, -1.9],
      color: "#c98f68",
      top: "#b27a5c",
      skip: "-y -z",
      foot: .4
    });
    value.box(26.4 + 1.6, .2, 6, {
      at: [0, 2.8 + .12, -.6],
      color: motelCream,
      bevel: .03
    });
    value.box(26.4 + 1.7, .34, .1, {
      at: [0, 2.8 + .12, 2.42],
      color: motelTeal,
      bevel: .02
    });
    court.std("glow").pipe([-26.4 / 2 - .7, 2.8 + .36, 2.44], [26.4 / 2 + .7, 2.8 + .36, 2.44], .026, {
      color: scaleColor("#ff6a8a", 1.9),
      sides: 5
    });
    for (let index = 0; index < 6; index++) {
      const value5 = -13.2 + (index + .5) * value4;
      value.box(.98, 2.1, .08, {
        at: [value5 - 1.15, 1.16, -.06],
        color: items[index],
        bevel: .02
      });
      value2.sphere(.045, {
        at: [value5 - .8, 1.12, .02],
        color: "#e8c878",
        sides: 6
      });
      value.box(2.12, 1.32, .07, {
        at: [value5 + .62, 1.52, -.06],
        color: motelCream,
        bevel: .02
      });
      if (index === 4) {
        value.box(1.92, 1.12, .09, {
          at: [value5 + .62, 1.52, -.05],
          color: "#2a1c3a"
        });
      } else {
        addSign(court, {
          at: [value5 + .62, 1.52, -.01],
          size: [1.92, 1.12],
          kind: "light",
          intensity: index % 4 === 1 ? .75 : .95,
          ppm: 70,
          draw: paintMotelWindow(index),
          fx: index % 4 === 1 ? "flicker" : undefined,
          survives: .03
        });
      }
      addSign(court, {
        at: [value5 - 1.15, 2.42, -.03],
        size: [.3, .24],
        ppm: 120,
        draw: (drawing, y, z) => {
          drawing.fillStyle = motelInk;
          drawing.fillRect(0, 0, y, z);
          environmentPaintText(drawing, String(index + 1), y / 2, z / 2, y * .5, z * .76, {
            color: motelCream
          });
        }
      });
      addFixture(court, [value5 - .42, 2.18, .16], {
        color: "#ffc682",
        power: 10,
        range: 6,
        halo: .42,
        haloK: .55,
        beam: 0
      });
      value2.pipe([value5 - value4 / 2, .1, 2.2], [value5 - value4 / 2, 2.8 + .1, 2.2], .045, {
        color: "#e0cfae",
        sides: 7
      });
      if (index % 2 === 0) {
        court.b.group({
          at: [value5 + .7, .16, .8],
          ry: .3
        }, () => {
          value.box(.5, .05, .48, {
            at: [0, .42, 0],
            color: items[(index + 1) % 6],
            bevel: .015
          });
          value.box(.5, .55, .05, {
            at: [0, .72, -.24],
            rot: [-.18, 0, 0],
            color: items[(index + 1) % 6],
            bevel: .015
          });
          for (const item of [-.23, .23]) {
            value2.tube([[item, 0, .26], [item, .62, .2], [item, .62, -.2], [item, 0, -.26]], .016, {
              color: "#d8ccc0",
              sides: 5
            });
          }
        });
      }
    }
  });
}
function addSnackBar(court, x, z) {
  const value = court.std("satin");
  const value2 = court.std("metal");
  const value3 = duneHeight(x, z);
  const value4 = 8;
  const apply = (x2, y, z2) => {
    const value5 = (x2 + .5) / value4 * Math.PI * 2;
    return [Math.sin(value5) * y, z2, Math.cos(value5) * y];
  };
  court.b.group({
    at: [x, value3 - .1, z],
    ry: .36
  }, () => {
    court.std("matte").cyl(3.7, 3.6, .2, {
      color: "#8a6a5c",
      sides: 24,
      bevel: .03
    });
    for (let index = 0; index < value4; index++) {
      const value5 = apply(index, 2.7, 0);
      const value6 = apply(index + 1, 2.7, 0);
      for (let index2 = 0; index2 < 6; index2++) {
        const ratio = index2 / 6;
        const ratio2 = (index2 + 1) / 6;
        const apply2 = (first, second) => [value5[0] + (value6[0] - value5[0]) * first, second, value5[2] + (value6[2] - value5[2]) * first];
        value.patch(apply2(ratio, .2), apply2(ratio2, .2), apply2(ratio2, 1.22), apply2(ratio, 1.22), {
          color: index2 % 2 ? motelCream : motelTeal,
          nu: 1,
          nv: 1
        });
      }
      const ratio3 = 2.95 / 2.7;
      value.beam([value5[0] * ratio3, 1.26, value5[2] * ratio3], [value6[0] * ratio3, 1.26, value6[2] * ratio3], .5, .09, {
        color: motelCream,
        bevel: .02
      });
      value2.pipe([value5[0], 1.2, value5[2]], [value5[0], 3.05, value5[2]], .055, {
        color: "#e6d8b8",
        sides: 7
      });
      const items = [0, 4.15, 0];
      const value7 = apply(index, 4, 3.02);
      const value8 = apply(index + 1, 4, 3.02);
      const value9 = apply(index + .5, 4.15, 3.55);
      value.patch([value7[0], value7[1], value7[2]], [value9[0], value9[1], value9[2]], items, items, {
        color: motelRed,
        nu: 1,
        nv: 3
      });
      value.patch([value9[0], value9[1], value9[2]], [value8[0], value8[1], value8[2]], items, items, {
        color: motelCream,
        nu: 1,
        nv: 3
      });
      for (const [item, item2] of [[value7, value9], [value9, value8]]) {
        court.std("glow").pipe([item[0] * 1.005, item[1] - .02, item[2] * 1.005], [item2[0] * 1.005, item2[1] - .02, item2[2] * 1.005], .03, {
          color: scaleColor("#ffb75e", 1.7),
          sides: 5
        });
        value.patch(item2, item, [0, 3.1, 0], [0, 3.1, 0], {
          color: "#a06a58",
          nu: 1,
          nv: 2
        });
      }
    }
    const items2 = ["POPCORN", "CHILI FRIES", "LEMON ICE", "ROOT FLOAT", "HOT TAMALES", "PEACH PIE", "CORN CUPS", "COLD MELON"];
    for (let index3 = 0; index3 < value4; index3++) {
      const ry = index3 / value4 * Math.PI * 2;
      addSign(court, {
        at: [Math.sin(ry) * 1.32, 2.05, Math.cos(ry) * 1.32],
        ry,
        size: [1.1, 1.9],
        kind: "light",
        intensity: .95,
        ppm: 80,
        draw: (drawing, y, z2) => {
          drawing.fillStyle = "#ffcf8c";
          drawing.fillRect(0, 0, y, z2);
          drawing.fillStyle = index3 % 2 ? motelRed : motelTeal;
          drawing.fillRect(0, 0, y, z2 * .26);
          environmentPaintText(drawing, items2[index3], y / 2, z2 * .13, y * .86, z2 * .13, {
            color: "#fff4d8"
          });
          drawing.fillStyle = "#6a2f34";
          for (let index4 = 0; index4 < 4; index4++) {
            drawing.fillRect(y * .12, z2 * (.36 + index4 * .09), y * (.4 + .1 * (index4 % 2)), 4);
            drawing.fillRect(y * .72, z2 * (.36 + index4 * .09), y * .14, 4);
          }
          drawing.fillStyle = "rgba(70,28,40,0.8)";
          if (index3 % 2 === 0) {
            drawing.beginPath();
            drawing.arc(y * .5, z2 * .56, y * .13, 0, 7);
            drawing.fill();
            drawing.beginPath();
            drawing.ellipse(y * .5, z2 * .95, y * .26, z2 * .28, 0, 0, 7);
            drawing.fill();
            drawing.fillStyle = "#fff4d8";
            drawing.fillRect(y * .36, z2 * .46, y * .28, z2 * .045);
          }
        }
      });
      const value10 = apply(index3, 2.3, 2.9);
      court.lamps.push({
        at: court.b.world(value10),
        color: "#ffc27a",
        power: 12,
        range: 8,
        dir: [Math.sin(ry) * .4, -1, Math.cos(ry) * .4],
        angle: 70
      });
      addHalo(court, value10, .55, "#ffc27a", .4);
      value2.cyl(.2, .2, .06, {
        at: apply(index3, 3.35, .82),
        color: motelRed,
        sides: 10
      });
      value2.pipe(apply(index3, 3.35, .15), apply(index3, 3.35, .82), .03, {
        color: "#d8ccc0",
        sides: 6
      });
    }
    court.b.group({
      at: [0, 3.9, 0],
      rot: [0, .05, .05]
    }, () => {
      const apply3 = value13 => value13 % 2 ? "#f6e6c4" : "#cf3f2c";
      for (let index4 = 0; index4 < 4; index4++) {
        court.b.group({
          ry: index4 * Math.PI / 2
        }, () => {
          for (let index6 = 0; index6 < 6; index6++) {
            const value13 = (index6 / 6 - .5) * 2;
            const value14 = ((index6 + 1) / 6 - .5) * 2;
            value.patch([value13 * .72, 0, .72], [value14 * .72, 0, .72], [value14 * 1.02, 2.2, 1.02], [value13 * 1.02, 2.2, 1.02], {
              color: apply3(index6),
              nu: 1,
              nv: 2
            });
          }
          if (index4 !== 2) {
            addMarqueeBulbs(court, [[-.75, .05, .78], [-1.06, 2.2, 1.08], [1.06, 2.2, 1.08], [.75, .05, .78]], {
              gap: .24,
              r: .05,
              aura: index4 === 0 ? 1 : 0,
              from: index4 * 2,
              flat: true
            });
          }
        });
      }
      for (let index5 = 0; index5 < 40; index5++) {
        const value11 = index5 * 2.4;
        const value12 = Math.sqrt((index5 + .5) / 40) * 1.02;
        value.sphere(.2 + index5 % 4 * .035, {
          at: [Math.cos(value11) * value12, 2.24 + (1 - value12) * .55 + index5 % 3 * .07, Math.sin(value11) * value12],
          scale: [1, .82, 1.1],
          color: index5 % 3 ? "#ffeec6" : "#ffdf9c",
          sides: 6
        });
      }
    });
    addNeon(court, {
      at: [0, 3.62, 4.3],
      text: "SNACKS",
      size: .74,
      tube: .03,
      color: "#4ff0dc",
      intensity: 2.4,
      light: .6,
      flicker: [4]
    });
    for (const item3 of [-1.9, 1.9]) {
      value2.pipe([item3, 3, 3.8], [item3, 3.7, 4.2], .03, {
        color: "#3a2c48"
      });
    }
  });
}
// Set the LAST LIGHT motel sign into the terrain to the right of the screen, build the office and rooms, then place the popcorn stand on the left.
function buildRoadside(court) {
  addMotelSign(court, [17.6, duneHeight(17.6, -23.6) - .1, -23.6], -.3);
  buildMotel(court);
  addSnackBar(court, -18.7, -21.4);
}
const skyLights = [[14.9, 10.4, 6.6, 1], [-14.2, 10.8, 6.8, 4], [-46, 25, 21, 2], [6, 30, 22, 5], [56, 26, 21, 3]];
// Show the night dome above 0.2 darkness and use the screen's beat steps to animate five dancing constellations as the stars and meteors fade in.
function addDesertSky(court, uniforms) {
  const domeGeometry = new SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI * .52);
  const nightSky = new Mesh(domeGeometry, new ShaderMaterial({
    name: "night sky",
    side: BackSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      ...latticeUniforms,
      uTime: sharedSceneUniforms.uTime,
      uStep: uniforms,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uFig: {
        value: skyLights.map(item => new Vector4(item[0] * .01745, item[1] * .01745, item[2] * .01745, item[3]))
      }
    },
    vertexShader: "varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 ); gl_Position = vec4( p.xy, p.w * 0.9999990, p.w ); }",
    fragmentShader: `
      varying vec3 vDir; uniform float uTime, uStep, uLightsOut; uniform vec3 uLightsColor; uniform vec4 uFig[ ${skyLights.length} ];
      #define K_LATTICE
      ${latticeNoiseGLSL}
      const float PI = 3.14159265;
      float gPx, gLine; vec2 gP; vec3 gC;
      vec4 pose( float k, float s ) { return vec4( kHash( k * 1.31 + s ), kHash( k * 2.17 + s + 3.0 ), kHash( k * 3.73 + s + 6.0 ), kHash( k * 4.91 + s + 9.0 ) ); }
      void bone( vec2 a, vec2 b ) { vec2 u = gP - a, v = b - a; gLine = min( gLine, length( u - v * clamp( dot( u, v ) / dot( v, v ), 0.0, 1.0 ) ) ); }
      /** A star with four rays. r in units of the figure. */
      void star( vec2 a, float r ) { vec2 u = abs( gP - a ); float d = length( u ), w = max( r, gPx * 1.2 ), ray = exp( -min( u.x, u.y ) / ( w * 0.22 ) ) * exp( -max( u.x, u.y ) / ( w * 1.7 ) ); gC += ( exp( -d * d / ( w * w * 0.35 ) ) * 1.6 + ray * 0.8 + 0.10 * exp( -d / ( w * 3.0 ) ) ) * mix( uLightsColor, vec3( 1.0, 0.95, 0.86 ), 0.65 ); }
      void dancer( vec4 F, vec2 q, float on ) {
        // They fly out of the screen to their places.
        vec2 at = mix( vec2( 0.0, 0.13 ), F.xy, on ); float s = F.z * mix( 0.3, 1.0, on ); gP = vec2( ( q.x - at.x ) * cos( at.y ), q.y - at.y ) / s; if ( abs( gP.x ) > 0.75 || abs( gP.y ) > 0.95 ) return;
        gPx = fwidth( q.y ) / s; gLine = 9.0;
        float st = uStep * 0.5 + F.w * 0.5, f = smoothstep( 0.0, 0.5, fract( st ) ), n = floor( st ), up = sin( fract( st ) * PI ), sway = ( mod( n, 2.0 ) < 0.5 ? 1.0 : -1.0 ) * ( f * 2.0 - 1.0 );
        vec4 a = mix( pose( n - 1.0, F.w ), pose( n, F.w ), f );
        vec2 hip = vec2( sway * 0.055, -0.13 - 0.03 * up ), chest = hip + vec2( -sway * 0.05, 0.29 ), head = chest + vec2( -sway * 0.045, 0.20 );
        vec2 f1 = vec2( -0.15 - 0.12 * a.w, -0.62 + 0.10 * up * step( 0.5, a.x ) ), f2 = vec2( 0.15 + 0.14 * a.x, -0.62 + 0.14 * up * step( 0.5, a.w ) ), k1 = mix( hip, f1, 0.5 ) + vec2( -0.08, 0.05 ), k2 = mix( hip, f2, 0.5 ) + vec2( 0.09, 0.05 );
        float t1 = mix( -0.7, 2.5, a.y ), t2 = mix( -0.7, 2.5, a.z ); vec2 s1 = chest + vec2( -0.12, 0.03 ), s2 = chest + vec2( 0.12, 0.03 );
        vec2 e1 = s1 + vec2( -cos( t1 - 0.8 ), sin( t1 - 0.8 ) ) * 0.18, e2 = s2 + vec2( cos( t2 - 0.8 ), sin( t2 - 0.8 ) ) * 0.18, h1 = e1 + vec2( -cos( t1 + 0.5 ), sin( t1 + 0.5 ) ) * 0.18, h2 = e2 + vec2( cos( t2 + 0.5 ), sin( t2 + 0.5 ) ) * 0.18;
        bone( head, chest ); bone( s1, s2 ); bone( s1, hip ); bone( s2, hip ); bone( s1, e1 ); bone( e1, h1 ); bone( s2, e2 ); bone( e2, h2 ); bone( hip, k1 ); bone( k1, f1 ); bone( hip, k2 ); bone( k2, f2 );
        float w = max( 0.0045, gPx * 0.8 ); gC += uLightsColor * ( exp( -gLine * gLine / ( w * w ) ) * 0.55 * min( 1.0, 0.0045 / w * 1.6 ) + exp( -gLine * 26.0 ) * 0.06 );
        star( head, 0.030 ); star( h1, 0.020 ); star( h2, 0.020 ); star( e1, 0.012 ); star( e2, 0.012 ); star( s1, 0.011 ); star( s2, 0.011 ); star( hip, 0.017 ); star( k1, 0.012 ); star( k2, 0.012 ); star( f1, 0.018 ); star( f2, 0.018 );
      }
      void main() {
        vec3 d = normalize( vDir ); float lo = smoothstep( 0.25, 0.9, uLightsOut ), el = asin( clamp( d.y, -1.0, 1.0 ) ), az = atan( d.x, -d.z ), air = smoothstep( -0.01, 0.16, d.y ); vec3 col = vec3( 0.0 );
        // Stars, sized in pixels so that none of them flickers.
        vec2 s = d.xz / ( 1.0 + max( d.y, 0.0 ) ); float px = max( length( dFdx( s ) ), length( dFdy( s ) ) );
        for ( int i = 0; i < 2 * K_ONE; i++ ) {
          float k = i == 0 ? 34.0 : 78.0; vec2 q = s * k + float( i ) * 17.0, id = floor( q ), u = q - id - 0.5 - ( kHash2( id + 3.0 ) - 0.5 ) * 0.7; float h = kHash( id ), r = max( px * k * 0.75, i == 0 ? 0.020 + 0.05 * h * h * h : 0.02 );
          float tw = 0.6 + 0.4 * sin( uTime * ( 1.5 + 4.0 * h ) + h * 80.0 ); col += mix( vec3( 0.72, 0.80, 1.0 ), vec3( 1.0, 0.86, 0.66 ), kHash( id + 9.0 ) ) * exp( -dot( u, u ) / ( r * r ) ) * step( 0.35, h ) * tw * ( i == 0 ? 0.35 + 1.5 * h * h : 0.35 );
        }
        // The milky way stands up from the right.
        float band = dot( d, normalize( vec3( 0.74, -0.36, 0.57 ) ) ), dust = kFbm( s * 5.0 + 3.0 ); col += ( vec3( 0.075, 0.06, 0.13 ) + uLightsColor * 0.05 ) * exp( -band * band * 16.0 ) * smoothstep( 0.25, 0.75, dust ) * 1.6; col *= air;
        // Meteors fall away from one point, high on the left.
        vec2 q = vec2( az, el ); float pxA = fwidth( el );
        for ( int i = 0; i < 9 * K_ONE; i++ ) {
          float fi = float( i ), per = 1.3 + 2.2 * kHash( fi * 3.1 + 1.0 ), t = uTime / per + fi * 0.37, n = floor( t ), f = fract( t ); vec3 h = kHash3( vec2( n, fi * 7.0 + 2.0 ) );
          vec2 a = vec2( mix( -1.5, 1.6, h.x ), mix( 0.20, 0.95, h.y * h.y ) ), v = normalize( a - vec2( -0.55, 1.75 ) ), e = a + v * f * 0.62; float L = 0.10 + 0.26 * h.z, len = L * min( f * 5.0, 1.0 );
          vec2 u = q - ( e - v * len ); float k = clamp( dot( u, v ) / len, 0.0, 1.0 ), dist = length( u - v * len * k ), w = max( 0.0009 + 0.0022 * k, pxA * 0.8 );
          col += mix( uLightsColor, vec3( 1.0 ), k * k * k ) * exp( -dist * dist / ( w * w ) ) * k * k * sin( f * PI ) * 2.4 * smoothstep( 0.0, 0.06, q.y );
        }
        gC = vec3( 0.0 ); float on = smoothstep( 0.45, 1.0, uLightsOut ); for ( int i = 0; i < ${skyLights.length} * K_ONE; i++ ) dancer( uFig[ i ], q, on );
        col += gC * on;
        // Last light: a burning line where the sun went, thinning out to both sides.
        float sun = 0.35 + 0.65 * exp( -pow( abs( az - 0.42 ) * 1.25, 2.0 ) ); col += ( vec3( 1.0, 0.24, 0.04 ) * exp( -max( el, 0.0 ) * 11.0 ) * 1.1 + vec3( 0.36, 0.04, 0.12 ) * exp( -max( el, 0.0 ) * 4.5 ) * 0.22 ) * sun;
        gl_FragColor = vec4( col * lo, 1.0 );
      }`
  }));
  nightSky.name = "night sky";
  nightSky.renderOrder = -1;
  nightSky.frustumCulled = false;
  nightSky.visible = false;
  court.add(nightSky, {
    reflect: false
  });
  court.onFrame(value => {
    nightSky.visible = value.lightsOut > .2;
  });
}
const oasisInk = "#23163a";
const oasisCream = "#f0dcb4";
const oasisTeal = "#1f938d";
const oasisRed = "#d9502f";
const oasisGold = "#e0a030";
const oasisChrome = "#c9c4c0";
const oasisPosition = [-22.2, 0, 13.6];
const oasisSignPosition = [29.5, 0, 15.6];
const oasisCrowd = [{
  kind: "seat",
  a: [oasisPosition[0] - 1.75, .4, oasisPosition[2] + .75],
  b: [oasisPosition[0] - 1.75, .4, oasisPosition[2] - .75],
  spacing: .75,
  fill: 1,
  detail: 2
}, {
  kind: "seat",
  a: [oasisPosition[0] + .75, .4, oasisPosition[2] + 1.75],
  b: [oasisPosition[0] - .75, .4, oasisPosition[2] + 1.75],
  spacing: .75,
  fill: 1,
  detail: 2
}, {
  kind: "stand",
  a: [oasisPosition[0] - .9, 0, oasisPosition[2] - 2],
  b: [oasisPosition[0] + 1.3, 0, oasisPosition[2] - 2],
  spacing: 1.1,
  fill: 1,
  detail: 2
}, {
  kind: "stand",
  a: [oasisSignPosition[0] - 2.6, 0, oasisSignPosition[2] - .6],
  b: [oasisSignPosition[0] - 2.6, 0, oasisSignPosition[2] - 2.6],
  spacing: 1,
  fill: 1,
  detail: 2
}];
function addOasisSign(court, lights) {
  const value = court.std("satin");
  const value2 = court.std("metal");
  const value3 = court.std("matte");
  court.b.group({
    at: oasisSignPosition,
    ry: -Math.PI / 2
  }, () => {
    value3.box(6.4, .18, 1.5, {
      at: [0, .09, 0],
      color: "#a58a78",
      bevel: .04
    });
    for (let index = 0; index < 9; index++) {
      value.box(.34, .12, .02, {
        at: [-2.8 + index * .7, .1, .755],
        color: index % 2 ? oasisRed : oasisCream
      });
    }
    const items = [[-4.1, 4.32], [-.3, 3.42], [.3, 3.42], [4.1, 4.62], [4.1, 4.76], [.2, 3.76], [-.2, 3.76], [-4.1, 4.46]];
    value.prism(items, 4.8, {
      color: oasisCream,
      bevel: .03,
      seg: 2.4
    });
    for (const item of [2.43, -2.43]) {
      court.std("glow").tube([[-4.1, 4.39, item], [-.25, 3.59, item], [.25, 3.59, item], [4.1, 4.69, item]], .032, {
        color: scaleColor("#ff6a3c", 2.1),
        sides: 5,
        seg: 9
      });
    }
    for (const item2 of [-1, 1]) {
      value2.pipe([item2 * .18, .15, 0], [item2 * 1.25, 3.72, 0], .085, {
        color: oasisCream,
        sides: 9
      });
      court.std("glow").box(1.5, .03, .34, {
        at: [item2 * 2.1, item2 < 0 ? 3.8 : 3.94, 0],
        rot: [0, 0, item2 < 0 ? -.23 : .305],
        color: scaleColor("#ffe0b0", 1.5),
        survives: .02
      });
      addFixture(court, [item2 * 2.1, 3.7, 0], {
        color: "#ffd29a",
        power: 26,
        range: 9,
        halo: 1.1,
        haloK: .4,
        beam: 0
      });
      const value4 = item2 * 1.95;
      const color = item2 < 0 ? oasisTeal : oasisRed;
      value.box(.62, 1.12, .44, {
        at: [value4, .76, 0],
        color,
        bevel: .05
      });
      const value5 = Array.from({
        length: 13
      }, (first, second) => {
        const value6 = second / 12 * Math.PI;
        return [value4 + Math.cos(value6) * .31, 1.44 + Math.sin(value6) * .31];
      });
      value.prism([[value4 - .31, 1.3], [value4 + .31, 1.3], ...value5], .38, {
        color,
        top: oasisCream,
        bevel: .03
      });
      addSign(court, {
        at: [value4, 1.42, .2],
        size: [.4, .4],
        kind: "light",
        intensity: .9,
        ppm: 170,
        survives: .03,
        draw: (drawing, y, z) => {
          drawing.fillStyle = oasisCream;
          drawing.fillRect(0, 0, y, z);
          drawing.strokeStyle = oasisInk;
          drawing.lineWidth = 3;
          drawing.beginPath();
          drawing.arc(y / 2, z / 2, y * .4, 0, 7);
          drawing.stroke();
          for (let index2 = 0; index2 < 12; index2++) {
            const value6 = index2 * .5236;
            drawing.beginPath();
            drawing.moveTo(y / 2 + Math.cos(value6) * y * .32, z / 2 + Math.sin(value6) * y * .32);
            drawing.lineTo(y / 2 + Math.cos(value6) * y * .38, z / 2 + Math.sin(value6) * y * .38);
            drawing.stroke();
          }
          drawing.strokeStyle = "#c23a28";
          drawing.lineWidth = 5;
          drawing.beginPath();
          drawing.moveTo(y / 2, z / 2);
          drawing.lineTo(y * .72, z * .3);
          drawing.stroke();
        }
      });
      value.box(.4, .34, .02, {
        at: [value4, .86, .225],
        color: oasisCream,
        bevel: .01
      });
      court.std("glow").sphere(.21, {
        at: [value4, 1.98, 0],
        color: scaleColor("#fff0d0", 1.25),
        sides: 12,
        survives: .8,
        team: 1
      });
      addHalo(court, [value4, 1.98, .1], .95, "#ffdca0", .5, {
        survives: .7,
        team: 1
      });
      value3.tube(smoothPath([[value4 + .31, 1.22, 0], [value4 + .56, 1.05, .12], [value4 + .6, .55, .24], [value4 + .42, .42, .26], [value4 + .34, .9, .2]], 14), .022, {
        color: "#1a1520",
        sides: 5
      });
    }
    value.prism([[-2, .42], [1.9, .52], [2.1, -.4], [-1.85, -.5]], .14, {
      at: [0, 4.78, 1.9],
      color: oasisInk,
      top: oasisTeal,
      bevel: .03
    });
    for (const item3 of [-1.2, 1.2]) {
      value2.pipe([item3, 3.8, 1.8], [item3, 4.6, 1.8], .045, {
        color: "#3a2c48",
        sides: 6
      });
    }
    addNeon(court, {
      at: [.3, 4.78, 2.04],
      text: "OASIS",
      size: .56,
      tube: .026,
      color: "#4ff0dc",
      intensity: 2.4,
      light: .5,
      tracking: .16
    });
    addNeon(court, {
      at: [-1.42, 5.06, 2.04],
      origin: [.05, -.6],
      size: .78,
      tube: .024,
      color: "#ffb04a",
      intensity: 2.3,
      light: .2,
      paths: ["M0 0Q0.16 -0.5 0.05 -1.05", "M0.05 -1.05Q-0.24 -1.4 -0.56 -1.0", "M0.05 -1.05Q0.36 -1.4 0.66 -1.0", "M0.05 -1.05Q-0.12 -1.56 -0.4 -1.5", "M0.05 -1.05Q0.24 -1.56 0.5 -1.5"]
    });
    carBody(court, {
      at: [.3, 0, 2],
      ry: Math.PI,
      kind: "comet",
      color: "#3f7f98",
      accent: oasisCream,
      grille: "bars",
      lights: true,
      far: true
    }, lights, .5);
    addTires(court, {
      at: [-3.7, 0, -.5],
      n: 4
    });
    value.box(1.3, .92, .72, {
      at: [3.75, .5, -.6],
      color: "#d8e6e4",
      bevel: .05
    });
    addSign(court, {
      at: [3.75, .52, -.23],
      size: [1.1, .6],
      kind: "light",
      intensity: .75,
      ppm: 90,
      survives: .03,
      draw: (drawing, y, z) => {
        drawing.fillStyle = "#bfeef2";
        drawing.fillRect(0, 0, y, z);
        environmentPaintText(drawing, "ICE", y / 2, z / 2, y * .7, z * .72, {
          color: "#1c6f8a",
          width: "expanded"
        });
      }
    });
  });
}
function addOasisTower(court) {
  const value = court.std("matte");
  const value2 = court.std("satin");
  const value3 = court.std("metal");
  court.b.group({
    at: oasisPosition
  }, () => {
    for (let index = 0; index < 9; index++) {
      const ry = index / 9 * 6.2832;
      addBoulder(court, {
        at: [Math.cos(ry) * .62, -.03, Math.sin(ry) * .62],
        ry,
        size: [.3, .24, .26],
        color: index % 2 ? "#7a5a52" : "#8f6c5e",
        seed: index + 60
      });
    }
    for (let index2 = 0; index2 < 5; index2++) {
      const value4 = index2 * 1.257 + .4;
      value.pipe([Math.cos(value4) * .46, .05, Math.sin(value4) * .46], [Math.cos(value4) * .05, .42, Math.sin(value4) * .05], .05, {
        color: "#3a2622",
        sides: 6
      });
    }
    court.std("glow").sphere(.3, {
      at: [0, .08, 0],
      scale: [1, .4, 1],
      color: scaleColor("#ff5a1a", 2.2),
      sides: 10,
      fx: "twinkle",
      survives: 1
    });
    addSparks(court, {
      at: [0, .16, 0],
      count: 26,
      size: [.3, .06],
      velocity: [.05, 1.5, 0]
    });
    addFireGlow(court, [0, .7, 0], 40);
    addSmoke(court, {
      at: [0, 1.5, 0],
      count: 8,
      velocity: [.4, 1.1, -.1],
      size: [.25, 1.7],
      life: 7,
      alpha: .13
    });
    for (const [item5, item6, item7] of [[-1.75, 0, Math.PI / 2], [0, 1.75, 0]]) {
      value.cyl(.2, .18, 1.9, {
        at: [item5 - Math.cos(item7) * .95, .2, item6 + Math.sin(item7) * .95],
        rot: [0, item7, -Math.PI / 2],
        color: "#6a4638",
        top: "#b98a62",
        sides: 9
      });
    }
    court.b.group({
      at: [-4.6, 0, -1.2],
      ry: .95
    }, () => {
      for (const item8 of [-1, 1]) {
        for (let index3 = 0; index3 < 6; index3++) {
          const value5 = -1.5 + index3 / 6 * 2 * 1.5;
          const value6 = value5 + 1.5 / 3;
          const items = [[item8 * 1.35, 0, item8 > 0 ? value6 : value5], [item8 * 1.35, 0, item8 > 0 ? value5 : value6], [0, 1.95, item8 > 0 ? value5 : value6], [0, 1.95, item8 > 0 ? value6 : value5]];
          value2.patch(...items, {
            color: index3 % 2 ? "#f2d3a0" : "#e07a48",
            nu: 1,
            nv: 3
          });
        }
      }
      court.std("glow").patch([-1.35 * .86, .02, 1.5 - .03], [1.35 * .86, .02, 1.5 - .03], [0, 1.95 * .93, 1.5 - .03], [0, 1.95 * .93, 1.5 - .03], {
        color: scaleColor("#ffb05a", .75),
        nu: 2,
        nv: 2,
        survives: .03
      });
      for (const item9 of [-1, 1]) {
        value2.patch([item9 > 0 ? .42 : -1.35, 0, 1.5 + .01], [item9 > 0 ? 1.35 : -.42, 0, 1.5 + .01], [0, 1.95, 1.5 + .01], [0, 1.95, 1.5 + .01], {
          color: "#e8b27c",
          nu: 1,
          nv: 3
        });
      }
      value3.pipe([0, 1.95 - .05, -1.5 - .1], [0, 1.95 - .05, 1.5 + .14], .03, {
        color: "#5a3a34",
        sides: 5
      });
      for (const [item10, item11] of [[-2.1, 1.5 + .4], [2.1, 1.5 + .4]]) {
        value3.pipe([0, 1.95 - .05, 1.5 + .1], [item10, 0, item11], .008, {
          color: "#d8ccc0",
          sides: 3
        });
      }
      addHalo(court, [0, .8, 1.5 + .25], 1.6, "#ffb05a", .4);
      court.lamps.push({
        at: court.b.world([0, .8, 1.5 + .5]),
        color: "#ffb05a",
        power: 14,
        range: 7
      });
    });
    court.b.group({
      at: [2.9, 0, -2.1],
      ry: -.5
    }, () => {
      for (let index3 = 0; index3 < 3; index3++) {
        const value5 = index3 * 2.094;
        value3.pipe([Math.sin(value5) * .42, 0, Math.cos(value5) * .42], [0, 1.15, 0], .02, {
          color: oasisGold,
          sides: 5
        });
      }
      value2.cyl(.085, .1, 1.05, {
        at: [0, .93, -.32],
        rot: [.95, 0, 0],
        color: oasisCream,
        sides: 12
      });
      value3.cyl(.108, .108, .1, {
        at: [0, 1.5, .48],
        rot: [.95, 0, 0],
        color: oasisChrome,
        sides: 12
      });
    });
  });
  for (const [item, item2, item3, item4] of [[-28.5, 18.5, 4.4, 3], [-26.5, 7.6, 3.2, 2], [36.5, 9.5, 4.8, 3]]) {
    addDesertPlant(court, [item, 0, item2], item3, item4, Math.round(Math.abs(item)), 8);
  }
}
function addOasis(court, lights) {
  addOasisSign(court, lights);
  addOasisTower(court);
}
const filmInk = "#1b1033";
const filmShadow = "#0f5a63";
const filmTeal = "#22c3b8";
const filmCream = "#ffe6bd";
const filmOrange = "#ff5f33";
const filmGold = "#ffb12e";
const filmRose = "#e23f68";
const filmPurple = "#54307e";
const filmCards = ["SMASH HIT!", "CUT!", "WIPEOUT!", "PLOT TWIST", "THE END", "LAST REEL", "SENSATIONAL", "STAR TURN"];
const digitCount = 10;
const filmColor = color => {
  const color2 = newColor(color);
  return `vec3( ${color2.r.toFixed(4)}, ${color2.g.toFixed(4)}, ${color2.b.toFixed(4)} )`;
};
const filmPreludeGLSL = `
  precision highp float;
  varying vec2 vQ;
  uniform float uTime, uStep, uT, uIris, uCue, uBurn, uCardT, uClock, uLevel, uSpan; uniform int uCard, uBig;
  uniform vec4 uDigit, uPop; uniform vec2 uSec; uniform vec3 uColA, uColB, uCardCol, uLightsColor, uAir; uniform float uLightsOut;
  uniform sampler2D tDigits, tNames, tCards;
  #define K_LATTICE
  ${latticeNoiseGLSL}
  const float TAU = 6.28318531, PI = 3.14159265;
  const vec3 INK = ${filmColor(filmInk)}, TEAL = ${filmColor(filmShadow)}, TURQ = ${filmColor(filmTeal)}, CREAM = ${filmColor(filmCream)}, CORAL = ${filmColor(filmOrange)}, MUST = ${filmColor(filmGold)}, ROSE = ${filmColor(filmRose)}, VIOLET = ${filmColor(filmPurple)};
  // gLine is a second picture that is drawn along with the first: the outline of every piece of paper, hidden where
  // another one lies on top of it. LIGHTS OUT shows that one.
  float gA, gK = 1.0, gLine = 0.0; vec2 gX, gY;
  float cov( float d ) { return clamp( 0.5 - d / gA, 0.0, 1.0 ); }
  void line( float d ) { gLine = max( gLine, clamp( 1.5 - abs( d ) / gA, 0.0, 1.0 ) ); }
  /** Edge of something soft: v runs from 0 to 1 across it. */
  void rim( float v ) { gLine = max( gLine * ( 1.0 - v * 0.5 ), 1.0 - abs( 2.0 * v - 1.0 ) ); }
  void put( inout vec3 c, vec3 k, float d ) { float v = cov( d ); c = mix( c, k, v ); gLine *= 1.0 - v; line( d ); }
  float seg( vec2 p, vec2 a, vec2 b ) { vec2 u = p - a, v = b - a; return length( u - v * clamp( dot( u, v ) / dot( v, v ), 0.0, 1.0 ) ); }
  float rect( vec2 p, vec2 b ) { vec2 d = abs( p ) - b; return length( max( d, 0.0 ) ) + min( max( d.x, d.y ), 0.0 ); }
  mat2 rot( float a ) { float c = cos( a ), s = sin( a ); return mat2( c, -s, s, c ); }
  /** Stripes with soft edges, half on, half off. w = width of a pixel in x. */
  float bars( float x, float w ) { return clamp( ( abs( fract( x ) - 0.5 ) * 2.0 - 0.5 ) / max( w * 2.0, 1e-4 ) + 0.5, 0.0, 1.0 ); }
  vec3 paper( float i ) { i = mod( i, 5.0 ); return i < 0.5 ? CREAM : i < 1.5 ? TURQ : i < 2.5 ? CORAL : i < 3.5 ? MUST : ROSE; }
  float digit( vec2 p, float n ) {
    if ( n < 0.0 || abs( p.x ) > 0.5 || abs( p.y ) > 0.5 ) return 0.0;
    return textureGrad( tDigits, vec2( ( n + p.x + 0.5 ) / ${digitCount.toFixed(1)}, p.y + 0.5 ), gX * 0.2 * gK, gY * 1.4 * gK ).r;
  }`;
const filmLeaderGLSL = `
  vec3 leader( vec2 q, float t, float n0 ) {
    float n = floor( t ), f = fract( t ), a = atan( q.x, q.y ), r = length( q ); a += a < 0.0 ? TAU : 0.0;
    vec3 c = mix( paper( n + 1.0 ), paper( n ), clamp( 0.5 + ( a - f * TAU ) * r / gA, 0.0, 1.0 ) ); gLine = 0.0;
    vec2 s = vec2( abs( q.x ) - 3.55, q.y ); float R = length( s );
    if ( R < 1.12 ) { float k = floor( R / 0.16 ), e = R - ( k + 1.0 ) * 0.16; vec3 in0 = mod( k, 2.0 ) < 0.5 ? INK : paper( n + 3.0 ), out0 = k > 5.5 ? c : mod( k, 2.0 ) < 0.5 ? paper( n + 3.0 ) : INK; c = mix( out0, in0, cov( e ) ); line( e ); }
    float ln = min( abs( q.x ), abs( q.y ) ) - 0.0055; put( c, INK, ln );
    put( c, INK, abs( r - 0.86 ) - 0.011 ); put( c, INK, abs( r - 0.74 ) - 0.011 );
    put( c, INK, max( seg( q, vec2( 0.0 ), vec2( sin( f * TAU ), cos( f * TAU ) ) * 3.0 ) - 0.012, -r + 0.02 ) );
    vec2 p = q / vec2( 0.74, 1.12 );
    c = mix( c, CORAL * 0.8, digit( p - vec2( 0.05, -0.035 ), n0 - n ) * step( 0.5, mod( n, 5.0 ) ) );
    float dg = digit( p, n0 - n ); rim( dg ); return mix( c, INK, dg );
  }`;
const filmButtesGLSL = `
  float butte( float x, float s ) { float i = floor( x ), h = kHash( i * 1.7 + s ), w = 0.16 + 0.26 * kHash( i * 3.1 + s + 4.0 ), d = abs( x - i - 0.5 ) - w; return h * clamp( 1.0 - d * 7.0, 0.0, 1.0 ) * step( 0.25, h ) + 0.12 * clamp( 1.0 - d * 1.6, 0.0, 1.0 ); }
  vec3 comets( vec2 q, float t ) {
    // The sky is six sheets of paper with a wavy cut.
    float y = ( q.y + 0.75 + 0.05 * sin( q.x * 1.7 + 0.6 ) ) * 3.4, b = clamp( floor( y ), 0.0, 5.0 ); vec3 lo = mix( mix( CORAL, ROSE, min( b, 1.0 ) ), mix( VIOLET, INK, clamp( ( b - 2.0 ) / 3.0, 0.0, 1.0 ) ), step( 1.5, b ) );
    vec3 c = lo * ( 1.0 - 0.16 * smoothstep( 0.35, 0.0, fract( y ) ) * step( 0.5, b ) ); gLine = 0.0; if ( y < 5.5 ) line( ( fract( y + 0.5 ) - 0.5 ) / 3.4 );
    // Four-pointed stars.
    vec2 g = q * 3.1 + vec2( t * 0.05, 0.0 ), id = floor( g ), u = g - id - 0.5 - ( kHash2( id ) - 0.5 ) * 0.6; float h = kHash( id + 7.0 );
    if ( h > 0.62 && q.y > -0.1 ) { float k = ( 0.10 + 0.10 * h ) * ( 0.7 + 0.3 * sin( t * 3.0 + h * 60.0 ) ); u = abs( u ); put( c, CREAM, ( sqrt( u.x ) + sqrt( u.y ) - sqrt( k ) ) * 0.09 ); }
    float m = length( q - vec2( 1.18, 0.08 ) ); put( c, ROSE, m - 0.80 ); put( c, CORAL, m - 0.66 ); put( c, MUST, m - 0.52 ); put( c, CREAM, m - 0.38 );
    const vec2 dir = vec2( -0.909, -0.416 ), nrm = vec2( 0.416, -0.909 );
    for ( int i = 0; i < 6 * K_ONE; i++ ) {
      float fi = float( i ), sp = 0.16 + 0.10 * kHash( fi * 3.7 + 1.0 ), ph = fract( t * sp + fi * 0.37 ), R = 0.075 + 0.06 * kHash( fi + 9.0 ), L = 1.4 + 1.3 * kHash( fi + 5.0 );
      vec2 p = q - vec2( 3.1 + fi * 0.12, 0.75 + fi * 0.16 ) - dir * ph * 7.6; float a = -dot( p, dir ), v = dot( p, nrm ), w = R * ( 1.0 - 0.75 * a / L ), d = max( abs( v ) - w, max( -a, a - L - v * 2.0 ) );
      if ( d < gA ) { vec3 k = v > w * 0.34 ? MUST : v < -w * 0.34 ? CORAL : CREAM; c = mix( c, k, cov( d ) ); }
      put( c, INK, length( p ) - R * 1.9 ); put( c, CREAM, length( p ) - R * 1.5 ); put( c, CORAL, length( p ) - R * 0.85 );
    }
    put( c, TEAL, ( q.y + 0.52 - 0.46 * butte( q.x * 1.25 + t * 0.06, 3.0 ) ) * 0.35 );
    put( c, INK, ( q.y + 0.66 - 0.34 * butte( q.x * 1.9 + t * 0.14 + 5.0, 11.0 ) ) * 0.35 );
    return c;
  }`;
const filmActorsGLSL = `
  vec4 pose( float k, float s ) { return vec4( kHash( k * 1.31 + s ), kHash( k * 2.17 + s + 3.0 ), kHash( k * 3.73 + s + 6.0 ), kHash( k * 4.91 + s + 9.0 ) ); }
  vec3 dancers( vec2 q, float st ) {
    const float W = 0.96; float id = floor( q.x / W + 0.5 ), bar = floor( st * 0.25 ), odd = mod( id + 10.0, 2.0 ); vec2 p = vec2( q.x - id * W, q.y - 0.10 );
    vec3 c = paper( id + bar + 10.0 ), k2 = paper( id + bar + 12.0 );
    gLine = 0.0; line( abs( p.x ) - W * 0.5 ); put( c, k2, length( p - vec2( 0.0, 0.02 ) ) - 0.45 );
    float f = smoothstep( 0.0, 0.45, fract( st ) ), n = floor( st ), up = sin( fract( st ) * PI );
    vec4 a = mix( pose( n - 1.0, id ), pose( n, id ), f ); p.x *= odd > 0.5 ? -1.0 : 1.0;
    float sway = ( mod( n, 2.0 ) < 0.5 ? 1.0 : -1.0 ) * ( f * 2.0 - 1.0 );
    vec2 hip = vec2( sway * 0.055, -0.13 - 0.03 * up ), chest = hip + vec2( -sway * 0.05, 0.27 ), head = chest + vec2( -sway * 0.045, 0.20 + 0.01 * up );
    vec2 ft1 = vec2( -0.15 - 0.10 * a.w, -0.62 + 0.10 * up * step( 0.5, a.x ) ), ft2 = vec2( 0.15 + 0.12 * a.x, -0.62 + 0.14 * up * step( 0.5, a.w ) );
    vec2 kn1 = mix( hip, ft1, 0.5 ) + vec2( -0.07, 0.05 ), kn2 = mix( hip, ft2, 0.5 ) + vec2( 0.08, 0.05 );
    float th1 = mix( -0.7, 2.5, a.y ), th2 = mix( -0.7, 2.5, a.z );
    vec2 sh1 = chest + vec2( -0.11, 0.05 ), sh2 = chest + vec2( 0.11, 0.05 ), el1 = sh1 + vec2( -cos( th1 - 0.8 ), sin( th1 - 0.8 ) ) * 0.17, el2 = sh2 + vec2( cos( th2 - 0.8 ), sin( th2 - 0.8 ) ) * 0.17;
    vec2 ha1 = el1 + vec2( -cos( th1 + 0.5 ), sin( th1 + 0.5 ) ) * 0.17, ha2 = el2 + vec2( cos( th2 + 0.5 ), sin( th2 + 0.5 ) ) * 0.17;
    float legs = min( min( seg( p, hip + vec2( -0.04, 0.0 ), kn1 ), seg( p, kn1, ft1 ) ), min( seg( p, hip + vec2( 0.04, 0.0 ), kn2 ), seg( p, kn2, ft2 ) ) ) - 0.036;
    legs = min( legs, min( seg( p, ft1, ft1 + vec2( -0.075, -0.012 ) ), seg( p, ft2, ft2 + vec2( 0.075, -0.012 ) ) ) - 0.028 );
    put( c, INK, legs );
    // Half of them wear a skirt that swings a beat behind.
    if ( odd > 0.5 ) { vec2 s = rot( sway * 0.35 ) * ( p - hip - vec2( 0.0, 0.05 ) ); put( c, CREAM, max( length( s ) - 0.27, s.y ) ); put( c, INK, max( abs( length( s ) - 0.20 ) - 0.012, s.y ) ); }
    vec2 tq = p - mix( hip, chest, 0.5 ); tq.x += sway * 0.18 * tq.y; float wst = mix( 0.065, 0.155, clamp( tq.y / 0.27 + 0.5, 0.0, 1.0 ) );
    put( c, INK, max( abs( tq.x ) - wst, abs( tq.y ) - 0.165 ) * 0.8 );
    float arms = min( min( seg( p, sh1, el1 ), seg( p, el1, ha1 ) ), min( seg( p, sh2, el2 ), seg( p, el2, ha2 ) ) ) - 0.029; put( c, INK, arms );
    put( c, CREAM, min( length( p - ha1 ), length( p - ha2 ) ) - 0.040 );
    put( c, INK, length( p - head ) - 0.098 ); put( c, k2 * 0.9, length( p - head - vec2( 0.028, 0.012 ) ) - 0.030 );
    // Stage: a keyboard that lights the note being played.
    float key = floor( q.x / 0.24 ), lit = step( abs( mod( key + 40.0, 8.0 ) - mod( n * 3.0, 8.0 ) ), 0.5 );
    vec3 st0 = mix( mod( key, 2.0 ) < 0.5 ? CREAM : INK, MUST, lit * ( 1.0 - f * 0.5 ) ); put( c, st0, q.y + 0.60 );
    return c;
  }`;
const filmSunsGLSL = `
  vec3 suns( vec2 q, float t, float st ) {
    float k = t * 0.42, beat = exp( -fract( st ) * 4.0 ) * 0.05; vec2 a = vec2( cos( k ) * 1.22, 0.14 + 0.10 * sin( k * 2.0 ) ), b = vec2( -a.x, 0.14 - 0.10 * sin( k * 2.0 ) ), u = q - a, v = q - b;
    float ra = length( u ), rb = length( v ), A = cov( ra - 0.76 - beat ), B = cov( rb - 0.76 - beat );
    float ray = bars( atan( u.y, u.x ) / TAU * 18.0 + t * 0.12, gA * 18.0 / TAU / max( ra, 0.1 ) ), rby = bars( atan( v.y, v.x ) / TAU * 18.0 - t * 0.12, gA * 18.0 / TAU / max( rb, 0.1 ) );
    float half0 = clamp( 0.5 + ( q.x - ( a.x + b.x ) * 0.5 ) / gA * ( a.x > 0.0 ? 1.0 : -1.0 ), 0.0, 1.0 );
    vec3 c = mix( mix( INK, VIOLET, rby ), mix( CORAL, MUST, ray ), half0 );
    float ka = bars( ra * 5.0 - t * 0.35, gA * 5.0 ), kb = bars( rb * 5.0 + t * 0.35, gA * 5.0 );
    gLine = ( 1.0 - abs( 2.0 * mix( rby, ray, half0 ) - 1.0 ) ) * 0.5; gLine = mix( gLine, 1.0 - abs( 2.0 * ka - 1.0 ), A ); gLine = mix( gLine, 1.0 - abs( 2.0 * kb - 1.0 ), B );
    c = mix( c, mix( CREAM, ROSE, ka ), A ); c = mix( c, mix( TEAL, TURQ, kb ), B ); c = mix( c, mix( INK, CREAM, abs( ka - kb ) ), A * B );
    put( c, INK, abs( ra - 0.76 - beat ) - 0.012 ); put( c, INK, abs( rb - 0.76 - beat ) - 0.012 );
    return c;
  }`;
const filmStepsGLSL = `
  float stair( float i ) { return -0.52 + 0.15 * floor( kHash( i * 2.3 + 0.7 ) * 4.0 ); }
  vec3 bounce( vec2 q, float t, float st ) {
    const float S = 0.62; float n = floor( st ), f = st - n, X = q.x + 0.55 + st * S, i = floor( X / S + 0.5 ), big = step( 2.5, mod( n, 4.0 ) );
    float R0 = length( q - vec2( 0.55, 0.1 ) ); vec3 c = mix( TURQ, mix( TURQ, TEAL, 0.42 ), bars( atan( q.y - 0.1, q.x - 0.55 ) / TAU * 20.0 + t * 0.05, gA * 20.0 / TAU / max( R0, 0.1 ) ) ); gLine = 0.0;
    put( c, MUST, R0 - 0.70 ); put( c, CREAM, R0 - 0.52 );
    // Far stairs, slower.
    float X2 = q.x + st * S * 0.4, i2 = floor( X2 / 0.4 ); put( c, TEAL, ( q.y - ( -0.36 + 0.42 * kHash( i2 * 1.9 + 20.0 ) ) ) );
    float d = X - i * S, press = i == n ? 0.05 * exp( -f * 7.0 ) : 0.0, top = stair( i ) - press; vec3 k = mod( i, 3.0 ) < 0.5 ? CORAL : mod( i, 3.0 ) < 1.5 ? INK : ROSE;
    put( c, k, q.y - top ); put( c, CREAM, max( abs( q.y - top + 0.02 ) - 0.02, 0.0 ) + ( q.y > top ? 1.0 : 0.0 ) );
    put( c, INK, max( abs( abs( d ) - S * 0.5 ) - 0.006, q.y - max( top, -2.0 ) ) );
    float y0 = stair( n ), y1 = stair( n + 1.0 ), hgt = ( 0.48 + 0.17 * big ) * 4.0 * f * ( 1.0 - f ), sq = 1.0 - 0.34 * exp( -f * 16.0 ) - 0.30 * exp( -( 1.0 - f ) * 22.0 );
    vec2 b = vec2( -0.55, mix( y0, y1, f ) + 0.17 * sq + hgt ), p = ( q - b ) / vec2( 1.0 / sq, sq );
    // Ring burst where it landed.
    float br = f * 0.7; put( c, CREAM, max( abs( length( ( q - vec2( -0.55 - f * S, y0 ) ) * vec2( 1.0, 1.6 ) ) - br ) - 0.030 * ( 1.0 - f ), y0 - q.y ) + ( f > 0.75 ? 1.0 : 0.0 ) );
    vec2 h = q - vec2( -0.55 + ( 0.5 - f ) * S, mix( y0, y1, 0.5 ) + 0.53 ), he = vec2( h.x, h.y * 3.4 ); float ring = abs( length( he ) - 0.25 ) - 0.034;
    if ( big > 0.5 && h.y > 0.0 ) put( c, INK, ring * 0.6 );
    put( c, INK, length( p ) - 0.185 ); put( c, CORAL, length( p ) - 0.165 );
    if ( length( p ) < 0.17 ) { vec2 s = rot( st * 1.5 ) * p; float g = min( min( abs( s.x ), abs( s.y ) ), min( abs( length( s - vec2( 0.19, 0.0 ) ) - 0.135 ), abs( length( s + vec2( 0.19, 0.0 ) ) - 0.135 ) ) ); put( c, INK, g - 0.008 ); }
    if ( big > 0.5 && h.y <= 0.0 ) { put( c, INK, ring * 0.6 ); if ( h.y > -0.26 && abs( h.x ) < 0.25 + h.y * 0.35 ) { float net = min( abs( fract( ( h.x + h.y ) * 9.0 ) - 0.5 ), abs( fract( ( h.x - h.y ) * 9.0 ) - 0.5 ) ) / 9.0; put( c, CREAM, net - 0.006 ); } }
    return c;
  }`;
// Schedule the leader, comets, dancers, suns and bounce for 4, 10, 12, 10 and 12 seconds respectively, pairing each shader with its framing and light colour.
const filmScenes = [{
  glsl: filmLeaderGLSL,
  call: "leader( q, uT, uSpan )",
  frame: [.33, .68],
  len: 4,
  tone: newColor("#ffc89a")
}, {
  glsl: filmButtesGLSL,
  call: "comets( q, uT )",
  frame: [.22, 1],
  len: 10,
  tone: newColor("#e8b2d2")
}, {
  glsl: filmActorsGLSL,
  call: "dancers( q, uStep )",
  frame: [.265, .8],
  len: 12,
  tone: newColor("#ffc39c")
}, {
  glsl: filmSunsGLSL,
  call: "suns( q, uT, uStep )",
  frame: [.2, .84],
  len: 10,
  tone: newColor("#f2cfae")
}, {
  glsl: filmStepsGLSL,
  call: "bounce( q, uT, uStep )",
  frame: [.2, 1],
  len: 12,
  tone: newColor("#bfe4d2")
}];
const filmDuration = filmScenes.reduce((first, second) => first + second.len, 0);
const filmFade = .42;
// Generate GLSL that jitters the film and title card while keeping the score and clock steady and highlighting their outlines through the Lights Out burn.
const filmShader = settings => `
  vec3 film( vec2 q ) {
    const float Y = ${settings.frame[0].toFixed(3)}, S = ${settings.frame[1].toFixed(3)};
    q = ( q - vec2( 0.0, Y ) ) / S; gK = 1.0 / S; gA *= gK; vec3 c = ${settings.call}; gA *= S; gK = 1.0; return c;
  }
  /** Score as subtitles: a block for each side in its own colour, the clock as a small leader between them. */
  void subtitles( inout vec3 c, vec2 q ) {
    const float TOP = -0.34;
    put( c, INK * 0.55, q.y - TOP ); put( c, CREAM, abs( q.y - TOP ) - 0.011 );
    if ( q.y > TOP + 0.12 ) return;
    float s = q.x < 0.0 ? -1.0 : 1.0; vec3 team = s < 0.0 ? uColA : uColB; float pop = s < 0.0 ? uPop.x : uPop.y; vec2 dg = s < 0.0 ? uDigit.xy : uDigit.zw;
    vec2 p = vec2( q.x - s * 0.76, q.y + 0.665 ) / ( 1.0 + 0.22 * pop );
    vec3 box = mix( team, CREAM, pop * 0.85 ); put( c, box, rect( p, vec2( 0.40, 0.232 ) ) - 0.03 );
    float n = 0.0; if ( dg.x > 0.5 ) { n = digit( ( p + vec2( 0.142, 0.0 ) ) / vec2( 0.285, 0.40 ), dg.x ) + digit( ( p - vec2( 0.142, 0.0 ) ) / vec2( 0.285, 0.40 ), dg.y ); } else n = digit( p / vec2( 0.285, 0.40 ), dg.y );
    n = min( n, 1.0 ); c = mix( c, INK * 0.6, n ); gLine = max( gLine, n );
    // Names, set against the blocks.
    vec2 m = vec2( ( abs( q.x ) - 1.24 ) / 1.08, ( q.y + 0.665 ) / 0.27 );
    if ( m.x > 0.0 && m.x < 1.0 && abs( m.y ) < 0.5 ) { float u = s < 0.0 ? 1.0 - m.x : m.x; float nm = textureGrad( tNames, vec2( u, ( s < 0.0 ? 0.75 : 0.25 ) + m.y * 0.5 ), gX / 1.08, gY * 1.8 ).r; c = mix( c, CREAM, nm ); gLine = max( gLine, nm * 0.8 ); }
    // Clock.
    vec2 k = q - vec2( 0.0, -0.665 ); float r = length( k ), a = atan( k.x, k.y ); a += a < 0.0 ? TAU : 0.0;
    float late = step( uSec.x, 0.5 ) * step( uSec.y, 5.5 ) * step( 0.001, uClock ); vec3 on = mix( TURQ, CORAL, late );
    if ( r < 0.30 ) {
      float w = clamp( 0.5 + ( ( 1.0 - uClock ) * TAU - a ) * r / gA, 0.0, 1.0 ); put( c, mix( on, INK * 1.6, w ), r - 0.262 ); put( c, CREAM, abs( r - 0.262 ) - 0.011 );
      float z = uSec.x > 0.5 ? digit( ( k + vec2( 0.082, 0.0 ) ) / vec2( 0.165, 0.25 ), uSec.x ) + digit( ( k - vec2( 0.082, 0.0 ) ) / vec2( 0.165, 0.25 ), uSec.y ) : digit( k / vec2( 0.165, 0.25 ), uSec.y );
      z = min( z, 1.0 ) * step( 0.001, uClock ); c = mix( c, CREAM, z ); gLine = max( gLine, z );
    }
  }
  /** Title card: a paper star bursts out of the middle and carries a word. The big one fills the screen and stays. */
  void card( inout vec3 c, vec2 q ) {
    float t = uCardT, end = uBig == 1 ? 1e6 : 2.3; if ( uCard < 0 || t > end ) return;
    float o = t - 0.16, in0 = t < 0.16 ? t / 0.16 : 1.0 + 0.22 * exp( -o * 7.0 ) * sin( o * 20.0 ), k = in0 * ( 1.0 - smoothstep( end - 0.22, end, t ) );
    vec2 p = q - vec2( 0.0, uBig == 1 ? 0.12 : 0.30 ); float r = length( p * vec2( 0.62, 1.0 ) ), a = atan( p.y, p.x * 0.62 );
    float star = 0.86 + 0.12 * cos( a * 14.0 + t * 0.8 ) * ( 0.7 + 0.3 * sin( a * 5.0 ) );
    if ( uBig == 1 ) { float b = bars( r * 3.4 - t * 0.5, gA * 3.4 ), v = cov( r - k * 2.6 ); c = mix( c, mix( INK, uCardCol, b ), v ); gLine *= 1.0 - v; rim( b * v ); }
    put( c, INK, r - k * star * 0.80 ); put( c, uCardCol, r - k * star * 0.74 ); put( c, CREAM, r - k * star * 0.60 );
    vec2 w = rot( -0.05 ) * p / max( k, 0.02 ) / vec2( 1.72, 0.43 );
    if ( abs( w.x ) < 0.5 && abs( w.y ) < 0.5 ) { float row = float( uCard ); float t0 = textureGrad( tCards, vec2( w.x + 0.5, 1.0 - ( row + 0.5 - w.y ) / ${filmCards.length.toFixed(1)} ), gX / 1.72, gY / ( 0.43 * ${filmCards.length.toFixed(1)} ) ).r; c = mix( c, INK, t0 ); gLine = max( gLine, t0 * 0.9 ); }
  }
  void main() {
    vec2 q = vQ; gX = dFdx( vQ ); gY = dFdy( vQ ); gA = max( 1e-4, max( abs( gX.x ) + abs( gY.x ), abs( gX.y ) + abs( gY.y ) ) );
    float frame = floor( uTime * 16.0 ); vec3 col;
    // The gate never holds a frame quite still.
    vec2 wv = ( kHash2( vec2( frame, 3.0 ) ) - 0.5 ) * 0.0045; vec2 g = q + wv;
    col = film( g );
    // The iris closes on one film and opens on the next, with a hoop of paper round the hole.
    if ( uIris < 1.0 ) { float d = length( g - vec2( 0.0, 0.32 ) ) - uIris * uIris * 2.9; put( col, CORAL, -d - 0.05 ); put( col, INK, -d ); }
    card( col, g ); subtitles( col, q );
    // Cue mark in the corner, just before the next film starts.
    if ( uCue > 0.5 ) put( col, CREAM, length( g - vec2( 2.05, 0.74 ) ) - 0.05 );
    // Dust and one long scratch.
    vec2 s = q * vec2( 9.0, 14.0 ) + kHash2( vec2( frame, 8.0 ) ) * 40.0; vec3 h = kHash3( floor( s ) ); if ( h.x > 0.992 ) put( col, INK, ( length( ( fract( s ) - 0.5 ) * vec2( 1.0, 0.7 ) ) - 0.09 * h.y ) * 0.08 );
    col = mix( col, CREAM, 0.16 * cov( abs( q.x - 1.37 - 0.02 * sin( uTime * 0.7 ) ) - 0.003 ) * step( 0.4, kHash( floor( uTime * 5.0 ) ) ) );
    col *= 0.985 + 0.03 * kHash( frame );
    // Paper grain, then the screen itself: painted steel sheets, brighter in the middle of the lens.
    col *= 0.95 + 0.10 * kNoise( q * 46.0 );
    col *= 1.0 - 0.20 * dot( q * vec2( 0.4, 0.7 ), q * vec2( 0.4, 0.7 ) );
    vec2 pn = vec2( ( q.x + 2.375 ) / 0.594, ( q.y + 1.0 ) / 0.5 ), pf = abs( fract( pn + 0.5 ) - 0.5 ) * vec2( 0.594, 0.5 );
    float seam = max( cov( pf.x - 0.003 ), cov( pf.y - 0.003 ) ), sheet = kHash( floor( pn ) + 2.0 );
    col *= ( 1.0 - 0.16 * seam ) * ( 0.965 + 0.05 * sheet );
    // The film burns through from one spot, then the lamp dies.
    if ( uBurn > 0.001 ) {
      float n = kFbm( q * 2.6 + 3.0 ), e = uBurn * 3.6 - length( q - vec2( 0.5, 0.05 ) ) * 0.95 - n * 1.1, hole = smoothstep( 0.0, 0.05, e );
      col = mix( col * ( 1.0 - 0.75 * smoothstep( -0.32, 0.0, e ) ), vec3( 0.0 ), hole );
      // Behind the picture is the night, and the show goes on in it as a drawing of light, in the colour of whoever
      // owns the dark. The score is the part that must be read, so it is the brighter one.
      float ghost = gLine * ( q.y < -0.33 ? 0.95 : 0.5 + 0.7 * smoothstep( 0.80, 0.98, kHash( floor( q * 26.0 ) ) ) );
      vec2 sq = q * 8.0, si = floor( sq ), su = sq - si - 0.5 - ( kHash2( si ) - 0.5 ) * 0.7; float sh = kHash( si + 5.0 ), sr = max( 0.035 + 0.05 * sh, gA * 5.0 );
      vec3 night = mix( vec3( 0.7, 0.8, 1.0 ), vec3( 1.0, 0.85, 0.65 ), kHash( si + 9.0 ) ) * exp( -dot( su, su ) / ( sr * sr ) ) * step( 0.45, sh ) * ( 0.5 + 0.4 * sin( uTime * ( 1.0 + 3.0 * sh ) + sh * 60.0 ) ) * step( -0.33, q.y );
      vec3 fire = mix( CORAL * 1.4, uLightsColor * 2.2, smoothstep( 0.15, 0.6, uBurn ) ); col += fire * ( smoothstep( -0.13, 0.0, e ) * ( 1.0 - hole ) + 0.35 * exp( -max( e, 0.0 ) * 4.5 ) * hole * ( 0.4 + n ) ) * ( 1.0 - smoothstep( 0.8, 1.0, uBurn ) );
      col += ( INK * 0.10 * ( 1.0 - 0.3 * seam ) + night * 0.8 + mix( uLightsColor, vec3( 1.0 ), 0.10 ) * ghost ) * hole * smoothstep( 0.35, 1.0, uBurn );
    }
    gl_FragColor = vec4( mix( col * uLevel, uAir, 0.05 * ( 1.0 - 0.8 * uLightsOut ) ), 1.0 );
  }`;
// Start the scoreboard's 48-second film loop at the first frame's playback time, rewind when darkness drops from above 0.5 to 0.5 or less and hold the winning title until tip-off.
class DriveInFilm {
  mesh = new Group();
  tone = {
    value: new Color("#ffc89a")
  };
  power = 1;
  step = {
    value: 0
  };
  u;
  names;
  tNames;
  shown = ["", ""];
  paint = ["", ""];
  bar = 0;
  lastBeat = 0;
  at = -1;
  wasDark = false;
  popA = 9;
  popB = 9;
  over = false;
  constructor(court, options) {
    const [width, height] = options.size;
    const digitAtlas = court.own(makeCanvasTexture(160 * digitCount, 240, (drawing, y, z) => {
      drawing.fillStyle = "#000";
      drawing.fillRect(0, 0, y, z);
      for (let index2 = 0; index2 < digitCount; index2++) {
        environmentPaintText(drawing, String(index2), 160 * (index2 + .5), z / 2, 128, 208, {
          color: "#fff",
          width: "semi-expanded",
          stretch: index2 !== 1
        });
      }
    }, {
      srgb: false,
      aniso: 8
    }));
    const titleCardAtlas = court.own(makeCanvasTexture(1024, 256 * filmCards.length, (drawing, y, z) => {
      drawing.fillStyle = "#000";
      drawing.fillRect(0, 0, y, z);
      filmCards.forEach((values, index2) => environmentPaintText(drawing, values, y / 2, 256 * (index2 + .5), y - 60, 216, {
        color: "#fff",
        width: values.length > 8 ? "condensed" : "normal"
      }));
    }, {
      srgb: false,
      aniso: 4
    }));
    this.tNames = court.own(makeCanvasTexture(1024, 256, (drawing, y, z) => {
      drawing.fillStyle = "#000";
      drawing.fillRect(0, 0, y, z);
    }, {
      srgb: false,
      aniso: 8
    }));
    this.names = this.tNames.image;
    this.u = {
      ...latticeUniforms,
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uStep: this.step,
      uT: {
        value: 0
      },
      uIris: {
        value: 1
      },
      uCue: {
        value: 0
      },
      uSpan: {
        value: filmScenes[0].len
      },
      uBurn: {
        value: 0
      },
      uCard: {
        value: -1
      },
      uCardT: {
        value: 99
      },
      uBig: {
        value: 0
      },
      uCardCol: {
        value: newColor(filmGold)
      },
      uClock: {
        value: 0
      },
      uLevel: {
        value: 1.18
      },
      uDigit: {
        value: new Vector4()
      },
      uSec: {
        value: new Vector2()
      },
      uPop: {
        value: new Vector4()
      },
      uColA: {
        value: newColor(filmOrange)
      },
      uColB: {
        value: newColor(filmTeal)
      },
      uAir: {
        value: newColor(options.air)
      },
      tDigits: {
        value: digitAtlas
      },
      tNames: {
        value: this.tNames
      },
      tCards: {
        value: titleCardAtlas
      }
    };
    const segmentCount = 24;
    const positions = [];
    const filmCoordinates = [];
    const triangleIndices = [];
    for (let index = 0; index <= segmentCount; index++) {
      const value = index / segmentCount * 2 - 1;
      for (const item of [-1, 1]) {
        positions.push(value * width / 2, item * height / 2, value * value * options.curve);
        filmCoordinates.push(value * width / height, item);
      }
      if (index < segmentCount) {
        const value2 = index * 2;
        triangleIndices.push(value2, value2 + 2, value2 + 3, value2, value2 + 3, value2 + 1);
      }
    }
    const screenGeometry = new BufferGeometry();
    screenGeometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
    screenGeometry.setAttribute("aQ", new Float32BufferAttribute(filmCoordinates, 2));
    screenGeometry.setIndex(triangleIndices);
    screenGeometry.computeBoundingBox();
    filmScenes.forEach((item2, index2) => {
      const mesh = new Mesh(screenGeometry, court.own(new ShaderMaterial({
        name: "film",
        uniforms: this.u,
        toneMapped: false,
        fog: false,
        vertexShader: "attribute vec2 aQ; varying vec2 vQ; void main() { vQ = aQ; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }",
        fragmentShader: filmPreludeGLSL + item2.glsl + filmShader(item2)
      })));
      mesh.name = "film";
      mesh.visible = index2 === 0;
      this.mesh.add(mesh);
    });
  }
  repaint(teamNames) {
    const nameCanvasContext = this.names.getContext("2d");
    nameCanvasContext.setTransform(1, 0, 0, 1, 0, 0);
    nameCanvasContext.fillStyle = "#000";
    nameCanvasContext.fillRect(0, 0, 1024, 256);
    for (const item of [0, 1]) {
      nameCanvasContext.save();
      nameCanvasContext.beginPath();
      nameCanvasContext.rect(0, item * 128, 1024, 128);
      nameCanvasContext.clip();
      const values = teamNames[item].toUpperCase();
      const minValue = Math.min(980, 40 + values.length * 74);
      environmentPaintText(nameCanvasContext, values, item ? 14 + minValue / 2 : 1010 - minValue / 2, 64 + item * 128, minValue, 92, {
        color: "#fff",
        width: "semi-expanded",
        stretch: true
      });
      nameCanvasContext.restore();
    }
    flushCanvas(this.names);
    this.tNames.needsUpdate = true;
  }
  show(card, duration, force = false) {
    this.u.uCard.value = filmCards.indexOf(card);
    this.u.uCardT.value = 0;
    this.u.uBig.value = force ? 1 : 0;
    this.u.uCardCol.value.set(duration);
  }
  event(event) {
    const basketSide = event.x < 0 ? 0 : 1;
    if (this.over) {
      if (event.type === "tip") {
        this.over = false;
        this.at = 0;
        this.u.uCard.value = -1;
      }
      return;
    }
    switch (event.type) {
      case "dunk":
      case "oop":
        this.show("SMASH HIT!", basketSide ? filmOrange : filmGold);
        break;
      case "poster":
        this.show("SENSATIONAL", filmOrange);
        break;
      case "block":
        this.show("CUT!", filmTeal);
        break;
      case "ankles":
        this.show("WIPEOUT!", filmGold);
        break;
      case "steal":
        this.show("PLOT TWIST", filmTeal);
        break;
      case "heat":
        this.show("STAR TURN", filmOrange);
        break;
      case "gamePoint":
        this.show("LAST REEL", filmRose);
        break;
      case "score":
        if (event.k === 0) {
          this.popA = 0;
        } else {
          this.popB = 0;
        }
        break;
      case "win":
        this.over = true;
        this.show("THE END", this.paint[event.k === 1 ? 1 : 0] || filmGold, true);
        break;
    }
  }
  update(frame) {
    const uniforms = this.u;
    if (frame.names[0] !== this.shown[0] || frame.names[1] !== this.shown[1]) {
      this.shown[0] = frame.names[0];
      this.shown[1] = frame.names[1];
      this.repaint(frame.names);
    }
    if (frame.colors[0] !== this.paint[0] || frame.colors[1] !== this.paint[1]) {
      this.paint[0] = frame.colors[0];
      this.paint[1] = frame.colors[1];
      uniforms.uColA.value.set(frame.colors[0]);
      uniforms.uColB.value.set(frame.colors[1]);
    }
    uniforms.uDigit.value.set(Math.floor(frame.score[0] / 10) % 10, frame.score[0] % 10, Math.floor(frame.score[1] / 10) % 10, frame.score[1] % 10);
    const displayedShotSeconds = Math.ceil(frame.shotClock);
    uniforms.uSec.value.set(Math.floor(displayedShotSeconds / 10) % 10, displayedShotSeconds % 10);
    uniforms.uClock.value = Math.min(1, frame.shotClock / 20);
    const beatPhase = sharedSceneUniforms.uBeat.value;
    if (beatPhase < this.lastBeat - .5) {
      this.bar++;
    }
    this.lastBeat = beatPhase;
    this.step.value = (this.bar + beatPhase) * 4;
    const isDark = frame.lightsOut > .5;
    if (this.at < 0) {
      this.at = frame.time % filmDuration;
    } else {
      if (this.wasDark && !isDark) {
        this.at = 0;
      } else {
        if (!this.over) {
          this.at = (this.at + frame.dt) % filmDuration;
        }
      }
    }
    this.wasDark = isDark;
    let elapsedFilmSeconds = this.at;
    let filmIndex = 0;
    for (; elapsedFilmSeconds >= filmScenes[filmIndex].len;) {
      elapsedFilmSeconds -= filmScenes[filmIndex].len;
      filmIndex++;
    }
    const remainingFilmSeconds = filmScenes[filmIndex].len - elapsedFilmSeconds;
    const irisCloseProgress = filmIndex ? MathUtils.clamp(1 - remainingFilmSeconds / filmFade, 0, 1) : 0;
    uniforms.uT.value = elapsedFilmSeconds;
    uniforms.uIris.value = filmIndex ? Math.min(1, elapsedFilmSeconds / filmFade) * (1 - irisCloseProgress) : 1;
    uniforms.uCue.value = filmIndex && remainingFilmSeconds > .6 && remainingFilmSeconds < 1 && !this.over ? 1 : 0;
    for (let index = 0; index < filmScenes.length; index++) {
      this.mesh.children[index].visible = index === filmIndex;
    }
    uniforms.uCardT.value += frame.dt;
    this.popA += frame.dt;
    this.popB += frame.dt;
    const scorePulses = uniforms.uPop.value;
    scorePulses.x = Math.exp(-this.popA * 3) * Math.abs(Math.cos(this.popA * 9));
    scorePulses.y = Math.exp(-this.popB * 3) * Math.abs(Math.cos(this.popB * 9));
    uniforms.uBurn.value = MathUtils.smoothstep(frame.lightsOut, .12, .96);
    this.power = 1 - MathUtils.smoothstep(frame.lightsOut, .2, .7);
    this.tone.value.copy(filmScenes[filmIndex].tone).multiplyScalar(this.over ? 1 : .7 + .3 * uniforms.uIris.value);
    if (this.over || uniforms.uCardT.value < 2.3 && uniforms.uCard.value >= 0) {
      this.tone.value.lerp(uniforms.uCardCol.value, .5);
    }
  }
}
const screenWidth = 18.05;
const screenHeight = 7.6;
const screenBottom = 2.85;
// Centre the 18.05 by 7.6 metre screen at (0, 6.65, -30) with its edges one metre closer to the court so the frame, beam, floor reflection and landmark line up.
const screenLayout = {
  w: screenWidth,
  h: screenHeight,
  y: screenBottom + screenHeight / 2,
  z: -30,
  curve: 1
};
const projectorPosition = [0, 5.1, 23.2];
const marqueeInk = "#1c1230";
const marqueeCream = "#ecd9b4";
const marqueeTeal = "#1b8f8b";
const marqueeRed = "#d64e2c";
const marqueeGold = "#d8962c";
const screenDepth = value => screenLayout.z + (value / (screenWidth / 2)) ** 2 * screenLayout.curve;
// Mount the film surface on a curved twelve-panel backing, place the MIRAGE and DRIVE-IN neon above it and attach the projector before returning the screen.
function buildScreen(court, uniforms) {
  const screen = new DriveInFilm(court, {
    size: [screenWidth, screenHeight],
    air: uniforms,
    curve: screenLayout.curve
  });
  screen.mesh.position.set(0, screenLayout.y, screenLayout.z);
  court.add(screen.mesh, {
    reflect: false
  });
  const satin = court.std("satin");
  const metal = court.std("metal");
  const panelCount = 12;
  const frameHalfWidth = screenWidth / 2 + .3;
  const frameTopY = screenBottom + screenHeight + .3;
  for (let index = 0; index < panelCount; index++) {
    const value = -frameHalfWidth + 2 * frameHalfWidth * index / panelCount;
    const value2 = -frameHalfWidth + 2 * frameHalfWidth * (index + 1) / panelCount;
    const value3 = screenDepth(value);
    const value4 = screenDepth(value2);
    satin.patch([value, screenBottom - .35, value3 - .06], [value2, screenBottom - .35, value4 - .06], [value2, frameTopY + .05, value4 - .06], [value, frameTopY + .05, value3 - .06], {
      color: "#0d0a14"
    });
    satin.beam([value, frameTopY + .18, value3 + .12], [value2, frameTopY + .18, value4 + .12], .62, .34, {
      color: marqueeCream,
      bevel: .03
    });
    satin.beam([value, screenBottom - .45, value3 + .12], [value2, screenBottom - .45, value4 + .12], .62, .3, {
      color: marqueeCream,
      bevel: .03
    });
    satin.patch([value, 0, value3 - .1], [value2, 0, value4 - .1], [value2, screenBottom - .5, value4 - .1], [value, screenBottom - .5, value3 - .1], {
      color: index % 2 ? marqueeTeal : scaleColor(marqueeTeal, .72)
    });
  }
  for (const item of [-1, 1]) {
    satin.box(.34, screenHeight + 1.2, .62, {
      at: [item * (frameHalfWidth + .1), screenLayout.y, screenDepth(frameHalfWidth) + .12],
      color: marqueeCream,
      bevel: .03
    });
    [[12.4, marqueeRed], [10.2, marqueeCream], [7.9, marqueeGold]].forEach(([item7, color], index2) => {
      const value5 = frameHalfWidth + .42 + index2 * .86;
      const items = [[value5, 0], [value5 + .78, 0], [value5 + .78 + .26, item7 - .9], [value5 + .05, item7]];
      satin.prism(items.map(item8 => [item8[0] * item, item8[1]]), .34, {
        at: [0, 0, screenDepth(frameHalfWidth) + .35 + index2 * .5],
        color,
        bevel: .04,
        seg: 2
      });
      court.lamps.push({
        at: [item * (value5 + .5), .6, screenDepth(frameHalfWidth) + 1.7 + index2 * .5],
        color: "#ffd8a0",
        power: 9,
        range: 11,
        dir: [0, 1, -.16],
        angle: 34,
        bounce: 0
      });
    });
  }
  const signBaseY = frameTopY + .3;
  for (const item2 of [-6.2, -4.4, -2.6, -.8, 1, 2.8, 4.6, 6.4]) {
    metal.beam([item2, signBaseY - .1, screenDepth(item2) - .2], [item2, signBaseY + 1.2, screenDepth(item2) - .2], .07, .07, {
      color: "#2c2438"
    });
  }
  for (const item3 of [signBaseY + .25, signBaseY + 1]) {
    metal.beam([-6.6, item3, screenLayout.z - .16], [6.8, item3, screenLayout.z - .16], .06, .06, {
      color: "#2c2438"
    });
  }
  addNeon(court, {
    at: [-1.9, signBaseY + .7, screenLayout.z + .15],
    text: "MIRAGE",
    size: 1.22,
    tube: .046,
    color: "#ff6a34",
    back: "#24163c",
    intensity: 2.4,
    tracking: .3,
    light: .6
  });
  addNeon(court, {
    at: [3.6, signBaseY + .42, screenLayout.z + .15],
    text: "DRIVE-IN",
    size: .62,
    tube: .026,
    color: "#4ff0dc",
    back: "#24163c",
    intensity: 2.2,
    light: .4
  });
  for (const item4 of [-7, 0, 7]) {
    court.lamps.push({
      at: [item4, 5.6, -27.6],
      color: "#a8d8e0",
      power: 24,
      range: 17,
      dir: [0, -.35, 1],
      angle: 80,
      bounce: 0
    });
  }
  addSign(court, {
    at: [0, 1.05, screenDepth(0) + .9],
    size: [12, 1.5],
    kind: "decal",
    ppm: 60,
    draw: (drawing, y, z) => {
      for (let index2 = 0; index2 < 24; index2++) {
        const value5 = (index2 + .5) * (y / 24);
        if (!(Math.abs(value5 - y / 2) < y * .37)) {
          drawing.fillStyle = [marqueeRed, marqueeCream, marqueeGold][index2 % 3];
          drawing.beginPath();
          drawing.moveTo(value5, z * .05);
          drawing.lineTo(value5 + 22, z / 2);
          drawing.lineTo(value5, z * .95);
          drawing.lineTo(value5 - 22, z / 2);
          drawing.fill();
        }
      }
      environmentPaintText(drawing, "KEEP YOUR HEADLIGHTS ON", y / 2, z / 2, y * .7, z * .34, {
        color: marqueeInk,
        width: "expanded",
        stroke: {
          color: marqueeCream,
          width: 7
        }
      });
    }
  });
  for (const [item5, item6] of [[-5.6, "#ff6a34"], [5.9, "#4ff0dc"]]) {
    addHalo(court, [item5, signBaseY + 1.3, screenLayout.z + .2], .9, item6, .5, {
      fx: "twinkle"
    });
  }
  addProjectionBeam(court, screen);
  return screen;
}
// Project a dusty beam from the booth lens to the screen using the screen's live colour and the previous frame's power because the beam callback runs first.
function addProjectionBeam(court, film) {
  const beamEndZ = screenLayout.z + screenLayout.curve + .1;
  const beamGeometry = new BufferGeometry();
  const [lensX, lensY, lensZ] = projectorPosition;
  const screenCorners = [[-screenWidth / 2, screenBottom], [screenWidth / 2, screenBottom], [screenWidth / 2, screenBottom + screenHeight], [-screenWidth / 2, screenBottom + screenHeight]];
  const positions = [];
  for (const screenCorner of screenCorners) {
    positions.push(lensX + (screenCorner[0] < 0 ? -.08 : .08), lensY + (screenCorner[1] < 4 ? -.05 : .05), lensZ);
  }
  for (const screenCorner2 of screenCorners) {
    positions.push(screenCorner2[0], screenCorner2[1], beamEndZ);
  }
  beamGeometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  beamGeometry.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0]);
  const powerUniform = {
    value: 1
  };
  const beamMesh = new Mesh(beamGeometry, new ShaderMaterial({
    name: "projector",
    side: BackSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      ...latticeUniforms,
      uTime: sharedSceneUniforms.uTime,
      uTone: film.tone,
      uPower: powerUniform
    },
    vertexShader: "varying vec3 vW; void main() { vW = position; gl_Position = projectionMatrix * viewMatrix * vec4( position, 1.0 ); }",
    fragmentShader: `
      varying vec3 vW; uniform float uTime, uPower; uniform vec3 uTone;
      #define K_LATTICE
      ${latticeNoiseGLSL}
      const vec3 L = vec3( ${lensX.toFixed(2)}, ${lensY.toFixed(2)}, ${lensZ.toFixed(2)} ); const float LEN = ${(lensZ - beamEndZ).toFixed(3)}, CY = ${(screenLayout.y - lensY).toFixed(3)}, HX = ${(screenWidth / 2).toFixed(3)}, HY = ${(screenHeight / 2).toFixed(3)};
      void main() {
        vec3 d = vW - cameraPosition; float t1 = length( d ); d /= t1; vec3 o = cameraPosition - L; float t0 = 0.0;
        // Four slanted walls, each a line in t: keep what lies inside all of them.
        float s0 = -o.z / LEN, s1 = -d.z / LEN;
        for ( int i = 0; i < 4 * K_ONE; i++ ) {
          float g = i < 2 ? ( i == 0 ? 1.0 : -1.0 ) : ( i == 2 ? 1.0 : -1.0 ); float a = i < 2 ? g * o.x - HX * s0 - 0.08 : g * ( o.y - CY * s0 ) - HY * s0 - 0.05, b = i < 2 ? g * d.x - HX * s1 : g * ( d.y - CY * s1 ) - HY * s1;
          if ( abs( b ) < 1e-5 ) { if ( a > 0.0 ) t1 = -1.0; } else if ( b > 0.0 ) t1 = min( t1, -a / b ); else t0 = max( t0, -a / b );
        }
        if ( t1 <= t0 ) discard;
        float n = kHash( gl_FragCoord.xy ), sum = 0.0; const int N = 5;
        for ( int i = 0; i < N * K_ONE; i++ ) {
          vec3 p = o + d * mix( t0, t1, ( float( i ) + n ) / float( N ) ); float s = max( -p.z / LEN, 0.004 ); vec2 q = vec2( p.x / ( HX * s ), ( p.y - CY * s ) / ( HY * s ) );
          // Shafts: bright and dark parts of the frame, stretched all the way from the lens.
          float shaft = smoothstep( 0.30, 0.72, kNoise( q * vec2( 3.4, 2.2 ) + vec2( uTime * 0.35, uTime * 0.21 ) ) ), dust = 0.55 + 0.9 * kNoise( p.xz * vec2( 0.55, 0.35 ) + p.y * 0.8 + vec2( uTime * 0.12, 0.0 ) );
          vec2 e = 1.0 - smoothstep( vec2( 0.75 ), vec2( 1.0 ), abs( q ) ); sum += ( 0.25 + 0.75 * shaft ) * dust * e.x * e.y / ( 0.10 + s * 1.7 );
        }
        float len = min( t1 - t0, 26.0 ); gl_FragColor = vec4( uTone * uPower * sum / float( N ) * len * 0.0052, 1.0 );
      }`
  }));
  beamMesh.name = "projector";
  beamMesh.renderOrder = 10;
  beamMesh.frustumCulled = false;
  court.add(beamMesh, {
    reflect: false
  });
  court.onFrame(() => {
    powerUniform.value = film.power;
    beamMesh.visible = film.power > .01;
  });
}
const boothInk = "#23163a";
const boothCream = "#f0dcb4";
const boothTeal = "#1f938d";
const boothRed = "#d9502f";
const boothGold = "#e0a030";
const boothChrome = "#c9c4c0";
const boothSeatHeight = 1.16;
const boothAudience = [{
  kind: "dangle",
  a: [16, boothSeatHeight, -6.4],
  b: [16, boothSeatHeight, 5.4],
  spacing: .78,
  fill: .86
}, {
  kind: "stand",
  a: [17, boothSeatHeight, 3.1],
  b: [17, boothSeatHeight, 5.5],
  rows: 2,
  rowGap: .72,
  spacing: .74,
  fill: .9,
  detail: 1
}, {
  kind: "seat",
  a: [-15.5, .43, 6.2],
  b: [-15.5, .43, -6.2],
  spacing: 1.03,
  fill: 1
}, {
  kind: "seat",
  a: [-16.75, .43, 5.7],
  b: [-16.75, .43, -5.7],
  spacing: 1.03,
  fill: .94,
  detail: 1
}, {
  kind: "stand",
  a: [-17.9, 0, 7.4],
  b: [-17.9, 0, -7.4],
  spacing: .86,
  fill: .7,
  detail: 1
}];
const driveInSupports = hoop => {
  const value = hoop.c;
  const value2 = value.std("satin");
  const fixed = hoop.fixed;
  const value3 = 11.55 + .03;
  value2.cyl(.4, .34, .34, {
    at: [14.66, 0, 0],
    color: scaleColor(boothTeal, .8),
    top: boothTeal,
    sides: 18,
    bevel: .04
  });
  const holes = [[14.74, 1.05, .13], [14.82, 1.62, .15], [14.88, 2.25, .17], [14.86, 2.92, .19]].map(([item4, item5, item6]) => Array.from({
    length: 12
  }, (first, second) => [item4 + Math.cos(second / 12 * 6.2832) * item6, item5 + Math.sin(second / 12 * 6.2832) * item6]));
  const apply = items => items.map(item4 => [item4[0], item4[1]]);
  const value4 = smoothPath([[14.84, .3, 0], [15.06, 1.7, 0], [15.2, 2.9, 0], [15.1, 3.72, 0], [14.68, 4.32, 0], [13.88, 4.56, 0], [12.72, 4.5, 0]], 22);
  const value5 = smoothPath([[12.62, 4.4, 0], [13.6, 4.27, 0], [14.18, 3.95, 0], [14.45, 3.35, 0], [14.52, 2.4, 0], [14.5, 1.2, 0], [14.52, .3, 0]], 18);
  value2.prism([...apply(value4), ...apply(value5)], .2, {
    color: scaleColor(boothRed, .86),
    top: boothRed,
    bevel: .03,
    crease: 40,
    holes
  });
  const value6 = smoothPath([[14.9, .5, 0], [15.12, 1.8, 0], [15.27, 3, 0], [15.17, 3.78, 0], [14.74, 4.4, 0], [13.92, 4.64, 0], [12.7, 4.57, 0]], 26);
  addMarqueeBulbs(value, value6, {
    gap: .2,
    r: .042,
    k: 2.2,
    wave: 8,
    survives: .8,
    aura: 0
  });
  const value7 = Array.from({
    length: 16
  }, (first, second) => {
    const value8 = second / 16 * 6.2832;
    const value9 = second % 2 ? .08 : second % 4 ? .2 : .32;
    return [Math.cos(value8) * value9, Math.sin(value8) * value9];
  });
  value.b.group({
    at: [12.46, 4.42, 0],
    ry: -Math.PI / 2
  }, () => {
    value2.prism(value7, .05, {
      color: boothGold,
      bevel: .01
    });
    value.std("glow").sphere(.05, {
      at: [0, 0, .03],
      color: scaleColor("#fff0c8", 2.6),
      sides: 8,
      survives: 1,
      team: 1
    });
  });
  const at = [12.15, 3.6, 0];
  fixed.sphere(.13, {
    at: [13.86, 4.36, 0],
    color: boothCream,
    sides: 12
  });
  hoop.arm.tube(smoothPath([[13.9, 4.36, 0], [13.2, 4.05, 0], at], 9), value8 => .078 - .012 * value8, {
    color: hoop.steel,
    sides: 12
  });
  hoop.arm.sphere(.11, {
    at,
    color: hoop.steel,
    sides: 12
  });
  for (const item of [3.09, 3.81]) {
    hoop.arm.box(.05, .06, 1.73, {
      at: [value3, item, 0],
      color: hoop.steel,
      bevel: .01
    });
  }
  for (const item2 of [-.72, .72]) {
    hoop.arm.box(.05, .99, .06, {
      at: [value3, 3.45, item2],
      color: hoop.steel,
      bevel: .01
    });
    for (const item3 of [3.09, 3.81]) {
      hoop.arm.pipe([value3, item3, item2], at, .026, {
        color: hoop.steel,
        sides: 8
      });
    }
  }
  return [13.88, 4.36, 0];
};
const driveInHoops = {
  support: driveInSupports,
  board: "wood",
  steel: "#e6d3ac",
  accent: boothRed,
  ring: "#ff4a12",
  boardColor: "#f3e2be",
  boardLines: "#c8432a",
  net: {
    color: "#fff4dc",
    tip: "#2fb5aa"
  },
  decal: (drawing, second) => {
    drawing.save();
    drawing.beginPath();
    drawing.rect(-87, -50, 174, 100);
    drawing.clip();
    if (second === 0) {
      for (let index = 0; index < 9; index++) {
        const value = Math.PI * (1 + index / 9);
        drawing.fillStyle = "#f7cf8e";
        drawing.beginPath();
        drawing.moveTo(0, 50);
        drawing.arc(0, 50, 150, value, value + Math.PI / 18);
        drawing.fill();
      }
      drawing.fillStyle = "#f0a860";
      drawing.beginPath();
      drawing.arc(0, 50, 34, Math.PI, 0);
      drawing.fill();
    } else {
      for (let index2 = 4; index2 > 0; index2--) {
        drawing.fillStyle = index2 % 2 ? "#d3e2cc" : "#f3e2be";
        drawing.beginPath();
        drawing.arc(0, 50, index2 * 26 + 8, Math.PI, 0);
        drawing.fill();
      }
      drawing.fillStyle = "#7fbfb0";
      drawing.beginPath();
      drawing.arc(-62, -26, 13, 0, 7);
      drawing.fill();
      drawing.fillStyle = "#f3e2be";
      drawing.beginPath();
      drawing.arc(-56, -29, 11, 0, 7);
      drawing.fill();
      drawing.fillStyle = "#7fbfb0";
      for (const [item, item2, item3] of [[60, -30, 5], [74, -8, 3], [-74, 4, 3], [48, -12, 2.6]]) {
        drawing.beginPath();
        for (let index3 = 0; index3 < 8; index3++) {
          const value2 = index3 * .7854;
          const value3 = index3 % 2 ? item3 * .35 : item3 * 1.5;
          drawing.lineTo(item + Math.cos(value2) * value3, item2 + Math.sin(value2) * value3);
        }
        drawing.fill();
      }
    }
    drawing.restore();
    drawing.fillStyle = "#3a2140";
    for (let index4 = -80; index4 <= 80; index4 += 10) {
      drawing.beginPath();
      drawing.roundRect(index4 - 2.4, -52.4, 4.8, 3.2, 1);
      drawing.roundRect(index4 - 2.4, 49.2, 4.8, 3.2, 1);
      drawing.fill();
    }
  }
};
function addDriveInWalls(court) {
  const top = "#9a5a42";
  const pattern = {
    kind: "plaster",
    size: [1.9, 1.3],
    gap: .12,
    gapColor: "#7a4433"
  };
  const apply = (from, to, z) => addWall(court, {
    from,
    to,
    h: z,
    d: .24,
    color: scaleColor(top, .8),
    top,
    pattern,
    cap: boothTeal,
    foot: .5,
    bevel: .04
  });
  apply([-14.05 - .12, -8.62], [14.05 + .12, -8.62], .68);
  apply([-14.05, 8.62], [-14.05, -8.62], .68);
  apply([14.05, -8.62], [14.05, 8.62], .68);
  apply([14.05 + .12, 8.62], [-14.05 - .12, 8.62], .4);
  addFence(court, {
    path: [[-14.05, .7, 8.62], [-14.05, .7, -8.62], [14.05, .7, -8.62], [14.05, .7, 8.62]],
    h: 3.5,
    spacing: 5.62,
    post: .032,
    color: "#d9c49c",
    wire: "#a88474",
    mesh: .19,
    gauge: .0042
  });
  const apply2 = (at, ry, z, values) => addSign(court, {
    at,
    ry,
    size: [z, .4],
    kind: "decal",
    ppm: 72,
    draw: (drawing, y, z2) => {
      const rounded = Math.round(y / 46);
      const ratio = y / rounded;
      for (let index2 = 0; index2 < rounded; index2++) {
        const value2 = (index2 + .5) * ratio;
        drawing.fillStyle = ["#b06a46", "#2d6f70", "#8c3f36"][index2 % 3];
        drawing.beginPath();
        drawing.moveTo(value2, z2 * .1);
        drawing.lineTo(value2 + ratio * .42, z2 / 2);
        drawing.lineTo(value2, z2 * .9);
        drawing.lineTo(value2 - ratio * .42, z2 / 2);
        drawing.fill();
        drawing.fillStyle = "#9a5a42";
        drawing.beginPath();
        drawing.moveTo(value2, z2 * .3);
        drawing.lineTo(value2 + ratio * .2, z2 / 2);
        drawing.lineTo(value2, z2 * .7);
        drawing.lineTo(value2 - ratio * .2, z2 / 2);
        drawing.fill();
      }
      values.forEach((values2, index3) => {
        const value3 = (index3 + .5) / values.length * y;
        const value4 = values2.length * 21;
        drawing.fillStyle = "#8a4d39";
        drawing.fillRect(value3 - value4 / 2 - 16, 0, value4 + 32, z2);
        environmentPaintText(drawing, values2, value3, z2 / 2, value4, z2 * .62, {
          color: "#d9b684",
          width: "expanded"
        });
      });
    }
  });
  apply2([0, .33, -8.62 + .125], 0, 27.4, ["OLD ROUTE 44", "HOME OF THE DUST DEVILS", "TWO SHOWS NIGHTLY"]);
  apply2([-14.05 + .125, .33, 0], Math.PI / 2, 16.4, ["MATINEE"]);
  apply2([14.05 - .125, .33, 0], -Math.PI / 2, 16.4, ["LATE SHOW"]);
  const value = .79;
  addLightStrip(court, [[-14.05, value, 8.62], [-14.05, value, -8.62], [14.05, value, -8.62], [14.05, value, 8.62]], {
    color: "#38d6c6",
    r: .014,
    intensity: .75,
    survives: 3,
    team: 1,
    light: 0
  });
  const apply3 = (x, y, ry) => court.b.group({
    at: [x, 0, y],
    ry
  }, () => {
    const value2 = court.std("metal");
    const value3 = court.std("satin");
    value3.cyl(.15, .12, .1, {
      color: "#8a7a70",
      sides: 10
    });
    value2.pipe([0, .05, 0], [0, .86, 0], .024, {
      color: "#cbbb9a",
      sides: 7
    });
    for (const item of [-1, 1]) {
      value3.box(.13, .17, .09, {
        at: [item * .1, .76, .02],
        color: item > 0 ? boothTeal : boothRed,
        bevel: .02
      });
      value2.cyl(.045, .045, .012, {
        at: [item * .1, .76, .066],
        rot: [Math.PI / 2, 0, 0],
        color: "#2a2030",
        sides: 8
      });
    }
  });
  for (let index = -12; index <= 12; index += 4) {
    apply3(index, 9.25, Math.PI);
  }
}
function addSpeakerPosts(court) {
  const value = court.std("satin");
  const value2 = court.std("gloss");
  const value3 = court.std("metal");
  const value4 = court.std("matte");
  const apply = (x, y, z, w) => court.b.group({
    at: [x, z, y],
    rot: [y > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0]
  }, () => {
    value4.lathe([[z * .6, -w / 2], [z * .95, -w / 2], [z, -w / 3], [z, w / 3], [z * .95, w / 2], [z * .58, w / 2]], {
      color: "#17151a",
      sides: 16
    });
    value3.lathe([[z * .6, w * .45], [z * .4, w * .2], [z * .2, w * .34], [.01, w * .36]], {
      color: boothChrome,
      sides: 12
    });
  });
  court.b.group({
    at: [17.25, 0, 1.4],
    ry: -Math.PI / 2
  }, () => {
    court.std("wood").box(12.5, .1, 2.5, {
      at: [-1.75, boothSeatHeight - .05, 0],
      color: "#7d5638",
      bevel: .015
    });
    for (const item of [-1.23, 1.23]) {
      value.box(12.6, .2, .09, {
        at: [-1.75, boothSeatHeight - .12, item],
        color: boothRed,
        bevel: .02
      });
    }
    for (const item2 of [-.45, .45]) {
      value3.box(12.2, .34, .14, {
        at: [-1.75, .82, item2],
        color: "#33283c"
      });
    }
    for (let index = 0; index < 9; index++) {
      court.std("glow").box(.12, .06, .03, {
        at: [-7.6 + index * 1.46, boothSeatHeight - .12, 1.285],
        color: scaleColor(index % 2 ? "#ff8a2a" : "#ff4a22", 1.5),
        survives: .9,
        team: 1
      });
    }
    for (const item3 of [-6.7, -5.5]) {
      for (const item4 of [-.92, .92]) {
        apply(item3, item4, .5, .5);
      }
    }
    for (const item5 of [-.8, .8]) {
      value3.box(.12, .8, .12, {
        at: [1.5, .4, item5],
        color: "#4a4048"
      });
    }
    value4.box(4.4, .5, .05, {
      at: [-2.1, .6, 1],
      color: "#2a2030"
    });
    const apply2 = (value6, value7, value8, value9, value10 = 4, value11 = .93) => Array.from({
      length: 18
    }, (first, second) => {
      const value12 = second / 18 * 6.2832 + .1745;
      const cosine = Math.cos(value12);
      const sine = Math.sin(value12);
      const value13 = Math.sign(cosine) * Math.abs(cosine) ** (2 / value10);
      const value14 = Math.sign(sine) * Math.abs(sine) ** (2 / value10);
      return [value6, (value8 + value9) / 2 + value14 * (value9 - value8) / 2, value13 * value7 * (1 - (1 - value11) * (value14 * .5 + .5))];
    }).reverse();
    const color = "#1c6f78";
    value3.box(5.8, .26, .95, {
      at: [6.4, .72, 0],
      color: "#2a2030"
    });
    value2.loft([apply2(4.72, 1.04, .9, 2.62), apply2(4.85, 1.1, .86, 2.74), apply2(5.62, 1.1, .86, 2.74)], {
      color,
      foot: .3
    });
    value2.loft([apply2(5.6, 1.08, .86, 2.5), apply2(5.75, 1.1, .84, 2.56), apply2(6.75, 1.08, .84, 2.5), apply2(7.1, 1.05, .84, 1.95, 4, .98), apply2(7.2, 1.02, .84, 1.82)], {
      color,
      top: "#2b8b90",
      foot: .3
    });
    value2.loft([apply2(7.1, .86, .86, 1.82, 3, .8), apply2(8.2, .74, .86, 1.74, 3, .78), apply2(9.1, .62, .86, 1.62, 3, .78), apply2(9.3, .52, .92, 1.5, 3, .8)], {
      color,
      top: boothCream
    });
    value.patch([7, 1.86, .92], [7, 1.86, -.92], [6.78, 2.4, -.86], [6.78, 2.4, .86], {
      color: "#140f22"
    });
    value.box(1.5, .08, 1.9, {
      at: [6.55, 2.52, 0],
      rot: [0, 0, -.06],
      color: boothCream,
      bevel: .03
    });
    for (const item6 of [-1, 1]) {
      value2.loft([apply2(7.35, .1, .7, 1, 3), apply2(7.8, .23, .62, 1.24, 3), apply2(8.6, .25, .6, 1.32, 3), apply2(9.15, .22, .62, 1.14, 3), apply2(9.36, .14, .7, .96, 3)].map(items => items.map(item9 => [item9[0], item9[1], item9[2] + item6 * .84])), {
        color: boothCream
      });
      apply(8.5, item6 * .86, .5, .3);
      for (const item7 of [3.3, 4.4]) {
        apply(item7, item6 * .86, .5, .52);
      }
      value3.pipe([5.55, .9, item6 * 1.22], [5.55, 3.55, item6 * 1.22], .085, {
        color: boothChrome,
        sides: 10
      });
      value3.cyl(.13, .13, 1.3, {
        at: [5.55, 1.3, item6 * 1.22],
        color: boothChrome,
        sides: 12
      });
      value3.cyl(.36, .36, 1.1, {
        at: [5.2, .72, item6 * 1.05],
        rot: [0, 0, -Math.PI / 2],
        color: boothChrome,
        sides: 14
      });
      value.box(.8, .62, .03, {
        at: [6.2, 2.1, item6 * 1.07],
        color: "#140f22",
        bevel: .02
      });
      value3.sphere(.14, {
        at: [9.2, 1.18, item6 * .84],
        color: boothChrome,
        sides: 10
      });
      court.std("glow").sphere(.1, {
        at: [9.27, 1.18, item6 * .84],
        color: scaleColor("#ffe0ac", 1.2),
        sides: 8,
        survives: .02
      });
    }
    for (let index2 = 0; index2 < 5; index2++) {
      court.std("glow").box(.1, .06, .12, {
        at: [7.12, 2.62, (index2 - 2) * .36],
        color: scaleColor("#ffa03a", 1.5),
        survives: .9,
        team: 1
      });
    }
    value3.box(.1, .66, .92, {
      at: [9.36, 1.2, 0],
      color: boothChrome,
      bevel: .03
    });
    for (let index3 = 0; index3 < 9; index3++) {
      value.box(.04, .54, .045, {
        at: [9.42, 1.2, (index3 - 4) * .09],
        color: "#1a1424"
      });
    }
    value3.box(.2, .26, 2.3, {
      at: [9.62, .62, 0],
      color: boothChrome,
      bevel: .05
    });
    addSign(court, {
      at: [6.2, 1.36, 1.105],
      size: [1.1, .5],
      kind: "decal",
      ppm: 150,
      draw: (x, y, z) => {
        environmentPaintText(x, "DUBRAY", y / 2, z * .32, y * .8, z * .46, {
          color: boothCream,
          width: "expanded"
        });
        environmentPaintText(x, "ANYTHING · ANYWHERE", y / 2, z * .78, y * .84, z * .2, {
          color: boothGold
        });
      }
    });
    const value5 = 12.2;
    value.box(value5 + .3, 1.86, .16, {
      at: [-1.75, 2.18, -1.36],
      color: boothTeal,
      bevel: .03
    });
    for (const item8 of [-7.6, -3.7, .2, 4.1]) {
      value3.beam([item8, boothSeatHeight, -1.5], [item8, 3.1, -1.5], .09, .09, {
        color: "#3a2c48"
      });
    }
    addSign(court, {
      at: [-1.75, 2.18, -1.27],
      size: [value5, 1.6],
      kind: "light",
      intensity: .58,
      ppm: 80,
      survives: .03,
      draw: (drawing, y, z) => {
        const linearGradient = drawing.createLinearGradient(0, 0, 0, z);
        linearGradient.addColorStop(0, "#ffe2b0");
        linearGradient.addColorStop(1, "#ffc98a");
        drawing.fillStyle = linearGradient;
        drawing.fillRect(0, 0, y, z);
        drawing.fillStyle = "rgba(120,60,50,0.35)";
        for (const item9 of [.03, .49, .97]) {
          drawing.fillRect(0, z * item9 - 1, y, 2.5);
        }
        const apply3 = (value6, value7, color2, value8, value9) => [...value6].forEach((item10, index4) => {
          if (item10 !== " ") {
            environmentPaintText(drawing, item10, value8 + index4 * value9 + Math.sin(index4 * 5.3 + value7) * 1.6, z * value7 + Math.sin(index4 * 3.1) * 1.4, value9 * .76, z * .38, {
              color: color2,
              width: "condensed",
              rotate: Math.sin(index4 * 9.7 + value7 * 30) * .03
            });
          }
        });
        apply3("TWO DAWNS + LATE SHOW", .255, boothInk, 70, 54);
        apply3("PLAYS UNTIL 21", .745, "#a8281e", 220, 57);
      }
    });
    addMarqueeBulbs(court, [[-value5 / 2 - 1.75, 3.2, -1.26], [value5 / 2 - 1.75, 3.2, -1.26]], {
      gap: .3,
      r: .045,
      wave: 6,
      survives: .6,
      flat: true
    });
    court.lamps.push({
      at: court.b.world([-4.5, 2.2, .2]),
      color: "#ffcf96",
      power: 9,
      range: 9,
      dir: [-1, -.2, 0],
      angle: 80,
      bounce: 0
    }, {
      at: court.b.world([1, 2.2, .2]),
      color: "#ffcf96",
      power: 9,
      range: 9,
      dir: [-1, -.2, 0],
      angle: 80,
      bounce: 0
    });
  });
}
function addProjectionBooth(court) {
  const value = court.std("metal");
  const value2 = court.b.layer("booth", () => court.surface({
    roughness: .92,
    paint: .35,
    pattern: motelBrick
  }), {
    cast: false
  });
  const value3 = court.b.layer("booth trim", () => court.surface({
    roughness: .5,
    paint: .25
  }), {
    cast: false
  });
  const [, projectorPosition2, projectorPosition3] = projectorPosition;
  value2.box(5, 6.3, 3.6, {
    at: [0, 3.15, projectorPosition3 + 1.95],
    color: "#d8b48c",
    top: "#e6c79c",
    foot: .4
  });
  value3.box(5.8, .24, 4.4, {
    at: [0, 6.42, projectorPosition3 + 1.85],
    color: boothTeal,
    bevel: .04
  });
  value3.box(5.06, .7, 3.66, {
    at: [0, 3.6, projectorPosition3 + 1.95],
    color: boothRed
  });
  const apply = (first, color) => value3.lathe(first, {
    at: [0, projectorPosition2, projectorPosition3 + .12],
    rot: [-Math.PI / 2, 0, 0],
    color,
    sides: 28
  });
  apply([[1.06, 0], [1.06, .16], [.94, .2], [.9, .2]], boothCream);
  apply([[.9, .12], [.9, .52], [.8, .52], [.66, .06], [0, .06]], "#2a1c34");
  value.cyl(.24, .17, .2, {
    at: [0, projectorPosition2, projectorPosition3 + .08],
    rot: [-Math.PI / 2, 0, 0],
    color: "#4a4048",
    sides: 14
  });
  const apply2 = (x, length, z = 0, w = 0) => Array.from({
    length
  }, (first, second) => [z + Math.cos(second / length * 6.2832) * x, w + Math.sin(second / length * 6.2832) * x]);
  const apply3 = (x, y, z, color) => {
    value3.box(.34, y - 6.4, .5, {
      at: [x, (y + 6.4) / 2, projectorPosition3 + 2.1],
      color: scaleColor(boothTeal, .7),
      bevel: .03
    });
    return court.part({
      at: [x, y, projectorPosition3 + 1.6],
      cast: false,
      reflect: false
    }, () => {
      const value6 = court.std("satin");
      const holes = Array.from({
        length: 5
      }, (first, second) => apply2(z * .25, 12, Math.cos(second * 1.2566) * z * .62, Math.sin(second * 1.2566) * z * .62));
      for (const item of [-.19, .19]) {
        value6.prism(apply2(z, 36), .07, {
          at: [0, 0, item],
          color,
          holes,
          crease: 40
        });
      }
      value6.cyl(z * .8, z * .8, .3, {
        at: [0, 0, .15],
        rot: [-Math.PI / 2, 0, 0],
        color: "#2a1c34",
        sides: 22
      });
      value6.cyl(z * .14, z * .14, .56, {
        at: [0, 0, .28],
        rot: [-Math.PI / 2, 0, 0],
        color: boothCream,
        top: boothCream,
        sides: 12
      });
    });
  };
  const value4 = apply3(1.3, 8.3, 1.5, boothRed);
  const value5 = apply3(-1.55, 7.95, 1.12, boothTeal);
  court.onFrame(value6 => {
    value4.rotation.z = value6.time * .6;
    value5.rotation.z = value6.time * .8;
  });
  court.std("glow").sphere(.3, {
    at: [0, projectorPosition2, projectorPosition3 - .02],
    color: scaleColor("#fff2d4", 3.4),
    sides: 14,
    survives: .01
  });
  addHalo(court, [0, projectorPosition2, projectorPosition3 - .5], 3.4, "#ffe6bc", 1.1, {
    survives: .01
  });
  addNeon(court, {
    at: [0, 3.6, projectorPosition3 + .1],
    ry: Math.PI,
    text: "PROJECTION",
    size: .36,
    tube: .018,
    color: "#ffd9a0",
    light: .4
  });
  value3.box(.95, 2.05, .08, {
    at: [-1.6, 1.05, projectorPosition3 + .13],
    color: boothTeal,
    bevel: .02
  });
  addHalo(court, [-1.6, 2.45, projectorPosition3 - .1], .5, "#ffc27a", .6);
  court.lamps.push({
    at: [-1.6, 2.4, projectorPosition3 - .3],
    color: "#ffc27a",
    power: 14,
    range: 9
  });
  court.b.group({
    at: [21.6, 0, 19.2],
    ry: Math.PI + .5
  }, () => {
    for (const item of [-.9, .9]) {
      court.std("wood").box(.14, 2.7, .14, {
        at: [item, 1.3, 0],
        color: "#5a3a34"
      });
    }
    addSign(court, {
      at: [0, 2, .09],
      size: [2.7, 1.05],
      depth: .08,
      edge: "#5a3a34",
      ppm: 90,
      draw: (drawing, y, z) => {
        drawing.fillStyle = "#7d4a34";
        drawing.fillRect(0, 0, y, z);
        drawing.strokeStyle = boothCream;
        drawing.lineWidth = 5;
        drawing.strokeRect(9, 9, y - 18, z - 18);
        environmentPaintText(drawing, "OLD ROUTE 44", y / 2, z * .36, y * .78, z * .32, {
          color: boothCream,
          width: "expanded"
        });
        environmentPaintText(drawing, "MILE 118", y / 2, z * .72, y * .5, z * .22, {
          color: "#e0a030"
        });
      }
    });
  });
}
function addDecorativeLamps(court) {
  const value = court.std("satin");
  const value2 = court.std("metal");
  const value3 = court.std("gloss");
  court.b.group({
    at: [-20.9, 0, -1.2],
    ry: Math.PI / 2
  }, () => {
    const items4 = [[-2.5, 1.32], [2.44, 1.32], [2.4, 1.85], [2.1, 2.4], [1.5, 2.72], [.4, 2.86], [-1, 2.8], [-1.9, 2.5], [-2.4, 1.95]];
    const items5 = [[-2.3, .5], [2.2, .5], [2.42, .9], [2.44, 1.32], [-2.5, 1.32], [-2.46, .9]];
    value3.prism(items4, 2.1, {
      color: boothCream,
      bevel: .1,
      crease: 60
    });
    value3.prism(items5, 2.12, {
      color: boothRed,
      bevel: .06,
      crease: 60
    });
    for (const item2 of [-1.07, 1.07]) {
      value2.box(4.9, .05, .03, {
        at: [-.03, 1.32, item2],
        color: boothChrome
      });
    }
    value.box(.72, 1.72, .05, {
      at: [-1.35, 1.44, 1.06],
      color: boothCream,
      bevel: .03
    });
    value2.torus(.17, .02, {
      at: [-1.35, 1.9, 1.09],
      rot: [Math.PI / 2, 0, 0],
      color: boothChrome,
      sides: 14,
      tube: 4
    });
    addSign(court, {
      at: [.62, 1.86, 1.075],
      size: [1.8, .72],
      kind: "light",
      intensity: .95,
      ppm: 90,
      draw: (drawing, y, z) => {
        drawing.fillStyle = "#ffcf8c";
        drawing.fillRect(0, 0, y, z);
        drawing.fillStyle = "#c9472f";
        for (const item4 of [0, y - 26]) {
          for (let index4 = 0; index4 < 3; index4++) {
            drawing.fillRect(item4 + index4 * 9, 0, 6, z);
          }
        }
        drawing.fillStyle = "#5a2a3a";
        drawing.beginPath();
        drawing.arc(y * .42, z * .44, z * .17, 0, 7);
        drawing.fill();
        drawing.beginPath();
        drawing.ellipse(y * .42, z * 1.02, z * .26, z * .4, 0, 0, 7);
        drawing.fill();
        drawing.fillStyle = "#2f8f88";
        drawing.fillRect(y * .64, z * .52, y * .09, z * .48);
        drawing.fillStyle = "#f7e6c0";
        drawing.fillRect(0, z * .47, y, 3);
        drawing.fillRect(y * .5, 0, 3, z);
      }
    });
    court.std("matte").lathe([[.3, -.12], [.36, -.08], [.36, .08], [.3, .12]], {
      at: [.1, .36, 1],
      rot: [Math.PI / 2, 0, 0],
      color: "#17151a",
      sides: 14
    });
    value2.lathe([[.3, .1], [.16, .06], [.01, .14]], {
      at: [.1, .36, 1],
      rot: [Math.PI / 2, 0, 0],
      color: boothChrome,
      sides: 10
    });
    value2.beam([2.3, .5, 0], [3.4, .46, 0], .09, .09, {
      color: "#3a2c48"
    });
    for (let index3 = 0; index3 < 10; index3++) {
      const value4 = -2.1 + index3 * .44;
      const value5 = value4 + .44;
      const color = index3 % 2 ? boothCream : boothTeal;
      value.patch([value4, 2.12, 2.75], [value5, 2.12, 2.75], [value5, 2.52, 1.02], [value4, 2.52, 1.02], {
        color,
        nu: 1,
        nv: 2
      });
      value.patch([value5, 2.1, 2.75], [value4, 2.1, 2.75], [value4, 2.5, 1.02], [value5, 2.5, 1.02], {
        color: scaleColor(color, .6),
        nu: 1,
        nv: 1
      });
      value.prism([[value4, .02], [value4, -.13], [value4 + .11, -.2], [value5 - .11, -.2], [value5, -.13], [value5, .02]], .015, {
        at: [0, 2.12, 2.76],
        color
      });
    }
    for (const item3 of [-2.05, 2.25]) {
      value2.pipe([item3, 0, 2.7], [item3, 2.12, 2.72], .024, {
        color: "#d8ccc0",
        sides: 6
      });
    }
    court.lamps.push({
      at: court.b.world([.4, 2.3, 1.55]),
      color: "#ffc27a",
      power: 13,
      range: 10
    });
    addHalo(court, [-.5, 2.18, 1.6], .6, "#ffc27a", .55);
  });
  const items = [[-14.7, 3.7, 7.6], [-14.7, 3.7, -7.6]];
  for (const at of items) {
    value2.pipe([at[0], 0, at[2]], at, .04, {
      color: "#d9c49c",
      sides: 7
    });
    value2.sphere(.07, {
      at,
      color: boothGold,
      sides: 8
    });
  }
  const items2 = [-19.8, 2.95, -1.2];
  for (const item of items) {
    addStringLights(court, {
      path: [item, items2],
      sag: .5,
      gap: .62,
      size: .05,
      colors: ["#ffc870", "#ff7a4a", "#ffc870", "#4fe0d0"],
      survives: .5,
      team: 1,
      aura: .8,
      light: 1
    });
  }
  const apply = (x, y, color) => court.b.group({
    at: [x, 0, y],
    ry: Math.PI / 2
  }, () => {
    value.box(.52, .03, .46, {
      at: [0, .4, .04],
      color
    });
    value.box(.52, .5, .03, {
      at: [0, .7, -.24],
      rot: [-.22, 0, 0],
      color: blendColors(color, boothCream, .25)
    });
    for (const item2 of [-.28, .28]) {
      value2.pipe([item2, 0, .28], [item2, .6, -.16], .013, {
        color: "#d8ccc0",
        sides: 4
      });
      value2.pipe([item2, 0, -.28], [item2, .62, .22], .013, {
        color: "#d8ccc0",
        sides: 4
      });
      value2.box(.045, .025, .46, {
        at: [item2, .62, .02],
        color: "#e8dcc4"
      });
    }
  });
  const items3 = [boothTeal, boothRed, boothGold, "#7c5a9a"];
  for (let index = 0; index < 12; index++) {
    apply(-15.5, 5.68 - index * 1.033, items3[index % 4]);
  }
  for (let index2 = 0; index2 < 11; index2++) {
    apply(-16.75, 5.18 - index2 * 1.036, items3[(index2 + 2) % 4]);
  }
  court.b.group({
    at: [-18.4, 0, 9.3]
  }, () => {
    value.cyl(.34, .34, 1, {
      at: [-.5, .86, 0],
      rot: [0, 0, -Math.PI / 2],
      color: "#2a2430",
      sides: 14
    });
    for (const item2 of [-.36, .36]) {
      for (const item3 of [-.22, .22]) {
        value2.pipe([item2, 0, item3 * 1.3], [item2, .7, item3], .02, {
          color: "#4a4048",
          sides: 5
        });
      }
    }
    court.std("glow").box(.8, .02, .4, {
      at: [0, 1.12, 0],
      color: scaleColor("#ff5a1e", 1.6),
      fx: "twinkle",
      survives: 1,
      team: 0
    });
    value.box(.7, .42, .44, {
      at: [1.2, .22, .3],
      color: boothTeal,
      bevel: .03
    });
    value.box(.72, .1, .46, {
      at: [1.2, .47, .3],
      color: boothCream,
      bevel: .03
    });
    addSmoke(court, {
      at: [0, 1.25, 0],
      count: 9,
      velocity: [.35, .9, -.15],
      size: [.2, 1.5],
      life: 6,
      alpha: .16
    });
  });
  addFireGlow(court, [-18.4, 1.35, 9.3], 7);
  addSpeaker(court, {
    at: [-15.2, 0, -8],
    ry: 1.1,
    size: [.7, 1.2, .5],
    color: "#4a2f3e",
    accent: boothTeal
  });
  addSpeaker(court, {
    at: [15.3, 0, -8.6],
    ry: -.7,
    size: [.6, 1, .5],
    color: "#4a2f3e",
    accent: boothRed
  });
}
function buildDriveIn(court) {
  addDriveInWalls(court);
  addSpeakerPosts(court);
  addDecorativeLamps(court);
  addProjectionBooth(court);
}
const mirageFog = "#8f4552";
// Pair the orange fill and rim lights with violet sky light, fog from 34 to 260 metres and a colour grade that warms highlights and cools shadows.
const mirageLook = {
  key: {
    color: "#fff0e6",
    intensity: 2,
    dir: [-.4, .82, .55]
  },
  fill: {
    color: "#ff7a40",
    intensity: .9,
    dir: [.45, .3, -.86]
  },
  hemi: {
    sky: "#8a7acc",
    ground: "#8a5048",
    intensity: 2.45
  },
  fog: {
    color: mirageFog,
    near: 34,
    far: 260
  },
  envIntensity: .4,
  rim: {
    color: "#ff9a62",
    intensity: .7
  },
  exposure: 1.1,
  bloom: {
    strength: .6,
    threshold: .95,
    radius: .7
  },
  grade: {
    ...neutralGrade,
    contrast: 1.04,
    saturation: 1,
    shadowTint: "#3a2468",
    highlightTint: "#ffd6a0",
    split: .14,
    vignette: .3,
    grain: .13
  }
};
const filmTint = {
  value: new Color()
};
const mirageChants = ["NO/BRAKES", "RECAST/THEM ALL", "PARK/AND SHOUT", "ROLL/CREDITS", "THE SEQUEL/IS WORSE", "POPCORN/> YOUR GAME", "TWO/DAWNS", "MATINEE", "HONK FOR/MERCY", "DUST/DEVILS", "ONE MORE/REEL", "STAY/FOR NOVA", "HANK/HAULS", "LATE/SHOW", "SPOILER/YOU LOSE"];
// Build Mirage with seed 1957, set the landmark one metre above screen centre and connect the film, car lights, dust and confetti to match events.
const buildMirage = context => buildCourtFromSpec(context, {
  id: "mirage",
  look: mirageLook,
  seed: 1957,
  landmark: [0, screenLayout.y + 1, screenLayout.z],
  sky: {
    zenith: "#0f1240",
    mid: "#57348c",
    horizon: "#ff7426",
    midAt: .125,
    nadir: "#3a1a24",
    survives: .1,
    glow: {
      color: "#ff5a1e",
      amount: .5,
      height: .28,
      dir: [.42, 0, -.9],
      spread: 3
    },
    stars: .42,
    clouds: [{
      kind: "wisp",
      color: "#ff7a58",
      shade: "#6d3a86",
      rim: "#ffb070",
      rimK: .5,
      amount: .26,
      soft: .5,
      base: .03,
      opacity: .7
    }]
  },
  floor: {
    surface: "asphalt",
    color: "#6e5854",
    size: [96, 84],
    paint: {
      key: {
        color: ticketPalette.key,
        alpha: .96
      },
      inside: {
        color: ticketPalette.day,
        alpha: .95
      },
      outside: {
        color: ticketPalette.out,
        alpha: .95
      },
      border: {
        color: ticketPalette.border,
        alpha: .95
      },
      lines: "#f6e6c8"
    },
    wear: .12,
    lineWear: .12,
    cracks: .16,
    stains: .12,
    scuffs: .2,
    chalk: .12,
    tone: .16,
    sheen: .3,
    mural: {
      draw: paintTicketFloor,
      area: [27.1, 16.3],
      px: 4096,
      opacity: .97,
      wear: .1,
      edges: .32
    },
    glsl: {
      uniforms: {
        uSandC: {
          value: newColor(sandColor)
        },
        uShow: filmTint
      },
      head: "uniform vec3 uSandC, uShow;",
      body: `{
        // Sand comes in from the desert, drifts against the wall and collects in the corners.
        float out0 = max( ax - 14.3, az - 8.9 ), rim0 = max( ax - 12.6, az - 7.2 ), n = kFbm( P * 0.30 + 3.0 ) * 0.75 + kNoise( P * 1.7 ) * 0.25;
        float far0 = smoothstep( 0.5, 14.0, out0 ), drift = smoothstep( 0.4, 2.0, rim0 ) * 0.12 + step( 0.0, out0 ) * ( 0.20 + 0.50 * far0 ), sand = smoothstep( 0.62 - drift, 0.86 - drift, n + ( 0.5 - h ) * 0.10 );
        vec3 sc = uSandC * ( 0.72 + 0.5 * n ) * ( 1.0 + 0.12 * sin( ( P.y * 3.1 + P.x * 0.9 + 3.6 * kNoise( P * 0.45 ) ) * 3.4 ) * ( 1.0 - smoothstep( 0.05, 0.2, foot ) ) );
        sand *= smoothstep( -0.4, 0.9, rim0 ); diffuseColor.rgb = mix( diffuseColor.rgb, sc, sand * mix( 0.55, 0.96, step( 0.0, out0 ) ) ); fRough = mix( fRough, 0.95, sand );
        // Bays for the cars that did not come tonight.
        float bay = kPulse( P.x / 3.05 + 0.5, 0.03, fw.x / 3.05 ) * step( 11.0, az ) * step( az, 16.0 ) * step( 0.0, P.y ) * step( ax, 24.0 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.55, 0.47, 0.40 ), bay * 0.5 * ( 1.0 - sand ) * smoothstep( 0.3, 0.6, h + 0.2 ) );
        // The picture lies on the ground as a soft sheen that changes with the film.
        vec3 e = normalize( vRlWorld - cameraPosition ); vec2 r = vec2( e.x, -e.y ) / max( -e.z, 0.02 ) * ( P.y - ${screenLayout.z.toFixed(1)} ); float bl = 1.6 + 0.16 * ( P.y - ${screenLayout.z.toFixed(1)} );
        float hit = smoothstep( ${(screenLayout.w / 2).toFixed(2)} + bl, ${(screenLayout.w / 2).toFixed(2)} - bl, abs( P.x + r.x ) ) * smoothstep( ${(screenLayout.y - screenLayout.h / 2).toFixed(2)} - bl, ${(screenLayout.y - screenLayout.h / 2).toFixed(2)} + bl, r.y ) * smoothstep( ${(screenLayout.y + screenLayout.h / 2).toFixed(2)} + bl, ${(screenLayout.y + screenLayout.h / 2).toFixed(2)} - bl, r.y ) * step( e.z, 0.0 );
        float fr = 0.03 + 0.5 * pow( 1.0 + e.y, 5.0 ); fEmit += uShow * hit * fr * ( 0.55 + 0.9 * h ) * ( 1.0 - sand * 0.8 ) * 0.36;
      }`
    }
  },
  hoops: driveInHoops,
  crowd: {
    zones: [...carSeats, ...boothAudience, ...oasisCrowd],
    tops: ["#1f7f7c", "#c8502f", "#e3cfa6", "#a86a24", "#3d2f5c", "#7c2a34", "#5a7fa0", "#2a2438", "#d8a03c", "#8d5a7a"],
    bottoms: ["#27324f", "#3b4a6e", "#2a2030", "#5b4034", "#7a6248"],
    accents: ["#f2b03a", "#f0e2c4", "#28b3a8", "#d9512f"],
    garments: {
      shirt: 2.6,
      tee: 2.4,
      jacket: 1.2,
      jersey: 1.2,
      vest: 1,
      tank: 1,
      dress: 1,
      longsleeve: .8,
      hoodie: .8,
      track: .6,
      varsity: .6
    },
    headgear: {
      none: 4.4,
      straw: 1.2,
      cap: 1.6,
      backcap: .7,
      headband: .8,
      scarf: .7,
      durag: .6,
      visor: .5,
      bucket: .5
    },
    legs: {
      pants: 5,
      shorts: 2,
      skirt: 1.2,
      baggy: 1
    },
    signs: Array.from({
      length: 31
    }, (first, second) => mirageChants[second % mirageChants.length]),
    level: .52,
    rim: {
      color: "#ffa860",
      amount: .65
    },
    rush: {
      wall: -8.62,
      high: 4.2
    },
    cast: [{
      who: "climber",
      at: [6.4, 1, -8.93]
    }, {
      who: "climber",
      at: [7.1, .8, -8.93]
    }]
  },
  build(court) {
    const screen = buildScreen(court, mirageFog);
    filmTint.value = screen.tone.value;
    court.onFrame(value => screen.update(value));
    court.on(["dunk", "oop", "poster", "block", "ankles", "score", "win", "steal", "gamePoint", "heat", "tip"], value => screen.event(value));
    const headlights = buildParking(court);
    addOasis(court, headlights);
    headlights.finish(court);
    buildDesert(court);
    buildRoadside(court);
    buildDriveIn(court);
    addDesertSky(court, screen.step);
    addParticles(court, {
      kind: "dust",
      count: 220,
      color: "#ffb27a",
      color2: "#ffe0b8",
      size: .013,
      velocity: [.5, .02, .12]
    });
    for (const item of [-13, 0, 13]) {
      addHaze(court, {
        at: [item, 1.5, -11.9],
        size: [17, 3.2],
        color: "#d98450",
        alpha: .17
      });
    }
    for (const item2 of [-9, 9]) {
      addHaze(court, {
        at: [item2, 2.3, -17.4],
        size: [20, 3.6],
        color: "#c86a52",
        alpha: .2
      });
    }
    const createLightTarget = (x, y, z) => {
      const object3D = new Object3D();
      object3D.position.set(x, y, z);
      court.add(object3D);
      object3D.updateMatrixWorld();
      return object3D;
    };
    const screenSpotlight = court.practical(new SpotLight("#ffffff", 1.5, 0, .62, .9, 0), 0);
    screenSpotlight.position.set(0, 8.5, screenLayout.z + 3);
    screenSpotlight.target = createLightTarget(0, 0, 1);
    const carSpotlights = [-1, 1].map(item3 => {
      const value = court.practical(new SpotLight("#ffd9a0", 1.1, 0, .42, .8, 0), 0);
      value.position.set(item3 * 15, 1.5, -13);
      value.target = createLightTarget(-item3 * 3, .9, 2);
      return value;
    });
    let flashIntensity = 0;
    court.onFrame(value => {
      flashIntensity = headlights.update(value.dt);
      screenSpotlight.color.copy(screen.tone.value);
      screenSpotlight.intensity = 1.25 * screen.power;
      const value2 = 1 - MathUtils.smoothstep(value.lightsOut, .1, .55);
      carSpotlights[0].intensity = carSpotlights[1].intensity = (1.1 + 2.2 * flashIntensity) * value2;
    });
    const confetti = addBurst(court, {
      kind: "confetti",
      from: [[-9, 1.9, -12, 8, 1], [9, 1.9, -12, 8, 1], [16.6, 2.2, -1.5, .8, 5]],
      count: 420,
      colors: ["#ffeec4", "#ffdc8c", "#fff8e6"],
      size: .055,
      velocity: [0, 6.4, 1.2],
      spread: .7,
      life: 2.6
    });
    const dustByBasket = [-1, 1].map(item3 => addBurst(court, {
      kind: "dust",
      from: [[item3 * 11.2, .1, 0, .9, .9]],
      count: 46,
      colors: [blendColors(sandColor, "#ffd0a0", .4)],
      size: .5,
      velocity: [0, 1.4, 0],
      spread: 1.6,
      life: 1.3
    }));
    court.on(["dunk", "oop", "poster"], value => {
      headlights.flash(3);
      confetti.fire(1);
      dustByBasket[value.x < 0 ? 0 : 1].fire(1);
    });
    court.on(["block", "ankles", "steal"], () => headlights.flash(1, .7));
    court.on("score", () => {
      headlights.flash(1, .55);
    });
    court.on("win", () => {
      headlights.flash(8);
      confetti.fire(1);
    });
    court.on("lightsOut", () => {
      headlights.flash(1);
      dustByBasket.forEach(item3 => item3.fire(1));
    });
    court.on("lightsOn", () => {
      headlights.flash(2, .8);
      confetti.fire(.6);
    });
  }
});

export { buildMirage as build }
