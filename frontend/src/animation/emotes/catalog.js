// Takeoff, finish and release pose recipes. See issues 068.

import { bowEmote, candleEmote, counterEmote, crownEmote, curtainEmote, dimmerEmote, foundEmote, lampsEmote, sweepEmote, switchEmote } from './signatures.js'
import { dispatchEmote, eyesEmote, forYouEmote, lotusEmote, phoneEmote, saluteEmote, stareEmote } from './expressions.js'
import { conductorEmote, crowdEmote, flexEmote, heelsEmote, introduceEmote, twoStepEmote } from './crowd.js'
import { brushEmote, cutEmote, doneEmote, kiteEmote, swimEmote, underwaterEmote } from './gestures.js'
import { emotes } from '../../catalog/moves.js'

const emotesById = {
  switch: [switchEmote, lampsEmote],
  dimmer: [dimmerEmote, candleEmote, lotusEmote],
  crown: [crownEmote, foundEmote],
  sweep: [sweepEmote, counterEmote],
  bow: [bowEmote, curtainEmote],
  flex: [flexEmote, introduceEmote],
  crowd: [crowdEmote, conductorEmote],
  twostep: [twoStepEmote, heelsEmote],
  brush: [brushEmote, doneEmote],
  kite: [kiteEmote, cutEmote],
  swim: [swimEmote, underwaterEmote],
  phone: [phoneEmote, forYouEmote],
  stare: [stareEmote, eyesEmote],
  salute: [saluteEmote, dispatchEmote]
};
const buildEmotePool = persona => emotes.map(record => emotesById[record.id]);

export { buildEmotePool }
