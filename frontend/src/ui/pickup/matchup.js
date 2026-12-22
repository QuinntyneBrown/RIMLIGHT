// Pregame exchange and comparison text. See issues 093.

import { commentaryHelper11, commentaryHelper12, commentaryHelper13, commentaryHelper15, commentaryHelper16 } from '../hud/commentary.js'
import { useEffect, useMemo, useState } from 'preact/hooks'
import { jsx } from 'preact/jsx-runtime'
import { pauseHelper1, pauseHelper2 } from '../pause.js'
import { useGameApp } from '../navigation/focus.js'
import { calloutsHelper6 } from '../hud/callouts.js'

const matchupLimit1 = 3;
const matchupLimit2 = 550;
const matchupLimit3 = 3400;
function matchupHelper1(x, y, z) {
  const group = commentaryHelper12();
  const items = [];
  let items2 = [...x];
  let items3 = [...y];
  for (let index = 0; index < matchupLimit1; index++) {
    const value = commentaryHelper11(items2, items3, Math.random() * 4294967296 >>> 0, group, z);
    if (!value) {
      break;
    }
    items.push(value);
    for (const item of value.ids) {
      group.add(item);
    }
    items2 = items2.filter(item2 => item2 !== value.a && item2 !== value.b);
    items3 = items3.filter(item2 => item2 !== value.a && item2 !== value.b);
  }
  return items;
}
function matchupHelper2(value) {
  const {
    size,
    rows
  } = useMemo(() => commentaryHelper16(value.text), [value.text]);
  return jsx("div", {
    class: pauseHelper1("tt-free", "beef-said", value.cold && "is-cold", value.late && "is-late"),
    children: jsx("div", {
      class: "tt-in",
      style: pauseHelper2({
        "--fs": String(size)
      }),
      children: [jsx("div", {
        class: "tt-name",
        children: value.nick.toUpperCase()
      }), jsx("div", {
        class: "tt-text rl-tag",
        children: rows.map(children => jsx("span", {
          children
        }, children))
      }), jsx("i", {
        class: "tt-tail"
      })]
    })
  });
}
function matchupHelper3(value) {
  const app = useGameApp();
  const values = useMemo(() => app.profile.settings.trash === "off" ? [] : matchupHelper1(value.hot.map(record => record.id), value.cold.map(record => record.id), calloutsHelper6([...value.hot, ...value.cold])), []);
  const [value2, setValue] = useState({
    n: 0,
    up: 0
  });
  const value3 = values[value2.n];
  useEffect(() => {
    if (!value3) {
      return;
    }
    const value4 = value2.up === 0 ? {
      n: value2.n,
      up: 1
    } : value2.up === 1 ? {
      n: value2.n,
      up: 2
    } : value2.n + 1 < values.length ? {
      n: value2.n + 1,
      up: 1
    } : null;
    if (value2.up === 1) {
      commentaryHelper13(new Set(value3.ids));
    }
    if (!value4) {
      return;
    }
    const value5 = setTimeout(() => {
      app.audio.ui("move");
      setValue(value4);
    }, value2.up === 0 ? matchupLimit2 : value2.up === 1 ? commentaryHelper15(value3.lines[0]) * 1e3 + 250 : matchupLimit3);
    return () => clearTimeout(value5);
  }, [value2]);
  if (!value3) {
    return null;
  }
  const items = [value3.a, value3.b].map(item => ({
    c: [...value.hot, ...value.cold].find(record => record.id === item),
    cold: value.cold.some(record => record.id === item)
  }));
  return jsx("div", {
    class: "beef",
    children: [items.map((item, index) => index < value2.up && jsx(matchupHelper2, {
      nick: item.c.nick,
      text: value3.lines[index],
      cold: item.cold,
      late: index === 1
    }, `${value2.n}${index}`)), value3.about && value2.up === 2 && jsx("p", {
      class: "beef-about",
      children: [jsx("b", {
        class: "rl-tag",
        children: "The beef:"
      }), value3.about]
    }, value2.n)]
  });
}

export { matchupHelper3 }
