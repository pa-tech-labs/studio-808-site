import { useState, useEffect, useMemo } from 'react'
import { Helmet } from 'react-helmet-async'
import SEO from '../components/SEO'
import StudioCarousel from '../components/StudioCarousel'
import { BG, SURF, TEXT, BORDER, F_BODY, sectionLabel } from '../styles'
import MembershipTeaser from '../components/MembershipTeaser'
import Reveal from '../components/Reveal'
import { RoomPrices, SpecGrid, StickyBook, StudioHero } from '../components/StudioParts'
import { useRoomPricing } from '../hooks/useRoomPricing'
import { formatPounds } from '../lib/membershipPlans.js'
import { fromPrice, fromPriceLine, minimumText, priceRows, sharedDays } from '../lib/roomPricing.js'
import { includedAddOn } from '../config/includedAddOns.js'
import { getStudios, sanityImageUrl, type SanityService } from '../lib/sanity'
import { roomBookingUrl } from '../lib/roomBookingUrl.js'
import { splitStudioName } from '../lib/studioName.js'

const STUDIO4_IMAGES = [
  '/images/studios/studio4-production-1.jpg',
  '/images/studios/studio4-production-2.jpg',
]

const DEFAULT_EQUIPMENT = [
  'Focal SM9 reference monitors',
  'SPL Tube Vitalizer channel strip',
  'Neve 1073 microphone preamp',
  'Universal Audio Apollo 8x interface',
  'Neumann U87 condenser microphone',
  'Novation Summit synthesiser',
  'Korg Minilogue XD synthesiser',
  'Akai MPC (standalone)',
  'Selection of microphones',
]

// Studio 4 is booked with the in-house engineer only, so there is no dry
// hire and no separate engineer price: the session card carries the room's
// live "From" price, engineer included (filled in below).
const SESSION_SERVICE = 'Studio Session'
const DEFAULT_LEDE = 'Our flagship recording and production room. Acoustically treated, first floor, with an industry-standard signal chain from mic to monitor.'

const DEFAULT_SERVICES: SanityService[] = [
  { name: SESSION_SERVICE,          price: '',                 description: 'The room and one of our experienced in-house engineers. Perfect for recording sessions and artist production.' },
  { name: 'Mixing & Mastering',     price: '£150 / track',     description: 'Professional mix and master from our in-house team. Delivery within agreed timeframe.' },
  { name: 'Custom Track Production', price: '£600 to £1,000',  description: 'Full custom track production from idea to finished master. Price varies by complexity and revisions.' },
]

interface Studio4Data {
  /** "Studio 4" and "Producer": the hero's headline and serif subline. */
  room: string
  role: string
  images: string[]
  /** Sanity's hourlyRate: shown, engineer added, only when Cue sends no price bands. */
  hourlyRate: number | null
  /** Sanity's shortDescription, the hero lede; the bundled lede without one. */
  lede: string
  /** Sanity's minimum, the fallback for Cue's min_booking_hours. */
  minimumHours: number
  capacity: string
  equipment: string[]
  services: SanityService[]
  /** Cue booking-link slug; null books the plain page, never a guessed room. */
  cueRoomSlug: string | null
}

const DEFAULT_DATA: Studio4Data = {
  room: 'Studio 4',
  role: 'Producer',
  images: STUDIO4_IMAGES,
  hourlyRate: 40,
  lede: DEFAULT_LEDE,
  minimumHours: 2,
  capacity: '5',
  equipment: DEFAULT_EQUIPMENT,
  services: DEFAULT_SERVICES,
  cueRoomSlug: 'studio-4',
}

