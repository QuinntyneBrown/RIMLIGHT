// Shared layout and player components. See issues 017, 102.

import { protocolLimit2, protocolText2 } from '../../online/protocol.js'
import { MenuFocusLayer, focusHelper10, menuFocus, useGameApp } from '../navigation/focus.js'
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { jsx } from 'preact/jsx-runtime'
import { classNames } from './styles.js'
import { Fragment } from 'preact'
import { InputGlyph, MenuButton } from './controls.js'

const entryTable1 = ["1234567890", "QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM.-'"];
const entrySettings1 = {
  name: entryTable1,
  line: [...entryTable1.slice(0, 3), "ZXCVBNM.,!?"],
  code: [protocolText2.replace(/\d/g, "").slice(0, 9), protocolText2.replace(/\d/g, "").slice(9), protocolText2.replace(/\D/g, "")],
  number: ["123", "456", "789", "0"]
};
const entrySettings2 = {
  name: /[\p{L}\p{N} .,'’!?&+#-]/u,
  line: /[\p{L}\p{N}\p{P} $€£+=°]/u,
  code: new RegExp(`[${protocolText2}]`),
  number: /\d/
};
// Filter typed and on-screen input by kind, require four valid symbols for room codes and pass trimmed text on confirmation or null on cancellation.
function TextEntryDialog(props) {
  const app = useGameApp();
  focusHelper10();
  const inputKind = props.kind ?? "name";
  const isRoomCode = inputKind === "code";
  const showSpaceKey = inputKind === "name" || inputKind === "line";
  const forceUppercase = props.upper || isRoomCode;
  const maxCharacters = isRoomCode ? protocolLimit2 : props.max;
  const initialValue = useRef(props.value).current;
  const [text, setText] = useState(initialValue);
  const currentTextRef = useRef(text);
  currentTextRef.current = text;
  const [errorCount, setErrorCount] = useState(0);
  const inputRef = useRef(null);
  const filterText = value => [...(forceUppercase ? value.toUpperCase() : value)].filter(item => entrySettings2[inputKind].test(item)).slice(0, maxCharacters).join("");
  const applyText = value => {
    const value2 = filterText(value);
    currentTextRef.current = value2;
    setText(value2);
    if (inputRef.current) {
      inputRef.current.value = value2;
    }
  };
  const appendKey = value => {
    if ([...currentTextRef.current].length >= maxCharacters) {
      app.audio.ui("error");
      setErrorCount(value5 => value5 + 1);
      return;
    }
    app.audio.ui("toggle");
    const current = currentTextRef.current;
    const value2 = current.at(-1);
    const value3 = current === current.toUpperCase() && (current.match(/\p{Lu}/gu)?.length ?? 0) > 1;
    const value4 = !forceUppercase && !value3 && value2 !== undefined && value2 !== " " && value2 !== "-";
    applyText(currentTextRef.current + (value4 ? value.toLowerCase() : value));
  };
  const deleteLastCharacter = () => {
    if (!currentTextRef.current) {
      app.audio.ui("error");
      return;
    }
    app.audio.ui("back");
    applyText([...currentTextRef.current].slice(0, -1).join(""));
  };
  const canSubmit = isRoomCode ? text.length === protocolLimit2 : props.empty || text.trim().length > 0;
  const submit = () => {
    const values = currentTextRef.current.trim();
    if (isRoomCode ? values.length !== protocolLimit2 : !props.empty && !values) {
      app.audio.ui("error");
      setErrorCount(value => value + 1);
      return;
    }
    app.audio.ui("confirm");
    props.onDone(values);
  };
  const cancel = () => props.onDone(null);
  const openedByTouch = useRef(menuFocus.byTouch).current;
  useLayoutEffect(() => {
    const entry = inputRef.current;
    const apply = () => {
      entry.focus({
        preventScroll: true
      });
      entry.setSelectionRange(entry.value.length, entry.value.length);
    };
    apply();
    const value = setInterval(() => {
      if (document.activeElement !== entry) {
        apply();
      }
    }, 250);
    return () => {
      clearInterval(value);
      entry.blur();
    };
  }, []);
  const submitOnConfirm = app.input.active.kind !== "pad";
  const inputActions = submitOnConfirm ? [{
    a: "back",
    label: "Never mind",
    run: cancel
  }, {
    a: "confirm",
    label: props.ok ?? "Done",
    run: submit
  }] : [{
    a: "back",
    label: "Never mind",
    run: cancel
  }, {
    a: "alt",
    label: "Delete",
    run: deleteLastCharacter
  }, ...(showSpaceKey ? [{
    a: "alt2",
    label: "Space",
    run: () => appendKey(" ")
  }] : []), {
    a: "start",
    label: props.ok ?? "Done",
    run: submit
  }];
  const codeCells = Array.from({
    length: protocolLimit2
  }, (first, second) => text[second] ?? "");
  return jsx(MenuFocusLayer, {
    class: classNames("typing", `typing-${inputKind}`),
    initial: app.input.active.kind === "pad" && !props.value ? `k:${entrySettings1[inputKind][1][Math.floor(entrySettings1[inputKind][1].length / 2)]}` : "ok",
    onBack: () => currentTextRef.current && !props.value ? deleteLastCharacter() : cancel(),
    acts: inputActions,
    children: [jsx("input", {
      ref: inputRef,
      type: "text",
      defaultValue: initialValue,
      maxLength: maxCharacters * 2,
      spellcheck: false,
      autocomplete: "off",
      inputMode: openedByTouch ? "none" : undefined,
      "aria-label": props.title,
      onInput: value => applyText(value.target.value),
      onKeyDown: event => {
        if (!(event.key !== "Enter" && event.key !== "Escape")) {
          event.preventDefault();
          if (!event.repeat) {
            if (event.key === "Enter") {
              submit();
            } else {
              app.audio.ui("back");
              cancel();
            }
          }
        }
      }
    }), jsx("div", {
      class: "typing-band",
      children: [jsx("p", {
        children: [props.title, maxCharacters > 32 && jsx("small", {
          children: maxCharacters - [...text].length
        })]
      }), isRoomCode ? jsx("div", {
        class: classNames("typing-cells", errorCount > 0 && "shake"),
        children: codeCells.map((children, index) => jsx("b", {
          class: classNames(children && "full", index === Math.min(text.length, protocolLimit2 - 1) && "at"),
          children
        }, index))
      }, errorCount) : jsx("div", {
        class: classNames("typing-text", maxCharacters > 32 ? "long" : maxCharacters > 16 && "mid", errorCount > 0 && "shake"),
        children: maxCharacters > 32 ? jsx("b", {
          children: [text, jsx("i", {})]
        }) : jsx(Fragment, {
          children: [jsx("b", {
            children: text
          }), jsx("i", {})]
        })
      }, errorCount), jsx("div", {
        class: "typing-keys",
        "data-wrap": "xy",
        children: [entrySettings1[inputKind].map((item, index) => jsx("div", {
          children: [[...item].map(children => jsx(MenuButton, {
            id: `k:${children}`,
            class: "key",
            snd: "none",
            onClick: () => appendKey(children),
            children
          }, children)), index === 0 && jsx(MenuButton, {
            id: "k:del",
            class: "key wide",
            snd: "none",
            onClick: deleteLastCharacter,
            children: "Delete"
          })]
        }, item)), showSpaceKey && jsx("div", {
          children: jsx(MenuButton, {
            id: "k:space",
            class: "key wide bar",
            snd: "none",
            onClick: () => appendKey(" "),
            children: "Space"
          })
        })]
      }), jsx(MenuButton, {
        id: "ok",
        class: "m-cta typing-ok",
        snd: "none",
        off: !canSubmit,
        onClick: submit,
        children: [jsx(InputGlyph, {
          a: submitOnConfirm ? "confirm" : "start"
        }), props.ok ?? "Done"]
      })]
    })]
  });
}

export { TextEntryDialog }
