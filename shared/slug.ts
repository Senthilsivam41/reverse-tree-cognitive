export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const PRIMITIVE_KEY_PATTERN = /^[a-z0-9]+(?:[-/][a-z0-9]+)*$/

export function slugify(value: string, maxLength = 60): string {
  const slug = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength)
    .replace(/-+$/g, '')
  return slug || 'topic'
}

export function normalizePrimitiveKey(value: string): string {
  return value
    .split('/')
    .map((part) => slugify(part, 60))
    .filter((part) => part.length > 0)
    .join('/')
}
