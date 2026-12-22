// Draft order, duplicate guards, auto-fill and team comparison. See issues 099.

import { rivalries } from '../../ui/hud/rivalries.js'
import { MenuFocusLayer, focusHelper10, focusHelper11, menuFocus, useGameUiContext } from '../../ui/navigation/focus.js'
import { useEffect, useRef, useState } from 'preact/hooks'
import { featuredRosterIndex, seatsPerSide } from './limits.js'
import { teamLabels } from '../../presentation/teams.js'
import { jsx } from 'preact/jsx-runtime'
import { classNames, cssVariables } from '../../ui/shared/styles.js'
import { getDeviceIconName, iconsHelper1 } from '../../ui/icons.js'
import { InputGlyph } from '../../ui/shared/controls.js'

// Retain the court images requested on the first side selection mount so later visits skip that preload.
const preloadedCourtImages = [];
// Keep the menu's preloaded pair stable across renders until side selection copies it into component state and clears this cache.
let matchupCache = null;
// Exclude a preview pairing if either athlete is Redwood or Tumbleweed without affecting draft eligibility.
const defaultRivals = ["redwood", "tumbleweed"];
// Reuse the cached pair or choose a random eligible pair whose heights differ by less than 0.2 and reverse its display order half the time before caching it.
const chooseMatchup = app => {
  if (matchupCache) {
    return matchupCache;
  }
  const eligiblePairs = rivalries.map(item => [app.character(item.a), app.character(item.b)]).filter(item => Math.abs(item[0].body.height - item[1].body.height) < .2 && !item.some(record => defaultRivals.includes(record.id)));
  const selectedPair = eligiblePairs[Math.floor(Math.random() * eligiblePairs.length)];
  return matchupCache = Math.random() < .5 ? selectedPair : [selectedPair[1], selectedPair[0]];
};
// Open side selection when multiple devices are connected or start a fresh team-zero draft with the profile name and the first connected device ID, defaulting to kbm.
function SideSelection({
  app,
  nav: navigation,
  flow: menuFlow
}) {
  const connectedDevices = app.input.devices().filter(item => item.connected);
  if (connectedDevices.length > 1) {
    navigation.go({
      name: "sides"
    });
    return;
  }
  menuFlow.humans = [{
    device: connectedDevices[0]?.id ?? "kbm",
    team: 0,
    name: app.profile.name
  }];
  menuFlow.draft = null;
  navigation.go({
    name: "draft"
  });
}
// Track each device on the left (−1), bench (0) or right (+1), start a solo draft immediately on confirmation and advance multiple assigned players in device order only after all stay ready for 650 ms.
function TeamSelection() {
  const {
    app,
    nav: navigation,
    flow: menuFlow
  } = useGameUiContext();
  focusHelper10();
  const [previewPair] = useState(() => {
    const value = chooseMatchup(app);
    matchupCache = null;
    return value;
  });
  const connectedDevices = app.input.devices().filter(item => item.connected);
  const hasSingleDevice = connectedDevices.length === 1;
  const [seatsByDevice, setSeatsByDevice] = useState(() => Object.fromEntries((menuFlow.humans.length ? menuFlow.humans : [{
    device: menuFocus.source,
    team: 0
  }]).map(item => [item.device, {
    side: item.team === 0 ? -1 : 1,
    ready: false
  }])));
  const latestSeatsAndDevicesRef = useRef({
    seats: seatsByDevice,
    devices: connectedDevices
  });
  latestSeatsAndDevicesRef.current = {
    seats: seatsByDevice,
    devices: connectedDevices
  };
  const getSeat = value => latestSeatsAndDevicesRef.current.seats[value] ?? {
    side: 0,
    ready: false
  };
  const draftStartedRef = useRef(false);
  const claimedDeviceIdsRef = useRef(new Set(menuFlow.humans.length > 1 || navigation.route.name === "sides" && navigation.route.more ? menuFlow.humans.map(item => item.device) : []));
  const updateSeat = (first, second) => {
    latestSeatsAndDevicesRef.current.seats = {
      ...latestSeatsAndDevicesRef.current.seats,
      [first]: {
        ...getSeat(first),
        ...second
      }
    };
    setSeatsByDevice(latestSeatsAndDevicesRef.current.seats);
  };
  const claimSeatAndBenchUnclaimedDevices = value => {
    claimedDeviceIdsRef.current.add(value);
    const items = latestSeatsAndDevicesRef.current.devices.filter(record => record.id !== value && getSeat(record.id).side !== 0);
    for (const item of items) {
      if (!claimedDeviceIdsRef.current.has(item.id)) {
        updateSeat(item.id, {
          side: 0,
          ready: false
        });
      }
    }
    return items.filter(record => claimedDeviceIdsRef.current.has(record.id));
  };
  const countDevicesOnSide = value => latestSeatsAndDevicesRef.current.devices.filter(record => getSeat(record.id).side === value).length;
  const moveToSide = (first, side) => {
    claimSeatAndBenchUnclaimedDevices(first);
    const seat = getSeat(first);
    if (!(seat.ready || side === seat.side)) {
      if (side !== 0 && countDevicesOnSide(side) >= seatsPerSide) {
        app.audio.ui("error");
        return;
      }
      app.audio.ui("lock");
      updateSeat(first, {
        side
      });
    }
  };
  const startDraft = value => {
    if (draftStartedRef.current) {
      return;
    }
    draftStartedRef.current = true;
    const items = connectedDevices.filter(record => value.some(record2 => record2.id === record.id));
    menuFlow.humans = items.map((record, index) => ({
      device: record.id,
      team: value.find(record2 => record2.id === record.id).side < 0 ? 0 : 1,
      name: index === 0 ? app.profile.name : `P${index + 1}`
    }));
    menuFlow.draft = null;
    app.audio.ui("start");
    navigation.go({
      name: "draft"
    });
  };
  const confirmSeat = id => {
    const seat = getSeat(id);
    const record = latestSeatsAndDevicesRef.current.devices.find(record2 => record2.id !== id && getSeat(record2.id).side !== 0);
    const value = record ? getSeat(record.id).side : -1;
    if (claimSeatAndBenchUnclaimedDevices(id).length === 0) {
      startDraft([{
        id,
        side: seat.side === 0 ? value : seat.side
      }]);
      return;
    }
    if (seat.side === 0) {
      app.audio.ui("error");
      return;
    }
    app.audio.ui(seat.ready ? "back" : "ready");
    updateSeat(id, {
      ready: !seat.ready
    });
  };
  const handleSeatBack = value => {
    const seat = getSeat(value);
    if (seat.ready) {
      app.audio.ui("back");
      updateSeat(value, {
        ready: false
      });
    } else {
      if (seat.side !== 0 && latestSeatsAndDevicesRef.current.devices.length > 1) {
        app.audio.ui("back");
        updateSeat(value, {
          side: 0
        });
      } else {
        app.audio.ui("back");
        navigation.back();
      }
    }
  };
  const assignedDevices = connectedDevices.filter(record => getSeat(record.id).side !== 0);
  const shouldStartReadyTimer = assignedDevices.length > 1 && assignedDevices.every(record => getSeat(record.id).ready);
  const firstUnreadyDevice = assignedDevices.some(record => getSeat(record.id).ready) ? assignedDevices.find(record => !getSeat(record.id).ready) : undefined;
  const hasController = connectedDevices.some(item => item.kind === "pad");
  const teamLabels2 = teamLabels(app.profile.settings.colorblind);
  const sideSelectionHint = firstUnreadyDevice ? `Waiting for ${firstUnreadyDevice.label}. Nobody there? Click Bench.` : assignedDevices.length === 1 && !hasSingleDevice ? "Playing alone? Just go on. Two of you? Move the second one to a team, left or right." : hasSingleDevice ? app.input.padAccess === "blocked" ? "Second player? Press the . key on this keyboard. This page cannot see controllers." : hasController ? "Second player? Press any button on another controller, or the . key on this keyboard." : "Second player? Press any button on a controller, or the . key on this keyboard." : "Same team or against each other. Up to three a side, the computer plays the rest.";
  useEffect(() => {
    if (!preloadedCourtImages.length) {
      for (const court of app.courts) {
        const image = new Image();
        image.src = app.courtImage(court.id);
        preloadedCourtImages.push(image);
      }
    }
  }, []);
  useEffect(() => {
    if (!shouldStartReadyTimer) {
      return;
    }
    const value = setTimeout(() => startDraft(assignedDevices.map(record => ({
      id: record.id,
      side: getSeat(record.id).side
    }))), 650);
    return () => clearTimeout(value);
  }, [shouldStartReadyTimer]);
  const handleDeviceAction = value => {
    if (!latestSeatsAndDevicesRef.current.devices.some(record => record.id === value.device)) {
      return true;
    }
    const seat = getSeat(value.device);
    if (value.repeat) {
      return true;
    }
    const matches = latestSeatsAndDevicesRef.current.devices.length === 1;
    if (value.action === "left") {
      moveToSide(value.device, matches ? -1 : Math.max(-1, seat.side - 1));
    } else {
      if (value.action === "right") {
        moveToSide(value.device, matches ? 1 : Math.min(1, seat.side + 1));
      } else {
        if (value.action === "confirm" || value.action === "start") {
          confirmSeat(value.device);
        } else {
          if (value.action === "back") {
            handleSeatBack(value.device);
          }
        }
      }
    }
    return true;
  };
  const isSideOccupied = value => connectedDevices.some(record => getSeat(record.id).side === value);
  focusHelper11("select", {
    hot: [previewPair[0]],
    cold: [previewPair[1]],
    focus: isSideOccupied(-1) === isSideOccupied(1) ? null : isSideOccupied(-1) ? previewPair[0] : previewPair[1],
    soon: [app.roster[featuredRosterIndex]]
  });
  const benchRowOffset = 1.85 - Math.max(0, connectedDevices.length - assignedDevices.length - 2);
  const renderDeviceStrip = (dev, second) => {
    const seat = getSeat(dev.id);
    const length = connectedDevices.filter((record, index) => index < second && getSeat(record.id).side === seat.side).length;
    const value = assignedDevices.indexOf(dev);
    const value2 = value < 0 ? dev.kind === "pad" ? "Controller" : "Keyboard" : value === 0 ? app.profile.name : `P${value + 1}`;
    return jsx("div", {
      class: classNames("sides-strip", seat.side < 0 && "hot", seat.side > 0 && "cold", seat.ready && "ready"),
      style: cssVariables({
        "--x": seat.side,
        "--y": seat.side === 0 ? benchRowOffset + length : length
      }),
      children: [jsx(iconsHelper1, {
        n: getDeviceIconName(dev.kind)
      }), jsx("b", {
        children: [value2, jsx("small", {
          children: dev.label
        })]
      }), seat.ready ? jsx("span", {
        class: "sides-ok",
        children: jsx(iconsHelper1, {
          n: "check"
        })
      }) : jsx("span", {
        class: "sides-keys",
        children: [jsx(InputGlyph, {
          a: "left",
          dev
        }), jsx(InputGlyph, {
          a: "right",
          dev
        })]
      })]
    }, dev.id);
  };
  return jsx(MenuFocusLayer, {
    name: "sides",
    class: "sides",
    raw: handleDeviceAction,
    onBack: () => navigation.back(),
    acts: [{
      a: "back",
      label: "Back",
      run: () => navigation.back()
    }, {
      a: "confirm",
      label: hasSingleDevice ? "Pick your three" : "Ready",
      run: () => confirmSeat("kbm")
    }],
    children: [jsx("h1", {
      class: "m-title sides-title",
      children: "Pick your team"
    }), jsx("button", {
      type: "button",
      tabIndex: -1,
      class: classNames("sides-word hot", isSideOccupied(-1) && "on"),
      onClick: () => moveToSide("kbm", -1),
      "aria-label": teamLabels2[0],
      children: teamLabels2[0]
    }), jsx("button", {
      type: "button",
      tabIndex: -1,
      class: classNames("sides-word cold", isSideOccupied(1) && "on"),
      onClick: () => moveToSide("kbm", 1),
      "aria-label": teamLabels2[1],
      children: teamLabels2[1]
    }), jsx("div", {
      class: "sides-strips",
      children: [jsx("button", {
        type: "button",
        tabIndex: -1,
        class: classNames("sides-bench", hasSingleDevice && "gone"),
        "aria-hidden": hasSingleDevice,
        style: cssVariables({
          "--y": benchRowOffset
        }),
        onClick: () => moveToSide("kbm", 0),
        children: "Bench"
      }), connectedDevices.map(renderDeviceStrip)]
    }), jsx("p", {
      class: "sides-note",
      children: sideSelectionHint
    }), jsx("p", {
      class: "sides-note glass",
      children: "Glass has no buttons. Pair a controller or a keyboard before you walk out."
    })]
  });
}

export { SideSelection, TeamSelection, chooseMatchup }
