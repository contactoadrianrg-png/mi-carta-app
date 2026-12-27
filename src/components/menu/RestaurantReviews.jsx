import { useEffect, useRef, useState } from 'react'
import { formatRating } from '../../lib/reviews'

function Stars({ rating = 5, label }) {
  const full = Math.max(0, Math.min(5, Math.round(rating)))
  return <span className="restaurant-reviews-stars" role="img" aria-label={label || `${formatRating(rating)} de 5 estrellas`}>
    {'★'.repeat(full)}<span className="restaurant-reviews-stars-empty">{'★'.repeat(5 - full)}</span>
  </span>
}

export function ReviewsSummaryLine({ reviews }) {
  if (!reviews?.rating) return null
  return <p className="restaurant-reviews-line">
    <Stars rating={reviews.rating} />
    <span>{formatRating(reviews.rating)}{reviews.count ? ` · ${reviews.count} reseñas` : ''}</span>
  </p>
}

export function ReviewsQuote({ reviews }) {
  const items = reviews?.items || []
  const [index, setIndex] = useState(0)
  const touchX = useRef(null)
  useEffect(() => {
    if (items.length < 2) return undefined
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const id = setInterval(() => setIndex(i => (i + 1) % items.length), 5000)
    return () => clearInterval(id)
  }, [items.length])
  if (items.length === 0) return null
  const item = items[index % items.length]
  const move = dir => setIndex(i => (i + dir + items.length) % items.length)
  return <section className="restaurant-reviews-quote" aria-label="Reseñas de clientes"
    onTouchStart={e => { touchX.current = e.touches[0].clientX }}
    onTouchEnd={e => { if (touchX.current == null) return; const dx = e.changedTouches[0].clientX - touchX.current; if (Math.abs(dx) > 40) move(dx < 0 ? 1 : -1); touchX.current = null }}>
    {reviews.example && <span className="restaurant-reviews-example">Ejemplo</span>}
    <Stars rating={item.rating || reviews.rating || 5} />
    <blockquote>“{item.text}”</blockquote>
    {item.author && <p className="restaurant-reviews-author">{item.author}</p>}
    {items.length > 1 && <div className="restaurant-reviews-dots">
      {items.map((_, i) => <button key={i} type="button" aria-label={`Reseña ${i + 1} de ${items.length}`}
        aria-current={i === index % items.length} className={i === index % items.length ? 'active' : ''}
        onClick={() => setIndex(i)} />)}
    </div>}
  </section>
}
