// Locker tabs, close-up, copy and delete. See issues 102, 104.

import { MenuFocusLayer, useGameApp, useGameUiContext, useMenuStage } from '../../ui/navigation/focus.js'
import { useState } from 'preact/hooks'
import { lockerSelection } from './selection.js'
import { cycleSelection } from '../../ui/shared/tabs.js'
import { jsx } from 'preact/jsx-runtime'
import { cssVariables } from '../../ui/shared/styles.js'
import { WordMenu } from '../../ui/shared/words.js'
import { CourtPreviewImage } from '../../ui/shared/court-preview.js'

function CrewsTab(props) {
  const {
    nav
  } = useGameUiContext();
  const app = useGameApp();
  const [value, setValue] = useState(() => app.crews.some(record => record.id === lockerSelection.crew) ? lockerSelection.crew : app.crews[0].id);
  const value2 = app.crews.find(record => record.id === value);
  const entry = app.courts.find(record => record.id === value2.court);
  const items = value2.members.map(item => app.character(item));
  const soon = [1, -1].flatMap(value3 => cycleSelection(app.crews, value2, value3).members).map(item => app.character(item));
  useMenuStage("podium", {
    winners: [items[1], items[0], items[2]],
    clip: "idle_cool",
    soon,
    padL: 620,
    padR: 440
  });
  return jsx(MenuFocusLayer, {
    class: "crews",
    initial: value,
    onBack: () => nav.back(),
    style: cssVariables({
      "--edge": value2.colors.primary
    }),
    onFocus: crew => {
      if (app.crews.some(record => record.id === crew)) {
        lockerSelection.crew = crew;
        setValue(crew);
      }
    },
    acts: [{
      a: "back",
      label: "Menu",
      run: () => nav.back()
    }, ...props.turn, {
      a: "confirm",
      label: "Meet them"
    }],
    children: [jsx("div", {
      class: "crews-shade"
    }), props.head, jsx(WordMenu, {
      class: "crews-list",
      look: true,
      size: 86,
      floor: .5,
      at: value,
      items: app.crews.map(record => ({
        id: record.id,
        word: record.name
      })),
      onPick: value3 => props.onPeople(app.crews.find(record => record.id === value3).members[0])
    }), jsx("div", {
      class: "crews-court",
      children: [jsx(CourtPreviewImage, {
        c: entry
      }), jsx("b", {
        children: entry.name
      })]
    }, value), jsx("div", {
      class: "crews-foot",
      style: cssVariables({
        "--c": value2.colors.primary
      }),
      children: [jsx("q", {
        children: value2.tagline
      }), jsx("ul", {
        children: items.map(entry2 => jsx("li", {
          children: [jsx("b", {
            children: entry2.nick
          }), entry2.name]
        }, entry2.id))
      })]
    }, `f${value}`)]
  });
}

export { CrewsTab }
