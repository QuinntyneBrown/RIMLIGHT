// Event, state and input packet formats. See issues 116.

import roomEventCodes from '../../data/online/codec/format/roomEventCodes.json' with {type:'json'}

const snapshotPacketTag = 83;
const inputPacketTag = 73;
const maxInputTicks = 32;
const minResendTicks = 10;
const noTimingSample = 127;

export { inputPacketTag, maxInputTicks, minResendTicks, noTimingSample, roomEventCodes, snapshotPacketTag }
