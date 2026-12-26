import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, CalendarDays, MapPin, MessageCircle, UtensilsCrossed } from 'lucide-react'
import { getTheme } from '../../lib/themes'
import { accentOnWhite } from '../../lib/menuContrast'
import { getDeliveryLinks } from '../../lib/deliveryLinks'
import { RICH_CHICKEN_ACCENT, RICH_CHICKEN_COVER, isRichChickenDemo } from '../../lib/richChickenDemo'
import WhatsAppSim from './WhatsAppSim'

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
  // Messa Plus: solo restaurantes con simulación activa (hoy la demo Rich
  // Chicken). ?wa=1 abre la simulación directa, para el mensaje de venta.
  const whatsappSim = isRichChickenDemo(restaurant)
  const [waOpen, setWaOpen] = useState(() => whatsappSim && new URLSearchParams(window.location.search).get('wa') === '1')
  const theme = getTheme(restaurant.color_theme)
  // Una sola familia de color: la identidad del restaurante manda en sus botones.
  const accent = isRichChickenDemo(restaurant) ? RICH_CHICKEN_ACCENT : theme.primary
  const coverImage = [isRichChickenDemo(restaurant) ? RICH_CHICKEN_COVER : null, restaurant.welcome_image_url, restaurant.banner_url].find(url => url && !failedImages.includes(url))
  const reservation = reservationLink(restaurant.reservation_url)
  const deliveryLinks = getDeliveryLinks(restaurant)
  const status = openingStatus(restaurant)

  return <main className="restaurant-entry" style={{ '--entry-accent': accentOnWhite(accent) }}>
    <article className="restaurant-entry-card">
      <section className={`restaurant-entry-hero ${!coverImage ? 'without-image' : ''} ${isRichChickenDemo(restaurant) ? 'rich-chicken-demo' : ''}`} aria-label={restaurant.name}>
        {coverImage && <img className="restaurant-entry-photo" src={coverImage} alt="" onError={() => setFailedImages(previous => [...previous, coverImage])} />}
        <div className="restaurant-entry-shade" />
        <div className="restaurant-entry-identity">
          <h1 className="restaurant-entry-sr-only">{restaurant.name}</h1>
          {status && <p className="restaurant-entry-open"><span aria-hidden="true" />{status}</p>}
          {restaurant.description && <p className="restaurant-entry-description">{restaurant.description}</p>}
        </div>
      </section>
      <section className="restaurant-entry-content" aria-label="Acceso al restaurante">
        <nav className="restaurant-entry-actions" aria-label="Carta y reservas">
          <Link to={`/carta/${restaurant.slug}/menu`} className="restaurant-entry-action primary"><span className="restaurant-entry-action-icon"><UtensilsCrossed size={22} /></span><strong>Ver la carta</strong><ArrowUpRight size={20} /></Link>
          {reservation ? <a href={reservation} target="_blank" rel="noopener noreferrer" className="restaurant-entry-action secondary"><span className="restaurant-entry-action-icon"><CalendarDays size={22} /></span><strong>Reservar mesa</strong><ArrowUpRight size={20} /></a> : restaurant.slug === 'demo-rich-chicken-mxzvokmj' ? null : <div className="restaurant-entry-action unavailable" aria-disabled="true"><span className="restaurant-entry-action-icon"><CalendarDays size={22} /></span><strong>Reservar mesa</strong></div>}
          {whatsappSim
            ? <button type="button" onClick={() => setWaOpen(true)} className="restaurant-entry-action secondary"><span className="restaurant-entry-action-icon"><MessageCircle size={22} /></span><strong>Pedir por WhatsApp</strong><ArrowUpRight size={20} /></button>
            : <a href="https://wa.me/34674460692" target="_blank" rel="noopener noreferrer" className="restaurant-entry-action secondary"><span className="restaurant-entry-action-icon"><MessageCircle size={22} /></span><strong>Pedir por WhatsApp</strong><ArrowUpRight size={20} /></a>}
          <a href="https://www.google.com/maps/search/?api=1&query=Rich+Chicken+Vallecas+Madrid" target="_blank" rel="noopener noreferrer" className="restaurant-entry-action secondary"><span className="restaurant-entry-action-icon"><MapPin size={22} /></span><strong>Cómo llegar</strong><ArrowUpRight size={20} /></a>
        </nav>
        {deliveryLinks.length > 0 && <section className="restaurant-entry-delivery" aria-labelledby="restaurant-entry-delivery-title">
          <h2 id="restaurant-entry-delivery-title">Pide a domicilio</h2>
          <nav className="restaurant-entry-platforms" aria-label="Plataformas de delivery">
            {deliveryLinks.map(({ key, label, href }) => <a key={key} href={href} target="_blank" rel="noopener noreferrer" className={`restaurant-entry-platform ${deliveryBrand(key)}`} aria-label={`Pedir en ${label} (se abre en otra pestaña)`}><DeliveryWordmark platformKey={key} label={label} /></a>)}
          </nav>
        </section>}
        <footer className="restaurant-entry-footer"><span /> <span>Hecho con <strong>Messa</strong> · Tu restaurante en un solo enlace</span> <span /></footer>
      </section>
    </article>
    {waOpen && <WhatsAppSim restaurant={restaurant} coverImage={coverImage} onClose={() => setWaOpen(false)} />}
  </main>
}
