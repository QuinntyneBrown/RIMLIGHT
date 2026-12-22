// Loading pages and progress store. See issues 095, 091.

import { useGameApp } from '../navigation/focus.js'
import { useEffect, useState } from 'preact/hooks'
import { jsx } from 'preact/jsx-runtime'
import { classNames, cssVariables } from './styles.js'

function CourtBackdrop(props) {
  const value = useGameApp().courtImage(props.c.id);
  const [value2, setValue] = useState("");
  useEffect(() => {
    const image = new Image();
    image.onerror = () => setValue(value);
    image.src = value;
    return () => {
      image.onerror = null;
    };
  }, [value]);
  if (value2 === value) {
    return jsx(CourtPreviewImage, {
      c: props.c,
      class: "court-back"
    }, props.c.id);
  }
  return null;
}
function RandomCourtPreview() {
  return jsx("div", {
    class: "court-any",
    children: useGameApp().courts.map(record => jsx("span", {
      children: jsx(CourtPreviewImage, {
        c: record
      })
    }, record.id))
  });
}
const previewRows = [[210, 7], [330, 15], [420, 26], [486, 42], [530, 62]];
// Layer the asynchronously decoded preview over a court-colored SVG and hide only the failed image so the illustration remains visible.
function CourtPreviewImage(props) {
  const previewSrc = useGameApp().courtImage(props.c.id);
  return jsx("span", {
    class: classNames("court-pic", props.class),
    style: cssVariables({
      "--a": props.c.palette.a,
      "--b": props.c.palette.b,
      "--ink-c": props.c.palette.ink
    }),
    children: [jsx("svg", {
      viewBox: "0 0 1600 900",
      preserveAspectRatio: "xMidYMid slice",
      "aria-hidden": "true",
      children: [previewRows.map(([item, item2]) => jsx("rect", {
        x: "0",
        y: item,
        width: "1600",
        height: 570 - item,
        style: {
          fill: `color-mix(in srgb, var(--a) ${item2}%, var(--ink-c))`
        }
      }, item)), jsx("path", {
        class: "town",
        d: "M0 570V452h90v-44h70v64h110v-96h64v96h136v-52h84v52h170v-34h60v-88h34v-64h12v64h34v122h150v-70h120v70h130v-128h72v90h90v38h174v98Z"
      }), jsx("rect", {
        class: "floor",
        x: "0",
        y: "566",
        width: "1600",
        height: "334"
      }), jsx("g", {
        class: "lines",
        children: [jsx("path", {
          d: "M150 606H1850M930 606 770 920M1190 606l160 314M560 606c0 210 200 300 500 300s500-90 500-300"
        }), jsx("ellipse", {
          cx: "1060",
          cy: "826",
          rx: "236",
          ry: "60"
        })]
      }), jsx("path", {
        class: "post",
        d: "M1052 604V338h16v266Z"
      }), jsx("g", {
        class: "board",
        children: [jsx("path", {
          d: "M944 214h232v146H944ZM1012 276h96v66h-96Z"
        }), jsx("path", {
          class: "ring",
          d: "M1014 366h92l-14 62h-64Z"
        })]
      })]
    }), jsx("img", {
      src: previewSrc,
      alt: "",
      draggable: false,
      decoding: "async",
      onError: value => {
        value.currentTarget.hidden = true;
      }
    }, previewSrc)]
  });
}

export { CourtBackdrop, CourtPreviewImage, RandomCourtPreview }
