import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, CalendarDays, MapPin, MessageCircle, UtensilsCrossed } from 'lucide-react'
import { getTheme } from '../../lib/themes'
import { accentOnWhite } from '../../lib/menuContrast'
import { getDeliveryLinks } from '../../lib/deliveryLinks'

function reservationLink(value) {
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : null }
  catch { return null }
}

export default function RestaurantWelcome({ restaurant }) {
  const [failedImages, setFailedImages] = useState([])
  const theme = getTheme(restaurant.color_theme)
  const coverImage = [restaurant.welcome_image_url, restaurant.banner_url].find(url => url && !failedImages.includes(url))
  const reservation = reservationLink(restaurant.reservation_url)
  const deliveryLinks = getDeliveryLinks(restaurant)

  return <main className="restaurant-entry" style={{ '--entry-accent': accentOnWhite(theme.primary) }}>
    <article className="restaurant-entry-card">
      <section className={`restaurant-entry-hero ${!coverImage ? 'without-image' : ''}`} aria-label={restaurant.name}>
        {coverImage && <img className="restaurant-entry-photo" src={coverImage} alt="" onError={() => setFailedImages(previous => [...previous, coverImage])} />}
        <div className="restaurant-entry-shade" />
        <div className="restaurant-entry-identity">
          <h1>{restaurant.name}</h1>
          {restaurant.description && <p>{restaurant.description}</p>}
        </div>
      </section>
      <section className="restaurant-entry-content" aria-label="Acceso al restaurante">
        <nav className="restaurant-entry-actions" aria-label="Carta y reservas">
          <Link to={`/carta/${restaurant.slug}/menu`} className="restaurant-entry-action primary"><span className="restaurant-entry-action-icon"><UtensilsCrossed size={25} /></span><span><strong>Ver la carta</strong><small>Platos, sabores y favoritos</small></span><ArrowUpRight size={22} /></Link>
          {reservation ? <a href={reservation} target="_blank" rel="noopener noreferrer" className="restaurant-entry-action secondary"><span className="restaurant-entry-action-icon"><CalendarDays size={25} /></span><span><strong>Reservar mesa</strong><small>Elige tu próximo momento</small></span><ArrowUpRight size={22} /></a> : restaurant.slug === 'demo-rich-chicken-mxzvokmj' ? null : <div className="restaurant-entry-action unavailable" aria-disabled="true"><span className="restaurant-entry-action-icon"><CalendarDays size={25} /></span><span><strong>Reservar mesa</strong><small>Reservas online no disponibles</small></span></div>}
        <a href="https://wa.me/34674460692" target="_blank" rel="noopener noreferrer" className="restaurant-entry-action secondary"><span className="restaurant-entry-action-icon"><MessageCircle size={25} /></span><span><strong>Pedir por WhatsApp</strong><small>Abierto 24 horas · Vallecas, Madrid</small></span><ArrowUpRight size={22} /></a>
        <a href="https://www.google.com/maps/search/?api=1&query=Rich+Chicken+Vallecas+Madrid" target="_blank" rel="noopener noreferrer" className="restaurant-entry-action secondary"><span className="restaurant-entry-action-icon"><MapPin size={25} /></span><span><strong>Cómo llegar</strong><small>Vallecas, Madrid</small></span><ArrowUpRight size={22} /></a>
        </nav>
        {deliveryLinks.length > 0 && <section className="restaurant-entry-delivery" aria-labelledby="restaurant-entry-delivery-title">
          <h2 id="restaurant-entry-delivery-title">Pide a domicilio</h2>
          <nav className="restaurant-entry-platforms" aria-label="Plataformas de delivery">
            {deliveryLinks.map(({ key, label, href }) => <a key={key} href={href} target="_blank" rel="noopener noreferrer" aria-label={`Pedir en ${label} (se abre en otra pestaña)`}>{label}</a>)}
          </nav>
        </section>}
        <footer className="restaurant-entry-footer"><span /> <span>Hecho con <strong>Messa</strong> · Tu restaurante en un solo enlace</span> <span /></footer>
      </section>
    </article>
  </main>
}
