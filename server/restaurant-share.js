import { createHash } from 'node:crypto'

import { publicSlug, isShowcase } from '../src/lib/demoRoutes.js'

export const MAIBACHT_SHARE_VERSION = 'maibacht-sin-platos-v2'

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
  return createHash('sha256').update(url + '|og1200x630').digest('hex').slice(0, 20)
}

export function shareImage({ restaurant, origin, supabaseUrl = process.env.VITE_SUPABASE_URL }) {
  if (isShowcase(restaurant)) {
    const url = new URL('/api/restaurant-share-image', origin)
    url.searchParams.set('slug', publicSlug(restaurant.slug))
    url.searchParams.set('v', MAIBACHT_SHARE_VERSION)
    return { url: url.href, landscape: true }
  }
  const cover = restaurantCover(restaurant)
  if (cover && restaurant?.slug && isPublicRestaurantImage(cover, supabaseUrl)) {
    const url = new URL('/api/restaurant-share-image', origin)
    url.searchParams.set('slug', publicSlug(restaurant.slug))
    url.searchParams.set('v', imageVersion(cover))
    return { url: url.href, landscape: true }
  }
  return { url: cover || origin + '/messa-icon-180-v2.png', landscape: false }
}
