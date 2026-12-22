// Locker tabs, close-up, copy and delete. See issues 102, 104.

import { MenuFocusLayer, focusHelper11, useGameApp, useGameUiContext } from '../../ui/navigation/focus.js'
import { jsx } from 'preact/jsx-runtime'
import { MenuSlab } from '../../ui/shared/slab.js'
import { classNames } from '../../ui/shared/styles.js'
import { AnimatedCount } from '../../ui/shared/counter.js'

function CareerNumbers(props) {
  const {
    nav
  } = useGameUiContext();
  const app = useGameApp();
  const records = app.profile.records;
  const value = app.profile.circuit?.beaten.length ?? 0;
  const value2 = records.games - records.wins;
  const items = [{
    n: records.games,
    text: records.games ? `games. ${records.wins} won, ${value2 ? `${value2} we do not talk about` : "none lost"}.` : "games. Go outside."
  }, {
    n: records.points,
    text: "points, counting the lucky ones."
  }, {
    n: records.dunks,
    text: "dunks. The rims remember."
  }, {
    n: records.ankles,
    text: "people sat down without wanting to."
  }, {
    n: records.lightsOut,
    text: "specials you fired."
  }, {
    n: records.bestRun,
    text: "in a row, your best run."
  }, {
    n: value,
    text: "of ten blocks lit in Afterhours."
  }];
  focusHelper11("title", {
    lit: true,
    padL: 1050
  });
  return jsx(MenuFocusLayer, {
    class: "numbers",
    onBack: () => nav.back(),
    acts: [{
      a: "back",
      label: "Menu",
      run: () => nav.back()
    }, ...props.turn],
    children: [jsx(MenuSlab, {
      side: "l",
      w: 1180
    }), props.head, jsx("ul", {
      class: classNames("numbers-list", !records.games && "none"),
      children: items.map(item => jsx("li", {
        children: [jsx("b", {
          children: jsx(AnimatedCount, {
            v: item.n,
            ms: 620
          })
        }), jsx("span", {
          children: item.text
        })]
      }, item.text))
    })]
  });
}

export { CareerNumbers }
