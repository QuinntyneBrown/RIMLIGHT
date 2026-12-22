// venue or props. See issues 047.

import { DoubleSide, IcosahedronGeometry, Vector3 } from 'three'
import { appendChunk, modifyShader, varyColor } from '../../render/geometry.js'
import { allocateSign } from '../shared/environment.js'
import { scaleColor } from '../../presentation/focus.js'
import { roundedRectangle, smoothPath } from '../shared/primitives.js'

const groundPosition = position => position.length === 3 ? position : [position[0], 0, position[1]];
// Run the flag, plant or vehicle builder with its local position, yaw, rotation and scale, then restore the parent transform.
const placeProp = (court, transform, build) => court.b.group({
  at: transform.at,
  ry: transform.ry,
  rot: transform.rot,
  scale: transform.scale
}, build);
// Cache a transparent wire layer by pitch, gauge and grid shape so The Icebox can request square mesh instead of diamonds.
function fenceLayer(court, options = {}) {
  const mesh = options.mesh ?? .085;
  const gauge = options.gauge ?? .0075;
  const key = `mesh:${mesh}:${gauge}:${options.square ? 1 : 0}`;
  return court.b.layer(key, () => {
    const value = court.surface({
      roughness: .45,
      metalness: .5,
      paint: .1,
      transparent: true,
      cover: undefined
    });
    value.side = DoubleSide;
    value.forceSinglePass = true;
    value.depthWrite = false;
    value.defines = {
      ...value.defines,
      USE_UV: ""
    };
    const value2 = options.square ? 1 : Math.SQRT2;
    return modifyShader(value, `mesh${options.square ? "S" : "D"}`, material => {
      material.uniforms.uMesh = {
        value: new Vector3(1 / (mesh * value2), gauge / mesh, 0)
      };
      material.fragmentShader = material.fragmentShader.replace(...appendChunk("common", "uniform vec3 uMesh; vec2 kWire;")).replace(...appendChunk("color_fragment", `{
          vec2 q = ${options.square ? "vUv" : "vec2( vUv.x + vUv.y, vUv.x - vUv.y )"} * uMesh.x + uMesh.y * 0.5, fw = max( fwidth( q ), vec2( 1e-4 ) );
          vec2 cv = vec2( kPulse( q.x, uMesh.y, fw.x ), kPulse( q.y, uMesh.y, fw.y ) );
          diffuseColor.a *= 1.0 - ( 1.0 - cv.x ) * ( 1.0 - cv.y );
          if ( diffuseColor.a < 0.004 ) discard;
          // Round wire: the normal turns across its width while it is wide enough to see.
          vec2 t = clamp( fract( q ) / uMesh.y * 2.0 - 1.0, -1.0, 1.0 ) * smoothstep( 1.2, 0.3, fw / uMesh.y ); kWire = cv.x > cv.y ? vec2( t.x, 0.0 ) : vec2( 0.0, t.y );
        }`)).replace(...appendChunk("normal_fragment_maps", `{
          vec3 T = normalize( vec3( kN0.z, 0.0, -kN0.x ) + 1e-4 ), W = ( T * ( kWire.x + kWire.y ) + vec3( 0.0, 1.0, 0.0 ) * ( kWire.x - kWire.y ) ) * 0.8;
          normal = normalize( normal + ( viewMatrix * vec4( W, 0.0 ) ).xyz );
        }`));
    });
  }, {
    uv: true,
    renderOrder: 2,
    seg: 1
  });
}
// Place posts and mesh along the fences at The Underline, measuring dips by cumulative horizontal distance and omitting spans of nonpositive height.
function addFence(court, options) {
  const height = options.h ?? 3;
  const metal = court.std("metal");
  const mesh = fenceLayer(court, options);
  const color = options.color ?? "#4a5158";
  const postRadius = options.post ?? .035;
  const path = options.path.map(groundPosition);
  let distanceAlongPath = 0;
  for (let index = 0; index < path.length - 1; index++) {
    const at = path[index];
    const value = path[index + 1];
    const distance = Math.hypot(value[0] - at[0], value[2] - at[2]);
    const ry = Math.atan2(-(value[2] - at[2]), value[0] - at[0]);
    const seen = new Set([0, distance]);
    const maxValue = Math.max(1, Math.round(distance / (options.spacing ?? 2.4)));
    for (let index2 = 1; index2 < maxValue; index2++) {
      seen.add(index2 / maxValue * distance);
    }
    for (const item of options.dips ?? []) {
      for (const item2 of [item.from - distanceAlongPath, item.to - distanceAlongPath]) {
        if (item2 > .05 && item2 < distance - .05) {
          seen.add(item2);
        }
      }
    }
    const values = [...seen].sort((left, right) => left - right).filter((item3, index3, item4) => index3 === 0 || item3 - item4[index3 - 1] > .25 || item3 === distance);
    const distanceAlongPath2 = distanceAlongPath;
    const apply = value2 => options.dips?.find(value3 => value2 > value3.from - .01 && value2 < value3.to + .01)?.h ?? height;
    const ratio = (value[1] - at[1]) / distance;
    court.b.group({
      at,
      ry
    }, () => {
      for (let index3 = 0; index3 < values.length; index3++) {
        const value2 = values[index3];
        const value3 = index3 > 0 ? apply(distanceAlongPath2 + (values[index3 - 1] + value2) / 2) : 0;
        const value4 = index3 < values.length - 1 ? apply(distanceAlongPath2 + (values[index3 + 1] + value2) / 2) : 0;
        const maxValue2 = Math.max(value3, value4);
        const value5 = ratio * value2;
        if (maxValue2 > 0 && (index3 < values.length - 1 || index === path.length - 2)) {
          metal.cyl(postRadius, postRadius, maxValue2 + .05, {
            at: [value2, value5 - .02, 0],
            color,
            sides: 8,
            cap: "none",
            foot: .4
          });
          metal.sphere(postRadius * 1.25, {
            at: [value2, value5 + maxValue2 + .05, 0],
            color,
            sides: 8
          });
          if (options.crown) {
            metal.pipe([value2, value5 + maxValue2, 0], [value2, value5 + maxValue2 + .42, -.3], postRadius * .5, {
              color,
              sides: 6
            });
          }
        }
        if (index3 === values.length - 1 || value4 <= 0) {
          continue;
        }
        const value6 = values[index3 + 1];
        const value7 = value6 - value2;
        const value8 = ratio * value6;
        mesh.patch([value2, value5 + .04, 0], [value6, value8 + .04, 0], [value6, value8 + value4, 0], [value2, value5 + value4, 0], {
          color: options.wire ?? "#a9b3ba",
          rect: [value2, .04, value6, value4],
          seg: 1.1
        });
        metal.pipe([value2, value5 + value4, 0], [value6, value8 + value4, 0], postRadius * .8, {
          color,
          sides: 7,
          cap: false
        });
        metal.pipe([value2, value5 + .07, 0], [value6, value8 + .07, 0], postRadius * .45, {
          color,
          sides: 5,
          cap: false
        });
        if (options.mid && options.mid < value4) {
          metal.pipe([value2, value5 + options.mid, 0], [value6, value8 + options.mid, 0], postRadius * .6, {
            color,
            sides: 6,
            cap: false
          });
        }
        if (options.crown) {
          for (const item3 of [.45, .95]) {
            metal.pipe([value2, value5 + value4 + .42 * item3, -.3 * item3], [value6, value8 + value4 + .42 * item3, -.3 * item3], .006, {
              color: options.wire ?? "#a9b3ba",
              sides: 4,
              cap: false
            });
          }
        }
        if (options.tarp) {
          const tarp = options.tarp;
          const value9 = tarp.y ?? .08;
          const art = tarp.art;
          const value10 = art ? allocateSign(court, {
            size: [value7, tarp.h],
            ppm: 170,
            draw: (x, y, z) => art(x, y, z, (distanceAlongPath2 + value2) * 100)
          }) : null;
          const value11 = value10 ? value10.layer : court.std("cloth");
          const [value12, value13, value14, value15] = value10 ? value10.rect : [0, 0, value7, tarp.h];
          const apply2 = value18 => Math.sin(value18 * 7.3 + index3 * 2.1 + index) * .018 + Math.sin(value18 * 17.1 + index3) * .007;
          value11.begin({
            color: value10 ? "#ffffff" : varyColor(tarp.color, court.rng, .004, .02, .012),
            foot: .35
          }, value5 + value9, value5 + value9 + tarp.h);
          const maxValue3 = Math.max(4, Math.round(value7 / .16));
          const vertexCount = value11.vertexCount;
          for (let index4 = 0; index4 <= maxValue3; index4++) {
            const ratio2 = index4 / maxValue3;
            const value16 = Math.abs(Math.sin(ratio2 * Math.PI * 4)) * .018;
            for (const item4 of [0, 1]) {
              const value17 = .035 + apply2(ratio2 * value7) * (item4 ? .4 : 1.4);
              value11.v(value2 + value7 * ratio2, ratio * (value2 + value7 * ratio2) + value9 + item4 * (tarp.h - value16), value17, -Math.cos(ratio2 * value7 * 7.3 + index3 * 2.1 + index) * .13, .02, 1, value12 + (value14 - value12) * ratio2, value13 + (value15 - value13) * item4);
            }
          }
          for (let index5 = 0; index5 < maxValue3; index5++) {
            value11.quad(vertexCount + index5 * 2, vertexCount + index5 * 2 + 2, vertexCount + index5 * 2 + 3, vertexCount + index5 * 2 + 1);
          }
          value11.end();
        }
      }
    });
    distanceAlongPath += distance;
  }
}
// Space posts by 3D segment length, skipping the first post after each joint to avoid duplicates on paths such as the railings at The Deep End.
function addRailing(court, options) {
  const height = options.h ?? 1.05;
  const color = options.color ?? "#3a4048";
  const radius = options.r ?? .032;
  const metal = court.std("metal");
  const path = options.path.map(groundPosition);
  const style = options.style ?? "lines";
  for (let index = 0; index < path.length - 1; index++) {
    const value = path[index];
    const value2 = path[index + 1];
    const distance = Math.hypot(value2[0] - value[0], value2[1] - value[1], value2[2] - value[2]);
    const maxValue = Math.max(1, Math.round(distance / (options.spacing ?? 1.8)));
    const apply = (first, second) => [value[0] + (value2[0] - value[0]) * first, value[1] + (value2[1] - value[1]) * first + second, value[2] + (value2[2] - value[2]) * first];
    for (let index2 = index ? 1 : 0; index2 <= maxValue; index2++) {
      metal.pipe(apply(index2 / maxValue, 0), apply(index2 / maxValue, height), radius * .95, {
        color,
        sides: 8,
        foot: .4
      });
    }
    metal.pipe(apply(0, height), apply(1, height), radius, {
      color,
      sides: 8
    });
    if (style === "lines") {
      for (const item of [.33, .66]) {
        metal.pipe(apply(0, height * item), apply(1, height * item), radius * .65, {
          color,
          sides: 6,
          cap: false
        });
      }
    }
    if (style === "cable") {
      for (let index3 = .14; index3 < height - .05; index3 += .14) {
        metal.pipe(apply(0, index3), apply(1, index3), .006, {
          color: "#aab2b8",
          sides: 4,
          cap: false
        });
      }
    }
    if (style === "bars") {
      metal.pipe(apply(0, .1), apply(1, .1), radius * .6, {
        color,
        sides: 6,
        cap: false
      });
      const rounded = Math.round(distance / .13);
      for (let index4 = 1; index4 < rounded; index4++) {
        metal.pipe(apply(index4 / rounded, .1), apply(index4 / rounded, height), .009, {
          color,
          sides: 4,
          cap: false
        });
      }
    }
    if (style === "glass") {
      court.std("glass").patch(apply(0, .08), apply(1, .08), apply(1, height - .06), apply(0, height - .06), {
        color: "#bfe0e6"
      });
    }
    if (style === "planks") {
      for (const item2 of [.2, .5, .8]) {
        court.std("wood").beam(apply(0, height * item2), apply(1, height * item2), .035, .13, {
          color: varyColor(color, court.rng),
          bevel: .006
        });
      }
    }
  }
}
// Reuse a surface layer for city walls and shutters by pattern and finish, with default roughness determined by the pattern kind.
function patternLayer(court, pattern, options = {}) {
  const key = `pat:${pattern.kind}:${pattern.size?.join() ?? ""}:${pattern.gap ?? ""}:${pattern.gapColor ?? ""}:${pattern.vary ?? ""}:${options.roughness ?? ""}:${options.metalness ?? ""}:${options.streaks ? `${options.streaks.color}${options.streaks.amount}` : ""}`;
  const defaultRoughness = pattern.kind === "tile" ? .22 : pattern.kind === "corrugated" || pattern.kind === "shutter" || pattern.kind === "panel" || pattern.kind === "plate" ? .5 : .92;
  return court.b.layer(key, () => court.surface({
    roughness: options.roughness ?? defaultRoughness,
    metalness: options.metalness ?? 0,
    paint: .35,
    pattern,
    streaks: options.streaks
  }), {
    uv: !!pattern.uv,
    cast: true
  });
}
// Orient the walls at Nine Clouds along each segment in the XZ plane, using its starting elevation and adding a cap by default.
function addWall(court, options) {
  const from = groundPosition(options.from);
  const to = groundPosition(options.to);
  const length = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const thickness = options.d ?? .3;
  const wallLayer = options.pattern ? patternLayer(court, options.pattern, {
    streaks: options.streaks
  }) : court.std("matte");
  court.b.group({
    at: [(from[0] + to[0]) / 2, from[1], (from[2] + to[2]) / 2],
    ry: Math.atan2(-(to[2] - from[2]), to[0] - from[0])
  }, () => {
    wallLayer.box(length, options.h, thickness, {
      at: [0, options.h / 2, 0],
      color: options.color ?? "#8a7f78",
      top: options.top,
      foot: options.foot ?? .35,
      bevel: options.bevel,
      skip: "-y",
      seg: 1.2
    });
    if (options.cap !== false) {
      court.std("matte").box(length + .06, .09, thickness + .1, {
        at: [0, options.h + .045, 0],
        color: options.cap ?? scaleColor(options.color ?? "#8a7f78", .8),
        bevel: .02
      });
    }
  });
}
// Build open treads or a solid flight with optional rails for The Underline and return the total rise and run in that order.
function addStairs(court, options) {
  const rise = options.rise ?? .17;
  const run = options.run ?? .3;
  const steps = options.steps;
  const color = options.color ?? "#8b8782";
  const totalRise = steps * rise;
  const totalRun = steps * run;
  placeProp(court, options, () => {
    if (options.style === "open") {
      const value = court.std("metal");
      for (const item of [-options.w / 2, options.w / 2]) {
        value.beam([item, .05, .1], [item, totalRise, -totalRun], .05, .28, {
          color,
          bevel: .01
        });
      }
      for (let index = 0; index < steps; index++) {
        value.box(options.w, .045, run + .03, {
          at: [0, (index + 1) * rise - .02, -(index + .5) * run],
          color: options.edge ?? scaleColor(color, 1.25),
          bevel: .008
        });
      }
    } else {
      const items = [[0, 0]];
      for (let index2 = 0; index2 < steps; index2++) {
        items.push([-index2 * run, (index2 + 1) * rise], [-(index2 + 1) * run, (index2 + 1) * rise]);
      }
      items.push([-totalRun, 0]);
      court.std("matte").prism(items, options.w, {
        ry: -Math.PI / 2,
        color,
        crease: 10,
        seg: 1
      });
      if (options.edge) {
        for (let index3 = 0; index3 < steps; index3++) {
          court.std("matte").box(options.w, .012, .05, {
            at: [0, (index3 + 1) * rise + .004, -index3 * run - .03],
            color: options.edge
          });
        }
      }
    }
    if (options.rail !== false) {
      const value2 = court.std("metal");
      const color2 = options.rail ?? "#3a4048";
      for (const item2 of [-options.w / 2 + .05, options.w / 2 - .05]) {
        value2.tube(smoothPath([[item2, .02, .18], [item2, .9, .18], [item2, 1.02, .02], [item2, totalRise + 1, -totalRun + .1], [item2, totalRise + 1, -totalRun - .35]], 22), .026, {
          color: color2,
          sides: 7
        });
        const maxValue = Math.max(2, Math.round(totalRun / 1.3));
        for (let index4 = 1; index4 <= maxValue; index4++) {
          const ratio = index4 / maxValue;
          value2.pipe([item2, totalRise * ratio - .05, -totalRun * ratio + .12], [item2, totalRise * ratio + .96, -totalRun * ratio + .12], .018, {
            color: color2,
            sides: 6
          });
        }
      }
    }
  });
  return [totalRise, totalRun];
}
// Build the Glasshouse crate with slatted wooden sides or switch to a molded body with three vent strips per side for plastic crates.
function addCrate(court, options = {}) {
  const [width, height, depth] = options.size ?? [.6, .42, .42];
  const color = options.color ?? "#a8763f";
  placeProp(court, options, () => {
    if (options.plastic) {
      const value = court.std("satin");
      value.box(width, height, depth, {
        at: [0, height / 2, 0],
        color,
        bevel: .025,
        jitter: .1
      });
      for (const item of [1, -1]) {
        for (let index = 0; index < 3; index++) {
          value.box(width * .86, height * .13, .012, {
            at: [0, height * (.24 + index * .26), item * (depth / 2 + .002)],
            color: scaleColor(color, .45)
          });
        }
        for (let index2 = 0; index2 < 3; index2++) {
          value.box(.012, height * .13, depth * .8, {
            at: [item * (width / 2 + .002), height * (.24 + index2 * .26), 0],
            color: scaleColor(color, .45)
          });
        }
      }
      return;
    }
    const value2 = court.std("wood");
    const maxValue = Math.max(2, Math.round(height / .14));
    for (const [ry, item2, item3] of [[0, width, depth], [Math.PI, width, depth], [Math.PI / 2, depth, width], [-Math.PI / 2, depth, width]]) {
      court.b.group({
        ry
      }, () => {
        for (let index3 = 0; index3 < maxValue; index3++) {
          value2.box(item2, height / maxValue - .012, .018, {
            at: [0, height * (index3 + .5) / maxValue, item3 / 2],
            color,
            jitter: .18,
            bevel: .004,
            seg: 9
          });
        }
        for (const item4 of [-item2 / 2 + .03, item2 / 2 - .03]) {
          value2.box(.05, height, .022, {
            at: [item4, height / 2, item3 / 2 + .018],
            color: scaleColor(color, .85),
            bevel: .004,
            seg: 9
          });
        }
      });
    }
    value2.box(width - .03, .02, depth - .03, {
      at: [0, height - .05, 0],
      color: scaleColor(color, .5),
      seg: 9
    });
  });
}
// Revolve a ribbed drum profile and extend its inside wall for open drums such as those at The Icebox.
function addBarrel(court, options = {}) {
  const height = options.h ?? .88;
  const radius = options.r ?? .29;
  const color = options.color ?? "#2f5d54";
  placeProp(court, options, () => {
    const value = court.std("metal");
    const items = [[radius * .96, 0], [radius, .02], [radius, height * .33 - .02], [radius * 1.035, height * .33], [radius, height * .33 + .02], [radius, height * .66 - .02], [radius * 1.035, height * .66], [radius, height * .66 + .02], [radius, height - .02], [radius * 1.02, height - .01], [radius * 1.02, height], [radius * .95, height], [radius * .93, height - .02]];
    if (options.open) {
      items.push([radius * .92, height * .2]);
    }
    value.lathe(items, {
      color,
      foot: .5,
      sides: 20
    });
    if (!options.open) {
      value.disc(radius * .94, {
        at: [0, height - .02, 0],
        color: scaleColor(color, .85)
      });
      value.cyl(.03, .03, .02, {
        at: [radius * .6, height - .02, 0],
        color: "#5a5f63",
        sides: 8
      });
    }
    if (options.accent) {
      value.lathe([[radius * 1.004, height * .42], [radius * 1.004, height * .58]], {
        color: options.accent,
        sides: 20
      });
    }
  });
}
// Surround the tapered bin at Saltwater Pier with fourteen metal ribs and finish the lid with a dark opening.
function addTrashBin(court, options = {}) {
  const color = options.color ?? "#2c3a36";
  placeProp(court, options, () => {
    const value = court.std("metal");
    value.lathe([[.23, 0], [.27, .75], [.29, .76], [.29, .8]], {
      color,
      foot: .5,
      sides: 14
    });
    for (let index = 0; index < 14; index++) {
      const value2 = index / 14 * 6.283;
      value.beam([Math.sin(value2) * .245, .05, Math.cos(value2) * .245], [Math.sin(value2) * .285, .74, Math.cos(value2) * .285], .03, .012, {
        color: scaleColor(color, 1.25)
      });
    }
    value.lathe([[.3, .8], [.3, .84], [.22, .95], [.1, .98]], {
      color: options.accent ?? scaleColor(color, .8),
      sides: 14
    });
    value.disc(.1, {
      at: [0, .98, 0],
      color: "#0c0d0f"
    });
  });
}
// Set four wooden seat slats on two bent metal supports for benches at Lantern Row and omit the back when requested.
function addBench(court, options = {}) {
  const width = options.w ?? 1.8;
  const color = options.color ?? "#8a5a33";
  placeProp(court, options, () => {
    const value = court.std("wood");
    const value2 = court.std("metal");
    for (let index = 0; index < 4; index++) {
      value.box(width, .035, .095, {
        at: [0, .45, -.16 + index * .108],
        color,
        jitter: .12,
        bevel: .008
      });
    }
    if (options.back !== false) {
      for (let index2 = 0; index2 < 3; index2++) {
        value.box(width, .09, .03, {
          at: [0, .6 + index2 * .12, -.27 - index2 * .03],
          rot: [-.22, 0, 0],
          color,
          jitter: .12,
          bevel: .008
        });
      }
    }
    for (const item of [-width / 2 + .2, width / 2 - .2]) {
      value2.tube(smoothPath([[item, .01, .2], [item, .42, .18], [item, .43, -.2], [item, .01, -.28]], 14), .02, {
        color: options.accent ?? "#24272c",
        sides: 6
      });
      if (options.back !== false) {
        value2.pipe([item, .42, -.2], [item, .94, -.36], .018, {
          color: options.accent ?? "#24272c",
          sides: 6
        });
      }
    }
  });
}
// Build the traffic cones at The Underline from a square base and three tapered sections with a contrasting middle band.
function addTrafficCone(court, options = {}) {
  placeProp(court, options, () => {
    const value = court.std("satin");
    const color = options.color ?? "#ff5a1f";
    value.box(.36, .03, .36, {
      at: [0, .015, 0],
      color: "#1c1b1f",
      bevel: .01
    });
    value.lathe([[.13, .03], [.1, .2]], {
      color,
      sides: 12
    });
    value.lathe([[.1, .2], [.075, .36]], {
      color: options.accent ?? "#f0ece2",
      sides: 12
    });
    value.lathe([[.075, .36], [.03, .62], [.02, .63]], {
      color,
      sides: 12
    });
  });
}
// Use the double speaker layout in the van only when the cone count is two by default or request and the cabinet height exceeds 1.2 times its width.
function addSpeaker(court, options = {}) {
  const [width, height, depth] = options.size ?? [.62, 1, .5];
  const color = options.color ?? "#191a1f";
  const accent = options.accent ?? "#c9a24a";
  placeProp(court, options, () => {
    const value = court.std("satin");
    value.box(width, height, depth, {
      at: [0, height / 2, 0],
      color,
      bevel: .02
    });
    const value2 = (options.cones ?? 2) === 2 && height > width * 1.2;
    const value3 = value2 ? [height * .29, height * .68] : [height * .42];
    for (const item of value3) {
      const minValue = Math.min(width * .4, height / (value2 ? 2 : 1) * .38);
      court.b.group({
        at: [0, item, depth / 2],
        rot: [Math.PI / 2, 0, 0]
      }, () => {
        value.lathe([[minValue * 1.06, 0], [minValue * 1.06, .02], [minValue * .95, .025], [minValue * .9, .01]], {
          color: accent,
          sides: 24
        });
        value.lathe([[minValue * .9, .012], [minValue * .84, .022], [minValue * .76, .012], [minValue * .32, -.07]], {
          color: "#26272d",
          sides: 24
        });
        value.sphere(minValue * .34, {
          at: [0, -.07, 0],
          scale: [1, .5, 1],
          color: "#101114",
          sides: 14
        });
      });
    }
    if (value2) {
      value.box(width * .72, .045, .02, {
        at: [0, height * .485, depth / 2 + .004],
        color: "#08080a",
        bevel: .006
      });
    }
    for (const item2 of [-1, 1]) {
      for (const item3 of [0, 1]) {
        court.std("metal").box(.06, .06, .06, {
          at: [item2 * (width / 2 - .02), .03 + item3 * (height - .06), depth / 2 - .02],
          color: "#80858c",
          bevel: .01
        });
      }
    }
    value.box(.02, .035, .2, {
      at: [width / 2 + .01, height * .72, 0],
      color: "#3a3c43",
      bevel: .008
    });
  });
}
// Build the portable stereo at The Underline with two drivers, a handle, an antenna and a beat-driven indicator.
function addBoombox(court, options = {}) {
  const color = options.color ?? "#b8bcc2";
  placeProp(court, options, () => {
    const value = court.std("satin");
    value.box(.62, .3, .17, {
      at: [0, .15, 0],
      color,
      bevel: .02
    });
    for (const item of [-.19, .19]) {
      value.cyl(.115, .115, .012, {
        at: [item, .13, .085],
        rot: [Math.PI / 2, 0, 0],
        color: "#17181c",
        sides: 20
      });
      value.torus(.116, .008, {
        at: [item, .13, .095],
        rot: [Math.PI / 2, 0, 0],
        color: options.accent ?? "#ff5a3a",
        sides: 24,
        tube: 5
      });
    }
    value.box(.14, .09, .01, {
      at: [0, .1, .088],
      color: "#1b1d24"
    });
    value.box(.5, .045, .01, {
      at: [0, .265, .088],
      color: "#1b1d24"
    });
    court.std("glow").box(.1, .02, .004, {
      at: [-.08, .265, .095],
      color: "#7aff9a",
      fx: "beat",
      survives: 1
    });
    court.std("metal").tube(smoothPath([[-.25, .29, 0], [-.24, .4, 0], [.24, .4, 0], [.25, .29, 0]], 12), .012, {
      color: "#6a6e76",
      sides: 6
    });
    court.std("metal").pipe([.27, .3, -.05], [.42, .72, -.08], .004, {
      color: "#c9ced6",
      sides: 4
    });
  });
}
// Support the wooden tabletop on four splayed legs for Glasshouse and add a fabric skirt when requested.
function addTable(court, options = {}) {
  const width = options.w ?? 1.5;
  const depth = options.d ?? .7;
  const height = options.h ?? .76;
  placeProp(court, options, () => {
    court.std("wood").box(width, .04, depth, {
      at: [0, height, 0],
      color: options.color ?? "#9a6b3f",
      bevel: .008
    });
    for (const item of [-1, 1]) {
      for (const item2 of [-1, 1]) {
        court.std("metal").pipe([item * (width / 2 - .08), height, item2 * (depth / 2 - .06)], [item * (width / 2 - .02), 0, item2 * (depth / 2 - .02)], .015, {
          color: "#2a2c31",
          sides: 5
        });
      }
    }
    if (options.cloth) {
      court.std("matte").box(width + .05, height * .55, depth + .05, {
        at: [0, height * .75 + .02, 0],
        color: options.cloth,
        foot: .35,
        bevel: .02,
        skip: "-y"
      });
    }
  });
}
// Arrange four legs beneath a round seat and add the curved back requested by Glasshouse.
function addStool(court, options = {}) {
  const height = options.h ?? .45;
  const color = options.color ?? "#c23b2a";
  placeProp(court, options, () => {
    const value = court.std("satin");
    value.cyl(.17, .17, .035, {
      at: [0, height - .03, 0],
      color,
      sides: 14,
      bevel: .012
    });
    for (let index = 0; index < 4; index++) {
      const value2 = index * 1.571 + .785;
      value.pipe([Math.sin(value2) * .12, height - .03, Math.cos(value2) * .12], [Math.sin(value2) * .19, 0, Math.cos(value2) * .19], .012, {
        color: options.accent ?? scaleColor(color, .7),
        sides: 5
      });
    }
    if (options.back) {
      value.tube(smoothPath([[-.15, height, -.1], [-.16, height + .35, -.17], [0, height + .42, -.19], [.16, height + .35, -.17], [.15, height, -.1]], 14), .014, {
        color,
        sides: 6
      });
    }
  });
}
// Alternate two fabric colors around the ribs of the tilted canopy used at The Deep End.
function addUmbrella(court, options = {}) {
  const radius = options.r ?? 1.3;
  const height = options.h ?? 2.3;
  const ribs = options.ribs ?? 8;
  const colors = [options.color ?? "#d8442c", options.accent ?? "#f0e6d2"];
  placeProp(court, options, () => {
    court.std("metal").pipe([0, 0, 0], [0, height, 0], .022, {
      color: "#c8c2b4",
      sides: 7
    });
    court.std("matte").cyl(.22, .18, .1, {
      color: "#4a4742",
      sides: 12
    });
    const value = court.std("cloth");
    court.b.group({
      at: [0, height, 0],
      rot: [options.tilt ?? 0, 0, 0]
    }, () => {
      for (let index = 0; index < ribs; index++) {
        const value2 = index / ribs * 6.2832;
        const value3 = (index + 1) / ribs * 6.2832;
        const ratio = (value2 + value3) / 2;
        const apply = (x, y, z) => [Math.sin(x) * radius * y, z, Math.cos(x) * radius * y];
        const color = colors[index % 2];
        const items = [Math.sin(ratio), 2.2, Math.cos(ratio)];
        value.begin({
          color
        }, -.6, 0);
        const apply2 = value14 => value.v(value14[0], value14[1], value14[2], items[0], items[1], items[2]);
        const value4 = apply2([0, .02, 0]);
        const value5 = apply2(apply(value2, .5, -.13));
        const value6 = apply2(apply(ratio, .48, -.14));
        const value7 = apply2(apply(value3, .5, -.13));
        const value8 = apply2(apply(value2, 1, -.42));
        const value9 = apply2(apply(ratio, .95, -.44));
        const value10 = apply2(apply(value3, 1, -.42));
        const value11 = apply2(apply(value2, 1, -.56));
        const value12 = apply2(apply(ratio, .955, -.54));
        const value13 = apply2(apply(value3, 1, -.56));
        value.tri(value4, value5, value6);
        value.tri(value4, value6, value7);
        value.quad(value5, value8, value9, value6);
        value.quad(value6, value9, value10, value7);
        value.quad(value8, value11, value12, value9);
        value.quad(value9, value12, value13, value10);
        value.end();
      }
    });
  });
}
// Stack tires at Mirage Drive-In with independent seeded offsets in X and Z and reserve the accent color for the top tire.
function addTires(court, options = {}) {
  const radius = options.r ?? .32;
  placeProp(court, options, () => {
    for (let index = 0; index < (options.n ?? 3); index++) {
      court.std("matte").lathe([[radius * .58, .02], [radius * .9, 0], [radius, .04], [radius, .17], [radius * .9, .21], [radius * .58, .19], [radius * .55, .105], [radius * .58, .02]], {
        at: [court.rng.gauss() * .025, index * .205, court.rng.gauss() * .025],
        color: index === (options.n ?? 3) - 1 && options.accent ? options.accent : options.color ?? "#1d1c20",
        jitter: .15,
        sides: 20
      });
    }
  });
}
// Lay six upper and three lower boards on nine wooden spacers for pallets at The Icebox.
function addPallet(court, options = {}) {
  placeProp(court, options, () => {
    const value = court.std("wood");
    const color = options.color ?? "#a8814f";
    for (const item of [.012, .13]) {
      for (let index = 0; index < (item > .1 ? 6 : 3); index++) {
        value.box(1.2, .02, .1, {
          at: [0, item, item > .1 ? -.35 + index * .14 : -.35 + index * .35],
          color,
          jitter: .2,
          seg: 9
        });
      }
    }
    for (const item2 of [-.53, 0, .53]) {
      for (const item3 of [-.35, 0, .35]) {
        value.box(.12, .09, .1, {
          at: [item2, .07, item3],
          color,
          jitter: .2,
          seg: 9
        });
      }
    }
  });
}
// Fill the illuminated display at Mirage Drive-In with four rows of six cans, picking each color from the court generator.
function addVendingMachine(court, options = {}) {
  const color = options.color ?? "#b8322a";
  placeProp(court, options, () => {
    court.std("satin").box(.92, 1.86, .72, {
      at: [0, .96, 0],
      color,
      bevel: .03
    });
    court.std("satin").box(.84, .08, .6, {
      at: [0, .04, 0],
      color: "#17171b"
    });
    const value = court.std("glow");
    value.box(.62, 1, .01, {
      at: [-.1, 1.24, .362],
      color: scaleColor(options.glow ?? "#eaf6ff", .55),
      survives: .25
    });
    for (let index = 0; index < 4; index++) {
      for (let index2 = 0; index2 < 6; index2++) {
        court.std("gloss").cyl(.034, .034, .14, {
          at: [-.36 + index2 * .103, .8 + index * .24, .372],
          color: court.rng.pick(["#e8442c", "#f0e6d2", "#2f8f7a", "#e8b13a", "#3d6fb0"]),
          sides: 8
        });
      }
    }
    value.box(.12, .2, .01, {
      at: [.34, 1.3, .364],
      color: "#9adfff",
      survives: .6
    });
    court.std("satin").box(.6, .18, .02, {
      at: [-.1, .42, .36],
      color: "#101014",
      bevel: .01
    });
    value.box(.84, .16, .012, {
      at: [0, 1.8, .362],
      color: scaleColor(options.accent ?? "#ffd27a", 1.6),
      survives: .3
    });
  });
}
// Add a metal housing, fan grille and two mounting feet to the window units used by the city facade builder.
function addAirConditioner(court, options = {}) {
  const [width, height, depth] = options.size ?? [.85, .6, .36];
  placeProp(court, options, () => {
    const value = court.std("metal");
    const color = options.color ?? "#b9b4aa";
    value.box(width, height, depth, {
      at: [0, height / 2, 0],
      color,
      jitter: .12,
      bevel: .015,
      foot: .3,
      seg: 9
    });
    value.cyl(height * .38, height * .38, .012, {
      at: [-width * .14, height / 2, depth / 2],
      rot: [Math.PI / 2, 0, 0],
      color: "#26282c",
      sides: 16
    });
    for (let index = 0; index < 4; index++) {
      value.box(height * .74, .012, .012, {
        at: [-width * .14, height / 2, depth / 2 + .015],
        rot: [0, 0, index * .785],
        color: scaleColor(color, .8)
      });
    }
    for (const item of [-width / 2 + .1, width / 2 - .1]) {
      value.box(.05, .05, depth * 1.05, {
        at: [item, -.02, -.02],
        color: "#4a4c50",
        seg: 9
      });
    }
  });
}
// Raise a plank tank on four braced legs and wrap it in three metal bands for city rooftops and Nine Clouds.
function addWaterTower(court, options = {}) {
  const radius = options.r ?? 1.3;
  const height = options.h ?? 2.4;
  const legs = options.legs ?? 2;
  placeProp(court, options, () => {
    const value = court.std("metal");
    for (let index = 0; index < 4; index++) {
      const value2 = index * 1.571 + .785;
      value.pipe([Math.sin(value2) * radius * .85, 0, Math.cos(value2) * radius * .85], [Math.sin(value2) * radius * .75, legs, Math.cos(value2) * radius * .75], .07, {
        color: "#2b2a2e",
        sides: 5
      });
    }
    for (let index2 = 0; index2 < 4; index2++) {
      const value3 = index2 * 1.571 + .785;
      const value4 = value3 + 1.571;
      value.pipe([Math.sin(value3) * radius * .84, legs * .1, Math.cos(value3) * radius * .84], [Math.sin(value4) * radius * .76, legs * .95, Math.cos(value4) * radius * .76], .025, {
        color: "#2b2a2e",
        sides: 4
      });
    }
    patternLayer(court, {
      kind: "plank",
      size: [.2, 9],
      uv: true
    }).cyl(radius, radius * .96, height, {
      at: [0, legs, 0],
      color: options.color ?? "#7a5236",
      sides: 18,
      foot: .3,
      seg: 2
    });
    for (const item of [.2, .5, .8]) {
      value.lathe([[radius * 1.01, 0], [radius * 1.01, .05]], {
        at: [0, legs + height * item, 0],
        color: "#3a3532",
        sides: 18
      });
    }
    court.std("matte").lathe([[radius * 1.08, 0], [radius * .5, .45], [.02, .75]], {
      at: [0, legs + height, 0],
      color: options.accent ?? "#4a3a32",
      sides: 18
    });
  });
}
// Fill a round or rectangular planter for Nine Clouds and return 88 percent of its height as the planting level.
function addPlanter(court, options = {}) {
  const [width, height, depth] = options.size ?? [1.6, .5, .55];
  const color = options.color ?? "#9a9389";
  placeProp(court, options, () => {
    const value = court.std("matte");
    if (options.round) {
      value.lathe([[width * .34, 0], [width * .5, height * .92], [width * .52, height], [width * .45, height], [width * .44, height * .9]], {
        color,
        foot: .4,
        sides: 20
      });
    } else {
      court.b.group({
        rot: [-Math.PI / 2, 0, 0],
        at: [0, height / 2, 0]
      }, () => value.prism(roundedRectangle(width, depth, Math.min(width, depth) * .18), height, {
        color,
        bevel: .02,
        holes: [[...roundedRectangle(width - .12, depth - .12, Math.min(width, depth) * .12)].reverse()],
        foot: 0
      }));
    }
    if (options.round) {
      value.cyl(width * .46, width * .46, .04, {
        at: [0, height * .84, 0],
        color: "#3a2a20",
        sides: 20,
        cap: "top"
      });
    } else {
      value.box(width - .1, .04, depth - .1, {
        at: [0, height * .86, 0],
        color: "#3a2a20",
        skip: "-y"
      });
    }
  });
  return height * .88;
}
// Shape a seeded rock for Glasshouse with nine directional cuts and dispose of the temporary geometry after copying it into the matte layer.
function addBoulder(court, options = {}) {
  const [width, height, depth] = options.size ?? [1, .7, .8];
  const geometry = new IcosahedronGeometry(1, 2);
  const positions = geometry.getAttribute("position");
  const shapeSeed = (options.seed ?? court.rng.next() * 99) + 1;
  for (let index = 0; index < positions.count; index++) {
    const x = positions.getX(index);
    const y = positions.getY(index);
    const z = positions.getZ(index);
    let result = 1;
    for (let index2 = 0; index2 < 9; index2++) {
      const value = index2 * 2.4 + shapeSeed;
      const value2 = Math.sin(index2 * 1.7 + shapeSeed * 3.1) * .9;
      const value3 = Math.cos(value) * Math.cos(value2);
      const sine = Math.sin(value2);
      const value4 = Math.sin(value) * Math.cos(value2);
      const value5 = x * value3 + y * sine + z * value4;
      if (value5 > .72) {
        result = Math.min(result, .72 / value5);
      }
    }
    result *= 1 + Math.sin(x * 7 + shapeSeed) * Math.sin(y * 6 + shapeSeed * 2) * Math.sin(z * 8) * .05;
    positions.setXYZ(index, x * result * width / 1.5, y * result * height / 1.5, z * result * depth / 1.5);
  }
  geometry.computeVertexNormals();
  placeProp(court, {
    ...options,
    at: options.at ? [options.at[0], options.at[1] + height * .42, options.at[2]] : [0, height * .42, 0]
  }, () => court.std("matte").geo(geometry, {
    color: options.color ?? "#8d867c",
    top: options.accent,
    foot: .45
  }));
  geometry.dispose();
}

export { addAirConditioner, addBarrel, addBench, addBoombox, addBoulder, addCrate, addFence, addPallet, addPlanter, addRailing, addSpeaker, addStairs, addStool, addTable, addTires, addTrafficCone, addTrashBin, addUmbrella, addVendingMachine, addWall, addWaterTower, fenceLayer, patternLayer, placeProp }
