import SEO from '../components/SEO'
import { BG, TEXT, MUTED, BORDER, F_HEAD, F_BODY, ACCENT, sectionLabel } from '../styles'

const EMAIL = 'admin@studio-808.com'

export default function MembershipTerms() {
  return (
    <>
      <SEO
        title="Membership Terms | Studio 808"
        description="The terms of Studio 808's 808 Member membership: booking credit, member rates, the rooms covered (Studios 1, 2 and 3), monthly and prepaid billing, and cancellation."
        canonical="/membership-terms"
      />

      {/* Header */}
      <section style={{ paddingTop: '152px', paddingBottom: '60px', paddingLeft: '24px', paddingRight: '24px', borderBottom: `1px solid ${BORDER}` }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <span style={sectionLabel}>Membership</span>
          <h1 className="mh" style={{ fontSize: 'clamp(32px, 5vw, 52px)', color: TEXT, margin: '0 0 16px', lineHeight: 1.1, letterSpacing: '-0.02em' }}>
            Membership Terms
          </h1>
          <p style={{ fontFamily: F_BODY, fontSize: '14px', color: MUTED, margin: 0 }}>Last updated: 5 December 2026</p>
        </div>
      </section>

      {/* Body */}
      <section style={{ background: BG, padding: '64px 24px 100px' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <style>{`
            .mt h2 { font-family: ${F_HEAD}; font-size: 22px; color: ${TEXT}; margin: 48px 0 16px; font-weight: 400; line-height: 1.25; }
            .mt h2:first-child { margin-top: 0; }
            .mt p { font-family: ${F_BODY}; font-size: 15px; color: rgba(240,237,232,0.7); line-height: 1.75; margin: 0 0 16px; }
            .mt a { color: ${ACCENT}; text-decoration: none; }
            .mt a:hover { text-decoration: underline; }
          `}</style>

          <div className="mt">
            <h2>1. The membership</h2>
            <p>
              808 Member is Studio 808's membership for DJs and producers. It is available as a monthly plan, a 3 month plan and a 6 month plan. The price and benefits of each plan are shown when you join.
            </p>

            <h2>2. Rooms covered</h2>
            <p>
              The membership covers Studios 1, 2 and 3. Booking credit and member discounts can be used in those rooms only.
            </p>

            <h2>3. Studio 4</h2>
            <p>
              Studio 4 is not included in any membership. It is booked separately with our in-house engineer, or as room-only hire on request, at the published rates.
            </p>

            <h2>4. Booking credit</h2>
            <p>
              Each plan includes booking credit every month, as shown on the plan. On the monthly plan, unused credit expires when your next payment renews it. On the 3 and 6 month plans, unused credit rolls over until your term ends, then expires. Credit has no cash value and cannot be transferred or refunded.
            </p>

            <h2>5. Member rates and hours</h2>
            <p>
              Members get the member rates or discount shown on their plan, and can book members-only hours where the booking page shows them. Member discounts apply to room hire only, not to add-ons such as extra recording time, and cannot be combined with offers marked as not combinable.
            </p>

            <h2>6. Monthly plan</h2>
            <p>
              The monthly plan is billed automatically each month from the day you join. You can cancel at any time from your dashboard. Your membership then stays active until the end of the month you have paid for, and no part-month refunds are given.
            </p>

            <h2>7. 3 and 6 month plans</h2>
            <p>
              These plans are paid once, in full, when you join. They run for 3 or 6 months from that date and do not renew automatically. Once your term has started it cannot be cancelled early and is not refunded, except where the law gives you the right to cancel.
            </p>

            <h2>8. Failed payments</h2>
            <p>
              If a monthly payment fails, your membership is paused and member rates and credit are unavailable. If payment is not made within 7 days, the membership ends. Rejoining is a new membership at the current price.
            </p>

            <h2>9. Founding memberships</h2>
            <p>
              The founding offer is closed to new members. Existing founding members keep their founding price for as long as their membership continues without a break.
            </p>

            <h2>10. Member perks</h2>
            <p>
              Perks such as playing at 808 events and being featured on our channels are offered at our discretion and are not guaranteed.
            </p>

            <h2>11. Bookings and conduct</h2>
            <p>
              All bookings are subject to our booking terms and studio rules, including the 2 hour minimum. If you are banned from the studio for breaking the studio rules, your membership ends immediately and no refund is given.
            </p>

            <h2>12. Producer Membership</h2>
            <p>
              The Producer Membership (monthly hours in Studio 4) closed on 5 December 2026 and is no longer offered.
            </p>

            <h2>13. Changes to membership</h2>
            <p>
              Studio 808 may amend membership pricing with 30 days notice to existing members.
            </p>

            <h2>14. Contact</h2>
            <p>
              Any questions, email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.
            </p>
          </div>
        </div>
      </section>
    </>
  )
}
