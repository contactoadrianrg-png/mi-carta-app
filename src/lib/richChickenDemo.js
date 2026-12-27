// Demo-only override for Rich Chicken; other restaurants keep their own images.
export const RICH_CHICKEN_DEMO_SLUG = 'demo-rich-chicken-mxzvokmj'
export const RICH_CHICKEN_BANNER = '/rich-chicken-banner.svg'
export const RICH_CHICKEN_COVER = '/rich-chicken-banner.svg'
export const isRichChickenDemo = restaurant => restaurant?.slug === RICH_CHICKEN_DEMO_SLUG
// Identidad Rich Chicken: rojo de su logotipo, no el naranja genérico.
export const RICH_CHICKEN_ACCENT = '#cf102d'
// Reseñas SOLO de ejemplo para la demo (marcadas EJEMPLO en la página).
export const RICH_CHICKEN_REVIEWS = {
  rating: 4.8, count: 326, example: true,
  items: [
    { text: 'Todo buenísimo y el trato de diez. Repetimos seguro.', author: 'María G.', rating: 5 },
    { text: 'Rápido, cuidado y con mucho sabor. De los mejores de la zona.', author: 'Carlos R.', rating: 5 },
    { text: 'Un sitio precioso y se come de maravilla.', author: 'Lucía P.', rating: 5 },
  ],
}
