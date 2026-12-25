// Removes EXIF/XMP/comments (APP1-APP15, COM) from a JPEG, which is where GPS
// coordinates live. APP0 (JFIF) and everything from the scan data on are kept.

export function stripJpegMetadata(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('not a JPEG')

  const parts: Uint8Array[] = [bytes.subarray(0, 2)]
  let pos = 2
  let sawEoi = false
  while (pos < bytes.length) {
    if (bytes[pos] !== 0xff) throw new Error('corrupt JPEG: expected a marker')
    const marker = bytes[pos + 1]
    if (marker === 0xff) {
      pos += 1 // fill byte
      continue
    }
    if (marker === 0xd9) {
      parts.push(bytes.subarray(pos, pos + 2)) // EOI: keep it, discard anything after
      sawEoi = true
      break
    }
    // Standalone markers without a length field.
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      parts.push(bytes.subarray(pos, pos + 2))
      pos += 2
      continue
    }
    if (pos + 4 > bytes.length) throw new Error('corrupt JPEG: truncated segment')
    const length = (bytes[pos + 2] << 8) | bytes[pos + 3]
    const end = pos + 2 + length
    if (length < 2 || end > bytes.length) throw new Error('corrupt JPEG: bad segment length')
    const isMetadata = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe
    if (marker === 0xda) {
      // Start of scan: keep the header and the entropy-coded data up to the next
      // real marker (FF00 stuffing, restart markers and fill bytes are data).
      let scanEnd = end
      while (scanEnd < bytes.length) {
        if (bytes[scanEnd] === 0xff) {
          const next = bytes[scanEnd + 1]
          if (next === undefined) throw new Error('corrupt JPEG: truncated scan')
          if (next !== 0x00 && next !== 0xff && !(next >= 0xd0 && next <= 0xd7)) break
          scanEnd += next === 0xff ? 1 : 2
        } else {
          scanEnd += 1
        }
      }
      parts.push(bytes.subarray(pos, scanEnd))
      pos = scanEnd
      continue
    }
    if (!isMetadata) parts.push(bytes.subarray(pos, end))
    pos = end
  }
  if (!sawEoi) throw new Error('corrupt JPEG: missing end-of-image marker')

  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let offset = 0
  for (const p of parts) {
    out.set(p, offset)
    offset += p.length
  }
  return out
}
