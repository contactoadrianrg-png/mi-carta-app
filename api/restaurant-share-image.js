import sharp from 'sharp'
import { imageVersion, isPublicRestaurantImage, restaurantCover } from '../server/restaurant-share.js'

const MAX_BYTES = 8 * 1024 * 1024
const WIDTH = 1080
const HEIGHT = 1080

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

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(405).end()
  const slug = typeof req.query.slug === 'string' ? req.query.slug : ''
  if (!/^[a-z0-9][a-z0-9_-]{0,149}$/i.test(slug)) return res.status(400).end()
  const supabaseUrl = process.env.VITE_SUPABASE_URL?.trim()
  const key = process.env.VITE_SUPABASE_ANON_KEY?.replace(/[^\x20-\x7E]/g, '').trim()
  let cover = null
  try {
    if (!supabaseUrl || !key) throw new Error('Public configuration missing')
    const lookup = new URL('/rest/v1/restaurants', supabaseUrl)
    lookup.searchParams.set('select', 'slug,active,welcome_image_url,banner_url,logo_url')
    lookup.searchParams.set('slug', 'eq.' + slug)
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
    const image = await landscapeJpeg(bytes)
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
