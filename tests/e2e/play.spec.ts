import { type Locator, type Page, expect, test } from '@playwright/test'
import { COURSE as EN } from '../../src/content/en/index'
import type { Course, Lang, Story } from '../../src/content/types'
import { COURSE as ZH } from '../../src/content/zh/index'

const { issues: ISSUES } = EN
const store = (lang: Lang) => (lang === 'en' ? 'stop-press' : `stop-press-${lang}`)
const save = (page: Page, lang: Lang = 'en') => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).state, store(lang))
const seed = (page: Page, patch: object, lang: Lang = 'en') => page.addInitScript(([p, lang, key]) => {
  if (sessionStorage.getItem('seeded')) return
  sessionStorage.setItem('seeded', '1')
  localStorage.setItem('stop-press-lang', lang)
  localStorage.setItem(key, JSON.stringify({ state: { started: true, day: 1, phase: 'desk', work: null, cursor: 0, mail: [], mailDoneOn: null, results: [], history: {}, leads: {}, deck: {}, readers: 1200, lastPlayed: null, finishedOn: null, dayOffset: 0, caseProgress: { step: 'reading', round: 0, marks: {} }, caseSolved: null, settings: { music: false, sfx: false, clock: true, readCalls: false }, ...p }, version: 1 }))
}, [patch, lang, store(lang)] as const)
const enter = async (page: Page) => { await page.goto('/'); await page.locator('.title-go .btn').click() }

/** Chờ một vật bay hẳn vào màn hình và đứng yên rồi mới đo. Thẻ chờ tới lượt chia thì cũng đứng yên, nhưng ở ngoài mép màn. */
async function settled(target: Locator) {
  let last = '', still = 0
  await expect(target).toBeInViewport({ ratio: 1 })
  await expect.poll(async () => { const now = JSON.stringify(await target.boundingBox()), same = now === last; last = now; still = same ? still + 1 : 0; return still }, { intervals: [60] }).toBeGreaterThan(4)
  return (await target.boundingBox())!
}
async function placeCard(page: Page, text: string, tapTwice: boolean) {
  const card = page.locator('.tray').getByRole('button', { name: new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) }).first()
  await card.click()
  if (tapTwice) await card.click()
}
async function writeStory(page: Page, s: Story, day: number) {
  if (s.evidence.type === 'photo' && s.evidence.find) {
    const hit = page.locator('.photo-hit'), box = (await hit.boundingBox())!
    await hit.click({ position: { x: box.width * s.evidence.find.x / 100, y: box.height * s.evidence.find.y / 100 } })
  }
  for (const [i, b] of s.blanks.entries()) {
    // Tiếng Trung thì gõ pinyin, vì người chơi có thể chưa cài bộ gõ.
    if (b.typed) await page.locator('.copy input').nth(i).fill(b.typed.accept.find((a) => /^[a-z]/.test(a)) ?? b.answer)
    else await placeCard(page, b.answer, day >= 3)
  }
  await page.getByRole('button', { name: 'Đăng', exact: true }).click()
  await expect(page.locator('.slip-right')).toContainText(s.why.slice(0, 20))
  await page.getByRole('button', { name: 'Tin tiếp theo' }).click()
}
async function answerMail(page: Page, c: Course = EN) {
  const { mail } = await save(page, c.lang)
  for (const id of mail as string[]) {
    const { deck } = await save(page, c.lang)
    const r = c.words.find((w) => w.id === id)!.reviews[deck[id].stage]!
    if (r.options) expect((await page.locator('.letter .slot-line').boundingBox())!.width, 'chỗ trống trong thư phải nhìn thấy được').toBeGreaterThan(60)
    if (r.options) await page.locator('.tray').getByRole('button', { name: r.answer, exact: true }).click()
    else { await page.locator('.letter input').fill(r.answer); await page.getByRole('button', { name: 'Gửi trả lời' }).click() }
    await expect(page.locator('.slip-right')).toBeVisible()
    await page.getByRole('button', { name: 'Thư tiếp theo' }).click()
  }
}

