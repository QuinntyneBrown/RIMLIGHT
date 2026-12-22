// Online entry, lobby and spectator controls. See issues 112, 115.

import { MenuFocusLayer, focusHelper11, useGameApp, useGameUiContext, useRoomClient } from './navigation/focus.js'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { protocolText1, roomLimits } from '../online/protocol.js'
import { jsx } from 'preact/jsx-runtime'
import { Fragment } from 'preact'
import { classNames, cssVariables } from './shared/styles.js'
import { SideSelection } from '../modes/pickup/seats.js'
import { InputGlyph, MenuButton } from './shared/controls.js'
import { ShareButton, canShareRoom, shareLink } from '../online/invites.js'
import { FittedMenuText, loadingHelper1, loadingHelper2 } from './loading.js'
import { WordMenu } from './shared/words.js'
import { MenuSlab } from './shared/slab.js'
import { TextEntryDialog } from './shared/entry.js'
import { suggestPlayerName } from '../modes/creator/draft/roll.js'
import { iconsHelper1 } from './icons.js'
import { AthletePortrait } from './shared/athletes.js'
import { teamLabels } from '../presentation/teams.js'
import { RulesPanel, describeRules } from '../modes/pickup/rules-panel.js'
import { AthletePicker } from './shared/picker.js'
import { CourtStrip } from '../modes/pickup/courts.js'

