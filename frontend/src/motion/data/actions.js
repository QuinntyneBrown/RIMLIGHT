// Keep authored order. Duplicate recording IDs, if present, resolve to the last loaded clip.
import shooting from './actions-1.json' with {type:'json'}
import layupsAndTurns from './actions-2.json' with {type:'json'}
import handling from './actions-3.json' with {type:'json'}
import defense from './actions-4.json' with {type:'json'}
import pivots from './actions-5.json' with {type:'json'}
import rollsAndVariations from './actions-6.json' with {type:'json'}
import gestures from './actions-7.json' with {type:'json'}
import stage from './actions-8.json' with {type:'json'}
export const SETS = [shooting, layupsAndTurns, handling, defense, pivots, rollsAndVariations, gestures, stage]
