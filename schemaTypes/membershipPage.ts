import { defineType, defineField, defineArrayMember } from 'sanity'

// The /membership page. A SINGLETON: one document, id "membershipPage",
// pinned in the desk by sanity.config.ts. All of the page's copy lives here,
// so it can change without a deploy.
//
// Studio 808 has ONE membership, for DJs and producers. Its copy lives in
// the "Membership" group (field name `dj`, Cue's membership_type for these
// plans; never shown on the page).
//
// Plan names and prices are read live from Cue (book.studio-808.com) when the
// page loads. The Tiers below are the fallback for when Cue cannot be reached.
// Each names the Cue plan it stands in for by Cue tier id, never by name, so a
// plan renamed in Cue keeps its match.
//
// Headings: wrap the ending in *stars* for the serif italic tail, e.g.
// "More than *studio time.*"

const HEADING_HELP = 'Wrap the ending in *stars* for the serif italic tail, e.g. More than *studio time.*'

const faqItem = defineArrayMember({
  type: 'object',
  name: 'faqItem',
  fields: [
    defineField({ name: 'q', title: 'Question', type: 'string', validation: r => r.required() }),
    defineField({ name: 'a', title: 'Answer', type: 'text', rows: 3, validation: r => r.required() }),
  ],
  preview: { select: { title: 'q', subtitle: 'a' } },
})

const perkCard = defineArrayMember({
  type: 'object',
  name: 'perkCard',
  fields: [
    defineField({ name: 'title', title: 'Title', type: 'string', validation: r => r.required() }),
    defineField({ name: 'body', title: 'Text', type: 'text', rows: 2, description: '{minHours} is replaced by the minimum booking length set in Cue, e.g. "2 hours".' }),
    defineField({
      name: 'icon',
      title: 'Icon (optional)',
      type: 'string',
      description: 'Leave empty to show the card number instead.',
      options: { list: [
        { title: 'Microphone', value: 'mic' },
        { title: 'Megaphone', value: 'megaphone' },
        { title: 'Tag', value: 'tag' },
        { title: 'Disc', value: 'disc' },
        { title: 'Sliders (producers)', value: 'sliders' },
      ] },
    }),
  ],
  preview: { select: { title: 'title', subtitle: 'body' } },
})

const membershipCopy = defineField({
  name: 'dj',
  title: 'Membership',
  type: 'object',
  description: 'The one membership, for DJs and producers.',
  options: { collapsible: true, collapsed: false },
  fields: [
    defineField({ name: 'heading', title: 'Heading', type: 'string', description: HEADING_HELP }),
    defineField({ name: 'intro', title: 'Intro', type: 'text', rows: 3 }),
    defineField({ name: 'highlight', title: 'Highlight pill (optional)', type: 'string' }),
    defineField({ name: 'stats', title: 'Stat pills (optional)', type: 'array', of: [{ type: 'string' }] }),
    defineField({ name: 'image', title: 'Image (optional)', type: 'image', options: { hotspot: true } }),
    defineField({ name: 'imageAlt', title: 'Image description (alt text)', type: 'string' }),
    defineField({ name: 'perksLabel', title: 'Perk cards label', type: 'string', description: 'e.g. Member perks' }),
    defineField({ name: 'perks', title: 'Perk cards', type: 'array', of: [perkCard], description: 'Shown two by two with four cards, three across with three, five or six. The perk lines on each plan card come from Cue, not from here.' }),
    defineField({ name: 'planLabel', title: 'Plans label', type: 'string', description: 'e.g. Membership' }),
    defineField({ name: 'planIntro', title: 'Plans intro (optional)', type: 'text', rows: 2 }),
    defineField({ name: 'foundingPriceNote', title: 'Founding line', type: 'string', description: 'Shown once above the plans while a plan\'s founding offer is open in Cue and places remain, followed by the places left, e.g. Founding price, locked for life. Hidden once every offer is closed.' }),
    defineField({ name: 'bestValueLabel', title: 'Best value pill', type: 'string', initialValue: 'Best value', description: 'On the plan with the lowest cost per month (a term plan counts its per-month equivalent).' }),
    defineField({ name: 'creditLine', title: 'Credit line (optional)', type: 'string', description: 'Small print under the plans. Keep it true for every plan: rollover and terms are on each plan card.' }),
    defineField({ name: 'foundingTerms', title: 'Terms while founding places remain', type: 'text', rows: 2, description: 'Small print under the plans while a founding offer is open in Cue; hidden once every offer is closed.' }),
    defineField({ name: 'joinLabel', title: 'Plan button label', type: 'string', initialValue: 'Join Now' }),
    defineField({ name: 'faqLabel', title: 'FAQ label', type: 'string', initialValue: 'FAQ' }),
    defineField({ name: 'faqHeading', title: 'FAQ heading', type: 'string', description: HEADING_HELP }),
    defineField({ name: 'faq', title: 'FAQ', type: 'array', of: [faqItem] }),
    defineField({
      name: 'cta',
      title: 'Join section (end of page)',
      type: 'object',
      fields: [
        defineField({ name: 'heading', title: 'Heading', type: 'string', description: HEADING_HELP }),
        defineField({ name: 'body', title: 'Text', type: 'text', rows: 2 }),
        defineField({ name: 'buttonLabel', title: 'Button label', type: 'string' }),
      ],
    }),
  ],
})