export default function ProductionStudio() {
  const [data, setData] = useState<Studio4Data>(DEFAULT_DATA)

  useEffect(() => {
    getStudios()
      .then(all => {
        const studio4 = all.find(s => s.sortOrder === 4)
        if (!studio4) return

        const heroImg = studio4.heroImage ? sanityImageUrl(studio4.heroImage, 900) : null
        const galleryImgs = (studio4.galleryImages ?? [])
          .map(img => sanityImageUrl(img, 900))
          .filter((u): u is string => u !== null)
        const allSanityImgs = [...(heroImg ? [heroImg] : []), ...galleryImgs]

        const { room, role } = splitStudioName(studio4)
        setData({
          room: room || DEFAULT_DATA.room,
          role: role || DEFAULT_DATA.role,
          images: allSanityImgs.length > 0 ? allSanityImgs : STUDIO4_IMAGES,
          hourlyRate: Number(studio4.hourlyRate) > 0 ? Number(studio4.hourlyRate) : null,
          lede: studio4.shortDescription?.trim() || DEFAULT_LEDE,
          minimumHours: Number(studio4.minimumHours) > 0 ? Number(studio4.minimumHours) : DEFAULT_DATA.minimumHours,
          capacity: studio4.capacity ?? DEFAULT_DATA.capacity,
          equipment: studio4.equipment?.length ? studio4.equipment : DEFAULT_EQUIPMENT,
          services: studio4.services?.length ? studio4.services : DEFAULT_SERVICES,
          cueRoomSlug: studio4.cueRoomSlug ?? null,
        })
      })
      .catch(() => { /* use defaults */ })
  }, [])

  // Prices from Cue's bands whenever Cue sends them, the in-house engineer
  // priced in (config/includedAddOns.js); Sanity's rate plus the engineer
  // only when it does not.
  const pricing = useRoomPricing(data.room)
  const rows = priceRows(pricing.bands)
  const engineer = includedAddOn(data.room)
  const fallbackRate = data.hourlyRate != null ? data.hourlyRate + (engineer?.ratePerHour ?? 0) : null
  const from = fromPrice(pricing.bands) ?? fallbackRate
  const minHours = pricing.minBookingHours ?? data.minimumHours
  const fromText = from != null ? `From ${formatPounds(from)}/hr` : ''
  const priceLine = fromPriceLine(pricing.bands, minHours) || (from != null ? `${fromText} · ${minHours}hr min` : '')
  const includedLine = pricing.includedLine ?? engineer?.line ?? null
  // The bundled services (Sanity has none) carry the session price from Cue.
  const services = data.services === DEFAULT_SERVICES
    ? data.services.map(svc => (svc.name === SESSION_SERVICE ? { ...svc, price: fromText || 'Ask for a quote' } : svc))
    : data.services

  const stickyRooms = useMemo(
    () => [{ id: 'studio-4-details', room: data.room, price: priceLine, href: roomBookingUrl(data.cueRoomSlug) }],
    [data.room, priceLine, data.cueRoomSlug],
  )

  return (
    <>
      <SEO
        title={`Production Studio Chelmsford | Studio 808${fromText ? ` | ${fromText} with engineer` : ''}`}
        description={`Professional recording studio in Chelmsford. Focal SM9 monitors, Neve 1073, UA Apollo 8x, Neumann U87. Sessions with an in-house engineer${from != null ? ` from ${formatPounds(from)}/hr` : ''}, ${minHours}-hour minimum.`}
        canonical="/main-production-studio"
        image="/images/studios/studio4-production-1.jpg"
      />
      <Helmet>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Service',
          serviceType: 'Recording & Production Studio Hire',
          provider: { '@type': 'LocalBusiness', name: 'Studio 808', url: 'https://www.studio-808.com' },
          areaServed: { '@type': 'City', name: 'Chelmsford' },
          hasOfferCatalog: {
            '@type': 'OfferCatalog',
            name: 'Production Studio Services',
            itemListElement: [
              { '@type': 'Offer', name: 'Studio Session', ...(from != null ? { price: String(from), priceCurrency: 'GBP', unitText: 'per hour' } : {}), description: `The room and an in-house engineer for recording sessions and artist production. ${minimumText(minHours)}.` },
              { '@type': 'Offer', name: 'Mixing & Mastering', price: '150', priceCurrency: 'GBP', unitText: 'per track', description: 'Professional mix and master from the in-house team.' },
              { '@type': 'Offer', name: 'Custom Track Production', price: '600', priceCurrency: 'GBP', description: 'Full custom track production from idea to finished master. £600–£1,000 depending on complexity.' },
            ],
          },
        })}</script>
      </Helmet>

      <StudioHero
        id="studio-4"
        image={data.images[0] ?? STUDIO4_IMAGES[0]}
        imageAlt={`${data.room}, ${data.role}, production studio at Studio 808 Chelmsford`}
        room={data.room}
        role={data.role}
        eyebrow={<span style={sectionLabel}>Production Studio</span>}
        lede={data.lede}
        meta={<>
          {fromText && <span className="sh-price">{fromText}</span>}
          <span>{minimumText(minHours)}</span>
          {includedLine && <span>{includedLine}</span>}
          {data.capacity && <span>Up to {data.capacity} people</span>}
        </>}
        actions={<a href={roomBookingUrl(data.cueRoomSlug)} className="s8-btn" style={{ fontSize: '15px', padding: '15px 32px' }}>Book {data.room}</a>}
      />

      {/* Photos and kit. The sticky Book bar follows this section, not the
          hero, which has its own Book button. */}
      <section id="studio-4-details" className="section" style={{ borderBottom: `1px solid ${BORDER}`, background: BG }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '56px', alignItems: 'start' }}>
          <Reveal>
            <StudioCarousel images={data.images.length > 1 ? data.images.slice(1) : data.images} alt={`${data.room} production studio at Studio 808 Chelmsford, Focal SM9 monitors and Neve 1073`} />
          </Reveal>
          <div>
            {from != null && (
              <RoomPrices
                rows={rows}
                from={from}
                days={sharedDays(rows)}
                minimum={minimumText(minHours)}
                note={includedLine}
                membersOnly={pricing.membersOnlyWhen ? { when: pricing.membersOnlyWhen, href: '/membership?type=producer' } : null}
              />
            )}
            <SpecGrid items={data.equipment} level={2} />

            <div className="s8-card s8-static" style={{ padding: '18px 20px', marginBottom: '32px' }}>
              <p style={{ fontFamily: F_BODY, fontSize: '14px', color: 'rgba(240,237,232,0.78)', margin: 0, lineHeight: 1.65 }}>
                <strong style={{ color: TEXT }}>Booking with an engineer?</strong>{' '}
                Email <a href="mailto:info@studio-808.com" style={{ color: 'var(--s8-coral-text)', textDecoration: 'underline', textUnderlineOffset: '3px' }}>info@studio-808.com</a> at least 24 hours before your session.
              </p>
            </div>

            <a href={roomBookingUrl(data.cueRoomSlug)} className="s8-btn">
              Book {data.room}
            </a>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="section" style={{ background: SURF, borderBottom: `1px solid ${BORDER}` }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
          <Reveal style={{ marginBottom: '48px' }}>
            <span style={sectionLabel}>Services</span>
            <h2 className="mh" style={{ fontSize: 'clamp(28px, 4vw, 44px)', color: TEXT, margin: 0, letterSpacing: '-0.02em', lineHeight: 1.1 }}>
              Services &amp; <em>Pricing.</em>
            </h2>
          </Reveal>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
            {services.map((svc, i) => (
              <Reveal key={svc.name} index={i} style={{ display: 'flex' }}>
                <div className="s8-card" style={{ background: BG, padding: '28px', flex: 1 }}>
                  <h3 style={{ fontFamily: F_BODY, fontSize: '15px', fontWeight: 700, color: TEXT, margin: '0 0 10px' }}>{svc.name}</h3>
                  <p style={{ fontFamily: '"DM Serif Display", serif', fontSize: '28px', color: TEXT, margin: '0 0 12px', fontWeight: 400, lineHeight: 1.1 }}>{svc.price}</p>
                  <p style={{ fontFamily: F_BODY, fontSize: '14px', color: 'rgba(240,237,232,0.72)', margin: 0, lineHeight: 1.6 }}>{svc.description}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <MembershipTeaser track="producer" />
      <StickyBook rooms={stickyRooms} />
    </>
  )
}
