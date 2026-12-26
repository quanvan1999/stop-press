/** Chụp nhanh mọi màn để soi. Dùng: node tools/shots.mjs <thư mục> [cỡ=phone|small|wide|laptop|desktop] [tên màn...] */
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
const [dir, size = 'phone', ...only] = process.argv.slice(2)
const LANG = process.env.LANG_ID ?? 'en'
/** Thẻ phải bấm trong từng thứ tiếng, vì mỗi khóa có bộ thẻ riêng. */
const CARDS = { en: { wrong: 'risen slightly', right: 'risen sharply', head: ['Traffic', 'has risen sharply', 'since', 'the bridge closed'] }, zh: { wrong: '略有上升', right: '大幅上升', head: ['大桥关闭后', '石桥', '车流量', '大幅上升'] } }[LANG]
mkdirSync(dir, { recursive: true })
const VP = { phone: { width: 390, height: 844 }, small: { width: 360, height: 640 }, wide: { width: 1440, height: 900 }, laptop: { width: 1024, height: 640 }, desktop: { width: 1920, height: 1080 } }[size]
const URL = process.env.URL ?? 'http://localhost:5199/'
const words = ['heavy-traffic', 'rise-sharply', 'journey-time', 'fall-slightly', 'raise-concerns', 'public-transport', 'reduce-congestion', 'take-measures', 'rely-on', 'carry-out-inspection', 'meet-standards', 'lack-of-funding', 'ignore-warnings', 'serious-impact', 'responsible-for']
const today = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5)
const deck = (n, stage = 0, due = today) => Object.fromEntries(words.slice(0, n).map((w, i) => [w, { stage: (stage + i) % 3, due, lapses: 0 }]))
const base = { started: true, day: 1, phase: 'desk', work: null, cursor: 0, mail: [], mailDoneOn: today, results: [], history: {}, leads: {}, deck: {}, readers: 1200, lastPlayed: null, finishedOn: null, dayOffset: 0, caseProgress: { step: 'reading', round: 0, marks: {} }, caseSolved: null, settings: { music: false, sfx: false, clock: true, readCalls: false } }
const hist = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, { stars: 3, readers: 1300 }]))
const leads = { 1: 'a', 2: 'b', 3: 'a', 4: 'b', 5: 'b' }
const res = (d) => [1, 2, 3, 4, 5].map((n) => ({ id: `d${d}s${n}`, tries: n === 2 ? 2 : 1, solved: true }))
const story = (day, cursor) => ({ ...base, day, phase: 'stories', work: 'stories', cursor, results: res(day).slice(0, cursor), history: hist(day - 1) })
const kase = (step, extra = {}) => ({ ...base, day: 6, phase: 'case', work: 'case', history: hist(5), leads, deck: deck(15), caseProgress: { step, round: 0, marks: Object.fromEntries(['r0', 'r1', 'r2', 'r3', 'i0', 'i1', 'i2', 'g0', 'g1', 'g2'].map((k) => [k, true])) }, ...extra })
const tap = (t) => async (p) => { await p.getByRole('button', { name: t }).first().click(); await p.waitForTimeout(500) }
const S = {
  title: { title: true },
  desk1: { s: base }, desk3: { s: { ...base, day: 3, history: hist(2), leads, deck: deck(6), mailDoneOn: null } },
  deskwait: { s: { ...base, day: 2, history: hist(1), leads, deck: deck(3, 0, today + 1), finishedOn: today } }, desk6: { s: { ...base, day: 6, history: hist(5), leads, deck: deck(15) } },
  s11: { s: story(1, 0) }, s12: { s: story(1, 1) }, s13: { s: story(1, 2) }, s25: { s: story(2, 4) }, s31: { s: story(3, 0) }, s33: { s: story(3, 2) }, s42: { s: story(4, 1) }, s45: { s: story(4, 4) }, s52: { s: story(5, 1) }, s54: { s: story(5, 3) }, s55: { s: story(5, 4) },
  s12wrong: { s: story(1, 1), do: async (p) => { await p.getByRole('button', { name: new RegExp(`^${CARDS.wrong}`) }).click(); await p.getByRole('button', { name: 'Đăng' }).click(); await p.waitForTimeout(1100) } },
  s12right: { s: story(1, 1), do: async (p) => { await p.getByRole('button', { name: new RegExp(`^${CARDS.right}`) }).click(); await p.getByRole('button', { name: 'Đăng' }).click(); await p.waitForTimeout(1100) } },
  mail1: { s: { ...base, day: 2, phase: 'mail', deck: { 'heavy-traffic': { stage: 0, due: today, lapses: 0 } }, mail: ['heavy-traffic'] } },
  mail3: { s: { ...base, day: 4, phase: 'mail', deck: { 'rise-sharply': { stage: 2, due: today, lapses: 0 } }, mail: ['rise-sharply'] } },
  mail5: { s: { ...base, day: 4, phase: 'mail', cursor: 1, deck: deck(6), mail: words.slice(0, 6) }, do: async (p) => { await p.locator('.tray button').first().click(); await p.waitForTimeout(900) } },
  headline: { s: { ...base, phase: 'headline' } },
  headline2: { s: { ...base, phase: 'headline' }, do: async (p) => { for (const t of CARDS.head) { await p.getByRole('button', { name: t, exact: true }).click(); await p.waitForTimeout(320) } await p.getByRole('button', { name: 'Chốt' }).click(); await p.waitForTimeout(900) } },
  air: { s: { ...base, phase: 'air' } }, air4: { s: { ...base, day: 4, phase: 'air' } }, lead: { s: { ...base, phase: 'lead' }, do: async (p) => { await p.getByRole('radio').first().click(); await p.waitForTimeout(400) } },
  press: { s: { ...base, phase: 'press', results: res(1), leads }, wait: 5200 }, press3: { s: { ...base, day: 3, phase: 'press', results: res(3), leads }, wait: 5200 },
  result: { s: { ...base, phase: 'press', results: res(1), leads }, wait: 5200, do: tap('Đưa báo ra sạp') },
  pin: { s: { ...base, phase: 'press', results: res(1), leads }, wait: 5200, do: async (p) => { await tap('Đưa báo ra sạp')(p); await tap('Ghim manh mối mới')(p); await p.waitForTimeout(3600) } },
  board: { s: { ...base, day: 6, history: hist(5), leads, deck: deck(15) }, do: tap(/Manh mối/) }, book: { s: { ...base, day: 6, history: hist(5), leads, deck: deck(15) }, do: tap(/Sổ từ/) }, settings: { s: base, do: tap('Cài đặt') },
  reading: { s: kase('reading') }, interview: { s: kase('interview') }, gaps: { s: kase('gaps') }, score: { s: kase('score') }, verdict: { s: kase('verdict') }, writing: { s: kase('writing') }, finalair: { s: kase('air') }, finalpress: { s: kase('press'), wait: 5200 },
  ending: { s: { ...kase('press'), phase: 'ending', caseSolved: true } }, secret: { s: { ...kase('press'), phase: 'ending', caseSolved: true }, do: async (p) => { await tap('Mở ngăn kéo cuối cùng')(p); await p.waitForTimeout(3500) } },
}
const names = only.length ? only : Object.keys(S)
const b = await chromium.launch({ args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'] })
const problems = []
const shoot = async (name) => {
  const d = S[name]
  const ctx = await b.newContext({ viewport: VP, deviceScaleFactor: VP.width > 900 ? 1 : 2, hasTouch: VP.width < 900, locale: 'vi-VN' })
  const p = await ctx.newPage()
  p.on('pageerror', (e) => problems.push(`${name}: ${e.message}`)); p.on('console', (m) => m.type() === 'error' && problems.push(`${name}: ${m.text()}`))
  await p.addInitScript((s) => { if (localStorage.getItem('stop-press-lang')) return; localStorage.setItem('stop-press-lang', s.lang); localStorage.setItem(s.lang === 'en' ? 'stop-press' : `stop-press-${s.lang}`, JSON.stringify({ state: s.state, version: 1 })) }, { lang: LANG, state: d.s ?? base })
  await p.goto(URL)
  await p.evaluate(() => document.fonts.ready)
  if (!d.title) await p.locator('.title-go .btn').click()
  await p.waitForTimeout(d.wait ?? (d.title ? 2200 : 1100))
  try { if (d.do) await d.do(p) } catch (e) { problems.push(`${name}: ${String(e).split('\n')[0]}`) }
  const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  if (over > 0) problems.push(`${name}: tràn ngang ${over}px`)
  await p.screenshot({ path: `${dir}/${name}.png`, fullPage: process.env.FULL === '1' })
  await ctx.close()
}
for (let i = 0; i < names.length; i += 11) await Promise.all(names.slice(i, i + 11).map(shoot))
await b.close()
console.log(problems.length ? problems.join('\n') : 'Không có lỗi', `| ${names.length} màn`)