export default defineType({
  name: 'membershipPage',
  title: 'Membership page',
  type: 'document',
  groups: [
    { name: 'top', title: 'Top of page', default: true },
    { name: 'membership', title: 'Membership' },
    { name: 'socials', title: 'Socials block' },
    { name: 'studio4', title: 'Studio 4 note' },
    { name: 'tiers', title: 'Tiers' },
    { name: 'seo', title: 'SEO' },
  ],
  fields: [
    defineField({ name: 'eyebrow', title: 'Eyebrow', type: 'string', group: 'top' }),
    defineField({ name: 'heading', title: 'Heading', type: 'string', group: 'top', description: HEADING_HELP }),
    defineField({ name: 'intro', title: 'Intro', type: 'text', rows: 2, group: 'top' }),
    defineField({
      name: 'audiences',
      title: 'Who it is for',
      type: 'array',
      group: 'top',
      of: [perkCard],
      description: 'Two short cards under the intro, e.g. For DJs and For producers. Text only, not buttons.',
      validation: r => r.max(3),
    }),
    defineField({
      name: 'roomPhotos',
      title: 'Room photos',
      type: 'array',
      group: 'top',
      description: 'Up to three photos in a strip under the intro, above the plans, each with a short caption. Leave empty to hide the strip.',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'roomPhoto',
          fields: [
            defineField({ name: 'image', title: 'Image', type: 'image', options: { hotspot: true }, validation: r => r.required() }),
            defineField({ name: 'alt', title: 'Image description (alt text)', type: 'string', validation: r => r.required() }),
            defineField({ name: 'caption', title: 'Caption', type: 'string', description: 'e.g. Studio 1: all-in-one decks and turntables', validation: r => r.max(80) }),
          ],
          preview: { select: { title: 'caption', subtitle: 'alt', media: 'image' } },
        }),
      ],
      validation: r => r.max(3),
    }),

    { ...membershipCopy, group: 'membership' },

    defineField({
      name: 'socials',
      title: 'Socials block',
      type: 'object',
      group: 'socials',
      fields: [
        defineField({ name: 'eyebrow', title: 'Eyebrow', type: 'string' }),
        defineField({ name: 'heading', title: 'Heading', type: 'string', description: HEADING_HELP }),
        defineField({ name: 'body', title: 'Text', type: 'text', rows: 2 }),
        defineField({ name: 'image', title: 'Image', type: 'image', options: { hotspot: true } }),
        defineField({ name: 'imageAlt', title: 'Image description (alt text)', type: 'string' }),
      ],
    }),

    defineField({
      name: 'studio4Note',
      title: 'Studio 4 note',
      type: 'object',
      group: 'studio4',
      description: 'Near the end of the page: Studio 4 is not part of the membership. The button links to the Studio 4 page.',
      fields: [
        defineField({ name: 'eyebrow', title: 'Eyebrow', type: 'string' }),
        defineField({ name: 'heading', title: 'Heading', type: 'string', description: HEADING_HELP }),
        defineField({ name: 'body', title: 'Text', type: 'text', rows: 2 }),
        defineField({ name: 'linkLabel', title: 'Link label', type: 'string', initialValue: 'See Studio 4' }),
        defineField({ name: 'image', title: 'Image (optional)', type: 'image', options: { hotspot: true }, description: 'Leave empty for the bundled Studio 4 photo.' }),
        defineField({ name: 'imageAlt', title: 'Image description (alt text)', type: 'string' }),
      ],
    }),

    defineField({
      name: 'tiers',
      title: 'Tiers',
      type: 'array',
      group: 'tiers',
      description: 'Shown only when Cue cannot be reached; Cue\'s live plans win otherwise. Each tier names its Cue plan by Cue tier id, so renaming a plan in Cue never breaks the match.',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'tier',
          fields: [
            defineField({ name: 'cueTierId', title: 'Cue tier id', type: 'string', description: 'The plan\'s id in Cue (membership_tiers.id). Used to match this tier\'s founding price to Cue\'s plan.' }),
            defineField({ name: 'name', title: 'Name', type: 'string', description: 'Shown only while Cue is unreachable.', validation: r => r.required() }),
            defineField({ name: 'monthlyPrice', title: 'Monthly price (£)', type: 'number', description: 'Monthly plans. A term plan works its monthly figure out from the term price.', validation: r => r.positive() }),
            defineField({ name: 'foundingPrice', title: 'Founding price (£, monthly plans only)', type: 'number', validation: r => r.positive() }),
            defineField({ name: 'monthlyCredit', title: 'Monthly booking credit (£)', type: 'number', description: 'Used only when Cue cannot be reached; Cue\'s monthly credit wins otherwise.', validation: r => r.positive() }),
            defineField({ name: 'commitmentMonths', title: 'Minimum term (months)', type: 'number', initialValue: 0, validation: r => r.min(0) }),
            defineField({ name: 'termMonths', title: 'Term length (months, term plans only)', type: 'number', description: 'Set this and the term price for a plan paid upfront for a fixed term.', validation: r => r.integer().min(1) }),
            defineField({ name: 'termPrice', title: 'Term price (£, term plans only)', type: 'number', validation: r => r.positive() }),
            defineField({ name: 'creditRollover', title: 'Unused credit rolls over (term plans only)', type: 'boolean', initialValue: false }),
            defineField({ name: 'included', title: "What's included", type: 'array', of: [{ type: 'string' }] }),
            defineField({ name: 'track', title: 'Track', type: 'string', hidden: true, deprecated: { reason: 'One membership now. Tiers saved with a producer track are ignored.' }, readOnly: true }),
            defineField({ name: 'hoursPerMonth', title: 'Hours per month', type: 'number', hidden: true, deprecated: { reason: 'Hours plans are retired.' }, readOnly: true }),
          ],
          preview: {
            select: { title: 'name', price: 'monthlyPrice', months: 'termMonths', termPrice: 'termPrice' },
            prepare: ({ title, price, months, termPrice }) => ({ title, subtitle: months && termPrice ? `£${termPrice} for ${months} months` : `£${price ?? '?'}/mo` }),
          },
        }),
      ],
    }),

    defineField({ name: 'seoTitle', title: 'SEO title', type: 'string', group: 'seo' }),
    defineField({ name: 'seoDescription', title: 'SEO description', type: 'text', rows: 2, group: 'seo' }),
  ],
  preview: { prepare: () => ({ title: 'Membership page' }) },
})
