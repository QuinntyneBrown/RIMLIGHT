// Locker tabs, close-up, copy and delete. See issues 102, 104.

import { MenuFocusLayer, useGameApp, useGameUiContext, useMenuStage } from '../../ui/navigation/focus.js'
import { useState } from 'preact/hooks'
import { lockerSelection } from './selection.js'
import { cycleSelection } from '../../ui/shared/tabs.js'
import { jsx } from 'preact/jsx-runtime'
import { cssVariables } from '../../ui/shared/styles.js'
import { WordMenu } from '../../ui/shared/words.js'
import { CourtPreviewImage } from '../../ui/shared/court-preview.js'

// Show the crew's court and slogan, put the second member at the center of the podium and open the first member in People for Meet them.
function CrewsTab(props) {
  const {
    nav
  } = useGameUiContext();
  const app = useGameApp();
  const [selectedCrewId, setSelectedCrewId] = useState(() => app.crews.some(record => record.id === lockerSelection.crew) ? lockerSelection.crew : app.crews[0].id);
  const selectedCrew = app.crews.find(record => record.id === selectedCrewId);
  const homeCourt = app.courts.find(record => record.id === selectedCrew.court);
  const members = selectedCrew.members.map(item => app.character(item));
  const adjacentCrewMembers = [1, -1].flatMap(value => cycleSelection(app.crews, selectedCrew, value).members).map(item => app.character(item));
  useMenuStage("podium", {
    winners: [members[1], members[0], members[2]],
    clip: "idle_cool",
    soon: adjacentCrewMembers,
    padL: 620,
    padR: 440
  });
  return jsx(MenuFocusLayer, {
    class: "crews",
    initial: selectedCrewId,
    onBack: () => nav.back(),
    style: cssVariables({
      "--edge": selectedCrew.colors.primary
    }),
    onFocus: crew => {
      if (app.crews.some(record => record.id === crew)) {
        lockerSelection.crew = crew;
        setSelectedCrewId(crew);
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
      at: selectedCrewId,
      items: app.crews.map(record => ({
        id: record.id,
        word: record.name
      })),
      onPick: value => props.onPeople(app.crews.find(record => record.id === value).members[0])
    }), jsx("div", {
      class: "crews-court",
      children: [jsx(CourtPreviewImage, {
        c: homeCourt
      }), jsx("b", {
        children: homeCourt.name
      })]
    }, selectedCrewId), jsx("div", {
      class: "crews-foot",
      style: cssVariables({
        "--c": selectedCrew.colors.primary
      }),
      children: [jsx("q", {
        children: selectedCrew.tagline
      }), jsx("ul", {
        children: members.map(entry => jsx("li", {
          children: [jsx("b", {
            children: entry.nick
          }), entry.name]
        }, entry.id))
      })]
    }, `f${selectedCrewId}`)]
  });
}

export { CrewsTab }
