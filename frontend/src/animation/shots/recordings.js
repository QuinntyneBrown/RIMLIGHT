// Takeoff, finish and release pose recipes. See issues 068.

import { captureHz, hipY, motionClamp, recordedChannels, recordedPoseChannels, sampleMotionFrame } from '../../motion/decoder.js'
import { getMotion } from '../../motion/load.js'
import shotRiseMarkers from '../../data/animation/shots/recordings/shotRiseMarkers.json' with {type:'json'}
import shotDropMarkers from '../../data/animation/shots/recordings/shotDropMarkers.json' with {type:'json'}

const shotHandMarkers = {
  walkin: {
    id: "walkin",
    load: 5.8,
    set: 6.13,
    go: 6.29,
    drop: 6.55
  },
  square: {
    id: "square",
    load: 9.38,
    set: 9.7,
    go: 9.885,
    drop: 10.12
  },
  rhythm: {
    id: "rhythm",
    load: 12.64,
    set: 12.96,
    go: 13.145,
    drop: 13.4
  },
  jumper: {
    id: "jumper",
    load: 2.94,
    set: 3.17,
    go: 3.38,
    drop: 3.68
  },
  set: {
    id: "set",
    load: 3.66,
    set: 3.95,
    go: 4.115,
    drop: 5.08
  },
  free: {
    id: "free",
    load: 3.62,
    set: 4.18,
    go: 4.41,
    drop: 4.84
  }
};
const shotSample = new Float64Array(recordedChannels);
const shotScratch = new Float64Array(recordedChannels);
const shotFloor = 1.5;
const dipHeight = (time, duration, depth, velocity) => {
  const minValue = Math.min(depth + shotFloor, velocity * duration / 2.1);
  const ratio = 2 * minValue / velocity;
  const value = motionClamp((time - duration + ratio) / ratio, 0, 1);
  return shotFloor - minValue * (1 - value * value);
};
function sampleShotRecording(id, time, pose, mirror = false) {
  const recording = getMotion().acts.get(id);
  sampleMotionFrame(recording, motionClamp((time - recording.from) * captureHz, 0, recording.n - 1), mirror, shotSample, shotScratch);
  for (let index = 0; index < recordedPoseChannels.length; index++) {
    pose[recordedPoseChannels[index]] = shotSample[index];
  }
  return recording.unit;
}
function sampleShootingLegs(marker, time, pose) {
  const unit = sampleShotRecording(marker.id, time, pose, marker.mirror);
  if ("up" in marker && !marker.flat && time > marker.up && time < marker.down) {
    pose[hipY] -= .5 * 9.81 * (time - marker.up) * (marker.down - time) / unit;
  }
}

export { dipHeight, sampleShootingLegs, sampleShotRecording, shotDropMarkers, shotHandMarkers, shotRiseMarkers }
