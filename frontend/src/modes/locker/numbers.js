// Locker tabs, close-up, copy and delete. See issues 102, 104.

import { MenuFocusLayer, useGameApp, useGameUiContext, useMenuStage } from '../../ui/navigation/focus.js'
import { jsx } from 'preact/jsx-runtime'
import { MenuSlab } from '../../ui/shared/slab.js'
import { classNames } from '../../ui/shared/styles.js'
import { AnimatedCount } from '../../ui/shared/counter.js'

// Read career totals without awarding credit, count games minus wins as losses and display zero blocks lit when there is no Afterhours run.
function CareerNumbers(props) {
  const {
    nav
  } = useGameUiContext();
  const app = useGameApp();
  const records = app.profile.records;
  const blocksLit = app.profile.circuit?.beaten.length ?? 0;
  const losses = records.games - records.wins;
  const numberRows = [{
    n: records.games,
    text: records.games ? `games. ${records.wins} won, ${losses ? `${losses} we do not talk about` : "none lost"}.` : "games. Go outside."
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
    n: blocksLit,
    text: "of ten blocks lit in Afterhours."
  }];
  useMenuStage("title", {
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
      children: numberRows.map(item => jsx("li", {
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
