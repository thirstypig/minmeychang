import type { Post } from './types'

/** Pure: builds the subject and plain-text body. The send itself lives in index.ts. */
export function buildNotification(
  post: Post,
  reviewUrl: string,
  photoUrl: string | null,
): { subject: string; text: string } {
  const subject = post.removalRequest ? `Removal request from ${post.name}` : `New note for Min Mey from ${post.name}`
  const lines = [
    post.removalRequest ? 'Someone asked to remove their post.' : 'A new note is waiting for your approval.',
    '',
    `From: ${post.name}`,
    `Relationship: ${post.relation}`,
    '',
    post.message,
    '',
  ]
  if (photoUrl) lines.push(`Photo: ${photoUrl}`, '')
  lines.push(`Review it (approve or reject): ${reviewUrl}`, '', 'Nothing is shown on the site until you approve it.')
  return { subject, text: lines.join('\n') }
}
