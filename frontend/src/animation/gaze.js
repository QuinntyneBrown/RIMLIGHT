// Speed, gait, foot targets and movement styles. See issues 066.

import { decaySpring, motionClamp, motionLerp, motionSmoothstep, signedAngle } from '../motion/decoder.js'
import { athleteActions, ballModes, matchPhases } from '../catalog/rules.js'

const lookAtBall = 0;
const lookAtOpponent = 1;
const lookAtTeammate = 2;
const lookAtHoop = 3;
const lookAhead = 4;
const lookAtFloor = 5;
const shootingGaze = [9, 1.4, [0, 0, 0, 1, 0, 0]];
const activeBallGaze = [9, 1.4, [1, 0, 0, 0, 0, 0]];
const dribblingGaze = [9, 1.3, [0, .72, .06, .22, 0, 0]];
const carryingGaze = [.8, 1.3, [0, .42, .2, .2, .18, 0]];
const holdingGaze = [.62, 1.3, [0, .3, .42, .28, 0, 0]];
const postGaze = [.9, 1.5, [0, .45, .35, .2, 0, 0]];
const attackingGaze = [.75, 1.3, [.5, .2, 0, .1, .2, 0]];
const onBallGaze = [.9, 1.02, [.28, .66, 0, 0, .06, 0]];
const helpGaze = [.55, 1.2, [.46, .44, 0, 0, .1, 0]];
const stoppageGaze = [1.3, 1.6, [.22, .14, .26, .04, .2, .14]];
const gazeTurnSpeed = [4, 10];
const gazeLeadSeconds = 1 / 14;
// Pick a seeded gaze target from action, possession and nearby players, allow an explicit override, and lead rapid turns while smoothing head yaw and pitch in radians unless the frame is fresh.
class GazeController {
  constructor(persona) {
    this.p = persona;
    this.start = persona.style.seed * 331;
    this.calm = motionLerp(.8, 1.45, persona.quirk("eyes"));
  }
  at = {
    x: 0,
    y: 1.5,
    z: 5
  };
  head = new Float64Array(2);
  hurry = 0;
  speed = new Float64Array(2);
  off = new Float64Array(2);
  busy = null;
  look = -1;
  what = lookAtBall;
  dice = new Float64Array(3);
  start;
  calm;
  reset() {
    this.busy = null;
    this.look = -1;
    this.speed.fill(0);
  }
  roll(interval, channel) {
    const sample = Math.sin((interval + this.start) * 12.9898 + channel * 78.233) * 43758.5453;
    return sample - Math.floor(sample);
  }
  mind(athlete, context, motion, hasBall) {
    const action = athlete.act;
    const ball = context.ball;
    if (action === athleteActions.Shot || action === athleteActions.Layup || action === athleteActions.Dunk || action === athleteActions.Pump || action === athleteActions.Oop && hasBall) {
      return shootingGaze;
    }
    if (hasBall) {
      if (action === athleteActions.Trick) {
        return dribblingGaze;
      }
      if (motion.stance > .5 && motion.oppBack > .5) {
        return postGaze;
      }
      if (motion.hold > .5) {
        return holdingGaze;
      }
      return carryingGaze;
    }
    if (action === athleteActions.Steal || action === athleteActions.Block || action === athleteActions.Catch || action === athleteActions.Oop || ball.mode === ballModes.Shot || ball.mode === ballModes.Loose || ball.mode === ballModes.Pass && ball.to === athlete.id || motion.contest > .4) {
      return activeBallGaze;
    }
    if (context.phase !== matchPhases.Live) {
      return stoppageGaze;
    }
    if (context.teamHasBall) {
      return attackingGaze;
    }
    if (context.opp.ball && context.opp.dist < 6) {
      return onBallGaze;
    }
    return helpGaze;
  }
  step(deltaSeconds, fresh, athlete, context, motion, hasBall, eyeHeight, yawRate, overrideTarget) {
    const {
      at: target,
      head: headAngles,
      speed: angularVelocity,
      off: angleError,
      dice: jitter2,
      p: persona
    } = this;
    const gazeProfile = this.mind(athlete, context, motion, hasBall);
    const lookTime = context.time / (gazeProfile[0] * this.calm) + this.start;
    const interval = Math.floor(lookTime);
    const lookIndex = lookTime - interval < .75 * this.roll(interval, 0) ? interval - 1 : interval;
    if (gazeProfile !== this.busy || lookIndex !== this.look) {
      this.busy = gazeProfile;
      this.look = lookIndex;
      const values2 = gazeProfile[2];
      const value4 = context.opp.dist < 9 ? gazeProfile === carryingGaze ? .45 + .9 * motion.oppNear : 1 : 0;
      const value5 = context.mate && context.mate.dist < 15 ? 1 : 0;
      const value6 = gazeProfile === carryingGaze || gazeProfile === attackingGaze ? motionSmoothstep(.6, 3, motion.speed) * 1.6 + .2 : 1;
      const apply3 = value10 => values2[value10] * (value10 === lookAtOpponent ? value4 : value10 === lookAtTeammate ? value5 : value10 === lookAhead ? value6 : 1);
      let result2 = this.roll(lookIndex, 1);
      let result3 = 0;
      for (let index16 = 0; index16 < values2.length; index16++) {
        result3 += apply3(index16);
      }
      this.what = lookAhead;
      result2 *= result3;
      for (let what = 0; what < values2.length; what++) {
        if ((result2 -= apply3(what)) < 0) {
          this.what = what;
          break;
        }
      }
      for (let index17 = 0; index17 < 3; index17++) {
        jitter2[index17] = this.roll(lookIndex, 2 + index17) * 2 - 1;
      }
    }
    const ball = context.ball;
    const opponent = context.opp;
    if (this.what === lookAtTeammate && !context.mate) {
      this.what = lookAhead;
    }
    if (overrideTarget) {
      target.x = overrideTarget.x;
      target.y = overrideTarget.y;
      target.z = overrideTarget.z;
    } else {
      switch (this.what) {
        case lookAtBall:
          target.x = ball.x;
          target.y = Math.max(.45, ball.y);
          target.z = ball.z;
          break;
        case lookAtOpponent:
          if (gazeProfile === postGaze) {
            const value7 = athlete.yaw - athlete.hand * 1.9;
            target.x = athlete.x + Math.sin(value7) * 3;
            target.y = 1.5;
            target.z = athlete.z + Math.cos(value7) * 3;
            break;
          }
          target.x = opponent.x + jitter2[0] * .12;
          target.y = gazeProfile[1] + jitter2[1] * .28;
          target.z = opponent.z + jitter2[2] * .12;
          break;
        case lookAtTeammate:
          target.x = context.mate.x;
          target.y = 1.45 + jitter2[1] * .15;
          target.z = context.mate.z;
          break;
        case lookAtHoop:
          target.x = context.hoopX;
          target.y = 2.95;
          target.z = 0;
          break;
        default:
          {
            const value8 = (motion.speed > 1 ? Math.atan2(athlete.vx, athlete.vz) : athlete.yaw) + jitter2[0] * (motion.speed > 1 ? .55 : 1.15);
            const value9 = this.what === lookAtFloor ? 1.7 : 5 + 2 * jitter2[2];
            target.x = athlete.x + Math.sin(value8) * value9;
            target.y = this.what === lookAtFloor ? .05 : 1.3 + .5 * jitter2[1];
            target.z = athlete.z + Math.cos(value8) * value9;
          }
      }
    }
    const turnWeight = motionSmoothstep(gazeTurnSpeed[0], gazeTurnSpeed[1], Math.abs(yawRate));
    const targetDx = target.x - athlete.x;
    const targetDz = target.z - athlete.z;
    const horizontalDistance = Math.max(.35, Math.hypot(targetDx, targetDz));
    const yawError = signedAngle(Math.atan2(targetDx, targetDz) - athlete.yaw);
    const yawMagnitude = Math.abs(yawError);
    const targetPitch = motionClamp(-Math.atan2(target.y - (athlete.y + eyeHeight), horizontalDistance), -1, .7);
    this.hurry = Math.max(turnWeight, this.hurry - 5 * deltaSeconds);
    const lookYaw = yawError * motionLerp(.62, .94, motionSmoothstep(.1, .9, yawMagnitude));
    const turnSign = yawRate < 0 ? -1 : 1;
    const turnLead = Math.min(Math.abs(yawRate) * gazeLeadSeconds, 1.2);
    const targetYaw = athlete.yaw + motionLerp(lookYaw + motionClamp(yawRate * .08, -.4, .4), turnSign * Math.max(lookYaw * turnSign, turnLead), turnWeight);
    if (fresh) {
      headAngles[0] = targetYaw;
      headAngles[1] = targetPitch * .85;
      angularVelocity.fill(0);
      return;
    }
    const responseRate = gazeProfile === shootingGaze || gazeProfile === activeBallGaze ? 13.5 : gazeProfile === stoppageGaze ? motionLerp(5.5, 8, persona.quirk("eyes")) : motionLerp(8.5, 11, persona.quirk("eyes"));
    angleError[0] = signedAngle(headAngles[0] - targetYaw);
    angleError[1] = headAngles[1] - targetPitch * .85;
    decaySpring(angleError, angularVelocity, 0, responseRate, deltaSeconds);
    decaySpring(angleError, angularVelocity, 1, responseRate, deltaSeconds);
    headAngles[0] = targetYaw + angleError[0];
    headAngles[1] = targetPitch * .85 + angleError[1];
  }
}

export { GazeController }
