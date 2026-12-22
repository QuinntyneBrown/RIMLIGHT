// Page lobby, client roles and host actions. See issues 114, 120.

import { defaultRules } from '../../match/config.js'
import { RoomTokenBucket, defaultPlayerName, roomLimits, roomProtocolVersion } from '../protocol/fields.js'
import { buildRoomMatchConfig, resolveRoomAthlete, roomGameDataHash } from '../protocol/game.js'
import { acceptsRoomPass, hashRoomKey } from '../protocol/resume.js'
import { parseRoomClientMessage } from '../protocol/requests.js'
import { countdownSeconds, emptyRoomExpiryMs, hostTransferMs, kickDurationMs, maxRetainedClients, minimumResultsMs, overrideWindowMs, pingIntervalMs, pingSequenceMask, rematchSeconds, resultsTimeoutMs, seatReleaseMs } from './limits.js'
import { decodeInputPacket } from '../codec/inputs.js'
import { athleteCount, teamNames, teamOf, teamSize } from '../../catalog/rules.js'
import { courts } from '../../catalog/courts.js'
import { HostSession } from './session.js'
import { crews, roster } from '../../catalog/roster.js'

// Enforce phase, role and seat ownership checks on the hosting page, limit each client's chat burst to five lines and pair human slots with drivers in seat order at launch.
class PageLobbyAuthority {
  lobby;
  closed = false;
  o;
  clients = new Map();
  dirty = new Set();
  banned = new Map();
  epoch = 0;
  nextId = 1;
  nextChat = 1;
  matches = 0;
  runner = null;
  scored = false;
  startsAt = 0;
  urgedAt = -1 / 0;
  resultsAt = 0;
  lobbyAt = 1 / 0;
  desertedAt = 1 / 0;
  cpuSeats = new Set();
  pingNo = 0;
  nextPing = 0;
  emptyAt;
  keysChanged = false;
  constructor(options2, hostSnapshot) {
    this.o = options2;
    this.emptyAt = options2.now();
    if (hostSnapshot) {
      this.lobby = structuredClone(hostSnapshot.lobby);
      this.restore(hostSnapshot);
    } else {
      this.lobby = {
        code: options2.code,
        phase: "lobby",
        isPublic: options2.isPublic,
        hostId: "",
        seats: this.freshSeats(),
        watchers: [],
        court: "random",
        rules: {
          ...defaultRules,
          practice: false
        },
        countdown: 0,
        chat: [],
        customs: {},
        series: [0, 0],
        nextCourt: null
      };
    }
  }
  connect(port, hello, origin = "") {
    const nowMs = this.o.now();
    if (hello.v !== roomProtocolVersion || hello.data !== roomGameDataHash) {
      return this.refuse(port, "version", "This page is from an older version of the game. Reload it and try again.");
    }
    if (this.closed) {
      return this.refuse(port, "missing", "That game is over.");
    }
    let client = hello.resume ? this.clients.get(hello.resume) : undefined;
    if (client && !acceptsRoomPass(hello.key, client.key)) {
      client = undefined;
    }
    if (!client && origin && hello.name.toLowerCase() !== defaultPlayerName.toLowerCase()) {
      client = [...this.clients.values()].find(entry => !entry.port && entry.origin === origin && entry.name.toLowerCase() === hello.name.toLowerCase());
    }
    if (client) {
      const port2 = client.port;
      client.port = port;
      client.welcomed = false;
      if (port2) {
        this.hangUp(port2, "replaced", "You opened this game somewhere else.");
      }
      client.key = hello.key;
      client.name = this.uniqueName(hello.name, client);
      if (client.missed) {
        this.system(`${client.name} is back`);
      }
      client.missed = false;
      this.returnToSeat(client);
    } else {
      const value4 = this.banned.get(origin);
      if (origin && value4 !== undefined && value4 > nowMs && !this.connected().some(item26 => item26.origin === origin)) {
        return this.refuse(port, "kicked", "The host does not want you in this game right now.");
      }
      if (this.connected().length >= roomLimits.clients) {
        return this.refuse(port, "full", "That game is full.");
      }
      this.makeRoom();
      client = this.newClient(`p${this.nextId}`, this.freeIndex(), this.nextId++, this.uniqueName(hello.name), hello.key, nowMs);
      client.port = port;
      this.clients.set(client.id, client);
      if (!this.lobby.hostId) {
        this.set("hostId", client.id);
      }
      if (this.lobby.phase === "lobby") {
        this.seatSomewhere(client);
      }
      this.system(`${client.name} walked on`);
    }
    client.origin = origin;
    this.emptyAt = 1 / 0;
    this.keysChanged = true;
    this.listWatchers();
    this.enterMatch(client, nowMs);
    this.post(client, {
      t: "welcome",
      you: client.id,
      index: client.index,
      lobby: this.lobby,
      start: this.runner ? this.runner.start : null
    });
    client.welcomed = true;
    this.flush();
    return client.id;
  }
  message(peerId, rawMessage) {
    const client = this.clients.get(peerId);
    if (!client?.port) {
      return;
    }
    const nowMs = this.o.now();
    const message = client.actions.take(nowMs) ? parseRoomClientMessage(rawMessage) : null;
    if (!message) {
      this.strike(client, nowMs);
      return;
    }
    switch (message.t) {
      case "act":
        this.act(client, message.a, nowMs);
        break;
      case "pong":
        if (client.pingAt >= 0 && message.n === (this.pingNo & pingSequenceMask)) {
          const minValue = Math.min(999, nowMs - client.pingAt);
          client.rtt = Math.round(client.rtt ? client.rtt * .6 + minValue * .4 : minValue);
          client.pingAt = -1;
        }
        break;
      case "bye":
        {
          const port = client.port;
          client.port = null;
          port.close();
          this.remove(client, `${client.name} left`);
          break;
        }
    }
    this.flush();
  }
  frame(peerId, bytes) {
    const client = this.clients.get(peerId);
    if (!client?.port) {
      return;
    }
    const nowMs = this.o.now();
    const inputPacket = bytes.length <= roomLimits.frame && client.frames.take(nowMs) ? decodeInputPacket(bytes) : null;
    if (inputPacket) {
      this.runner?.input(client.index, inputPacket, nowMs);
    } else {
      this.strike(client, nowMs);
    }
  }
  disconnect(peerId, port) {
    const client = this.clients.get(peerId);
    if (!(!client || client.port !== port)) {
      client.port = null;
      client.lostAt = this.o.now();
      client.pingAt = -1;
      this.runner?.leave(client.index);
      for (const item26 of this.seatsOf(client)) {
        item26.away = true;
        item26.ping = 0;
        this.touch("seats");
      }
      client.missed = true;
      this.system(`${client.name} lost the line`);
      this.listWatchers();
      this.checkEmpty();
      this.flush();
    }
  }
  update() {
    if (this.closed) {
      return;
    }
    const nowMs = this.o.now();
    this.forgetAbsent(nowMs);
    if (nowMs >= this.nextPing) {
      this.nextPing = nowMs + pingIntervalMs;
      this.sendPings(nowMs);
    }
    if (this.lobby.phase === "starting") {
      this.countDown(nowMs);
    }
    if (this.runner) {
      this.runMatch(this.runner, nowMs);
    }
    if (this.lobby.phase === "results" && (nowMs >= this.lobbyAt || nowMs - this.resultsAt > resultsTimeoutMs)) {
      this.toLobby();
    } else {
      if (this.lobby.phase === "results") {
        this.goOnWithoutThem(nowMs);
      }
    }
    this.flush();
  }
  close(notice) {
    if (!this.closed) {
      this.closed = true;
      for (const item26 of this.clients.values()) {
        if (item26.port) {
          this.hangUp(item26.port, "closed", notice);
        }
      }
      this.clients.clear();
      this.runner = null;
    }
  }
  emptyFor(durationMs) {
    return this.o.now() - this.emptyAt >= durationMs;
  }
  get abandoned() {
    return this.clients.size === 0;
  }
  get playing() {
    return this.runner !== null && !this.runner.held && !this.runner.done;
  }
  summary() {
    return {
      code: this.lobby.code,
      players: this.lobby.seats.filter(item26 => item26.kind === "human").length,
      max: athleteCount,
      court: this.lobby.court,
      phase: this.lobby.phase,
      host: this.clients.get(this.lobby.hostId)?.name ?? ""
    };
  }
  get joinable() {
    return !this.closed && this.connected().length < roomLimits.clients && this.lobby.seats.some(item26 => item26.kind !== "human") && (this.lobby.phase === "lobby" || this.lobby.phase === "results");
  }
  act(client, action, nowMs) {
    const lobby = this.lobby;
    const isHost = client.id === lobby.hostId;
    const isLineupEditable = lobby.phase === "lobby" || lobby.phase === "results";
    switch (action.t) {
      case "name":
        {
          client.name = this.uniqueName(action.name, client);
          for (const item26 of this.seatsOf(client)) {
            item26.name = this.seatName(client, item26.player);
          }
          this.touch("seats");
          this.listWatchers();
          break;
        }
      case "sit":
        if (isLineupEditable) {
          this.sit(client, action.seat, action.player);
        }
        break;
      case "stand":
        {
          if (lobby.phase === "match") {
            break;
          }
          const value4 = this.seatsOf(client).find(item29 => item29.player === action.player);
          if (!value4) {
            break;
          }
          this.freeSeat(value4);
          if (!this.seatsOf(client).length) {
            client.wantsSeat = false;
          }
          this.cancelStart(`${client.name} stood up`);
          this.listWatchers();
          break;
        }
      case "athlete":
        if (isLineupEditable) {
          this.pickAthlete(client, action.seat, action.id, action.custom, isHost);
        }
        break;
      case "ready":
        {
          if (lobby.phase === "match") {
            break;
          }
          for (const item27 of this.seatsOf(client)) {
            item27.ready = action.ready;
          }
          this.touch("seats");
          if (action.ready) {
            if (lobby.phase === "results") {
              this.tryRematch(client);
            }
          } else {
            this.cancelStart(`${client.name} is not ready`);
          }
          break;
        }
      case "court":
        if (isHost && isLineupEditable) {
          this.set("court", action.id);
        }
        break;
      case "rules":
        if (isHost && isLineupEditable) {
          // Keep the current rules when a client requests a clock outside the menu (L2-063).
          if ([0, 12, 20, 30].includes(action.rules.shotClock)) {
            this.set("rules", action.rules);
          }
        }
        break;
      case "public":
        if (isHost) {
          this.set("isPublic", action.on);
        }
        break;
      case "cpu":
        {
          const seat = lobby.seats[action.seat];
          if (!isHost || !isLineupEditable || seat.kind === "human") {
            break;
          }
          if (action.on) {
            this.cpuSeats.add(seat.index);
          } else {
            this.cpuSeats.delete(seat.index);
          }
          this.freeSeat(seat);
          break;
        }
      case "start":
        if (isHost && isLineupEditable) {
          this.requestStart(client, nowMs);
        }
        break;
      case "mix":
        if (isHost && isLineupEditable) {
          this.mix();
        }
        break;
      case "rematch":
        {
          if (lobby.phase !== "results") {
            break;
          }
          for (const item28 of this.seatsOf(client)) {
            item28.ready = true;
          }
          this.touch("seats");
          this.tryRematch(client);
          break;
        }
      case "toLobby":
        {
          if (isHost && lobby.phase !== "lobby") {
            this.toLobby();
          } else {
            if (lobby.phase === "results" && this.seatsOf(client).length) {
              this.lobbyAt = Math.min(this.lobbyAt, Math.max(nowMs, this.resultsAt + minimumResultsMs));
            }
          }
          break;
        }
      case "chat":
        {
          if (client.chats.take(nowMs)) {
            this.chat({
              id: 0,
              from: client.id,
              name: client.name,
              text: action.text
            });
          } else {
            this.whisper(client, "Easy. One line at a time.");
          }
          break;
        }
      case "kick":
        {
          const entry = this.clients.get(action.peer);
          if (!isHost || !entry || entry === client) {
            break;
          }
          if (entry.origin) {
            this.banned.set(entry.origin, nowMs + kickDurationMs);
          }
          this.throwOut(entry, "kicked", "The host showed you the gate.", `${entry.name} was shown the gate`);
          break;
        }
    }
  }
  sit(client, seatIndex, localPlayerIndex) {
    const targetSeat = this.lobby.seats[seatIndex];
    const ownedSeats = this.seatsOf(client);
    const previousSeat = ownedSeats.find(item26 => item26.player === localPlayerIndex);
    if (!(targetSeat.kind === "human" || !previousSeat && ownedSeats.length >= roomLimits.localPlayers)) {
      if (previousSeat) {
        [targetSeat.athlete, previousSeat.athlete] = [previousSeat.athlete, targetSeat.athlete];
        this.freeSeat(previousSeat);
      }
      this.takeSeat(client, targetSeat, localPlayerIndex);
      client.wantsSeat = true;
      this.listWatchers();
    }
  }
  takeSeat(client, seat, localPlayerIndex) {
    seat.kind = "human";
    seat.peer = client.id;
    seat.player = localPlayerIndex;
    seat.name = this.seatName(client, localPlayerIndex);
    seat.ready = false;
    seat.ping = client.rtt;
    seat.away = client.port === null;
    if (localPlayerIndex === 0) {
      client.lastSeat = seat.index;
    }
    this.touch("seats");
  }
  freeSeat(seat, forceCpu = this.lobby.phase === "match") {
    const nextKind = forceCpu || this.cpuSeats.has(seat.index) ? "cpu" : "open";
    seat.kind = nextKind;
    seat.peer = null;
    seat.player = 0;
    seat.name = nextKind === "cpu" ? "CPU" : "";
    seat.ready = nextKind === "cpu";
    seat.ping = 0;
    seat.away = false;
    this.touch("seats");
  }
  mix() {
    const {
      seats
    } = this.lobby;
    const shuffledSeats = seats.map(item26 => ({
      ...item26
    }));
    for (let index16 = shuffledSeats.length - 1; index16 > 0; index16--) {
      const value4 = this.o.random() % (index16 + 1);
      [shuffledSeats[index16], shuffledSeats[value4]] = [shuffledSeats[value4], shuffledSeats[index16]];
    }
    shuffledSeats.sort((left, right) => +(right.kind === "human") - +(left.kind === "human"));
    const firstTeam = this.o.random() & 1;
    shuffledSeats.forEach((item26, index17) => {
      const seat2 = seats[(index17 + firstTeam) % 2 * teamSize + (index17 >> 1)];
      const value5 = item26.peer ? this.clients.get(item26.peer) : null;
      Object.assign(seat2, item26, {
        index: seat2.index,
        team: seat2.team,
        ready: item26.kind === "cpu"
      });
      if (value5 && item26.player === 0) {
        value5.lastSeat = seat2.index;
      }
    });
    this.cpuSeats.clear();
    for (const seat of seats) {
      if (seat.kind === "cpu") {
        this.cpuSeats.add(seat.index);
      }
    }
    this.touch("seats");
  }
  seatSomewhere(client) {
    const seats = this.lobby.seats;
    const countHumans = value4 => seats.filter(item26 => item26.team === value4 && item26.kind === "human").length;
    const findAvailableSeat = value4 => seats.find(item26 => item26.team === value4 && item26.kind === "open") ?? seats.find(item26 => item26.team === value4 && item26.kind === "cpu");
    const preferredTeam = countHumans(1) < countHumans(0) ? 1 : 0;
    const seat = findAvailableSeat(preferredTeam) ?? findAvailableSeat(1 - preferredTeam);
    if (seat) {
      this.takeSeat(client, seat, 0);
    }
  }
  returnToSeat(client) {
    const ownedSeats = this.seatsOf(client);
    for (const ownedSeat of ownedSeats) {
      ownedSeat.away = false;
      ownedSeat.name = this.seatName(client, ownedSeat.player);
      this.touch("seats");
    }
    if (ownedSeats.length || !client.wantsSeat || this.lobby.phase !== "lobby" && this.lobby.phase !== "results") {
      return;
    }
    const lastSeat = this.lobby.seats[client.lastSeat];
    if (lastSeat && lastSeat.kind !== "human") {
      this.takeSeat(client, lastSeat, 0);
    } else {
      this.seatSomewhere(client);
    }
  }
  pickAthlete(client, seatIndex, requestedId, customAthlete, isHost) {
    const targetSeat = this.lobby.seats[seatIndex];
    const ownsSeat = targetSeat.kind === "human" && targetSeat.peer === client.id;
    const isNonhumanSeatOnOwnTeam = targetSeat.kind !== "human" && this.seatsOf(client).some(item26 => item26.team === targetSeat.team);
    if (!ownsSeat && !(targetSeat.kind !== "human" && isHost) && !isNonhumanSeatOnOwnTeam) {
      return;
    }
    let resolvedId = requestedId;
    if (customAthlete) {
      const value4 = Object.hasOwn(this.lobby.customs, requestedId) ? this.lobby.customs[requestedId] : null;
      if (value4 && JSON.stringify(value4) !== JSON.stringify(customAthlete) && this.lobby.seats.some(item26 => item26.athlete === requestedId && item26.peer !== client.id)) {
        resolvedId = `custom-${client.id}-${hashRoomKey(JSON.stringify(customAthlete)).slice(0, 8)}`;
        customAthlete = {
          ...customAthlete,
          id: resolvedId
        };
      }
      this.set("customs", {
        ...this.lobby.customs,
        [resolvedId]: customAthlete
      });
    }
    const athlete = resolveRoomAthlete(resolvedId, this.lobby.customs);
    if (!athlete) {
      return;
    }
    const otherSeatWithAthlete = this.lobby.seats.find(item26 => item26 !== targetSeat && item26.athlete === resolvedId);
    if (otherSeatWithAthlete?.kind === "human" && otherSeatWithAthlete.peer !== client.id) {
      this.whisper(client, `${athlete.nick} is taken`);
      return;
    }
    if (otherSeatWithAthlete) {
      otherSeatWithAthlete.athlete = targetSeat.athlete;
    }
    targetSeat.athlete = resolvedId;
    this.touch("seats");
  }
  waitingFor(excludedClient) {
    return this.connected().filter(item26 => item26 !== excludedClient && this.seatsOf(item26).some(item27 => !item27.ready));
  }
  tryRematch(client) {
    if (this.seatsOf(client).length && !this.waitingFor(null).length) {
      this.beginCountdown(rematchSeconds);
    }
  }
  goOnWithoutThem(nowMs) {
    const seatedClients = [...this.clients.values()].filter(item26 => this.seatsOf(item26).length > 0);
    if (seatedClients.some(item26 => (item26.port || nowMs - item26.lostAt < hostTransferMs) && this.seatsOf(item26).some(item27 => !item27.ready))) {
      return;
    }
    const connectedPlayer = seatedClients.find(item26 => item26.port !== null);
    if (connectedPlayer) {
      this.tryRematch(connectedPlayer);
    }
  }
  requestStart(host, nowMs) {
    const unreadyGuests = this.lobby.phase === "results" ? [] : this.waitingFor(host);
    if (unreadyGuests.length && nowMs - this.urgedAt > overrideWindowMs) {
      this.urgedAt = nowMs;
      this.whisper(host, `Waiting for ${unreadyGuests.map(entry => entry.name).join(", ")}. Once more, and the CPU plays for them`);
      return;
    }
    this.urgedAt = -1 / 0;
    for (const item26 of this.seatsOf(host)) {
      item26.ready = true;
    }
    this.beginCountdown(this.lobby.phase === "results" ? rematchSeconds : countdownSeconds);
  }
  beginCountdown(durationSeconds) {
    this.runner = null;
    this.lobbyAt = 1 / 0;
    this.startsAt = this.o.now() + durationSeconds * 1e3;
    this.seatWaiting();
    this.set("phase", "starting");
    this.set("countdown", durationSeconds);
    this.touch("seats");
    const lobby = this.lobby;
    if (lobby.court !== "random") {
      this.set("nextCourt", lobby.court);
    } else {
      const values2 = courts.filter(record => record.id !== lobby.nextCourt);
      this.set("nextCourt", values2[this.o.random() % values2.length].id);
    }
  }
  cancelStart(reason) {
    if (this.lobby.phase === "starting") {
      this.set("phase", "lobby");
      this.set("countdown", 0);
      this.system(`Hold on: ${reason}`);
    }
  }
  countDown(nowMs) {
    const remainingSeconds = Math.max(0, Math.ceil((this.startsAt - nowMs) / 1e3));
    if (remainingSeconds !== this.lobby.countdown) {
      this.set("countdown", remainingSeconds);
    }
    if (nowMs >= this.startsAt) {
      this.launch(nowMs);
    }
  }
  launch(nowMs) {
    const lobby = this.lobby;
    const humanSeats = lobby.seats.filter(item26 => item26.kind === "human");
    const startRecord = {
      no: ++this.matches,
      seed: this.o.random() >>> 0,
      court: lobby.nextCourt,
      rules: {
        ...lobby.rules
      },
      athletes: lobby.seats.map(item26 => item26.athlete),
      slots: humanSeats.map(entry => ({
        team: entry.team,
        athlete: entry.index,
        lock: humanSeats.filter(item26 => item26.team === entry.team).length > 1,
        name: entry.name
      })),
      drivers: humanSeats.map(item26 => ({
        peer: item26.peer,
        player: item26.player
      }))
    };
    for (const seat of lobby.seats) {
      if (seat.kind === "human") {
        seat.ready = false;
      } else {
        this.freeSeat(seat, true);
      }
    }
    this.runMatchFrom(startRecord, null, 0, nowMs);
    this.send({
      t: "start",
      start: startRecord
    });
    this.set("phase", "match");
    this.set("countdown", 0);
    this.touch("seats");
    this.keysChanged = true;
  }
  runMatchFrom(startRecord, savedState, expectedDriverClients, nowMs) {
    this.scored = false;
    this.desertedAt = 1 / 0;
    this.runner = new HostSession({
      start: startRecord,
      customs: this.lobby.customs,
      now: nowMs,
      epoch: this.epoch,
      state: savedState,
      expect: expectedDriverClients,
      maxFrame: this.o.maxFrame,
      publish: value4 => {
        if (this.o.broadcast) {
          this.o.broadcast.frame(value4);
        } else {
          for (const item27 of this.clients.values()) {
            item27.port?.frame(value4);
          }
        }
      }
    });
    for (const item26 of this.connected()) {
      this.enterMatch(item26, nowMs);
    }
  }
  enterMatch(client, nowMs) {
    const runner = this.runner;
    if (!runner) {
      return;
    }
    const slotIndices = [];
    runner.start.drivers.forEach((item26, index16) => {
      if (item26.peer === client.id) {
        slotIndices.push(index16);
      }
    });
    runner.join(client.index, slotIndices, nowMs);
  }
  runMatch(runner, nowMs) {
    runner.update(nowMs);
    if (runner.overAt >= 0 && !this.scored) {
      this.scored = true;
      const value4 = runner.state.winner === 1 ? 1 : 0;
      const [score, score2] = runner.state.score;
      const items = [...this.lobby.series];
      items[value4]++;
      this.set("series", items);
      this.set("phase", "results");
      this.resultsAt = nowMs;
      this.lobbyAt = 1 / 0;
      this.system(`${teamNames[value4]} take it, ${Math.max(score, score2)}-${Math.min(score, score2)}`);
    }
    if (runner.done) {
      this.runner = null;
      return;
    }
    if (this.lobby.phase !== "match") {
      return;
    }
    if (runner.start.drivers.length > 0 && !runner.start.drivers.some(item26 => this.clients.get(item26.peer)?.port)) {
      if (this.desertedAt === 1 / 0) {
        this.desertedAt = nowMs;
      } else {
        if (nowMs - this.desertedAt > emptyRoomExpiryMs) {
          this.system("Nobody left to play this one");
          this.toLobby();
        }
      }
    } else {
      this.desertedAt = 1 / 0;
    }
  }
  toLobby() {
    this.runner = null;
    this.lobbyAt = 1 / 0;
    this.set("phase", "lobby");
    this.set("countdown", 0);
    for (const seat of this.lobby.seats) {
      if (seat.kind === "human") {
        seat.ready = false;
      } else {
        this.freeSeat(seat);
      }
    }
    this.touch("seats");
    this.seatWaiting();
  }
  seatWaiting() {
    for (const item26 of this.connected()) {
      if (item26.wantsSeat && !this.seatsOf(item26).length) {
        this.seatSomewhere(item26);
      }
    }
    this.listWatchers();
  }
  connected() {
    return [...this.clients.values()].filter(item26 => item26.port !== null).sort((left, right) => left.order - right.order);
  }
  seatsOf(client) {
    return this.lobby.seats.filter(item26 => item26.kind === "human" && item26.peer === client.id);
  }
  seatName(client, localPlayerIndex) {
    if (localPlayerIndex === 0) {
      return client.name;
    }
    return `${client.name} ${localPlayerIndex + 1}`;
  }
  uniqueName(requestedName, excludedClient) {
    const isNameTaken = value4 => [...this.clients.values()].some(entry => entry !== excludedClient && entry.name.toLowerCase() === value4.toLowerCase());
    let candidate = requestedName;
    for (let index16 = 2; isNameTaken(candidate); index16++) {
      candidate = `${[...requestedName].slice(0, roomLimits.name - 2).join("").trimEnd()} ${index16}`;
    }
    return candidate;
  }
  newClient(peerId, clientIndex, joinOrder, name, resumeKey, nowMs) {
    return {
      id: peerId,
      index: clientIndex,
      order: joinOrder,
      name,
      key: resumeKey,
      port: null,
      origin: "",
      lostAt: nowMs,
      wantsSeat: true,
      lastSeat: -1,
      rtt: 0,
      pingAt: -1,
      missed: false,
      welcomed: false,
      actions: new RoomTokenBucket(12, 40, nowMs),
      chats: new RoomTokenBucket(.7, 5, nowMs),
      frames: new RoomTokenBucket(90, 180, nowMs),
      patience: new RoomTokenBucket(5, 300, nowMs)
    };
  }
  makeRoom() {
    if (this.clients.size < maxRetainedClients) {
      return;
    }
    const disconnectedOldestFirst = [...this.clients.values()].filter(item26 => !item26.port).sort((left, right) => left.lostAt - right.lostAt);
    const clientToEvict = disconnectedOldestFirst.find(item26 => !this.seatsOf(item26).length) ?? disconnectedOldestFirst[0];
    if (clientToEvict) {
      this.remove(clientToEvict, null);
    }
  }
  freeIndex() {
    const usedIndices = new Set([...this.clients.values()].map(item26 => item26.index));
    let candidateIndex = 0;
    for (; usedIndices.has(candidateIndex);) {
      candidateIndex++;
    }
    return candidateIndex;
  }
  listWatchers() {
    const watchers = this.connected().filter(item26 => !this.seatsOf(item26).length).map(record => ({
      id: record.id,
      name: record.name
    }));
    if (JSON.stringify(watchers) !== JSON.stringify(this.lobby.watchers)) {
      this.set("watchers", watchers);
    }
  }
  forgetAbsent(nowMs) {
    for (const item26 of [...this.clients.values()]) {
      if (!item26.port) {
        if (nowMs - item26.lostAt > roomLimits.resumeMs) {
          this.remove(item26, null);
        } else if (nowMs - item26.lostAt > seatReleaseMs && this.lobby.phase === "lobby") {
          for (const item27 of this.seatsOf(item26)) {
            this.freeSeat(item27);
          }
        }
      }
    }
    const host = this.clients.get(this.lobby.hostId);
    if (!host || !host.port && nowMs - host.lostAt > hostTransferMs) {
      this.moveHost();
    }
  }
  remove(client, announcement) {
    this.clients.delete(client.id);
    this.runner?.leave(client.index);
    const ownedSeats = this.seatsOf(client);
    for (const ownedSeat of ownedSeats) {
      this.freeSeat(ownedSeat);
    }
    if (announcement) {
      this.system(announcement);
    }
    if (ownedSeats.length) {
      this.cancelStart("the line-up changed");
    }
    if (client.id === this.lobby.hostId) {
      this.lobby.hostId = "";
      this.touch("hostId");
      this.moveHost();
    }
    this.keysChanged = true;
    this.listWatchers();
    this.checkEmpty();
  }
  strike(client, nowMs) {
    if (!client.patience.take(nowMs)) {
      this.throwOut(client, "flood", "Too many messages.", `${client.name} left`);
    }
  }
  throwOut(client, reasonCode, notice, announcement = null) {
    if (client.port) {
      this.hangUp(client.port, reasonCode, notice);
    }
    client.port = null;
    this.remove(client, announcement);
  }
  moveHost() {
    const connectedClients = this.connected();
    const nextHost = connectedClients.find(item26 => this.seatsOf(item26).length > 0) ?? connectedClients[0];
    if (!(!nextHost || nextHost.id === this.lobby.hostId)) {
      this.set("hostId", nextHost.id);
      this.system(`${nextHost.name} runs this court now`);
    }
  }
  checkEmpty() {
    if (!this.connected().length && this.emptyAt === 1 / 0) {
      this.emptyAt = this.o.now();
    }
  }
  set(field, value4) {
    this.lobby[field] = value4;
    this.touch(field);
  }
  touch(field) {
    this.dirty.add(field);
  }
  flush() {
    if (this.dirty.size) {
      if (this.dirty.has("seats") || this.dirty.has("customs")) {
        this.dropUnusedCustoms();
      }
      const patch = {};
      for (const item26 of this.dirty) {
        patch[item26] = this.lobby[item26];
      }
      this.dirty.clear();
      this.send({
        t: "lobby",
        patch
      });
    }
    if (this.keysChanged) {
      this.keysChanged = false;
      if (this.o.replicate) {
        this.send({
          t: "keys",
          keys: this.keys()
        });
      }
    }
  }
  dropUnusedCustoms() {
    const usedAthleteIds = new Set([...this.lobby.seats.map(item26 => item26.athlete), ...(this.runner?.start.athletes ?? [])]);
    const retainedEntries = Object.entries(this.lobby.customs).filter(([item26]) => usedAthleteIds.has(item26));
    if (retainedEntries.length !== Object.keys(this.lobby.customs).length) {
      this.set("customs", Object.fromEntries(retainedEntries));
    }
  }
  send(message) {
    const json = JSON.stringify(message);
    if (this.o.broadcast) {
      this.o.broadcast.send(json);
    } else {
      for (const item26 of this.clients.values()) {
        if (item26.welcomed) {
          item26.port?.send(json);
        }
      }
    }
  }
  post(client, message) {
    client.port?.send(JSON.stringify(message));
  }
  refuse(port, reasonCode, notice) {
    this.hangUp(port, reasonCode, notice);
    return null;
  }
  hangUp(port, reasonCode, notice) {
    port.send(JSON.stringify({
      t: "gone",
      why: reasonCode,
      text: notice
    }));
    port.close();
  }
  chat(entry) {
    entry.id = this.nextChat++;
    const history = this.lobby.chat;
    history.push(entry);
    if (history.length > roomLimits.chatLog) {
      history.shift();
    }
    this.send({
      t: "chat",
      m: entry
    });
  }
  system(text) {
    this.chat({
      id: 0,
      from: "",
      name: "",
      text,
      system: true
    });
  }
  whisper(client, text) {
    this.post(client, {
      t: "chat",
      m: {
        id: this.nextChat++,
        from: "",
        name: "",
        text,
        system: true
      }
    });
  }
  sendPings(nowMs) {
    const connectedClients = this.connected();
    if (!connectedClients.length) {
      return;
    }
    const rttByPeer = {};
    for (const connectedClient of connectedClients) {
      if (connectedClient.pingAt >= 0) {
        connectedClient.rtt = Math.min(999, Math.max(connectedClient.rtt, Math.round(nowMs - connectedClient.pingAt)));
      }
      connectedClient.pingAt = nowMs;
      rttByPeer[connectedClient.id] = connectedClient.rtt;
      for (const item26 of this.seatsOf(connectedClient)) {
        item26.ping = connectedClient.rtt;
      }
    }
    this.pingNo++;
    this.send({
      t: "ping",
      n: this.pingNo & pingSequenceMask
    });
    if (this.pingNo % 2 === 0) {
      this.send({
        t: "pings",
        p: rttByPeer
      });
    }
  }
  get start() {
    return this.runner?.start ?? null;
  }
  keys() {
    const clientsById = {};
    for (const item26 of this.clients.values()) {
      clientsById[item26.id] = {
        key: item26.key,
        index: item26.index,
        order: item26.order
      };
    }
    return {
      clients: clientsById,
      nextId: this.nextId,
      nextChat: this.nextChat,
      matches: this.matches
    };
  }
  restore(hostSnapshot) {
    const nowMs = this.o.now();
    const lobby = this.lobby;
    this.epoch = hostSnapshot.epoch;
    const nextIdCandidates = [...lobby.seats.map(item28 => item28.peer), ...lobby.watchers.map(record => record.id), ...(hostSnapshot.start?.drivers.map(value6 => value6.peer) ?? [])].map(item28 => Number(/^p(\d{1,7})$/.exec(item28 ?? "")?.[1] ?? 0) + 1);
    this.nextId = Math.max(hostSnapshot.keys.nextId, ...nextIdCandidates);
    this.nextChat = Math.max(hostSnapshot.keys.nextChat, (lobby.chat.at(-1)?.id ?? 0) + 1);
    this.matches = Math.max(hostSnapshot.keys.matches, hostSnapshot.start?.no ?? 0);
    const namesByPeer = new Map(lobby.watchers.map(record => [record.id, record.name]));
    for (const seat of lobby.seats) {
      if (seat.peer && seat.player === 0) {
        namesByPeer.set(seat.peer, seat.name);
      }
    }
    for (const [item26, item27] of Object.entries(hostSnapshot.keys.clients)) {
      const value4 = lobby.seats.find(item28 => item28.peer === item26);
      const value5 = this.newClient(item26, item27.index, item27.order, namesByPeer.get(item26) ?? "PLAYER", item27.key, nowMs);
      value5.wantsSeat = value4 !== undefined || lobby.phase !== "lobby";
      value5.lastSeat = value4?.index ?? -1;
      this.clients.set(item26, value5);
    }
    const expectedReturningPeers = new Set(lobby.seats.filter(item28 => item28.kind === "human" && !item28.away && item28.peer !== hostSnapshot.gone && this.clients.has(item28.peer)).map(item28 => item28.peer));
    for (const seat2 of lobby.seats) {
      if (seat2.kind === "human" && !this.clients.has(seat2.peer)) {
        this.freeSeat(seat2);
      }
      if (seat2.kind === "human") {
        seat2.away = true;
      }
      if (!resolveRoomAthlete(seat2.athlete, lobby.customs)) {
        seat2.athlete = roster.find(record => !lobby.seats.some(item28 => item28.athlete === record.id)).id;
      }
    }
    lobby.watchers = [];
    if (lobby.phase === "starting") {
      lobby.phase = "lobby";
      lobby.countdown = 0;
    }
    if (lobby.phase === "match") {
      if (hostSnapshot.start && buildRoomMatchConfig(hostSnapshot.start, lobby.customs)) {
        this.runMatchFrom(hostSnapshot.start, hostSnapshot.state, expectedReturningPeers.size, nowMs);
      } else {
        lobby.phase = "lobby";
      }
    }
    this.resultsAt = nowMs;
  }
  freshSeats() {
    const firstCrewIndex = this.o.random() % crews.length;
    const secondCrewIndex = (firstCrewIndex + 1 + this.o.random() % (crews.length - 1)) % crews.length;
    return [...crews[firstCrewIndex].members, ...crews[secondCrewIndex].members].map((item26, index16) => ({
      team: teamOf(index16),
      index: index16,
      kind: "open",
      peer: null,
      player: 0,
      name: "",
      athlete: roster.some(record => record.id === item26) ? item26 : roster[index16].id,
      ready: false,
      ping: 0,
      away: false
    }));
  }
}

export { PageLobbyAuthority }
