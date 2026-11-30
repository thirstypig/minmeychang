// Public API of the Numerology feature (her number reading, 號碼學).
// Import from here, never from the files inside this folder; see
// tests/architecture/feature-boundaries.test.ts and docs/decisions.md.
export * from './numerology'
export { default as Numerology } from './Numerology.astro'
