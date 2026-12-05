import { defineType, defineField } from 'sanity'
import { CUE_ROOM_SLUG_PATTERN } from '../src/lib/roomBookingUrl.js'

export default defineType({
  name: 'studio',
  title: 'Studio',
  type: 'document',
  fields: [
    defineField({ name: 'name', title: 'Name (e.g. Studio 1 — Performer)', type: 'string', validation: r => r.required() }),
    defineField({ name: 'slug', title: 'Slug', type: 'slug', options: { source: 'name' }, validation: r => r.required() }),
    defineField({ name: 'studioNumber', title: 'Studio Number (e.g. 01)', type: 'string', validation: r => r.required() }),
    defineField({ name: 'tagline', title: 'Tagline (e.g. Performer)', type: 'string', validation: r => r.required() }),
    defineField({
      name: 'shortDescription',
      title: 'Short Description (home page card)',
      type: 'text',
      rows: 2,
      description: 'One or two sentences shown on the home page studio card.',
    }),
    defineField({
      name: 'positioning',
      title: 'What this room is for',
      type: 'text',
      rows: 3,
      description: 'Shown beside the price card on the studio page, so nobody books this room expecting another. The words "book Studio 4" link to the Studio 4 page. Leave empty to use the site default.',
    }),
    defineField({
      name: 'positioningShort',
      title: 'What this room is for (home page card, one line)',
      type: 'string',
      description: 'One line on the home page studio card. Leave empty to use the site default.',
    }),
    defineField({
      name: 'description',
      title: 'Full Description',
      type: 'text',
      rows: 4,
      description: 'Longer description shown on the studio detail page.',
    }),
    defineField({ name: 'hourlyRate', title: 'Hourly Rate (£)', type: 'number', validation: r => r.required().min(1) }),
    defineField({ name: 'minimumHours', title: 'Minimum Hours', type: 'number', validation: r => r.required().min(1) }),
    defineField({ name: 'capacity', title: 'Capacity (e.g. Up to 8 people)', type: 'string' }),
    defineField({
      name: 'tags',
      title: 'Home Page Tags',
      type: 'array',
      of: [{ type: 'string' }],
      description: 'Short feature tags shown on the home page card (e.g. Streaming, Air Con).',
    }),
    defineField({
      name: 'equipment',
      title: 'Equipment List',
      type: 'array',
      of: [{ type: 'string' }],
    }),
    defineField({
      name: 'services',
      title: 'Services & Pricing',
      type: 'array',
      description: 'Only needed for the Production Studio. Dry hire, with engineer, mix & master, etc.',
      of: [
        {
          type: 'object',
          name: 'service',
          fields: [
            defineField({ name: 'name', title: 'Service Name', type: 'string' }),
            defineField({ name: 'price', title: 'Price', type: 'string' }),
            defineField({ name: 'description', title: 'Description', type: 'text', rows: 2 }),
          ],
        },
      ],
    }),
    defineField({ name: 'note', title: 'Important Note (optional)', type: 'string', description: 'Shown as a warning box on the studio detail page.' }),
    defineField({ name: 'pageHref', title: 'Page URL (e.g. /dj-studio)', type: 'string' }),
    defineField({
      name: 'cueRoomSlug',
      title: 'Booking room slug',
      type: 'string',
      description: 'Matches the Booking link in Cue > Rooms, e.g. studio-2',
      // Same rule as the booking side, so every value saved here is one the
      // booking page can match. Empty is allowed: the Book button then opens
      // the plain booking page rather than a guessed room.
      validation: r => r
        .max(40)
        .regex(CUE_ROOM_SLUG_PATTERN, { name: 'lowercase letters, digits and hyphens' }),
    }),
    defineField({
      name: 'heroImage',
      title: 'Hero Image',
      type: 'image',
      options: { hotspot: true },
    }),
    defineField({
      name: 'galleryImages',
      title: 'Gallery Images',
      type: 'array',
      of: [{ type: 'image', options: { hotspot: true } }],
    }),
    defineField({
      name: 'sortOrder',
      title: 'Sort Order',
      type: 'number',
      description: 'Studio 1 = 1, Studio 2 = 2, etc.',
      validation: r => r.required(),
    }),
  ],
  orderings: [
    {
      title: 'Sort Order',
      name: 'sortOrderAsc',
      by: [{ field: 'sortOrder', direction: 'asc' }],
    },
  ],
  preview: {
    select: { title: 'name', subtitle: 'tagline', media: 'heroImage' },
  },
})
