// Contact events, phase and footwork. See issues 066.

import { athleteActions, athleteCount } from '../catalog/rules.js'
import { brokenAnkles, knockedDown } from '../catalog/moves.js'
import { lengthXZ, saturate, smoothstep } from '../match/math.js'

const maxAnimationBeats = 24;
const skidSpeedRange = [4.2, 9.5];
const runThresholds = {
  from: 1.8,
  again: 1.1
};
// Queue up to 24 beats per frame, checking down, dash, each foot left to right with any skid, then slap per athlete and keeping action and sprint history across clear() until reset().
class AnimationBeatBuffer {
  list = [];
  pool = Array.from({
    length: maxAnimationBeats
  }, () => ({
    type: "foot",
    a: 0,
    x: 0,
    y: 0,
    z: 0,
    v: 0,
    yaw: 0
  }));
  seq = new Int32Array(athleteCount).fill(-1);
  t = new Float32Array(athleteCount);
  runs = new Uint8Array(athleteCount);
  went = new Float32Array(athleteCount).fill(-9);
  clear() {
    this.list.length = 0;
  }
  reset() {
    this.seq.fill(-1);
    this.runs.fill(1);
    this.went.fill(-9);
    this.clear();
  }
  add(type, athleteId, worldX, worldY, worldZ, intensity2, yaw = 0) {
    const beat = this.pool[this.list.length];
    if (beat) {
      beat.type = type;
      beat.a = athleteId;
      beat.x = worldX;
      beat.y = worldY;
      beat.z = worldZ;
      beat.v = intensity2;
      beat.yaw = yaw;
      this.list.push(beat);
    }
  }
  note(athlete, contacts, hipPosition, timeSeconds) {
    const athleteId = athlete.id;
    const fallTime = athlete.act === athleteActions.Knocked ? knockedDown.downAt : athlete.act === athleteActions.Ankles ? brokenAnkles.downAt : 1 / 0;
    if (this.seq[athleteId] === athlete.actSeq && this.t[athleteId] < fallTime && athlete.actT >= fallTime) {
      this.add("down", athleteId, hipPosition.x, 0, hipPosition.z, athlete.act === athleteActions.Knocked ? 1 : .75, athlete.yaw);
    }
    this.seq[athleteId] = athlete.actSeq;
    this.t[athleteId] = athlete.actT;
    const speed = lengthXZ(athlete.vx, athlete.vz);
    const heading = speed > .4 ? Math.atan2(athlete.vx, athlete.vz) : athlete.yaw;
    if (athlete.sprinting) {
      if (!this.runs[athleteId] && speed > runThresholds.from && athlete.y < .05) {
        this.runs[athleteId] = 1;
        if (timeSeconds - this.went[athleteId] > runThresholds.again || timeSeconds < this.went[athleteId]) {
          this.went[athleteId] = timeSeconds;
          this.add("dash", athleteId, athlete.x, 0, athlete.z, 1 - .55 * smoothstep(3.5, 7.5, speed), heading);
        }
      }
    } else {
      this.runs[athleteId] = 0;
    }
    if (!!contacts) {
      for (let index16 = 0; index16 < 2; index16++) {
        if (contacts.down[index16] < 0) {
          continue;
        }
        const point = contacts.at[index16];
        this.add("foot", athleteId, point.x, 0, point.z, saturate(.06 + .075 * speed + .2 * contacts.down[index16]), heading);
        const value4 = smoothstep(skidSpeedRange[0], skidSpeedRange[1], contacts.slid[index16]) * (.5 + .5 * Math.abs(Math.sin(point.yaw - heading)));
        if (value4 > .1) {
          this.add("skid", athleteId, point.x, 0, point.z, value4, heading);
        }
      }
      if (contacts.clap > 0) {
        this.add("slap", athleteId, contacts.hands.x, contacts.hands.y, contacts.hands.z, contacts.clap, athlete.yaw);
      }
    }
  }
}

export { AnimationBeatBuffer }
