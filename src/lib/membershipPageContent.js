// Copy for the /membership page. Pure data in the shape of the Sanity
// "membershipPage" singleton (schemaTypes/membershipPage.ts):
// seedMembershipPage.ts writes it to Sanity, and the page renders it as is
// when the singleton is missing or unreachable, so the page never goes blank.
// Once seeded, edit the copy in the studio, not here.
//
// Studio 808 has ONE membership, for DJs and producers. The membership's
// copy sits under `dj`, the singleton's original field name (Cue's
// membership_type for these plans); it is never shown.
//
// Headings mark their serif italic tail with *stars*, as elsewhere on the
// site (components/Headline.tsx). Array items carry the _key Sanity needs.

const faq = (key, q, a) => ({ _key: key, _type: 'faqItem', q, a })
const card = (key, title, body, icon) => ({ _key: key, _type: 'perkCard', title, body, ...(icon ? { icon } : {}) })
const tier = (key, t) => ({ _key: key, _type: 'tier', ...t })

export const membershipPageContent = {
  _id: 'membershipPage',
  _type: 'membershipPage',

  seoTitle: 'Membership for DJs and Producers | Studio 808 Chelmsford',
  seoDescription:
    'One Studio 808 membership for DJs and producers in Chelmsford. Monthly booking credit, member rates in Studios 1, 2 and 3, members-only late-night hours and more.',

  eyebrow: 'Studio 808 Membership',
  heading: 'More than *studio time.*',
  intro: 'One membership for DJs and producers, with member rates in Studios 1, 2 and 3.',

  audiences: [
    card('djs', 'For DJs', 'Studios 1 and 3, from the XDJ-AZ to CDJ-3000s and the DJM-A9.', 'disc'),
    card('producers', 'For producers', 'Studio 2 for beats, sketches and ideas.', 'sliders'),
  ],

  dj: {
    heading: 'Your creative space. *Every month.*',
    intro:
      'Booking credit every month, spent at member rates in Studios 1, 2 and 3, plus members-only late-night hours. Whether you mix or make beats.',
    highlight: 'Member-only promos and discounts that non-members never get',
    stats: [],
    perksLabel: 'Member perks',
    perks: [
      card('events', 'Play at 808 events', 'Member-only slots to play our nights, to a real crowd.', 'mic'),
      card('featured', 'Get featured', 'Get the chance to be featured on our socials and YouTube channel, with your social posts reshared and collaborated on by the Studio 808 accounts.', 'megaphone'),
      card('discounts', 'Member-only discounts', 'Exclusive promos and discounts that non-members never get, on top of your member rates.', 'tag'),
      card('studio-2', 'Make beats in Studio 2', 'Member rates in Studio 2 for beats, sketches and ideas. Bring your laptop and plug in.', 'sliders'),
    ],
    planLabel: 'Membership',
    planIntro: '',
    foundingPriceNote: 'Founding price, locked for life',
    bestValueLabel: 'Best value',
    creditLine: 'Booking credit every month, spent at member rates in Studios 1, 2 and 3, plus members-only late-night hours.',
    foundingTerms: 'Founding memberships: 3-month initial term, then monthly rolling. Standard memberships: monthly rolling, cancel anytime.',
    joinLabel: 'Join Now',
    faqLabel: 'FAQ',
    faqHeading: 'Common *questions.*',
    faq: [
      faq('each-month', 'What do I get each month?', 'Booking credit to spend at member rates (each plan shows how much), member rates in Studios 1, 2 and 3, members-only late-night hours, the chance to be featured on our socials and YouTube, and invites to member events.'),
      faq('who', 'Is it for DJs or producers?', 'Both. It is one membership: DJs book Studios 1 and 3, producers book Studio 2 for beats, sketches and ideas, and every member can book all three at member rates.'),
      faq('arrive', 'When does my credit arrive?', 'As soon as you join, then every month after that: the full amount each time, whatever day of the month you joined. Term plans are paid once, and the credit still arrives monthly. It shows up in your dashboard within a minute or two.'),
      faq('rollover', 'Does unused credit roll over?', 'On the monthly plan, no: whatever is left when your next payment renews your credit is gone. On the term plans, unused credit rolls over until your term ends.'),
      faq('rooms', 'Which rooms does it cover?', 'Studios 1, 2 and 3. Studio 4 is not part of the membership: it is booked separately with our in-house engineer, or room-only on request.'),
      faq('cancel', 'Can I cancel?', 'The monthly plan rolls month to month, so you can cancel whenever you like. Term plans are paid once for the whole term and end when it does. They never renew automatically, so there is nothing to cancel.'),
    ],
    cta: {
      heading: 'Credit in your pocket, *every month.*',
      body: 'Your booking credit lands as soon as you join, and again every month of your membership.',
      buttonLabel: 'Join the membership',
    },
  },

  socials: {
    eyebrow: 'Get seen',
    heading: 'Your set, *on our socials*',
    body: 'Members get featured across the Studio 808 socials and YouTube, with your own posts reshared and collaborated on.',
    imageAlt: 'A DJ on the decks at Studio 808',
  },

  studio4Note: {
    eyebrow: 'Studio 4',
    heading: 'Recording with *an engineer?*',
    body: 'Studio 4 is not part of the membership. It is booked separately with our in-house engineer, or room-only on request.',
    linkLabel: 'See Studio 4',
    imageAlt: 'Studio 4, the production room at Studio 808 Chelmsford',
  },

  // Fallback plans, used only when Cue's tiers endpoint cannot be reached.
  // Each names the Cue tier it stands in for by id (cueTierId), never by
  // name. Prices mirror Cue's membership_tiers rows as of 2026-12-05.
  tiers: [
    tier('member-monthly', {
      cueTierId: 'e782a93d-8bee-45ed-a8d5-5769e3a73783',
      name: '808 Member', monthlyPrice: 25, monthlyCredit: 25, commitmentMonths: 0,
      included: ['Member rates in Studios 1, 2 and 3', 'Members-only late-night hours'],
    }),
    tier('member-3-months', {
      cueTierId: '512521f1-a67d-4cba-81a0-0c1a2e58fda0',
      name: '808 Member - 3 Months', monthlyPrice: 25, monthlyCredit: 25, termMonths: 3, termPrice: 75, creditRollover: true,
      included: ['10% off every booking in Studios 1, 2 and 3', 'Members-only late-night hours'],
    }),
    tier('member-6-months', {
      cueTierId: 'ee2dda77-d87d-4920-b171-c7eae4e0350c',
      name: '808 Member - 6 Months', monthlyPrice: 22, monthlyCredit: 25, termMonths: 6, termPrice: 132, creditRollover: true,
      included: ['15% off every booking in Studios 1, 2 and 3', 'Members-only late-night hours'],
    }),
  ],
}
