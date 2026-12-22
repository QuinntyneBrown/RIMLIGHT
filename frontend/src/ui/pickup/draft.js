// Draft order, duplicate guards, auto-fill and team comparison. See issues 099.

import { ratingKeys } from '../../catalog/rules.js'
import { MenuFocusLayer, focusHelper12, menuFocus, useGameApp, useGameUiContext } from '../navigation/focus.js'
import { teamLabels } from '../../presentation/teams.js'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import { MenuSlab, sharedHelper1, sharedHelper2, sharedHelper3, sharedHelper6, sharedHelper7, sharedHelper8, sharedHelper9 } from '../shared.js'
import { AthletePortrait, pauseHelper1, pauseHelper2, pauseHelper3, pauseHelper5, pauseHelper8, pauseHelper9 } from '../pause.js'
import { jsx } from 'preact/jsx-runtime'
import { FittedMenuText } from '../loading.js'
import { iconsHelper1 } from '../icons.js'
import { matchupHelper3 } from './matchup.js'

const draftHelper1 = value => {
  const value2 = 1 - value;
  return [value, value2, value2, value, value, value2];
};
const draftHelper2 = (first, second) => first.picks.filter(item => item.team === second).map(record => record.id);
function draftHelper3(value) {
  const items = [draftHelper2(value, 0).length, draftHelper2(value, 1).length];
  if (items[0] + items[1] >= 6) {
    return null;
  }
  if (items[0] >= 3) {
    return 1;
  }
  if (items[1] >= 3) {
    return 0;
  }
  return draftHelper1(value.first)[items[0] + items[1]];
}
function draftHelper4(first, second) {
  const value = draftHelper3(first);
  if (value === null) {
    return null;
  }
  const values = second.filter(item => item.team === value);
  if (values.length) {
    return values[draftHelper2(first, value).length % values.length];
  }
  return null;
}
const draftHelper5 = (first, second) => first.picks.find(record => record.id === second)?.team ?? null;
function draftHelper6(x, y, z) {
  const items = x.picks.filter(item2 => item2.team === y);
  const items2 = [];
  for (const item of z.filter(item2 => item2.team === y)) {
    const index = items.findIndex(item2 => item2.by === item.device);
    if (index >= 0) {
      items2.push(items.splice(index, 1)[0].id);
    }
  }
  return [...items2, ...items.map(record => record.id)];
}
function draftHelper7(value) {
  const values = ratingKeys.map(item => value.stats[item]).sort((left, right) => right - left);
  return values.slice(0, 5).reduce((first, second) => first + second, 0) / 5 + values.slice(5).reduce((first, second) => first + second, 0) / 25;
}
function draftHelper8(items, items2, callback = Math.random) {
  const apply = value => items2.some(item => item.pos === value);
  const apply2 = value => Math.max(0, ...items2.map(item => item.stats[value]));
  const apply3 = value => draftHelper7(value) + (value.pos !== "BIG" ? 0 : apply("BIG") ? -7 : 7) + Math.max(0, value.stats.handle - apply2("handle")) * .16 + Math.max(0, value.stats.deep - apply2("deep")) * .12 + Math.max(0, value.stats.glass - apply2("glass")) * .08 + Math.max(0, value.stats.swat - apply2("swat")) * .06 + (items2.some(item => item.crew === value.crew) ? 3 : 0) + callback() * 11;
  return items.map(item => [item, apply3(item)]).sort((left, right) => right[1] - left[1])[0][0];
}
function draftHelper9(first, second = []) {
  const values = [...second];
  for (; values.length < 3;) {
    values.push(draftHelper8(first.filter(item => !values.includes(item)), values));
  }
  return values;
}
const draftTable1 = [{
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
const draftLimit1 = 1500;
const draftLimit2 = 3;
function draftHelper10() {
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
  const apply2 = value11 => items2.filter(record2 => draftHelper5(value11, record2.id) === null);
  const team = draftHelper3(value3);
  const entry = draftHelper4(value3, items);
  const matches2 = team === null;
  const apply3 = value11 => `P${items.findIndex(item => item.device === value11) + 1}`;
  const [value6, setValue5] = useState(() => Object.fromEntries((matches ? items.map(item => apply3(item.device)) : ["0"]).map((item, index) => [item, app.roster[draftLimit2 + index * 3].id])));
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
    setTimeout(() => setValue4(value12 => value12 === value11 ? null : value12), draftLimit1);
  };
  const apply7 = () => {
    const value11 = draftHelper4(ref.current, items);
    const value12 = items.some(item => item.device === menuFocus.source);
    return !!value11 && (!matches || !value12 || value11.device === menuFocus.source);
  };
  const onPick = record2 => {
    const current = ref.current;
    const value11 = draftHelper4(current, items);
    if (!value11 || !apply7() || draftHelper5(current, record2.id) !== null) {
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
    const record2 = draftHelper8(apply2(current).filter(record3 => !record3.id.startsWith("custom-")), draftHelper2(current, team).map(item => apply(item)));
    const value11 = current.picks.at(-1)?.by ? draftLimit1 : 300;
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
    const record2 = apply(sharedHelper2(ref4.current(value11) ?? "") ?? undefined);
    const apply14 = value13 => draftHelper5(value3, value13) === null && (!value4 || apply(value13).pos === value4);
    if (!record2 || draftHelper5(value3, record2.id) === null) {
      return;
    }
    const value12 = pauseHelper8(app.crews, record2)?.members.find(apply14) ?? sharedHelper9(app.crews, record2, 1, apply14);
    if (value12) {
      ref3.current = true;
      ref4.focus(sharedHelper1(value12), value11);
      ref3.current = false;
    }
  }, [value3]);
  const apply8 = (first, team2) => {
    const values = app.crews.filter(item => item.members.every(item2 => draftHelper5(first, item2) === null));
    if (!draftHelper2(first, team2).length && values.length) {
      return values[Math.floor(Math.random() * values.length)].members.map(id => ({
        id,
        team: team2,
        by: null
      }));
    }
    const values2 = draftHelper2(first, team2).map(item => apply(item));
    return draftHelper9(apply2(first).filter(record2 => !record2.id.startsWith("custom-")), values2).slice(values2.length).map(record2 => ({
      id: record2.id,
      team: team2,
      by: null
    }));
  };
  const apply9 = callback => {
    const value11 = draftHelper4(ref.current, items);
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
  const entry2 = pauseHelper8(app.crews, apply(value8));
  const value9 = !!entry2 && !value8?.startsWith("custom-") && entry !== null && draftHelper2(value3, entry.team).length === 0 && entry2.members.every(item => draftHelper5(value3, item) === null);
  const apply10 = () => apply9((first, team2) => value9 ? entry2.members.map(id => ({
    id,
    team: team2,
    by: null
  })) : null);
  const apply11 = () => apply9((first, team2) => {
    const values = draftHelper2(first, team2).map(item => apply(item));
    return draftHelper9(apply2(first), values).slice(values.length).map(record2 => ({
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
    flow.teams = [draftHelper6(ref.current, 0, items), draftHelper6(ref.current, 1, items)];
    nav.go({
      name: "courts"
    });
  };
  const apply13 = value11 => {
    const value12 = matches ? apply3(menuFocus.source) : "0";
    const ref4 = ref2.current;
    const value13 = sharedHelper9(app.crews, apply(sharedHelper2(ref4?.current(value12) ?? "") ?? undefined), value11, value14 => {
      const value15 = apply(value14);
      return (!value4 || value15.pos === value4) && draftHelper5(ref.current, value14) === null;
    });
    if (ref4 && value13 && ref4.focus(sharedHelper1(value13), value12)) {
      app.audio.ui("move");
    }
  };
  const run = () => {
    app.audio.ui("toggle");
    setValue2(value11 => draftTable1[(draftTable1.findIndex(item => item.v === value11) + 1) % draftTable1.length].v);
  };
  const items3 = value3.picks.map(record2 => apply(record2.id)).filter(item => !!item);
  focusHelper12("select", matches2 ? {
    focus: null,
    hot: draftHelper2(value3, 0).map(item => apply(item) ?? null),
    cold: draftHelper2(value3, 1).map(item => apply(item) ?? null),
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
    return jsx(draftHelper12, {
      hot: draftHelper2(value3, 0).map(item => apply(item)),
      cold: draftHelper2(value3, 1).map(item => apply(item)),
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
  const items4 = draftHelper1(value3.first);
  const text = entry ? matches ? `${entry.name} picks` : "Your pick" : `${value[team ?? 0]} picks`;
  return jsx(MenuFocusLayer, {
    class: "draft",
    data: matches ? Object.fromEntries(items.map((item, index) => [`p${index + 1}`, item.team])) : undefined,
    style: pauseHelper2({
      "--edge": team === 0 ? "var(--hot)" : "var(--cold)",
      "--ghost": team === 0 ? "var(--hot)" : "var(--cold)"
    }),
    acts,
    onBack: apply12,
    cursor: matches ? value11 => items.some(item => item.device === value11) ? apply3(value11) : null : undefined,
    handle: current => {
      ref2.current = current;
      for (const value11 in value6) {
        current.focus(sharedHelper1(value6[value11]), value11);
      }
    },
    onFocus: (x, y, z) => {
      const value11 = sharedHelper2(x);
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
        const record2 = draftHelper11(value3, index);
        const value11 = apply(record2?.id);
        return jsx("li", {
          class: pauseHelper1(item === 0 ? "hot" : "cold", !value11 && index === value3.picks.length && "now"),
          children: value11 && jsx(AthletePortrait, {
            c: value11
          })
        }, index);
      })
    }), jsx("div", {
      class: "draft-roles",
      children: [jsx(pauseHelper3, {
        a: "alt",
        dev
      }), draftTable1.map(item => jsx("button", {
        type: "button",
        tabIndex: -1,
        class: pauseHelper1("m-tab", value4 === item.v && "on"),
        onClick: () => {
          app.audio.ui("toggle");
          setValue2(item.v);
        },
        children: item.label
      }, item.label))]
    }), jsx(sharedHelper3, {
      class: pauseHelper1("draft-wall", !entry && "waiting"),
      crews: app.crews,
      customs: app.profile.customs,
      ghost,
      taken: value11 => draftHelper5(value3, value11),
      dark: value11 => value4 !== null && value11.pos !== value4,
      onPick
    }), jsx("div", {
      class: "draft-deals",
      children: [jsx(pauseHelper5, {
        id: "crew",
        snd: "none",
        off: !value9,
        onClick: apply10,
        children: [jsx(pauseHelper3, {
          a: "alt2",
          dev
        }), entry2 && !value8?.startsWith("custom-") ? `All ${entry2.name}` : "Whole crew"]
      }), jsx(pauseHelper5, {
        id: "random",
        snd: "none",
        onClick: apply11,
        children: [jsx(pauseHelper3, {
          a: "info",
          dev
        }), "Surprise me"]
      }), value10 && jsx(pauseHelper5, {
        id: "same",
        snd: "none",
        onClick,
        children: "Same six"
      }), !matches && !value3.picks.length && !nav.has("sides") && jsx(pauseHelper5, {
        id: "more",
        onClick: () => {
          flow.draft = null;
          nav.replace({
            name: "sides",
            more: true
          });
        },
        children: [jsx(iconsHelper1, {
          n: "plus"
        }), "Second player"]
      })]
    }), jsx(sharedHelper6, {
      c: record,
      class: `side-sheet ${(draftHelper5(value3, record.id) ?? team) === 0 ? "hot" : "cold"}`
    }), jsx("div", {
      class: "foot-nick",
      style: pauseHelper2({
        "--c": pauseHelper9(app.crews, record)
      }),
      children: [jsx(sharedHelper7, {
        c: record
      }), value5 === record.id && jsx("q", {
        class: "tagline",
        children: record.quote
      }, value5)]
    })]
  }, "pick");
}
function draftHelper11(first, second) {
  const values = draftHelper1(first.first);
  const length = values.slice(0, second).filter(item => item === values[second]).length;
  return first.picks.filter(item => item.team === values[second])[length];
}
function draftHelper12(value) {
  const {
    crews: crews2,
    profile
  } = useGameApp();
  const value2 = teamLabels(profile.settings.colorblind);
  const apply = (items, second) => {
    const value3 = items.every(record => record.crew === items[0].crew && !record.id.startsWith("custom-")) ? pauseHelper8(crews2, items[0])?.name : undefined;
    return jsx("div", {
      class: `set-names ${second}`,
      children: [jsx("p", {
        children: value3 ?? value2[second === "hot" ? 0 : 1]
      }), jsx("ul", {
        children: items.map(record => jsx("li", {
          children: record.nick
        }, record.id))
      })]
    });
  };
  return jsx(MenuFocusLayer, {
    class: "set",
    initial: "go",
    onBack: value.onUndo,
    acts: [{
      a: "back",
      label: "Take it back",
      run: value.onUndo
    }, {
      a: "confirm",
      label: "Select"
    }],
    children: [apply(value.hot, "hot"), apply(value.cold, "cold"), jsx(sharedHelper8, {
      hot: value.hot,
      cold: value.cold
    }), jsx(matchupHelper3, {
      hot: value.hot,
      cold: value.cold
    }), jsx("div", {
      class: "set-go",
      children: [jsx(pauseHelper5, {
        id: "again",
        onClick: value.onReset,
        children: "Pick again"
      }), jsx(pauseHelper5, {
        id: "go",
        class: "m-cta",
        onClick: value.onGo,
        children: "Pick a court"
      })]
    })]
  }, "set");
}
const draftLimit3 = 3;
// Retain the court images requested on the first side selection mount so later visits skip that preload.
const preloadedCourtImages = [];

export { draftHelper10, draftLimit2, draftLimit3, preloadedCourtImages }
