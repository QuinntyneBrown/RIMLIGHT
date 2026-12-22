// Preview studio, menu stage, roster layout and portraits. See issues 080.

import { createAthleteAnimator } from '../animation/frame.js'
import { Vector3 } from 'three'
import { maxWarmupSeconds, rosterStride } from './stage-limits.js'
import { createBasketball } from './ball.js'
import { sharedSceneUniforms } from '../render/graphics.js'
import { roster } from '../catalog/roster.js'

// Carry the pose across a model swap by replaying up to six seconds of the clip and transferring the ball before detaching the old actor, which can then be disposed safely.
class StageAthlete {
  constructor(previewKey, athlete, model, isQuickPreview) {
    this.key = previewKey;
    this.def = athlete;
    this.model = model;
    this.quick = isQuickPreview;
    this.anim = createAthleteAnimator(model.rig, athlete);
    model.setShadow(true);
    let highestSampledY = 0;
    const {
      rest: restPose2
    } = model.rig;
    const sampledPositions = new Set();
    model.root.traverse(mesh => {
      const position = mesh.geometry?.attributes.position;
      if (!(!position || sampledPositions.has(position))) {
        sampledPositions.add(position);
        for (let index16 = 0; index16 < position.count; index16 += 5) {
          highestSampledY = Math.max(highestSampledY, position.getY(index16));
        }
      }
    });
    this.hair = highestSampledY - restPose2.hips.y - restPose2.spine.y - restPose2.chest.y - restPose2.neck.y - restPose2.head.y;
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
  place(scene, x, z, yawRadians) {
    if (this.model.root.parent !== scene) {
      scene.add(this.model.root);
      if (this.quick && this.acted) {
        this.anim = createAthleteAnimator(this.model.rig, this.def);
      }
      this.anim.reset();
      this.on = 0;
      this.acted = null;
    }
    this.model.root.position.set(x, 0, z);
    this.model.root.rotation.y = yawRadians;
  }
  follow(previousActor) {
    const {
      root
    } = this.model;
    previousActor.model.root.parent.add(root);
    root.position.copy(previousActor.model.root.position);
    root.rotation.copy(previousActor.model.root.rotation);
    root.updateMatrixWorld(true);
    this.anim.reset();
    for (let index16 = Math.min(previousActor.acts, maxWarmupSeconds); index16 > 0; index16 -= .1) {
      this.anim.showcase(previousActor.clip, Math.min(index16, .1));
    }
    this.on = previousActor.on;
    this.acts = previousActor.acts;
    this.acted = this.clip = previousActor.clip;
    this.ball?.dispose();
    this.ball = previousActor.ball;
    previousActor.ball = null;
    previousActor.leave();
  }
  update(deltaSeconds, gazeTarget) {
    this.on += deltaSeconds;
    if (this.acted !== this.clip) {
      this.acted = this.clip;
      this.acts = 0;
    }
    this.acts += deltaSeconds;
    this.anim.showcase(this.clip, deltaSeconds);
    this.model.root.updateMatrixWorld(true);
    this.model.setExpression(this.anim.expression);
    this.model.setGaze(gazeTarget);
    this.model.update(deltaSeconds);
    const parent = this.model.root.parent;
    if (this.anim.showsBall && parent) {
      this.ball ??= createBasketball();
      if (this.ball.root.parent !== parent) {
        parent.add(this.ball.root);
      }
      this.ball.root.visible = true;
      this.ball.update(deltaSeconds, {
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
// Remember the first preview key per definition by object identity without keeping discarded editor drafts alive.
const stageKeys = new WeakMap();
// Use ID, hand, serialized body and serialized look in both preview pools so a new definition with the same appearance can reuse an actor.
function stageModelKey(athlete) {
  let key = stageKeys.get(athlete);
  if (!key) {
    stageKeys.set(athlete, key = `${athlete.id}|${athlete.hand}|${JSON.stringify(athlete.body)}|${JSON.stringify(athlete.look)}`);
  }
  return key;
}
// For a built-in focus, try continuing the last move of up to six slots before adjacent and six-slot neighbors, skipping duplicate offsets and out-of-range indices.
function adjacentModels(athlete, focused) {
  const findRosterIndex = record => roster.findIndex(record2 => record2.id === record.id);
  const focusIndex = findRosterIndex(athlete);
  const step = focused ? focusIndex - findRosterIndex(focused) : 0;
  if (focusIndex < 0) {
    return [];
  }
  return [...new Set([Math.abs(step) > rosterStride ? 0 : step, 1, -1, rosterStride, -rosterStride])].flatMap(value => value && roster[focusIndex + value] ? [roster[focusIndex + value]] : []);
}

export { StageAthlete, adjacentModels, stageModelKey }
