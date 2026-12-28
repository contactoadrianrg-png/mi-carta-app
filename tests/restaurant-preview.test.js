import test from 'node:test'
import assert from 'node:assert/strict'
import { previewHtml, renderAppHtml } from '../api/restaurant-preview.js'
const origin = 'https://messa.example'
const canonical = origin + '/carta/demo-rich-chicken/menu'
test('uses the specific restaurant cover and name rather than the Messa logo', () => {
  const html = previewHtml({ restaurant: { name: 'Rich Chicken', banner_url: 'https://cdn.example/cover.png', logo_url: 'https://cdn.example/logo.png' }, canonical, origin, section: 'menu' })
  assert.match(html, /og:title" content="Rich Chicken · Carta digital"/)
  assert.match(html, /og:image" content="https:\/\/cdn.example\/cover.png"/)
  assert.match(html, /og:url" content="https:\/\/messa.example\/carta\/demo-rich-chicken\/menu"/)
})
test('escapes restaurant text and rejects unsafe preview image URLs', () => {
  const html = previewHtml({ restaurant: { name: '<script> & "test"', logo_url: 'javascript:alert(1)' }, canonical, origin })
  assert.match(html, /&lt;script&gt; &amp; &quot;test&quot;/)
  assert.match(html, /messa-icon-180-v2.png/)
  assert.doesNotMatch(html, /javascript:alert/)
})

test('adds restaurant metadata to the real Vite HTML without removing the app', () => {
  const shell = '<html><head><title>Messa</title><script type="module" src="/assets/app.js"></script></head><body><div id="root"></div></body></html>'
  const html = renderAppHtml(shell, { restaurant: { name: 'Rich Chicken' }, canonical, origin })
  assert.match(html, /<title>Rich Chicken<\/title>/)
  assert.match(html, /src="\/assets\/app.js"/)
  assert.match(html, /id="root"/)
  assert.doesNotMatch(html, /<title>Messa<\/title>/)
})

import sharp from 'sharp'
import { landscapeJpeg, wideCoverJpeg } from '../api/restaurant-share-image.js'
import { shareImage } from '../server/restaurant-share.js'
test('creates a compact 1200x630 JPEG from the existing cover', async () => {
  const original = await sharp({ create: { width: 900, height: 900, channels: 3, background: '#512211' } }).png().toBuffer()
  const output = await landscapeJpeg(original)
  const meta = await sharp(output).metadata()
  assert.equal(meta.width, 1200)
  assert.equal(meta.height, 630)
  assert.equal(meta.format, 'jpeg')
  assert.ok(output.length < 600_000)
})
test('builds a versioned per-restaurant cover URL only for public project storage', () => {
  const restaurant = { slug: 'rich-chicken', name: 'Rich Chicken', welcome_image_url: 'https://db.example/storage/v1/object/public/covers/rich.jpg' }
  const card = shareImage({ restaurant, origin, supabaseUrl: 'https://db.example' })
  assert.equal(card.landscape, true)
  assert.match(card.url, /api\/restaurant-share-image\?slug=rich-chicken&v=/)
  assert.equal(shareImage({ restaurant, origin, supabaseUrl: 'https://other.example' }).landscape, false)
})

test('Maibacht demo shares the configured cover at 1200x630', async () => {
  const restaurant = { slug: 'demo-rich-chicken-mxzvokmj', name: 'Maibacht Kitchen', welcome_image_url: 'https://db.example/storage/v1/object/public/covers/mk.webp' }
  const card = shareImage({ restaurant, origin, supabaseUrl: 'https://db.example' })
  assert.equal(card.landscape, true)
  assert.match(card.url, /api\/restaurant-share-image\?slug=demo-maibacht-kitchen-mxzvokmj&v=maibacht-sin-platos-v2/)
  const banner = await sharp({ create: { width: 1672, height: 941, channels: 3, background: '#1a0505' } }).png().toBuffer()
  const output = await wideCoverJpeg(banner)
  const meta = await sharp(output).metadata()
  assert.equal(meta.width, 1200)
  assert.equal(meta.height, 630)
  assert.equal(meta.format, 'jpeg')
})

test('Open Graph declares 1200x630 with the current demo title and description', t => {
  const previous = process.env.VITE_SUPABASE_URL
  process.env.VITE_SUPABASE_URL = 'https://db.example'
  t.after(() => {
    if (previous === undefined) delete process.env.VITE_SUPABASE_URL
    else process.env.VITE_SUPABASE_URL = previous
  })
  const html = previewHtml({ restaurant: { slug: 'demo-rich-chicken-mxzvokmj', name: 'Maibacht Kitchen', banner_url: 'https://db.example/storage/v1/object/public/covers/mk.webp' }, canonical, origin })
  assert.match(html, /og:title" content="Maibacht Kitchen"/)
  assert.match(html, /og:description" content="Carta, WhatsApp, ubicación y delivery en un solo enlace\."/)
  assert.match(html, /og:image:width" content="1200"/)
  assert.match(html, /og:image:height" content="630"/)
})

test('Maibacht usa banner sin platos y ubicación solo en Cómo llegar', async () => {
  const { readFileSync, existsSync } = await import('node:fs')
  const welcome = readFileSync(new URL('../src/components/menu/RestaurantWelcome.jsx', import.meta.url), 'utf8')
  const routes = readFileSync(new URL('../src/lib/demoRoutes.js', import.meta.url), 'utf8')
  assert.equal(existsSync(new URL('../public/maibacht-banner-sin-platos.svg', import.meta.url)), true)
  assert.match(routes, /Calle de Domingo Párraga 84B, San Andrés, 28021 Madrid/)
  assert.match(welcome, /MAIBACHT_BANNER/)
  assert.doesNotMatch(welcome, /restaurant-entry-location|MAIBACHT_ADDRESS/)
  assert.match(welcome, /Cómo llegar/)
  assert.match(welcome, /MAIBACHT_MAPS_QUERY/)
})
