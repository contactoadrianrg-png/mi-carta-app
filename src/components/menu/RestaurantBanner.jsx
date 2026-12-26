import { useState } from 'react'

// Banner común Messa: mismo sitio y mismo tamaño para todos los
// restaurantes. Cada uno pone su foto, su logo/nombre y su color.
// - Con foto: la foto llena el banner y el logo/nombre va en la zona
//   segura inferior.
// - Sin foto: banner del color del restaurante con su logo o su inicial
//   y su nombre. Nunca un hueco vacío ni un logo inventado.
// Rich Chicken conserva su banner de llamas tal cual (el nombre ya va en
// la imagen) y Maibacht su banner negro/dorado.
export default function RestaurantBanner({ restaurant, coverImage, status, variant, onCoverError }) {
  const [failedLogo, setFailedLogo] = useState(null)
  const logo = restaurant.logo_url && restaurant.logo_url !== failedLogo ? restaurant.logo_url : null
  const initial = (restaurant.name || 'M').trim().charAt(0).toUpperCase() || 'M'

  return <section
    className={`restaurant-entry-hero restaurant-banner ${!coverImage ? 'without-image' : ''} ${variant === 'rich-chicken' ? 'rich-chicken-demo' : ''}`}
    aria-label={restaurant.name}
  >
    {coverImage && <img className="restaurant-entry-photo" src={coverImage} alt="" onError={onCoverError} />}
    <div className="restaurant-entry-shade" />
    <div className="restaurant-entry-identity">
      {variant === 'maibacht' ? <>
        <img className="maibacht-logo" src={logo || '/maibacht-logo.svg'} alt="Logo Maibacht Kitchen" />
        <h1 className="maibacht-name">Maibacht Kitchen</h1>
        <p className="maibacht-eyebrow">Nueva administración</p>
        <p className="restaurant-entry-description">{restaurant.description}</p>
        <span className="maibacht-demo-pill">Demo Messa Plus</span>
      </> : variant === 'rich-chicken' ? <>
        <h1 className="restaurant-entry-sr-only">{restaurant.name}</h1>
        {status && <p className="restaurant-entry-open"><span aria-hidden="true" />{status}</p>}
        {restaurant.description && <p className="restaurant-entry-description">{restaurant.description}</p>}
      </> : <>
        {logo
          ? <img className="restaurant-entry-logo" src={logo} alt="" onError={() => setFailedLogo(logo)} />
          : <span className="restaurant-entry-initial" aria-hidden="true">{initial}</span>}
        <h1>{restaurant.name}</h1>
        {status && <p className="restaurant-entry-open"><span aria-hidden="true" />{status}</p>}
        {restaurant.description && <p className="restaurant-entry-description">{restaurant.description}</p>}
      </>}
    </div>
  </section>
}
