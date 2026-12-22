import {separateMethods} from './methods.mjs'

export function separateCamera(writers,origins){
  separateMethods(writers,origins,{
    source:'presentation/camera.js', className:'MatchCamera', receiver:'rig',
    description:'Match camera', issues:['089','094'],
    passes:{
      tracking:{moods:'trackAction',way:'attackDirection',read:'collectSubjects'},
      framing:{
        axes:'orientAxes',see:'projectPoint',fit:'fitSubjects',side:'fitSideline',
        solve:'solveSideline',hold:'smoothOpenness',hurry:'motionUrgency',point:'targetPose',
      },
      baseline:{
        baseYaw:'attackYaw',baseline:'solveBaseline',readStick:'readStrongestStick',
        noteStick:'beginReversal',stick:'updateStickYaw',
      },
      cinematics:{
        lookPose:'lookAt',shot:'adjustFov',reach:'aspectScale',intro:'openingShot',
        crowd:'occlusionPenalty',add:'accumulateSpline',along:'sampleSpline',smooth:'smoothPath',
        radius:'orbitRadius',height:'orbitHeight',plan:'planReplay',replay:'followReplay',
        hug:'expandBounds',front:'winningAngle',win:'winningShot',swoop:'blendShot',
      },
    }
  })
}

