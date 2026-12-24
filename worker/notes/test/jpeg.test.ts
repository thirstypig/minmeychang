import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { stripJpegMetadata } from '../src/jpeg'

const fixture = new Uint8Array(readFileSync(new URL('./fixtures/gps.jpg', import.meta.url)))
const has = (b: Uint8Array, s: string) => Buffer.from(b).includes(Buffer.from(s, 'latin1'))

describe('stripJpegMetadata', () => {
  it("the fixture contains 'GPS' bytes before and none after", () => {
    expect(has(fixture, 'GPS')).toBe(true)
    const out = stripJpegMetadata(fixture)
    expect(has(out, 'GPS')).toBe(false)
    expect(has(out, 'Exif')).toBe(false)
  })
  it('the output still starts with FFD8 and ends with FFD9', () => {
    const out = stripJpegMetadata(fixture)
    expect([out[0], out[1]]).toEqual([0xff, 0xd8])
    expect([out[out.length - 2], out[out.length - 1]]).toEqual([0xff, 0xd9])
  })
  it('keeps APP0 (JFIF)', () => {
    expect(has(stripJpegMetadata(fixture), 'JFIF')).toBe(true)
  })
  it('throws on a PNG', () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0])
    expect(() => stripJpegMetadata(png)).toThrow()
  })
})
