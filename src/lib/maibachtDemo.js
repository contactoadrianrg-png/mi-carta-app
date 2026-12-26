// Demo-only Maibacht Kitchen (Messa Plus). No está en Supabase: la demo vive
// en el código, marcada como ejemplo, hasta tener sus datos reales.
// Otros restaurantes no se ven afectados.
export const MAIBACHT_DEMO_SLUG = 'demo-maibacht-kitchen'
export const MAIBACHT_ACCENT = '#c9a227'
export const isMaibachtDemo = restaurant => restaurant?.slug === MAIBACHT_DEMO_SLUG

export const MAIBACHT_RESTAURANT = {
  id: 'demo-maibacht-kitchen',
  slug: MAIBACHT_DEMO_SLUG,
  name: 'Maibacht Kitchen',
  description: 'Donde el lujo se convierte en experiencia',
  active: true,
  plan: 'pro',
  color_theme: null,
  theme: 'default',
  logo_url: '/maibacht-logo.svg',
  // Botones de delivery de ejemplo para la demo (igual plantilla que el
  // resto); a sustituir por sus enlaces reales de cada plataforma.
  delivery_glovo_url: 'https://glovoapp.com/',
  delivery_uber_eats_url: 'https://www.ubereats.com/',
}

// Carta de ejemplo para enseñar la demo; no son platos ni precios reales.
export const MAIBACHT_CATEGORIES = [
  { id: 'maibacht-entrantes', name: 'Entrantes', sort_order: 1 },
  { id: 'maibacht-principales', name: 'Principales', sort_order: 2 },
  { id: 'maibacht-postres', name: 'Postres', sort_order: 3 },
]

export const MAIBACHT_DISHES = [
  { id: 'maibacht-d1', category_id: 'maibacht-entrantes', name: 'Entrante de la casa', description: 'Plato de ejemplo, a completar con la carta real.', price: 12.5, featured: true, sort_order: 1 },
  { id: 'maibacht-d2', category_id: 'maibacht-entrantes', name: 'Ensalada de temporada', description: 'Plato de ejemplo, a completar con la carta real.', price: 11, sort_order: 2 },
  { id: 'maibacht-d3', category_id: 'maibacht-principales', name: 'Principal signature', description: 'Plato de ejemplo, a completar con la carta real.', price: 24, featured: true, sort_order: 3 },
  { id: 'maibacht-d4', category_id: 'maibacht-principales', name: 'Pescado del día', description: 'Plato de ejemplo, a completar con la carta real.', price: 22, sort_order: 4 },
  { id: 'maibacht-d5', category_id: 'maibacht-postres', name: 'Postre de la casa', description: 'Plato de ejemplo, a completar con la carta real.', price: 8, sort_order: 5 },
]
