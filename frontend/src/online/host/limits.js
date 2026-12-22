// Stream fragmentation, message assembly and page transport. See issues 113.

import { roomLimits } from '../protocol/fields.js'

// Count down five seconds after a lobby start is confirmed, allowing a player to cancel by standing up or withdrawing readiness.
const countdownSeconds = 5;
// Use a three-second countdown for both a host start from results and a rematch agreed by seated clients.
const rematchSeconds = 3;
// Allow automatic rematches to ignore unready disconnected players at 5,000 ms of absence and replace a disconnected host only after that mark.
const hostTransferMs = 5e3;
// In the lobby, release a disconnected client's seats after 15,000 ms of absence while the client can still resume.
const seatReleaseMs = 15e3;
// A seated guest can schedule a return to the lobby no earlier than 4,000 ms after results begin.
const minimumResultsMs = 4e3;
// Return to the lobby automatically when the results phase has lasted more than 120,000 ms.
const resultsTimeoutMs = 12e4;
// If guests remain unready, accept confirmation up to 6,000 ms after the first start request and repeat the warning only when that interval is exceeded.
const overrideWindowMs = 6e3;
// Return to the lobby if a match with human drivers has none connected for longer than the resume window plus 5,000 ms.
const emptyRoomExpiryMs = roomLimits.resumeMs + 5e3;
// Schedule the next ping 1,000 ms after the current update and broadcast round-trip times on every second ping.
const pingIntervalMs = 1e3;
// For 60,000 ms after a kick, refuse new arrivals from the removed client's origin unless someone from that origin is still connected.
const kickDurationMs = 6e4;
// At twice the live client limit, evict the longest absent client without a seat or, if all absent clients have seats, the longest absent client.
const maxRetainedClients = roomLimits.clients * 2;
// Use the low 16 bits of the ping counter both when sending a ping and when matching its pong before updating round-trip time.
const pingSequenceMask = 65535;

export { countdownSeconds, emptyRoomExpiryMs, hostTransferMs, kickDurationMs, maxRetainedClients, minimumResultsMs, overrideWindowMs, pingIntervalMs, pingSequenceMask, rematchSeconds, resultsTimeoutMs, seatReleaseMs }
