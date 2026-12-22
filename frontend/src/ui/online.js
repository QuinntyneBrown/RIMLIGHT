// Online entry, lobby and spectator controls. See issues 112, 115.

import { MenuFocusLayer, focusHelper11, focusHelper12, useGameApp, useGameUiContext } from './navigation/focus.js'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { protocolText1, roomLimits } from '../online/protocol.js'
import { jsx } from 'preact/jsx-runtime'
import { Fragment } from 'preact'
import { AthletePortrait, WordMenu, pauseHelper1, pauseHelper2, pauseHelper3, pauseHelper5 } from './pause.js'
import { SideSelection } from './pickup/sides.js'
import { ShareButton, canShareRoom, shareLink } from '../online/invites.js'
import { FittedMenuText, loadingHelper1, loadingHelper2 } from './loading.js'
import { MenuSlab, TextEntryDialog } from './shared.js'
import { suggestPlayerName } from '../locker/appearance.js'
import { iconsHelper1 } from './icons.js'
import { teamLabels } from '../presentation/teams.js'
import { rulesHelper1, rulesHelper2, rulesHelper4, rulesHelper5 } from './pickup/rules.js'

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
  const roomClient = focusHelper11();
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
  focusHelper12(focusedRoom && focusedRoom.court !== "random" ? "court" : "title", focusedRoom && focusedRoom.court !== "random" ? {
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
      class: pauseHelper1("online-line", hasCarrier && "up", discoverySettled && !hasCarrier && "down"),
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
        return jsx(pauseHelper5, {
          id: `r:${item.code}`,
          class: "room",
          style: pauseHelper2({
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
      }), jsx(pauseHelper5, {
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
        class: pauseHelper1("online-say", !isConnecting && "bad"),
        children: [isConnecting ? "Calling. This can take a moment." : roomClient.error, reloadAction && jsx(pauseHelper5, {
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
    }), jsx(pauseHelper5, {
      id: "couch",
      onClick: props.onCouch,
      children: [jsx(iconsHelper1, {
        n: "pad"
      }), "Play on this screen"]
    })]
  });
}
const onlineTable1 = ["Run it.", "One more.", "Give me a minute.", "Switch courts?", "You again?", "Bold pick. Bad one.", "Bring a towel.", "That was luck.", "Talk less, play more.", "Good game."];
const onlineTable2 = ["code", "public", "court", "rules", "say", "go"];
const onlineTable3 = [318, 280, 236];
function onlineHelper1() {
  const {
    nav,
    flow
  } = useGameUiContext();
  const app = useGameApp();
  const value = focusHelper11();
  const config = value.lobby;
  const [value2, onFocus] = useState("go");
  const [value3, setValue] = useState(null);
  const [value4, setValue2] = useState(false);
  const ref = useRef(0);
  const [value5, setValue3] = useState(false);
  const [value6, setValue4] = useState(false);
  const ref2 = useRef("");
  if (config) {
    ref2.current = config.code;
  }
  const record = app.courts.find(record2 => record2.id === (config?.phase === "starting" ? config.nextCourt ?? config.court : config?.court)) ?? null;
  focusHelper12("court", {
    court: record?.id ?? app.courts[0].id,
    cast: config?.seats.map(value14 => app.character(value14.athlete))
  });
  const ref3 = useRef([]);
  const off = value.status === "connecting";
  const apply = value14 => {
    if (value.status === "connecting") {
      ref3.current.push(value14);
    } else {
      value.send(value14);
    }
  };
  useEffect(() => {
    if (value.status === "online") {
      ref3.current.splice(0).forEach(item => value.send(item));
    } else {
      if (!config) {
        ref3.current = [];
      }
    }
  }, [!config, value.status]);
  useEffect(() => {
    if (!config && value.status === "offline") {
      nav.to("online");
    }
  }, [config, value.status]);
  useEffect(() => {
    flow.up = null;
    app.onlineDevices = flow.locals;
  }, []);
  const children = config?.phase === "starting" ? config.countdown : 0;
  useEffect(() => {
    if (children > 0) {
      app.audio.ui("countdown");
      setValue(null);
    }
  }, [children]);
  if (!config) {
    if (value.status === "offline") {
      return jsx("div", {
        class: "lobby"
      });
    }
    const off2 = value5 || value.status === "connecting";
    const apply2 = () => {
      setValue3(true);
      value.join(ref2.current, app.profile.name).then(() => setValue3(false), () => setValue3(false));
    };
    const value7 = off2 ? null : getRoomReloadAction(value.error, ref2.current);
    const apply3 = () => {
      value.leave();
      nav.to("online");
    };
    return jsx(MenuFocusLayer, {
      class: "ask",
      initial: "again",
      onBack: apply3,
      acts: [{
        a: "back",
        label: "Leave",
        run: apply3
      }, {
        a: "confirm",
        label: "Select"
      }],
      children: jsx("div", {
        class: "ask-box",
        children: [jsx("h2", {
          class: "m-title",
          children: off2 ? "Calling" : "Off the court"
        }), jsx("p", {
          class: "m-copy",
          children: off2 ? `Trying room ${ref2.current} again.` : value.error
        }), jsx("div", {
          class: "ask-go",
          children: [jsx(pauseHelper5, {
            id: "again",
            off: off2,
            onClick: value7 ?? apply2,
            children: value7 ? "Reload" : "Try again"
          }), jsx(pauseHelper5, {
            id: "out",
            snd: "back",
            onClick: apply3,
            children: "Leave"
          })]
        })]
      })
    }, "down");
  }
  const matches = config.hostId === value.you;
  const apply4 = value14 => config.customs[value14] ?? app.roster.find(record2 => record2.id === value14) ?? app.profile.customs.find(record2 => record2.id === value14) ?? null;
  const values = config.seats.filter(item => item.kind === "human" && item.peer === value.you);
  const matches2 = values.length > 0;
  const value8 = matches2 && values.every(item => item.ready);
  const values2 = config.seats.filter(item => item.kind === "human" && !item.ready && !item.away && item.peer !== value.you);
  const entry = value2.startsWith("s:") ? config.seats[Number(value2.slice(2))] : null;
  const value9 = !!entry && entry.kind === "human" && entry.peer === value.you;
  const value10 = !!entry && (value9 || entry.kind !== "human" && (matches || values.some(item => item.team === entry.team)));
  const apply5 = () => {
    value.leave();
    nav.to("online");
  };
  const apply6 = (first, player = values[0]?.player ?? 0) => {
    app.audio.ui("lock");
    apply({
      t: "sit",
      seat: first.index,
      player
    });
  };
  const apply7 = value14 => value14.kind === "open" && values.some(item => item.team === value14.team);
  const apply8 = value14 => {
    if (apply7(value14)) {
      onClick();
    } else {
      if (value14.kind !== "human") {
        apply6(value14);
      } else {
        if (value14.peer === value.you) {
          app.audio.ui("confirm");
          setValue({
            k: "pick",
            seat: value14.index
          });
        } else {
          app.audio.ui("error");
        }
      }
    }
  };
  const onClick2 = () => {
    if (value.status === "connecting") {
      app.audio.ui("error");
      return;
    }
    if (config.phase === "starting") {
      app.audio.ui("back");
      apply({
        t: "ready",
        ready: false
      });
      return;
    }
    if (!matches2) {
      const value14 = config.seats.find(item => item.kind === "open") ?? config.seats.find(item => item.kind === "cpu");
      if (value14) {
        apply6(value14, 0);
      } else {
        app.audio.ui("error");
      }
      return;
    }
    if (!matches) {
      app.audio.ui(value8 ? "back" : "ready");
      apply({
        t: "ready",
        ready: !value8
      });
      return;
    }
    if (values2.length && !value6) {
      app.audio.ui("error");
      setValue4(true);
      setTimeout(() => setValue4(false), 5500);
      apply({
        t: "start"
      });
      return;
    }
    setValue4(false);
    app.audio.ui("start");
    apply({
      t: "start"
    });
  };
  const onClick = () => {
    const apply13 = () => {
      app.audio.ui("confirm");
      setValue2(true);
      clearTimeout(ref.current);
      ref.current = window.setTimeout(() => setValue2(false), 6e3);
    };
    const apply14 = () => {
      app.audio.ui("confirm");
      setValue({
        k: "link"
      });
    };
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareLink(value.backend, config.code)).then(apply13, apply14);
    } else {
      apply14();
    }
  };
  const raw = value14 => {
    if (value14.action !== "start" || flow.locals.includes(value14.device) || flow.locals.length >= roomLimits.localPlayers || !matches2) {
      return false;
    }
    const value15 = config.seats.find(item => item.kind !== "human");
    if (value15) {
      flow.locals = [...flow.locals, value14.device];
      app.onlineDevices = flow.locals;
      apply6(value15, flow.locals.length - 1);
      return true;
    }
    return false;
  };
  const run = () => {
    if (!(!entry || !value9)) {
      app.audio.ui("back");
      apply({
        t: "stand",
        player: entry.player
      });
      if (entry.player > 0 && entry.player === flow.locals.length - 1) {
        flow.locals = flow.locals.slice(0, -1);
        app.onlineDevices = flow.locals;
      }
    }
  };
  const run2 = () => {
    if (entry) {
      app.audio.ui("toggle");
      apply({
        t: "cpu",
        seat: entry.index,
        on: entry.kind !== "cpu"
      });
    }
  };
  const acts = [{
    a: "back",
    label: "Walk off",
    run: apply5
  }, {
    a: "alt",
    label: "Say something",
    run: () => setValue({
      k: "say"
    })
  }, ...(entry && value10 && !value9 ? [{
    a: "alt2",
    label: "Pick for them",
    run: () => setValue({
      k: "pick",
      seat: entry.index
    })
  }] : []), ...(value9 ? [{
    a: "alt2",
    label: "Just watch",
    run
  }] : []), ...(matches && entry && entry.kind !== "human" ? [{
    a: "info",
    label: entry.kind === "cpu" ? "Keep it free" : "CPU plays",
    run: run2
  }] : []), ...(matches && entry && entry.kind === "human" && !value9 ? [{
    a: "info",
    label: "Show them the gate",
    run: () => setValue({
      k: "kick",
      peer: entry.peer,
      name: entry.name
    })
  }] : []), ...(matches && config.phase === "lobby" && config.seats.filter(item => item.kind === "human").length > 2 ? [{
    a: "tabR",
    label: "Mix the crews",
    run: () => {
      app.audio.ui("lock");
      apply({
        t: "mix"
      });
    }
  }] : []), {
    a: "confirm",
    label: entry ? value9 ? "Pick your athlete" : entry.kind === "human" ? "Taken" : apply7(entry) ? "Invite a friend" : "Play here" : "Select"
  }];
  const apply9 = entry2 => {
    const value14 = apply4(entry2.athlete);
    const matches3 = entry2.kind === "human";
    return jsx("button", {
      type: "button",
      tabIndex: -1,
      "data-f": `s:${entry2.index}`,
      "data-snd": "none",
      onClick: () => apply8(entry2),
      "aria-label": entry2.name || (apply7(entry2) ? "Open spot: invite a friend" : "Open spot: play here"),
      class: pauseHelper1("plate", entry2.kind, apply7(entry2) && "invite", matches3 && entry2.ready && "ready", matches3 && entry2.peer === value.you && "me", entry2.away && "away"),
      children: [value14 && jsx(AthletePortrait, {
        c: value14
      }), jsx("span", {
        class: "plate-who",
        children: [matches3 ? entry2.name : entry2.kind === "cpu" ? "CPU" : "Open spot", matches3 && entry2.peer === config.hostId && jsx(iconsHelper1, {
          n: "crown"
        }), matches3 && jsx("small", {
          children: entry2.away ? "lost the line" : `${entry2.ping} ms`
        })]
      }), jsx("b", {
        class: "plate-nick",
        children: jsx(FittedMenuText, {
          text: entry2.kind !== "open" ? value14?.nick ?? "" : apply7(entry2) ? value4 ? "Link copied" : "Invite" : "Play here",
          max: 74,
          width: entry2.team === 0 ? onlineTable3[entry2.index % 3] : 292
        })
      }), jsx("i", {
        class: "plate-tube"
      })]
    }, entry2.index);
  };
  const apply10 = (id, y, onClick3, children2) => matches ? jsx(pauseHelper5, {
    id,
    class: y,
    up: onlineTable2[onlineTable2.indexOf(id) - 1],
    down: onlineTable2[onlineTable2.indexOf(id) + 1],
    onClick: onClick3,
    children: children2
  }) : jsx("div", {
    class: y,
    children: children2
  });
  const value11 = matches && matches2 && config.phase !== "starting" && values2.length > 0;
  const value12 = off || config.phase === "starting" ? "Hold on" : matches2 ? matches ? "Tip off" : value8 ? "Not ready" : "Ready" : "Sit down";
  const dev = app.input.devices().find(record2 => record2.connected && record2.kind !== "kbm" && !flow.locals.includes(record2.id));
  const apply11 = () => off ? jsx("span", {
    class: "bad",
    children: "Lost the line. Trying again."
  }) : config.phase === "match" ? "They are playing. You have next." : config.phase === "starting" ? "" : value4 ? "Now paste it into a message to your friend. It opens this room." : matches && values2.length ? value6 ? `Press again and the CPU plays for ${values2.map(entry2 => entry2.name).join(", ")}` : `Waiting for ${values2.map(entry2 => entry2.name).join(", ")}` : !matches && value8 ? "Waiting for the host" : dev && matches2 ? jsx(Fragment, {
    children: [jsx(pauseHelper3, {
      a: "start",
      dev
    }), "One more on this screen"]
  }) : "";
  const value13 = teamLabels(app.profile.settings.colorblind);
  const apply12 = () => setValue(null);
  return jsx(Fragment, {
    children: [jsx(MenuFocusLayer, {
      class: pauseHelper1("lobby", children > 0 && "counting"),
      name: "lobby",
      initial: "go",
      acts,
      onBack: apply5,
      onFocus,
      raw,
      children: [record ? jsx(loadingHelper1, {
        c: record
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
          children: [value13[0], jsx("b", {
            children: config.series[0]
          })]
        }), config.seats.filter(item => item.team === 0).map(apply9)]
      }), jsx("div", {
        class: "lobby-side cold",
        children: [jsx("h2", {
          children: [jsx("b", {
            children: config.series[1]
          }), value13[1]]
        }), config.seats.filter(item => item.team === 1).map(apply9)]
      }), jsx("div", {
        class: "lobby-mid",
        children: [jsx(pauseHelper5, {
          id: "code",
          class: "lobby-code",
          snd: "none",
          down: matches ? "public" : "say",
          onClick,
          label: `Room ${config.code}: invite a friend`,
          children: [jsx("b", {
            children: config.code
          }), jsx("span", {
            class: pauseHelper1("lobby-invite", value4 && "did"),
            children: [jsx(iconsHelper1, {
              n: value4 ? "check" : "plus"
            }), value4 ? "Link copied" : "Invite a friend"]
          })]
        }), apply10("public", "lobby-public", () => apply({
          t: "public",
          on: !config.isPublic
        }), jsx(Fragment, {
          children: [jsx(iconsHelper1, {
            n: config.isPublic ? "eye" : "lock"
          }), config.isPublic ? "Anybody can walk in" : canShareRoom(value.backend) ? "Friends only. The link brings them here" : "Friends only. They need this page and the code"]
        })), children > 0 && jsx("strong", {
          class: "lobby-count",
          children
        }, children), apply10("court", "lobby-court", () => setValue({
          k: "court"
        }), jsx(FittedMenuText, {
          text: record?.name ?? "Anywhere",
          max: 104,
          width: 580
        })), apply10("rules", "lobby-rules", () => setValue({
          k: "rules"
        }), rulesHelper1(config.rules).map(children2 => jsx("span", {
          children: children2
        }, children2))), record && config.rules.houseRule && jsx("p", {
          class: "lobby-house slice-rule",
          children: [jsx("b", {
            children: record.rule.name
          }), record.rule.text]
        }), jsx(pauseHelper5, {
          id: "say",
          class: "lobby-chat",
          up: matches ? "rules" : "code",
          down: "go",
          label: "Say something",
          onClick: () => setValue({
            k: "say"
          }),
          children: config.chat.slice(-6).map(entry2 => jsx("span", {
            class: pauseHelper1(entry2.system && "sys", entry2.from === value.you && "own"),
            children: [!entry2.system && jsx("b", {
              children: entry2.name
            }), entry2.text]
          }, entry2.id))
        }), config.watchers.length > 0 && jsx("p", {
          class: "lobby-watch",
          children: [jsx(iconsHelper1, {
            n: "eye"
          }), onlineHelper2(config.watchers.map(entry2 => entry2.name))]
        }), jsx("div", {
          class: "lobby-go",
          children: jsx(pauseHelper5, {
            id: "go",
            off,
            class: value11 && !value6 ? "m-cta is-late" : "m-cta",
            snd: "none",
            up: "say",
            onClick: onClick2,
            children: value6 && value11 ? "Without them" : value12
          })
        }), jsx("p", {
          class: "lobby-note",
          children: apply11()
        })]
      })]
    }, "room"), value3?.k === "pick" && jsx(rulesHelper5, {
      title: config.seats[value3.seat].kind === "human" ? "Pick yours" : "Pick for them",
      start: config.seats[value3.seat].athlete,
      tone: config.seats[value3.seat].team === 0 ? "hot" : "cold",
      onBack: apply12,
      taken: value14 => config.seats.find(item => item.athlete === value14 && item.kind === "human" && item.index !== value3.seat)?.team ?? null,
      onPick: custom => {
        apply({
          t: "athlete",
          seat: value3.seat,
          id: custom.id,
          ...(custom.id.startsWith("custom-") ? {
            custom
          } : {})
        });
        apply12();
      }
    }), value3?.k === "court" && jsx(onlineHelper3, {
      at: config.court,
      onBack: apply12,
      onPick: id => {
        app.audio.ui("confirm");
        apply({
          t: "court",
          id
        });
        apply12();
      }
    }), value3?.k === "rules" && jsx(MenuFocusLayer, {
      class: "drawer",
      initial: "target",
      onBack: apply12,
      acts: [{
        a: "back",
        label: "Done",
        run: () => {
          app.audio.ui("back");
          apply12();
        }
      }, {
        a: "left",
        b: "right",
        label: "Change"
      }],
      children: [jsx("div", {
        class: "drawer-shade",
        onClick: apply12
      }), jsx(MenuSlab, {
        side: "r",
        w: 860,
        class: "drawer-slab",
        children: [jsx("h1", {
          class: "m-title",
          children: "Rules"
        }), jsx(rulesHelper2, {
          rules: config.rules,
          court: record,
          onChange: rules => apply({
            t: "rules",
            rules
          })
        })]
      })]
    }), value3?.k === "say" && jsx(MenuFocusLayer, {
      class: "say",
      initial: "p0",
      onBack: apply12,
      acts: [{
        a: "back",
        label: "Say nothing",
        run: () => {
          app.audio.ui("back");
          apply12();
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
          children: [onlineTable1.map((item, index) => jsx(pauseHelper5, {
            id: `p${index}`,
            class: "say-it",
            onClick: () => {
              apply({
                t: "chat",
                text: item
              });
              apply12();
            },
            children: item
          }, item)), jsx(pauseHelper5, {
            id: "type",
            class: "say-it own",
            onClick: () => setValue({
              k: "type"
            }),
            children: [jsx(iconsHelper1, {
              n: "keyboard"
            }), "Your own words"]
          })]
        })
      })
    }), value3?.k === "type" && jsx(TextEntryDialog, {
      title: `To everybody in ${config.code}`,
      kind: "line",
      value: "",
      max: roomLimits.chat,
      ok: "Say it",
      onDone: text => {
        if (text) {
          apply({
            t: "chat",
            text
          });
        }
        apply12();
      }
    }), value3?.k === "link" && jsx(MenuFocusLayer, {
      class: "ask",
      initial: "ok",
      onBack: apply12,
      acts: [{
        a: "back",
        label: "Done",
        run: apply12
      }],
      children: jsx("div", {
        class: "ask-box",
        children: [jsx("h2", {
          class: "m-title",
          children: "Send them this"
        }), jsx("p", {
          class: "m-copy lobby-link",
          children: shareLink(value.backend, config.code)
        }), jsx("div", {
          class: "ask-go",
          children: jsx(pauseHelper5, {
            id: "ok",
            snd: "back",
            onClick: apply12,
            children: "Done"
          })
        })]
      })
    }), value3?.k === "kick" && jsx(MenuFocusLayer, {
      class: "ask",
      initial: "no",
      onBack: apply12,
      acts: [{
        a: "back",
        label: "Let them stay",
        run: apply12
      }, {
        a: "confirm",
        label: "Select"
      }],
      children: jsx("div", {
        class: "ask-box",
        children: [jsx("h2", {
          class: "m-title",
          children: ["Out with ", value3.name, "?"]
        }), jsx("p", {
          class: "m-copy",
          children: "They stay out for a minute, unless you share a roof. They will know it was you."
        }), jsx("div", {
          class: "ask-go",
          children: [jsx(pauseHelper5, {
            id: "no",
            snd: "back",
            onClick: apply12,
            children: "Let them stay"
          }), jsx(pauseHelper5, {
            id: "yes",
            class: "m-btn bad",
            onClick: () => {
              apply({
                t: "kick",
                peer: value3.peer
              });
              apply12();
            },
            children: "Show them the gate"
          })]
        })]
      })
    })]
  });
}
const onlineHelper2 = values => values.length > 3 ? `${values.length} people are watching` : `${values.length > 1 ? `${values.slice(0, -1).join(", ")} and ${values[values.length - 1]} are` : `${values[0]} is`} watching`;
function onlineHelper3(value) {
  const [at, setValue] = useState(value.at);
  return jsx(MenuFocusLayer, {
    class: "courts over",
    initial: `c:${value.at}`,
    onBack: value.onBack,
    acts: [{
      a: "back",
      label: "Back",
      run: value.onBack
    }, {
      a: "confirm",
      label: "Play here"
    }],
    onFocus: values => setValue(values.slice(2)),
    children: [jsx(rulesHelper4, {
      at,
      onPick: value.onPick
    }), jsx("p", {
      class: "lobby-hostnote",
      children: "Everybody in the room comes along."
    })]
  });
}

export { OnlineDirectoryScreen, onlineHelper1 }
