/**
 * URL Slug Utility Functions
 *
 * Generates SEO-friendly URL slugs from titles and handles
 * slug sanitation, validation, and conflict checking.
 */

/**
 * Stop words that should be removed from slugs
 */
const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'is', 'are', 'was', 'were',
  'be', 'been', 'being', 'to', 'of', 'in', 'for', 'on', 'at', 'by',
  'with', 'from', 'up', 'about', 'into', 'over', 'after', 'beneath',
  'under', 'above', 'below', 'down', 'out', 'off', 'once', 'here',
  'there', 'when', 'where', 'why', 'how', 'all', 'any', 'both',
  'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no',
  'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very',
  'can', 'will', 'just', 'should', 'now', 'd', 'll', 'm', 're', 's',
  't', 've'
])

/**
 * Generate an SEO-friendly URL slug from a title string
 *
 * @param title The page/post title to convert to a slug
 * @param options Configuration options
 * @returns A clean, SEO-friendly slug string
 */
export function generateSlug(title: string, options: {
  maxLength?: number
  removeStopWords?: boolean
}): string {
  if (!title) return ''

  // 1. Force all characters to lowercase
  let slug = title.toLowerCase()

  // 2. Replace spaces and special characters with a single hyphen
  // Keep alphanumeric, hyphens, and spaces; replace everything else
  slug = slug.replace(/[^\w\s-]/g, '')
    .replace(/[\s]+/g, '-')
    .replace(/[-]+/g, '-')

  // 3. Remove stop words (optional)
  if (options.removeStopWords !== false) {
    const words = slug.split('-')
    const filteredWords = words.filter(word => !STOP_WORDS.has(word))
    slug = filteredWords.join('-')
  }

  // 4. Strip leading/trailing hyphens
  slug = slug.replace(/^-|-$/g, '')

  // 5. Max length restriction (default 75 characters)
  if (options.maxLength && slug.length > options.maxLength) {
    slug = slug.substring(0, options.maxLength)
    // Strip trailing hyphen after truncation
    slug = slug.replace(/-+$/, '')
  }

  return slug
}

/**
 * Sanitize a user-provided or custom slug
 *
 * @param slug The slug to sanitize
 * @param maxLength Maximum allowed length
 * @returns Sanitized slug safe for use in URLs
 */
export function sanitizeSlug(slug: string, maxLength: number = 75): string {
  if (!slug) return ''

  // Remove any non-url-safe characters except hyphens and alphanumerics
  let sanitized = slug
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s]+/g, '-')
    .replace(/[-]+/g, '-')
    .toLowerCase()

  // Strip leading/trailing hyphens
  sanitized = sanitized.replace(/^-|-$/g, '')

  // Apply max length
  if (sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength)
    sanitized = sanitized.replace(/-+$/, '')
  }

  return sanitized
}

/**
 * Check if a slug contains only valid characters
 *
 * @param slug The slug to validate
 * @returns Boolean indicating if the slug is valid
 */
export function isValidSlug(slug: string): boolean {
  if (!slug || slug.length === 0) return false
  // Allow lowercase alphanumeric, hyphens, and forward slashes for nested slugs
  return /^[\w/-]+$/.test(slug) && slug.length <= 75
}

/**
 * Extract the slug portion from a full URL path
 *
 * @param path The URL path (e.g., '/blog/seo-url-best-practices')
 * @returns The slug portion
 */
export function extractSlugFromPath(path: string): string {
  // Remove leading slash and trailing slash
  let cleanPath = path.replace(/^\/|\/$/g, '')
  // Return the full remaining path as the slug
  return cleanPath
}

/**
 * Generate multiple slug variants from a title
 * Useful for providing admin choices
 *
 * @param title The title to generate variants from
 * @param count Number of variants to generate
 * @returns Array of slug variants
 */
export function generateSlugVariants(title: string, count: number = 3): string[] {
  const variants: string[] = []
  const baseSlug = generateSlug(title, { removeStopWords: true, maxLength: 75 })

  variants.push(baseSlug)

  // Add variants with different stop word handling
  variants.push(generateSlug(title, { removeStopWords: false, maxLength: 75 }))

  // Add a shortened variant
  if (baseSlug.length > 10) {
    variants.push(baseSlug.substring(0, 10))
  }

  // Deduplicate and return up to count
  const uniqueVariants = [...new Set(variants)].filter(v => v.length > 0)
  return uniqueVariants.slice(0, count)
}

export default generateSlug