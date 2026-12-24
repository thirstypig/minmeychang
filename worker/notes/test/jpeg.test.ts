import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { stripJpegMetadata } from '../src/jpeg'

const fixture = new Uint8Array(readFileSync(new URL('./fixtures/gps.jpg', import.meta.url)))
const has = (b: Uint8Array, s: string) => Buffer.from(b).includes(Buffer.from(s, 'latin1'))

describe('stripJpegMetadata', () => {
  it("the fixture contains 'GPS' bytes before and none after", () => {
    expect(has(fixture, 'GPS')).toBe(true)
    expect(has(fixture, 'Exif\0\0')).toBe(true)
    // GPS IFD pointer tag (0x8825) in the EXIF directory, either byte order.
    expect(has(fixture, '\x88\x25') || has(fixture, '\x25\x88')).toBe(true)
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

  it('drops an EXIF-bearing JPEG appended after EOI', () => {
    const out = stripJpegMetadata(concat(stripJpegMetadata(fixture), fixture))
    expect(has(out, 'GPS')).toBe(false)
    expect(has(out, 'Exif')).toBe(false)
    expect(out.length).toBe(stripJpegMetadata(fixture).length)
  })
  it('drops an APP1 segment placed between two scans', () => {
    const clean = stripJpegMetadata(fixture)
    const sos = indexOfBytes(clean, [0xff, 0xda])
    const scan = clean.subarray(sos, clean.length - 2)
    const app1 = new Uint8Array([0xff, 0xe1, 0x00, 0x0b, ...Buffer.from('Exif\0\0GPS', 'latin1')])
    const two = concat(clean.subarray(0, clean.length - 2), app1, scan, new Uint8Array([0xff, 0xd9]))
    expect(has(two, 'GPS')).toBe(true)
    const out = stripJpegMetadata(two)
    expect(has(out, 'GPS')).toBe(false)
    expect(out.length).toBe(two.length - app1.length)
  })
  it('ends exactly in FFD9 even with trailing bytes', () => {
    const out = stripJpegMetadata(concat(fixture, new Uint8Array([1, 2, 3])))
    expect([out[out.length - 2], out[out.length - 1]]).toEqual([0xff, 0xd9])
  })
  it('throws when the end-of-image marker is missing', () => {
    expect(() => stripJpegMetadata(fixture.subarray(0, fixture.length - 2))).toThrow()
  })
})

function concat(...arrs: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(arrs.reduce((n, a) => n + a.length, 0))
  let o = 0
  for (const a of arrs) {
    out.set(a, o)
    o += a.length
  }
  return out
}

function indexOfBytes(b: Uint8Array, pat: number[]): number {
  return Buffer.from(b).indexOf(Buffer.from(pat))
}
