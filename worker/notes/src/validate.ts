export const LIMITS = { name: 60, relation: 80, message: 1500, photoBytes: 2_000_000 }

export type ValidationError = 'name' | 'relation' | 'message' | 'message-long' | 'consent' | 'photo' | 'honeypot'

export type ValidationResult =
  | { ok: true; value: { name: string; relation: string; message: string; removalRequest: boolean } }
  | { ok: false; errors: ValidationError[] }

export function validatePost(
  fields: Record<string, string>,
  photo: { type: string; size: number } | null,
): ValidationResult {
  // Browsers count a line break as one character for maxlength, but multipart form data carries CRLF.
  const clean = (v: string | undefined) => (v ?? '').replace(/\r\n?/g, '\n').trim()
  const name = clean(fields.name)
  const relation = clean(fields.relation)
  const message = clean(fields.message)
  const errors: ValidationError[] = []

  if (!name || name.length > LIMITS.name) errors.push('name')
  if (relation.length > LIMITS.relation) errors.push('relation')
  if (!message) errors.push('message')
  else if (message.length > LIMITS.message) errors.push('message-long')
  // A removal request is about an earlier note, so it needs no consent to show anything.
  const removal = fields.removal === 'yes'
  if (!removal && fields.consent !== 'yes') errors.push('consent')
  if ((fields.website ?? '') !== '') errors.push('honeypot')
  if (photo && (photo.type !== 'image/jpeg' || photo.size > LIMITS.photoBytes)) errors.push('photo')

  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, value: { name, relation, message, removalRequest: removal } }
}

export function detectLang(text: string): 'en' | 'zh-Hant' {
  return /[\u4e00-\u9fff]/.test(text) ? 'zh-Hant' : 'en'
}
