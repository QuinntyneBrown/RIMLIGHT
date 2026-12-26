// Online entry, lobby and spectator controls. See issues 112, 115.

import { MenuFocusLayer, useGameApp, useGameUiContext, useMenuStage, useRoomClient } from '../../navigation/focus.js'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { defaultPlayerName, roomLimits } from '../../../online/protocol/fields.js'
import { jsx } from 'preact/jsx-runtime'
import { Fragment } from 'preact'
import { classNames, cssVariables } from '../../shared/styles.js'
import { SideSelection } from '../../../modes/pickup/seats.js'
import { MenuButton } from '../../shared/controls.js'
import { ShareButton, canShareRoom } from '../../../online/invites.js'
import { CourtBackdrop } from '../../shared/court-preview.js'
import { WordMenu } from '../../shared/words.js'
import { MenuSlab } from '../../shared/slab.js'
import { TextEntryDialog } from '../../shared/entry.js'
import { suggestPlayerName } from '../../../modes/creator/draft/roll.js'
import { MenuIcon } from '../../shared/icons.js'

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
  useMenuStage(focusedRoom && focusedRoom.court !== "random" ? "court" : "title", focusedRoom && focusedRoom.court !== "random" ? {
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
    if (name === defaultPlayerName) {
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
      children: [focusedRoom && focusedRoom.court !== "random" && jsx(CourtBackdrop, {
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
      value: app.profile.name === defaultPlayerName ? suggestPlayerName(roomLimits.name) : app.profile.name,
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
// Say how to start the room server and route Play on this screen through the directory's local Pick-up callback.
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
      children: [jsx(MenuIcon, {
        n: "pad"
      }), "Play on this screen"]
    })]
  });
}

export { OnlineDirectoryScreen, getRoomReloadAction }
