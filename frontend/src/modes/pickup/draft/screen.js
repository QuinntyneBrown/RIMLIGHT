// Draft order, duplicate guards, auto-fill and team comparison. See issues 099.

import { MenuFocusLayer, menuFocus, useGameApp, useGameUiContext, useMenuStage } from '../../../ui/navigation/focus.js'
import { teamLabels } from '../../../presentation/teams.js'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import { draftOrder, lineupForTeam, nextDraftTeam, nextDrafter, pickAtTurn, pickedBy, picksForTeam } from './order.js'
import { featuredRosterIndex } from '../limits.js'
import { fillComputerTeam, pickComputerAthlete } from './computer.js'
import { RosterWall, adjacentCrewMember, athleteFocusId, athleteIdFromFocus } from '../../../ui/shared/roster-wall.js'
import { athleteAccent, crewForAthlete } from '../../../ui/shared/ratings.js'
import { jsx } from 'preact/jsx-runtime'
import { TeamComparison } from './compare.js'
import { classNames, cssVariables } from '../../../ui/shared/styles.js'
import { MenuSlab } from '../../../ui/shared/slab.js'
import { FittedMenuText } from '../../../ui/shared/fitted.js'
import { AthletePortrait } from '../../../ui/shared/athletes.js'
import { InputGlyph, MenuButton } from '../../../ui/shared/controls.js'
import { MenuIcon } from '../../../ui/shared/icons.js'
import { AthleteSheet, NicknameCard } from '../../../ui/shared/player.js'

