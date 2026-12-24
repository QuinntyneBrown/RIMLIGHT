// Labelled controller drawing. One unit is a thousandth of its width. See issue 133.

import { jsx } from 'preact/jsx-runtime'
import { classNames, cssVariables } from '../shared/styles.js'

const diagramWidth = 1000;
const diagramHeight = 640;
const labelWidth = 218;
const upperLeft = [366, 246];
const lowerLeft = [432, 340];
const rightStick = [568, 340];
const shell = "M372 172C400 160 430 158 440 168L560 168C570 158 600 160 628 172C672 186 700 250 722 340C742 425 744 500 704 512C664 522 640 470 604 432C592 420 578 414 560 414L440 414C422 414 408 420 396 432C360 470 336 522 296 512C256 500 258 425 278 340C300 250 328 186 372 172Z";
const bumper = "M326 196C342 160 380 144 432 150L438 170C402 160 362 168 334 202Z";
const trigger = "M344 150C348 112 372 94 400 97C416 99 423 118 425 143C394 139 366 143 344 150Z";
const dPadArm = "M-10-34H10V-10L0 0L-10-10Z";
const faceButtons = [[0, 634, 283], [1, 671, 246], [2, 597, 246], [3, 634, 209]];
const stickTravel = 14;
const mirrored = `translate(${diagramWidth} 0) scale(-1 1)`;

// PlayStation pads swap the left stick and the D-pad. Keep their leader lines from crossing too.
function layoutFor(glyphs) {
  const swapped = glyphs === "playstation";
  const [stick, dPad] = swapped ? [lowerLeft, upperLeft] : [upperLeft, lowerLeft];
  const arms = [["Pad12", dPad[0], dPad[1] - 24], ["Pad14", dPad[0] - 24, dPad[1]], ["Pad15", dPad[0] + 24, dPad[1]], ["Pad13", dPad[0], dPad[1] + 24]];
  const stickTarget = ["LS", ...stick];
  const left = [["Pad6", 372, 116], ["Pad4", 352, 176], ...(swapped ? [...arms, stickTarget] : [stickTarget, ...arms])];
  const right = [["Pad7", 628, 116], ["Pad5", 648, 176], ["Pad3", 634, 209], ["Pad1", 671, 246], ["Pad2", 597, 246], ["Pad0", 634, 283], ["RS", ...rightStick], ["Pad11", rightStick[0], rightStick[1] + 10]];
  const column = (items, side) => items.map(([part, x, y], index) => ({
    part,
    side,
    x,
    y,
    top: 44 + index * 500 / (items.length - 1)
  }));
  const top = [["Pad8", 462, 235, 390], ["Pad9", 538, 235, 610]].map(([part, x, y, at]) => ({
    part,
    side: "top",
    x,
    y,
    at,
    top: 28
  }));
  return {
    stick,
    dPad,
    labels: [...column(left, "left"), ...top, ...column(right, "right")]
  };
}
// Stop at the rim of round buttons, so no line covers a letter.
const rims = { Pad0: 18, Pad1: 18, Pad2: 18, Pad3: 18, LS: 25, RS: 25 };
function leader({ part, side, x, y, at, top }) {
  const elbowX = side === "top" ? at : side === "left" ? labelWidth + 26 : diagramWidth - labelWidth - 26;
  const elbowY = side === "top" ? top + 28 : top;
  const left = 1 - (rims[part] ?? 0) / Math.hypot(x - elbowX, y - elbowY);
  const start = side === "left" ? `M${labelWidth + 6} ${top}H${elbowX}` : side === "right" ? `M${diagramWidth - labelWidth - 6} ${top}H${elbowX}` : `M${elbowX} ${elbowY}`;
  return `${start}L${(elbowX + (x - elbowX) * left).toFixed(1)} ${(elbowY + (y - elbowY) * left).toFixed(1)}`;
}
const percent = (value, whole) => `${(value / whole * 100).toFixed(3)}%`;

// Labels are HTML buttons over the drawing, so the menu focus, pointer and screen readers all reach them.
function PadDiagram(props) {
  const { stick, dPad, labels } = layoutFor(props.glyphs);
  const lit = part => classNames("part", props.demo === part && "demo", props.at === part && "at");
  const drawStick = (name, center, click) => jsx("g", {
    transform: `translate(${center[0]} ${center[1]})`,
    children: [jsx("circle", {
      class: "well",
      r: 38
    }), jsx("g", {
      "data-s": name[0],
      children: jsx("circle", {
        class: classNames(lit(name), "cap", props.demo === click && "demo"),
        "data-b": click.slice(3),
        r: 25
      })
    })]
  });
  return jsx("div", {
    class: "pad-diagram",
    ref: props.hostRef,
    children: [jsx("svg", {
      viewBox: `0 0 ${diagramWidth} ${diagramHeight}`,
      "aria-hidden": "true",
      children: [["6", "7"].map(id => jsx("path", {
        class: lit(`Pad${id}`),
        "data-b": id,
        d: trigger,
        transform: id === "7" ? mirrored : undefined
      }, id)), ["4", "5"].map(id => jsx("path", {
        class: lit(`Pad${id}`),
        "data-b": id,
        d: bumper,
        transform: id === "5" ? mirrored : undefined
      }, id)), jsx("path", {
        class: "shell",
        d: shell
      }), jsx("circle", {
        class: lit("Pad16"),
        "data-b": 16,
        cx: 500,
        cy: 202,
        r: 16
      }), [[8, 462], [9, 538]].map(([id, cx]) => jsx("circle", {
        class: lit(`Pad${id}`),
        "data-b": id,
        cx,
        cy: 246,
        r: 11
      }, id)), jsx("rect", {
        class: lit("Pad17"),
        "data-b": 17,
        x: 488,
        y: 266,
        width: 24,
        height: 14,
        rx: 6
      }), drawStick("LS", stick, "Pad10"), drawStick("RS", rightStick, "Pad11"), jsx("circle", {
        class: "well",
        cx: dPad[0],
        cy: dPad[1],
        r: 42
      }), [12, 15, 13, 14].map((id, index) => jsx("path", {
        class: lit(`Pad${id}`),
        "data-b": id,
        d: dPadArm,
        transform: `translate(${dPad[0]} ${dPad[1]}) rotate(${index * 90})`
      }, id)), faceButtons.map(([id, x, y]) => jsx("g", {
        class: classNames("face", props.glyphs === "xbox" && `xbox-${id}`),
        children: [jsx("circle", {
          class: lit(`Pad${id}`),
          "data-b": id,
          cx: x,
          cy: y,
          r: 18
        }), jsx("text", {
          "data-b": id,
          x,
          y: y + 8,
          "text-anchor": "middle",
          children: props.nameOf(`Pad${id}`)
        })]
      }, id)), labels.map(label => jsx("path", {
        class: classNames("leader", (props.at === label.part || props.demo === label.part) && "at"),
        d: leader(label)
      }, label.part))]
    }), labels.map(label => props.label(label.part, classNames("pad-label", `on-${label.side}`), cssVariables({
      top: percent(label.top, diagramHeight),
      left: label.side === "top" ? percent(label.at, diagramWidth) : undefined
    })))]
  });
}

export { PadDiagram, stickTravel }
