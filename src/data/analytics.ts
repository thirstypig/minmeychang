// Google Analytics 4 (James, 2026-12-23). The site had no tracking before; see
// docs/decisions.md. Replace GA4_MEASUREMENT_ID with the property's real
// Measurement ID (Admin → Data streams → the web stream) to switch the tag and
// the footer notice on. A Measurement ID is not a secret: every page that loads
// the tag carries it in plain HTML.
//
// Nothing a visitor types is sent: the tag records page addresses and Enhanced
// Measurement events only, and the Numerology reader never writes the number
// or the passphrase into the address (tests/e2e/analytics.spec.ts).

export const GA4_PLACEHOLDER = 'G-XXXXXXXXXX'

export const GA4_MEASUREMENT_ID: string = 'G-0K4Z93TV79'

/** The ID if it is a real GA4 Measurement ID, otherwise null (tag off). */
export function measurementIdOrNull(id: string): string | null {
  if (id === GA4_PLACEHOLDER) return null
  return /^G-[A-Z0-9]{6,12}$/.test(id) ? id : null
}

/** Only these hosts report to GA, so local dev, `astro preview` and the CI
 *  browser tests never send visits to the real property. */
export const PRODUCTION_HOSTS = ['minmeychang.com', 'www.minmeychang.com']

export function gtagScriptSrc(id: string): string {
  return `https://www.googletagmanager.com/gtag/js?id=${id}`
}

export const analyticsId = measurementIdOrNull(GA4_MEASUREMENT_ID)

if (analyticsId === null && GA4_MEASUREMENT_ID !== GA4_PLACEHOLDER) {
  // A typo here would otherwise switch analytics off with no sign anywhere.
  console.warn(`[analytics] "${GA4_MEASUREMENT_ID}" is not a GA4 Measurement ID; the tag is off.`)
}
