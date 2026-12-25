import type { PostStore } from './store'
import { verifyLink } from './sign'
import { LIMITS } from './validate'
import type { Post, PostStatus, R2Like } from './types'

export type Action = 'approve' | 'reject' | 'remove'
export type Auth = { t?: string | null; a?: string | null }

export type ReviewDeps = {
  store: PostStore
  photos: R2Like
  keys: Record<string, string>
  now(): Date
  dispatch(): Promise<{ ok: boolean }>
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

function page(title: string, body: string, status = 200): Response {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title></head><body style="font-family:system-ui,sans-serif;max-width:40rem;margin:0 auto;padding:1rem;line-height:1.5;font-size:18px">${body}</body></html>`
  return new Response(html, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
  })
}

const message = (title: string, text: string, status: number) =>
  page(title, `<h1 style="font-size:1.4rem">${esc(title)}</h1><p>${esc(text)}</p>`, status)

export async function authorized(id: string, auth: Auth, deps: ReviewDeps): Promise<boolean> {
  const now = deps.now()
  if (auth.t && (await verifyLink(auth.t, 'review', id, deps.keys, now))) return true
  if (auth.a && (await verifyLink(auth.a, 'admin', 'all', deps.keys, now))) return true
  return false
}

const query = (auth: Auth) => (auth.a ? `a=${encodeURIComponent(auth.a)}` : `t=${encodeURIComponent(auth.t ?? '')}`)

const btn = (color: string) =>
  `font:inherit;padding:.7rem 1.2rem;margin:.3rem .3rem .3rem 0;border:0;border-radius:.4rem;color:#fff;background:${color};min-height:44px`

function form(id: string, action: Action, label: string, color: string, auth: Auth): string {
  return `<form method="post" action="/review/${esc(id)}/${action}?${esc(query(auth))}" style="display:inline"><button type="submit" style="${btn(color)}">${esc(label)}</button></form>`
}

export function actionsFor(p: Post): Action[] {
  if (p.status === 'pending') return p.removalRequest ? ['reject'] : ['approve', 'reject']
  if (p.status === 'approved') return ['remove']
  return []
}

const LABEL: Record<Action, [string, string]> = {
  approve: ['Approve', '#1a6b2f'],
  reject: ['Reject', '#8a1c1c'],
  remove: ['Remove from the page', '#8a1c1c'],
}

function replyForm(p: Post, auth: Auth): string {
  return `<form method="post" action="/review/${esc(p.id)}/reply?${esc(query(auth))}" style="margin-top:.6rem"><label for="reply-${esc(p.id)}"><strong>Reply from the family</strong></label><textarea id="reply-${esc(p.id)}" name="reply" rows="4" maxlength="${LIMITS.message}" style="display:block;width:100%;box-sizing:border-box;font:inherit;margin:.3rem 0">${esc(p.reply ?? '')}</textarea><button type="submit" style="${btn('#1a4f8a')}">Save reply</button></form>`
}

function postBlock(p: Post, auth: Auth, withPhotoUrl: string | null): string {
  const buttons = actionsFor(p)
    .map((a) => form(p.id, a, p.removalRequest && a === 'reject' ? 'Mark handled' : LABEL[a][0], LABEL[a][1], auth))
    .join('')
  return `<section style="border:1px solid #888;border-radius:.5rem;padding:.8rem;margin:1rem 0">
<p style="margin:0"><strong>${esc(p.name)}</strong> &middot; ${esc(p.relation)}<br><small>${esc(p.created)} &middot; ${esc(p.status)}${p.removalRequest ? ' &middot; REMOVAL REQUEST' : ''}</small></p>
<p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(p.message)}</p>
${withPhotoUrl ? `<p><img src="${esc(withPhotoUrl)}" alt="Photo sent with the note" style="max-width:100%;height:auto"></p>` : ''}
${buttons}${p.status === 'approved' && !p.removalRequest ? replyForm(p, auth) : ''}</section>`
}

export async function handleReviewPage(id: string, auth: Auth, deps: ReviewDeps): Promise<Response> {
  if (!(await authorized(id, auth, deps))) return message('Link not valid', 'This link is invalid or has expired.', 403)
  const p = await deps.store.get(id)
  if (!p) return message('Not found', 'That post no longer exists.', 404)
  const photo = p.photoKey ? `/review/${encodeURIComponent(id)}/photo?${query(auth)}` : null
  return page('Review note', `<h1 style="font-size:1.4rem">Review note</h1>${postBlock(p, auth, photo)}`)
}

export async function handleReviewPhoto(id: string, auth: Auth, deps: ReviewDeps): Promise<Response> {
  if (!(await authorized(id, auth, deps))) return new Response('Forbidden', { status: 403 })
  const p = await deps.store.get(id)
  if (!p?.photoKey) return new Response('Not found', { status: 404 })
  const obj = await deps.photos.get(p.photoKey)
  if (!obj) return new Response('Not found', { status: 404 })
  return new Response(obj.body, {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, no-store' },
  })
}

const NEXT: Record<Action, PostStatus> = { approve: 'approved', reject: 'rejected', remove: 'removed' }

export async function handleAction(id: string, action: Action, auth: Auth, deps: ReviewDeps): Promise<Response> {
  if (!(await authorized(id, auth, deps))) return message('Link not valid', 'This link is invalid or has expired.', 403)
  const p = await deps.store.get(id)
  if (!p) return message('Not found', 'That post no longer exists.', 404)
  // A second tap on the same button cancels the first request and arrives once the first has landed: say so kindly.
  if (p.status === NEXT[action]) {
    const done = action === 'reject' && p.removalRequest ? 'handled' : NEXT[action]
    return message(`Already ${done}`, 'Nothing more to do.', 200)
  }
  if (!actionsFor(p).includes(action)) {
    return message('Nothing changed', `This post is already ${p.status}, so that action does not apply.`, 409)
  }
  await deps.store.setStatus(id, NEXT[action], deps.now().toISOString())
  console.log(`notes: ${id} -> ${NEXT[action]}`)
  if (action === 'reject') {
    return message(p.removalRequest ? 'Marked handled' : 'Rejected', 'It will never be shown.', 200)
  }
  let started = false
  try {
    started = (await deps.dispatch()).ok
  } catch (e) {
    console.error(`notes: dispatch threw (${e instanceof Error ? e.message : String(e)})`)
  }
  return message(action === 'approve' ? 'Approved' : 'Removed', rebuildNote(started), 200)
}

const rebuildNote = (started: boolean) =>
  started
    ? 'The page will update in a few minutes.'
    : 'The site did not start rebuilding; it will catch up at the next update.'

/** Saves, changes or (with empty text) deletes the family's reply to an approved note, then rebuilds the site. */
export async function handleReply(id: string, auth: Auth, text: string, deps: ReviewDeps): Promise<Response> {
  if (!(await authorized(id, auth, deps))) return message('Link not valid', 'This link is invalid or has expired.', 403)
  const p = await deps.store.get(id)
  if (!p) return message('Not found', 'That post no longer exists.', 404)
  if (p.status !== 'approved' || p.removalRequest) {
    return message('Nothing changed', 'Only an approved note can have a reply.', 409)
  }
  // Browsers send a line break as CRLF; count and store it as one character, as validatePost does.
  const reply = text.replace(/\r\n?/g, '\n').trim()
  if (reply.length > LIMITS.message) return message('Reply too long', `A reply can be at most ${LIMITS.message} characters.`, 400)
  await deps.store.setReply(id, reply || null, reply ? deps.now().toISOString() : null)
  console.log(`notes: ${id} reply ${reply ? 'saved' : 'deleted'}`)
  let started = false
  try {
    started = (await deps.dispatch()).ok
  } catch (e) {
    console.error(`notes: dispatch threw (${e instanceof Error ? e.message : String(e)})`)
  }
  return message(reply ? 'Reply saved.' : 'Reply deleted.', rebuildNote(started), 200)
}

export async function handleAdminPage(auth: Auth, deps: ReviewDeps): Promise<Response> {
  if (!auth.a || !(await verifyLink(auth.a, 'admin', 'all', deps.keys, deps.now()))) {
    return message('Link not valid', 'This link is invalid or has expired.', 403)
  }
  const [pending, approved] = await Promise.all([deps.store.listByStatus('pending'), deps.store.listByStatus('approved')])
  const section = (title: string, posts: Post[]) =>
    `<h2 style="font-size:1.2rem">${title} (${posts.length})</h2>${posts.map((p) => postBlock(p, auth, p.photoKey ? `/review/${encodeURIComponent(p.id)}/photo?${query(auth)}` : null)).join('') || '<p>None.</p>'}`
  return page('Notes admin', `<h1 style="font-size:1.4rem">Notes admin</h1>${section('Pending', pending)}${section('Approved', approved)}`)
}
