// Stream fragmentation, message assembly and page transport. See issues 113.

import { roomLimits } from '../protocol/fields.js'

const countdownSeconds = 5;
const rematchSeconds = 3;
const hostTransferMs = 5e3;
const seatReleaseMs = 15e3;
const minimumResultsMs = 4e3;
const resultsTimeoutMs = 12e4;
const overrideWindowMs = 6e3;
const emptyRoomExpiryMs = roomLimits.resumeMs + 5e3;
const pingIntervalMs = 1e3;
const kickDurationMs = 6e4;
const maxRetainedClients = roomLimits.clients * 2;
const pingSequenceMask = 65535;

export { countdownSeconds, emptyRoomExpiryMs, hostTransferMs, kickDurationMs, maxRetainedClients, minimumResultsMs, overrideWindowMs, pingIntervalMs, pingSequenceMask, rematchSeconds, resultsTimeoutMs, seatReleaseMs }
