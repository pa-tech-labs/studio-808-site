// /membership: Studio 808's one membership, for DJs and producers, inside
// the site's own layout. Mirrors Cue's membership page (book.studio-808.com),
// where people actually sign up: every Join button goes there.
//
// Copy comes from the Sanity "membershipPage" singleton, falling back to the
// bundled copy in lib/membershipPageContent.js when it is missing or
// unreachable. Plan names, prices and perks come from Cue's public tiers
// endpoint, falling back to the tiers stored on the singleton
// (lib/membershipPlans.js). Nothing on the page reads a plan's name: a plan
// renamed in Cue shows its new name and keeps its place, anchor and price.
//
// Studio 4 is not part of the membership; a short note near the end sends
// people to its own page.
//
// Motion: one hero sequence on load, a once-only scroll reveal on sections
// and cards. All of it is CSS plus the
// IntersectionObserver in hooks/useInView.ts, and none of it runs under
// prefers-reduced-motion.

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import SEO from '../components/SEO'
import Headline from '../components/Headline'
import { PlanCard, PlanFootnote } from '../components/PlanCards'
import { useFoundingStatus, type FoundingStatus } from '../hooks/useFoundingStatus'
import { ACCENT, BG, BORDER, BORDER_SM, F_BODY, F_HEAD, MUTED, MUTED_LT, SURF, TEXT, sectionLabel } from '../styles'
import Reveal from '../components/Reveal'
import { useMembershipData, type MembershipPlans } from '../hooks/useMembershipData'
import { sanityImageUrl, urlFor, type SanityImage } from '../lib/sanity'
import { membershipPageContent, type MembershipImage, type MembershipPageContent, type PerkCard, type RoomPhoto, type TrackCopy } from '../lib/membershipPageContent.js'
import { teaserPriceLine } from '../lib/membershipTeaser.js'
import { fillMinHours } from '../lib/roomPricing.js'
import { STUDIO_4_PATH } from '../config/roomPositioning.js'
import { formatPounds, heroPlanKey, isPrepaid, joinUrl, meterMonths, planCardModel, planSlugs, sortPlans, type MembershipPlan } from '../lib/membershipPlans.js'

const HERO_IMAGE = '/images/studios/studio3-prodj-2.jpg'
const FALLBACK_IMAGES = {
  socials: '/images/studios/studio3-prodj-1.jpg',
  studio4: '/images/studios/studio4-production-2.jpg',
}

const imageUrl = (image: MembershipImage | null | undefined, width: number) =>
  sanityImageUrl(image as SanityImage | undefined, width)

type Plans = MembershipPlans

