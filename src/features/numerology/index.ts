// Public API of the Numerology feature (her number reading, 號碼學).
// Import from here, never from the files inside this folder; see
// tests/architecture/feature-boundaries.test.ts and docs/decisions.md.
//
// Two pages use it (2026-11-30): the public reference page /numerology
// (NumerologyReference) and the hidden /numbers page, which shows the full
// method and reader (Numerology) behind a passphrase (NumerologyGate).
export * from './numerology'
export { default as Numerology } from './Numerology.astro'
export { default as NumerologyReference } from './Reference.astro'
export { default as NumerologyGate } from './Gate.astro'
