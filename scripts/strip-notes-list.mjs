// Removes the content of every element carrying a `data-notes-list` attribute from built HTML.
// verify-no-notes.mjs runs on the production build, which has approved visitor notes built into
// /notes; a visitor may legitimately quote a sentence that is also a research note, and that is
// not a leak. Only that element's content is skipped, never the whole page.

export function stripNotesList(html) {
  const open = /<(\w+)\b[^>]*\sdata-notes-list(?=[\s>=/])[^>]*>/gi
  let out = ''
  let last = 0
  let m
  while ((m = open.exec(html))) {
    const tag = m[1].toLowerCase()
    const start = m.index + m[0].length
    const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi')
    re.lastIndex = start
    let depth = 1
    let end = html.length
    let t
    while ((t = re.exec(html))) {
      depth += t[1] ? -1 : /\/>$/.test(t[0]) ? 0 : 1
      if (depth === 0) {
        end = t.index
        break
      }
    }
    out += html.slice(last, start)
    last = end
    open.lastIndex = end
  }
  return out + html.slice(last)
}