export default function Membership() {
  const { content, plans } = useMembershipData()
  const founding = useFoundingStatus()
  const { hash } = useLocation()

  // A #plan-... link lands once the plans have loaded, on arrival or when
  // the hash changes in place.
  const landed = useRef('')
  useEffect(() => {
    if (!plans || !content || !hash || landed.current === hash) return
    landed.current = hash
    const id = decodeURIComponent(hash.slice(1))
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' }))
  }, [plans, content, hash])

  const c: MembershipPageContent = content ?? membershipPageContent
  const copy: TrackCopy = c.dj ?? membershipPageContent.dj ?? {}
  const live = plans?.source === 'cue'
  const priceLine = plans && live ? teaserPriceLine(plans.plans, founding, 'cue') : ''
  // Sections newer than the singleton's stored copy fall back to the
  // bundled copy until they are filled in, so the page is whole either way.
  const audiences = (c.audiences ?? membershipPageContent.audiences ?? []).filter(a => a?.title)
  const studio4Note = c.studio4Note ?? membershipPageContent.studio4Note
  const perks = copy.perks ?? []
  const roomPhotos = (c.roomPhotos ?? []).filter(p => p?.image?.asset).slice(0, 3)

  return (
    <>
      <SEO
        title={c.seoTitle || 'Membership for DJs and Producers | Studio 808 Chelmsford'}
        description={c.seoDescription || c.intro || 'One Studio 808 membership for DJs and producers.'}
        canonical="/membership"
      />
      {content && <Helmet><script type="application/ld+json">{JSON.stringify(membershipJsonLd(c, live ? plans!.plans : []))}</script></Helmet>}
      <style>{CSS}</style>

      {!content ? (
        <div style={{ minHeight: '100vh', background: BG }} aria-busy="true" />
      ) : (
        <main style={{ background: BG }}>
          {/* Hero */}
          <section className="mp-hero" data-nav-hero style={{ borderBottom: `1px solid ${BORDER}` }}>
            <div className="mp-hero-media" aria-hidden="true">
              <img className="mp-hero-bg" src={HERO_IMAGE} alt="" />
            </div>
            <div data-nav-hero-content style={{ position: 'relative', maxWidth: '720px', margin: '0 auto', textAlign: 'center' }}>
              {c.eyebrow && <span className="mp-seq" style={{ ...sectionLabel, '--s': 0 } as CSSProperties}>{c.eyebrow}</span>}
              {c.heading && (
                <h1 className="mh" style={{ fontSize: 'clamp(36px, 7vw, 60px)', color: TEXT, margin: '0 0 18px', letterSpacing: '-0.02em', lineHeight: 1.05 }}>
                  <HeroHeading text={c.heading} />
                </h1>
              )}
              {c.intro && <p className="mp-seq" style={{ fontFamily: F_BODY, fontSize: '17px', color: MUTED_LT, lineHeight: 1.6, margin: '0 auto', maxWidth: '560px', '--s': 3 } as CSSProperties}>{c.intro}</p>}

              {audiences.length > 0 && <Audiences items={audiences} />}

              <div className="mp-hero-actions mp-seq" style={{ '--s': 5 } as CSSProperties}>
                <a href="#plans" className="mp-btn">See the plans</a>
                <span className="mp-hero-price" aria-live="polite">{priceLine}</span>
              </div>
            </div>
          </section>

          {/* The rooms: a strip of photos under the intro, above the plans */}
          {roomPhotos.length > 0 && <RoomStrip photos={roomPhotos} />}

          {/* Intro + perk cards */}
          <section className="mp-section" style={{ borderBottom: `1px solid ${BORDER}` }}>
            <div style={{ maxWidth: '1040px', margin: '0 auto' }}>
              <TrackIntro copy={copy} image={imageUrl(copy.image, 1200)} />
              {perks.length > 0 && (
                <div style={{ marginTop: '48px' }}>
                  {copy.perksLabel && <Reveal style={{ textAlign: 'center' }}><span style={sectionLabel}>{copy.perksLabel}</span></Reveal>}
                  <div className="mp-perks" data-count={perks.length}>
                    {perks.map((p, i) => (
                      <Reveal key={p._key ?? p.title ?? i} index={i}>
                        <PerkCardView index={i} icon={perkIcon(p)} title={p.title} body={fillMinHours(p.body, plans?.minBookingHours)} />
                      </Reveal>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Plans */}
          <section id="plans" className="mp-section" style={{ borderBottom: `1px solid ${BORDER}` }}>
            <div style={{ maxWidth: '1040px', margin: '0 auto' }}>
              <Reveal style={{ textAlign: 'center', marginBottom: '28px' }}>
                {copy.planLabel && <span style={sectionLabel}>{copy.planLabel}</span>}
                {copy.planIntro && <p style={{ fontFamily: F_BODY, fontSize: '15px', color: MUTED, lineHeight: 1.6, margin: '0 auto', maxWidth: '520px' }}>{copy.planIntro}</p>}
              </Reveal>
              <PlanList plans={plans} copy={copy} founding={founding} />
            </div>
          </section>

          {/* Your set, on our socials */}
          {c.socials && (c.socials.heading || c.socials.body) && (
            <section className="mp-section" style={{ borderBottom: `1px solid ${BORDER}` }}>
              <Reveal className="mp-split" style={{ maxWidth: '1040px', margin: '0 auto' }}>
                <div>
                  {c.socials.eyebrow && <span style={sectionLabel}>{c.socials.eyebrow}</span>}
                  {c.socials.heading && (
                    <h2 className="mh" style={{ fontSize: 'clamp(28px, 5vw, 40px)', color: TEXT, margin: '0 0 14px', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                      <Headline text={c.socials.heading} />
                    </h2>
                  )}
                  {c.socials.body && <p style={{ fontFamily: F_BODY, fontSize: '16px', color: MUTED, lineHeight: 1.65, margin: 0 }}>{c.socials.body}</p>}
                </div>
                <img
                  src={imageUrl(c.socials.image, 1200) ?? FALLBACK_IMAGES.socials}
                  alt={c.socials.imageAlt || 'A DJ on the decks at Studio 808'}
                  loading="lazy"
                  className="mp-media"
                  style={{ aspectRatio: '16 / 9', objectPosition: 'center 45%' }}
                />
              </Reveal>
            </section>
          )}

          {/* FAQ */}
          {(copy.faq?.length ?? 0) > 0 && (
            <section className="mp-section" style={{ borderBottom: `1px solid ${BORDER}` }}>
              <div style={{ maxWidth: '1040px', margin: '0 auto' }}>
                <Reveal style={{ marginBottom: '32px' }}>
                  {copy.faqLabel && <span style={sectionLabel}>{copy.faqLabel}</span>}
                  {copy.faqHeading && (
                    <h2 className="mh" style={{ fontSize: 'clamp(28px, 5vw, 44px)', color: TEXT, margin: 0, letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                      <Headline text={copy.faqHeading} />
                    </h2>
                  )}
                </Reveal>
                <div className="mp-grid2">
                  {copy.faq!.map((f, i) => (
                    <Reveal key={f._key ?? f.q ?? i} index={i % 2}>
                      <div className="mp-card" style={{ padding: '24px' }}>
                        <h3 style={{ fontFamily: F_BODY, fontSize: '16px', fontWeight: 700, color: TEXT, margin: '0 0 8px', lineHeight: 1.4 }}>{f.q}</h3>
                        <p style={{ fontFamily: F_BODY, fontSize: '14px', color: MUTED, margin: 0, lineHeight: 1.65 }}>{f.a}</p>
                      </div>
                    </Reveal>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Studio 4: booked on its own, not part of the membership */}
          {studio4Note && (studio4Note.heading || studio4Note.body) && <Studio4Note note={studio4Note} />}

          {/* Join */}
          {copy.cta && (
            <section className="mp-cta" style={{ textAlign: 'center' }}>
              <Reveal style={{ maxWidth: '640px', margin: '0 auto' }}>
                {copy.cta.heading && (
                  <h2 className="mh" style={{ fontSize: 'clamp(28px, 5vw, 44px)', color: TEXT, margin: '0 0 16px', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                    <Headline text={copy.cta.heading} />
                  </h2>
                )}
                {copy.cta.body && <p style={{ fontFamily: F_BODY, fontSize: '16px', color: MUTED, margin: '0 0 28px', lineHeight: 1.65 }}>{copy.cta.body}</p>}
                <a href={joinUrl()} className="mp-btn" style={{ fontSize: '15px', padding: '16px 32px' }}>
                  {copy.cta.buttonLabel || 'Join the membership'}
                </a>
              </Reveal>
            </section>
          )}
        </main>
      )}
    </>
  )
}

/**
 * schema.org data for the page: one membership Service for DJs and
 * producers, its live plans as offers (names and prices as Cue returns them,
 * none while Cue is unreachable). A term plan's price is its upfront price.
 */
function membershipJsonLd(c: MembershipPageContent, plans: MembershipPlan[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Studio 808 Membership',
    serviceType: 'Studio membership',
    description: c.seoDescription || c.intro || undefined,
    url: 'https://www.studio-808.com/membership',
    provider: { '@type': 'LocalBusiness', name: 'Studio 808', url: 'https://www.studio-808.com' },
    areaServed: { '@type': 'City', name: 'Chelmsford' },
    audience: [{ '@type': 'Audience', audienceType: 'DJs' }, { '@type': 'Audience', audienceType: 'Music producers' }],
    ...(plans.length > 0 ? {
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Membership plans',
        itemListElement: sortPlans(plans).map(p => ({
          '@type': 'Offer',
          name: p.name,
          priceCurrency: 'GBP',
          ...(isPrepaid(p)
            ? { price: String(p.termPrice), description: `Paid once for ${p.termMonths} months (${formatPounds(p.monthlyPrice)} a month).` }
            : { price: String(p.monthlyPrice), priceSpecification: { '@type': 'UnitPriceSpecification', price: String(p.monthlyPrice), priceCurrency: 'GBP', unitText: 'per month' } }),
          url: joinUrl(),
        })),
      },
    } : {}),
  }
}

/** Who the membership is for: two quiet cards under the hero intro, where the old DJ / producer picker sat. */
function Audiences({ items }: { items: PerkCard[] }) {
  return (
    <ul className="mp-aud" aria-label="Who the membership is for">
      {items.map((a, i) => (
        <li key={a._key ?? a.title} className="mp-aud-item mp-seq" style={{ '--s': 4 + i * 0.5 } as CSSProperties}>
          {a.icon && <span className="mp-aud-icon"><Icon name={a.icon} size={20} color={TEXT} /></span>}
          <span>
            <span className="mp-aud-title">{a.title}</span>
            {a.body && <span className="mp-aud-body">{a.body}</span>}
          </span>
        </li>
      ))}
    </ul>
  )
}

// Room strip photos: 4:3, cropped to each photo's hotspot, in the browser's
// best format. Three across from 640px (a third of the 1040px column at
// most), a swipeable row of 80% wide cards below that.
const ROOM_WIDTHS = [400, 600, 800, 1200]
const ROOM_SIZES = '(min-width: 1088px) 336px, (min-width: 640px) calc((100vw - 80px) / 3), 80vw'
const roomSrc = (image: MembershipImage, width: number) =>
  urlFor(image).width(width).height(Math.round(width * 3 / 4)).fit('crop').auto('format').url()

/** Up to three room photos, each with its caption underneath. Hidden when none are set. */
function RoomStrip({ photos }: { photos: RoomPhoto[] }) {
  return (
    <section className="mp-rooms-section" aria-label="The rooms" style={{ borderBottom: `1px solid ${BORDER}` }}>
      <Reveal as="ul" className="mp-rooms" style={{ maxWidth: '1040px', margin: '0 auto' }}>
        {photos.map((p, i) => (
          <li key={p._key ?? i} className="mp-room">
            <figure style={{ margin: 0 }}>
              <img
                src={roomSrc(p.image!, 800)}
                srcSet={ROOM_WIDTHS.map(w => `${roomSrc(p.image!, w)} ${w}w`).join(', ')}
                sizes={ROOM_SIZES}
                width={800}
                height={600}
                alt={p.alt || ''}
                loading="lazy"
                decoding="async"
                className="mp-media mp-room-img"
              />
              {p.caption && <figcaption className="mp-room-cap"><RoomCaption text={p.caption} /></figcaption>}
            </figure>
          </li>
        ))}
      </Reveal>
    </section>
  )
}

/** "Studio 1: decks and turntables" sets the room name in bold; any other caption reads as written. */
function RoomCaption({ text }: { text: string }) {
  const m = text.match(/^([^:]{1,24}:)\s*(.*)$/)
  if (!m) return <>{text}</>
  return <><strong>{m[1]}</strong> {m[2]}</>
}

function Studio4Note({ note }: { note: NonNullable<MembershipPageContent['studio4Note']> }) {
  return (
    <section className="mp-section" aria-labelledby="mp-s4-h" style={{ borderBottom: `1px solid ${BORDER}` }}>
      <Reveal className="mp-card mp-card-static mp-s4" style={{ maxWidth: '1040px', margin: '0 auto' }}>
        <img
          src={imageUrl(note.image, 800) ?? FALLBACK_IMAGES.studio4}
          alt={note.imageAlt || 'Studio 4 at Studio 808 Chelmsford'}
          loading="lazy"
          className="mp-s4-img"
        />
        <div className="mp-s4-text">
          {note.eyebrow && <span style={sectionLabel}>{note.eyebrow}</span>}
          {note.heading && (
            <h2 id="mp-s4-h" className="mh" style={{ fontSize: 'clamp(24px, 4vw, 32px)', color: TEXT, margin: '0 0 10px', letterSpacing: '-0.02em', lineHeight: 1.15 }}>
              <Headline text={note.heading} />
            </h2>
          )}
          {note.body && <p style={{ fontFamily: F_BODY, fontSize: '15px', color: MUTED, lineHeight: 1.65, margin: '0 0 18px', maxWidth: '52ch' }}>{note.body}</p>}
          <Link to={STUDIO_4_PATH} className="mp-link">
            {note.linkLabel || 'See Studio 4'}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </Link>
        </div>
      </Reveal>
    </section>
  )
}

function TrackIntro({ copy, image }: { copy: TrackCopy; image: string | null }) {
  const text = (
    <div style={{ textAlign: image ? 'left' : 'center', maxWidth: image ? undefined : '640px', margin: image ? undefined : '0 auto' }}>
      {copy.heading && (
        <h2 className="mh" style={{ fontSize: 'clamp(30px, 6vw, 48px)', color: TEXT, margin: '0 0 16px', letterSpacing: '-0.02em', lineHeight: 1.08 }}>
          <Headline text={copy.heading} />
        </h2>
      )}
      {copy.intro && <p style={{ fontFamily: F_BODY, fontSize: '16px', color: MUTED_LT, lineHeight: 1.65, margin: 0 }}>{copy.intro}</p>}
      {(copy.highlight || (copy.stats?.length ?? 0) > 0) && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '20px', justifyContent: image ? 'flex-start' : 'center' }}>
          {copy.highlight && <Pill icon="tag">{copy.highlight}</Pill>}
          {copy.stats?.map(s => <Pill key={s}>{s}</Pill>)}
        </div>
      )}
    </div>
  )
  if (!image) return <Reveal>{text}</Reveal>
  return (
    <Reveal className="mp-split">
      {text}
      <img src={image} alt={copy.imageAlt || ''} className="mp-media" style={{ aspectRatio: '3 / 2' }} />
    </Reveal>
  )
}

function Pill({ icon, children }: { icon?: string; children: ReactNode }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontFamily: F_BODY, fontSize: '13px', fontWeight: 600, color: TEXT, border: `1px solid ${BORDER_SM}`, borderRadius: '999px', padding: '8px 14px', lineHeight: 1.3, textAlign: 'left' }}>
      {icon && <Icon name={icon} size={15} color={TEXT} />}
      {children}
    </span>
  )
}

function PerkCardView({ index, icon, title, body }: { index: number; icon?: string | null; title?: string | null; body?: string | null }) {
  return (
    <div className="mp-card" style={{ padding: '24px' }}>
      <div style={{ width: '40px', height: '40px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(240,237,232,0.06)', border: `1px solid ${BORDER_SM}`, marginBottom: '16px', fontFamily: F_BODY, fontWeight: 700, color: TEXT }}>
        {icon ? <Icon name={icon} color={TEXT} /> : index + 1}
      </div>
      {title && <h3 style={{ fontFamily: F_BODY, fontSize: '16px', fontWeight: 700, color: TEXT, margin: '0 0 6px' }}>{title}</h3>}
      {body && <p style={{ fontFamily: F_BODY, fontSize: '14px', color: MUTED, margin: 0, lineHeight: 1.6 }}>{body}</p>}
    </div>
  )
}

function PlanList({ plans, copy, founding }: {
  plans: Plans | undefined
  copy: TrackCopy
  founding: FoundingStatus
}) {
  if (!plans) {
    return (
      <div className="pc-scope pc-set" data-count={3} aria-busy="true" aria-label="Loading plans">
        {[0, 1, 2].map(i => <div key={i} className="pc-card" style={{ minHeight: '420px', pointerEvents: 'none' }} />)}
      </div>
    )
  }
  const list = sortPlans(plans.plans)
  if (list.length === 0) {
    return <p style={{ fontFamily: F_BODY, fontSize: '15px', color: MUTED, textAlign: 'center' }}>No plans are open right now. Check back soon.</p>
  }

  // With Cue unreachable the plans are the Sanity fallback: no live prices,
  // nothing founding, and each card links to Cue's current prices.
  const live = plans.source === 'cue'
  const f: FoundingStatus | null = live ? founding : null
  const heroKey = heroPlanKey(list, f)
  const months = meterMonths(list)
  const slugs = planSlugs(list)

  // Rolling first, then prepaid terms by length, each card carrying its own
  // terms line, so the footnote holds only the credit line.
  return (
    <div className="pc-scope pc-fade">
      <div className="pc-set" data-count={list.length}>
        {list.map((p, i) => (
          <Reveal key={p.key} index={i}>
            <PlanCard
              plan={p}
              slug={slugs.get(p.key)}
              model={planCardModel(p, { plans: list, rooms: plans.rooms, founding: f })!}
              showPrice={live}
              meterMonths={months}
              hero={live && list.length > 1 && p.key === heroKey}
              heroLabel={copy.bestValueLabel || 'Best value'}
              joinHref={joinUrl()}
              joinLabel={copy.joinLabel || 'Join Now'}
            />
          </Reveal>
        ))}
      </div>
      <PlanFootnote lines={[copy.creditLine]} />
    </div>
  )
}

/** The hero heading, revealed in two beats: the lead, then the serif tail. */
function HeroHeading({ text }: { text: string }) {
  const m = text.match(/^(.*?)\*(.+)\*\s*$/)
  if (!m) return <span className="mp-seq" style={{ '--s': 1 } as CSSProperties}>{text}</span>
  return (
    <>
      <span className="mp-seq" style={{ '--s': 1 } as CSSProperties}>{m[1].trimEnd()}</span>
      {m[1].endsWith(' ') ? ' ' : null}
      <em className="mp-seq" style={{ '--s': 2 } as CSSProperties}>{m[2]}</em>
    </>
  )
}

/**
 * A perk card's icon. The WhatsApp perk (key "whatsapp") always gets the chat
 * bubble, even when Sanity still sends "megaphone" for it.
 */
function perkIcon(p: { _key?: string; icon?: string | null }): string | null | undefined {
  return p._key === 'whatsapp' ? 'chat' : p.icon
}

const ICON_PATHS: Record<string, ReactNode> = {
  mic: <><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4M8 22h8" /></>,
  megaphone: <><path d="M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1z" /><path d="M17 8a5 5 0 0 1 0 8M7 14l1 5h3l-1-5" /></>,
  tag: <><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" /><circle cx="7.5" cy="7.5" r="1.5" /></>,
  disc: <><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="2" /></>,
  sliders: <><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" /></>,
  chat: <><path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 20.5l1.6-5.1A8.4 8.4 0 1 1 21 11.5z" /></>,
}

function Icon({ name, size = 22, color }: { name: string; size?: number; color: string }) {
  const path = ICON_PATHS[name]
  if (!path) return null
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
      {path}
    </svg>
  )
}

// Mobile first: one column and a 16px gutter by default, widening from 640px and 900px.
// One card radius (12px), one pill radius (999px), one shadow (--mp-shadow,
// with the reveal styles in index.css).
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'
const CSS = `
  .mp-hero { position: relative; overflow: hidden; padding: 120px 16px 48px; }
  .mp-hero-media { position: absolute; inset: 0; }
  .mp-hero-media::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(13,13,13,0.8) 0%, rgba(13,13,13,0.86) 55%, ${BG} 100%); }
  .mp-hero-bg { width: 100%; height: 100%; object-fit: cover; display: block; transform-origin: 50% 40%; animation: mp-zoom 18s ${EASE_OUT} both; }
  @keyframes mp-zoom { from { transform: scale(1.12); } to { transform: scale(1); } }
  .mp-seq { display: inline-block; animation: mp-rise 700ms ${EASE_OUT} both; animation-delay: calc(var(--s, 0) * 110ms + 120ms); }
  p.mp-seq { display: block; }
  @keyframes mp-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }

  /* Who it is for: where the DJ / producer picker sat, two quiet cards, not buttons */
  .mp-aud { list-style: none; padding: 0; display: grid; grid-template-columns: 1fr; gap: 10px; max-width: 560px; margin: 32px auto 0; text-align: left; }
  .mp-aud-item.mp-seq { display: flex; }
  .mp-aud-item { align-items: flex-start; gap: 12px; border: 1px solid ${BORDER_SM}; border-radius: 12px; padding: 14px 16px; background: rgba(13,13,13,0.55); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
  .mp-aud-icon { width: 36px; height: 36px; flex-shrink: 0; border-radius: 10px; display: flex; align-items: center; justify-content: center; background: rgba(240,237,232,0.06); border: 1px solid ${BORDER_SM}; }
  .mp-aud-title { display: block; font-family: ${F_BODY}; font-size: 15px; font-weight: 700; color: ${TEXT}; line-height: 1.3; }
  .mp-aud-body { display: block; margin-top: 3px; font-family: ${F_BODY}; font-size: 13px; color: ${MUTED_LT}; line-height: 1.5; }
  .mp-hero-actions.mp-seq { display: flex; }
  .mp-hero-actions { flex-direction: column; align-items: center; gap: 12px; margin-top: 28px; }
  .mp-hero-price { font-family: ${F_HEAD}; font-style: italic; font-size: 18px; color: ${MUTED_LT}; min-height: 1.3em; }

  .mp-section { padding: 56px 16px; }
  #plans, .pc-card { scroll-margin-top: 136px; }
  .mp-cta { padding: 72px 16px 88px; }
  .mp-grid2, .mp-perks { display: grid; grid-template-columns: 1fr; gap: 16px; }
  .mp-perks { margin-top: 4px; }
  .mp-split { display: grid; grid-template-columns: 1fr; gap: 28px; align-items: center; }
  .mp-sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
  main a:focus-visible { outline: 2px solid ${TEXT}; outline-offset: 3px; }
  .mp-subline { font-family: ${F_HEAD}; font-style: italic; font-size: clamp(18px, 2.4vw, 22px); line-height: 1.45; color: ${MUTED_LT}; margin: 0; max-width: 60ch; }

  /* Reveal: fade and rise once, siblings 70ms apart */
  .mp-grid2 > .rv, .mp-perks > .rv { display: flex; flex-direction: column; }
  .mp-grid2 > .rv > .mp-card, .mp-perks > .rv > .mp-card { flex: 1; }

  /* Cards, media, pills, buttons */
  .mp-card { background: ${SURF}; border: 1px solid ${BORDER}; border-radius: 12px; box-shadow: var(--mp-shadow); transition: transform 220ms ${EASE_OUT}, border-color 220ms ease; }
  .mp-media { display: block; width: 100%; object-fit: cover; border-radius: 12px; border: 1px solid ${BORDER}; box-shadow: var(--mp-shadow); }
  .mp-btn { position: relative; isolation: isolate; overflow: hidden; display: inline-block; background: ${ACCENT}; color: ${BG}; border: none; border-radius: 999px; padding: 13px 28px; font-family: ${F_BODY}; font-size: 14px; font-weight: 700; line-height: 1; text-align: center; text-decoration: none; white-space: nowrap; cursor: pointer; }
  .mp-btn::before { content: ''; position: absolute; inset: 0; z-index: -1; background: ${TEXT}; transform: scaleX(0); transform-origin: left center; transition: transform 300ms ${EASE_OUT}; }
  .mp-link { display: inline-flex; align-items: center; gap: 8px; font-family: ${F_BODY}; font-size: 14px; font-weight: 700; color: ${TEXT}; text-decoration: none; border: 1px solid rgba(240,237,232,0.18); border-radius: 999px; padding: 10px 18px; transition: border-color 200ms ease; }
  .mp-link svg { transition: transform 220ms ${EASE_OUT}; }
  @media (hover: hover) and (pointer: fine) {
    .mp-card:not(.mp-card-static):hover { transform: translateY(-4px); border-color: rgba(232,53,90,0.7); }
    .mp-btn:hover::before { transform: scaleX(1); }
    .mp-link:hover { border-color: rgba(232,53,90,0.6); }
    .mp-link:hover svg { transform: translateX(3px); }
  }
  .mp-btn:focus-visible::before { transform: scaleX(1); }

  /* Room strip: a swipeable row on phones, three across from 640px */
  .mp-rooms-section { padding: 40px 0; }
  .mp-rooms { list-style: none; margin: 0; padding: 0 16px; display: grid; grid-auto-flow: column; grid-auto-columns: 80%; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding: 0 16px; overscroll-behavior-x: contain; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
  .mp-rooms::-webkit-scrollbar { display: none; }
  .mp-room { scroll-snap-align: start; min-width: 0; }
  .mp-room-img { aspect-ratio: 4 / 3; height: auto; }
  .mp-room-cap { margin-top: 12px; font-family: ${F_BODY}; font-size: 14px; line-height: 1.5; color: ${MUTED}; }
  .mp-room-cap strong { color: ${TEXT}; font-weight: 700; }

  /* Studio 4: a side note, photo beside the text */
  .mp-s4 { display: grid; grid-template-columns: 1fr; overflow: hidden; }
  .mp-s4-img { display: block; width: 100%; aspect-ratio: 16 / 9; object-fit: cover; }
  .mp-s4-text { padding: 24px; }

  @media (min-width: 640px) {
    .mp-hero { padding: 152px 24px 64px; }
    .mp-section { padding: 80px 24px; }
    .mp-rooms-section { padding: 56px 24px; }
    .mp-rooms { padding: 0; grid-auto-flow: row; grid-template-columns: repeat(3, 1fr); grid-auto-columns: auto; gap: 16px; overflow: visible; }
    .mp-cta { padding: 100px 24px; }
    .mp-grid2 { grid-template-columns: 1fr 1fr; }
    .mp-aud { grid-template-columns: 1fr 1fr; }
    .mp-hero-actions { flex-direction: row; justify-content: center; gap: 18px; }
    .mp-perks { grid-template-columns: 1fr 1fr; }
    .mp-s4 { grid-template-columns: minmax(220px, 2fr) 3fr; align-items: center; }
    .mp-s4-img { height: 100%; aspect-ratio: auto; min-height: 240px; }
    .mp-s4-text { padding: 32px 36px; }
  }
  @media (min-width: 900px) {
    .mp-perks[data-count="3"], .mp-perks[data-count="5"], .mp-perks[data-count="6"] { grid-template-columns: repeat(3, 1fr); }
    .mp-split { grid-template-columns: 1fr 1fr; gap: 48px; }
  }

  @media (prefers-reduced-motion: reduce) {
    .mp-hero-bg, .mp-seq { animation: none; }
    .mp-card, .mp-btn::before, .mp-link, .mp-link svg { transition: none; }
    .mp-card:not(.mp-card-static):hover { transform: none; }
    .mp-link:hover svg { transform: none; }
  }
`
