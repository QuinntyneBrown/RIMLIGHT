// Appearance presets, editor options, randomization and identities. See issues 103, 104.

import { characterThemes, outfitPalettes } from './themes.js'
import { randomIndex, randomRange, randomUnit } from '../../../match/math.js'

// Draw a theme then a palette from one seed, favor earlier choices with early() and round the mean of two range samples to three decimals with near().
class CreatorRandom {
  rng;
  trade;
  palette;
  constructor(seed) {
    this.rng = seed;
    this.trade = this.any(characterThemes);
    this.palette = this.any(outfitPalettes);
  }
  any(choices) {
    return choices[randomIndex(this, choices.length)];
  }
  early(choices) {
    return choices[Math.floor(randomUnit(this) * (.4 + .6 * randomUnit(this)) * choices.length)];
  }
  near(low, high) {
    return Number(((randomRange(this, low, high) + randomRange(this, low, high)) / 2).toFixed(3));
  }
  is(probability) {
    return randomUnit(this) < probability;
  }
}

export { CreatorRandom }
