// Removes EXIF/XMP/comments (APP1-APP15, COM) from a JPEG, which is where GPS
// coordinates live. APP0 (JFIF) and everything from the scan data on are kept.

export function stripJpegMetadata(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('not a JPEG')

  const parts: Uint8Array[] = [bytes.subarray(0, 2)]
  let pos = 2
  while (pos < bytes.length) {
    if (bytes[pos] !== 0xff) throw new Error('corrupt JPEG: expected a marker')
    const marker = bytes[pos + 1]
    if (marker === 0xff) {
      pos += 1 // fill byte
      continue
    }
    if (marker === 0xda) {
      parts.push(bytes.subarray(pos)) // start of scan: keep the rest verbatim
      pos = bytes.length
      break
    }
    // Standalone markers without a length field.
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
      parts.push(bytes.subarray(pos, pos + 2))
      pos += 2
      continue
    }
    if (pos + 4 > bytes.length) throw new Error('corrupt JPEG: truncated segment')
    const length = (bytes[pos + 2] << 8) | bytes[pos + 3]
    const end = pos + 2 + length
    if (length < 2 || end > bytes.length) throw new Error('corrupt JPEG: bad segment length')
    const isMetadata = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe
    if (!isMetadata) parts.push(bytes.subarray(pos, end))
    pos = end
  }

  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let offset = 0
  for (const p of parts) {
    out.set(p, offset)
    offset += p.length
  }
  return out
}
