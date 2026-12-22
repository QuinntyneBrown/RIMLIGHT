// Individual style, gestures, samples and blending. See issues 065.

import { backShift, dribbleCurve, newBallSample, sampleBallPath, sampleDribble } from '../poses.js'
import { addChannel, blendPose, claviclePitch, elbowBend, followPoint, headPitch, hipY, leftArm, makePose, motionClamp, motionLerp, motionSmoothstep, motionUnit, pelvisPitch, pelvisYaw, poseSize, rightArm, sampleKeyframes, shoulderPitch, shoulderSpread, spinePitch, spineRoll, spineYaw, toDegrees } from '../../motion/decoder.js'
import { dribbleBases } from './bases.js'
import { DribbleSequence, dribbleOffsetChannels, dribbleRandom } from './sequence.js'
import { buildStandingDribbles, defaultDribbleOffsets, standingRecordedPatterns } from './standing.js'
import { buildRunningDribbles } from './running.js'
import { buildShieldDribbles } from './shield.js'
import { buildHoldPatterns } from './holds.js'
import { athleteActions, ballRadius } from '../../catalog/rules.js'
import { sampleDribbleFeet } from './patterns.js'

const dribbleLegAngles = [-3.5, 38, -4, -15.5, 23.5, 9, -14, 7, -7.5, 3.5, 38, -4, 15.5, 23.5, 12, 14, 7, 4];
const runningBounce = dribbleCurve({
  c: [-20.5, 32, 15],
  a: [-21, 40.5, 12],
  r: [-20.5, 32, 15],
  dip: .7
});
const shieldingBounce = dribbleCurve({
  c: [-19.5, 35, 24],
  a: [-20.5, 42, 25],
  r: [-17, 33.5, 31],
  dip: .7
});
// Advance standing, running and shielding sequences on forward phase wraps, suppressing duplicate advances after a rewind and blending pose and ball targets separately.
class AthleteDribbleMixer {
  constructor(persona) {
    this.p = persona;
    const athleteSeed = Math.floor(persona.style.seed * 65521);
    const looseness = motionLerp(1.3, .7, persona.def.stats.handle / 99) + (persona.style.flair - 1) * .6;
    const stance = dribbleBases[persona.style.idle];
    const basePose = makePose(stance);
    const poseOffsets = new Float64Array(poseSize);
    for (const dribbleOffsetChannel of dribbleOffsetChannels) {
      poseOffsets[dribbleOffsetChannel] = .4 * (basePose[dribbleOffsetChannel] - defaultDribbleOffsets[dribbleOffsetChannel]);
    }
    this.stand = new DribbleSequence([...buildStandingDribbles(persona), ...standingRecordedPatterns(persona)], athleteSeed + 101, looseness, makePose({
      ...stance,
      look: .8
    }), poseOffsets);
    this.run = new DribbleSequence(buildRunningDribbles(persona), athleteSeed + 211, looseness);
    this.low = new DribbleSequence(buildShieldDribbles(persona), athleteSeed + 307, looseness);
    this.up = Math.max(0, (dribbleBases[persona.style.idle].hip[1] + 9) * .6);
    this.holds = buildHoldPatterns(persona);
    this.hold = this.holds[0];
    const {
      belly,
      bulk
    } = persona.def.body;
    this.girth = 7 * belly + 5 * motionSmoothstep(.5, 1, bulk);
    this.thigh = 4.5 + 1.7 * bulk;
    this.shin = 3.2 + 1.2 * bulk;
  }
  static only = "";
  stand;
  run;
  low;
  rides = [new Float64Array(backShift), new Float64Array(backShift), new Float64Array(backShift)];
  holds;
  hold;
  holdT = 0;
  girth;
  thigh;
  shin;
  aside = new Float64Array(2);
  legs = Float64Array.from(dribbleLegAngles);
  tmp = new Float64Array(poseSize);
  grip = newBallSample();
  phase = 0;
  on = false;
  rewound = false;
  trick = -1;
  n = 0;
  up;
  fast = 0;
  step(deltaSeconds, motion, player, w) {
    this.h = deltaSeconds;
    this.sudden = !this.asked || motion.flip !== this.flip;
    this.asked = false;
    this.flip = motion.flip;
    if (!motion.ball || motion.prop) {
      this.on = false;
      return;
    }
    const runWeight = this.fast = motion.gait * motionSmoothstep(2, 4.4, motion.pace) * (1 - motion.stance);
    const drawKey = player.actSeq * 613 + Math.floor(Math.min(player.sinceCatch, 50) * 4) * 7 + this.n * 3;
    const phaseDelta = motion.dribble - this.phase;
    const trickSequence = player.act === athleteActions.Trick ? player.actSeq : -1;
    if (this.on && trickSequence >= 0 && trickSequence !== this.trick) {
      this.stand.begin(motion, drawKey);
      this.run.begin(motion, drawKey);
      this.low.begin(motion, drawKey);
      this.rewound = false;
    } else {
      if (this.on) {
        if (phaseDelta > .5) {
          this.rewound = true;
        } else {
          if (phaseDelta < -.5) {
            if (!this.rewound) {
              this.n++;
              this.turn(this.stand, (1 - runWeight) * (1 - motion.stance), motion, drawKey);
              this.turn(this.run, runWeight, motion, drawKey);
              this.turn(this.low, motion.stance, motion, drawKey);
            }
            this.rewound = false;
          }
        }
      } else {
        this.on = true;
        this.n = 0;
        this.rewound = false;
        this.holdT = 0;
        this.stand.begin(motion, drawKey);
        this.run.begin(motion, drawKey);
        this.low.begin(motion, drawKey);
        this.hold = this.choose(motion, drawKey);
      }
    }
    this.phase = motion.dribble;
    this.trick = trickSequence;
    if (motion.hold > .02 && player.act === athleteActions.None) {
      this.holdT += deltaSeconds;
      if (this.holdT >= this.hold.body.dur) {
        this.holdT -= this.hold.body.dur;
        this.hold = this.choose(motion, drawKey + Math.floor(motion.time * 2));
      }
    } else {
      if (this.holdT > 0) {
        this.holdT = 0;
        this.hold = this.choose(motion, drawKey);
      }
    }
  }
  shoes(shoeOutput, motion) {
    const phase = this.rewound ? 0 : this.phase;
    if (motion.hold > .5) {
      sampleDribbleFeet(this.hold.feet, this.holdT, this.hold.body.dur, shoeOutput);
      return 0;
    }
    return (motion.stance > .5 ? this.low : this.stand).feet(phase, shoeOutput);
  }
  turn(sequence, weight, motion, drawKey) {
    if (weight < .04) {
      sequence.begin(motion, drawKey);
    } else {
      sequence.next(motion, drawKey);
    }
  }
  choose(motion, drawKey) {
    const {
      holds,
      hold: currentHold
    } = this;
    let totalWeight = 0;
    const weightOf = value4 => value4 === currentHold || value4.later && this.holdT <= 0 ? 0 : value4.fits(motion);
    for (const hold of holds) {
      totalWeight += weightOf(hold);
    }
    let remainingWeight = dribbleRandom(17, drawKey) * totalWeight;
    for (const hold2 of holds) {
      if ((remainingWeight -= weightOf(hold2)) <= 0 && weightOf(hold2) > 0) {
        return hold2;
      }
    }
    return currentHold;
  }
  pose(pose, motion) {
    if (!motion.ball || motion.prop) {
      return;
    }
    const stance = motion.stance;
    const {
      fast: runMix
    } = this;
    const dribbleWeight = 1 - motion.hold;
    const phase = this.rewound ? 0 : this.phase;
    const reelWeight = motion.tape;
    const standWeight = (1 - runMix) * (1 - stance) * dribbleWeight * (1 - .8 * reelWeight);
    const runWeight = Math.max(runMix, .7 * reelWeight * (1 - stance)) * dribbleWeight * (1 - .35 * reelWeight);
    const shieldWeight = stance * dribbleWeight * (1 - .55 * reelWeight);
    let beatStrength = 0;
    if (standWeight > .001) {
      blendPose(pose, this.stand.body(phase), standWeight);
      beatStrength += this.stand.beat(phase) * standWeight;
      const value4 = motion.pelvis * toDegrees * motion.gait * standWeight;
      addChannel(pose, pelvisYaw, value4 * .7);
      addChannel(pose, spineYaw, -value4 * .45);
    }
    if (shieldWeight > .001) {
      blendPose(pose, this.low.body(phase), shieldWeight);
      beatStrength += this.low.beat(phase) * shieldWeight;
    }
    if (runWeight > .001) {
      const value5 = this.run.body(phase);
      for (let index16 = 0; index16 < poseSize; index16++) {
        pose[index16] += value5[index16] * runWeight;
      }
      beatStrength += this.run.beat(phase) * runWeight * .6;
    }
    if (motion.hold > .001) {
      sampleKeyframes(this.hold.body, this.holdT, this.tmp);
      blendPose(pose, this.tmp, motion.hold * (1 - motion.gait * motionSmoothstep(1.6, 3.6, motion.pace) * .85));
    }
    beatStrength *= motionLerp(.7, 1.2, motionUnit(this.p.style.bounce - .5));
    if (beatStrength > .001) {
      const value6 = motionSmoothstep(.02, .24, phase) * (1 - motionSmoothstep(.44, .84, phase));
      const value7 = motionSmoothstep(.1, .42, phase) * (1 - motionSmoothstep(.54, .96, phase));
      addChannel(pose, hipY, -1.9 * value7 * beatStrength);
      addChannel(pose, spinePitch, 2.6 * value6 * beatStrength);
      addChannel(pose, spineRoll, -3 * value6 * beatStrength);
      addChannel(pose, spineYaw, 2.4 * value6 * beatStrength);
      addChannel(pose, headPitch, -1.6 * value6 * beatStrength);
      addChannel(pose, rightArm + claviclePitch, (5 - 11 * value6) * beatStrength);
      addChannel(pose, leftArm + shoulderPitch, 5 * value6 * beatStrength);
      addChannel(pose, leftArm + elbowBend, -7 * value6 * beatStrength);
      addChannel(pose, leftArm + claviclePitch, 3 * value6 * beatStrength);
    }
    const pressureWeight = motion.oppNear * dribbleWeight * (1 - stance);
    const opponentSide2 = motionUnit(motion.oppSide + .6);
    if (pressureWeight > .001) {
      addChannel(pose, leftArm + shoulderPitch, 9 * pressureWeight * (1.3 - opponentSide2));
      addChannel(pose, leftArm + shoulderSpread, 14 * pressureWeight * opponentSide2);
    }
    if (motion.tired > .01) {
      const value8 = motion.tired * dribbleWeight;
      addChannel(pose, spinePitch, 5 * value8);
      addChannel(pose, headPitch, 5 * value8);
      addChannel(pose, leftArm + shoulderPitch, -8 * value8);
    }
    const armLimitWeight = motionSmoothstep(1.6, 3.4, motion.pace) * dribbleWeight * (1 - stance);
    if (armLimitWeight > .001) {
      const value9 = pose[leftArm + shoulderPitch] - pose[pelvisPitch] - pose[spinePitch];
      const value10 = value9 + .9 * pose[leftArm + elbowBend] - motionLerp(122, 92, motionSmoothstep(22, 52, value9));
      if (value10 > 0) {
        pose[leftArm + shoulderPitch] -= armLimitWeight * .9 * (value10 * value10) / (value10 + 14);
      }
    }
  }
  round(value4, value5, value6, value7, value8, value9) {
    const aside = this.aside;
    const legs = this.legs;
    const detour = this.detour;
    const detourV = this.detourV;
    const detourWas = this.detourWas;
    aside[0] = value5;
    aside[1] = value7;
    for (let index16 = value9 > 0 ? 0 : 15; index16 < 15; index16 += 3) {
      if (index16 === 6) {
        continue;
      }
      const value10 = legs[index16] * value8;
      const value11 = legs[index16 + 1] * value8;
      const value12 = legs[index16 + 2] * value8;
      const value13 = legs[index16 + 3] * value8 - value10;
      const value14 = legs[index16 + 4] * value8 - value11;
      const value15 = legs[index16 + 5] * value8 - value12;
      const value16 = motionUnit(((value5 - value10) * value13 + (value6 - value11) * value14 + (value7 - value12) * value15) / (value13 * value13 + value14 * value14 + value15 * value15));
      const value17 = value5 - value10 - value13 * value16;
      const value18 = value6 - value11 - value14 * value16;
      const value19 = value7 - value12 - value15 * value16;
      const value20 = ballRadius + (index16 % 9 ? this.shin : this.thigh) * value8 + .05;
      const value21 = value20 * value20 - value18 * value18;
      const distance = Math.hypot(value17, value19);
      const value22 = value21 > 0 ? Math.sqrt(value21) - distance : 0;
      if (value22 > 0) {
        const ratio = value9 * value22 * value22 / (value22 + .05) / Math.max(distance, .01);
        aside[0] += value17 * ratio;
        aside[1] += value19 * ratio;
      }
    }
    const value23 = aside[0] - value5;
    const value24 = aside[1] - value7;
    if (this.sudden) {
      detour[value4] = detourWas[value4] = value23;
      detour[value4 + 2] = detourWas[value4 + 2] = value24;
      detourV[value4] = detourV[value4 + 2] = 0;
    } else {
      if (this.h > 1e-4) {
        followPoint(detour, detourV, detourWas, value4, value23, 0, value24, 34, 5, 220, this.h);
      }
    }
    aside[0] = value5 + detour[value4];
    aside[1] = value7 + detour[value4 + 2];
  }
  detour = new Float64Array(6);
  detourV = new Float64Array(6);
  detourWas = new Float64Array(6);
  h = 0;
  asked = false;
  flip = false;
  sudden = true;
  goal(target, motion, scale) {
    const {
      stand: standing,
      run: running,
      low: shielding,
      rides: ballPaths,
      fast: runMix
    } = this;
    const stance = motion.stance;
    const {
      busy
    } = motion;
    const forwardBias = motionClamp(motion.fwd / 3, -.6 * (1 - stance), 1) * (1 - runMix) * (1 - stance * .5);
    const lateralBias = motionClamp(motion.lat, -4, 4) / 4 * motion.gait;
    for (let index16 = 0; index16 < 3; index16++) {
      const ballPath = ballPaths[index16];
      const value4 = index16 ? index16 > 1 ? standing.c : standing.b : standing.a;
      const value5 = index16 ? index16 > 1 ? running.c : running.b : running.a;
      const value6 = index16 ? index16 > 1 ? shielding.c : shielding.b : shielding.a;
      for (let index17 = 0; index17 < backShift; index17++) {
        const value7 = motionLerp(motionLerp(value4[index17], value5[index17], runMix), value6[index17], stance);
        ballPath[index17] = busy > .001 ? motionLerp(value7, motionLerp(runningBounce[index17], shieldingBounce[index17], runMix), index17 === 1 || index17 === 4 || index17 === 7 ? busy * .6 : busy) : value7;
      }
      const value8 = this.up * (1 - runMix) * (1 - stance);
      ballPath[1] += value8;
      ballPath[4] += value8;
      ballPath[7] += value8;
      ballPath[2] += 9 * forwardBias;
      ballPath[5] += 6 * forwardBias;
      ballPath[8] += 2 * forwardBias;
      ballPath[0] += 8 * lateralBias;
      ballPath[3] += 6 * lateralBias;
      ballPath[6] += 5 * lateralBias;
    }
    sampleDribble(ballPaths[0], ballPaths[1], ballPaths[2], this.rewound ? 0 : this.phase, scale, target);
    const avoidanceWeight = (1 - runMix) * (1 - motion.gait) * (1 - stance * motion.oppBack);
    this.asked = true;
    this.round(0, target.x, target.y, target.z, scale, avoidanceWeight > .01 ? avoidanceWeight : 0);
    target.x = this.aside[0];
    target.z = this.aside[1];
    this.round(3, target.hx[1], target.hy[1], target.hz[1], scale, avoidanceWeight > .01 ? avoidanceWeight : 0);
    target.hx[1] = this.aside[0];
    target.hz[1] = this.aside[1];
    if (motion.hold <= .02) {
      return;
    }
    const holdWeight = motion.hold;
    const gait = motion.gait;
    const grip = this.grip;
    const bodyClearance = this.girth * scale;
    sampleBallPath(this.hold.ball, motion.prop ? 0 : this.holdT, scale, grip);
    target.x = motionLerp(target.x, motionLerp(grip.x, -2 * scale, gait), holdWeight);
    target.y = motionLerp(target.y, motionLerp(grip.y, 60 * scale, gait), holdWeight);
    target.z = motionLerp(target.z, motionLerp(grip.z, 17 * scale, gait) + bodyClearance, holdWeight);
    for (let index18 = 0; index18 < 2; index18++) {
      target.w[index18] = Math.max(target.w[index18] * (1 - holdWeight), index18 ? 1 : holdWeight);
      target.hx[index18] = index18 ? motionLerp(target.hx[index18], target.x, holdWeight) : target.x;
      target.hy[index18] = index18 ? motionLerp(target.hy[index18], target.y, holdWeight) : target.y;
      target.hz[index18] = index18 ? motionLerp(target.hz[index18], target.z, holdWeight) : target.z;
    }
    for (let index19 = 0; index19 < 6; index19++) {
      target.n[index19] = motionLerp(target.n[index19], grip.n[index19], holdWeight);
      target.f[index19] = motionLerp(target.f[index19], grip.f[index19], holdWeight);
    }
    if (holdWeight > .5) {
      target.held = true;
      target.flight = 0;
      target.tag = 950;
    }
  }
}

export { AthleteDribbleMixer }
