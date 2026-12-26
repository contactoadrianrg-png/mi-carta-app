// Mantén el mismo registro y los QR ya impresos al cambiar la marca de la demo.
const storedSlug = 'demo-rich-chicken-mxzvokmj'
const displaySlug = 'demo-maibacht-kitchen-mxzvokmj'

export const lookupSlug = slug => slug === displaySlug ? storedSlug : slug
export const publicSlug = slug => slug === storedSlug ? displaySlug : slug
export const isShowcase = restaurant => restaurant?.slug === storedSlug
