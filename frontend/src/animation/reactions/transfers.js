// Body motion, transfer, contact and reaction tracks. See issues 067.

import { authoredCatches } from './catches.js'
import { lowCatchVariants, receptionClips } from '../receptions.js'
import { claimPickup, dragPickup, patPickup, scoopPickup } from './pickups.js'
import { clapFumble, juggleFumble, tipsFumble } from './fumbles.js'
import { heavyLanding, softLanding, swirlLanding } from './landings.js'

const catchMoves = [...authoredCatches.map(item => ({
  ...item,
  suits: (first, second) => .3 * (item.suits?.(first, second) ?? 1)
})), ...receptionClips];
const pickupMoves = [scoopPickup, patPickup, claimPickup, dragPickup, ...lowCatchVariants(claimPickup, 3), ...lowCatchVariants(patPickup, 2.5)];
const fumbleMoves = [juggleFumble, tipsFumble, clapFumble];
const landingMoves = [softLanding, heavyLanding, swirlLanding];

export { catchMoves, fumbleMoves, landingMoves, pickupMoves }
