// Trick tracks, dribble variants and stage poses. See issues 069.

import { createAthleteStyle } from './style.js'
import { hashText } from '../match/math.js'

const idleLooseness = {
  loose: 1.3,
  cool: 1.15,
  bounce: 1.1,
  proud: 1,
  heavy: .95,
  stoic: .75
};
const createAnimatorPersona = athlete => {
  const style = createAthleteStyle(athlete);
  const quirk = value => hashText(`${athlete.id}/${value}`) % 10007 / 10007;
  return {
    def: athlete,
    style,
    quirk,
    late: .8 + .55 * style.heavy + .1 * (quirk("late") - .5),
    loose: idleLooseness[style.idle] * (.92 + .16 * quirk("loose"))
  };
};

export { createAnimatorPersona }
