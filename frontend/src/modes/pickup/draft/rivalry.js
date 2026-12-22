// Pregame exchange and comparison text. See issues 093.

import { chooseDuel, readRecentLines, rememberLines } from '../../../ui/hud/history.js'
import { useEffect, useMemo, useState } from 'preact/hooks'
import { layoutSpeech, readSeconds } from '../../../ui/hud/speech.js'
import { jsx } from 'preact/jsx-runtime'
import { classNames, cssVariables } from '../../../ui/shared/styles.js'
import { useGameApp } from '../../../ui/navigation/focus.js'
import { hasBlade } from '../../../ui/hud/lines.js'

const maxPregameDuels = 3;
const openingDuelDelayMs = 550;
const duelIntervalMs = 3400;
function choosePregameDuels(home, away, hasProsthesis) {
  const group = readRecentLines();
  const items = [];
  let items2 = [...home];
  let items3 = [...away];
  for (let index = 0; index < maxPregameDuels; index++) {
    const value = chooseDuel(items2, items3, Math.random() * 4294967296 >>> 0, group, hasProsthesis);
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
function PregameBubble(props) {
  const {
    size,
    rows
  } = useMemo(() => layoutSpeech(props.text), [props.text]);
  return jsx("div", {
    class: classNames("tt-free", "beef-said", props.cold && "is-cold", props.late && "is-late"),
    children: jsx("div", {
      class: "tt-in",
      style: cssVariables({
        "--fs": String(size)
      }),
      children: [jsx("div", {
        class: "tt-name",
        children: props.nick.toUpperCase()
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
function PregameRivalries(props) {
  const app = useGameApp();
  const values = useMemo(() => app.profile.settings.trash === "off" ? [] : choosePregameDuels(props.hot.map(record => record.id), props.cold.map(record => record.id), hasBlade([...props.hot, ...props.cold])), []);
  const [value, setValue] = useState({
    n: 0,
    up: 0
  });
  const value2 = values[value.n];
  useEffect(() => {
    if (!value2) {
      return;
    }
    const value3 = value.up === 0 ? {
      n: value.n,
      up: 1
    } : value.up === 1 ? {
      n: value.n,
      up: 2
    } : value.n + 1 < values.length ? {
      n: value.n + 1,
      up: 1
    } : null;
    if (value.up === 1) {
      rememberLines(new Set(value2.ids));
    }
    if (!value3) {
      return;
    }
    const value4 = setTimeout(() => {
      app.audio.ui("move");
      setValue(value3);
    }, value.up === 0 ? openingDuelDelayMs : value.up === 1 ? readSeconds(value2.lines[0]) * 1e3 + 250 : duelIntervalMs);
    return () => clearTimeout(value4);
  }, [value]);
  if (!value2) {
    return null;
  }
  const items = [value2.a, value2.b].map(item => ({
    c: [...props.hot, ...props.cold].find(record => record.id === item),
    cold: props.cold.some(record => record.id === item)
  }));
  return jsx("div", {
    class: "beef",
    children: [items.map((item, index) => index < value.up && jsx(PregameBubble, {
      nick: item.c.nick,
      text: value2.lines[index],
      cold: item.cold,
      late: index === 1
    }, `${value.n}${index}`)), value2.about && value.up === 2 && jsx("p", {
      class: "beef-about",
      children: [jsx("b", {
        class: "rl-tag",
        children: "The beef:"
      }), value2.about]
    }, value.n)]
  });
}

export { PregameRivalries }
