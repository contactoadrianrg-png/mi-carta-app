import { readFile } from 'node:fs/promises'
import { shareImage } from '../server/restaurant-share.js'
// Public restaurant link metadata and the normal Vite application shell.
// Only public restaurant fields are requested using the same anonymous key as the SPA.
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char])

function publicOrigin(req) {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim()
  if (/^[a-z0-9.-]+(?::\d+)?$/i.test(host)) return 'https://' + host
  const fallback = process.env.VERCEL_PROJECT_PRODUCTION_URL || 'mi-carta-app-omega.vercel.app'
  return 'https://' + fallback
}

export function previewHtml({ restaurant, canonical, origin, section, themeColor }) {
  const name = restaurant?.name?.trim() || 'Messa'
  const title = section === 'menu' ? name + ' · Carta digital' : name
  const description = restaurant?.description?.trim() || (restaurant ? 'Consulta la carta digital de ' + name + ' y descubre sus platos.' : 'Cartas digitales para restaurantes.')
  const { url: image, landscape } = shareImage({ restaurant, origin })
  const meta = (property, value) => '<meta property="' + property + '" content="' + escapeHtml(value) + '" />'
  const nameMeta = (name, value) => '<meta name="' + name + '" content="' + escapeHtml(value) + '" />'
  return '<!doctype html><html lang="es"><head><meta charset="UTF-8" />' +
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />' +
    '<title>' + escapeHtml(title) + '</title>' +
    nameMeta('description', description) + nameMeta('theme-color', !section && ['demo-rich-chicken-mxzvokmj','demo-maibacht-kitchen'].includes(restaurant?.slug) ? '#0d0c09' : !section && /^#[0-9a-f]{6}$/i.test(themeColor || '') ? themeColor : '#fffdf9') +   nameMeta('apple-mobile-web-app-status-bar-style', 'black-translucent') + '<link rel="canonical" href="' + escapeHtml(canonical) + '" />' +
    meta('og:type', 'website') + meta('og:locale', 'es_ES') + meta('og:site_name', name) +
    meta('og:title', title) + meta('og:description', description) + meta('og:image', image) +
    meta('og:image:secure_url', image) +
    (landscape ? meta('og:image:type', 'image/jpeg') + meta('og:image:width', '1080') + meta('og:image:height', '1080') : '') +
    meta('og:image:alt', name) + meta('og:url', canonical) +
    nameMeta('twitter:card', 'summary_large_image') + nameMeta('twitter:title', title) +
    nameMeta('twitter:description', description) + nameMeta('twitter:image', image) +
    '</head><body><main><h1>' + escapeHtml(title) + '</h1><p>' + escapeHtml(description) +
    '</p><a href="' + escapeHtml(canonical) + '">Ver carta digital</a></main></body></html>'
}

// Read the actual Vite build HTML, preserving the compiled asset paths.
let appShellPromise
async function getAppShell() {
  if (!appShellPromise) appShellPromise = (async () => {
    try {
      const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8')
      if (html.includes('id="root"')) return html
    } catch { /* The output may be served as a separate static asset on Vercel. */ }
    const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || 'mi-carta-app-omega.vercel.app'
    const response = await fetch('https://' + host + '/index.html', { signal: AbortSignal.timeout(5000) })
    if (!response.ok) throw new Error('Static app HTML unavailable')
    const html = await response.text()
    if (!html.includes('id="root"')) throw new Error('Invalid app HTML')
    return html
  })().catch(error => { appShellPromise = undefined; throw error })
  return appShellPromise
}

export function renderAppHtml(shell, data) {
  const previewHead = previewHtml(data).split('<head>')[1].split('</head>')[0]
    .replace(/<meta charset="UTF-8" \/>/, '')
    .replace(/<meta name="viewport"[^>]*>/, '')
  const clean = shell
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta\b[^>]*(?:property=["']og:[^"']+["']|name=["'](?:twitter:[^"']+|description|theme-color|apple-mobile-web-app-status-bar-style)["'])[^>]*>/gi, '')
    .replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi, '')
  return clean.replace(/<\/head>/i, () => previewHead + '\n</head>')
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
  const shellResult = getAppShell().catch(() => null)
  let restaurant = null
  let status = 200
  try {
    if (!supabaseUrl || !key) throw new Error('Public Supabase configuration missing')
    const url = new URL('/rest/v1/restaurants', supabaseUrl)
    url.searchParams.set('select', 'slug,name,description,welcome_image_url,banner_url,logo_url,active')
    url.searchParams.set('slug', 'eq.' + slug)
    url.searchParams.set('limit', '1')
    const response = await fetch(url, { headers: { apikey: key, Authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(5000) })
    if (!response.ok) throw new Error('Restaurant lookup failed: ' + response.status)
    const [row] = await response.json()
    if (row && row.active !== false) restaurant = row
    else if (slug === 'demo-maibacht-kitchen') restaurant = { slug, name: 'Maibacht Kitchen', description: 'Donde el lujo se convierte en experiencia', active: true }
    else status = 404
  } catch (error) {
    if (slug === 'demo-maibacht-kitchen') restaurant = { slug, name: 'Maibacht Kitchen', description: 'Donde el lujo se convierte en experiencia', active: true }
    console.warn('Restaurant preview lookup:', error?.message || 'Unknown error')
    // Don't expose credentials, database errors, or private information in previews.
    status = 503
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  const shell = await shellResult
  let themeColor
  const cover = restaurant?.welcome_image_url || restaurant?.banner_url
  if (cover) {
    try {
      const sharp = (await import('sharp')).default
      const img = await fetch(cover, { signal: AbortSignal.timeout(4000) })
      if (img.ok) {
        const buf = Buffer.from(await img.arrayBuffer())
        const { data: px } = await sharp(buf).extract({ left: 0, top: 0, width: (await sharp(buf).metadata()).width, height: 8 }).resize(1, 1).raw().toBuffer({ resolveWithObject: true })
        themeColor = '#' + [px[0], px[1], px[2]].map(v => v.toString(16).padStart(2, '0')).join('')
      }
    } catch { /* keep default */ }
  }
  const data = { restaurant, canonical, origin, section, themeColor }
  if (!shell) {
    // Fail open to the original static SPA rather than interrupt the restaurant page.
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Location', canonical + '?messa_app=1')
    return res.status(302).end()
  }
  res.setHeader('Cache-Control', restaurant ? 'public, max-age=0, s-maxage=60, stale-while-revalidate=120' : 'no-store')
  // Serve the genuine SPA to all visitors, including social preview fetchers.
  return res.status(status === 404 ? 404 : 200).send(renderAppHtml(shell, data))
}
