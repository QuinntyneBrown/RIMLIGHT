// Online entry, lobby and spectator controls. See issues 112, 115.

import { MenuFocusLayer, useGameApp, useGameUiContext, useMenuStage, useRoomClient } from '../../navigation/focus.js'
import { useEffect, useRef, useState } from 'preact/hooks'
import { jsx } from 'preact/jsx-runtime'
import { getRoomReloadAction } from '../directory/screen.js'
import { InputGlyph, MenuButton } from '../../shared/controls.js'
import { canShareRoom, shareLink } from '../../../online/invites.js'
import { roomLimits } from '../../../online/protocol/fields.js'
import { classNames } from '../../shared/styles.js'
import { AthletePortrait } from '../../shared/athletes.js'
import { MenuIcon } from '../../shared/icons.js'
import { FittedMenuText } from '../../shared/fitted.js'
import { Fragment } from 'preact'
import { teamLabels } from '../../../presentation/teams.js'
import { CourtBackdrop, RandomCourtPreview } from '../../shared/court-preview.js'
import { MenuSlab } from '../../shared/slab.js'
import { RulesPanel, describeRules } from '../../../modes/pickup/rules-panel.js'
import { AthletePicker } from '../../shared/picker.js'
import { LobbyCourtPicker } from './court-picker.js'
import { TextEntryDialog } from '../../shared/entry.js'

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
  useMenuStage("court", {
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
  const countdownSeconds2 = lobby?.phase === "starting" ? lobby.countdown : 0;
  useEffect(() => {
    if (countdownSeconds2 > 0) {
      app.audio.ui("countdown");
      setDialog(null);
    }
  }, [countdownSeconds2]);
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
        children: [matches ? entry.name : entry.kind === "cpu" ? "CPU" : "Open spot", matches && entry.peer === lobby.hostId && jsx(MenuIcon, {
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
      class: classNames("lobby", countdownSeconds2 > 0 && "counting"),
      name: "lobby",
      initial: "go",
      acts: lobbyActions,
      onBack: leaveRoom,
      onFocus: setFocusedId,
      raw: tryAddLocalDevice,
      children: [displayedCourt ? jsx(CourtBackdrop, {
        c: displayedCourt
      }) : jsx(RandomCourtPreview, {}), jsx("div", {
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
            children: [jsx(MenuIcon, {
              n: inviteCopied ? "check" : "plus"
            }), inviteCopied ? "Link copied" : "Invite a friend"]
          })]
        }), renderHostControl("public", "lobby-public", () => sendOrQueueAction({
          t: "public",
          on: !lobby.isPublic
        }), jsx(Fragment, {
          children: [jsx(MenuIcon, {
            n: lobby.isPublic ? "eye" : "lock"
          }), lobby.isPublic ? "Anybody can walk in" : canShareRoom(roomClient.backend) ? "Friends only. The link brings them here" : "Friends only. They need this page and the code"]
        })), countdownSeconds2 > 0 && jsx("strong", {
          class: "lobby-count",
          children: countdownSeconds2
        }, countdownSeconds2), renderHostControl("court", "lobby-court", () => setDialog({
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
          children: [jsx(MenuIcon, {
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
            children: [jsx(MenuIcon, {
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

export { LobbyScreen }
