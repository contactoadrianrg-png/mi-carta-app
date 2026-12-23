// Public restaurant link previews for social/share crawlers.
// Only public restaurant fields are requested using the same anonymous key as the SPA.
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char])

function safeImage(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null
  } catch { return null }
}

function publicOrigin(req) {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim()
  if (/^[a-z0-9.-]+(?::\d+)?$/i.test(host)) return 'https://' + host
  const fallback = process.env.VERCEL_PROJECT_PRODUCTION_URL || 'mi-carta-app-omega.vercel.app'
  return 'https://' + fallback
}

export function previewHtml({ restaurant, canonical, origin, section }) {
  const name = restaurant?.name?.trim() || 'Messa'
  const title = section === 'menu' ? name + ' · Carta digital' : name
  const description = restaurant?.description?.trim() || (restaurant ? 'Consulta la carta digital de ' + name + ' y descubre sus platos.' : 'Cartas digitales para restaurantes.')
  const image = [restaurant?.welcome_image_url, restaurant?.banner_url, restaurant?.logo_url].map(safeImage).find(Boolean) || origin + '/messa-icon-180-v2.png'
  const meta = (property, value) => '<meta property="' + property + '" content="' + escapeHtml(value) + '" />'
  const nameMeta = (name, value) => '<meta name="' + name + '" content="' + escapeHtml(value) + '" />'
  return '<!doctype html><html lang="es"><head><meta charset="UTF-8" />' +
    '<meta name="viewport" content="width=device-width, initial-scale=1" />' +
    '<title>' + escapeHtml(title) + '</title>' +
    nameMeta('description', description) + '<link rel="canonical" href="' + escapeHtml(canonical) + '" />' +
    meta('og:type', 'website') + meta('og:locale', 'es_ES') + meta('og:site_name', name) +
    meta('og:title', title) + meta('og:description', description) + meta('og:image', image) +
    meta('og:image:alt', name) + meta('og:url', canonical) +
    nameMeta('twitter:card', 'summary_large_image') + nameMeta('twitter:title', title) +
    nameMeta('twitter:description', description) + nameMeta('twitter:image', image) +
    '</head><body><main><h1>' + escapeHtml(title) + '</h1><p>' + escapeHtml(description) +
    '</p><a href="' + escapeHtml(canonical) + '">Ver carta digital</a></main></body></html>'
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(405).end()
  const slug = typeof req.query.slug === 'string' ? req.query.slug : ''
  const section = typeof req.query.section === 'string' ? req.query.section : ''
  if (!/^[a-z0-9][a-z0-9_-]{0,149}$/i.test(slug) || (section && !/^[a-z0-9_-]{1,149}$/i.test(section))) return res.status(400).end()
  const origin = publicOrigin(req)
  const canonical = origin + '/carta/' + encodeURIComponent(slug) + (section ? '/' + encodeURIComponent(section) : '')
  const supabaseUrl = process.env.VITE_SUPABASE_URL?.trim()
  const key = process.env.VITE_SUPABASE_ANON_KEY?.replace(/[^\x20-\x7E]/g, '').trim()
  let restaurant = null
  let status = 200
  try {
    if (!supabaseUrl || !key) throw new Error('Public Supabase configuration missing')
    const url = new URL('/rest/v1/restaurants', supabaseUrl)
    url.searchParams.set('select', 'name,description,welcome_image_url,banner_url,logo_url,active')
    url.searchParams.set('slug', 'eq.' + slug)
    url.searchParams.set('limit', '1')
    const response = await fetch(url, { headers: { apikey: key, Authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(5000) })
    if (!response.ok) throw new Error('Restaurant lookup failed: ' + response.status)
    const [row] = await response.json()
    if (row && row.active !== false) restaurant = row
    else status = 404
  } catch (error) {
    console.warn('Restaurant preview lookup:', error?.message || 'Unknown error')
    // Don't expose credentials, database errors, or private information in previews.
    status = 503
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Vary', 'User-Agent')
  return res.status(status).send(previewHtml({ restaurant, canonical, origin, section }))
}
