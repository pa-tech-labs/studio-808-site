// Run: npm test
//
// Assistant replies render **bold**, links and line breaks, and never inject
// HTML (src/lib/chatFormat.js, rendered by ReplyText in ChatWidget.tsx).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { formatReply } from '../src/lib/chatFormat.js'

const CHAT_WIDGET = readFileSync('src/components/ChatWidget.tsx', 'utf8')
const CHAT_API = readFileSync('api/chat.js', 'utf8')
const shown = segs => segs.map(s => s.text).join('')

test('**bold** renders without asterisks', () => {
  const segs = formatReply('**bold** text')
  assert.deepEqual(segs, [{ text: 'bold', bold: true }, { text: ' text', bold: false }])
  assert.ok(!shown(segs).includes('*'))
})

test('the live reply: bold around the button name and the email', () => {
  const segs = formatReply('**Press "Message the team" below** or email **info@studio-808.com**.')
  assert.equal(shown(segs), 'Press "Message the team" below or email info@studio-808.com.')
  assert.deepEqual(segs.find(s => s.href), { text: 'info@studio-808.com', bold: true, href: 'mailto:info@studio-808.com' })
})

test('an email becomes a mailto link, without the full stop after it', () => {
  const segs = formatReply('Email info@studio-808.com.')
  assert.deepEqual(segs, [
    { text: 'Email ', bold: false },
    { text: 'info@studio-808.com', bold: false, href: 'mailto:info@studio-808.com' },
    { text: '.', bold: false },
  ])
})

test('booking URLs become links that open in a new tab, with or without https://', () => {
  const a = formatReply('Book here: https://book.studio-808.com/studio-808-058105e2?room=studio-3.').find(s => s.href)
  assert.deepEqual(a, { text: 'https://book.studio-808.com/studio-808-058105e2?room=studio-3', bold: false, href: 'https://book.studio-808.com/studio-808-058105e2?room=studio-3', newTab: true })
  const b = formatReply('Log in at book.studio-808.com/dashboard, then extend.').find(s => s.href)
  assert.deepEqual(b, { text: 'book.studio-808.com/dashboard', bold: false, href: 'https://book.studio-808.com/dashboard', newTab: true })
})

test('only https and mailto links are ever made', () => {
  const hrefs = formatReply('javascript:alert(1) http://evil.test data:text/html,x https://ok.test').filter(s => s.href).map(s => s.href)
  assert.deepEqual(hrefs, ['https://ok.test'])
})

test('a reply containing <script> is shown as text, and nothing renders HTML', () => {
  const text = 'Hi <script>alert(1)</script> <img src=x onerror=alert(1)>'
  assert.equal(shown(formatReply(text)), text)
  assert.ok(!CHAT_WIDGET.includes('dangerouslySetInnerHTML'))
  assert.ok(!CHAT_WIDGET.includes('innerHTML'))
})

test('line breaks are kept, and an unmatched ** stays as typed', () => {
  assert.equal(shown(formatReply('Line one\nLine **two**')), 'Line one\nLine two')
  assert.equal(shown(formatReply('2 ** 3')), '2 ** 3')
})

test('the system prompt asks for plain sentences', () => {
  assert.match(CHAT_API, /plain sentences only: no markdown headings, lists or tables/)
})
