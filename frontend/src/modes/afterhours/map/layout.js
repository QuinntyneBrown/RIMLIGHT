// City map, challenge, recruitment and ending. See issues 107, 108.

const blockStepX = 33;
const blockStepY = 16.5;
const buildingLift = court => raisedBlocks[court] ?? 0;
// Share unscaled court centers between the city renderer and the focusable pins, applying the rooftop offsets for Nine Clouds and The Crown separately.
const blockPositions = {
  deepend: {
    x: 232,
    y: 880
  },
  underline: {
    x: 640,
    y: 905
  },
  nineclouds: {
    x: 1040,
    y: 850
  },
  pier: {
    x: 150,
    y: 590
  },
  morro: {
    x: 588,
    y: 640
  },
  mirage: {
    x: 1092,
    y: 575
  },
  icebox: {
    x: 402,
    y: 388
  },
  lantern: {
    x: 800,
    y: 452
  },
  glasshouse: {
    x: 1128,
    y: 318
  },
  crown: {
    x: 770,
    y: 236
  }
};
const connections = [["deepend", "pier"], ["deepend", "underline"], ["underline", "nineclouds"], ["underline", "morro"], ["nineclouds", "mirage"], ["pier", "icebox"], ["morro", "lantern"], ["mirage", "glasshouse"], ["icebox", "crown"], ["lantern", "crown"], ["glasshouse", "crown"]];
const raisedBlocks = {
  crown: 92,
  nineclouds: 58
};
const blockStyles = {
  deepend: {
    kind: "block",
    h: [12, 34],
    fill: .72
  },
  underline: {
    kind: "block",
    h: [22, 62],
    fill: .86
  },
  nineclouds: {
    kind: "tower",
    h: [60, 178],
    fill: .8
  },
  pier: {
    kind: "shed",
    h: [8, 18],
    fill: .5
  },
  morro: {
    kind: "house",
    h: [9, 20],
    fill: .95
  },
  mirage: {
    kind: "shed",
    h: [6, 16],
    fill: .24
  },
  icebox: {
    kind: "crate",
    h: [8, 30],
    fill: .8
  },
  lantern: {
    kind: "shop",
    h: [12, 26],
    fill: .94
  },
  glasshouse: {
    kind: "tree",
    h: [8, 20],
    fill: .62
  },
  crown: {
    kind: "tower",
    h: [70, 200],
    fill: .86
  }
};
const shippingContainerColors = ["#ff701d", "#3f8fb0", "#b8453a", "#d9c24a", "#4e6a86"];
const houseColors = ["#ffd21f", "#1b9fe4", "#ff6f91", "#54c06a", "#ff8c42", "#efe6d2"];
const hexChannels = hex => [1, 3, 5].map(item => parseInt(hex.slice(item, item + 2), 16));
const mixMapColor = (from, to, amount) => {
  const items = hexChannels(from);
  const value = hexChannels(to);
  return `rgb(${items.map((item, index) => Math.round(item + (value[index] - item) * amount)).join(",")})`;
};
const streetOrange = "#ff8a1f";

export { blockPositions, blockStepX, blockStepY, blockStyles, buildingLift, connections, hexChannels, houseColors, mixMapColor, raisedBlocks, shippingContainerColors, streetOrange }
