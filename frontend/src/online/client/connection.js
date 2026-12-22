// Discovery and connection state. See issues 111, 112, 119.

import { normalizeRoomCode, roomLimits, roomProtocolVersion } from '../protocol/fields.js'
import { RoomConnectionError, withRoomTimeout } from '../protocol/timeouts.js'
import { makeRoomPass, roomPassCount } from '../protocol/resume.js'
import { buildRoomMatchConfig, roomGameDataHash } from '../protocol/game.js'
import { parseRoomHostMessage } from '../protocol/responses.js'
import { applyLobbyUpdate } from './lobby.js'
import { ClientSession } from './session.js'

const connectTimeoutMs = 12e3;
const reconnectTimeoutMs = 6e3;
const silenceTimeoutMs = 6e3;
const heartbeatMs = 1e3;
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
  constructor(env) {
    this.env = env;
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
    for (const item28 of [...this.listeners]) {
      item28();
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
      carrier
    } = this;
    if (carrier) {
      return carrier.rooms().catch(() => {
        if (this.carrier === carrier && this.status !== "online" && this.status !== "connecting") {
          this.carrier = null;
          this.backend = "none";
          this.emit();
        }
        return [];
      });
    }
    return [];
  }
  create(entry) {
    return this.enter({
      kind: "create",
      isPublic: entry.isPublic
    }, entry.name);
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
    const value4 = this.recall();
    this.leave();
    const visit = this.visit;
    this.name = name;
    this.status = "connecting";
    this.error = null;
    this.emit();
    try {
      await this.probe();
      if (visit !== this.visit) {
        throw new Error(cancelledMessage);
      }
      if (!this.carrier) {
        throw new Error(unreachableMessage);
      }
      this.place = want.kind === "join" && value4?.code === want.code ? value4 : this.freshPlace();
      this.remember();
      const value5 = this.env.now() + connectTimeoutMs;
      for (let index16 = 0;; index16++) {
        try {
          await this.dial(want, connectTimeoutMs);
          break;
        } catch (error) {
          if (visit !== this.visit) {
            throw error;
          }
          if (want.kind === "quick" && error instanceof RoomConnectionError && (error.why === "full" || error.why === "missing")) {
            want = {
              kind: "create",
              isPublic: true
            };
          } else {
            if (!(error instanceof LineDroppedError) || this.env.now() > value5) {
              throw error;
            }
            await new Promise(resolve => {
              this.env.after(retryDelaysMs[Math.min(index16, retryDelaysMs.length - 1)], resolve);
            });
          }
        }
        if (visit !== this.visit) {
          throw new Error(cancelledMessage);
        }
      }
      if (visit !== this.visit) {
        throw new Error(cancelledMessage);
      }
    } catch (error2) {
      if (visit === this.visit) {
        this.fail(error2.message, !(error2 instanceof RoomConnectionError));
      }
      throw error2;
    }
  }
  freshPlace() {
    let seed = "";
    for (let index16 = 0; index16 < 4; index16++) {
      seed += (this.env.random() >>> 0).toString(16).padStart(8, "0");
    }
    return {
      code: "",
      id: "",
      seed,
      pass: roomPassCount - 1,
      at: 0
    };
  }
  async dial(want, timeoutMs) {
    const value4 = ++this.era;
    const apply3 = () => value4 === this.era;
    const record = this.place;
    const value5 = this.carrier.open(want, {
      text: value6 => {
        if (apply3()) {
          this.hear(value6);
        }
      },
      frame: value6 => {
        if (apply3()) {
          this.heardAt = this.env.now();
          this.session?.frame(value6);
        }
      },
      lost: () => {
        if (apply3()) {
          this.dropped();
        }
      }
    });
    const apply4 = () => {
      throw new Error(noAnswerMessage);
    };
    try {
      const line = await withRoomTimeout(value5, timeoutMs, this.env.after, apply4);
      if (!apply3()) {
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
        key: makeRoomPass(record.seed, Math.max(0, record.pass--)),
        want
      };
      if (record.id && record.pass >= 0) {
        message.resume = record.id;
      }
      this.remember();
      const promise = new Promise((ok, fail) => {
        this.knock = {
          ok,
          fail
        };
      });
      line.send(JSON.stringify(message));
      await withRoomTimeout(promise, timeoutMs, this.env.after, apply4);
    } catch (error) {
      if (apply3()) {
        this.hangUp();
      }
      value5.then(value6 => {
        if (!apply3()) {
          value6.close();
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
    const value4 = this.status !== "offline" || this.lobby;
    this.clear();
    this.status = "offline";
    this.error = null;
    if (value4) {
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
    const knock = this.knock;
    this.knock = null;
    knock?.fail(new Error(noAnswerMessage));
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
    const knock = this.knock;
    this.knock = null;
    if (knock) {
      knock.fail(new LineDroppedError());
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
    const value4 = this.env.now() + heartbeatMs;
    this.cancelCheck = this.env.after(heartbeatMs, () => {
      this.remember();
      const now = this.env.now();
      if (now - value4 > 1e3) {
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
    const localSlots = startRecord.drivers.map((item28, slot) => ({
      ...item28,
      slot
    })).filter(item28 => item28.peer === this.you).sort((left, right) => left.player - right.player).map(item28 => item28.slot);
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