const ESSAY = {
  en: { bad: 'Traffic on Mill Bridge is rise sharply. This heavy traffic has a serious impact on journey times.', slip: 'is rise', good: 'Traffic on Mill Bridge fell slightly in March. It has risen sharply since then, and heavy traffic is a problem now.', seen: 'It has risen sharply since then', secret: 'You found my typewriter' },
  zh: { bad: '石桥的车流量上升大幅。现在交通拥挤，对出行时间造成了严重影响。', slip: '上升大幅', good: '三月石桥的车流量略有下降。新桥关闭以后，车流量大幅上升，现在交通很拥挤。', seen: '车流量大幅上升', secret: '你找到了我的活字' },
}
for (const c of [EN, ZH]) test(`${c.label}: chơi trọn chương 1 từ đầu tới đoạn kết bí mật`, async ({ page }) => {
  const { reading: READING, interview: INTERVIEW, gaps: GAPS } = c.file, essay = ESSAY[c.lang]
  test.setTimeout(150_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await seed(page, { settings: { music: false, sfx: false, clock: true, readCalls: true } }, c.lang)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await enter(page)
  const mailSizes: number[] = []
  for (const i of c.issues) {
    const open = page.getByRole('button', { name: /Mở \d+ thư/ })
    if (i.day > 1) { await open.click(); mailSizes.push((await save(page, c.lang)).mail.length); await answerMail(page, c) }
    await page.getByRole('button', { name: `Bắt tay viết số ${i.day}` }).click()
    for (const s of i.stories) await writeStory(page, s, i.day)
    for (const t of i.headline.tokens) await page.locator('.tray').getByRole('button', { name: t, exact: true }).click()
    await page.getByRole('button', { name: 'Chốt', exact: true }).click()
    await page.getByRole('button', { name: c.world.air.title }).click()
    await page.getByRole('button', { name: 'Bỏ qua phần nói' }).click()
    await page.getByRole('radio').first().click()
    await page.getByRole('button', { name: c.world.print }).click()
    await expect(page.locator('.spin .front-head')).toHaveText(i.headline.tokens.join(c.joiner))
    await page.getByRole('button', { name: 'Đưa báo ra sạp' }).click()
    await expect(page.getByLabel('3 trên 3 sao')).toBeVisible()
    await page.getByRole('button', { name: 'Ghim manh mối mới' }).click()
    await page.getByRole('button', { name: 'Tắt đèn, về nhà' }).click()
    await expect(page.getByText(`Số ${i.day + 1} mở vào ngày mai`)).toBeVisible()
    await page.getByRole('button', { name: /sang ngày mai/ }).click()
  }
  expect(mailSizes).toEqual([3, 3, 6, 6])
  await page.getByRole('button', { name: /Mở \d+ thư/ }).click()
  await answerMail(page, c)
  await page.getByRole('button', { name: 'Mở hồ sơ phá án' }).click()
  for (const [k, [a]] of READING.items.entries()) await page.locator('.q').nth(k).getByRole('radio', { name: c.paper.verdicts[a.answer], exact: true }).click()
  await page.getByRole('button', { name: 'Kiểm tra' }).click(); await page.getByRole('button', { name: 'Phần tiếp theo' }).click()
  for (const [k, [a]] of INTERVIEW.items.entries()) await page.locator('.q').nth(k).getByRole('radio', { name: a.answer, exact: true }).click()
  await page.getByRole('button', { name: 'Kiểm tra' }).click(); await page.getByRole('button', { name: 'Phần tiếp theo' }).click()
  for (const [k, g] of GAPS.entries()) await page.locator('.torn input').nth(k).fill(g[0]!.item.accept[0]!)
  await page.getByRole('button', { name: 'Kiểm tra' }).click(); await page.getByRole('button', { name: 'Phần tiếp theo' }).click()
  await expect(page.locator('.big-score')).toContainText('12')
  await page.getByRole('button', { name: 'Kết luận vụ án' }).click()
  for (const [k, v] of c.file.verdict.entries()) await page.locator('.q').nth(k).getByRole('radio', { name: v.options.find((o) => o.right)!.text, exact: true }).click()
  await page.getByRole('button', { name: 'Viết bài điều tra' }).click()
  await page.locator('textarea').fill(essay.bad)
  await page.getByRole('button', { name: 'Nộp bài' }).click()
  await expect(page.locator('.proofs')).toContainText(essay.slip)
  await expect(page.getByRole('button', { name: 'Giữ nguyên, vẫn nộp' })).toBeEnabled()
  await page.locator('textarea').fill(essay.good)
  await page.getByRole('button', { name: 'Nộp bài' }).click(); await page.getByRole('button', { name: 'Đọc bản tin sáng' }).click()
  await page.getByRole('button', { name: 'Bỏ qua phần nói' }).click()
  const sheet = (await page.locator('.spin').boundingBox())!, foot = (await page.locator('.screen-press .actions button').boundingBox())!
  expect(sheet.y).toBeGreaterThanOrEqual(0); expect(sheet.y + sheet.height, 'trang báo đè lên nút').toBeLessThanOrEqual(foot.y)
  await expect(page.locator('.spin .by-you')).toContainText(essay.seen)
  await page.getByRole('button', { name: 'Đưa báo ra sạp' }).click()
  await page.getByRole('button', { name: 'Mở ngăn kéo cuối cùng' }).click()
  await expect(page.locator('.secret-lines')).toContainText(essay.secret)
  await page.getByRole('button', { name: 'Về bàn làm việc' }).click()
  await expect(page.getByRole('heading', { name: 'Đã phá án' })).toBeVisible()
  expect(errors).toEqual([])
})

test('sai ba lần thì được sửa giúp, sai quá một tin thì phải viết lại', async ({ page }) => {
  await seed(page, { phase: 'stories', work: 'stories' })
  await enter(page)
  const stamp = page.getByRole('button', { name: 'Đăng', exact: true })
  for (const [at, s] of ISSUES[0]!.stories.entries()) {
    await expect(page.locator('.folio-title')).toHaveText(`Tin ${at + 1}`)
    const bad = s.cards.filter((c) => c.text !== s.blanks[0]!.answer)
    if (s === ISSUES[0]!.stories[0] || s === ISSUES[0]!.stories[1]) {
      for (let n = 0; n < 3; n++) {
        const left = page.locator('.tray .clip:not([aria-disabled=true])')
        const names = await left.allInnerTexts()
        const wrong = bad.find((b) => names.some((t) => t.startsWith(b.text)))!
        await placeCard(page, wrong.text, false); await stamp.click()
        // Phiếu của lần trước còn nằm đó một lúc, nên phải đợi chính tờ tin báo là đã chấm xong.
        await expect(page.locator(`.copy.s-${n < 2 ? 'wrong' : 'told'}`)).toBeVisible()
        await expect(page.locator('.slip-wrong')).toBeVisible()
        if (n === 1) await expect(page.locator('.tray .clip')).toHaveCount(2)
      }
      await expect(page.locator('.slip-wrong')).toContainText('sửa giúp')
      await page.getByRole('button', { name: 'Tin tiếp theo' }).click()
    } else await writeStory(page, s, 1)
  }
  await expect(page.getByText('Còn 2 tin chưa đạt')).toBeVisible()
  await page.getByRole('button', { name: 'Viết lại' }).click()
  await writeStory(page, ISSUES[0]!.stories[0]!, 1); await writeStory(page, ISSUES[0]!.stories[1]!, 1)
  await expect(page.locator('.folio-title')).toHaveText('Chốt tiêu đề')
})

test('kéo thẻ vào chỗ trống, thoát ra vào lại vẫn đúng tin', async ({ page }) => {
  await seed(page, { phase: 'stories', work: 'stories', cursor: 1 })
  await enter(page)
  const card = page.getByRole('button', { name: /^risen sharply/ }), slot = page.locator('[data-slot="0"]')
  const a = await settled(card), b = await settled(slot)
  await page.mouse.move(a.x + 30, a.y + 20); await page.mouse.down(); await page.mouse.move(a.x + 40, a.y - 40, { steps: 4 }); await page.mouse.move(b.x + 30, b.y + 15, { steps: 6 }); await page.mouse.up()
  await expect(slot.locator('.clip')).toContainText('risen sharply')
  await page.getByRole('button', { name: 'Về bàn làm việc' }).click()
  await page.getByRole('button', { name: 'Viết tiếp' }).click()
  await expect(page.locator('.folio-title')).toHaveText('Tin 2')
  await page.reload(); await page.locator('.title-go .btn').click()
  await expect(page.locator('.folio-title')).toHaveText('Tin 2')
})

test('cuộc gọi phát đủ ba câu; sai thì có nút nghe chậm đúng câu', async ({ page }) => {
  await seed(page, { phase: 'stories', work: 'stories', cursor: 2, day: 3 })
  await enter(page)
  await expect(page.locator('.call-lines')).not.toContainText('Monday')
  await page.getByRole('button', { name: /Nhấc máy/ }).click()
  await expect(page.locator('.call-lines p').nth(2)).toHaveClass(/now/, { timeout: 20_000 })
  await expect(page.getByRole('button', { name: /Nghe lại/ })).toBeVisible({ timeout: 10_000 })
  await placeCard(page, 'made measures', true); await placeCard(page, 'Sunday', true)
  await page.getByRole('button', { name: 'Đăng', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Nghe chậm câu này' })).toBeVisible()
  await expect(page.locator('.call-lines')).toContainText('Extra buses start on Monday')
  await expect(page.locator('.call-lines')).not.toContainText('Good night')
})

test('thu âm và nghe lại được trong trình duyệt', async ({ page }) => {
  await seed(page, { phase: 'air', work: 'air' })
  await enter(page)
  await page.getByRole('button', { name: 'Thu âm' }).click()
  await page.waitForTimeout(1500)
  await page.getByRole('button', { name: 'Dừng thu' }).click()
  await page.getByRole('button', { name: 'Nghe giọng mình' }).click()
  await page.getByRole('checkbox').first().check()
  await page.getByRole('button', { name: 'Xong phần lên sóng' }).click()
  await expect(page.locator('.folio-title')).toHaveText('Hướng điều tra')
})

for (const [width, height] of [[360, 640], [390, 664]] as const) {
  test(`máy ${width}x${height}: viết sai thì vẫn thấy trọn câu, lời độc giả và thẻ`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const [day, cursor] of [[1, 0], [2, 1], [3, 0], [3, 3], [4, 3], [4, 4], [5, 1]] as const) {
      await page.goto('/')
      await page.evaluate(([d, c]) => { const s = JSON.parse(localStorage.getItem('stop-press') ?? '{"state":{},"version":1}'); s.state = { ...s.state, started: true, day: d, phase: 'stories', work: 'stories', cursor: c, results: [], settings: { music: false, sfx: false, clock: false, readCalls: true } }; localStorage.setItem('stop-press', JSON.stringify(s)) }, [day, cursor] as const)
      await enter(page)
      const s = ISSUES[day - 1]!.stories[cursor]!
      if (s.evidence.type === 'photo' && s.evidence.find) { const hit = page.locator('.photo-hit'), b = (await hit.boundingBox())!; await hit.click({ position: { x: b.width * s.evidence.find.x / 100, y: b.height * s.evidence.find.y / 100 } }) }
      const wrong = s.cards.filter((c) => !s.blanks.some((b) => b.answer === c.text))
      for (const n of s.blanks.keys()) await placeCard(page, wrong[n]!.text, day >= 3)
      await page.getByRole('button', { name: 'Đăng', exact: true }).click()
      const slip = page.locator('.slip-wrong')
      await expect(slip).toBeInViewport({ ratio: 1 })
      const at = async (q: string) => (await page.locator(q).boundingBox())!
      const copy = await at('.copy'), dock = await at('.dock')
      expect(copy.y + copy.height, `${s.id}: khay che mất câu`).toBeLessThanOrEqual(dock.y + 1)
      expect(copy.y, `${s.id}: đầu câu trôi khỏi màn hình`).toBeGreaterThanOrEqual(-1)
    }
  })
}

test('chấm trước rồi mới đóng dấu; chạm vào chỗ trống nào thì dán vào chỗ đó', async ({ page }) => {
  await seed(page, { phase: 'stories', work: 'stories', cursor: 2, day: 3 })
  await enter(page)
  await page.getByRole('button', { name: 'Chỗ trống 2' }).click()
  await placeCard(page, 'Sunday', true)
  await expect(page.locator('[data-slot="1"] .clip')).toContainText('Sunday')
  await placeCard(page, 'taken measures', true)
  await page.getByRole('button', { name: 'Đăng', exact: true }).click()
  await expect(page.locator('.mark')).toHaveText('Sửa lại')
  await expect(page.locator('.slip-wrong')).toBeVisible()
  await expect(page.locator('[data-slot="0"]')).toHaveClass(/locked/)
})

test('trang nhất của mọi số vừa trọn màn hình nhỏ, không đè lên nút', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  for (const i of ISSUES) {
    await page.evaluate((day) => localStorage.setItem('stop-press', JSON.stringify({ state: { started: true, day, phase: 'press', work: 'press', results: [], settings: { music: false, sfx: false, clock: false, readCalls: true } }, version: 1 })), i.day)
    await enter(page)
    const button = page.getByRole('button', { name: 'Đưa báo ra sạp' })
    await expect(button).toBeEnabled() // máy in xong, tờ báo đã được thu vừa màn hình
    await expect(button).toBeInViewport({ ratio: 1 })
    const sheet = (await page.locator('.spin').boundingBox())!, foot = (await button.boundingBox())!
    expect(sheet.y, `số ${i.day}`).toBeGreaterThanOrEqual(0)
    expect(sheet.y + sheet.height, `số ${i.day}`).toBeLessThanOrEqual(foot.y)
  }
})

