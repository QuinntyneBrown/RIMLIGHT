// Trick tracks, dribble variants and stage poses. See issues 069.

import { stancePoseJump, stancePoseNoise, stancePoseOne, stancePosePocket, stancePoseRoar, stancePoseStrut, stancePoseWalk, stancePoseWave, stancePoseWide, stancePoseWings } from './entrances.js'
import { stancePoseAloof, stancePoseKick, stancePoseRock, stancePoseRoof, stancePoseSink, stancePoseSpent, stancePoseSway, stancePreviewPoses } from './celebrations.js'
import { ballPoseCarry, ballPoseHome } from './grips.js'
import { carriedStances, dribbleRate, lazyPreview, listPreviewTrickIndices, listWeightedPreviewPoses, previewDribble, previewLowDribble, previewSpeed, previewTempo, previewTrick, weightedPreview } from './selection.js'
import { createAnimationState } from '../state.js'
import { buildAthleteGesturePools } from '../style.js'
import { buildEmotePool } from '../emotes/catalog.js'
import { emoteIndex } from '../../catalog/moves.js'
import { ballKey, fingertipKey, signatureCelebration } from '../poses.js'
import { ballPoseGather, ballPoseRelease } from './balance.js'
import { ballPoseCarried, ballPoseOneHanded, ballPreviewPoses } from './carry.js'
import { ballPoseChange, ballPoseHitch, ballPoseLook, ballPoseRestHand, ballPoseThrough } from './ball.js'
import { previewCrossover, spinHand, spinPreviews, spinsByStyle } from './spins.js'
import { keyframe } from '../../motion/decoder.js'

