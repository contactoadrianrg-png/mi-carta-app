import test from 'node:test'
import assert from 'node:assert/strict'
import { lookupSlug, publicSlug, isShowcase } from '../src/lib/demoRoutes.js'
import { shareImage, imageVersion } from '../server/restaurant-share.js'

const slug = 'demo-rich-chicken-mxzvokmj'
const branded = 'demo-maibacht-kitchen-mxzvokmj'
test('the original QR and the new demo link use the same restaurant', () => {
  assert.equal(lookupSlug(branded), slug)
  assert.equal(lookupSlug(slug), slug)
  assert.equal(publicSlug(slug), branded)
  assert.equal(publicSlug(branded), branded)
  assert.ok(isShowcase({ slug }))
  assert.equal(publicSlug('another-place'), 'another-place')
  assert.equal(lookupSlug('another-place'), 'another-place')
  assert.ok(!isShowcase({ slug: 'another-place' }))
})
test('sharing uses the current cover and the public name of the demo', () => {
  const supabaseUrl = 'https://storage.example'
  const origin = 'https://app.messa.es'
  const cover = supabaseUrl + '/storage/v1/object/public/covers/demo.webp'
  const restaurant = { slug, welcome_image_url: cover, banner_url: cover + '?menu' }
  const link = new URL(shareImage({ restaurant, origin, supabaseUrl }).url)
  assert.equal(link.searchParams.get('slug'), branded)
  assert.equal(link.searchParams.get('v'), imageVersion(cover))
})