test('chộp thẻ khi nó còn đang bay vào bàn: thẻ theo tay, không nhảy cóc, thả trượt thì về đúng khay', async ({ page }) => {
  await seed(page, { phase: 'stories', work: 'stories', cursor: 1 })
  await enter(page)
  const card = page.getByRole('button', { name: /^risen sharply/ })
  const jump = await card.evaluate((el) => new Promise<number>((done) => {
    const box = () => el.getBoundingClientRect(), start = box().top
    const wait = () => {
      const a = box()
      if (Math.abs(a.top - start) < 30) return requestAnimationFrame(wait)
      const at = { clientX: a.left + a.width / 2, clientY: a.top + a.height / 2, pointerId: 1, pointerType: 'touch', bubbles: true, button: 0 }
      el.setPointerCapture = () => {}
      el.dispatchEvent(new PointerEvent('pointerdown', at))
      requestAnimationFrame(() => { const b = box(); el.dispatchEvent(new PointerEvent('pointerup', at)); done(Math.hypot(b.left + b.width / 2 - at.clientX, b.top + b.height / 2 - at.clientY)) })
    }
    wait()
  }))
  expect(jump).toBeLessThan(60)
  const rest = await settled(card), tray = await settled(page.locator('.tray'))
  expect(rest.y).toBeGreaterThan(tray.y - 4)
  expect(rest.y + rest.height).toBeLessThan(tray.y + tray.height + 4)
})

