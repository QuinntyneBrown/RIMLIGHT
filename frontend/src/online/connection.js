// Discovery and connection state. See issues 111, 112, 119.

import { ProtocolController1, buildRoomMatchConfig, normalizeRoomCode, parseRoomHostMessage, protocolHelper1, protocolLimit1, roomGameDataHash, roomLimits } from './protocol.js'
import { packetsHelper3, packetsLimit1 } from './packets.js'
import { transportHelper1 } from './transport.js'
import { PredictionController4 } from './prediction.js'

const connectionLimit1 = 12e3;
const connectionLimit2 = 6e3;
const connectionLimit3 = 6e3;
const connectionLimit4 = 1e3;
const connectionTable1 = [150, 400, 800, 1500, 2500];
const connectionText1 = "Lost the line. The server stopped answering.";
const connectionText2 = "Cannot reach other players from here.";
const connectionText3 = "Nobody answered. Try again.";
const connectionText4 = "That is not a room code. They have four letters or numbers.";
const connectionText5 = "Cancelled.";
class ConnectionController1 extends Error {
  constructor() {
    super("The line dropped. Try again.");
  }
}
// Use the visit ID to ignore stale entry attempts, reuse a saved place only for a matching join and retry a quick request as public creation when the room is full or missing.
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
  onChange(value4) {
    this.listeners.add(value4);
    return () => this.listeners.delete(value4);
  }
  emit() {
    for (const item29 of [...this.listeners]) {
      item29();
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
  create(options2) {
    return this.enter({
      kind: "create",
      isPublic: options2.isPublic
    }, options2.name);
  }
  quick(playerName) {
    return this.enter({
      kind: "quick"
    }, playerName);
  }
  join(rawCode, playerName) {
    const code = normalizeRoomCode(rawCode);
    if (code) {
      return this.enter({
        kind: "join",
        code
      }, playerName);
    }
    this.fail(connectionText4);
    return Promise.reject(new Error(connectionText4));
  }
  get unfinished() {
    if (this.lobby) {
      return null;
    }
    return this.recall()?.code ?? null;
  }
  async enter(entryRequest, playerName) {
    const savedPlace = this.recall();
    this.leave();
    const visitId = this.visit;
    this.name = playerName;
    this.status = "connecting";
    this.error = null;
    this.emit();
    try {
      await this.probe();
      if (visitId !== this.visit) {
        throw new Error(connectionText5);
      }
      if (!this.carrier) {
        throw new Error(connectionText2);
      }
      this.place = entryRequest.kind === "join" && savedPlace?.code === entryRequest.code ? savedPlace : this.freshPlace();
      this.remember();
      const value4 = this.env.now() + connectionLimit1;
      for (let index16 = 0;; index16++) {
        try {
          await this.dial(entryRequest, connectionLimit1);
          break;
        } catch (error) {
          if (visitId !== this.visit) {
            throw error;
          }
          if (entryRequest.kind === "quick" && error instanceof ProtocolController1 && (error.why === "full" || error.why === "missing")) {
            entryRequest = {
              kind: "create",
              isPublic: true
            };
          } else {
            if (!(error instanceof ConnectionController1) || this.env.now() > value4) {
              throw error;
            }
            await new Promise(resolve => {
              this.env.after(connectionTable1[Math.min(index16, connectionTable1.length - 1)], resolve);
            });
          }
        }
        if (visitId !== this.visit) {
          throw new Error(connectionText5);
        }
      }
      if (visitId !== this.visit) {
        throw new Error(connectionText5);
      }
    } catch (error2) {
      if (visitId === this.visit) {
        this.fail(error2.message, !(error2 instanceof ProtocolController1));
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
      pass: packetsLimit1 - 1,
      at: 0
    };
  }
  async dial(entryRequest, timeoutMs) {
    const dialEra = ++this.era;
    const isCurrentDial = () => dialEra === this.era;
    const place = this.place;
    const linePromise = this.carrier.open(entryRequest, {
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
      throw new Error(connectionText3);
    };
    try {
      const line = await protocolHelper1(linePromise, timeoutMs, this.env.after, throwNoAnswer);
      if (!isCurrentDial()) {
        line.close();
        return;
      }
      this.line = line;
      this.heardAt = this.env.now();
      const message = {
        t: "hello",
        v: protocolLimit1,
        data: roomGameDataHash,
        name: this.name,
        key: packetsHelper3(place.seed, Math.max(0, place.pass--)),
        want: entryRequest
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
      await protocolHelper1(promise, timeoutMs, this.env.after, throwNoAnswer);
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
  send(value4) {
    if (this.line && this.lobby && this.status === "online") {
      this.line.send(JSON.stringify({
        t: "act",
        a: value4
      }));
    }
  }
  hangUp() {
    this.era++;
    this.line?.close();
    this.line = null;
    const knock = this.knock;
    this.knock = null;
    knock?.fail(new Error(connectionText3));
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
  fail(message, keepSavedPlace = false) {
    if (!keepSavedPlace) {
      this.forget();
    }
    this.clear();
    this.status = "error";
    this.error = message;
    this.emit();
  }
  dropped() {
    this.line = null;
    const knock = this.knock;
    this.knock = null;
    if (knock) {
      knock.fail(new ConnectionController1());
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
  retry(value4) {
    if (this.env.now() - this.lostAt > roomLimits.resumeMs) {
      this.fail(connectionText1);
      return;
    }
    this.cancelRetry = this.env.after(connectionTable1[Math.min(value4, connectionTable1.length - 1)], () => {
      this.dial({
        kind: "join",
        code: this.place.code
      }, connectionLimit2).catch(() => {
        if (this.lobby && this.lostAt >= 0) {
          this.retry(value4 + 1);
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
    const value4 = this.env.now() + connectionLimit4;
    this.cancelCheck = this.env.after(connectionLimit4, () => {
      this.remember();
      const now = this.env.now();
      if (now - value4 > 1e3) {
        this.heardAt = Math.max(this.heardAt, now - connectionLimit3 + 2e3);
      }
      if (this.status === "online" && this.env.now() - this.heardAt > connectionLimit3) {
        this.era++;
        this.line?.close();
        this.dropped();
      }
      this.check();
    });
  }
  hear(value4) {
    const roomHostMessage = parseRoomHostMessage(value4);
    if (roomHostMessage) {
      switch (this.heardAt = this.env.now(), roomHostMessage.t) {
        case "welcome":
          this.welcomed(roomHostMessage);
          break;
        case "gone":
          {
            const knock = this.knock;
            this.knock = null;
            if (knock && !this.lobby) {
              knock.fail(new ProtocolController1(roomHostMessage.why, roomHostMessage.text || connectionText3));
            } else {
              this.fail(roomHostMessage.text || connectionText1);
              knock?.fail(new Error(roomHostMessage.text || connectionText1));
            }
            break;
          }
        case "ping":
          this.line?.send(`{"t":"pong","n":${roomHostMessage.n}}`);
          break;
        case "start":
          if (!this.lobby) {
            break;
          }
          this.open(roomHostMessage.start);
          this.emit();
          break;
        case "lobby":
        case "chat":
        case "pings":
          {
            if (!this.lobby) {
              break;
            }
            this.lobby = transportHelper1(this.lobby, roomHostMessage);
            if (roomHostMessage.t === "pings") {
              this.rtt = roomHostMessage.p[this.you] ?? this.rtt;
            }
            this.follow();
            this.emit();
            break;
          }
      }
    }
  }
  welcomed(value4) {
    const knock = this.knock;
    this.knock = null;
    const value5 = this.session && value4.start && this.you === value4.you && this.session.start.no === value4.start.no && this.session.start.seed === value4.start.seed;
    this.you = value4.you;
    this.index = value4.index;
    this.lobby = value4.lobby;
    this.status = "online";
    this.error = null;
    this.lostAt = -1;
    const record = this.place;
    record.code = value4.lobby.code;
    record.id = value4.you;
    this.remember();
    if (!this.cancelCheck) {
      this.check();
    }
    if (value5) {
      this.session.reconnect(value4.index);
    } else {
      if (value4.start && value4.lobby.phase === "match") {
        this.open(value4.start);
      }
    }
    this.follow();
    this.emit();
    knock?.ok();
  }
  open(start) {
    this.endSession();
    const cfg = buildRoomMatchConfig(start, this.lobby?.customs ?? {});
    if (!cfg) {
      return;
    }
    const localSlots = start.drivers.map((item29, slot) => ({
      ...item29,
      slot
    })).filter(item29 => item29.peer === this.you).sort((left, right) => left.player - right.player).map(item29 => item29.slot);
    this.session = new PredictionController4({
      start,
      cfg,
      localSlots,
      index: this.index,
      rtt: this.rtt || 80,
      now: this.env.now,
      send: value4 => this.line?.frame(value4)
    });
  }
  follow() {
    const phase = this.lobby?.phase;
    if (phase === "results" && this.session) {
      this.session.finished = true;
    } else {
      if (phase === "lobby" || phase === "starting") {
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
