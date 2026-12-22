// Individual style, gestures, samples and blending. See issues 065.

import { armChannels, captureHz, claviclePitch, clavicleRoll, contactTicksPerFrame, footChannels, footForward, footOffset, footSideways, footYaw, hipX, hipY, hipZ, leftArm, motionClamp, motionLerp, motionSmoothstep, pelvisPitch, pelvisYaw, recordedChannels, recordedPoseChannels, rightArm, sampleMotionFrame, shoulderPitch, shoulderSpread, spinePitch, spineYaw, toDegrees } from '../../motion/decoder.js'
import { getMotion } from '../../motion/load.js'
import { retimeTake } from '../recorded.js'
import { dribbleCurve } from '../poses.js'
import bounceMarkers from '../../data/animation/dribbling/recordings/bounceMarkers.json' with {type:'json'}

const excludedPlayIntervals = [[22.7, 24.2]];
const dribbleHipScale = .72;
const handSpacingMin = 13;
const handHeightDeltaMax = 34;
const playFrame = new Float64Array(recordedChannels);
const playVelocity = new Float64Array(recordedChannels);
const getPlayReel = () => getMotion()?.acts.get("play") ?? null;
const endpointWidth = 9;
// Map bounces to the play recording and cache shoe placements, ball paths and endpoint measurements per oriented segment for the lifetime of the shared segment list.
class RecordedDribbleSegment {
  constructor(firstMarker, bounceCount2, mirrored) {
    this.i = firstMarker;
    this.n = bounceCount2;
    this.mirror = mirrored;
    this.name = `real ${bounceMarkers[firstMarker][0]}${mirrored ? "~" : ""}`;
    const markers = bounceMarkers.slice(firstMarker, firstMarker + bounceCount2 + 2);
    this.at = retimeTake("play", markers.map((item26, index16) => [item26[0], index16]), mirrored);
    this.swaps = markers.map(item26 => item26[1] === "L" !== mirrored);
    this.rides = markers.slice(0, bounceCount2 + 1).map((item26, index16) => {
      const value4 = motionClamp(item26[2] - 7, 27, 59);
      const value5 = 7 + .17 * Math.max(0, value4 - 30);
      const value6 = this.swaps[index16] ? 1.5 : 0;
      return dribbleCurve({
        c: [-20.5 - value6, value4 - value5, 15],
        a: [-22 - value6, value4, 11],
        r: [-20.5 - value6, value4 - value5 - .5, 15.5],
        on: [.2, .2 + .0012 * value4],
        at: .05,
        n: [-.24, -.05],
        dip: .72
      });
    });
  }
  name;
  rides;
  bent = .5;
  at;
  spots = null;
  swaps;
  ends = [new Float64Array(endpointWidth), new Float64Array(endpointWidth)];
  measured = null;
  ready() {
    const playReel = getPlayReel();
    if (!playReel || this.measured) {
      return !!playReel;
    }
    this.measured = playReel;
    for (let index16 = 0; index16 <= this.n; index16++) {
      this.read(playReel, index16);
      const value4 = playFrame[hipX] * dribbleHipScale;
      const value5 = playFrame[hipZ] * dribbleHipScale;
      const value6 = motionClamp(playFrame[pelvisYaw] + playFrame[spineYaw] * .6, -40, 40) / toDegrees * .55;
      const sine = Math.sin(value6);
      const cosine = Math.cos(value6);
      const ride = this.rides[index16];
      for (let index17 = 0; index17 < 9; index17 += 3) {
        const value7 = ride[index17];
        const value8 = ride[index17 + 2];
        ride[index17] = value7 * cosine + value8 * sine + value4 * .85;
        ride[index17 + 2] = -value7 * sine + value8 * cosine + value5 * .85;
      }
      this.bent += ((playFrame[pelvisPitch] + playFrame[spinePitch]) / 60 - this.bent) / (index16 + 1);
    }
    const shoeBuffer = new Float64Array(8);
    for (const [item26, item27] of [[0, 0], [1, this.n]]) {
      const end = this.ends[item26];
      this.shoes(item27, shoeBuffer);
      this.read(playReel, item27);
      end[0] = playFrame[hipX] * dribbleHipScale;
      end[1] = playFrame[hipZ] * dribbleHipScale;
      end[2] = playFrame[hipY] * 1.3;
      end[3] = (playFrame[pelvisPitch] + playFrame[spinePitch]) * .45;
      end[4] = (playFrame[pelvisYaw] + playFrame[spineYaw]) * .3;
      end[5] = shoeBuffer[0];
      end[6] = shoeBuffer[1];
      end[7] = shoeBuffer[4];
      end[8] = shoeBuffer[5];
    }
    return true;
  }
  read(reel, bouncePosition) {
    sampleMotionFrame(reel, (this.at.at(bouncePosition) - reel.from) * captureHz, this.mirror, playFrame, playVelocity);
  }
  after(previousSegment) {
    if (previousSegment.i + previousSegment.n === this.i && previousSegment.mirror === this.mirror) {
      return 7;
    }
    let squaredDistance = 0;
    for (let index16 = 0; index16 < endpointWidth; index16++) {
      squaredDistance += (previousSegment.ends[1][index16] - this.ends[0][index16]) ** 2;
    }
    return Math.exp(-squaredDistance / 700);
  }
  pose(bouncePosition, basePose, output) {
    const playReel = getPlayReel();
    output.set(basePose);
    if (!playReel) {
      return;
    }
    this.read(playReel, bouncePosition);
    for (let index16 = 0; index16 < recordedPoseChannels.length; index16++) {
      output[recordedPoseChannels[index16]] = playFrame[index16];
    }
    output[hipX] *= dribbleHipScale;
    output[hipZ] *= dribbleHipScale;
    for (let index17 = rightArm + 5; index17 < rightArm + armChannels; index17++) {
      output[index17] = basePose[index17];
    }
    for (let index18 = leftArm + 5; index18 < leftArm + armChannels; index18++) {
      output[index18] = basePose[index18];
    }
    for (const item26 of [leftArm, rightArm]) {
      const value4 = output[item26 + shoulderPitch];
      output[item26 + clavicleRoll] += motionClamp(value4 * .05, -7, 8);
      output[item26 + claviclePitch] += Math.max(0, Math.hypot(value4, output[item26 + shoulderSpread]) - 40) * .09;
    }
    const bounceIndex = Math.min(this.n + 1, Math.max(0, Math.floor(bouncePosition)));
    const armRestoreWeight = motionLerp(this.swaps[bounceIndex] ? 1 : 0, this.swaps[Math.min(this.n + 1, bounceIndex + 1)] ? 1 : 0, motionSmoothstep(.35, .7, bouncePosition - bounceIndex)) * .85;
    if (armRestoreWeight > .01) {
      for (let index19 = leftArm; index19 < leftArm + armChannels; index19++) {
        output[index19] = motionLerp(output[index19], basePose[index19], armRestoreWeight);
      }
    }
  }
  steps(reel) {
    const {
      falls: contacts
    } = reel;
    const placements = [];
    const endBounce = this.n + 1;
    const endSeconds = this.at.at(endBounce);
    for (let index16 = 0; index16 < 2; index16++) {
      let ratio = -1 / 0;
      for (let index17 = 0; index17 < contacts.length; index17 += 3) {
        if (contacts[index17] !== index16) {
          continue;
        }
        const value4 = reel.from + contacts[index17 + 2] / (captureHz * contactTicksPerFrame);
        const ratio2 = ratio;
        ratio = value4;
        if (value4 < this.at.at(0) || ratio2 > endSeconds) {
          continue;
        }
        sampleMotionFrame(reel, (contacts[index17 + 1] + contacts[index17 + 2]) / 2 / contactTicksPerFrame, this.mirror, playFrame, playVelocity);
        const value5 = this.mirror ? 1 - index16 : index16;
        const value6 = footOffset + value5 * footChannels;
        const value7 = 1 - dribbleHipScale;
        placements.push({
          t: ratio2 <= this.at.at(0) ? -1 / 0 : this.when(ratio2, endBounce),
          k: value5,
          x: playFrame[value6 + footSideways] - value7 * playFrame[hipX],
          z: playFrame[value6 + footForward] - value7 * playFrame[hipZ],
          yaw: playFrame[value6 + footYaw]
        });
      }
    }
    return placements.sort((left, right) => left.t - right.t);
  }
  when(timeSeconds, endBounce) {
    let lowerBound = 0;
    let upperBound = endBounce;
    for (let index16 = 0; index16 < 20; index16++) {
      const ratio = (lowerBound + upperBound) / 2;
      if (this.at.at(ratio) < timeSeconds) {
        lowerBound = ratio;
      } else {
        upperBound = ratio;
      }
    }
    return (lowerBound + upperBound) / 2;
  }
  shoes(bouncePosition, output) {
    const playReel = getPlayReel();
    if (!playReel) {
      return false;
    }
    const placements = this.spots ??= this.steps(playReel);
    let footMask = 0;
    for (const placement of placements) {
      if (placement.t <= bouncePosition || !(footMask & 1 << placement.k)) {
        const value4 = placement.k * 4;
        output[value4] = placement.x;
        output[value4 + 1] = placement.z;
        output[value4 + 2] = placement.yaw;
        output[value4 + 3] = 0;
        footMask |= 1 << placement.k;
      }
    }
    const widthDeficit = handSpacingMin - (output[0] - output[4]);
    const depthExcess = Math.abs(output[1] - output[5]) - handHeightDeltaMax;
    if (widthDeficit > 0) {
      output[0] += widthDeficit / 2;
      output[4] -= widthDeficit / 2;
    }
    if (depthExcess > 0) {
      const ratio = Math.sign(output[1] - output[5]) * depthExcess / 2;
      output[1] -= ratio;
      output[5] += ratio;
    }
    return true;
  }
}
let recordedCuts = null;
function loadRecordedDribbles() {
  if (recordedCuts) {
    return recordedCuts;
  }
  recordedCuts = [];
  for (let index = 0; index < bounceMarkers.length - 4; index++) {
    const minValue = Math.min(2 + index * 7 % 3, bounceMarkers.length - 2 - index);
    const value = bounceMarkers[index][0];
    const value2 = bounceMarkers[index + minValue + 1][0];
    if (!excludedPlayIntervals.some(([item, item2]) => value2 > item && value < item2)) {
      recordedCuts.push(new RecordedDribbleSegment(index, minValue, false), new RecordedDribbleSegment(index, minValue, true));
    }
  }
  return recordedCuts;
}

export { loadRecordedDribbles }
