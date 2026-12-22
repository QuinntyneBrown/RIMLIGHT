// Takeoff, finish and release pose recipes. See issues 068.

import { motionLerp, motionSmoothstep } from '../../motion/decoder.js'
import { defenderAhead, defenderBehind, layupClocks } from './compose.js'
import { buildEuroStepMotions, buildFingerRollMotions, buildReverseLayupMotions, scoopShots } from './variants.js'
import { blendLayupAndRunningShotMotion, layupMarkers } from './recordings.js'

// Pair captured footwork with authored hand tracks, sharing the variant list across directions except for the distinct positive and negative Euro steps.
function buildLayupVariantPairs(persona) {
  const kneeLiftScale = motionLerp(1.12, .82, persona.style.heavy);
  const {
    heavy: heaviness,
    flair
  } = persona.style;
  const {
    finger: fingerRollTiming,
    scoop: scoopTiming,
    reverse: reverseTiming,
    euro: euroTiming
  } = layupClocks;
  const [fingerRoll2, hopRoll, ripRoll, pushRoll, goofyRoll, twoHandRoll, clockRoll] = buildFingerRollMotions(persona, kneeLiftScale);
  const [scoop, wideScoop, cradleScoop, limboScoop] = scoopShots(persona, kneeLiftScale);
  const [reverse, clutchReverse, blindReverse] = buildReverseLayupMotions(persona, kneeLiftScale);
  const buildVariant = (value, value2, name, suits, value3 = {}) => blendLayupAndRunningShotMotion(value, layupMarkers[value2], {
    name,
    suits,
    ...value3
  });
  const goofyFootWeight = value => value.foot < 0 ? .4 : value.foot < .5 ? 1.5 : .15;
  const fingerVariants = [buildVariant(fingerRollTiming, "layup", "real finger", () => 1.2), buildVariant(fingerRollTiming, "split", "real finger split", value => .8 + .5 * motionSmoothstep(4, 6, value.speed)), buildVariant(fingerRollTiming, "tuck", "real finger tuck", () => 1), buildVariant(fingerRollTiming, "tall2", "real finger tall", () => 1), buildVariant(fingerRollTiming, "tuck2", "real push", value => .6 + .6 * heaviness + .8 * defenderBehind(value), {
    hands: pushRoll
  }), buildVariant(fingerRollTiming, "split2", "real rip", value => .3 + .6 * flair + .4 * value.fire + .4 * defenderAhead(value), {
    hands: ripRoll
  }), buildVariant(fingerRollTiming, "power", "real power", value => .4 + .6 * heaviness + .8 * defenderAhead(value), {
    hands: twoHandRoll
  }), buildVariant(fingerRollTiming, "step", "real hop", value => .3 + .5 * heaviness + .7 * defenderAhead(value), {
    hands: hopRoll
  }), buildVariant(fingerRollTiming, "tall", "real clock", value => .3 + .5 * flair + .5 * defenderAhead(value), {
    hands: clockRoll
  }), buildVariant(fingerRollTiming, "goofy", "real goofy", goofyFootWeight, {
    hands: goofyRoll
  }), buildVariant(fingerRollTiming, "goofySplit", "real goofy split", value => .7 * goofyFootWeight(value)), buildVariant(fingerRollTiming, "split", "real long finger", value => .4 + .5 * motionSmoothstep(4, 6, value.speed), {
    hands: fingerRoll2
  })];
  const scoopVariants = [buildVariant(scoopTiming, "tuck", "real scoop", () => 1.2, {
    hands: scoop
  }), buildVariant(scoopTiming, "split2", "real scoop wide", value => .4 + .6 * flair + .4 * value.fire, {
    hands: wideScoop
  }), buildVariant(scoopTiming, "goofyTall", "real scoop cradle", goofyFootWeight, {
    hands: cradleScoop
  }), buildVariant(scoopTiming, "tuck2", "real scoop limbo", value => .4 + .3 * flair + .8 * defenderAhead(value), {
    hands: limboScoop
  }), buildVariant(scoopTiming, "tall2", "real scoop tall", () => 1, {
    hands: scoop
  }), buildVariant(scoopTiming, "split", "real scoop split", value => .5 + .4 * motionSmoothstep(4, 6, value.speed), {
    hands: limboScoop
  })];
  const reverseVariants = [buildVariant(reverseTiming, "tall", "real reverse", () => 1.2, {
    hands: reverse
  }), buildVariant(reverseTiming, "power", "real reverse clutch", value => .4 + .4 * flair + .6 * defenderAhead(value), {
    hands: clutchReverse
  }), buildVariant(reverseTiming, "split2", "real reverse blind", value => .3 + .7 * flair + .4 * value.fire, {
    hands: blindReverse
  }), buildVariant(reverseTiming, "tuck2", "real reverse tuck", () => 1, {
    hands: reverse
  }), buildVariant(reverseTiming, "split", "real reverse split", () => .6, {
    hands: reverse
  })];
  const buildEuroSide = value => {
    const [euroStepMotions, euroStepMotions2, euroStepMotions3] = buildEuroStepMotions(persona, kneeLiftScale, value);
    const value2 = value < 0 ? "-" : "";
    const value3 = value > 0 ? ["tuck", "split", "tall2", "power"] : ["goofy", "goofySplit", "goofyTall", "goofyTuck"];
    const apply = (x, y, hands, w) => buildVariant(euroTiming, value3[x], `real euro${value2} ${y}`, w, {
      hands,
      steps: hands.steps,
      before: .9
    });
    return [apply(0, "low", euroStepMotions, () => 1.1), apply(1, "long", euroStepMotions, () => .9), apply(2, "high", euroStepMotions2, value4 => .2 + .5 * flair + .5 * defenderAhead(value4)), apply(3, "hug", euroStepMotions3, value4 => .3 + .7 * heaviness + .6 * defenderAhead(value4))];
  };
  return {
    finger: [fingerVariants, fingerVariants],
    scoop: [scoopVariants, scoopVariants],
    reverse: [reverseVariants, reverseVariants],
    euro: [buildEuroSide(1), buildEuroSide(-1)]
  };
}

export { buildLayupVariantPairs }
