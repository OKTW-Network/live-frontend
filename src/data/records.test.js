import { describe, it, expect } from 'vitest'
import { indexMedia, parseRecord, parseRecordList } from './records.js'

const entry = (filename, size = '1024') => ({
  format: { filename: `/data/record/${filename}`, duration: '3661.5', size }
})

describe('parseRecord', () => {
  it('reads streamer and publish time from the filename', () => {
    const record = parseRecord(entry('cute_panda-1698758357.flv').format, '/record')
    expect(record).toMatchObject({ streamer: 'cute_panda', slug: 'cute_panda-1698758357' })
    expect(record.publishTime.getTime()).toBe(1698758357000)
  })

  it('keeps dashes inside the streamer name', () => {
    expect(parseRecord(entry('jimchen5209-test-1698758357.flv').format).streamer).toBe(
      'jimchen5209-test'
    )
  })

  it('points flv recordings at the mp4 file', () => {
    expect(parseRecord(entry('cute_panda-1698758357.flv').format, '/record').src).toBe(
      '/record/cute_panda-1698758357.mp4'
    )
  })
})

describe('parseRecordList', () => {
  it('drops zero-byte and format-less entries and sorts oldest first', () => {
    const list = [
      entry('b-1700000000.flv'),
      entry('a-1600000000.flv'),
      entry('c-1650000000.flv', '0'),
      { error: 'probe failed' }
    ]
    expect(parseRecordList(list).map((record) => record.streamer)).toEqual(['a', 'b'])
  })
})

describe('indexMedia', () => {
  it('groups media by streamer', () => {
    const records = parseRecordList([
      entry('a-1600000000.flv'),
      entry('a-1700000000.flv'),
      entry('b-1650000000.flv')
    ])
    expect(indexMedia(records).byStreamer.get('a')).toHaveLength(2)
  })
})
