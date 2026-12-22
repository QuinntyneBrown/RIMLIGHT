// Results timing constants. See issues 096.

const resultDelaySeconds = 4.6;
const resultSkipSeconds = 2.5;
const emptyEvents = [];
const nextFrame = () => new Promise(callback => requestAnimationFrame(() => callback()));

export { emptyEvents, nextFrame, resultDelaySeconds, resultSkipSeconds }
