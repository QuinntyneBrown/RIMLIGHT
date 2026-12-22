// Body motion, transfer, contact and reaction tracks. See issues 067.

import { broadLanding, broadStepLanding, dropArms, dropBentArms, dropOpenArms, fallTucked, fallWide, forwardLanding, landingTogether, reversedBroadLanding, reversedLanding, reversedSplitLanding, splitLanding } from './landings.js'
import { catchSecondGrip, compactHang, doublePullHang, flatHang, forwardHang, highSwingHang, longSwingHang, pullUpHang, releaseFirstGrip, releaseSecondGrip, shallowPullHang, shortGripHang, singleHandHang, tuckedHang, twistedHang } from './hangs.js'

const finishStyle = persona => persona.def.pos === "BIG" && persona.style.heavy > .6 ? "mass" : persona.style.idle === "stoic" || persona.style.idle === "cool" ? "quiet" : persona.def.stats.dunk >= 60 && persona.def.pos !== "BIG" ? "spring" : "show";
const byFinishStyle = (persona, groups) => groups[finishStyle(persona)];
const signatureLandings = {
  mass: [broadStepLanding, splitLanding, landingTogether, broadStepLanding, reversedSplitLanding],
  spring: [forwardLanding, landingTogether, broadLanding, forwardLanding, reversedLanding],
  quiet: [broadLanding, splitLanding, reversedBroadLanding, reversedSplitLanding],
  show: [broadLanding, broadStepLanding, landingTogether, forwardLanding, reversedBroadLanding, reversedLanding]
};
const chooseFinish = (persona, key, options2) => options2[Math.floor(persona.quirk(key) * options2.length) % options2.length];
const rotateFinishes = (persona, key, options2) => {
  let rounded = Math.floor(persona.quirk(key) * options2.length);
  return callback => {
    for (; callback && !callback(options2[rounded % options2.length]);) {
      rounded++;
    }
    return options2[rounded++ % options2.length];
  };
};
const frontHangs = {
  mass: [doublePullHang, pullUpHang, catchSecondGrip, forwardHang, releaseFirstGrip, twistedHang],
  spring: [highSwingHang, catchSecondGrip, longSwingHang, forwardHang, releaseFirstGrip, shortGripHang, compactHang],
  quiet: [singleHandHang, tuckedHang, forwardHang, releaseFirstGrip, twistedHang],
  show: [shortGripHang, twistedHang, longSwingHang, compactHang, releaseFirstGrip, catchSecondGrip, highSwingHang]
};
const sideHangs = {
  mass: [doublePullHang, pullUpHang, catchSecondGrip],
  spring: [catchSecondGrip, compactHang, singleHandHang],
  quiet: [singleHandHang, tuckedHang, twistedHang],
  show: [compactHang, singleHandHang, catchSecondGrip]
};
const backHangs = {
  mass: [flatHang, releaseSecondGrip, pullUpHang],
  spring: [releaseSecondGrip, flatHang, shallowPullHang],
  quiet: [releaseSecondGrip, tuckedHang, flatHang],
  show: [shallowPullHang, releaseSecondGrip, flatHang]
};
const descents = {
  mass: [dropBentArms, dropArms, dropOpenArms],
  spring: [fallTucked, dropArms, fallWide, dropBentArms],
  quiet: [dropOpenArms, fallTucked, dropArms],
  show: [fallWide, dropArms, fallTucked]
};

export { backHangs, byFinishStyle, chooseFinish, descents, finishStyle, frontHangs, rotateFinishes, sideHangs, signatureLandings }
