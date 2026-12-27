// Reseñas integradas (plantilla común): solo se muestran si el restaurante
// tiene datos de reseñas configurados. Sin datos, no se inventa nada.
const num = v => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null }

export function getReviews(restaurant, demoReviews = null) {
  const cfg = demoReviews || restaurant?.reviews_config || restaurant?.reviews_data || null
  const rawList = Array.isArray(cfg) ? cfg : (cfg?.items || cfg?.reviews || restaurant?.reviews || [])
  const items = (Array.isArray(rawList) ? rawList : [])
    .map(r => ({
      text: String(r?.text || r?.comment || '').trim(),
      author: String(r?.author || r?.name || '').trim(),
      rating: num(r?.rating ?? r?.stars),
    }))
    .filter(r => r.text)
    .slice(0, 5)
  const rating = num(cfg?.rating ?? cfg?.average ?? restaurant?.review_rating ?? restaurant?.rating)
  const count = num(cfg?.count ?? cfg?.total ?? restaurant?.review_count ?? restaurant?.reviews_count)
  const validRating = rating != null && rating > 0 && rating <= 5 ? rating : null
  const validCount = count != null && count > 0 ? Math.round(count) : null
  if (!validRating && items.length === 0) return null
  return { rating: validRating, count: validCount, items, example: cfg?.example === true }
}

export const formatRating = rating => rating == null ? null : rating.toFixed(1).replace('.', ',')
