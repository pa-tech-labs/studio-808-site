// Membership plan cards, shared by /membership and the DJ Studios page's
// membership block: the card, the one founding line per view and the
// footnote under the set. The numbers come from lib/membershipPlans.js
// (planCardModel, foundingSummary); styles live in PlanCards.css under
// .pc-scope.

import type { CSSProperties } from 'react'
import { useInView } from '../hooks/useInView'
import {
  CUE_MEMBERSHIP_URL, foundingSummary, planSlug, type MembershipPlan, type PlanCardModel,
} from '../lib/membershipPlans.js'
import './PlanCards.css'

/** In place of a price when Cue's live prices could not be loaded. */
function PricesLink() {
  return (
    <p className="pc-price pc-price-off">
      <a href={CUE_MEMBERSHIP_URL} className="pc-prices-link">See current prices</a>
    </p>
  )
}

/**
 * A plan card, one of a set: rolling monthly or prepaid for a term. Every
 * line comes from planCardModel (lib/membershipPlans.js), so nothing here knows
 * a plan's name or price. `price` false (Cue unreachable) swaps the price
 * block for the "See current prices" link. The meter along the top shows the
 * months the plan covers out of the longest term on offer.
 */
export function PlanCard({ plan, slug, model, showPrice, meterMonths, hero, heroLabel, joinHref, joinLabel }: {
  plan: MembershipPlan
  /** The card's anchor; planSlug(plan) unless the set needs it made unique. */
  slug?: string
  model: PlanCardModel
  showPrice: boolean
  meterMonths: number
  hero: boolean
  heroLabel: string
  joinHref: string
  joinLabel: string
}) {
  const id = slug || planSlug(plan)
  const titleId = `${id}-title`
  const covered = Math.min(model.termMonths, meterMonths)
  const termText = model.prepaid ? `${model.termMonths} months, paid once` : 'Month to month'
  return (
    <article id={id} className={`pc-card pc-dj${hero ? ' pc-hero' : ''}`} aria-labelledby={titleId}>
      <div className="pc-dj-top">
        <div className="pc-meter" aria-hidden="true" style={{ '--n': meterMonths } as CSSProperties}>
          {Array.from({ length: meterMonths }, (_, i) => (
            <span key={i} className={i < covered ? 'pc-on' : model.prepaid ? undefined : 'pc-repeat'} style={{ '--i': i } as CSSProperties} />
          ))}
        </div>
        {hero && heroLabel && <span className="pc-best pc-best-inline">{heroLabel}</span>}
      </div>
      <p className="pc-dj-term">{termText}</p>
      <h3 id={titleId} className="pc-title">{plan.name}</h3>

      {showPrice ? (
        <div className="pc-dj-price">
          <p className="pc-price">
            <span className="pc-amount">{model.headline.amount}</span>
            <span className="pc-per">{model.headline.unit}</span>
            {model.was && <span className="pc-was"><span className="pc-sr">Standard price </span>{model.was}</span>}
          </p>
          {model.subline && <p className="pc-dj-sub">{model.subline}</p>}
        </div>
      ) : <PricesLink />}

      <ul className="pc-perks pc-dj-perks">
        {model.credit && (
          <li className="pc-dj-credit">
            <Check />
            <span><strong>{model.credit.amount}</strong><span className="pc-sr">. </span><span className="pc-dj-note">{model.credit.note}</span></span>
          </li>
        )}
        {model.discount && <li className="pc-dj-credit"><Check /><span><strong>{model.discount}</strong></span></li>}
        {model.perks.map(item => <li key={item}><Check />{item}</li>)}
      </ul>

      <div className="pc-actions">
        {showPrice && model.saving && <p className="pc-dj-saving">{model.saving}</p>}
        {model.terms && <p className="pc-dj-terms">{model.terms}</p>}
        <a href={joinHref} className="pc-join">
          {joinLabel}<span className="pc-sr">: {plan.name}</span>
        </a>
      </div>
    </article>
  )
}

function Check() {
  return (
    <span className="pc-check" aria-hidden="true">
      <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 6.2 5 8.6l4.5-5" /></svg>
    </span>
  )
}

/** The founding line, once per view: the note, places left, and a bar of places taken. */
export function FoundingLine({ note, remaining, cap }: { note: string | null | undefined; remaining: number | null; cap: number }) {
  const { ref, inView } = useInView<HTMLDivElement>()
  const f = foundingSummary(note, remaining, cap)
  if (!f.show) return null
  return (
    <div ref={ref} className={`pc-founding${inView ? ' pc-founding-in' : ''}`}>
      <p>{f.label}{f.count && <>, <strong>{f.count}</strong></>}</p>
      {f.taken != null && (
        <div className="pc-founding-bar" role="img" aria-label={`${f.taken} of ${f.cap} founding places taken`}>
          {Array.from({ length: f.cap }, (_, i) => (
            <span key={i} className={i < f.taken! ? 'pc-taken' : undefined}>
              <span style={{ '--i': i } as CSSProperties} />
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

/** The fine print, once under the grid instead of on every card. */
export function PlanFootnote({ lines }: { lines: (string | null | undefined)[] }) {
  const shown = lines.map(l => (l ?? '').trim()).filter(Boolean)
  if (shown.length === 0) return null
  return <div className="pc-footnote">{shown.map(l => <p key={l}>{l}</p>)}</div>
}
