// Decompose the per-athlete coordinator by responsibility. All its state stays
// on the same object, with no extra per-frame allocation and no mutable imports.
import {separateMethods} from './methods.mjs'

const passes = {
  locomotion: {
    wants:'requestStride', follow:'estimateVelocity', toward:'approachWeight',
    rise:'springWeight', motion:'updateLocomotion', leans:'updateLean', actMirror:'mirrorAction',
  },
  blending: {
    layer:'blendAction', lay:'applyActionMask', turnover:'unwindTurns', tame:'limitVelocity',
    settle:'settlePose', sinks:'landingDepth', spring:'applyLanding', brakes:'brakeStride',
  },
  rim: {
    hanging:'hangWeight', hold:'gripWeight', arc:'swingAngle', swing:'applyRimSwing', rim:'reachRim',
    dangle:'suspendBody', stretch:'stretchBody', gripAt:'rimGrip',
  },
  footwork: {
    legs:'poseLegs', trodden:'trackFootContact', whirl:'pelvisSpin', hipX:'hipWorldX',
    hipZ:'hipWorldZ', short:'legOverreach',
  },
  ball: {
    board:'aimAtBoard', ballGoalFor:'aimBall', along:'offsetBallPath',
    glide:'blendBallPath', haste:'limitBallSpeed', depart:'startBallArc', publishBall:'publishBall',
  },
  hands: {
    hands:'poseHands', seat:'settleGrip', carried:'followHand', swivel:'rotateTargets',
    fend:'avoidBody', lag:'rotateArmOffset', give:'easeOffset', reachFor:'reachTarget',
    swing3:'swingArm', touchFor:'sampleTouch', handSettle:'transitionHand',
  },
}

export function separateAnimator(writers,origins){
  separateMethods(writers,origins,{
    source:'animation/frame.js',className:'AthleteAnimator',receiver:'animator',
    description:'Athlete animation',issues:['071'],passes,
  })
}
