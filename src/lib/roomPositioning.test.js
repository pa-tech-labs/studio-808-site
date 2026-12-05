// Run: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { linkStudio4, roomPositioning, STUDIO_4_PATH } from '../config/roomPositioning.js'

test('Studio 2 says what it is for and points serious work to Studio 4', () => {
  const { text, short } = roomPositioning('Studio 2')
  assert.match(text, /^Studio 2 is our writing and beat-making room/)
  assert.match(text, /book Studio 4\.$/)
  assert.ok(short)
  assert.ok(!/—/.test(text + short), 'no em dashes')
})

test('Sanity wins when filled in, the fallback when empty', () => {
  assert.equal(roomPositioning('studio 2', { positioning: ' From Sanity ', positioningShort: '' }).text, 'From Sanity')
  assert.equal(roomPositioning('Studio 2', { positioning: '   ' }).text, roomPositioning('Studio 2').text)
  assert.deepEqual(roomPositioning('Studio 1'), { text: '', short: '' })
})

test('linkStudio4 links "book Studio 4", but not on the Studio 4 page', () => {
  const parts = linkStudio4('For mixing, book Studio 4.')
  assert.deepEqual(parts, [{ text: 'For mixing, ' }, { text: 'book Studio 4', href: STUDIO_4_PATH }, { text: '.' }])
  assert.deepEqual(linkStudio4('For mixing, book Studio 4.', STUDIO_4_PATH), [{ text: 'For mixing, book Studio 4.' }])
  assert.deepEqual(linkStudio4('No link here.'), [{ text: 'No link here.' }])
  assert.deepEqual(linkStudio4(''), [])
})
