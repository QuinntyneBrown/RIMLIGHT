// Result story, statistics and rematch controls. See issues 096, 120.

import { ballModes, matchPhases } from '../../catalog/rules.js'

function shouldHoldCommentary(scene) {
  const view = scene.view;
  if (view.phase !== matchPhases.Live) {
    return false;
  }
  const {
    target,
    shotClock
  } = scene.cfg.rules;
  if (shotClock > 0 && view.shotClock < 5 || view.ball.mode === ballModes.Shot) {
    return true;
  }
  return target > 0 && Math.max(view.score[0], view.score[1]) >= target - 1;
}

export { shouldHoldCommentary }
