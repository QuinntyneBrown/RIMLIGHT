// Shared layout and player components. See issues 017, 102.

import { useGameApp } from '../navigation/focus.js'
import { jsx } from 'preact/jsx-runtime'
import { classNames, cssVariables } from './styles.js'
import { AthletePortrait } from './athletes.js'

const athleteFocusId = athleteId => `a:${athleteId}`;
const athleteIdFromFocus = id => id.startsWith("a:") ? id.slice(2) : null;
function RosterWall(props) {
  const value = useGameApp();
  const apply = record => {
    const value3 = props.taken?.(record.id) ?? null;
    const value4 = props.dark?.(record) ?? false;
    return jsx("button", {
      type: "button",
      tabIndex: -1,
      "data-f": value4 ? undefined : athleteFocusId(record.id),
      "data-snd": "none",
      "aria-disabled": value3 !== null ? "true" : undefined,
      "aria-label": record.nick,
      class: classNames("wall-cell", value4 && "dark", value3 === 0 && "gone hot", value3 === 1 && "gone cold", props.ghost === record.id && "ghost"),
      onClick: () => props.onPick(record),
      children: jsx(AthletePortrait, {
        c: record
      })
    }, record.id);
  };
  const value2 = (props.customs?.length ?? 0) + (props.extra ? 1.5 : 0);
  return jsx("div", {
    class: classNames("wall", props.class),
    style: cssVariables({
      "--rows": Math.ceil(props.crews.length / 2) + Math.ceil(value2 / 6)
    }),
    "data-scroll": true,
    "data-look": true,
    "data-wrap": "xy",
    children: [props.crews.map(entry => {
      const items = entry.members.map(item => value.roster.find(record => record.id === item)).filter(item => item !== undefined);
      return jsx("section", {
        class: classNames("wall-crew", items.every(item => props.dark?.(item)) && "dark"),
        style: cssVariables({
          "--c": entry.colors.primary,
          "--c2": entry.colors.dark
        }),
        children: [jsx("b", {
          class: "wall-name",
          children: entry.name
        }), jsx("div", {
          class: "wall-row",
          children: items.map(apply)
        })]
      }, entry.id);
    }), !!(props.customs?.length || props.extra) && jsx("section", {
      class: "wall-crew own",
      style: cssVariables({
        "--c": "var(--chalk-2)",
        "--c2": "#2a2636"
      }),
      children: [jsx("b", {
        class: "wall-name",
        children: "Yours"
      }), jsx("div", {
        class: "wall-row",
        children: [props.customs?.map(apply), props.extra]
      })]
    })]
  });
}
function adjacentCrewMember(crews2, athlete, direction, available) {
  const index = crews2.findIndex(record => record.id === athlete?.crew);
  for (let index2 = 1; index2 <= crews2.length; index2++) {
    const value = crews2[(index + direction * index2 + crews2.length * 2) % crews2.length].members.find(available);
    if (value) {
      return value;
    }
  }
  return null;
}

export { RosterWall, adjacentCrewMember, athleteFocusId, athleteIdFromFocus }
