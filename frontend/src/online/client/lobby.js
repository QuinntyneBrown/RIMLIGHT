// Stream fragmentation, message assembly and page transport. See issues 113.

// Return a new lobby by merging the patch, appending a chat entry in arrival order with a 40-entry limit or updating only seats whose peers have ping samples.
function applyLobbyUpdate(lobby, message) {
  switch (message.t) {
    case "lobby":
      return {
        ...lobby,
        ...message.patch
      };
    case "chat":
      return {
        ...lobby,
        chat: [...lobby.chat, message.m].slice(-40)
      };
    case "pings":
      return {
        ...lobby,
        seats: lobby.seats.map(item => item.peer && item.peer in message.p ? {
          ...item,
          ping: message.p[item.peer]
        } : item)
      };
  }
}

export { applyLobbyUpdate }