test('bấm ngay khi màn mới vừa hé ra thì vẫn đi tiếp, không cú bấm nào bị nuốt', async ({ page }) => {
  await seed(page, { phase: 'stories', work: 'stories', cursor: 1 })
  await enter(page)
  for (let n = 0; n < 4; n++) {
    await expect(page.locator('.folio-title')).toHaveText('Tin 2')
    await page.getByRole('button', { name: 'Về bàn làm việc' }).click()
    await page.getByRole('button', { name: 'Viết tiếp' }).click()
  }
  await expect(page.locator('.folio-title')).toHaveText('Tin 2')
  await expect(page.locator('.wipe')).toBeHidden()
})

test('chọn tiếng Trung ở bìa, đổi lại trong cài đặt: mỗi thứ tiếng giữ tiến độ riêng', async ({ page }) => {
  await seed(page, { day: 3, readers: 4321 })
  await page.goto('/')
  await expect(page.locator('.title h1')).toHaveText('Stop Press')
  await page.getByRole('radio', { name: 'Tiếng Trung' }).click()
  await expect(page.locator('.title h1')).toHaveText('号外')
  await page.getByRole('button', { name: 'Nhận ca đêm' }).click()
  await page.getByRole('button', { name: 'Bắt tay viết số 1' }).click()
  await expect(page.locator('.copy-text')).toHaveAttribute('lang', 'zh-Hans')
  await expect(page.locator('.copy-text')).toContainText('今晚')
  expect((await save(page, 'zh')).settings.music, 'cài đặt âm thanh phải mang theo').toBe(false)
  await page.getByRole('button', { name: 'Về bàn làm việc' }).click()
  await page.getByRole('button', { name: 'Cài đặt' }).click()
  await page.getByRole('radio', { name: 'Tiếng Anh' }).click()
  await expect(page.locator('.as-no')).toContainText('3')
  await expect(page.locator('.readers .sr')).toContainText('4.321')
  await page.reload()
  await expect(page.locator('.title h1')).toHaveText('Stop Press')
  expect(await save(page, 'zh')).toMatchObject({ day: 1, work: 'stories' })
})

