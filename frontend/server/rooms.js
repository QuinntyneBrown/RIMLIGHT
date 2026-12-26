// The room server behind Online. It runs the same lobby and match authority a hosting page does,
// and speaks the protocol of src/online/transports/socket.js at /ws. See issue 137.

import {WebSocketServer} from 'ws'
import {PageLobbyAuthority} from '../src/online/host/lobby.js'
import {codeAlphabet, codeLength, roomLimits} from '../src/online/protocol/fields.js'
import {parseRoomClientMessage} from '../src/online/protocol/requests.js'

const maxRooms = 200
const maxSockets = 500
const maxListedRooms = 60
const tickMs = 8
// A socket must ask for a room or the list soon after it opens.
const helloTimeoutMs = 10e3
// A socket that answers no ping for one whole interval has gone.
const heartbeatMs = 15e3
// Skip a picture for a client that is this far behind. The next one replaces it.
const maxQueuedBytes = 256 * 1024

const randomWord = () => crypto.getRandomValues(new Uint32Array(1))[0]

// Accept browsers only from the page this server sent them. Other clients send no origin.
function sameOrigin({headers}) {
  if (headers.origin === undefined) return true
  try {
    return new URL(headers.origin).host === new URL('http://' + headers.host).host
  } catch {
    return false
  }
}

export function createRoomServer({now = () => performance.now(), random = randomWord} = {}) {
  const rooms = new Map()
  const sockets = new WebSocketServer({noServer: true, maxPayload: 64 * 1024})
  let ticker = null

  function close(code, room) {
    rooms.delete(code)
    room.close('That game is over.')
    if (!rooms.size) {
      clearInterval(ticker)
      ticker = null
    }
  }

  function tick() {
    for (const [code, room] of rooms) {
      try {
        room.update()
        if (room.abandoned || room.emptyFor(roomLimits.resumeMs)) close(code, room)
      } catch (error) {
        // One broken game must not take the others down.
        console.error('Room ' + code + ' failed:', error)
        close(code, room)
      }
    }
  }

  function open(isPublic) {
    if (rooms.size >= maxRooms) return null
    let code
    do {
      code = Array.from({length: codeLength}, () => codeAlphabet[random() % codeAlphabet.length]).join('')
    } while (rooms.has(code))
    const room = new PageLobbyAuthority({code, isPublic, now, random})
    rooms.set(code, room)
    ticker ??= setInterval(tick, tickMs)
    return room
  }

  // Public rooms, those with a free seat first and then the fullest.
  const listed = () => [...rooms.values()]
    .filter(room => room.lobby.isPublic && !room.abandoned)
    .sort((left, right) => right.joinable - left.joinable || right.summary().players - left.summary().players)

  function find(want) {
    if (want.kind === 'create') return open(want.isPublic)
    if (want.kind === 'quick') return listed().find(room => room.joinable) ?? open(true)
    return rooms.get(want.code.toUpperCase()) ?? null
  }

  function accept(socket, address) {
    let room = null
    let id = null
    const port = {
      send: text => { if (socket.readyState === socket.OPEN) socket.send(text) },
      frame: bytes => {
        if (socket.readyState === socket.OPEN && socket.bufferedAmount < maxQueuedBytes) socket.send(bytes)
      },
      close: () => socket.close(1000),
    }
    const refuse = (why, text) => {
      port.send(JSON.stringify({t: 'gone', why, text}))
      port.close()
    }
    let patience = setTimeout(() => socket.terminate(), helloTimeoutMs)

    function enter(hello) {
      const wanted = hello.want && find(hello.want)
      if (!wanted) {
        if (hello.want?.kind === 'join') return refuse('missing', `There is no game with the code ${hello.want.code.toUpperCase()}.`)
        return refuse('full', 'The server has no room for another game.')
      }
      id = wanted.connect(port, hello, address)
      if (id !== null) room = wanted
      else if (wanted.abandoned) close(wanted.lobby.code, wanted)
    }

    socket.on('message', (data, isBinary) => {
      if (socket.readyState !== socket.OPEN) return
      if (room) {
        if (isBinary) room.frame(id, new Uint8Array(data))
        else {
          const text = data.toString()
          room.message(id, text.length <= roomLimits.json ? text : null)
        }
        return
      }
      const message = isBinary ? null : parseRoomClientMessage(data.toString())
      if (message?.t === 'list') {
        port.send(JSON.stringify({t: 'rooms', rooms: listed().slice(0, maxListedRooms).map(open => open.summary())}))
      } else if (message?.t === 'hello') {
        clearTimeout(patience)
        patience = null
        enter(message)
      } else port.close()
    })
    socket.on('close', () => {
      clearTimeout(patience)
      room?.disconnect(id, port)
    })
    // The close event follows and releases the seat.
    socket.on('error', () => {})
    socket.alive = true
    socket.on('pong', () => { socket.alive = true })
  }

  const heartbeat = setInterval(() => {
    for (const socket of sockets.clients) {
      if (!socket.alive) socket.terminate()
      else {
        socket.alive = false
        socket.ping()
      }
    }
  }, heartbeatMs)
  heartbeat.unref()

  return {
    get size() { return rooms.size },
    // An http or https server's 'upgrade' listener.
    upgrade(request, socket, head) {
      const refuse = status => socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`)
      socket.on('error', () => socket.destroy())
      if (request.url.split('?')[0] !== '/ws') return refuse('404 Not Found')
      if (!sameOrigin(request)) return refuse('403 Forbidden')
      if (sockets.clients.size >= maxSockets) return refuse('503 Service Unavailable')
      sockets.handleUpgrade(request, socket, head, opened => accept(opened, request.socket.remoteAddress ?? ''))
    },
    close() {
      clearInterval(heartbeat)
      for (const [code, room] of rooms) close(code, room)
      for (const socket of sockets.clients) socket.terminate()
    },
  }
}
