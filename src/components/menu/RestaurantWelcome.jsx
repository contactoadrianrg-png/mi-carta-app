import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, CalendarDays, MapPin, MessageCircle, UtensilsCrossed } from 'lucide-react'
import { getTheme } from '../../lib/themes'
import { accentOnWhite } from '../../lib/menuContrast'
import { getDeliveryLinks } from '../../lib/deliveryLinks'
import { isShowcase, publicSlug, MAIBACHT_ADDRESS, MAIBACHT_BANNER, MAIBACHT_MAPS_QUERY } from '../../lib/demoRoutes.js'
import { RICH_CHICKEN_REVIEWS } from '../../lib/richChickenDemo'
import { getReviews } from '../../lib/reviews'
import { ReviewsQuote } from './RestaurantReviews'
import WhatsAppSim from './WhatsAppSim'
import RestaurantBanner from './RestaurantBanner'

function reservationLink(value) {
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : null }
  catch { return null }
}

// Estado de apertura configurable por restaurante: solo se muestra si hay
// horario/estado real guardado. Nunca se afirma «24 horas» por defecto.
function openingStatus(restaurant) {
  if (restaurant.open_24_hours === true || restaurant.is_open_24h === true) return 'Abierto 24 horas'
  const text = [restaurant.opening_status, restaurant.opening_hours_text, restaurant.opening_hours, restaurant.hours]
    .find(value => typeof value === 'string' && value.trim())
  return text ? text.trim() : null
}

function deliveryBrand(platformKey) {
  return platformKey === 'delivery_glovo_url' ? 'glovo'
    : platformKey === 'delivery_uber_eats_url' ? 'uber-eats'
    : platformKey === 'delivery_just_eat_url' ? 'just-eat' : 'custom'
}

function DeliveryWordmark({ platformKey, label }) {
  return <span className={`restaurant-entry-wordmark ${deliveryBrand(platformKey)}`} aria-hidden="true">{label}</span>
}

export default function RestaurantWelcome({ restaurant }) {
  const [failedImages, setFailedImages] = useState([])
  // La simulación sigue disponible para el mismo restaurante de demostración.
  const whatsappSim = isShowcase(restaurant)
  const [waOpen, setWaOpen] = useState(() => whatsappSim && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('wa') === '1')
  const theme = getTheme(restaurant.color_theme)
  // Una sola familia de color: la identidad del restaurante manda en sus botones.
  const maibacht = whatsappSim && restaurant.theme === 'maibacht'
  const accent = maibacht ? '#876919' : theme.primary
  const mapsQuery = maibacht ? MAIBACHT_MAPS_QUERY : whatsappSim ? encodeURIComponent([restaurant.name, restaurant.address].filter(Boolean).join(' ')) : 'Rich+Chicken+Vallecas+Madrid'
  const coverImage = maibacht && !failedImages.includes(MAIBACHT_BANNER) ? MAIBACHT_BANNER : [restaurant.welcome_image_url, restaurant.banner_url].find(url => url && !failedImages.includes(url))
  const reservation = reservationLink(restaurant.reservation_url)
  const deliveryLinks = getDeliveryLinks(restaurant)
  const status = openingStatus(restaurant)
  // Reseñas sutiles: solo con datos configurados (demo: ejemplo marcado).
  const reviews = getReviews(restaurant, whatsappSim ? RICH_CHICKEN_REVIEWS : null)

  return <main className={maibacht ? 'restaurant-entry maibacht-showcase' : 'restaurant-entry'} style={{ '--entry-accent': accentOnWhite(accent) }}>
    <article className="restaurant-entry-card">
      <RestaurantBanner
        restaurant={restaurant}
        coverImage={coverImage}
        status={status}
        variant={whatsappSim && coverImage ? 'branded' : 'standard'}
        onCoverError={() => setFailedImages(previous => [...previous, coverImage])}
      />
      <section className="restaurant-entry-content" aria-label="Acceso al restaurante">
        <nav className="restaurant-entry-actions" aria-label="Carta y reservas">
          <Link to={`/carta/${publicSlug(restaurant.slug)}/menu`} className="restaurant-entry-action primary"><span className="restaurant-entry-action-icon"><UtensilsCrossed size={22} /></span><strong>Ver la carta</strong><ArrowUpRight size={20} /></Link>
          {reservation ? <a href={reservation} target="_blank" rel="noopener noreferrer" className="restaurant-entry-action secondary"><span className="restaurant-entry-action-icon"><CalendarDays size={22} /></span><strong>Reservar mesa</strong><ArrowUpRight size={20} /></a> : whatsappSim ? null : <div className="restaurant-entry-action unavailable" aria-disabled="true"><span className="restaurant-entry-action-icon"><CalendarDays size={22} /></span><strong>Reservar mesa</strong></div>}
          {whatsappSim
            ? <button type="button" onClick={() => setWaOpen(true)} className="restaurant-entry-action secondary"><span className="restaurant-entry-action-icon"><MessageCircle size={22} /></span><strong>Pedir por WhatsApp</strong><ArrowUpRight size={20} /></button>
            : <a href="https://wa.me/34674460692" target="_blank" rel="noopener noreferrer" className="restaurant-entry-action secondary"><span className="restaurant-entry-action-icon"><MessageCircle size={22} /></span><strong>Pedir por WhatsApp</strong><ArrowUpRight size={20} /></a>}
          <a href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`} target="_blank" rel="noopener noreferrer" className="restaurant-entry-action secondary"><span className="restaurant-entry-action-icon"><MapPin size={22} /></span><strong>Cómo llegar</strong><ArrowUpRight size={20} /></a>
        </nav>
        {maibacht && <a className="restaurant-entry-location" href={`https://www.google.com/maps/search/?api=1&query=${MAIBACHT_MAPS_QUERY}`} target="_blank" rel="noopener noreferrer"><MapPin size={17} aria-hidden="true" /><span>{MAIBACHT_ADDRESS}</span></a>}
        {deliveryLinks.length > 0 && <section className="restaurant-entry-delivery" aria-labelledby="restaurant-entry-delivery-title">
          <h2 id="restaurant-entry-delivery-title">Pide a domicilio</h2>
          <nav className="restaurant-entry-platforms" aria-label="Plataformas de delivery">
            {deliveryLinks.map(({ key, label, href }) => <a key={key} href={href} target="_blank" rel="noopener noreferrer" className={`restaurant-entry-platform ${deliveryBrand(key)}`} aria-label={`Pedir en ${label} (se abre en otra pestaña)`}><DeliveryWordmark platformKey={key} label={label} /></a>)}
          </nav>
        </section>}
        <ReviewsQuote reviews={reviews} />
        <footer className="restaurant-entry-footer"><span>Hecho con <strong>Messa</strong> · Tu restaurante en un solo enlace</span></footer>
      </section>
    </article>
    {waOpen && <WhatsAppSim restaurant={restaurant} coverImage={coverImage} onClose={() => setWaOpen(false)} />}
  </main>
}
