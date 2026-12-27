import test from 'node:test'
import assert from 'node:assert/strict'
import { getReviews, formatRating } from '../src/lib/reviews.js'

test('sin datos de reseñas no se muestra nada', () => {
  assert.equal(getReviews({ slug: 'otro' }), null)
  assert.equal(getReviews(null), null)
  assert.equal(getReviews({ reviews: [] }), null)
})

test('con datos configurados devuelve media, total y reseñas', () => {
  const r = getReviews({ reviews_config: { rating: 4.8, count: 326, items: [{ text: 'Muy bueno', author: 'María G.', rating: 5 }] } })
  assert.equal(r.rating, 4.8); assert.equal(r.count, 326); assert.equal(r.items.length, 1); assert.equal(r.example, false)
})

test('demo de ejemplo queda marcada como ejemplo', () => {
  const r = getReviews({}, { rating: '4,8', count: 326, example: true, items: [{ text: 'Ejemplo', author: 'María G.' }] })
  assert.equal(r.example, true); assert.equal(formatRating(r.rating), '4,8')
})
