// Results timing constants. See issues 096.

// Report only when the game-over timer exceeds 4.6 seconds on a frame that ends outside replay.
const resultDelaySeconds = 4.6;
// When the timer already exceeds 2.5 seconds, a fresh shoot, pass or trick press advances it to 4.6 before the frame adds elapsed time.
const resultSkipSeconds = 2.5;
const emptyEvents = [];
const nextFrame = () => new Promise(callback => requestAnimationFrame(() => callback()));

export { emptyEvents, nextFrame, resultDelaySeconds, resultSkipSeconds }
