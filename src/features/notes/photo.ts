// Photo preparation for a note: any browser-decodable image becomes a JPEG
// whose longest side is at most 1600 px and whose size fits the server's cap.

const QUALITIES = [0.85, 0.7]

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
}

/** Null when the browser cannot decode the image, or it stays over `maxBytes`
 *  at quality 0.7. */
export async function resizeToJpeg(file: Blob, maxSide = 1600, maxBytes = 2_000_000): Promise<Blob | null> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    return null
  }
  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    // JPEG has no alpha: paint white first so transparent PNGs do not turn black.
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    for (const q of QUALITIES) {
      const blob = await toBlob(canvas, q)
      if (blob && blob.type === 'image/jpeg' && blob.size <= maxBytes) return blob
    }
    return null
  } finally {
    bitmap.close()
  }
}
