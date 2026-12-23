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