test('chạm vào từ thì hiện cách đọc; nhấn giữ thẻ thì nghe mà không dán thẻ', async ({ page }) => {
  await seed(page, { phase: 'stories', work: 'stories', cursor: 1 })
  await enter(page)
  const slip = page.locator('.pron'), word = page.locator('.copy-text .wd').first()
  await settled(word)
  const spoken = page.waitForRequest(/audio\/word\/en\/traffic\.m4a/)
  await word.click()
  await spoken
  await expect(slip).toContainText('/ˈtræfɪk/')
  await expect(slip).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Escape')
  await expect(slip).toHaveCount(0)
  const card = page.getByRole('button', { name: /^risen sharply/ })
  await settled(card)
  await card.click({ delay: 600 })
  await expect(slip).toContainText('risen sharply')
  await expect(page.locator('[data-slot="0"] .clip'), 'nhấn giữ không được dán thẻ').toHaveCount(0)
  await card.click()
  await expect(page.locator('[data-slot="0"] .clip')).toHaveCount(1)
  await expect(slip).toHaveCount(0)
})

test('tiếng Trung: chạm vào từ thì hiện pinyin và thanh điệu, cả khi đang mở sổ từ', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await seed(page, { day: 2, finishedOn: 1, deck: { 'heavy-traffic': { stage: 0, due: 99999, lapses: 0 } } }, 'zh')
  await enter(page)
  await page.getByRole('button', { name: /Sổ từ/ }).click()
  const word = page.locator('.words .wd').first()
  await settled(word)
  await word.click()
  const slip = page.locator('.pron')
  await expect(slip).toContainText('jiāo')
  await expect(slip.locator('.tones svg')).toHaveCount(2)
  await expect(slip).toBeInViewport({ ratio: 1 })
  // Hộp thoại đang mở làm mọi thứ ngoài nó mất tác dụng, nên phải thử bấm thật vào nút trong phiếu.
  await slip.getByRole('button', { name: 'Nghe chậm' }).click()
  await expect(slip).toBeVisible()
})