// Offer a reload callback only when the error contains the whole word reload in any case, restoring the attempted room code to the URL fragment first if present.
const getRoomReloadAction = (errorMessage, roomCode) => errorMessage && /\breload\b/i.test(errorMessage) ? () => {
  if (roomCode) {
    location.hash = roomCode;
  }
  location.reload();
} : null;
// Supply the directory's phase labels unless a full lobby calls for the “Full, you can watch” message.
const roomPhaseLabels = {
  lobby: "Waiting",
  starting: "About to start",
  match: "Playing",
  results: "Between games"
};
// Poll while mounted, consume the invitation once and defer entry for PLAYER 1 until a name is saved, recording the active device before dialing and opening the lobby only on success.
function OnlineDirectoryScreen() {
  const menuContext = useGameUiContext();
  const {
    nav: navigation,
    flow: menuFlow
  } = menuContext;
  const app = useGameApp();
  const roomClient = useRoomClient();
  const [focusedId, setFocusedId] = useState("quick");
  const [promptKind, setPromptKind] = useState(null);
  const [choosingPrivacy, setChoosingPrivacy] = useState(false);
  const pendingEntryRef = useRef(null);
  const lastJoinCodeRef = useRef(null);
  const [discoverySettled, setDiscoverySettled] = useState(roomClient.backend !== "none");
  const [rooms, setRooms] = useState([]);
  const mountedRef = useRef(true);
  const menuHandleRef = useRef(null);
  const isConnecting = roomClient.status === "connecting";
  const hasCarrier = roomClient.backend !== "none";
  const focusedRoom = rooms.find(item => focusedId === `r:${item.code}`);
  const showQuietLayout = (hasCarrier || !discoverySettled) && !rooms.length;
  focusHelper11(focusedRoom && focusedRoom.court !== "random" ? "court" : "title", focusedRoom && focusedRoom.court !== "random" ? {
    court: focusedRoom.court
  } : showQuietLayout ? {
    lit: true,
    padL: 760
  } : {
    lit: true,
    padL: 730,
    padR: 890
  });
  const requestEntry = current => {
    if (roomClient.status === "connecting") {
      return;
    }
    const {
      name
    } = app.profile;
    if (name === protocolText1) {
      pendingEntryRef.current = current;
      setPromptKind("name");
      return;
    }
    menuFlow.locals = [app.input.active.id];
    lastJoinCodeRef.current = current.kind === "join" ? current.code : null;
    (current.kind === "quick" ? roomClient.quick(name) : current.kind === "create" ? roomClient.create({
      name,
      isPublic: current.isPublic
    }) : roomClient.join(current.code, name)).then(() => {
      if (mountedRef.current) {
        navigation.go({
          name: "lobby"
        });
      }
    }, () => {
      if (mountedRef.current && roomClient.status === "error") {
        app.audio.ui("error");
      }
    });
  };
  useEffect(() => {
    let result = 0;
    let result2 = 0;
    const apply = async () => {
      const value = await roomClient.probe();
      if (!mountedRef.current) {
        return;
      }
      if (value === "none") {
        if (++result2 > 1) {
          setDiscoverySettled(true);
        }
        result = window.setTimeout(apply, result2 > 1 ? 8e3 : 600);
        return;
      }
      setDiscoverySettled(true);
      const value2 = await roomClient.listRooms();
      if (mountedRef.current) {
        setRooms(value2);
        result = window.setTimeout(apply, 4e3);
      }
    };
    apply();
    const code = menuFlow.invite;
    menuFlow.invite = null;
    if (code) {
      requestEntry({
        kind: "join",
        code
      });
    }
    return () => {
      mountedRef.current = false;
      clearTimeout(result);
    };
  }, []);
  useLayoutEffect(() => {
    if (discoverySettled && !hasCarrier) {
      menuHandleRef.current?.focus("couch");
    }
  }, [discoverySettled, hasCarrier]);
  const reloadAction = roomClient.status === "error" ? getRoomReloadAction(roomClient.error, lastJoinCodeRef.current) : null;
  useLayoutEffect(() => {
    if (reloadAction) {
      menuHandleRef.current?.focus("reload");
    }
  }, [!reloadAction]);
  const chooseEntryOption = value => {
    if (!isConnecting) {
      if (value === "quick") {
        requestEntry({
          kind: "quick"
        });
      } else {
        if (value === "open") {
          setChoosingPrivacy(true);
        } else {
          if (value === "code") {
            setPromptKind("code");
          } else {
            if (value === "friends" || value === "anybody") {
              requestEntry({
                kind: "create",
                isPublic: value === "anybody"
              });
            }
          }
        }
      }
    }
  };
  const handleBack = () => {
    if (isConnecting) {
      roomClient.leave();
      return;
    }
    if (choosingPrivacy) {
      setChoosingPrivacy(false);
      return;
    }
    navigation.back();
  };
  const connectionLabel = discoverySettled ? hasCarrier ? roomClient.backend === "page" ? "Line is up. This page connects you" : "Line is up" : "No line" : "Looking for a line";
  const directoryContent = jsx(Fragment, {
    children: [jsx("p", {
      class: classNames("online-line", hasCarrier && "up", discoverySettled && !hasCarrier && "down"),
      children: [jsx("i", {}), connectionLabel]
    }), discoverySettled && !hasCarrier ? jsx(NoLinePanel, {
      onCouch: () => SideSelection(menuContext)
    }) : jsx("div", {
      class: "rooms",
      "data-scroll": true,
      "data-look": true,
      children: [jsx("h2", {
        children: "Open courts"
      }), rooms.map(item => {
        const entry = app.courts.find(record => record.id === item.court);
        return jsx(MenuButton, {
          id: `r:${item.code}`,
          class: "room",
          style: cssVariables({
            "--a": entry?.palette.a ?? "#b9b3ab"
          }),
          onClick: () => requestEntry({
            kind: "join",
            code: item.code
          }),
          children: [jsx("b", {
            children: entry?.name ?? "Anywhere"
          }), jsx("span", {
            children: [item.host, jsx("i", {
              children: item.phase === "lobby" && item.players >= item.max ? "Full, you can watch" : roomPhaseLabels[item.phase]
            })]
          }), jsx("em", {
            "aria-label": `${item.players} of ${item.max}`,
            children: Array.from({
              length: item.max
            }, (first, second) => jsx("u", {
              class: second < item.players ? "on" : ""
            }, second))
          }), jsx("code", {
            children: item.code
          })]
        }, item.code);
      }), discoverySettled && !rooms.length && jsx("p", {
        class: "m-copy",
        children: ["Nobody out tonight. Open one and send somebody ", roomClient.backend === "page" ? "this page and the code" : "the code", "."]
      }), roomClient.backend === "page" && jsx(ShareButton, {
        text: "Share the game",
        class: "online-share"
      })]
    })]
  });
  return jsx(Fragment, {
    children: [jsx(MenuFocusLayer, {
      class: "online",
      name: "online",
      initial: choosingPrivacy ? "friends" : "quick",
      onFocus: setFocusedId,
      onBack: handleBack,
      handle: current => {
        menuHandleRef.current = current;
      },
      acts: [{
        a: "back",
        label: isConnecting ? "Hang up" : "Back",
        run: handleBack
      }, {
        a: "alt",
        label: "Change name",
        run: () => setPromptKind("name")
      }, {
        a: "confirm",
        label: focusedId.startsWith("r:") ? "Walk in" : "Select"
      }],
      children: [focusedRoom && focusedRoom.court !== "random" && jsx(loadingHelper1, {
        c: app.courts.find(record => record.id === focusedRoom.court)
      }), jsx("div", {
        class: "menu-shade"
      }), jsx("h1", {
        class: "m-title online-title",
        children: "Online"
      }), jsx(MenuButton, {
        id: "name",
        class: "online-name",
        onClick: () => setPromptKind("name"),
        children: ["You are ", jsx("b", {
          children: app.profile.name
        })]
      }), choosingPrivacy ? jsx(WordMenu, {
        class: "online-ways",
        below: true,
        size: 116,
        at: focusedId,
        onPick: chooseEntryOption,
        items: [{
          id: "friends",
          word: "Friends only",
          line: canShareRoom(roomClient.backend) ? "You get a link to send them." : "They need this page and the code."
        }, {
          id: "anybody",
          word: "Anybody",
          line: "It goes up on the list. Brave."
        }]
      }) : jsx(WordMenu, {
        class: "online-ways",
        below: true,
        size: 116,
        at: focusedId,
        onPick: chooseEntryOption,
        items: [{
          id: "quick",
          word: "Quick game",
          line: "The first court with room for you. No questions asked.",
          off: !hasCarrier
        }, {
          id: "open",
          word: "Open a room",
          line: "Your court, your rules, your problem.",
          off: !hasCarrier
        }, {
          id: "code",
          word: "Enter a code",
          line: "Somebody called you out. Go and answer.",
          off: !hasCarrier
        }]
      }), (isConnecting || roomClient.status === "error") && jsx("p", {
        class: classNames("online-say", !isConnecting && "bad"),
        children: [isConnecting ? "Calling. This can take a moment." : roomClient.error, reloadAction && jsx(MenuButton, {
          id: "reload",
          onClick: reloadAction,
          children: "Reload"
        })]
      }, roomClient.error ?? "busy"), showQuietLayout ? jsx("div", {
        class: "online-quiet",
        children: directoryContent
      }) : jsx(MenuSlab, {
        side: "r",
        w: 760,
        children: directoryContent
      })]
    }, choosingPrivacy ? "ask" : "ways"), promptKind === "name" && jsx(TextEntryDialog, {
      title: "What do they shout when you are open?",
      value: app.profile.name === protocolText1 ? suggestPlayerName(roomLimits.name) : app.profile.name,
      max: roomLimits.name,
      ok: pendingEntryRef.current ? "Go" : "Keep it",
      onDone: name => {
        const current = pendingEntryRef.current;
        pendingEntryRef.current = null;
        setPromptKind(null);
        if (name) {
          app.updateProfile({
            name
          });
          if (current) {
            requestEntry(current);
          }
        }
      }
    }), promptKind === "code" && jsx(TextEntryDialog, {
      title: "Four letters or numbers. Ask whoever opened the room.",
      kind: "code",
      value: "",
      max: 4,
      ok: "Walk in",
      onDone: code => {
        setPromptKind(null);
        if (code) {
          requestEntry({
            kind: "join",
            code
          });
        }
      }
    })]
  });
}
// Explain the unavailable service and route Play on this screen through the directory's local Pick-up callback.
function NoLinePanel(props) {
  return jsx("div", {
    class: "noline",
    children: [jsx("h2", {
      children: "Nobody at the other end"
    }), jsx("p", {
      class: "m-copy",
      children: "This copy of the game runs on its own. To play with people in other places, one of you has to switch on a server. It comes with the game:"
    }), jsx("ol", {
      children: [jsx("li", {
        children: jsx("code", {
          children: "npm run build"
        })
      }), jsx("li", {
        children: jsx("code", {
          children: "npm start"
        })
      }), jsx("li", {
        children: "It prints an address. Everybody opens that one instead of this."
      })]
    }), jsx("p", {
      class: "m-copy",
      children: "On one couch you need none of this."
    }), jsx(MenuButton, {
      id: "couch",
      onClick: props.onCouch,
      children: [jsx(iconsHelper1, {
        n: "pad"
      }), "Play on this screen"]
    })]
  });
}
// Supply ten quick chat lines in menu order before the option to type a message.
const lobbyChatPresets = ["Run it.", "One more.", "Give me a minute.", "Switch courts?", "You again?", "Bold pick. Bad one.", "Bring a towel.", "That was luck.", "Talk less, play more.", "Good game."];
// Provide the up and down neighbors of the host's visibility, court and rules buttons between the invitation and chat controls.
const lobbyHostFocusOrder = ["code", "public", "court", "rules", "say", "go"];
// Fit team zero's seat labels to 318, 280 and 236 design pixels by seat index modulo three while team one uses 292 throughout.
const lobbyTeamZeroLabelWidths = [318, 280, 236];
// Use seat ownership and host status to select controls, show the six newest chat entries in order and send queued actions oldest first on reconnection.
function LobbyScreen() {
  const {
    nav: navigation,
    flow: menuFlow
  } = useGameUiContext();
  const app = useGameApp();
  const roomClient = useRoomClient();
  const lobby = roomClient.lobby;
  const [focusedId, setFocusedId] = useState("go");
  const [dialog, setDialog] = useState(null);
  const [inviteCopied, setInviteCopied] = useState(false);
  const copyResetTimerRef = useRef(0);
  const [retryingJoin, setRetryingJoin] = useState(false);
  const [startWarningActive, setStartWarningActive] = useState(false);
  const lastRoomCodeRef = useRef("");
  if (lobby) {
    lastRoomCodeRef.current = lobby.code;
  }
  const displayedCourt = app.courts.find(record => record.id === (lobby?.phase === "starting" ? lobby.nextCourt ?? lobby.court : lobby?.court)) ?? null;
  focusHelper11("court", {
    court: displayedCourt?.id ?? app.courts[0].id,
    cast: lobby?.seats.map(value2 => app.character(value2.athlete))
  });
  const pendingActionsRef = useRef([]);
  const isConnecting = roomClient.status === "connecting";
  const sendOrQueueAction = value2 => {
    if (roomClient.status === "connecting") {
      pendingActionsRef.current.push(value2);
    } else {
      roomClient.send(value2);
    }
  };
  useEffect(() => {
    if (roomClient.status === "online") {
      pendingActionsRef.current.splice(0).forEach(item => roomClient.send(item));
    } else {
      if (!lobby) {
        pendingActionsRef.current = [];
      }
    }
  }, [!lobby, roomClient.status]);
  useEffect(() => {
    if (!lobby && roomClient.status === "offline") {
      navigation.to("online");
    }
  }, [lobby, roomClient.status]);
  useEffect(() => {
    menuFlow.up = null;
    app.onlineDevices = menuFlow.locals;
  }, []);
  const countdownSeconds = lobby?.phase === "starting" ? lobby.countdown : 0;
  useEffect(() => {
    if (countdownSeconds > 0) {
      app.audio.ui("countdown");
      setDialog(null);
    }
  }, [countdownSeconds]);
  if (!lobby) {
    if (roomClient.status === "offline") {
      return jsx("div", {
        class: "lobby"
      });
    }
    const off = retryingJoin || roomClient.status === "connecting";
    const apply = () => {
      setRetryingJoin(true);
      roomClient.join(lastRoomCodeRef.current, app.profile.name).then(() => setRetryingJoin(false), () => setRetryingJoin(false));
    };
    const value = off ? null : getRoomReloadAction(roomClient.error, lastRoomCodeRef.current);
    const apply2 = () => {
      roomClient.leave();
      navigation.to("online");
    };
    return jsx(MenuFocusLayer, {
      class: "ask",
      initial: "again",
      onBack: apply2,
      acts: [{
        a: "back",
        label: "Leave",
        run: apply2
      }, {
        a: "confirm",
        label: "Select"
      }],
      children: jsx("div", {
        class: "ask-box",
        children: [jsx("h2", {
          class: "m-title",
          children: off ? "Calling" : "Off the court"
        }), jsx("p", {
          class: "m-copy",
          children: off ? `Trying room ${lastRoomCodeRef.current} again.` : roomClient.error
        }), jsx("div", {
          class: "ask-go",
          children: [jsx(MenuButton, {
            id: "again",
            off,
            onClick: value ?? apply,
            children: value ? "Reload" : "Try again"
          }), jsx(MenuButton, {
            id: "out",
            snd: "back",
            onClick: apply2,
            children: "Leave"
          })]
        })]
      })
    }, "down");
  }
  const isHost = lobby.hostId === roomClient.you;
  const findLobbyAthlete = value2 => lobby.customs[value2] ?? app.roster.find(record => record.id === value2) ?? app.profile.customs.find(record => record.id === value2) ?? null;
  const localSeats = lobby.seats.filter(item => item.kind === "human" && item.peer === roomClient.you);
  const isSeated = localSeats.length > 0;
  const allLocalSeatsReady = isSeated && localSeats.every(item => item.ready);
  const unreadyRemoteSeats = lobby.seats.filter(item => item.kind === "human" && !item.ready && !item.away && item.peer !== roomClient.you);
  const focusedSeat = focusedId.startsWith("s:") ? lobby.seats[Number(focusedId.slice(2))] : null;
  const ownsFocusedSeat = !!focusedSeat && focusedSeat.kind === "human" && focusedSeat.peer === roomClient.you;
  const canPickForFocusedSeat = !!focusedSeat && (ownsFocusedSeat || focusedSeat.kind !== "human" && (isHost || localSeats.some(item => item.team === focusedSeat.team)));
  const leaveRoom = () => {
    roomClient.leave();
    navigation.to("online");
  };
  const requestSeat = (first, player = localSeats[0]?.player ?? 0) => {
    app.audio.ui("lock");
    sendOrQueueAction({
      t: "sit",
      seat: first.index,
      player
    });
  };
  const isOpenTeammateSeat = value2 => value2.kind === "open" && localSeats.some(item => item.team === value2.team);
  const selectSeat = value2 => {
    if (isOpenTeammateSeat(value2)) {
      shareInvitation();
    } else {
      if (value2.kind !== "human") {
        requestSeat(value2);
      } else {
        if (value2.peer === roomClient.you) {
          app.audio.ui("confirm");
          setDialog({
            k: "pick",
            seat: value2.index
          });
        } else {
          app.audio.ui("error");
        }
      }
    }
  };
  const handlePrimaryAction = () => {
    if (roomClient.status === "connecting") {
      app.audio.ui("error");
      return;
    }
    if (lobby.phase === "starting") {
      app.audio.ui("back");
      sendOrQueueAction({
        t: "ready",
        ready: false
      });
      return;
    }
    if (!isSeated) {
      const value2 = lobby.seats.find(item => item.kind === "open") ?? lobby.seats.find(item => item.kind === "cpu");
      if (value2) {
        requestSeat(value2, 0);
      } else {
        app.audio.ui("error");
      }
      return;
    }
    if (!isHost) {
      app.audio.ui(allLocalSeatsReady ? "back" : "ready");
      sendOrQueueAction({
        t: "ready",
        ready: !allLocalSeatsReady
      });
      return;
    }
    if (unreadyRemoteSeats.length && !startWarningActive) {
      app.audio.ui("error");
      setStartWarningActive(true);
      setTimeout(() => setStartWarningActive(false), 5500);
      sendOrQueueAction({
        t: "start"
      });
      return;
    }
    setStartWarningActive(false);
    app.audio.ui("start");
    sendOrQueueAction({
      t: "start"
    });
  };
  const shareInvitation = () => {
    const apply3 = () => {
      app.audio.ui("confirm");
      setInviteCopied(true);
      clearTimeout(copyResetTimerRef.current);
      copyResetTimerRef.current = window.setTimeout(() => setInviteCopied(false), 6e3);
    };
    const apply4 = () => {
      app.audio.ui("confirm");
      setDialog({
        k: "link"
      });
    };
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareLink(roomClient.backend, lobby.code)).then(apply3, apply4);
    } else {
      apply4();
    }
  };
  const tryAddLocalDevice = value2 => {
    if (value2.action !== "start" || menuFlow.locals.includes(value2.device) || menuFlow.locals.length >= roomLimits.localPlayers || !isSeated) {
      return false;
    }
    const value3 = lobby.seats.find(item => item.kind !== "human");
    if (value3) {
      menuFlow.locals = [...menuFlow.locals, value2.device];
      app.onlineDevices = menuFlow.locals;
      requestSeat(value3, menuFlow.locals.length - 1);
      return true;
    }
    return false;
  };
  const standFromFocusedSeat = () => {
    if (!(!focusedSeat || !ownsFocusedSeat)) {
      app.audio.ui("back");
      sendOrQueueAction({
        t: "stand",
        player: focusedSeat.player
      });
      if (focusedSeat.player > 0 && focusedSeat.player === menuFlow.locals.length - 1) {
        menuFlow.locals = menuFlow.locals.slice(0, -1);
        app.onlineDevices = menuFlow.locals;
      }
    }
  };
  const toggleFocusedCpu = () => {
    if (focusedSeat) {
      app.audio.ui("toggle");
      sendOrQueueAction({
        t: "cpu",
        seat: focusedSeat.index,
        on: focusedSeat.kind !== "cpu"
      });
    }
  };
  const lobbyActions = [{
    a: "back",
    label: "Walk off",
    run: leaveRoom
  }, {
    a: "alt",
    label: "Say something",
    run: () => setDialog({
      k: "say"
    })
  }, ...(focusedSeat && canPickForFocusedSeat && !ownsFocusedSeat ? [{
    a: "alt2",
    label: "Pick for them",
    run: () => setDialog({
      k: "pick",
      seat: focusedSeat.index
    })
  }] : []), ...(ownsFocusedSeat ? [{
    a: "alt2",
    label: "Just watch",
    run: standFromFocusedSeat
  }] : []), ...(isHost && focusedSeat && focusedSeat.kind !== "human" ? [{
    a: "info",
    label: focusedSeat.kind === "cpu" ? "Keep it free" : "CPU plays",
    run: toggleFocusedCpu
  }] : []), ...(isHost && focusedSeat && focusedSeat.kind === "human" && !ownsFocusedSeat ? [{
    a: "info",
    label: "Show them the gate",
    run: () => setDialog({
      k: "kick",
      peer: focusedSeat.peer,
      name: focusedSeat.name
    })
  }] : []), ...(isHost && lobby.phase === "lobby" && lobby.seats.filter(item => item.kind === "human").length > 2 ? [{
    a: "tabR",
    label: "Mix the crews",
    run: () => {
      app.audio.ui("lock");
      sendOrQueueAction({
        t: "mix"
      });
    }
  }] : []), {
    a: "confirm",
    label: focusedSeat ? ownsFocusedSeat ? "Pick your athlete" : focusedSeat.kind === "human" ? "Taken" : isOpenTeammateSeat(focusedSeat) ? "Invite a friend" : "Play here" : "Select"
  }];
  const renderSeat = entry => {
    const lobbyAthlete = findLobbyAthlete(entry.athlete);
    const matches = entry.kind === "human";
    return jsx("button", {
      type: "button",
      tabIndex: -1,
      "data-f": `s:${entry.index}`,
      "data-snd": "none",
      onClick: () => selectSeat(entry),
      "aria-label": entry.name || (isOpenTeammateSeat(entry) ? "Open spot: invite a friend" : "Open spot: play here"),
      class: classNames("plate", entry.kind, isOpenTeammateSeat(entry) && "invite", matches && entry.ready && "ready", matches && entry.peer === roomClient.you && "me", entry.away && "away"),
      children: [lobbyAthlete && jsx(AthletePortrait, {
        c: lobbyAthlete
      }), jsx("span", {
        class: "plate-who",
        children: [matches ? entry.name : entry.kind === "cpu" ? "CPU" : "Open spot", matches && entry.peer === lobby.hostId && jsx(iconsHelper1, {
          n: "crown"
        }), matches && jsx("small", {
          children: entry.away ? "lost the line" : `${entry.ping} ms`
        })]
      }), jsx("b", {
        class: "plate-nick",
        children: jsx(FittedMenuText, {
          text: entry.kind !== "open" ? lobbyAthlete?.nick ?? "" : isOpenTeammateSeat(entry) ? inviteCopied ? "Link copied" : "Invite" : "Play here",
          max: 74,
          width: entry.team === 0 ? lobbyTeamZeroLabelWidths[entry.index % 3] : 292
        })
      }), jsx("i", {
        class: "plate-tube"
      })]
    }, entry.index);
  };
  const renderHostControl = (id, y, onClick, children) => isHost ? jsx(MenuButton, {
    id,
    class: y,
    up: lobbyHostFocusOrder[lobbyHostFocusOrder.indexOf(id) - 1],
    down: lobbyHostFocusOrder[lobbyHostFocusOrder.indexOf(id) + 1],
    onClick,
    children
  }) : jsx("div", {
    class: y,
    children
  });
  const showHostStartWarning = isHost && isSeated && lobby.phase !== "starting" && unreadyRemoteSeats.length > 0;
  const primaryLabel = isConnecting || lobby.phase === "starting" ? "Hold on" : isSeated ? isHost ? "Tip off" : allLocalSeatsReady ? "Not ready" : "Ready" : "Sit down";
  const availableExtraDevice = app.input.devices().find(record => record.connected && record.kind !== "kbm" && !menuFlow.locals.includes(record.id));
  const renderLobbyNote = () => isConnecting ? jsx("span", {
    class: "bad",
    children: "Lost the line. Trying again."
  }) : lobby.phase === "match" ? "They are playing. You have next." : lobby.phase === "starting" ? "" : inviteCopied ? "Now paste it into a message to your friend. It opens this room." : isHost && unreadyRemoteSeats.length ? startWarningActive ? `Press again and the CPU plays for ${unreadyRemoteSeats.map(entry => entry.name).join(", ")}` : `Waiting for ${unreadyRemoteSeats.map(entry => entry.name).join(", ")}` : !isHost && allLocalSeatsReady ? "Waiting for the host" : availableExtraDevice && isSeated ? jsx(Fragment, {
    children: [jsx(InputGlyph, {
      a: "start",
      dev: availableExtraDevice
    }), "One more on this screen"]
  }) : "";
  const teamLabels2 = teamLabels(app.profile.settings.colorblind);
  const closeDialog = () => setDialog(null);
  return jsx(Fragment, {
    children: [jsx(MenuFocusLayer, {
      class: classNames("lobby", countdownSeconds > 0 && "counting"),
      name: "lobby",
      initial: "go",
      acts: lobbyActions,
      onBack: leaveRoom,
      onFocus: setFocusedId,
      raw: tryAddLocalDevice,
      children: [displayedCourt ? jsx(loadingHelper1, {
        c: displayedCourt
      }) : jsx(loadingHelper2, {}), jsx("div", {
        class: "lobby-shade"
      }), jsx(MenuSlab, {
        side: "l",
        w: 704,
        class: "hot"
      }), jsx(MenuSlab, {
        side: "r",
        w: 584,
        class: "cold"
      }), jsx("div", {
        class: "lobby-side hot",
        children: [jsx("h2", {
          children: [teamLabels2[0], jsx("b", {
            children: lobby.series[0]
          })]
        }), lobby.seats.filter(item => item.team === 0).map(renderSeat)]
      }), jsx("div", {
        class: "lobby-side cold",
        children: [jsx("h2", {
          children: [jsx("b", {
            children: lobby.series[1]
          }), teamLabels2[1]]
        }), lobby.seats.filter(item => item.team === 1).map(renderSeat)]
      }), jsx("div", {
        class: "lobby-mid",
        children: [jsx(MenuButton, {
          id: "code",
          class: "lobby-code",
          snd: "none",
          down: isHost ? "public" : "say",
          onClick: shareInvitation,
          label: `Room ${lobby.code}: invite a friend`,
          children: [jsx("b", {
            children: lobby.code
          }), jsx("span", {
            class: classNames("lobby-invite", inviteCopied && "did"),
            children: [jsx(iconsHelper1, {
              n: inviteCopied ? "check" : "plus"
            }), inviteCopied ? "Link copied" : "Invite a friend"]
          })]
        }), renderHostControl("public", "lobby-public", () => sendOrQueueAction({
          t: "public",
          on: !lobby.isPublic
        }), jsx(Fragment, {
          children: [jsx(iconsHelper1, {
            n: lobby.isPublic ? "eye" : "lock"
          }), lobby.isPublic ? "Anybody can walk in" : canShareRoom(roomClient.backend) ? "Friends only. The link brings them here" : "Friends only. They need this page and the code"]
        })), countdownSeconds > 0 && jsx("strong", {
          class: "lobby-count",
          children: countdownSeconds
        }, countdownSeconds), renderHostControl("court", "lobby-court", () => setDialog({
          k: "court"
        }), jsx(FittedMenuText, {
          text: displayedCourt?.name ?? "Anywhere",
          max: 104,
          width: 580
        })), renderHostControl("rules", "lobby-rules", () => setDialog({
          k: "rules"
        }), describeRules(lobby.rules).map(children => jsx("span", {
          children
        }, children))), displayedCourt && lobby.rules.houseRule && jsx("p", {
          class: "lobby-house slice-rule",
          children: [jsx("b", {
            children: displayedCourt.rule.name
          }), displayedCourt.rule.text]
        }), jsx(MenuButton, {
          id: "say",
          class: "lobby-chat",
          up: isHost ? "rules" : "code",
          down: "go",
          label: "Say something",
          onClick: () => setDialog({
            k: "say"
          }),
          children: lobby.chat.slice(-6).map(entry => jsx("span", {
            class: classNames(entry.system && "sys", entry.from === roomClient.you && "own"),
            children: [!entry.system && jsx("b", {
              children: entry.name
            }), entry.text]
          }, entry.id))
        }), lobby.watchers.length > 0 && jsx("p", {
          class: "lobby-watch",
          children: [jsx(iconsHelper1, {
            n: "eye"
          }), formatSpectatorSummary(lobby.watchers.map(entry => entry.name))]
        }), jsx("div", {
          class: "lobby-go",
          children: jsx(MenuButton, {
            id: "go",
            off: isConnecting,
            class: showHostStartWarning && !startWarningActive ? "m-cta is-late" : "m-cta",
            snd: "none",
            up: "say",
            onClick: handlePrimaryAction,
            children: startWarningActive && showHostStartWarning ? "Without them" : primaryLabel
          })
        }), jsx("p", {
          class: "lobby-note",
          children: renderLobbyNote()
        })]
      })]
    }, "room"), dialog?.k === "pick" && jsx(AthletePicker, {
      title: lobby.seats[dialog.seat].kind === "human" ? "Pick yours" : "Pick for them",
      start: lobby.seats[dialog.seat].athlete,
      tone: lobby.seats[dialog.seat].team === 0 ? "hot" : "cold",
      onBack: closeDialog,
      taken: value2 => lobby.seats.find(item => item.athlete === value2 && item.kind === "human" && item.index !== dialog.seat)?.team ?? null,
      onPick: custom => {
        sendOrQueueAction({
          t: "athlete",
          seat: dialog.seat,
          id: custom.id,
          ...(custom.id.startsWith("custom-") ? {
            custom
          } : {})
        });
        closeDialog();
      }
    }), dialog?.k === "court" && jsx(LobbyCourtPicker, {
      at: lobby.court,
      onBack: closeDialog,
      onPick: id => {
        app.audio.ui("confirm");
        sendOrQueueAction({
          t: "court",
          id
        });
        closeDialog();
      }
    }), dialog?.k === "rules" && jsx(MenuFocusLayer, {
      class: "drawer",
      initial: "target",
      onBack: closeDialog,
      acts: [{
        a: "back",
        label: "Done",
        run: () => {
          app.audio.ui("back");
          closeDialog();
        }
      }, {
        a: "left",
        b: "right",
        label: "Change"
      }],
      children: [jsx("div", {
        class: "drawer-shade",
        onClick: closeDialog
      }), jsx(MenuSlab, {
        side: "r",
        w: 860,
        class: "drawer-slab",
        children: [jsx("h1", {
          class: "m-title",
          children: "Rules"
        }), jsx(RulesPanel, {
          rules: lobby.rules,
          court: displayedCourt,
          onChange: rules => sendOrQueueAction({
            t: "rules",
            rules
          })
        })]
      })]
    }), dialog?.k === "say" && jsx(MenuFocusLayer, {
      class: "say",
      initial: "p0",
      onBack: closeDialog,
      acts: [{
        a: "back",
        label: "Say nothing",
        run: () => {
          app.audio.ui("back");
          closeDialog();
        }
      }, {
        a: "confirm",
        label: "Say it"
      }],
      children: jsx("div", {
        class: "say-band",
        children: jsx("div", {
          class: "say-list",
          "data-wrap": "xy",
          children: [lobbyChatPresets.map((item, index) => jsx(MenuButton, {
            id: `p${index}`,
            class: "say-it",
            onClick: () => {
              sendOrQueueAction({
                t: "chat",
                text: item
              });
              closeDialog();
            },
            children: item
          }, item)), jsx(MenuButton, {
            id: "type",
            class: "say-it own",
            onClick: () => setDialog({
              k: "type"
            }),
            children: [jsx(iconsHelper1, {
              n: "keyboard"
            }), "Your own words"]
          })]
        })
      })
    }), dialog?.k === "type" && jsx(TextEntryDialog, {
      title: `To everybody in ${lobby.code}`,
      kind: "line",
      value: "",
      max: roomLimits.chat,
      ok: "Say it",
      onDone: text => {
        if (text) {
          sendOrQueueAction({
            t: "chat",
            text
          });
        }
        closeDialog();
      }
    }), dialog?.k === "link" && jsx(MenuFocusLayer, {
      class: "ask",
      initial: "ok",
      onBack: closeDialog,
      acts: [{
        a: "back",
        label: "Done",
        run: closeDialog
      }],
      children: jsx("div", {
        class: "ask-box",
        children: [jsx("h2", {
          class: "m-title",
          children: "Send them this"
        }), jsx("p", {
          class: "m-copy lobby-link",
          children: shareLink(roomClient.backend, lobby.code)
        }), jsx("div", {
          class: "ask-go",
          children: jsx(MenuButton, {
            id: "ok",
            snd: "back",
            onClick: closeDialog,
            children: "Done"
          })
        })]
      })
    }), dialog?.k === "kick" && jsx(MenuFocusLayer, {
      class: "ask",
      initial: "no",
      onBack: closeDialog,
      acts: [{
        a: "back",
        label: "Let them stay",
        run: closeDialog
      }, {
        a: "confirm",
        label: "Select"
      }],
      children: jsx("div", {
        class: "ask-box",
        children: [jsx("h2", {
          class: "m-title",
          children: ["Out with ", dialog.name, "?"]
        }), jsx("p", {
          class: "m-copy",
          children: "They stay out for a minute, unless you share a roof. They will know it was you."
        }), jsx("div", {
          class: "ask-go",
          children: [jsx(MenuButton, {
            id: "no",
            snd: "back",
            onClick: closeDialog,
            children: "Let them stay"
          }), jsx(MenuButton, {
            id: "yes",
            class: "m-btn bad",
            onClick: () => {
              sendOrQueueAction({
                t: "kick",
                peer: dialog.peer
              });
              closeDialog();
            },
            children: "Show them the gate"
          })]
        })]
      })
    })]
  });
}
// For a nonempty watcher list, name up to three spectators in order with singular or plural wording and switch to a count at four.
const formatSpectatorSummary = spectatorNames => spectatorNames.length > 3 ? `${spectatorNames.length} people are watching` : `${spectatorNames.length > 1 ? `${spectatorNames.slice(0, -1).join(", ")} and ${spectatorNames[spectatorNames.length - 1]} are` : `${spectatorNames[0]} is`} watching`;
// Strip the focus prefix to preview a court locally and forward the chosen court ID only when the host confirms a selection.
function LobbyCourtPicker(props) {
  const [focusedCourtId, setFocusedCourtId] = useState(props.at);
  return jsx(MenuFocusLayer, {
    class: "courts over",
    initial: `c:${props.at}`,
    onBack: props.onBack,
    acts: [{
      a: "back",
      label: "Back",
      run: props.onBack
    }, {
      a: "confirm",
      label: "Play here"
    }],
    onFocus: values => setFocusedCourtId(values.slice(2)),
    children: [jsx(CourtStrip, {
      at: focusedCourtId,
      onPick: props.onPick
    }), jsx("p", {
      class: "lobby-hostnote",
      children: "Everybody in the room comes along."
    })]
  });
}

export { LobbyScreen, OnlineDirectoryScreen }
