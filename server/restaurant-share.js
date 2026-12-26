import { createHash } from 'node:crypto'

export const RICH_CHICKEN_DEMO_SLUG = 'demo-rich-chicken-mxzvokmj'
export const RICH_CHICKEN_SHARE_VERSION = 'flames-square-1080-v1'
export const MAIBACHT_DEMO_SLUG = 'demo-maibacht-kitchen'

export function safeImage(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null
  } catch { return null }
}

export function restaurantCover(restaurant) {
  return [restaurant?.welcome_image_url, restaurant?.banner_url, restaurant?.logo_url].map(safeImage).find(Boolean) || null
}

export function isPublicRestaurantImage(value, supabaseUrl = process.env.VITE_SUPABASE_URL) {
  try {
    const image = new URL(value)
    const database = new URL(supabaseUrl?.trim())
    return image.protocol === 'https:' && !image.username && !image.password &&
      image.origin === database.origin && image.pathname.startsWith('/storage/v1/object/public/')
  } catch { return false }
}

export function imageVersion(url) {
  return createHash('sha256').update(url + '|square1080').digest('hex').slice(0, 20)
}

export function shareImage({ restaurant, origin, supabaseUrl = process.env.VITE_SUPABASE_URL }) {
  // Rich Chicken demo: always share the flames banner (safe zone complete),
  // never an older database cover. Versioned URL busts WhatsApp/OG caches.
  if (restaurant?.slug === RICH_CHICKEN_DEMO_SLUG) {
    const url = new URL('/api/restaurant-share-image', origin)
    url.searchParams.set('slug', restaurant.slug)
    url.searchParams.set('v', RICH_CHICKEN_SHARE_VERSION)
    return { url: url.href, landscape: true }
  }
  if (restaurant?.slug === MAIBACHT_DEMO_SLUG) {
    const url = new URL('/api/restaurant-share-image', origin)
    url.searchParams.set('slug', restaurant.slug)
    url.searchParams.set('v', 'maibacht-v1')
    return { url: url.href, landscape: true }
  }
  const cover = restaurantCover(restaurant)
  if (cover && restaurant?.slug && isPublicRestaurantImage(cover, supabaseUrl)) {
    const url = new URL('/api/restaurant-share-image', origin)
    url.searchParams.set('slug', restaurant.slug)
    url.searchParams.set('v', imageVersion(cover))
    return { url: url.href, landscape: true }
  }
  return { url: cover || origin + '/messa-icon-180-v2.png', landscape: false }
}
