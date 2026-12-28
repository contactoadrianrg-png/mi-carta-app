import { readFile } from 'node:fs/promises'
import { lookupSlug, isShowcase, MAIBACHT_BANNER } from '../src/lib/demoRoutes.js'
import sharp from 'sharp'
import { imageVersion, isPublicRestaurantImage, restaurantCover, MAIBACHT_SHARE_VERSION } from '../server/restaurant-share.js'

const MAX_BYTES = 8 * 1024 * 1024
const WIDTH = 1200
const HEIGHT = 630

export async function landscapeJpeg(buffer) {
  const options = { limitInputPixels: 40_000_000, failOn: 'error' }
  const background = await sharp(buffer, options).rotate()
    .resize(WIDTH, HEIGHT, { fit: 'cover' }).blur(28).modulate({ brightness: 0.3 })
    .removeAlpha().jpeg().toBuffer()
  const foreground = await sharp(buffer, options).rotate()
    .resize(WIDTH, HEIGHT, { fit: 'inside' }).png().toBuffer()
  const card = sharp(background).composite([{ input: foreground, gravity: 'center' }])
  let output = await card.clone().jpeg({ quality: 82, mozjpeg: true }).toBuffer()
  if (output.length > 500_000) output = await card.jpeg({ quality: 65, mozjpeg: true }).toBuffer()
  return output
}

// Open Graph 1200x630 centre crop: full-bleed banner, logo and
// safe zone centred; only the outer edges crop.
export async function wideCoverJpeg(buffer) {
  const options = { limitInputPixels: 40_000_000, failOn: 'error' }
  const meta = await sharp(buffer, options).metadata()
  const width = meta.width || WIDTH
  const height = meta.height || HEIGHT
  const target = WIDTH / HEIGHT
  const cropWidth = Math.min(width, Math.floor(height * target))
  const cropHeight = Math.min(height, Math.floor(width / target))
  const left = Math.max(0, Math.floor((width - cropWidth) / 2))
  const top = Math.max(0, Math.floor((height - cropHeight) / 2))
  const card = sharp(buffer, options).rotate()
    .extract({ left, top, width: cropWidth, height: cropHeight })
    .resize(WIDTH, HEIGHT)
  let output = await card.clone().jpeg({ quality: 82, mozjpeg: true }).toBuffer()
  if (output.length > 500_000) output = await card.jpeg({ quality: 65, mozjpeg: true }).toBuffer()
  return output
}

async function maibachtBanner(req) {
  const file = MAIBACHT_BANNER.replace(/^\//, '')
  for (const candidate of [new URL('../public/' + file, import.meta.url), new URL('../dist/' + file, import.meta.url)]) {
    try { return await readFile(candidate) } catch { /* try next */ }
  }
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim()
  if (/^[a-z0-9.-]+(?::\d+)?$/i.test(host)) {
    const response = await fetch('https://' + host + '/' + file, { signal: AbortSignal.timeout(8000) })
    if (response.ok) return Buffer.from(await response.arrayBuffer())
  }
  throw new Error('Maibacht banner unavailable')
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(405).end()
  const slug = typeof req.query.slug === 'string' ? req.query.slug : ''
  if (!/^[a-z0-9][a-z0-9_-]{0,149}$/i.test(slug)) return res.status(400).end()
  if (isShowcase({ slug: lookupSlug(slug) })) {
    try {
      const image = await wideCoverJpeg(await maibachtBanner(req))
      const versioned = req.query.v === MAIBACHT_SHARE_VERSION
      res.setHeader('Cache-Control', versioned ? 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400' : 'no-store')
      res.setHeader('Content-Type', 'image/jpeg')
      res.setHeader('Content-Length', String(image.length))
      return res.status(200).end(req.method === 'HEAD' ? undefined : image)
    } catch (error) {
      console.warn('Maibacht share image:', error?.message || 'Unknown error')
      res.setHeader('Cache-Control', 'no-store')
      return res.status(503).end()
    }
  }
  const supabaseUrl = process.env.VITE_SUPABASE_URL?.trim()
  const key = process.env.VITE_SUPABASE_ANON_KEY?.replace(/[^\x20-\x7E]/g, '').trim()
  let cover = null
  try {
    if (!supabaseUrl || !key) throw new Error('Public configuration missing')
    const lookup = new URL('/rest/v1/restaurants', supabaseUrl)
    lookup.searchParams.set('select', 'slug,active,welcome_image_url,banner_url,logo_url')
    lookup.searchParams.set('slug', 'eq.' + lookupSlug(slug))
    lookup.searchParams.set('limit', '1')
    const result = await fetch(lookup, { headers: { apikey: key, Authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(5000) })
    if (!result.ok) throw new Error('Restaurant lookup failed')
    const [restaurant] = await result.json()
    if (!restaurant || restaurant.active === false) return res.status(404).end()
    cover = restaurantCover(restaurant)
    if (!isPublicRestaurantImage(cover, supabaseUrl)) return res.status(404).end()
    const source = await fetch(cover, { redirect: 'error', signal: AbortSignal.timeout(8000) })
    if (!source.ok || Number(source.headers.get('content-length')) > MAX_BYTES) throw new Error('Image unavailable or too large')
    const bytes = Buffer.from(await source.arrayBuffer())
    if (bytes.length > MAX_BYTES) throw new Error('Image too large')
    const image = isShowcase(restaurant) ? await wideCoverJpeg(bytes) : await landscapeJpeg(bytes)
    const versioned = req.query.v === imageVersion(cover)
    res.setHeader('Cache-Control', versioned ? 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400' : 'no-store')
    res.setHeader('Content-Type', 'image/jpeg')
    res.setHeader('Content-Length', String(image.length))
    return res.status(200).end(req.method === 'HEAD' ? undefined : image)
  } catch (error) {
    console.warn('Restaurant share image:', error?.message || 'Unknown error')
    res.setHeader('Cache-Control', 'no-store')
    if (isPublicRestaurantImage(cover, supabaseUrl)) {
      res.setHeader('Location', cover)
      return res.status(302).end()
    }
    return res.status(503).end()
  }
}
