import { describe, it, expect } from 'vitest'
import { bulletFrame, decodeFrame, setNameFrame } from './chatProtocol.js'

describe('chat frames', () => {
  it('keeps quotes and backslashes inside the message', () => {
    const msg = 'say "hi" \\o/ ","method":"setName'
    expect(JSON.parse(bulletFrame(msg))).toEqual({ method: 'sendBulletMessage', msg })
  })

  it('cannot inject fields through the nickname', () => {
    expect(JSON.parse(setNameFrame('x","method":"joinChannel')).method).toBe('setName')
  })
})

describe('decodeFrame', () => {
  it('parses a server object', () => {
    expect(decodeFrame('{"type":"bulletScreenMessage","msg":"hi"}')).toEqual({
      type: 'bulletScreenMessage',
      msg: 'hi'
    })
  })

  it.each(['not json', '42', '[1,2]', 'null'])('rejects %s', (raw) => {
    expect(decodeFrame(raw)).toBeNull()
  })
})