test('xuất bản lưu rồi nhập ở máy khác: cả hai thứ tiếng về đủ, tệp hỏng thì không đụng gì', async ({ page, browser }, info) => {
  const deck = { 'heavy-traffic': { stage: 1, due: 99999, lapses: 0 } }
  await seed(page, { day: 4, readers: 4321, work: 'headline', history: { 1: { stars: 3, readers: 1500 }, 2: { stars: 2, readers: 2500 }, 3: { stars: 3, readers: 4321 } }, leads: { 1: 'a', 2: 'b', 3: 'a' }, deck }, 'zh')
  await page.addInitScript(() => { if (!localStorage.getItem('stop-press')) localStorage.setItem('stop-press', JSON.stringify({ state: { started: true, day: 2, readers: 1800 }, version: 1 })) })
  await enter(page)
  await page.getByRole('button', { name: 'Cài đặt' }).click()
  const coming = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Xuất bản lưu' }).click()
  const file = info.outputPath('ban-luu.json'), got = await coming
  expect(got.suggestedFilename()).toMatch(/^toa-soan-gio-chot-\d{4}-\d\d-\d\d-\d{4}\.json$/)
  await got.saveAs(file)
  await expect(page.locator('.saves [role=status]')).toContainText('toa-soan-gio-chot-')

  const other = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, locale: 'vi-VN', baseURL: info.project.use.baseURL! })
  const there = await other.newPage()
  await seed(there, { day: 1, readers: 1250, settings: { music: false, sfx: false, clock: false, readCalls: true } })
  await enter(there)
  await there.getByRole('button', { name: 'Cài đặt' }).click()
  const pick = there.getByLabel('Chọn tệp bản lưu'), before = await save(there)
  await pick.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"stop-press","format":1,"lang":"en"') })
  const alert = there.locator('.saves [role=alert]')
  await expect(alert).toContainText('Tiến độ của bạn vẫn nguyên')
  await settled(alert)
  await expect(alert, 'lời báo phải hiện trọn trong màn nhỏ').toBeInViewport({ ratio: 1 })
  await pick.setInputFiles(file)
  const sheet = there.locator('.compare'), yes = sheet.getByRole('button', { name: 'Thay bằng bản này' })
  await expect(sheet.getByRole('row', { name: /Tiếng Trung/ })).toContainText('Số 4')
  await expect(sheet.getByRole('row', { name: /Tiếng Trung/ })).toContainText('Chưa chơi')
  await expect(sheet.getByRole('row', { name: /Tiếng Anh/ })).toContainText('1.250')
  await settled(yes)
  await expect(yes, 'hai lựa chọn phải nằm trọn trong màn nhỏ').toBeInViewport({ ratio: 1 })
  await sheet.getByRole('button', { name: 'Giữ bản đang chơi' }).click()
  await expect(sheet).toHaveCount(0)
  expect(await save(there), 'chưa đồng ý thì không được đổi').toEqual(before)

  await pick.setInputFiles(file)
  await yes.click()
  await expect(there.locator('.as-no')).toContainText('4')
  await expect(there.locator('.readers .sr')).toContainText('4.321')
  await expect(there.locator('.panel')).toHaveCount(0)
  await expect(there.getByRole('button', { name: /Manh mối/ })).toContainText('6')
  await expect(there.getByRole('button', { name: 'Viết tiếp' })).toBeVisible()
  await there.reload()
  await expect(there.locator('.title h1')).toHaveText('号外')
  expect(await save(there, 'zh')).toMatchObject({ day: 4, readers: 4321, deck, leads: { 1: 'a', 2: 'b', 3: 'a' }, settings: { clock: false, readCalls: true } })
  expect(await save(there)).toMatchObject({ started: true, day: 2, readers: 1800 })
  await other.close()
})
