// Shared layout and player components. See issues 017, 102.

import { useGameApp } from '../navigation/focus.js'
import { jsx } from 'preact/jsx-runtime'
import { classNames, cssVariables } from './styles.js'
import { AthletePortrait } from './athletes.js'

const athleteFocusId = athleteId => `a:${athleteId}`;
const athleteIdFromFocus = id => id.startsWith("a:") ? id.slice(2) : null;
// Group portraits in crew membership order, then size the optional Yours section in rows of six with one and a half slots for the extra tile.
function RosterWall(props) {
  const app = useGameApp();
  const renderAthleteButton = record => {
    const value = props.taken?.(record.id) ?? null;
    const value2 = props.dark?.(record) ?? false;
    return jsx("button", {
      type: "button",
      tabIndex: -1,
      "data-f": value2 ? undefined : athleteFocusId(record.id),
      "data-snd": "none",
      "aria-disabled": value !== null ? "true" : undefined,
      "aria-label": record.nick,
      class: classNames("wall-cell", value2 && "dark", value === 0 && "gone hot", value === 1 && "gone cold", props.ghost === record.id && "ghost"),
      onClick: () => props.onPick(record),
      children: jsx(AthletePortrait, {
        c: record
      })
    }, record.id);
  };
  const customSectionSlots = (props.customs?.length ?? 0) + (props.extra ? 1.5 : 0);
  return jsx("div", {
    class: classNames("wall", props.class),
    style: cssVariables({
      "--rows": Math.ceil(props.crews.length / 2) + Math.ceil(customSectionSlots / 6)
    }),
    "data-scroll": true,
    "data-look": true,
    "data-wrap": "xy",
    children: [props.crews.map(entry => {
      const items = entry.members.map(item => app.roster.find(record => record.id === item)).filter(item => item !== undefined);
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
          children: items.map(renderAthleteButton)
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
        children: [props.customs?.map(renderAthleteButton), props.extra]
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
