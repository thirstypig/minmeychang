import { describe, expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// This repo is public. Coordinates written into a text file (a comment, a doc,
// a todo, a test fixture) are invisible to every image-metadata guard, which
// reads image files, never text. This scans every tracked text file for a
// decimal latitude/longitude pair shaped like Southern California
// (3x.xxxx … 1xx.xxxx), on one line or split across two adjacent lines
// (the `kMDItemLatitude = …` / `kMDItemLongitude = …` layout), with or
// without a minus sign or N/W hemisphere letters.

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')

const TEXT = new Set([
  '.ts', '.mjs', '.js', '.astro', '.md', '.json', '.yml', '.yaml', '.css',
  '.html', '.txt', '.gitignore', '',
])
const SKIP = new Set(['package-lock.json'])

const LAT = /\b3[0-9]\.\d{4,}/
const LON = /(-\s*1[01][0-9]\.\d{4,}|\b1[01][0-9]\.\d{4,}\s*°?\s*W\b)/
const hasPair = (text: string) => {
  const lat = text.search(LAT)
  if (lat < 0) return false
  return LON.test(text.slice(lat))
}

function trackedTextFiles(): string[] {
  const out = execFileSync('git', ['ls-files', '-z'], { cwd: REPO, encoding: 'utf8' })
  return out
    .split('\0')
    .filter(Boolean)
    .filter((f) => !SKIP.has(f.split('/').pop()!))
    .filter((f) => TEXT.has(extname(f)))
}

describe('no tracked text file carries a lat/lon pair', () => {
  it('the pattern is not a no-op', () => {
    // Built by concatenation so this file does not trip its own scan.
    expect(hasPair('lat 34' + '.00001 / lon -118' + '.00001')).toBe(true)
    expect(hasPair('34' + '.00001 N, 118' + '.00001 W')).toBe(true)
    expect(hasPair('kMDItemLatitude = 34' + '.00001\nkMDItemLongitude = -118' + '.00001')).toBe(true)
    expect(hasPair('Council 1994–98 and 2000–04')).toBe(false)
    expect(hasPair('version 3' + '.12345 build 118')).toBe(false)
  })

  it('finds none', () => {
    const files = trackedTextFiles()
    expect(files.length).toBeGreaterThan(50)
    const hits: string[] = []
    for (const f of files) {
      const lines = readFileSync(join(REPO, f), 'utf8').split('\n')
      lines.forEach((line, i) => {
        const window = i + 1 < lines.length ? `${line}\n${lines[i + 1]}` : line
        if (hasPair(window)) hits.push(`${f}:${i + 1}`)
      })
    }
    expect(hits, 'Remove the coordinates; describe them instead.').toEqual([])
  })
})
