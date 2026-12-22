// Shared layout and player components. See issues 017, 102.

import { jsx } from 'preact/jsx-runtime'
import { ratingKeys } from '../../catalog/rules.js'
import { classNames, cssVariables } from './styles.js'
import { ratingNames } from './ratings.js'

function CompareRatings(props) {
  const apply = (values, second) => Math.round(values.reduce((first, second2) => first + second2.stats[second], 0) / Math.max(1, values.length));
  return jsx("div", {
    class: "tape",
    children: ratingKeys.map(item => {
      const children = apply(props.hot, item);
      const children2 = apply(props.cold, item);
      return jsx("div", {
        class: classNames("tape-row", children > children2 && "l", children2 > children && "r"),
        children: [jsx("b", {
          class: "rl-num",
          children
        }), jsx("em", {
          children: jsx("i", {
            style: cssVariables({
              "--v": children / 99
            })
          })
        }), jsx("span", {
          children: ratingNames[item]
        }), jsx("em", {
          children: jsx("i", {
            style: cssVariables({
              "--v": children2 / 99
            })
          })
        }), jsx("b", {
          class: "rl-num",
          children: children2
        })]
      }, item);
    })
  });
}

export { CompareRatings }
