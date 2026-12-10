import { shallowRef } from 'vue'
import { createEventHook, useWebSocket } from '@vueuse/core'
import { bulletFrame, decodeFrame, joinChannelFrame, setNameFrame } from './chatProtocol.js'
import { usePreferences } from './usePreferences.js'

// Production chat server: anything sent from a dev build reaches real viewers.
const WS_URL = 'wss://live.oktw.one/ws'

const { nickname } = usePreferences()

// App-wide chat state; components subscribe to what they need, so the player never re-renders.
const channel = shallowRef(null)
const ready = shallowRef(false)
const viewerCount = shallowRef(0)
const selfIds = new Set()
const bullets = createEventHook()
let sequence = 0

// After a channel switch the previous socket can still close or deliver late;
// VueUse forwards those callbacks too, so ignore anything from a socket that is no longer current.
const isCurrent = (socket) => socket === ws.ws.value

const ws = useWebSocket(WS_URL, {
  immediate: false,
  autoClose: true,
  autoReconnect: { retries: Infinity, delay: 2000 },
  onConnected(socket) {
    socket.send(setNameFrame(nickname.value))
    socket.send(joinChannelFrame(channel.value))
    ready.value = true
  },
  onDisconnected(socket) {
    if (isCurrent(socket)) ready.value = false
  },
  onError(socket, error) {
    console.error(error)
    if (isCurrent(socket)) ready.value = false
  },
  onMessage(socket, event) {
    if (!isCurrent(socket)) return
    const data = decodeFrame(event.data)
    if (!data) return
    if ('nowViewerCount' in data && data.uuid) {
      selfIds.add(data.uuid)
      viewerCount.value = data.nowViewerCount
    }
    if (data.type === 'bulletScreenMessage') {
      bullets.trigger({
        id: ++sequence,
        author: String(data.sentFrom ?? ''),
        text: String(data.msg ?? ''),
        isSelf: selfIds.has(data.uuid),
        receivedAt: Date.now()
      })
    }
  }
})

function connect(name) {
  if (channel.value === name && ws.status.value !== 'CLOSED') return
  disconnect()
  channel.value = name
  ws.open()
}

function disconnect() {
  ws.close()
  channel.value = null
  ready.value = false
  viewerCount.value = 0
  selfIds.clear()
}

function setNickname(name) {
  nickname.value = name
  if (ready.value) ws.send(setNameFrame(name))
}

function sendMessage(text) {
  if (ready.value) ws.send(bulletFrame(text))
}

export function useChat() {
  return {
    ready,
    viewerCount,
    nickname,
    onBullet: bullets.on,
    connect,
    disconnect,
    setNickname,
    sendMessage
  }
}
