#!/usr/bin/env node
// Mints a fresh admin link (365 days) from the HMAC_KEYS secret, locally.
// The key is read from the environment and never written anywhere:
//
//   HMAC_KEYS='{"1":"..."}' node worker/notes/scripts/admin-link.mjs
//
// Same algorithm as src/sign.ts (a test pins that the two agree):
// token = "<newestVersion>.<expiryEpochSeconds>.<base64url HMAC-SHA256 of "admin:all:<version>:<expiry>">".
import { createHmac } from 'node:crypto'

const PUBLIC_BASE = process.env.PUBLIC_BASE ?? 'https://notes-api.alephco.io'
const TTL_DAYS = 365

export function mintAdminToken(hmacKeys, nowMs = Date.now()) {
  let keys
  try {
    keys = JSON.parse(hmacKeys)
  } catch {
    throw new Error('HMAC_KEYS is not valid JSON')
  }
  const versions = Object.keys(keys ?? {}).filter((v) => /^\d+$/.test(v))
  if (versions.length === 0) throw new Error('HMAC_KEYS has no numbered keys')
  const version = versions.sort((a, b) => Number(b) - Number(a))[0]
  const expiry = Math.floor(nowMs / 1000) + TTL_DAYS * 86_400
  const sig = createHmac('sha256', String(keys[version])).update(`admin:all:${version}:${expiry}`).digest('base64url')
  return `${version}.${expiry}.${sig}`
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (!process.env.HMAC_KEYS) {
    console.error('admin-link: set HMAC_KEYS in the environment (JSON, e.g. {"1":"..."}).')
    process.exit(1)
  }
  try {
    console.log(`${PUBLIC_BASE}/admin?t=${mintAdminToken(process.env.HMAC_KEYS)}`)
  } catch (e) {
    console.error(`admin-link: ${e.message}`)
    process.exit(1)
  }
}
