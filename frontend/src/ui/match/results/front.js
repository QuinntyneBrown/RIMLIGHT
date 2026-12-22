// Result story, statistics and rematch controls. See issues 096, 120.

import { calculateBill, formatBill } from './bill.js'
import { teamOf } from '../../../catalog/rules.js'
import { hasBlade } from '../../hud/lines.js'
import { jsx } from 'preact/jsx-runtime'
import { microphoneIcon, perforatedRule } from '../../hud/commentary-banner.js'
import { announcerName } from '../../hud/scripts.js'
import { fitLabel } from '../../hud/typography.js'
import { athleteCaption } from '../../hud/teams.js'

// Bill the losing team for events across the match, counting only that team's remarks as excuses and printing the commentator's closing line.
function AnnouncerBill(props) {
  const bill = calculateBill(props.talked.total, props.talked.nights.reduce((x, y, z) => x + (teamOf(z) === props.loser ? y.said : 0), 0), props.cfg.seed, hasBlade(props.cfg.athletes));
  return jsx("div", {
    class: "rs-bill",
    children: [jsx("header", {
      children: [jsx("svg", {
        viewBox: microphoneIcon.box,
        "aria-hidden": "true",
        children: [jsx("path", {
          d: microphoneIcon.cap
        }), jsx("path", {
          class: "g",
          d: microphoneIcon.grille
        }), jsx("path", {
          class: "a",
          d: microphoneIcon.arm
        })]
      }), jsx("em", {
        class: "rl-tag",
        children: announcerName
      }), jsx("span", {
        children: ["Bill to", jsx("b", {
          style: {
            "--k": fitLabel(props.to, 101, 62, 900, 18).toFixed(1)
          },
          children: props.to
        })]
      })]
    }), jsx("ul", {
      children: bill.items.map(item => jsx("li", {
        children: [jsx("i", {
          children: item.n
        }), jsx("span", {
          children: item.what
        }), jsx("b", {
          children: formatBill(item.price)
        })]
      }, item.what))
    }), jsx("div", {
      class: "rs-due",
      children: [jsx("span", {
        children: "Due now"
      }), jsx("b", {
        children: formatBill(bill.due)
      })]
    }), jsx("p", {
      children: props.talked.word.replace("–", "–⁠")
    }), jsx("svg", {
      class: "rs-torn",
      viewBox: perforatedRule.box,
      preserveAspectRatio: "xMinYMin slice",
      "aria-hidden": "true",
      children: jsx("path", {
        d: perforatedRule.d
      })
    })]
  });
}
// Display the awards with athlete aliases and include the bill only when commentary supplies a closing line.
function FrontPage(props) {
  return jsx("div", {
    class: `rs-front${props.talked?.word ? "" : " no-bill"}`,
    children: [jsx("ol", {
      children: props.prizes.map(record => jsx("li", {
        class: record.bad ? "is-bad" : "",
        children: [jsx("h3", {
          children: record.title
        }), jsx("b", {
          children: [athleteCaption(props.cfg, record.who), props.talked?.names[record.who] && jsx("i", {
            children: ["a.k.a. ", props.talked.names[record.who]]
          })]
        }), jsx("p", {
          children: record.text
        })]
      }, record.id))
    }), props.talked?.word && jsx(AnnouncerBill, {
      cfg: props.cfg,
      talked: props.talked,
      to: props.to,
      loser: props.loser
    })]
  });
}

export { FrontPage }