const previewCheers = {
  bounce: [stancePoseJump, stancePoseWings, stancePoseOne],
  heavy: [stancePoseRoar, stancePoseJump, stancePoseOne],
  cool: [stancePoseOne, stancePoseRoar],
  stoic: [stancePoseOne],
  loose: [stancePoseJump, stancePoseWings],
  proud: [stancePoseRoar, stancePoseOne, stancePoseJump]
};
const previewRests = {
  bounce: [stancePoseRock, stancePoseRoof],
  heavy: [stancePoseRoof, stancePoseSway, stancePoseRock],
  cool: [stancePoseRock, stancePoseSway],
  stoic: [stancePoseRock],
  loose: [stancePoseSway, stancePoseRock],
  proud: [stancePoseRoof, stancePoseRock, stancePoseSway]
};
const previewIdleMoves = {
  bounce: [stancePoseSpent, stancePoseSink, stancePoseKick],
  heavy: [stancePoseSpent, stancePoseKick, stancePoseSink],
  cool: [stancePoseAloof, stancePoseKick],
  stoic: [stancePoseAloof, stancePoseSpent],
  loose: [stancePoseKick, stancePoseSink, stancePoseSpent],
  proud: [stancePoseKick, stancePoseAloof, stancePoseSpent]
};
const previewContext = {};
const previewPauses = [1.7, 2.5, 3.6].map(dur => () => [{
  move: null,
  dur
}]);
// Build openings, weighted sequences and rests for each showcase mode, giving the athlete's personal gesture priority over ranked taunts on selection and victory.
function buildAthleteShowcasePlan(mode, persona, athleteState, context) {
  const {
    def: athleteDef,
    style
  } = persona;
  const idleStyle = style.idle;
  const idleStance = ballPoseHome[idleStyle];
  const tempo = previewTempo[idleStyle] * (.95 + .1 * persona.quirk("tempo"));
  const neutralMotion = createAnimationState();
  const gestures = buildAthleteGesturePools(persona);
  const tauntSuitability = value9 => value9.suits?.(previewContext, persona) ?? 1;
  const tauntOpenings = [...buildEmotePool()[emoteIndex(athleteDef.taunt)]].sort((left, right) => tauntSuitability(right) - tauntSuitability(left)).map(move => lazyPreview(() => [{
    move,
    dur: move.clip.dur + (move.tail ?? 0)
  }]));
  const toGestureStep = ({
    bit: value9
  }) => ({
    move: {
      ...value9.move,
      into: undefined,
      rise: 7
    },
    dur: value9.score.dur,
    side: value9.side === "L" || value9.side === "R" || value9.side === "any" ? value9.side : undefined
  });
  const weightGestureRows = (items4, second) => items4.map(item => ({
    w: item.w * second,
    row: lazyPreview(() => [toGestureStep(item)])
  }));
  const eligibleHabits = gestures.habits.filter(item => item.bit.when(neutralMotion, context, athleteState) > .2);
  const personalGesture = signatureCelebration[athleteDef.id];
  const personalOpening = personalGesture && lazyPreview(() => [toGestureStep({
    bit: personalGesture
  })]);
  const otherHighlightGestures = gestures.great.filter(item => item.bit !== personalGesture);
  const withWalkoutSpeed = value9 => ({
    ...value9,
    speed: previewSpeed[idleStyle]
  });
  switch (mode) {
    case "idle_ready":
    case "picked":
      {
        const value = listWeightedPreviewPoses(persona, 0);
        const values = listPreviewTrickIndices(persona);
        const apply = value9 => [ballPoseRelease(idleStance), previewDribble(3 + value9 % 2), previewTrick(values[value9 % values.length]), previewDribble(2), ...(value9 % 2 ? [previewTrick(values[(value9 + 1) % values.length]), previewDribble(2)] : []), ballPoseGather(idleStance)];
        const value2 = value.flatMap(({
          name: value9,
          w: value10
        }) => value9 === "live" ? values.slice(0, 4).map((item, index) => weightedPreview(value10 * .4, () => apply(index))) : [weightedPreview(value10, () => [ballPreviewPoses[value9](idleStance)])]);
        const items = [];
        const value3 = eligibleHabits.flatMap(value9 => {
          const row = ballPoseCarried(value9.bit, idleStance);
          if (row && mode !== "picked" && carriedStances.has(value9.bit.name)) {
            items.push(row);
            return [];
          }
          if (row) {
            return [{
              w: value9.w * (mode === "picked" ? 1.2 : 3),
              row
            }];
          }
          const value10 = ballPoseOneHanded(value9.bit);
          if (value10) {
            return [weightedPreview(value9.w * .55, () => [value10])];
          }
          return [];
        });
        return {
          openings: mode === "picked" ? personalOpening ? [personalOpening, ...tauntOpenings] : tauntOpenings : [value2[0].row],
          bag: [...value2, ...value3],
          rests: [...items, ...(items.length > 2 ? [ballPoseChange] : [ballPoseLook, ballPoseChange, ballPoseRestHand, ballPoseThrough, ballPoseHitch]).map(callback => lazyPreview(() => [callback(idleStance)]))],
          often: items.length > 2 ? .9 : .55,
          tempo
        };
      }
    case "idle_cool":
      {
        const bag = [...listWeightedPreviewPoses(persona, 1).map(entry => weightedPreview(entry.w * .55, () => [{
          ...stancePreviewPoses[entry.name],
          side: "any"
        }])), ...eligibleHabits.map(item => ({
          w: item.w * (item.bit.needs ? 1.7 : .55),
          row: lazyPreview(() => [toGestureStep(item)])
        }))];
        return {
          openings: [bag[0].row],
          bag,
          rests: previewPauses,
          often: .62,
          tempo
        };
      }
    case "idle_spin":
      {
        const items2 = spinsByStyle[idleStyle].split(" ");
        return {
          openings: [lazyPreview(() => [spinPreviews.watch(idleStance)])],
          bag: items2.map((item, index) => weightedPreview(1.6 - index * .14, () => [spinPreviews[item](idleStance)])),
          rests: [],
          often: 0,
          tempo
        };
      }
    case "dribble_show":
      {
        const items3 = listPreviewTrickIndices(persona);
        return {
          openings: [() => [previewDribble(3)]],
          rests: [() => [previewDribble(3)], () => [previewLowDribble(5)]],
          often: .35,
          tempo: 1,
          bag: [...items3.map((item, index) => weightedPreview(index ? 1 : 2.6, () => index % 2 ? [previewLowDribble(4), previewTrick(item), previewDribble(2)] : [previewTrick(item), previewDribble(2 + index % 3)])), weightedPreview(1.6, () => [previewCrossover(2, 1.1), previewDribble(2)]), weightedPreview(1, () => [previewCrossover(3, .92), previewDribble(3)])]
        };
      }
    case "win":
      return {
        openings: personalOpening ? [personalOpening, ...tauntOpenings] : tauntOpenings,
        bag: [...previewCheers[idleStyle].map((item, index) => weightedPreview(1.2 - index * .3, () => [item])), ...weightGestureRows(gestures.joy, .45), ...tauntOpenings.map(row => ({
          w: .9,
          row
        })), ...(personalOpening ? [{
          w: 1.8,
          row: personalOpening
        }] : []), ...weightGestureRows(otherHighlightGestures, .7)],
        rests: previewRests[idleStyle].map(item => () => [item]),
        often: .6,
        tempo,
        mood: "hype"
      };
    case "lose":
      return {
        openings: [() => [previewIdleMoves[idleStyle][0]]],
        bag: [...previewIdleMoves[idleStyle].map((item, index) => weightedPreview(1.6 - index * .3, () => [item])), ...weightGestureRows([...gestures.grief, ...gestures.shame], .8)],
        rests: previewPauses,
        often: .6,
        tempo,
        mood: "down"
      };
    case "walkout":
      {
        const value4 = previewSpeed[idleStyle];
        const value5 = stancePoseWalk("stage:carry", 4.4, value4, [keyframe(0, {
          ...ballPoseCarry,
          hd: [2, 0, 0]
        }), keyframe(1.6, {
          hd: [1, 18, 0]
        }), keyframe(3.2, {
          hd: [3, -10, 0]
        })], {
          over: {
            L: 0,
            torso: 0
          },
          ball: [ballKey(0, "R", [-16, 58, 2], {
            n: [-.72, -.35, .6],
            f: [.45, -.5, .75]
          }), ballKey(4.4, "R", [-16, 58, 2])],
          face: "focus"
        });
        const value6 = stancePoseWalk("stage:spin", 4.6, value4, [keyframe(0, {
          ...spinHand,
          hd: [-6, -16, -3]
        }), keyframe(1.6, {
          hd: [-6, 4, -2],
          look: 1
        }), keyframe(3, {
          hd: [-10, -20, -4],
          look: .4
        })], {
          over: {
            L: 0,
            torso: 0
          },
          ball: [fingertipKey(0), fingertipKey(4.6)],
          face: "smug"
        });
        const options2 = {
          bounce: [stancePoseWave(value4, {
            ball: true,
            dribble: dribbleRate
          }), stancePoseWave(value4), stancePoseNoise(value4)],
          heavy: [stancePoseNoise(value4), stancePoseWave(value4), stancePoseWide(value4)],
          cool: [stancePosePocket(value4), value6, stancePoseWave(value4)],
          stoic: [value5, stancePosePocket(value4)],
          loose: [value6, stancePosePocket(value4), stancePoseWide(value4)],
          proud: [stancePoseWide(value4), stancePoseNoise(value4), value5]
        };
        const value7 = stancePoseStrut(2.6, value4, idleStyle === "stoic" ? "focus" : "smug", idleStyle === "proud" ? -7 : -3);
        const value8 = gestures.habits.flatMap(value9 => value9.bit.run ? [{
          w: value9.w * .4,
          row: () => [withWalkoutSpeed({
            ...toGestureStep(value9),
            move: value9.bit.run
          })]
        }] : []);
        return {
          openings: [() => [options2[idleStyle][0]]],
          bag: [...options2[idleStyle].map((item, index) => weightedPreview(1.8 - index * .3, () => [item])), ...value8],
          rests: [() => [value7]],
          often: .8,
          tempo: 1
        };
      }
  }
}

export { buildAthleteShowcasePlan }
