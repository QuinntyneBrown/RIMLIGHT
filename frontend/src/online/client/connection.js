// Discovery and connection state. See issues 111, 112, 119.

import { normalizeRoomCode, roomLimits, roomProtocolVersion } from '../protocol/fields.js'
import { RoomConnectionError, withRoomTimeout } from '../protocol/timeouts.js'
import { makeRoomPass, roomPassCount } from '../protocol/resume.js'
import { buildRoomMatchConfig, roomGameDataHash } from '../protocol/game.js'
import { parseRoomHostMessage } from '../protocol/responses.js'
import { applyLobbyUpdate } from './lobby.js'
import { ClientSession } from './session.js'

// Allow 12,000 ms each for opening the line and receiving welcome during entry and check elapsed time against the same limit before scheduling a retry after a dropped line.
const connectTimeoutMs = 12e3;
// Allow up to six seconds to open the retry connection and a separate six seconds to receive its welcome.
const reconnectTimeoutMs = 6e3;
// Treat more than six seconds of silence as a drop, counting at most four seconds when the check runs over a second late.
const silenceTimeoutMs = 6e3;
// Refresh the saved visit every second before checking for silence, including while the client is reconnecting.
const heartbeatMs = 1e3;
// Repeat the final 2500 ms delay for dropped handshakes and reconnects, checking the 60-second reconnect window before scheduling each retry.
const retryDelaysMs = [150, 400, 800, 1500, 2500];
const lineLostMessage = "Lost the line. The server stopped answering.";
const unreachableMessage = "Cannot reach other players from here.";
const noAnswerMessage = "Nobody answered. Try again.";
const invalidCodeMessage = "That is not a room code. They have four letters or numbers.";
const cancelledMessage = "Cancelled.";
class LineDroppedError extends Error {
  constructor() {
    super("The line dropped. Try again.");
  }
}
// Apply room updates before notifying listeners and map drivers to their original slot indices before filtering by peer and sorting by local player number, yielding an empty list for spectators.
class RoomClient {
  backend = "none";
  status = "offline";
  error = null;
  lobby = null;
  you = "";
  session = null;
  env;
  listeners = new Set();
  carrier = null;
  searching = null;
  line = null;
  era = 0;
  visit = 0;
  knock = null;
  place = null;
  name = "";
  index = 0;
  rtt = 0;
  heardAt = 0;
  lostAt = -1;
  cancelRetry = null;
  cancelCheck = null;
  constructor(environment) {
    this.env = environment;
  }
  get ping() {
    if (this.session && !this.session.finished) {
      return this.session.ping;
    }
    return this.rtt;
  }
  onChange(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  emit() {
    for (const item26 of [...this.listeners]) {
      item26();
    }
  }
  probe() {
    if (this.carrier) {
      return Promise.resolve(this.carrier.kind);
    }
    this.searching ??= this.env.find().then(carrier => {
      this.searching = null;
      this.carrier = carrier;
      this.backend = carrier?.kind ?? "none";
      this.emit();
      return this.backend;
    });
    return this.searching;
  }
  async listRooms() {
    await this.probe();
    const {
      carrier: queriedCarrier
    } = this;
    if (queriedCarrier) {
      return queriedCarrier.rooms().catch(() => {
        if (this.carrier === queriedCarrier && this.status !== "online" && this.status !== "connecting") {
          this.carrier = null;
          this.backend = "none";
          this.emit();
        }
        return [];
      });
    }
    return [];
  }
  create(options2) {
    return this.enter({
      kind: "create",
      isPublic: options2.isPublic
    }, options2.name);
  }
  quick(name) {
    return this.enter({
      kind: "quick"
    }, name);
  }
  join(rawCode, name) {
    const code = normalizeRoomCode(rawCode);
    if (code) {
      return this.enter({
        kind: "join",
        code
      }, name);
    }
    this.fail(invalidCodeMessage);
    return Promise.reject(new Error(invalidCodeMessage));
  }
  get unfinished() {
    if (this.lobby) {
      return null;
    }
    return this.recall()?.code ?? null;
  }
  async enter(want, name) {
    const savedPlace = this.recall();
    this.leave();
    const visitId = this.visit;
    this.name = name;
    this.status = "connecting";
    this.error = null;
    this.emit();
    try {
      await this.probe();
      if (visitId !== this.visit) {
        throw new Error(cancelledMessage);
      }
      if (!this.carrier) {
        throw new Error(unreachableMessage);
      }
      this.place = want.kind === "join" && savedPlace?.code === want.code ? savedPlace : this.freshPlace();
      this.remember();
      const value4 = this.env.now() + connectTimeoutMs;
      for (let index16 = 0;; index16++) {
        try {
          await this.dial(want, connectTimeoutMs);
          break;
        } catch (error) {
          if (visitId !== this.visit) {
            throw error;
          }
          if (want.kind === "quick" && error instanceof RoomConnectionError && (error.why === "full" || error.why === "missing")) {
            want = {
              kind: "create",
              isPublic: true
            };
          } else {
            if (!(error instanceof LineDroppedError) || this.env.now() > value4) {
              throw error;
            }
            await new Promise(resolve => {
              this.env.after(retryDelaysMs[Math.min(index16, retryDelaysMs.length - 1)], resolve);
            });
          }
        }
        if (visitId !== this.visit) {
          throw new Error(cancelledMessage);
        }
      }
      if (visitId !== this.visit) {
        throw new Error(cancelledMessage);
      }
    } catch (error2) {
      if (visitId === this.visit) {
        this.fail(error2.message, !(error2 instanceof RoomConnectionError));
      }
      throw error2;
    }
  }
  freshPlace() {
    let seedHex = "";
    for (let index16 = 0; index16 < 4; index16++) {
      seedHex += (this.env.random() >>> 0).toString(16).padStart(8, "0");
    }
    return {
      code: "",
      id: "",
      seed: seedHex,
      pass: roomPassCount - 1,
      at: 0
    };
  }
  async dial(want, timeoutMs) {
    const dialEra = ++this.era;
    const isCurrentDial = () => dialEra === this.era;
    const place = this.place;
    const linePromise = this.carrier.open(want, {
      text: value4 => {
        if (isCurrentDial()) {
          this.hear(value4);
        }
      },
      frame: value4 => {
        if (isCurrentDial()) {
          this.heardAt = this.env.now();
          this.session?.frame(value4);
        }
      },
      lost: () => {
        if (isCurrentDial()) {
          this.dropped();
        }
      }
    });
    const throwNoAnswer = () => {
      throw new Error(noAnswerMessage);
    };
    try {
      const line = await withRoomTimeout(linePromise, timeoutMs, this.env.after, throwNoAnswer);
      if (!isCurrentDial()) {
        line.close();
        return;
      }
      this.line = line;
      this.heardAt = this.env.now();
      const message = {
        t: "hello",
        v: roomProtocolVersion,
        data: roomGameDataHash,
        name: this.name,
        key: makeRoomPass(place.seed, Math.max(0, place.pass--)),
        want
      };
      if (place.id && place.pass >= 0) {
        message.resume = place.id;
      }
      this.remember();
      const promise = new Promise((ok, fail) => {
        this.knock = {
          ok,
          fail
        };
      });
      line.send(JSON.stringify(message));
      await withRoomTimeout(promise, timeoutMs, this.env.after, throwNoAnswer);
    } catch (error) {
      if (isCurrentDial()) {
        this.hangUp();
      }
      linePromise.then(value4 => {
        if (!isCurrentDial()) {
          value4.close();
        }
      }, () => {});
      throw error;
    }
  }
  leave() {
    if (this.line && this.lobby) {
      this.line.send('{"t":"bye"}');
    }
    this.forget();
    const shouldNotify = this.status !== "offline" || this.lobby;
    this.clear();
    this.status = "offline";
    this.error = null;
    if (shouldNotify) {
      this.emit();
    }
  }
  send(action) {
    if (this.line && this.lobby && this.status === "online") {
      this.line.send(JSON.stringify({
        t: "act",
        a: action
      }));
    }
  }
  hangUp() {
    this.era++;
    this.line?.close();
    this.line = null;
    const pendingHandshake = this.knock;
    this.knock = null;
    pendingHandshake?.fail(new Error(noAnswerMessage));
  }
  clear() {
    this.visit++;
    this.hangUp();
    this.carrier?.leave?.();
    this.cancelRetry?.();
    this.cancelCheck?.();
    this.cancelRetry = this.cancelCheck = null;
    this.endSession();
    this.lobby = null;
    this.place = null;
    this.you = "";
    this.rtt = 0;
    this.lostAt = -1;
  }
  fail(error, preserveVisit = false) {
    if (!preserveVisit) {
      this.forget();
    }
    this.clear();
    this.status = "error";
    this.error = error;
    this.emit();
  }
  dropped() {
    this.line = null;
    const pendingHandshake = this.knock;
    this.knock = null;
    if (pendingHandshake) {
      pendingHandshake.fail(new LineDroppedError());
      return;
    }
    if (!(!this.lobby || this.lostAt >= 0)) {
      this.lostAt = this.env.now();
      this.status = "connecting";
      if (this.carrier?.kind === "page") {
        this.session?.freeze();
      }
      this.emit();
      this.retry(0);
    }
  }
  retry(attempt) {
    if (this.env.now() - this.lostAt > roomLimits.resumeMs) {
      this.fail(lineLostMessage);
      return;
    }
    this.cancelRetry = this.env.after(retryDelaysMs[Math.min(attempt, retryDelaysMs.length - 1)], () => {
      this.dial({
        kind: "join",
        code: this.place.code
      }, reconnectTimeoutMs).catch(() => {
        if (this.lobby && this.lostAt >= 0) {
          this.retry(attempt + 1);
        }
      });
    });
  }
  get silence() {
    if (this.status === "online" && this.lobby) {
      return this.env.now() - this.heardAt;
    }
    return 0;
  }
  check() {
    const checkDueAtMs = this.env.now() + heartbeatMs;
    this.cancelCheck = this.env.after(heartbeatMs, () => {
      this.remember();
      const now = this.env.now();
      if (now - checkDueAtMs > 1e3) {
        this.heardAt = Math.max(this.heardAt, now - silenceTimeoutMs + 2e3);
      }
      if (this.status === "online" && this.env.now() - this.heardAt > silenceTimeoutMs) {
        this.era++;
        this.line?.close();
        this.dropped();
      }
      this.check();
    });
  }
  hear(payload) {
    const message = parseRoomHostMessage(payload);
    if (message) {
      switch (this.heardAt = this.env.now(), message.t) {
        case "welcome":
          this.welcomed(message);
          break;
        case "gone":
          {
            const knock = this.knock;
            this.knock = null;
            if (knock && !this.lobby) {
              knock.fail(new RoomConnectionError(message.why, message.text || noAnswerMessage));
            } else {
              this.fail(message.text || lineLostMessage);
              knock?.fail(new Error(message.text || lineLostMessage));
            }
            break;
          }
        case "ping":
          this.line?.send(`{"t":"pong","n":${message.n}}`);
          break;
        case "start":
          if (!this.lobby) {
            break;
          }
          this.open(message.start);
          this.emit();
          break;
        case "lobby":
        case "chat":
        case "pings":
          {
            if (!this.lobby) {
              break;
            }
            this.lobby = applyLobbyUpdate(this.lobby, message);
            if (message.t === "pings") {
              this.rtt = message.p[this.you] ?? this.rtt;
            }
            this.follow();
            this.emit();
            break;
          }
      }
    }
  }
  welcomed(welcome) {
    const pendingHandshake = this.knock;
    this.knock = null;
    const canResumeSession = this.session && welcome.start && this.you === welcome.you && this.session.start.no === welcome.start.no && this.session.start.seed === welcome.start.seed;
    this.you = welcome.you;
    this.index = welcome.index;
    this.lobby = welcome.lobby;
    this.status = "online";
    this.error = null;
    this.lostAt = -1;
    const place = this.place;
    place.code = welcome.lobby.code;
    place.id = welcome.you;
    this.remember();
    if (!this.cancelCheck) {
      this.check();
    }
    if (canResumeSession) {
      this.session.reconnect(welcome.index);
    } else {
      if (welcome.start && welcome.lobby.phase === "match") {
        this.open(welcome.start);
      }
    }
    this.follow();
    this.emit();
    pendingHandshake?.ok();
  }
  open(startRecord) {
    this.endSession();
    const matchConfig = buildRoomMatchConfig(startRecord, this.lobby?.customs ?? {});
    if (!matchConfig) {
      return;
    }
    const localSlots = startRecord.drivers.map((item26, slot) => ({
      ...item26,
      slot
    })).filter(item26 => item26.peer === this.you).sort((left, right) => left.player - right.player).map(item26 => item26.slot);
    this.session = new ClientSession({
      start: startRecord,
      cfg: matchConfig,
      localSlots,
      index: this.index,
      rtt: this.rtt || 80,
      now: this.env.now,
      send: value4 => this.line?.frame(value4)
    });
  }
  follow() {
    const roomPhase = this.lobby?.phase;
    if (roomPhase === "results" && this.session) {
      this.session.finished = true;
    } else {
      if (roomPhase === "lobby" || roomPhase === "starting") {
        this.endSession();
      }
    }
  }
  endSession() {
    this.session?.dispose();
    this.session = null;
  }
  remember() {
    if (this.place?.id) {
      this.place.at = Date.now();
      this.env.note.write(JSON.stringify(this.place));
    }
  }
  forget() {
    this.env.note.write(null);
  }
  recall() {
    try {
      const record = JSON.parse(this.env.note.read() ?? "null");
      if (!record || typeof record.code != "string" || typeof record.id != "string" || typeof record.seed != "string" || !Number.isInteger(record.pass)) {
        return null;
      }
      if (Math.abs(Date.now() - record.at) < roomLimits.resumeMs && normalizeRoomCode(record.code)) {
        return record;
      }
      return null;
    } catch {
      return null;
    }
  }
}

export { RoomClient }
