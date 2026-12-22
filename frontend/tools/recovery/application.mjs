import {separateMethods} from './methods.mjs'

export function separateApplication(writers,origins){
  separateMethods(writers,origins,{
    source:'app/application.js',className:'GameApplication',receiver:'app',delegate:true,
    description:'Match integration', issues:['089','091','094','095','096'],
    passes:{
      aiming:{matesOf:'passTargets',onMate:'aimAtPlayer',cursorOnFloor:'projectToCourt'},
      'open-match':{configFor:'configureLineup',startLocal:'startLocalMatch',open:'openMatch',close:'closeMatch',unwind:'restoreStage'},
      interruptions:{pause:'pauseMatch',restart:'restartMatch',quit:'leaveMatch',guardDevices:'pauseOnDisconnect'},
      settlement:{record:'recordResult'},
      'match-frame':{matchFrame:'advanceMatch',watchSkip:'pollReplaySkip',showReplayMark:'showReplayLabel',pressed:'anySeatPressed'},
      feedback:{rumble:'rumbleOnEvent',thud:'rumbleOnContact'},
    },
  })
}

