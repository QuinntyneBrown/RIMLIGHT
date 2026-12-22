// Feed buffer and page-host simulation. See issues 117.

import { ticksPerSecond } from '../../catalog/rules.js'

const hostTickMs = 1e3 / ticksPerSecond;
const snapshotEveryTicks = 2;
const maxCatchUpMs = 250;
const maxHeldInputTicks = 30;
const activeDriverMs = 3e3;
const driverGraceTicks = 8 * ticksPerSecond;
const loadTimeoutMs = 12e3;
const heldSnapshotMs = 100;
const feedJoinWaitMs = 3e3;
const resultsGraceMs = 6e3;
const maxFutureTicks = 90;
const eventResendTicks = 60;
const extraFramesPerSlot = 3;
const feedRingSize = 128;

export { activeDriverMs, driverGraceTicks, eventResendTicks, extraFramesPerSlot, feedJoinWaitMs, feedRingSize, heldSnapshotMs, hostTickMs, loadTimeoutMs, maxCatchUpMs, maxFutureTicks, maxHeldInputTicks, resultsGraceMs, snapshotEveryTicks }
