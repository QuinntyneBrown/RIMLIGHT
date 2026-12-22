// Preview studio, menu stage, roster layout and portraits. See issues 080.

import { createAthleteAnimator } from '../animation/frame.js'
import { Vector3 } from 'three'
import { maxWarmupSeconds, rosterStride } from './stage-limits.js'
import { createBasketball } from './ball.js'
import { sharedSceneUniforms } from '../render/graphics.js'
import { roster } from '../catalog/roster.js'

class StageAthlete {
  constructor(key, def, model, quick) {
    this.key = key;
    this.def = def;
    this.model = model;
    this.quick = quick;
    this.anim = createAthleteAnimator(model.rig, def);
    model.setShadow(true);
    let result2 = 0;
    const {
      rest
    } = model.rig;
    const seen = new Set();
    model.root.traverse(mesh => {
      const position = mesh.geometry?.attributes.position;
      if (!(!position || seen.has(position))) {
        seen.add(position);
        for (let index16 = 0; index16 < position.count; index16 += 5) {
          result2 = Math.max(result2, position.getY(index16));
        }
      }
    });
    this.hair = result2 - rest.hips.y - rest.spine.y - rest.chest.y - rest.neck.y - rest.head.y;
  }
  anim;
  ball = null;
  clip = "idle_ready";
  used = 0;
  on = 0;
  acts = 0;
  acted = null;
  vel = new Vector3();
  hair;
  place(group, y, z, w) {
    if (this.model.root.parent !== group) {
      group.add(this.model.root);
      if (this.quick && this.acted) {
        this.anim = createAthleteAnimator(this.model.rig, this.def);
      }
      this.anim.reset();
      this.on = 0;
      this.acted = null;
    }
    this.model.root.position.set(y, 0, z);
    this.model.root.rotation.y = w;
  }
  follow(value4) {
    const {
      root
    } = this.model;
    value4.model.root.parent.add(root);
    root.position.copy(value4.model.root.position);
    root.rotation.copy(value4.model.root.rotation);
    root.updateMatrixWorld(true);
    this.anim.reset();
    for (let index16 = Math.min(value4.acts, maxWarmupSeconds); index16 > 0; index16 -= .1) {
      this.anim.showcase(value4.clip, Math.min(index16, .1));
    }
    this.on = value4.on;
    this.acts = value4.acts;
    this.acted = this.clip = value4.clip;
    this.ball?.dispose();
    this.ball = value4.ball;
    value4.ball = null;
    value4.leave();
  }
  update(first, second) {
    this.on += first;
    if (this.acted !== this.clip) {
      this.acted = this.clip;
      this.acts = 0;
    }
    this.acts += first;
    this.anim.showcase(this.clip, first);
    this.model.root.updateMatrixWorld(true);
    this.model.setExpression(this.anim.expression);
    this.model.setGaze(second);
    this.model.update(first);
    const group = this.model.root.parent;
    if (this.anim.showsBall && group) {
      this.ball ??= createBasketball();
      if (this.ball.root.parent !== group) {
        group.add(this.ball.root);
      }
      this.ball.root.visible = true;
      this.ball.update(first, {
        pos: this.anim.ballPos,
        quat: this.anim.ballQuat,
        vel: this.vel,
        held: true,
        lights: sharedSceneUniforms.uLightsOut.value
      });
    } else {
      if (this.ball) {
        this.ball.root.visible = false;
      }
    }
  }
  leave() {
    this.model.root.removeFromParent();
    this.ball?.root.removeFromParent();
  }
  dispose() {
    this.leave();
    this.model.dispose();
    this.ball?.dispose();
  }
}
const stageKeys = new WeakMap();
function stageModelKey(athlete) {
  let result = stageKeys.get(athlete);
  if (!result) {
    stageKeys.set(athlete, result = `${athlete.id}|${athlete.hand}|${JSON.stringify(athlete.body)}|${JSON.stringify(athlete.look)}`);
  }
  return result;
}
function adjacentModels(athlete, focused) {
  const apply = record => roster.findIndex(record2 => record2.id === record.id);
  const value = apply(athlete);
  const value2 = focused ? value - apply(focused) : 0;
  if (value < 0) {
    return [];
  }
  return [...new Set([Math.abs(value2) > rosterStride ? 0 : value2, 1, -1, rosterStride, -rosterStride])].flatMap(value3 => value3 && roster[value + value3] ? [roster[value + value3]] : []);
}

export { StageAthlete, adjacentModels, stageModelKey }