// Cycle draft focus through All, Guards, Wings and Bigs, with null allowing every position.
const positionChoices = [{
  v: null,
  label: "All"
}, {
  v: "GUARD",
  label: "Guards"
}, {
  v: "WING",
  label: "Wings"
}, {
  v: "BIG",
  label: "Bigs"
}];
// Set the 1500 ms timeout for a human pick preview and delay the next computer preview by the same interval after a device pick.
const pickRevealMs = 1500;
// Allow customs in manual and Surprise me picks, keep computer picks to built-ins, undo the last device pick together with later picks and recheck every saved ID against the current roster before offering Same six.
function DraftScreen() {
  const {
    nav: navigation,
    flow: menuFlow
  } = useGameUiContext();
  const app = useGameApp();
  const humans = menuFlow.humans;
  const hasMultipleHumans = humans.length > 1;
  const teamLabels2 = teamLabels(app.profile.settings.colorblind);
  const humansByTeam = useMemo(() => [0, 1].map(item => humans.filter(item2 => item2.team === item)), []);
  const [draft, setDraft] = useState(() => menuFlow.draft ?? {
    first: humansByTeam[0].length && humansByTeam[1].length ? Math.random() < .5 ? 0 : 1 : humansByTeam[0].length ? 0 : 1,
    picks: []
  });
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const [positionFilter, setPositionFilter] = useState(null);
  const [computerPreviewId, setComputerPreviewId] = useState(null);
  const [recentPickId, setRecentPickId] = useState(null);
  const focusManagerRef = useRef(null);
  const autoFocusingRef = useRef(false);
  const rosterWithCustoms = useMemo(() => [...app.roster, ...app.profile.customs], [app.profile.customs]);
  const findAthlete = value => rosterWithCustoms.find(record => record.id === value);
  const getAvailableAthletes = value => rosterWithCustoms.filter(record => pickedBy(value, record.id) === null);
  const nextTeam = nextDraftTeam(draft);
  const activeDrafter = nextDrafter(draft, humans);
  const isDraftComplete = nextTeam === null;
  const getDeviceCursorId = value => `P${humans.findIndex(item => item.device === value) + 1}`;
  const [focusedIdByCursor, setFocusedIdByCursor] = useState(() => Object.fromEntries((hasMultipleHumans ? humans.map(item => getDeviceCursorId(item.device)) : ["0"]).map((item, index) => [item, app.roster[featuredRosterIndex + index * 3].id])));
  const activeCursorId = hasMultipleHumans ? activeDrafter ? getDeviceCursorId(activeDrafter.device) : "P1" : "0";
  const syncDraft = value => {
    draftRef.current = value;
    menuFlow.draft = value;
    setDraft(value);
  };
  const appendPicks = (...value) => syncDraft({
    ...draftRef.current,
    picks: [...draftRef.current.picks, ...value]
  });
  const showRecentPick = value => {
    setRecentPickId(value);
    setTimeout(() => setRecentPickId(value2 => value2 === value ? null : value2), pickRevealMs);
  };
  const canInputSourcePick = () => {
    const value = nextDrafter(draftRef.current, humans);
    const value2 = humans.some(item => item.device === menuFocus.source);
    return !!value && (!hasMultipleHumans || !value2 || value.device === menuFocus.source);
  };
  const pickAthlete = record => {
    const current = draftRef.current;
    const value = nextDrafter(current, humans);
    if (!value || !canInputSourcePick() || pickedBy(current, record.id) !== null) {
      app.audio.ui("error");
      return;
    }
    app.audio.ui("pick");
    appendPicks({
      id: record.id,
      team: value.team,
      by: value.device
    });
    showRecentPick(record.id);
  };
  useEffect(() => {
    if (nextTeam === null || activeDrafter) {
      return;
    }
    const current = draftRef.current;
    const record = pickComputerAthlete(getAvailableAthletes(current).filter(record2 => !record2.id.startsWith("custom-")), picksForTeam(current, nextTeam).map(item => findAthlete(item)));
    const value = current.picks.at(-1)?.by ? pickRevealMs : 300;
    const value2 = setTimeout(() => {
      setComputerPreviewId(record.id);
      app.audio.ui("move");
    }, value);
    const value3 = setTimeout(() => {
      app.audio.ui("lock");
      appendPicks({
        id: record.id,
        team: nextTeam,
        by: null
      });
      setComputerPreviewId(null);
    }, value + 480 + Math.random() * 320);
    return () => {
      clearTimeout(value2);
      clearTimeout(value3);
      setComputerPreviewId(null);
    };
  }, [draft]);
  useLayoutEffect(() => {
    const ref = focusManagerRef.current;
    if (!activeDrafter || !ref) {
      return;
    }
    const value = hasMultipleHumans ? getDeviceCursorId(activeDrafter.device) : "0";
    const record = findAthlete(athleteIdFromFocus(ref.current(value) ?? "") ?? undefined);
    const apply = value3 => pickedBy(draft, value3) === null && (!positionFilter || findAthlete(value3).pos === positionFilter);
    if (!record || pickedBy(draft, record.id) === null) {
      return;
    }
    const value2 = crewForAthlete(app.crews, record)?.members.find(apply) ?? adjacentCrewMember(app.crews, record, 1, apply);
    if (value2) {
      autoFocusingRef.current = true;
      ref.focus(athleteFocusId(value2), value);
      autoFocusingRef.current = false;
    }
  }, [draft]);
  const getComputerFillPicks = (first, team) => {
    const values = app.crews.filter(item => item.members.every(item2 => pickedBy(first, item2) === null));
    if (!picksForTeam(first, team).length && values.length) {
      return values[Math.floor(Math.random() * values.length)].members.map(id => ({
        id,
        team,
        by: null
      }));
    }
    const values2 = picksForTeam(first, team).map(item => findAthlete(item));
    return fillComputerTeam(getAvailableAthletes(first).filter(record => !record.id.startsWith("custom-")), values2).slice(values2.length).map(record => ({
      id: record.id,
      team,
      by: null
    }));
  };
  const applyTeamFill = callback => {
    const value = nextDrafter(draftRef.current, humans);
    if (!value || !canInputSourcePick()) {
      app.audio.ui("error");
      return;
    }
    const value2 = callback(draftRef.current, value.team);
    if (!value2) {
      app.audio.ui("error");
      return;
    }
    app.audio.ui("pick");
    let options2 = {
      ...draftRef.current,
      picks: [...draftRef.current.picks, ...value2]
    };
    const value3 = 1 - value.team;
    if (!humansByTeam[value3].length) {
      options2 = {
        ...options2,
        picks: [...options2.picks, ...getComputerFillPicks(options2, value3)]
      };
    }
    syncDraft(options2);
  };
  const focusedAthleteId = focusedIdByCursor[activeCursorId];
  const previewAthlete = findAthlete(computerPreviewId ?? undefined) ?? findAthlete(recentPickId ?? undefined) ?? findAthlete(focusedAthleteId) ?? rosterWithCustoms[0];
  const focusedCrew = crewForAthlete(app.crews, findAthlete(focusedAthleteId));
  const canPickWholeCrew = !!focusedCrew && !focusedAthleteId?.startsWith("custom-") && activeDrafter !== null && picksForTeam(draft, activeDrafter.team).length === 0 && focusedCrew.members.every(item => pickedBy(draft, item) === null);
  const pickWholeCrew = () => applyTeamFill((first, team) => canPickWholeCrew ? focusedCrew.members.map(id => ({
    id,
    team,
    by: null
  })) : null);
  const fillRemainingSpots = () => applyTeamFill((first, team) => {
    const values = picksForTeam(first, team).map(item => findAthlete(item));
    return fillComputerTeam(getAvailableAthletes(first), values).slice(values.length).map(record => ({
      id: record.id,
      team,
      by: null
    }));
  });
  const availableLastLineups = menuFlow.last && menuFlow.last.flat().every(item => findAthlete(item)) ? menuFlow.last : null;
  const restoreLastLineups = () => {
    if (availableLastLineups) {
      app.audio.ui("pick");
      syncDraft({
        ...draftRef.current,
        picks: [0, 1].flatMap(team => availableLastLineups[team].map((id, index) => ({
          id,
          team,
          by: humansByTeam[team][index]?.device ?? null
        })))
      });
    }
  };
  const undoOrBack = () => {
    const current = draftRef.current;
    const value = current.picks.map(item => item.by !== null).lastIndexOf(true);
    if (value < 0) {
      if (current.picks.length) {
        syncDraft({
          ...current,
          picks: []
        });
        return;
      }
      menuFlow.draft = null;
      navigation.back();
      return;
    }
    syncDraft({
      ...current,
      picks: current.picks.slice(0, value)
    });
  };
  const proceedToCourts = () => {
    menuFlow.teams = [lineupForTeam(draftRef.current, 0, humans), lineupForTeam(draftRef.current, 1, humans)];
    navigation.go({
      name: "courts"
    });
  };
  const focusAdjacentCrew = value => {
    const value2 = hasMultipleHumans ? getDeviceCursorId(menuFocus.source) : "0";
    const ref = focusManagerRef.current;
    const value3 = adjacentCrewMember(app.crews, findAthlete(athleteIdFromFocus(ref?.current(value2) ?? "") ?? undefined), value, value4 => {
      const athlete = findAthlete(value4);
      return (!positionFilter || athlete.pos === positionFilter) && pickedBy(draftRef.current, value4) === null;
    });
    if (ref && value3 && ref.focus(athleteFocusId(value3), value2)) {
      app.audio.ui("move");
    }
  };
  const cyclePositionFilter = () => {
    app.audio.ui("toggle");
    setPositionFilter(value => positionChoices[(positionChoices.findIndex(item => item.v === value) + 1) % positionChoices.length].v);
  };
  const draftedAthletes = draft.picks.map(record => findAthlete(record.id)).filter(item => !!item);
  useMenuStage("select", isDraftComplete ? {
    focus: null,
    hot: picksForTeam(draft, 0).map(item => findAthlete(item) ?? null),
    cold: picksForTeam(draft, 1).map(item => findAthlete(item) ?? null),
    cast: draftedAthletes,
    padL: 150,
    padR: 150
  } : {
    focus: previewAthlete,
    clip: recentPickId === previewAthlete.id ? "picked" : undefined,
    soon: draftedAthletes,
    cast: draftedAthletes,
    padL: 934,
    padR: 546,
    padB: 326
  });
  if (isDraftComplete) {
    return jsx(TeamComparison, {
      hot: picksForTeam(draft, 0).map(item => findAthlete(item)),
      cold: picksForTeam(draft, 1).map(item => findAthlete(item)),
      onGo: proceedToCourts,
      onUndo: undoOrBack,
      onReset: () => syncDraft({
        first: draft.first,
        picks: []
      })
    });
  }
  const activeDevice = hasMultipleHumans && activeDrafter ? app.input.devices().find(record => record.id === activeDrafter.device) : undefined;
  const draftActions = [{
    a: "back",
    label: draft.picks.length ? "Take it back" : "Back",
    run: undoOrBack
  }, {
    a: "tabL",
    label: "",
    quiet: true,
    run: () => focusAdjacentCrew(-1)
  }, {
    a: "tabR",
    label: "Next crew",
    run: () => focusAdjacentCrew(1)
  }, {
    a: "alt",
    label: "",
    quiet: true,
    run: cyclePositionFilter
  }, {
    a: "alt2",
    label: "",
    quiet: true,
    run: pickWholeCrew
  }, {
    a: "info",
    label: "",
    quiet: true,
    run: fillRemainingSpots
  }, {
    a: "confirm",
    label: "Pick"
  }].map(item => ({
    ...item,
    dev: activeDevice
  }));
  const turnOrder = draftOrder(draft.first);
  const turnHeading = activeDrafter ? hasMultipleHumans ? `${activeDrafter.name} picks` : "Your pick" : `${teamLabels2[nextTeam ?? 0]} picks`;
  return jsx(MenuFocusLayer, {
    class: "draft",
    data: hasMultipleHumans ? Object.fromEntries(humans.map((item, index) => [`p${index + 1}`, item.team])) : undefined,
    style: cssVariables({
      "--edge": nextTeam === 0 ? "var(--hot)" : "var(--cold)",
      "--ghost": nextTeam === 0 ? "var(--hot)" : "var(--cold)"
    }),
    acts: draftActions,
    onBack: undoOrBack,
    cursor: hasMultipleHumans ? value => humans.some(item => item.device === value) ? getDeviceCursorId(value) : null : undefined,
    handle: current => {
      focusManagerRef.current = current;
      for (const value in focusedIdByCursor) {
        current.focus(athleteFocusId(focusedIdByCursor[value]), value);
      }
    },
    onFocus: (x, y, z) => {
      const value = athleteIdFromFocus(x);
      if (value) {
        setFocusedIdByCursor(value2 => value2[z] === value ? value2 : {
          ...value2,
          [z]: value
        });
        if (!autoFocusingRef.current && z === activeCursorId) {
          setRecentPickId(null);
        }
      }
    },
    children: [jsx(MenuSlab, {
      side: "l",
      w: 1010
    }), jsx(MenuSlab, {
      side: "r",
      w: 470
    }), jsx("h1", {
      class: "draft-head m-title",
      children: jsx(FittedMenuText, {
        text: turnHeading,
        max: 98,
        width: 384
      })
    }, turnHeading), jsx("ol", {
      class: "draft-order",
      children: turnOrder.map((item, index) => {
        const record = pickAtTurn(draft, index);
        const athlete = findAthlete(record?.id);
        return jsx("li", {
          class: classNames(item === 0 ? "hot" : "cold", !athlete && index === draft.picks.length && "now"),
          children: athlete && jsx(AthletePortrait, {
            c: athlete
          })
        }, index);
      })
    }), jsx("div", {
      class: "draft-roles",
      children: [jsx(InputGlyph, {
        a: "alt",
        dev: activeDevice
      }), positionChoices.map(item => jsx("button", {
        type: "button",
        tabIndex: -1,
        class: classNames("m-tab", positionFilter === item.v && "on"),
        onClick: () => {
          app.audio.ui("toggle");
          setPositionFilter(item.v);
        },
        children: item.label
      }, item.label))]
    }), jsx(RosterWall, {
      class: classNames("draft-wall", !activeDrafter && "waiting"),
      crews: app.crews,
      customs: app.profile.customs,
      ghost: computerPreviewId,
      taken: value => pickedBy(draft, value),
      dark: value => positionFilter !== null && value.pos !== positionFilter,
      onPick: pickAthlete
    }), jsx("div", {
      class: "draft-deals",
      children: [jsx(MenuButton, {
        id: "crew",
        snd: "none",
        off: !canPickWholeCrew,
        onClick: pickWholeCrew,
        children: [jsx(InputGlyph, {
          a: "alt2",
          dev: activeDevice
        }), focusedCrew && !focusedAthleteId?.startsWith("custom-") ? `All ${focusedCrew.name}` : "Whole crew"]
      }), jsx(MenuButton, {
        id: "random",
        snd: "none",
        onClick: fillRemainingSpots,
        children: [jsx(InputGlyph, {
          a: "info",
          dev: activeDevice
        }), "Surprise me"]
      }), availableLastLineups && jsx(MenuButton, {
        id: "same",
        snd: "none",
        onClick: restoreLastLineups,
        children: "Same six"
      }), !hasMultipleHumans && !draft.picks.length && !navigation.has("sides") && jsx(MenuButton, {
        id: "more",
        onClick: () => {
          menuFlow.draft = null;
          navigation.replace({
            name: "sides",
            more: true
          });
        },
        children: [jsx(MenuIcon, {
          n: "plus"
        }), "Second player"]
      })]
    }), jsx(AthleteSheet, {
      c: previewAthlete,
      class: `side-sheet ${(pickedBy(draft, previewAthlete.id) ?? nextTeam) === 0 ? "hot" : "cold"}`
    }), jsx("div", {
      class: "foot-nick",
      style: cssVariables({
        "--c": athleteAccent(app.crews, previewAthlete)
      }),
      children: [jsx(NicknameCard, {
        c: previewAthlete
      }), recentPickId === previewAthlete.id && jsx("q", {
        class: "tagline",
        children: previewAthlete.quote
      }, recentPickId)]
    })]
  }, "pick");
}

export { DraftScreen }
