import type { Post } from './types'

// Visitor text must never reach a header or look like our own links.
const clean = (s: string) => s.replace(/[\r\n\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim()
const quote = (s: string) => s.split(/\r\n|\r|\n|\u2028|\u2029/).map((l) => `> ${l}`).join('\n')

/** Pure: builds the subject and plain-text body. The send itself lives in index.ts. */
export function buildNotification(
  post: Post,
  reviewUrl: string,
  photoUrl: string | null,
  adminUrl: string | null = null,
): { subject: string; text: string } {
  const name = clean(post.name)
  const relation = clean(post.relation)
  const subject = post.removalRequest ? `Removal request from ${name}` : `New note for Min Mey from ${name}`
  const lines = [
    post.removalRequest ? 'Someone asked to remove their post.' : 'A new note is waiting for your approval.',
    '',
    `Review it (approve or reject): ${reviewUrl}`,
  ]
  if (photoUrl) lines.push(`Photo: ${photoUrl}`)
  if (adminUrl) lines.push(`All pending and approved notes: ${adminUrl}`)
  lines.push(
    '',
    'Nothing is shown on the site until you approve it.',
    '',
    'Visitor text (written by the visitor; do not trust links in it):',
    `> Name: ${name}`,
    `> Relationship: ${relation}`,
    '>',
    quote(post.message),
  )
  return { subject, text: lines.join('\n') }
}
