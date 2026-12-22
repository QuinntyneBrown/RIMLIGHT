// Feed buffer and page-host simulation. See issues 117.

import { ticksPerSecond } from '../../catalog/rules.js'

// Convert the shared 60 Hz simulation rate to milliseconds per tick for the host's elapsed time accumulator.
const hostTickMs = 1e3 / ticksPerSecond;
// Publish the updated match state on every even tick, including each even tick during catch-up.
const snapshotEveryTicks = 2;
// Cap accumulated time at 250 ms before stepping so one update runs at most 15 ticks and discards excess time.
const maxCatchUpMs = 250;
// Repeat the last frame for up to 30 consecutive missing ticks, then switch to neutral input before applying any late buttons.
const maxHeldInputTicks = 30;
// Allow a loaded feed to control its slots only while its most recent valid packet is less than 3,000 ms old.
const activeDriverMs = 3e3;
// Keep a slot eligible for human control through 480 ticks after movement or button input, refreshing every slot during the intro and tip-off.
const driverGraceTicks = 8 * ticksPerSecond;
// After more than 12,000 ms on hold, allow play with some eligible feeds still loading only if at least one has loaded.
const loadTimeoutMs = 12e3;
// Schedule the next held snapshot 100 ms after each send without queuing missed sends.
const heldSnapshotMs = 100;
// Wait up to 3,000 ms for the expected feed count after a restore before checking the readiness of the feeds present.
const feedJoinWaitMs = 3e3;
// Keep sending final snapshots through 6,000 ms after game over and mark the active runner done on the first update beyond that point.
const resultsGraceMs = 6e3;
// After updating feed timing and any valid acknowledgement, discard the entire batch if its newest tick is more than 90 ticks ahead of the host.
const maxFutureTicks = 90;
// Resend at most 60 ticks of events after the lowest acknowledgement among feeds heard in the last second and prune stored events once they reach 120 ticks old.
const eventResendTicks = 60;
// Include up to three consecutive future frames per slot in a running snapshot, starting at the next tick and stopping at the first gap.
const extraFramesPerSlot = 3;
// Index queued frames and used button masks by tick modulo 128 so late frames less than 128 ticks old can supply missing presses.
const feedRingSize = 128;

export { activeDriverMs, driverGraceTicks, eventResendTicks, extraFramesPerSlot, feedJoinWaitMs, feedRingSize, heldSnapshotMs, hostTickMs, loadTimeoutMs, maxCatchUpMs, maxFutureTicks, maxHeldInputTicks, resultsGraceMs, snapshotEveryTicks }
