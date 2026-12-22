// Binding capture, settings, audio and credits. See issues 019, 013.

import { MenuFocusLayer, useChangeSubscription, useGameApp, useGameUiContext, useInputChanges, useMenuStage } from './navigation/focus.js'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { dPadArm, lowerPadCenter, padButtons, padOutline, padShoulders, stickTravel, upperPadCenter } from './settings/controller.js'
import { jsx } from 'preact/jsx-runtime'
import { classNames, cssVariables } from './shared/styles.js'
import { Fragment } from 'preact'
import { glyphMarkup } from './hud/glyphs.js'
import { ActionHints, MenuButton } from './shared/controls.js'
import { OptionRow, SliderRow, toggleOptions } from './shared/options.js'
import { defaultSettings } from '../profile/storage.js'
import { TabStrip, cycleSelection } from './shared/tabs.js'
import { MenuSlab } from './shared/slab.js'
import { cameraChoices, distanceChoices } from '../input/bindings.js'
import { ConfirmDialog } from './shared/confirmation.js'
import { TextEntryDialog } from './shared/entry.js'
import { RimlightWordmark } from './shared/wordmark.js'
import { MusicCredits } from './music/credits.js'

const lastPad = input => input.devices().filter(item => item.kind === "pad" && item.connected).sort((left, right) => right.lastUsed - left.lastUsed)[0];
// Track the most recently used pad with a 45 ms rumble on each new activation and distinguish blocked or missing access from a disconnected pad that gets extra pairing advice after nine seconds.
function ControllerTest(props) {
  const app = useGameApp();
  useInputChanges();
  const {
    input
  } = app;
  const [padId, setPadId] = useState(lastPad(input)?.id ?? null);
  const [lastActivation, setLastActivation] = useState(null);
  const [showPairingTips, setShowPairingTips] = useState(false);
  const diagramRef = useRef(null);
  const connectedPad = input.devices().find(record => record.id === padId && record.connected);
  const padAccess = input.padAccess ?? "ok";
  useEffect(() => {
    const value = setTimeout(() => setShowPairingTips(true), 9e3);
    return () => clearTimeout(value);
  }, []);
  useEffect(() => {
    let result = 0;
    let result2 = null;
    const seen = new Set();
    const apply = () => {
      result = requestAnimationFrame(apply);
      const record = lastPad(input);
      if ((record?.id ?? null) !== result2) {
        result2 = record?.id ?? null;
        seen.clear();
        setPadId(result2);
        setLastActivation(null);
      }
      const input2 = record && input.padState?.(record.id);
      const current = diagramRef.current;
      if (!input2 || !current) {
        return;
      }
      const pad = input.getBindings().pad;
      const apply2 = (part, y, z) => {
        if (!y) {
          seen.delete(part);
          return;
        }
        if (seen.has(part)) {
          return;
        }
        seen.add(part);
        const value4 = z ?? Object.keys(pad).find(item3 => pad[item3]?.includes(part));
        setLastActivation({
          part,
          text: value4 === "move" ? "Move" : value4 ? bindingLabel(value4) : "Nothing"
        });
        input.rumble(record.id, .25, .45, 45);
      };
      for (const item of current.querySelectorAll("[data-b]")) {
        const value = input2.buttons[Number(item.dataset.b)] ?? 0;
        item.style.setProperty("--v", value.toFixed(2));
      }
      input2.buttons.forEach((item3, index) => apply2(`Pad${index}`, item3 > (seen.has(`Pad${index}`) ? .2 : .35)));
      for (const item2 of ["L", "R"]) {
        const value2 = item2 === "L" ? input2.lx : input2.rx;
        const value3 = item2 === "L" ? input2.ly : input2.ry;
        const distance = Math.hypot(value2, value3);
        current.querySelector(`[data-s="${item2}"]`)?.setAttribute("transform", `translate(${(value2 * stickTravel).toFixed(1)} ${(value3 * stickTravel).toFixed(1)})`);
        const matches = pad.up?.some(value4 => value4.startsWith(`Pad${item2}`)) === true;
        apply2(`${item2}S`, distance > (seen.has(`${item2}S`) ? .35 : .6), matches ? "move" : "trick");
      }
    };
    result = requestAnimationFrame(apply);
    return () => cancelAnimationFrame(result);
  }, []);
  const [leftStickCenter, dPadCenter] = connectedPad?.glyphs === "playstation" ? [lowerPadCenter, upperPadCenter] : [upperPadCenter, lowerPadCenter];
  const renderStick = (x, y, z) => jsx("g", {
    transform: `translate(${y[0]} ${y[1]})`,
    children: [jsx("circle", {
      class: "well",
      r: "27"
    }), jsx("g", {
      "data-s": x,
      children: jsx("circle", {
        class: "cap",
        "data-b": z,
        r: "18"
      })
    })]
  });
  return jsx(MenuFocusLayer, {
    class: "ask padcheck",
    acts: [{
      a: "start",
      label: "Done",
      run: props.onDone
    }],
    onBack: props.onDone,
    raw: value => {
      if (input.devices().find(record => record.id === value.device)?.kind !== "pad" ? value.action === "back" || value.action === "confirm" : value.action === "start") {
        props.onDone();
      }
      return true;
    },
    children: jsx("div", {
      class: "ask-box",
      children: [jsx("h2", {
        class: "m-title",
        children: connectedPad ? connectedPad.label : padAccess === "ok" ? "No controller yet" : "No controllers here"
      }), connectedPad ? jsx("div", {
        class: "padcheck-row",
        children: [jsx("svg", {
          ref: diagramRef,
          viewBox: "0 0 420 276",
          "aria-hidden": "true",
          children: [padShoulders.map(([item, item2]) => jsx("path", {
            class: "part",
            "data-b": item,
            d: item2
          }, item)), jsx("path", {
            class: "shell",
            d: padOutline
          }), renderStick("L", leftStickCenter, 10), renderStick("R", [258, 176], 11), jsx("g", {
            transform: `translate(${dPadCenter[0]} ${dPadCenter[1]})`,
            children: [12, 15, 13, 14].map((item, index) => jsx("path", {
              class: "part",
              "data-b": item,
              transform: `rotate(${index * 90})`,
              d: dPadArm
            }, item))
          }), padButtons.map(([item, cx, cy, item2]) => jsx("circle", {
            class: "part",
            "data-b": item,
            cx,
            cy,
            r: item2
          }, item))]
        }), jsx("p", {
          class: classNames("padcheck-say", !lastActivation && "quiet"),
          role: "status",
          children: lastActivation ? jsx(Fragment, {
            children: [jsx("span", {
              dangerouslySetInnerHTML: {
                __html: glyphMarkup(/^[LR]S$/.test(lastActivation.part) ? lastActivation.part : input.bindingName?.(lastActivation.part, connectedPad) ?? lastActivation.part, connectedPad)
              }
            }), jsx("b", {
              children: lastActivation.text
            }, lastActivation.part)]
          }) : "Press anything on it."
        })]
      }) : jsx("p", {
        class: "m-copy",
        children: padAccess === "blocked" ? "The site around this page keeps controllers out, so the game cannot see one. Keyboard and mouse play everything." : padAccess === "missing" ? "This browser does not hand controllers to pages. Chrome, Edge, Firefox and Safari do." : `Plug it in or pair it with this computer, then press any button on it.${showPairingTips ? " Still nothing? Click into the game once, and close other programs that use the controller." : ""}`
      }), jsx("div", {
        class: "ask-go",
        children: jsx(MenuButton, {
          id: "done",
          snd: "back",
          onClick: props.onDone,
          children: "Done"
        })
      })]
    })
  });
}
const deviceOptions = [{
  v: "kbm",
  label: "Keys and mouse"
}, {
  v: "pad",
  label: "Pad"
}, {
  v: "kb2",
  label: "Second keyboard"
}];
const bindingRows = [["shoot", "Shoot, block"], ["pass", "Pass, switch"], ["trick", "Trick, steal"], ["lob", "Lob, shove"], ["turbo", "Turbo"], ["stance", "Stance, shield"], ["fake", "Pump fake"], ["lights", "Special"], ["next", "Next special"], ["emote", "Show off"], ["up", "Up"], ["left", "Left"], ["down", "Down"], ["right", "Right"], ["mate1", "Teammate one"], ["mate2", "Teammate two"], ["camera", "Camera"], ["stats", "Box score"], ["pause", "Pause"]];
const bindingLabel = action => bindingRows.find(item => item[0] === action)[1].split(",")[0];
const visibleBindingRows = 6;
// For the selected kind, prefer the active device, then a connected one, then the first known device, falling back to a disconnected device with Xbox or keyboard glyphs.
function deviceForBindings(input, kind) {
  const matchingDevices = input.devices().filter(item => item.kind === kind);
  return (input.active.kind === kind ? input.active : matchingDevices.find(item => item.connected) ?? matchingDevices[0]) ?? {
    id: kind,
    kind,
    label: "",
    glyphs: kind === "pad" ? "xbox" : "keyboard",
    connected: false,
    lastUsed: 0
  };
}
const sameKeys = (first, second) => (first ?? []).join() === (second ?? []).join();
// Block direct removal of the last binding and read back the input service's resolved mappings after edits so saved settings and displacement messages agree.
function EditBindings(props) {
  const app = useGameApp();
  useInputChanges();
  const {
    input
  } = app;
  const [deviceKind, setDeviceKind] = useState(input.active.kind);
  const [captureTarget, setCaptureTarget] = useState(null);
  const [bindingMessage, setBindingMessage] = useState("");
  const [isTestingPad, setTestingPad] = useState(false);
  const displayDevice = deviceForBindings(input, deviceKind);
  const bindings = input.getBindings();
  const formatBinding = value => input.bindingName?.(value, displayDevice) ?? value.replace(/^Key|^Digit/, "");
  const applyAndSaveBindings = value => {
    input.setBindings(value);
    const bindings2 = input.getBindings();
    app.updateSettings({
      bindings: bindings2
    });
    return bindings2;
  };
  const finishCapture = (x, y, z) => {
    setCaptureTarget(null);
    if (!z) {
      app.audio.ui("back");
      return;
    }
    const bindings2 = input.getBindings();
    const values = [...(bindings2[deviceKind][x] ?? [])];
    const value = values.indexOf(z);
    if (value >= 0 && values[y]) {
      values[value] = values[y];
    } else {
      if (value >= 0) {
        values.splice(value, 1);
      }
    }
    if (y < values.length) {
      values[y] = z;
    } else {
      values.push(z);
    }
    const value2 = applyAndSaveBindings({
      ...bindings2,
      [deviceKind]: {
        ...bindings2[deviceKind],
        [x]: values
      }
    });
    app.audio.ui("lock");
    const value3 = Object.keys(bindings2).flatMap(value4 => bindingRows.filter(([item]) => (value4 !== deviceKind || item !== x) && !sameKeys(bindings2[value4][item], value2[value4][item])).map(([item]) => {
      const values2 = value2[value4][item] ?? [];
      if (values2.length) {
        return `${bindingLabel(item)} moved to ${values2.map(formatBinding).join(" or ")}.`;
      }
      return `${bindingLabel(item)} has no button now.`;
    }));
    setBindingMessage(value2[deviceKind][x]?.includes(z) ? [`${formatBinding(z)} is ${bindingLabel(x)} now.`, ...value3].join(" ") : `${formatBinding(z)} has to stay where it is.`);
  };
  const removeBinding = (first, second) => {
    const bindings2 = input.getBindings();
    const values = bindings2[deviceKind][first] ?? [];
    if (!values[second] || values.length < 2) {
      app.audio.ui("error");
      if (values[second]) {
        setBindingMessage(`${bindingLabel(first)} needs at least one.`);
      }
      return;
    }
    app.audio.ui("back");
    setBindingMessage("");
    applyAndSaveBindings({
      ...bindings2,
      [deviceKind]: {
        ...bindings2[deviceKind],
        [first]: values.filter((item, index) => index !== second)
      }
    });
  };
  const resetDeviceBindings = () => {
    app.audio.ui("confirm");
    applyAndSaveBindings({
      ...input.getBindings(),
      [deviceKind]: input.defaultBindings()[deviceKind]
    });
    setBindingMessage(`${deviceOptions.find(item => item.v === deviceKind).label}: as they came.`);
    props.onReset();
  };
  const slotIndices = deviceKind === "kbm" ? [0, 1, 2] : [0, 1];
  const renderBindingSlot = (first, second) => {
    const value = bindings[deviceKind][first]?.[second];
    return jsx(MenuButton, {
      id: `b:${first}:${second}`,
      class: classNames("bind-key", !value && "free"),
      snd: "toggle",
      label: `${bindingLabel(first)}: ${value ? formatBinding(value) : "nothing"}`,
      onClick: () => setCaptureTarget({
        a: first,
        i: second
      }),
      onNav: value2 => value2 === "alt" ? (removeBinding(first, second), true) : false,
      children: value ? jsx("span", {
        dangerouslySetInnerHTML: {
          __html: glyphMarkup(formatBinding(value), displayDevice)
        }
      }) : jsx("i", {})
    }, second);
  };
  return jsx(Fragment, {
    children: [jsx("div", {
      class: "m-rows settings-rows binds",
      children: [jsx(OptionRow, {
        id: "kind",
        label: "Whose",
        value: deviceKind,
        options: deviceOptions,
        onChange: value => {
          setBindingMessage("");
          setDeviceKind(value);
        }
      }), jsx("div", {
        class: classNames("bind-grid", slotIndices.length > 2 && "three"),
        "data-scroll": true,
        children: [bindingRows.slice(0, 9), bindingRows.slice(9)].map((items, index) => jsx("ul", {
          children: items.map(([item, children]) => jsx("li", {
            children: [jsx("span", {
              children
            }), slotIndices.map(item2 => renderBindingSlot(item, item2))]
          }, item))
        }, index))
      }), jsx("div", {
        class: "bind-foot",
        children: [jsx(MenuButton, {
          id: "factory",
          snd: "none",
          onClick: resetDeviceBindings,
          children: "Default keys"
        }), deviceKind === "pad" && jsx(MenuButton, {
          id: "check",
          onClick: () => setTestingPad(true),
          children: "Try it"
        }), jsx("p", {
          children: bindingMessage || (deviceKind === "pad" && !displayDevice.connected ? "No pad here yet. Press something on it." : deviceKind === "pad" ? "The second place is for a spare." : "No mouse needed: J shoots, F passes. If Windows asks about Sticky Keys when you tap Shift, say No, or put Turbo on another key.")
        }, bindingMessage)]
      })]
    }), isTestingPad && jsx(ControllerTest, {
      onDone: () => setTestingPad(false)
    }), captureTarget && jsx(CaptureBinding, {
      kind: deviceKind,
      what: bindingLabel(captureTarget.a),
      onDone: value => finishCapture(captureTarget.a, captureTarget.i, value)
    })]
  });
}
// Consume navigation while listening for the selected device kind, complete at most once with a code or null, and cancel capture after six seconds or on unmount.
function CaptureBinding(props) {
  const {
    input
  } = useGameApp();
  const onDoneRef = useRef(props.onDone);
  useEffect(() => {
    let enabled = true;
    const apply = value2 => {
      if (enabled) {
        enabled = false;
        onDoneRef.current(value2);
      }
    };
    input.capture(props.kind).then(apply);
    const value = setTimeout(() => {
      input.cancelCapture?.();
      apply(null);
    }, visibleBindingRows * 1e3);
    return () => {
      enabled = false;
      clearTimeout(value);
      input.cancelCapture?.();
    };
  }, []);
  return jsx(MenuFocusLayer, {
    class: "ask capture",
    raw: () => true,
    acts: [],
    children: jsx("div", {
      class: "ask-box",
      children: [jsx("h2", {
        class: "m-title",
        children: props.what
      }), jsx("p", {
        class: "m-copy",
        children: props.kind === "pad" ? "Press it on the pad." : props.kind === "kbm" ? "Press a key, or a button on the mouse. Esc leaves it alone." : "Press a key. Esc leaves it alone."
      }), jsx("i", {
        class: "capture-time",
        style: cssVariables({
          "--wait": `${visibleBindingRows}s`
        })
      })]
    })
  });
}
// Pair each tab in navigation order with its initial focus target and leave the target empty for the scrollable credits.
const settingsTabs = [{
  v: "sound",
  label: "Sound",
  first: "master"
}, {
  v: "picture",
  label: "Picture",
  first: "quality"
}, {
  v: "game",
  label: "Game",
  first: "camera"
}, {
  v: "controls",
  label: "Controls",
  first: "kind"
}, {
  v: "credits",
  label: "Credits",
  first: ""
}];
let lastSettingsTab = "sound";
const qualityChoices = [{
  v: "auto",
  label: "Auto"
}, {
  v: "low",
  label: "Low"
}, {
  v: "medium",
  label: "Medium"
}, {
  v: "high",
  label: "High"
}, {
  v: "ultra",
  label: "Ultra"
}];
const qualityDescriptions = {
  auto: "Turns itself down when the machine sweats.",
  low: "For machines that cough.",
  medium: "Most of the light, half of the work.",
  high: "As it was meant to look.",
  ultra: "For machines with nothing else to do."
};
const frameRateChoices = [{
  v: "max",
  label: "Highest"
}, {
  v: "60",
  label: "60"
}, {
  v: "30",
  label: "30"
}];
const frameRateDescriptions = {
  max: "As many pictures as your display can show.",
  60: "About sixty a second. Kinder to batteries.",
  30: "Half the pictures, half the power, half the fun."
};
const percentText = fraction => `${Math.round(fraction * 100)}`;
const chatterChoices = [{
  v: "off",
  label: "Off"
}, {
  v: "some",
  label: "Some"
}, {
  v: "plenty",
  label: "Plenty"
}];
const chatterDescriptions = {
  off: "Nobody out there says a word. Creepy.",
  some: "They speak up when it counts.",
  plenty: "All six of them, and LATE FEE on the mic."
};
// Patch the latest five-channel mix, refresh fullscreen state on browser events and, on confirmation, reset input first because the default settings carry null bindings.
function SettingsScreen(props) {
  const {
    nav: navigation
  } = useGameUiContext();
  const app = useGameApp();
  const [activeTab, setActiveTab] = useState(lastSettingsTab === "credits" && props.onClose ? "sound" : lastSettingsTab);
  const [isResetPromptOpen, setResetPromptOpen] = useState(false);
  const [isNameEditorOpen, setNameEditorOpen] = useState(false);
  const [, setFullscreenRevision] = useState(0);
  const focusHandleRef = useRef(null);
  const settings = app.profile.settings;
  const updateSettings = value => app.updateSettings(value);
  const renderVolumeSlider = (id, label, note) => jsx(SliderRow, {
    id,
    label,
    note,
    value: settings.volumes[id],
    min: 0,
    max: 1,
    step: .05,
    show: percentText,
    onChange: value => updateSettings({
      volumes: {
        ...app.profile.settings.volumes,
        [id]: value
      }
    })
  });
  const visibleTabs = props.onClose ? settingsTabs.filter(item => item.v !== "credits") : settingsTabs;
  const selectTab = value => {
    if (value !== activeTab) {
      app.audio.ui("toggle");
      lastSettingsTab = value;
      setActiveTab(value);
    }
  };
  useLayoutEffect(() => {
    focusHandleRef.current?.focus(settingsTabs.find(item => item.v === activeTab).first);
  }, [activeTab]);
  useEffect(() => {
    const apply = () => setFullscreenRevision(value => value + 1);
    document.addEventListener("fullscreenchange", apply);
    return () => document.removeEventListener("fullscreenchange", apply);
  }, []);
  const closeSettings = props.onClose ?? (() => navigation.back());
  const resetSettingsAndBindings = () => {
    setResetPromptOpen(false);
    app.input.setBindings(app.input.defaultBindings());
    updateSettings(defaultSettings());
  };
  const navigationActions = [{
    a: "back",
    label: props.onClose ? "Back" : "Menu",
    run: closeSettings
  }, {
    a: "tabL",
    b: "tabR",
    label: "Next page",
    run: () => selectTab(cycleSelection(visibleTabs.map(item => item.v), activeTab, -1))
  }, {
    a: "tabR",
    label: "",
    quiet: true,
    run: () => selectTab(cycleSelection(visibleTabs.map(item => item.v), activeTab, 1))
  }];
  return jsx(Fragment, {
    children: [!props.onClose && jsx(SettingsBackdrop, {}), jsx(MenuFocusLayer, {
      class: classNames("settings", props.onClose && "on-match"),
      data: {
        tab: activeTab
      },
      initial: settingsTabs.find(item => item.v === activeTab).first,
      handle: current => {
        focusHandleRef.current = current;
      },
      onBack: closeSettings,
      acts: navigationActions,
      children: [props.onClose && jsx("div", {
        class: "settings-shade"
      }), jsx(MenuSlab, {
        side: "l",
        w: 1010
      }), jsx("h1", {
        class: "m-title settings-title",
        children: "Settings"
      }), jsx(TabStrip, {
        class: "settings-tabs",
        items: visibleTabs,
        value: activeTab,
        onChange: selectTab
      }), activeTab === "controls" ? jsx(EditBindings, {
        onReset: () => focusHandleRef.current?.focus("kind")
      }) : activeTab === "credits" ? jsx(Credits, {}) : jsx("div", {
        class: "m-rows settings-rows",
        "data-wrap": "y",
        "data-scroll": true,
        children: [activeTab === "sound" && jsx(Fragment, {
          children: [renderVolumeSlider("master", "Everything"), renderVolumeSlider("music", "Music"), renderVolumeSlider("sfx", "Court sounds", "Ball, shoes, net, fence."), renderVolumeSlider("crowd", "Crowd"), renderVolumeSlider("voice", "Voices", "Breath, grunts and the loud ones.")]
        }), activeTab === "picture" && jsx(Fragment, {
          children: [jsx(OptionRow, {
            id: "quality",
            label: "Quality",
            note: qualityDescriptions[settings.quality],
            value: settings.quality,
            options: qualityChoices,
            onChange: quality => updateSettings({
              quality
            })
          }), jsx(OptionRow, {
            id: "fps",
            label: "Frame rate",
            note: frameRateDescriptions[settings.frameRate],
            value: settings.frameRate,
            options: frameRateChoices,
            onChange: frameRate => updateSettings({
              frameRate
            })
          }), jsx(OptionRow, {
            id: "rate",
            label: "Show frame rate",
            note: "Small, in the corner, with resolution and quality.",
            value: settings.showFps,
            options: toggleOptions,
            onChange: showFps => updateSettings({
              showFps
            })
          }), document.fullscreenEnabled && jsx(OptionRow, {
            id: "full",
            label: "Fullscreen",
            value: document.fullscreenElement !== null,
            options: toggleOptions,
            onChange: () => app.toggleFullscreen()
          }), jsx(OptionRow, {
            id: "calm",
            label: "Calm lights",
            note: "No flicker, no flashes, no strobes.",
            value: settings.reduceFlashing,
            options: toggleOptions,
            onChange: reduceFlashing => updateSettings({
              reduceFlashing
            })
          }), jsx(OptionRow, {
            id: "alt",
            label: "Yellow and blue",
            note: "Crew lights that stay apart for every eye.",
            value: settings.colorblind,
            options: toggleOptions,
            onChange: colorblind => updateSettings({
              colorblind
            })
          }), jsx(SliderRow, {
            id: "shake",
            label: "Camera shake",
            value: settings.shake,
            min: 0,
            max: 1,
            step: .1,
            show: percentText,
            onChange: shake => updateSettings({
              shake
            })
          })]
        }), activeTab === "game" && jsx(Fragment, {
          children: [jsx(OptionRow, {
            id: "camera",
            label: "Camera",
            note: cameraChoices.find(item => item.v === settings.camera).text,
            value: settings.camera,
            options: cameraChoices,
            onChange: camera => updateSettings({
              camera
            })
          }), jsx(OptionRow, {
            id: "distance",
            label: "Camera distance",
            note: distanceChoices.find(item => item.v === settings.cameraDistance).text,
            value: settings.cameraDistance,
            options: distanceChoices,
            wrap: false,
            onChange: cameraDistance => updateSettings({
              cameraDistance
            })
          }), jsx(OptionRow, {
            id: "meter",
            label: "Release ring",
            note: "Shows when to let go of a shot.",
            value: settings.shotMeter,
            options: toggleOptions,
            onChange: shotMeter2 => updateSettings({
              shotMeter: shotMeter2
            })
          }), jsx(OptionRow, {
            id: "tags",
            label: "Names overhead",
            value: settings.nameTags,
            options: toggleOptions,
            onChange: nameTags => updateSettings({
              nameTags
            })
          }), jsx(OptionRow, {
            id: "hints",
            label: "Hints",
            note: "Buttons for what you could do right now.",
            value: settings.hints,
            options: toggleOptions,
            onChange: hints => updateSettings({
              hints
            })
          }), jsx(OptionRow, {
            id: "trash",
            label: "Trash talk",
            note: chatterDescriptions[settings.trash],
            value: settings.trash,
            options: chatterChoices,
            onChange: trash => updateSettings({
              trash
            })
          }), jsx(SliderRow, {
            id: "size",
            label: "Scoreboard size",
            value: settings.hudScale,
            min: .85,
            max: 1.5,
            step: .05,
            show: percentText,
            onChange: hudScale => updateSettings({
              hudScale
            })
          }), jsx(OptionRow, {
            id: "rumble",
            label: "Rumble",
            note: "Pads only.",
            value: settings.vibration,
            options: toggleOptions,
            onChange: vibration => updateSettings({
              vibration
            })
          }), !props.onClose && jsx(MenuButton, {
            id: "name",
            class: "m-row m-line",
            onClick: () => setNameEditorOpen(true),
            children: [jsx("span", {
              class: "m-opt-k",
              children: "Your name"
            }), jsx("span", {
              class: "m-line-v big",
              children: app.profile.name
            })]
          }), jsx("div", {
            class: "m-rows-end",
            children: jsx(MenuButton, {
              id: "reset",
              onClick: () => setResetPromptOpen(true),
              children: "Reset everything"
            })
          })]
        })]
      }, activeTab)]
    }), isResetPromptOpen && jsx(ConfirmDialog, {
      title: "Reset everything?",
      text: "Sound, picture, game and every key you moved. Your people and your numbers stay.",
      yes: "Do it",
      no: "Leave it",
      onNo: () => setResetPromptOpen(false),
      onYes: resetSettingsAndBindings
    }), isNameEditorOpen && jsx(TextEntryDialog, {
      title: "What do they call you?",
      value: app.profile.name,
      max: 14,
      onDone: name => {
        setNameEditorOpen(false);
        if (name) {
          app.updateProfile({
            name
          });
        }
      }
    })]
  });
}
function SettingsBackdrop() {
  useMenuStage("title", {
    lit: true,
    padL: 940
  });
  return null;
}
// Place music credits before the motion capture, lettering and engine acknowledgments in the scrollable tab available only from the full settings screen.
function Credits() {
  return jsx("div", {
    class: "credits",
    "data-scroll": true,
    children: [jsx(RimlightWordmark, {
      class: "credits-word"
    }), jsx("p", {
      children: "None of these thirty people exist, and neither do their courts, crews or shoes. If one of them looks like you, take the compliment."
    }), jsx("p", {
      children: "The records are real. Real people made them, and the game cuts and mixes them while you play. Every other sound is worked out on the spot."
    }), jsx(MusicCredits, {}), jsx("dl", {
      children: [jsx("div", {
        "data-f": "by-feet",
        "data-snd": "none",
        children: [jsx("dt", {
          children: "Footwork"
        }), jsx("dd", {
          children: "Half of what they do was once done by real people in a lab in Pittsburgh. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. The other half nobody could do."
        })]
      }), jsx("div", {
        "data-f": "by-pen",
        "data-snd": "none",
        children: [jsx("dt", {
          children: "Lettering"
        }), jsx("dd", {
          children: "Archivo, by the Archivo Project Authors. Sedgwick Ave Display, by the Sedgwick Ave Project Authors. Both under the SIL Open Font License 1.1."
        })]
      }), jsx("div", {
        "data-f": "by-code",
        "data-snd": "none",
        children: [jsx("dt", {
          children: "Engine room"
        }), jsx("dd", {
          children: "three.js, Preact and ws, under the MIT License."
        })]
      })]
    })]
  });
}
// Notify a snapshot of subscribers only when the in-match settings overlay changes visibility, allowing listeners to unsubscribe during notification.
class SettingsDoors {
  settings = false;
  subs = new Set();
  on(listener) {
    this.subs.add(listener);
    return () => {
      this.subs.delete(listener);
    };
  }
  set(isOpen) {
    if (isOpen !== this.settings) {
      this.settings = isOpen;
      for (const item26 of [...this.subs]) {
        item26();
      }
    }
  }
}
// Subscribe to overlay visibility and pass a close callback that hides settings over the paused match without popping the menu stack.
function SettingsOverlay(props) {
  useChangeSubscription(value => props.doors.on(value));
  if (props.doors.settings) {
    return jsx("div", {
      class: "m-screen over-match",
      children: [jsx(SettingsScreen, {
        onClose: () => props.doors.set(false)
      }), jsx(ActionHints, {})]
    });
  }
  return null;
}

export { SettingsDoors, SettingsOverlay, SettingsScreen }
