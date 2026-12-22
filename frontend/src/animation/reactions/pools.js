// Body motion, transfer, contact and reaction tracks. See issues 067.

import { blockPool, shovePool, stealPool } from './defense.js'
import { skyBlockMoves } from './sky-blocks.js'
import { catchMoves, fumbleMoves, landingMoves, pickupMoves } from './transfers.js'
import { diveMoves } from './dives.js'
import { brokenAnkleMoves, knockdownMoves, plantedStumbles, runningStumbles, stuffedMoves } from './falls.js'

// Return the contact pools cached per athlete, with persona-specific sky blocks and a fixed order of four planted then three running stumbles for the action selector.
const buildContactMovePools = persona => ({
  steal: stealPool(),
  shove: shovePool(),
  block: blockPool(),
  skyblock: skyBlockMoves(persona),
  catch: catchMoves,
  pickup: pickupMoves,
  land: landingMoves,
  fumble: fumbleMoves,
  dive: diveMoves,
  stumble: [...plantedStumbles, ...runningStumbles],
  ankles: brokenAnkleMoves,
  knocked: knockdownMoves,
  stuffed: stuffedMoves
});

export { buildContactMovePools }
