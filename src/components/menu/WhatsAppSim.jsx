import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { MAIBACHT_ADDRESS } from '../../lib/demoRoutes.js'
import './WhatsAppSim.css'

// Simulación Messa Plus: cómo respondería el WhatsApp del restaurante.
// Solo se activa en restaurantes con Plus.
// No es WhatsApp real: es la muestra de venta dentro del enlace.
const MENU = ['🍽️ Ver carta', '📍 Ubicación', '🛵 Delivery', '🕐 Horarios', '❓ Una duda', '📅 Reservar mesa']
const ASK = {
  '🍽️ Ver carta': '¿Me enseñas la carta?',
  '📍 Ubicación': '¿Dónde estáis?',
  '🛵 Delivery': '¿Hacéis delivery?',
  '🕐 Horarios': '¿Qué horario tenéis?',
  '❓ Una duda': '¿Tenéis opción picante?',
  '📅 Reservar mesa': 'Quiero reservar mesa',
}

export default function WhatsAppSim({ restaurant, coverImage, onClose }) {
  const [items, setItems] = useState([])
  const [status, setStatus] = useState('en línea')
  const chatRef = useRef(null)
  const alive = useRef(true)
  const idRef = useRef(0)

  const wait = ms => new Promise(r => setTimeout(r, ms))
  const push = item => { if (alive.current) setItems(prev => [...prev, { id: ++idRef.current, ...item }]) }
  const bubble = (html, who) => push({ kind: 'msg', html, who })
  const divider = text => push({ kind: 'divider', text })

  async function typing(ms = 650) {
    if (!alive.current) return
    setStatus('escribiendo…')
    push({ kind: 'typing' })
    await wait(ms)
    if (!alive.current) return
    setItems(prev => prev.filter(i => i.kind !== 'typing'))
    setStatus('en línea')
  }

  function chips(options, onPick) {
    return new Promise(res => {
      push({ kind: 'chips', options, pick: o => { setItems(prev => prev.filter(i => i.kind !== 'chips')); onPick(o); res(o) } })
    })
  }

  async function answer(pick) {
    await wait(350); await typing()
    if (!alive.current) return
    if (pick.endsWith('Ver carta')) bubble('Claro, esto es lo que más sale 🍽️<div class="wa-row"><span>Pollo crujiente</span><b>9,90 €</b></div><div class="wa-row"><span>Alitas picantes</span><b>7,50 €</b></div><div class="wa-row"><span>Hamburguesa de la casa</span><b>11,90 €</b></div><div class="wa-row"><span>Patatas</span><b>3,90 €</b></div><span class="wa-linkbtn">Ver carta completa</span> <span class="wa-small">precios de ejemplo</span>', 'bot')
    else if (pick === '📍 Ubicación') bubble(`Estamos aquí 📍<br><b>${restaurant.name}</b><br>${MAIBACHT_ADDRESS}<br><span class="wa-linkbtn">🧭 Cómo llegar</span>`, 'bot')
    else if (pick === '🛵 Delivery') bubble('Sí, pedimos a domicilio 🛵 Elige dónde:<div class="wa-deliv"><span class="wa-glovo">Glovo</span><span class="wa-uber">Uber Eats</span></div>', 'bot')
    else if (pick === '🕐 Horarios') bubble('Abrimos <b>24 horas</b> 🕐 <span class="wa-small">(ejemplo demo)</span><br>Ahora mismo estamos abiertos.', 'bot')
    else if (pick === '❓ Una duda') bubble('Sí 🌶️ Puedes pedirlo suave, picante o muy picante. Tú eliges al pedir.', 'bot')
  }

  async function reserve() {
    await wait(350); await typing()
    bubble('¡Perfecto! ¿A qué hora te viene bien?', 'bot')
    const hour = await chips(['20:00', '20:30', '21:00'], o => bubble(o, 'me'))
    await wait(350); await typing()
    bubble('¿Cuántas personas sois?', 'bot')
    const people = await chips(['2 personas', '3 personas', '4 personas'], o => bubble(o, 'me'))
    await wait(350); await typing()
    bubble(`Mesa para <b>${people}</b> hoy a las <b>${hour}</b>. ¿Te la reservo?`, 'bot')
    await chips(['✅ Reservar', 'Cambiar hora'], o => bubble(o.replace('✅ ', ''), 'me'))
    await wait(350); await typing(800)
    bubble(`✅ <b>Reserva confirmada.</b><br>Hoy ${hour} · ${people}.<br>Te mando un recordatorio antes.`, 'bot')
    await wait(1000)
    divider('⏰ 2 horas antes · recordatorio automático')
    await typing()
    bubble(`Hola, tu mesa es hoy a las <b>${hour}</b>. ¿Sigue en pie?`, 'bot')
    await chips(['Sí, confirmo', 'No puedo ir'], o => bubble(o, 'me'))
    await wait(350); await typing()
    bubble('Perfecto, te esperamos 🍽️', 'bot')
    await wait(1000)
    divider('⭐ Después de la visita · reseña automática')
    await typing()
    bubble('¿Qué tal estuvo todo? Si te gustó, déjanos tu reseña ⭐', 'bot')
    await chips(['⭐⭐⭐⭐⭐ Dejar reseña', 'Ahora no'], o => bubble(o, 'me'))
    await wait(350); await typing()
    bubble('¡Gracias! 🙏 Eso ayuda mucho al restaurante.', 'bot')
    await wait(600)
    push({ kind: 'owner', text: `Hoy ${hour} · Mesa para ${people.replace(' personas', '')} · Dudas resueltas · Reseña pedida` })
  }

  async function menu(first) {
    if (!alive.current) return
    if (first) {
      await typing()
      bubble(`¡Hola! Soy el WhatsApp de <b>${restaurant.name}</b> 🍽️ ¿En qué te ayudo?`, 'bot')
    } else {
      await wait(500)
      bubble('¿Algo más?', 'bot')
    }
    const pick = await chips(MENU, o => bubble(ASK[o], 'me'))
    if (pick === '📅 Reservar mesa') { await reserve(); return }
    await answer(pick)
    await menu(false)
  }

  useEffect(() => {
    alive.current = true
    document.body.style.overflow = 'hidden'
    menu(true)
    return () => { alive.current = false; document.body.style.overflow = '' }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const el = chatRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [items])

  return <div className="wa-sim" role="dialog" aria-modal="true" aria-label={`WhatsApp de ${restaurant.name} (simulación)`}>
    <header className="wa-sim-head">
      {coverImage
        ? <img className="wa-sim-avatar" src={coverImage} alt="" />
        : <span className="wa-sim-avatar wa-sim-avatar-fallback" aria-hidden="true">{restaurant.name?.charAt(0)}</span>}
      <div className="wa-sim-who">
        <strong>{restaurant.name}</strong>
        <span>{status}</span>
      </div>
      <span className="wa-sim-demo">Demo Messa Plus</span>
      <button type="button" className="wa-sim-close" onClick={onClose} aria-label="Cerrar simulación"><X size={24} /></button>
    </header>
    <div className="wa-sim-chat" ref={chatRef}>
      {items.map(item => {
        if (item.kind === 'msg') return <div key={item.id} className={`wa-msg ${item.who}`}>
          <span dangerouslySetInnerHTML={{ __html: item.html }} />
          {item.who === 'me' && <span className="wa-tick" aria-hidden="true">✓✓</span>}
        </div>
        if (item.kind === 'divider') return <div key={item.id} className="wa-divider">{item.text}</div>
        if (item.kind === 'typing') return <div key={item.id} className="wa-typing" aria-hidden="true"><i /><i /><i /></div>
        if (item.kind === 'chips') return <div key={item.id} className="wa-chips">
          {item.options.map(o => <button key={o} type="button" className="wa-chip" onClick={() => item.pick(o)}>{o}</button>)}
        </div>
        if (item.kind === 'owner') return <div key={item.id} className="wa-owner">
          <strong>Y el dueño lo ve así</strong>
          <span>{item.text}</span>
        </div>
        return null
      })}
    </div>
    <footer className="wa-sim-foot">Simulación de Messa Plus · datos de ejemplo</footer>
  </div>
}
