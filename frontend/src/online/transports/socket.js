// Network interval worker, timing adapters and WebSocket transport. See issues 111.

import { parseRoomHostMessage } from '../protocol/responses.js'
import { withRoomTimeout } from '../protocol/timeouts.js'

// Close a socket still waiting to open after 6000 ms and cancel the deadline on open or close.
const socketOpenTimeoutMs = 6e3;
// Allow 2500 ms for a rooms reply after sending the list request on an open socket.
const roomListTimeoutMs = 2500;
// Skip outbound binary frames when the socket already has at least 8192 bytes queued while allowing text on any open socket.
const frameBufferLimitBytes = 8 * 1024;
// Report the same error when the socket closes before opening, closes while awaiting the room list or misses the reply deadline.
const serverUnreachableMessage = "Cannot reach the game server.";
// Send each list request over a temporary socket that accepts only a decoded rooms reply and closes in a finally block, leaving live traffic on a separate connection.
function createWebSocketCarrier(url, scheduleTimeout2) {
  function connectSocket() {
    return new Promise((callback, callback2) => {
      const webSocket = new WebSocket(url);
      webSocket.binaryType = "arraybuffer";
      const callback3 = scheduleTimeout2(socketOpenTimeoutMs, () => webSocket.close());
      webSocket.onopen = () => {
        callback3();
        callback(webSocket);
      };
      webSocket.onclose = () => {
        callback3();
        callback2(new Error(serverUnreachableMessage));
      };
    });
  }
  return {
    kind: "ws",
    async rooms() {
      const socket = await connectSocket();
      const roomsReply = new Promise((callback, callback2) => {
        socket.onmessage = value => {
          const roomHostMessage = parseRoomHostMessage(value.data);
          if (roomHostMessage?.t === "rooms") {
            callback(roomHostMessage.rooms);
          }
        };
        socket.onclose = () => callback2(new Error(serverUnreachableMessage));
        socket.send('{"t":"list"}');
      });
      try {
        return await withRoomTimeout(roomsReply, roomListTimeoutMs, scheduleTimeout2, () => {
          throw new Error(serverUnreachableMessage);
        });
      } finally {
        socket.onclose = null;
        socket.close();
      }
    },
    async open(request, handlers) {
      const socket = await connectSocket();
      let closed = false;
      socket.onmessage = value => {
        if (!closed) {
          if (typeof value.data == "string") {
            handlers.text(value.data);
          } else {
            handlers.frame(new Uint8Array(value.data));
          }
        }
      };
      socket.onclose = () => {
        if (!closed) {
          closed = true;
          handlers.lost();
        }
      };
      return {
        send: value => {
          if (socket.readyState === socket.OPEN) {
            socket.send(value);
          }
        },
        frame: value => {
          if (socket.readyState === socket.OPEN && socket.bufferedAmount < frameBufferLimitBytes) {
            socket.send(value);
          }
        },
        close: () => {
          closed = true;
          socket.close(1e3);
        }
      };
    }
  };
}

export { createWebSocketCarrier }
