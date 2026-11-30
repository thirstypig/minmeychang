// Folders whose text can reach a page carrying lang="zh-*". One list, used by
// scripts/build-font.mjs (to build the subset) and tests/fonts/coverage.test.ts
// (to check it), so the two can never scan different folders.
//
// Feature folders are included on purpose: Chinese text moved into a folder
// that neither scans would render as empty boxes while every test stayed green.
export const SCAN = [
  'src/content',
  'src/i18n',
  'src/data',
  'src/pages',
  'src/components',
  'src/features',
  'src/shared',
]
