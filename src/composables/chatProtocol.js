// Chat WebSocket wire format. Always build frames with JSON.stringify:
// interpolating user text into a JSON string breaks on quotes and lets users inject fields.

const frame = (method, fields) => JSON.stringify({ method, ...fields })

export const setNameFrame = (name) => frame('setName', { name })
export const joinChannelFrame = (channelName) => frame('joinChannel', { channelName })
export const bulletFrame = (msg) => frame('sendBulletMessage', { msg })

/** Parses a server frame into an object; other JSON values and invalid JSON give null. */
export function decodeFrame(raw) {
  try {
    const data = JSON.parse(raw)
    return data && typeof data === 'object' && !Array.isArray(data) ? data : null
  } catch {
    return null
  }
}
