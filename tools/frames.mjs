/** Quay từng chuyển động thành khung hình liên tiếp để soi nhấp nháy, giật hình và nhịp.
 *  Dùng: node tools/frames.mjs <thư mục> [phone|wide] [tên cảnh...]      cần máy chủ dev ở cổng 5199
 *  Mỗi cảnh ra một thư mục khung hình (tên file là mili giây) và một dòng số đo nhịp khung của trình duyệt. */
import { chromium } from '@playwright/test'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
const [dir, size = 'phone', ...only] = process.argv.slice(2)
const LANG = process.env.LANG_ID ?? 'en'
const VP = size === 'wide' ? { width: 1440, height: 900 } : { width: 390, height: 844 }
const today = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5)
const words = ['heavy-traffic', 'rise-sharply', 'journey-time', 'fall-slightly', 'raise-concerns', 'public-transport']
const deck = Object.fromEntries(words.map((w) => [w, { stage: 0, due: today, lapses: 0 }]))
const base = { started: true, day: 1, phase: 'desk', work: null, cursor: 0, mail: [], mailDoneOn: today, results: [], history: {}, leads: { 1: 'a', 2: 'b', 3: 'a', 4: 'b', 5: 'b' }, deck: {}, readers: 1200, lastPlayed: null, finishedOn: null, dayOffset: 0, caseProgress: { step: 'reading', round: 0, marks: {} }, caseSolved: null, settings: { music: false, sfx: true, clock: true, readCalls: false } }
const res = [1, 2, 3, 4, 5].map((n) => ({ id: `d1s${n}`, tries: 1, solved: true }))
const story = (cursor, day = 1) => ({ phase: 'stories', work: 'stories', cursor, day })
const kase = (step, marks = {}) => ({ day: 6, phase: 'case', work: 'case', deck, caseProgress: { step, round: 0, marks } })
const all = Object.fromEntries(['r0', 'r1', 'r2', 'r3', 'i0', 'i1', 'i2', 'g0', 'g1', 'g2'].map((k) => [k, true]))
const btn = (p, name, o = {}) => p.getByRole('button', { name, ...o }).first()
const card = (p, t) => p.locator('.tray').getByRole('button', { name: new RegExp(`^${t}`) }).first()
/* pre: làm trước khi quay; act: hành động được quay; ms: quay bao lâu */
const S = {
  title: { title: 1, ms: 2900 },
  enter: { act: async () => {}, raw: 1, ms: 2300 },
  desk: { act: (p) => btn(p, /Bắt tay viết/).click(), ms: 2300 },
  deal: { s: story(1), raw: 1, ms: 2000 },
  drag: { s: story(1), ms: 1700, act: async (p) => { const a = await card(p, 'risen sharply').boundingBox(), b = await p.locator('[data-slot]').boundingBox(), m = p.mouse; await m.move(a.x + 40, a.y + 20); await m.down(); for (let i = 1; i <= 14; i++) { await m.move(a.x + 40 + (b.x + 40 - a.x - 40) * i / 14 + Math.sin(i / 2.2) * 40, a.y + 20 + (b.y + 15 - a.y - 20) * i / 14); await p.waitForTimeout(22) } await m.up() } },
  tapcard: { s: story(1), ms: 900, act: (p) => card(p, 'risen sharply').click() },
  stamp: { s: story(1), ms: 2300, pre: async (p) => { await card(p, 'risen sharply').click(); await p.waitForTimeout(700) }, act: (p) => btn(p, 'Đăng', { exact: true }).click() },
  wrong: { s: story(1), ms: 2300, pre: async (p) => { await card(p, 'risen slightly').click(); await p.waitForTimeout(700) }, act: (p) => btn(p, 'Đăng', { exact: true }).click() },
  next: { s: story(1), ms: 1800, pre: async (p) => { await card(p, 'risen sharply').click(); await p.waitForTimeout(500); await btn(p, 'Đăng', { exact: true }).click(); await p.waitForTimeout(1900) }, act: (p) => btn(p, 'Tin tiếp theo').click() },
  photo: { s: story(4, 4), ms: 2400, act: async (p) => { const h = p.locator('.photo-hit'), b = await h.boundingBox(); await h.click({ position: { x: b.width * .2, y: b.height * .3 } }); await p.waitForTimeout(700); await h.click({ position: { x: b.width * .58, y: b.height * .65 } }) } },
  call: { s: story(2, 1), ms: 2600, act: (p) => btn(p, /Nhấc máy|Mời vào/).click() },
  headline: { s: { phase: 'headline' }, ms: 2600, pre: async (p) => { for (const t of ['Traffic', 'has risen sharply', 'since', 'the bridge closed']) { await p.locator('.tray').getByRole('button', { name: t, exact: true }).click(); await p.waitForTimeout(420) } }, act: (p) => btn(p, 'Chốt', { exact: true }).click() },
  headwrong: { s: { phase: 'headline' }, ms: 1400, pre: async (p) => { for (const t of ['Traffic', 'since', 'has risen sharply', 'the bridge closed']) { await p.locator('.tray').getByRole('button', { name: t, exact: true }).click(); await p.waitForTimeout(420) } }, act: (p) => btn(p, 'Chốt', { exact: true }).click() },
  mail: { s: { day: 4, phase: 'mail', deck, mail: words }, ms: 2800, act: async (p) => { await p.locator('.tray button').first().click(); await p.waitForTimeout(1500); await btn(p, 'Thư tiếp theo').click() } },
  air: { s: { phase: 'air' }, ms: 2600, act: (p) => btn(p, 'Nghe mẫu').click() },
  lead: { s: { phase: 'lead' }, ms: 1500, act: async (p) => { await p.getByRole('radio').first().click(); await p.waitForTimeout(600); await p.getByRole('radio').last().click() } },
  press: { s: { phase: 'press', results: res }, raw: 1, ms: 5600 },
  result: { s: { phase: 'press', results: res }, wait: 5600, ms: 3000, act: (p) => btn(p, 'Đưa báo ra sạp').click() },
  pin: { s: { phase: 'press', results: res }, wait: 5600, ms: 4300, pre: async (p) => { await btn(p, 'Đưa báo ra sạp').click(); await p.waitForTimeout(2600) }, act: (p) => btn(p, 'Ghim manh mối mới').click() },
  night: { s: { phase: 'press', results: res }, wait: 5600, ms: 3200, pre: async (p) => { await btn(p, 'Đưa báo ra sạp').click(); await p.waitForTimeout(2600); await btn(p, 'Ghim manh mối mới').click(); await p.locator('.screen-pin .actions:not(.hide) button:enabled').waitFor({ timeout: 20000 }); await p.waitForTimeout(400) }, act: (p) => btn(p, 'Tắt đèn, về nhà').click() },
  board: { s: { day: 4, deck }, ms: 1900, act: (p) => btn(p, /Manh mối/).click() },
  book: { s: { day: 4, deck }, ms: 1700, act: async (p) => { await btn(p, /Sổ từ/).click(); await p.waitForTimeout(1100); await btn(p, 'Đóng').click() } },
  reading: { s: kase('reading'), ms: 1700, pre: async (p) => { for (const q of await p.locator('.q').all()) await q.getByRole('radio').first().click() }, act: (p) => btn(p, 'Kiểm tra').click() },
  opt: { s: kase('reading'), ms: 800, act: (p) => p.getByRole('radio').nth(1).click() },
  score: { s: kase('score', all), raw: 1, ms: 3600 },
  interview: { s: kase('interview'), ms: 3000, act: (p) => btn(p, /Bật băng|Nghe kể lại/).click() },
  verdict: { s: kase('verdict'), raw: 1, ms: 1700 },
}
const names = only.length ? only : Object.keys(S)
const b = await chromium.launch({ args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'] })
const report = []
async function run(name) {
  const d = S[name], out = `${dir}/${name}`
  rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true })
  const ctx = await b.newContext({ viewport: VP, deviceScaleFactor: size === 'wide' ? 1 : 2, locale: 'vi-VN' }), p = await ctx.newPage(), errs = []
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()))
  if (!d.title) await p.addInitScript((s) => { if (localStorage.getItem('stop-press-lang')) return; localStorage.setItem('stop-press-lang', s.lang); localStorage.setItem(s.lang === 'en' ? 'stop-press' : `stop-press-${s.lang}`, JSON.stringify({ state: s.state, version: 1 })) }, { lang: LANG, state: { ...base, ...d.s } })
  const cdp = await ctx.newCDPSession(p), got = []
  cdp.on('Page.screencastFrame', async (f) => { got.push([f.metadata.timestamp, f.data]); await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}) })
  await p.goto(process.env.URL ?? 'http://localhost:5199/')
  await p.evaluate(() => document.fonts.ready)
  const go = p.locator('.title-go .btn')
  if (!d.title && !d.raw) { await go.click(); await p.waitForTimeout(d.wait ?? 2100); if (d.pre) await d.pre(p) }
  if (d.raw) await p.waitForTimeout(3300)
  await p.evaluate(() => { const g = window.__gaps = []; let l = performance.now(); const f = (t) => { g.push(t - l); l = t; requestAnimationFrame(f) }; requestAnimationFrame(f) })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, everyNthFrame: 1, maxWidth: size === 'wide' ? 960 : 390, maxHeight: 844 })
  if (d.raw) await go.click(); else if (d.act) void d.act(p).catch((e) => errs.push(`act: ${String(e).split('\n')[0]}`))
  await p.waitForTimeout(d.ms)
  await cdp.send('Page.stopScreencast')
  const gaps = (await p.evaluate(() => window.__gaps)).slice(1)
  got.sort((x, y) => x[0] - y[0])
  const t0 = got[0]?.[0] ?? 0
  got.forEach(([t, x]) => writeFileSync(`${out}/${String(Math.round((t - t0) * 1000)).padStart(5, '0')}.jpg`, Buffer.from(x, 'base64')))
  const long = gaps.filter((g) => g > 34)
  report.push(`${name.padEnd(10)} ${String(got.length).padStart(4)} khung quay | nhịp giữa ${gaps.sort((a, c) => a - c)[gaps.length >> 1].toFixed(1)} ms | khựng >34ms: ${long.length} lần, lâu nhất ${Math.max(0, ...gaps).toFixed(0)} ms${errs.length ? ' | LỖI ' + errs.join(' ; ') : ''}`)
  await ctx.close()
}
const N = Number(process.env.JOBS ?? 3), queue = [...names]
await Promise.all(Array.from({ length: N }, async () => { while (queue.length) { const n = queue.shift(); await run(n).catch((e) => report.push(`${n} HỎNG ${String(e).split('\n')[0]}`)) } }))
await b.close()
console.log(report.sort().join('\n'))
