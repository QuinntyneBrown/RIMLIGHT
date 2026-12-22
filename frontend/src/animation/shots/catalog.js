// Takeoff, finish and release pose recipes. See issues 068.

import { jumpersJumpShots, skyShots } from './jumpers.js'
import { fadeShots } from './fades.js'
import { buildHookShotVariants, floaters } from './runners.js'
import { shotStyle } from './style.js'
import { jumpShots, layups } from '../../catalog/moves.js'
import { pumpFakes } from './pump.js'
import { buildLayupVariantPairs } from '../layups/recorded.js'

const shotsById = {
  jumper: jumpersJumpShots,
  fade: fadeShots,
  floater: floaters,
  hook: buildHookShotVariants,
  sky: skyShots
};
const buildShotPool = persona => {
  const value = shotStyle(persona);
  return jumpShots.map(record => shotsById[record.id](persona, value));
};
const buildPumpPool = persona => pumpFakes(persona, shotStyle(persona));
const buildLayupPool = persona => {
  const layupVariantPairs = buildLayupVariantPairs(persona);
  return layups.map(record => layupVariantPairs[record.id]);
};

export { buildLayupPool, buildPumpPool, buildShotPool }
