import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, extname, sep } from 'node:path'

// CLAUDE.md, "Architecture rules": code outside src/features/<name>/ may
// import a feature only through its index. Reaching into its files couples
// the two and defeats the point of the folder (docs/decisions.md).

const ROOTS = ['src', 'tests', 'scripts']
const EXT = new Set(['.ts', '.astro', '.mjs'])
// An import or re-export path that goes into features/<name>/<something>.
const DEEP = /(?:from|import)\s*\(?\s*['"]([^'"]*features\/([\w-]+)\/([^'"]+))['"]/g

function walk(dir: string): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry)
    if (entry === 'node_modules') return []
    return statSync(path).isDirectory() ? walk(path) : EXT.has(extname(path)) ? [path] : []
  })
}

/** Imports in `source` (a file at `file`) that reach past a feature's index. */
export function deepImports(file: string, source: string): string[] {
  const out: string[] = []
  for (const m of source.matchAll(DEEP)) {
    const [, spec, feature, rest] = m
    const inside = file.split(sep).join('/').includes(`src/features/${feature}/`)
    const isIndex = /^index(\.(ts|js|mjs))?$/.test(rest!)
    if (!inside && !isIndex) out.push(`${file}: ${spec}`)
  }
  return out
}

describe('feature boundaries', () => {
  it('flags a deep import and allows the index (positive control)', () => {
    expect(deepImports('src/pages/x.astro', "import A from '../features/numerology/Numerology.astro'")).toHaveLength(1)
    expect(deepImports('src/pages/x.astro', "import { A } from '../features/numerology'")).toEqual([])
    expect(deepImports('src/pages/x.astro', "import { A } from '../features/numerology/index'")).toEqual([])
    expect(deepImports('src/features/numerology/index.ts', "export * from './numerology'")).toEqual([])
  })

  it('no file reaches into a feature past its index', () => {
    // This file holds deep-import strings on purpose, as the positive control.
    const self = join('tests', 'architecture', 'feature-boundaries.test.ts')
    const found = ROOTS.flatMap(walk)
      .filter((f) => f !== self)
      .flatMap((f) => deepImports(f, readFileSync(f, 'utf8')))
    expect(found, found.join('\n')).toEqual([])
  })

  // Pilot (2026-11-30): Numerology is the first feature folder. Its old
  // locations must be gone, or two copies drift apart.
  it('numerology lives only in its feature folder', () => {
    expect(existsSync('src/features/numerology/index.ts')).toBe(true)
    expect(existsSync('src/data/numerology.ts')).toBe(false)
    expect(existsSync('src/components/Numerology.astro')).toBe(false)
  })
})
