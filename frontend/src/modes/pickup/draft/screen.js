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
const pickRevealMs = 1500;
function DraftScreen() {
  const {
    nav,
    flow
  } = useGameUiContext();
  const app = useGameApp();
  const items = flow.humans;
  const matches = items.length > 1;
  const value = teamLabels(app.profile.settings.colorblind);
  const value2 = useMemo(() => [0, 1].map(item => items.filter(item2 => item2.team === item)), []);
  const [value3, setValue] = useState(() => flow.draft ?? {
    first: value2[0].length && value2[1].length ? Math.random() < .5 ? 0 : 1 : value2[0].length ? 0 : 1,
    picks: []
  });
  const ref = useRef(value3);
  ref.current = value3;
  const [value4, setValue2] = useState(null);
  const [ghost, setValue3] = useState(null);
  const [value5, setValue4] = useState(null);
  const ref2 = useRef(null);
  const ref3 = useRef(false);
  const items2 = useMemo(() => [...app.roster, ...app.profile.customs], [app.profile.customs]);
  const apply = value11 => items2.find(record2 => record2.id === value11);
  const apply2 = value11 => items2.filter(record2 => pickedBy(value11, record2.id) === null);
  const team = nextDraftTeam(value3);
  const entry = nextDrafter(value3, items);
  const matches2 = team === null;
  const apply3 = value11 => `P${items.findIndex(item => item.device === value11) + 1}`;
  const [value6, setValue5] = useState(() => Object.fromEntries((matches ? items.map(item => apply3(item.device)) : ["0"]).map((item, index) => [item, app.roster[featuredRosterIndex + index * 3].id])));
  const value7 = matches ? entry ? apply3(entry.device) : "P1" : "0";
  const apply4 = value11 => {
    ref.current = value11;
    flow.draft = value11;
    setValue(value11);
  };
  const apply5 = (...value11) => apply4({
    ...ref.current,
    picks: [...ref.current.picks, ...value11]
  });
  const apply6 = value11 => {
    setValue4(value11);
    setTimeout(() => setValue4(value12 => value12 === value11 ? null : value12), pickRevealMs);
  };
  const apply7 = () => {
    const value11 = nextDrafter(ref.current, items);
    const value12 = items.some(item => item.device === menuFocus.source);
    return !!value11 && (!matches || !value12 || value11.device === menuFocus.source);
  };
  const onPick = record2 => {
    const current = ref.current;
    const value11 = nextDrafter(current, items);
    if (!value11 || !apply7() || pickedBy(current, record2.id) !== null) {
      app.audio.ui("error");
      return;
    }
    app.audio.ui("pick");
    apply5({
      id: record2.id,
      team: value11.team,
      by: value11.device
    });
    apply6(record2.id);
  };
  useEffect(() => {
    if (team === null || entry) {
      return;
    }
    const current = ref.current;
    const record2 = pickComputerAthlete(apply2(current).filter(record3 => !record3.id.startsWith("custom-")), picksForTeam(current, team).map(item => apply(item)));
    const value11 = current.picks.at(-1)?.by ? pickRevealMs : 300;
    const value12 = setTimeout(() => {
      setValue3(record2.id);
      app.audio.ui("move");
    }, value11);
    const value13 = setTimeout(() => {
      app.audio.ui("lock");
      apply5({
        id: record2.id,
        team,
        by: null
      });
      setValue3(null);
    }, value11 + 480 + Math.random() * 320);
    return () => {
      clearTimeout(value12);
      clearTimeout(value13);
      setValue3(null);
    };
  }, [value3]);
  useLayoutEffect(() => {
    const ref4 = ref2.current;
    if (!entry || !ref4) {
      return;
    }
    const value11 = matches ? apply3(entry.device) : "0";
    const record2 = apply(athleteIdFromFocus(ref4.current(value11) ?? "") ?? undefined);
    const apply14 = value13 => pickedBy(value3, value13) === null && (!value4 || apply(value13).pos === value4);
    if (!record2 || pickedBy(value3, record2.id) === null) {
      return;
    }
    const value12 = crewForAthlete(app.crews, record2)?.members.find(apply14) ?? adjacentCrewMember(app.crews, record2, 1, apply14);
    if (value12) {
      ref3.current = true;
      ref4.focus(athleteFocusId(value12), value11);
      ref3.current = false;
    }
  }, [value3]);
  const apply8 = (first, team2) => {
    const values = app.crews.filter(item => item.members.every(item2 => pickedBy(first, item2) === null));
    if (!picksForTeam(first, team2).length && values.length) {
      return values[Math.floor(Math.random() * values.length)].members.map(id => ({
        id,
        team: team2,
        by: null
      }));
    }
    const values2 = picksForTeam(first, team2).map(item => apply(item));
    return fillComputerTeam(apply2(first).filter(record2 => !record2.id.startsWith("custom-")), values2).slice(values2.length).map(record2 => ({
      id: record2.id,
      team: team2,
      by: null
    }));
  };
  const apply9 = callback => {
    const value11 = nextDrafter(ref.current, items);
    if (!value11 || !apply7()) {
      app.audio.ui("error");
      return;
    }
    const value12 = callback(ref.current, value11.team);
    if (!value12) {
      app.audio.ui("error");
      return;
    }
    app.audio.ui("pick");
    let options2 = {
      ...ref.current,
      picks: [...ref.current.picks, ...value12]
    };
    const value13 = 1 - value11.team;
    if (!value2[value13].length) {
      options2 = {
        ...options2,
        picks: [...options2.picks, ...apply8(options2, value13)]
      };
    }
    apply4(options2);
  };
  const value8 = value6[value7];
  const record = apply(ghost ?? undefined) ?? apply(value5 ?? undefined) ?? apply(value8) ?? items2[0];
  const entry2 = crewForAthlete(app.crews, apply(value8));
  const value9 = !!entry2 && !value8?.startsWith("custom-") && entry !== null && picksForTeam(value3, entry.team).length === 0 && entry2.members.every(item => pickedBy(value3, item) === null);
  const apply10 = () => apply9((first, team2) => value9 ? entry2.members.map(id => ({
    id,
    team: team2,
    by: null
  })) : null);
  const apply11 = () => apply9((first, team2) => {
    const values = picksForTeam(first, team2).map(item => apply(item));
    return fillComputerTeam(apply2(first), values).slice(values.length).map(record2 => ({
      id: record2.id,
      team: team2,
      by: null
    }));
  });
  const value10 = flow.last && flow.last.flat().every(item => apply(item)) ? flow.last : null;
  const onClick = () => {
    if (value10) {
      app.audio.ui("pick");
      apply4({
        ...ref.current,
        picks: [0, 1].flatMap(team2 => value10[team2].map((id, index) => ({
          id,
          team: team2,
          by: value2[team2][index]?.device ?? null
        })))
      });
    }
  };
  const apply12 = () => {
    const current = ref.current;
    const value11 = current.picks.map(item => item.by !== null).lastIndexOf(true);
    if (value11 < 0) {
      if (current.picks.length) {
        apply4({
          ...current,
          picks: []
        });
        return;
      }
      flow.draft = null;
      nav.back();
      return;
    }
    apply4({
      ...current,
      picks: current.picks.slice(0, value11)
    });
  };
  const onGo = () => {
    flow.teams = [lineupForTeam(ref.current, 0, items), lineupForTeam(ref.current, 1, items)];
    nav.go({
      name: "courts"
    });
  };
  const apply13 = value11 => {
    const value12 = matches ? apply3(menuFocus.source) : "0";
    const ref4 = ref2.current;
    const value13 = adjacentCrewMember(app.crews, apply(athleteIdFromFocus(ref4?.current(value12) ?? "") ?? undefined), value11, value14 => {
      const value15 = apply(value14);
      return (!value4 || value15.pos === value4) && pickedBy(ref.current, value14) === null;
    });
    if (ref4 && value13 && ref4.focus(athleteFocusId(value13), value12)) {
      app.audio.ui("move");
    }
  };
  const run = () => {
    app.audio.ui("toggle");
    setValue2(value11 => positionChoices[(positionChoices.findIndex(item => item.v === value11) + 1) % positionChoices.length].v);
  };
  const items3 = value3.picks.map(record2 => apply(record2.id)).filter(item => !!item);
  useMenuStage("select", matches2 ? {
    focus: null,
    hot: picksForTeam(value3, 0).map(item => apply(item) ?? null),
    cold: picksForTeam(value3, 1).map(item => apply(item) ?? null),
    cast: items3,
    padL: 150,
    padR: 150
  } : {
    focus: record,
    clip: value5 === record.id ? "picked" : undefined,
    soon: items3,
    cast: items3,
    padL: 934,
    padR: 546,
    padB: 326
  });
  if (matches2) {
    return jsx(TeamComparison, {
      hot: picksForTeam(value3, 0).map(item => apply(item)),
      cold: picksForTeam(value3, 1).map(item => apply(item)),
      onGo,
      onUndo: apply12,
      onReset: () => apply4({
        first: value3.first,
        picks: []
      })
    });
  }
  const dev = matches && entry ? app.input.devices().find(record2 => record2.id === entry.device) : undefined;
  const acts = [{
    a: "back",
    label: value3.picks.length ? "Take it back" : "Back",
    run: apply12
  }, {
    a: "tabL",
    label: "",
    quiet: true,
    run: () => apply13(-1)
  }, {
    a: "tabR",
    label: "Next crew",
    run: () => apply13(1)
  }, {
    a: "alt",
    label: "",
    quiet: true,
    run
  }, {
    a: "alt2",
    label: "",
    quiet: true,
    run: apply10
  }, {
    a: "info",
    label: "",
    quiet: true,
    run: apply11
  }, {
    a: "confirm",
    label: "Pick"
  }].map(item => ({
    ...item,
    dev
  }));
  const items4 = draftOrder(value3.first);
  const text = entry ? matches ? `${entry.name} picks` : "Your pick" : `${value[team ?? 0]} picks`;
  return jsx(MenuFocusLayer, {
    class: "draft",
    data: matches ? Object.fromEntries(items.map((item, index) => [`p${index + 1}`, item.team])) : undefined,
    style: cssVariables({
      "--edge": team === 0 ? "var(--hot)" : "var(--cold)",
      "--ghost": team === 0 ? "var(--hot)" : "var(--cold)"
    }),
    acts,
    onBack: apply12,
    cursor: matches ? value11 => items.some(item => item.device === value11) ? apply3(value11) : null : undefined,
    handle: current => {
      ref2.current = current;
      for (const value11 in value6) {
        current.focus(athleteFocusId(value6[value11]), value11);
      }
    },
    onFocus: (x, y, z) => {
      const value11 = athleteIdFromFocus(x);
      if (value11) {
        setValue5(value12 => value12[z] === value11 ? value12 : {
          ...value12,
          [z]: value11
        });
        if (!ref3.current && z === value7) {
          setValue4(null);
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
        text,
        max: 98,
        width: 384
      })
    }, text), jsx("ol", {
      class: "draft-order",
      children: items4.map((item, index) => {
        const record2 = pickAtTurn(value3, index);
        const value11 = apply(record2?.id);
        return jsx("li", {
          class: classNames(item === 0 ? "hot" : "cold", !value11 && index === value3.picks.length && "now"),
          children: value11 && jsx(AthletePortrait, {
            c: value11
          })
        }, index);
      })
    }), jsx("div", {
      class: "draft-roles",
      children: [jsx(InputGlyph, {
        a: "alt",
        dev
      }), positionChoices.map(item => jsx("button", {
        type: "button",
        tabIndex: -1,
        class: classNames("m-tab", value4 === item.v && "on"),
        onClick: () => {
          app.audio.ui("toggle");
          setValue2(item.v);
        },
        children: item.label
      }, item.label))]
    }), jsx(RosterWall, {
      class: classNames("draft-wall", !entry && "waiting"),
      crews: app.crews,
      customs: app.profile.customs,
      ghost,
      taken: value11 => pickedBy(value3, value11),
      dark: value11 => value4 !== null && value11.pos !== value4,
      onPick
    }), jsx("div", {
      class: "draft-deals",
      children: [jsx(MenuButton, {
        id: "crew",
        snd: "none",
        off: !value9,
        onClick: apply10,
        children: [jsx(InputGlyph, {
          a: "alt2",
          dev
        }), entry2 && !value8?.startsWith("custom-") ? `All ${entry2.name}` : "Whole crew"]
      }), jsx(MenuButton, {
        id: "random",
        snd: "none",
        onClick: apply11,
        children: [jsx(InputGlyph, {
          a: "info",
          dev
        }), "Surprise me"]
      }), value10 && jsx(MenuButton, {
        id: "same",
        snd: "none",
        onClick,
        children: "Same six"
      }), !matches && !value3.picks.length && !nav.has("sides") && jsx(MenuButton, {
        id: "more",
        onClick: () => {
          flow.draft = null;
          nav.replace({
            name: "sides",
            more: true
          });
        },
        children: [jsx(MenuIcon, {
          n: "plus"
        }), "Second player"]
      })]
    }), jsx(AthleteSheet, {
      c: record,
      class: `side-sheet ${(pickedBy(value3, record.id) ?? team) === 0 ? "hot" : "cold"}`
    }), jsx("div", {
      class: "foot-nick",
      style: cssVariables({
        "--c": athleteAccent(app.crews, record)
      }),
      children: [jsx(NicknameCard, {
        c: record
      }), value5 === record.id && jsx("q", {
        class: "tagline",
        children: record.quote
      }, value5)]
    })]
  }, "pick");
}

export { DraftScreen }
