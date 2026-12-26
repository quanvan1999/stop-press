import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { issueOf, openCourse, sayOf, wordOf } from '../../src/content/course'
import { COURSE as EN } from '../../src/content/en/index'
import type { Course } from '../../src/content/types'
import { portraitsOf, RIG } from '../../src/content/wardrobe'
import tang from '../../src/content/tang.json'
import { COURSE as ZH } from '../../src/content/zh/index'
import { accepts, countSentences, normalise, proofread as check } from '../../src/engine/grade'
import { beats, clipOf, cut, keyOf, parseLexicon, syllables } from '../../src/engine/units'
import { phrasesOf, textsOf, wordsOf } from '../../tools/texts'

const COURSES = [EN, ZH]
const slots = (copy: string) => [...copy.matchAll(/\{(\d)\}/g)].map((m) => Number(m[1]))
const bare = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
/** Gợi ý phải đủ số chữ của đáp án; tiếng Trung thì tính theo từng âm tiết pinyin. */
const hintFits = (c: Course, hint: string, answer: string) => {
  if (c.lang === 'zh') openCourse(c)
  const h = hint.split(' '), a = c.lang === 'zh' ? syllables(sayOf(answer)).map((x) => bare(x.text)) : answer.split(' ')
  return h.length === a.length && h.every((x, i) => x.length === a[i]!.length && [...x].every((k, j) => k === '_' || k === a[i]![j]))
}

describe.each(COURSES)('khóa $label', (c) => {
const WORDS = c.words, ISSUES = c.issues, { reading: READING, interview: INTERVIEW, gaps: GAPS, writing: WRITING } = c.file
const word = (id: string) => wordOf(c, id)

describe('từ vựng', () => {
  it('có 15 từ, mỗi ngày 3 từ', () => {
    expect(WORDS).toHaveLength(15)
    for (const i of ISSUES) expect(WORDS.filter((w) => w.day === i.day).map((w) => w.id)).toEqual(i.newWords)
  })
  it.each(WORDS)('$id: ba câu ôn khác nhau, có đúng một đáp án', (w) => {
    expect(new Set(w.reviews.map((r) => r.text)).size).toBe(3)
    for (const r of w.reviews) expect(r.text.split('___')).toHaveLength(2)
    const [a, b, last] = w.reviews
    for (const r of [a, b]) {
      expect(r.options!.filter((o) => o === r.answer)).toHaveLength(1)
      expect(new Set(r.options).size).toBe(r.options!.length)
    }
    expect(a.options).toHaveLength(3)
    expect(b.options).toHaveLength(4)
    expect(last.accept).toContain(last.answer)
    expect(hintFits(c, last.hint!, last.answer)).toBe(true)
    expect(last.fact).toBeTruthy()
  })
})

describe.each(ISSUES)('số báo ngày $day', (i) => {
  it('có 5 tin, 2 cuộc gọi, và luyện mỗi từ mới ít nhất 2 lần', () => {
    expect(i.stories).toHaveLength(5)
    expect(i.stories.filter((s) => s.evidence.type === 'call')).toHaveLength(2)
    const uses = [...i.stories.flatMap((s) => s.blanks.map((b) => b.word)), ...WORDS.filter((w) => w.match.test(i.headline.tokens.join(c.joiner))).map((w) => w.id), i.onAir.useWord]
    for (const id of i.newWords) expect(uses.filter((u) => u === id).length, id).toBeGreaterThanOrEqual(2)
  })
  it('độ khó tăng đúng như thiết kế', () => {
    const blanks = i.day <= 2 ? 1 : 2
    const cards = [3, 4, 4, 5, 5][i.day - 1]
    for (const s of i.stories) {
      expect(s.blanks, s.id).toHaveLength(blanks)
      if (!s.blanks[0]!.typed) expect(s.cards, s.id).toHaveLength(cards!)
    }
    expect(i.stories.filter((s) => s.blanks.some((b) => b.typed))).toHaveLength(i.day === 5 ? 2 : 0)
  })
  it.each(i.stories)('$id: chỗ trống, thẻ và phản hồi khớp nhau', (s) => {
    expect(slots(s.copy)).toEqual(s.blanks.map((_, n) => n))
    for (const b of s.blanks) {
      if (b.word) expect(word(b.word).day).toBeLessThanOrEqual(i.day)
      if (b.typed) { expect(accepts(b.answer, b.typed.accept)).toBe(true); expect(hintFits(c, b.typed.hint, b.answer)).toBe(true) }
      else expect(s.cards.map((k) => k.text)).toContain(b.answer)
    }
    const texts = s.cards.map((k) => k.text)
    expect(new Set(texts).size).toBe(texts.length)
    const needsReply = s.blanks.length > 1 ? texts : texts.filter((t) => t !== s.blanks[0]!.answer)
    for (const t of needsReply) expect(s.wrong[t], `${s.id} thiếu phản hồi cho “${t}”`).toBeTruthy()
    if (s.blanks[0]!.typed) expect(s.wrong['*']).toBeTruthy()
    if (s.evidence.type === 'call') expect(s.evidence.lines[s.evidence.keyLine]).toBeDefined()
  })
  it('chỉ dùng từ đã học trong phần Lên sóng', () => {
    expect(word(i.onAir.useWord).match.test(i.onAir.model.text)).toBe(true)
    expect(word(i.onAir.useWord).day).toBeLessThanOrEqual(i.day)
  })
})

describe('hồ sơ phá án', () => {
  it('mỗi câu có một câu dự phòng khác', () => {
    for (const [a, b] of READING.items) expect(a.text).not.toBe(b.text)
    for (const [a, b] of INTERVIEW.items) { expect(a.q).not.toBe(b.q); for (const x of [a, b]) expect(x.options).toContain(x.answer) }
    for (const [a, b] of GAPS) for (const g of [a!, b!]) expect(hintFits(c, g.item.hint, g.item.accept[0]!), g.text).toBe(true)
  })
  it('bài đọc dài khoảng 150 từ', () => {
    const t = READING.paragraphs.join(' '), n = c.lang === 'zh' ? t.match(/\p{Script=Han}/gu)!.length / 1.5 : t.split(/\s+/).length
    expect(n).toBeGreaterThan(120); expect(n).toBeLessThan(175)
  })
  it('bài mẫu tự đạt yêu cầu của đề', () => {
    const t = WRITING.samples.join(c.joiner)
    expect(WORDS.filter((w) => w.match.test(t)).length).toBeGreaterThanOrEqual(3)
    expect(countSentences(t)).toBe(3)
  })
})

describe('tiêu đề', () => {
  it('thứ tự thay thế dùng đủ mọi mảnh chữ', () => {
    for (const i of ISSUES) for (const o of i.headline.alsoRight ?? []) expect([...o].sort()).toEqual(i.headline.tokens.map((_, n) => n))
  })
})

describe('chạm để nghe', () => {
  const lexicon = parseLexicon(c.lexicon)
  it('từ nào trong game cũng có trong từ điển, và từ điển không có từ thừa', () => {
    const used = wordsOf(c)
    expect([...used].filter(([k]) => !lexicon.has(k)).map(([k, t]) => `${k} ← ${t}`)).toEqual([])
    expect([...lexicon.keys()].filter((k) => !used.has(k))).toEqual([])
  })
  it('mọi từ và mọi thẻ đều có tiếng đọc', () => {
    expect([...lexicon.keys(), ...phrasesOf(c)].filter((k) => !existsSync(`public/audio/word/${c.lang}/${clipOf(k)}.m4a`))).toEqual([])
  })
  it('cách đọc trong sổ từ khớp với từ điển', () => {
    openCourse(c)
    const loose = (s: string) => s.replace(/[ /ˈˌ]/g, '').replace(/ɒv/g, 'əv').replace(/^biː/, 'bi') // trong cụm từ, trọng âm dời chỗ, of và be đọc nhẹ đi
    for (const w of WORDS) expect(loose(w.say), w.term).toBe(loose(cut(w.term, c.lang, lexicon).map((u) => lexicon.get(keyOf(u))!.say).join('')))
  })
  it('cắt câu rồi ghép lại đúng nguyên văn', () => { for (const t of textsOf(c)) expect(cut(t, c.lang, lexicon).join('')).toBe(t) })
  it('đếm đúng âm tiết', () => {
    for (const [k, { say }] of lexicon) {
      if (c.lang === 'en') expect(say.split(' ').flatMap(beats).length, `${k} ${say}`).toBeGreaterThan(0)
      else if (!/\d/.test(k)) expect(syllables(say).length, `${k} ${say}`).toBe([...k].length - (/儿$/.test(k) && !/ér$/.test(say) ? 1 : 0))
    }
  })
})

describe('nhịp giọng đọc', () => {
  /** Mọi cặp (tiếng, lời) trong nội dung, tìm ở mọi tầng, để thêm lời thoại mới mà quên đo thì bài này báo ngay. */
  const spoken: [string, string][] = [...WORDS.map((w): [string, string] => [`w_${w.id}`, w.term]), ...c.file.ending.secret.lines.map((l, i): [string, string] => [c.file.ending.secret.audio[i]!, l])]
  const walk = (v: unknown) => {
    if (!v || typeof v !== 'object') return
    const o = v as Record<string, unknown>
    if (typeof o.audio === 'string' && typeof o.text === 'string') spoken.push([o.audio, o.text])
    Object.values(o).forEach(walk)
  }
  walk([ISSUES, INTERVIEW, c.file.air])
  const lexicon = parseLexicon(c.lexicon)
  it.each(spoken)('%s: có tiếng, có đủ mốc cho từng từ', (id, text) => {
    expect(existsSync(`public/audio/voice/${c.lang}/${id}.m4a`)).toBe(true)
    const t = c.voices[id]
    expect(t, 'chạy python tools/timing.py').toBeDefined()
    expect(t!.w).toHaveLength(cut(text, c.lang, lexicon).length)
    expect([...t!.w].sort((a, b) => a - b)).toEqual(t!.w)
    expect(t!.w.at(-1)! / 100).toBeLessThan(t!.e.length * 0.05 + 0.05)
  })
  it('tìm thấy đủ lời thoại để kiểm', () => expect(spoken.length).toBeGreaterThan(55))
})
})

describe('chấm bài gõ', () => {
  it('bỏ qua hoa thường, khoảng trắng và dấu câu ở hai đầu', () => {
    expect(normalise('  Rose   Sharply. ')).toBe('rose sharply')
    expect(accepts('Take  measures!', ['take measures'])).toBe(true)
    expect(accepts('make measures', ['take measures'])).toBe(false)
  })
  it('tiếng Trung: nhận chữ Hán, pinyin có dấu hay không dấu, viết liền hay viết rời', () => {
    const ok = ['负责', 'fuze']
    for (const t of ['负责', '负责。', ' 负 责 ', 'fuze', 'fu ze', 'Fù zé', 'fu4 ze2']) expect(accepts(t, ok), t).toBe(true)
    for (const t of ['负', 'fuz', 'zefu', '付责', '']) expect(accepts(t, ok), t).toBe(false)
    expect(accepts('lve you', ['略有', 'lueyou'])).toBe(true)
  })
})

describe('soát lỗi bài viết', () => {
  it.each(['Traffic is rise sharply.', 'It has rose since March.', 'The number did not fell.', 'Traffic risen sharply.', 'Now traffic is bad. It rise every day.', 'There are 8,000 car a day.', 'The bridge closed in 24 March.', 'Traffic on Mill Bridge rise sharply.', 'There were 15,000 car.', 'Traffic is rises sharply.'])('bắt được: %s', (t) => expect(check(t, EN.slips)).not.toEqual([]))
  it.each([...EN.file.writing.samples, 'This makes traffic rise.', 'Did traffic fall in March?', 'Traffic is rising sharply.', 'There was a sharp rise in March.', 'It closed on 24 March.', 'With traffic risen to 15,000 cars, people are angry.', 'There were rises in journey times.', 'There were 15,000 car journeys a day.', 'Only 1 car could cross.', 'The traffic rise on Mill Bridge started in March.', 'The closure made journey times double and traffic on Mill Bridge rise sharply.', 'The chart has rises and falls.', 'The 8,300 cars that Mill Bridge had fell slightly.', 'She wrote about it in 3 February letters.', 'Shop sales have fallen, and traffic risen sharply.'])('không báo nhầm: %s', (t) => expect(check(t, EN.slips)).toEqual([]))
})


describe('soát lỗi bài viết tiếng Trung', () => {
  it.each(['车流量上升大幅。', '政府做了措施。', '每天有8000车。', '有二辆车。', '关闭造成影响对商店。', '交通是很拥挤。', '车流量是大幅上升。'])('bắt được: %s', (t) => expect(check(t, ZH.slips)).not.toEqual([]))
  it.each([['heavy-traffic', '石桥的交通更拥挤了。'], ['heavy-traffic', '石桥交通也很拥挤。'], ['reduce-congestion', '新桥缓解了石桥上的交通拥堵。'], ['serious-impact', '对大家的出行造成了非常严重的影响。']])('nhận ra cụm từ dùng đúng: %s, %s', (id, t) => expect(ZH.words.find((w) => w.id === id)!.match.test(t)).toBe(true))
  it('âm uốn lưỡi giữ được chữ r', () => expect(syllables('yìdiǎnr').map((x) => x.text)).toEqual(['yì', 'diǎnr']))
  it.each([...ZH.file.writing.samples, '这是很拥挤的一天。', '交通很拥挤。', '第二辆车来了。', '十二辆车停在桥上。', '每天有15000辆车。', '政府采取了措施。', '这对商店造成了影响，对大家也不方便。', '一百车站',
    '北门大桥通车以后，石桥的车流量只是略有下降。', '车流量不是略有下降，而是大幅上升。', '石桥只有2车道。', '石桥的交通是拥挤还是方便？', '石桥的交通是拥挤，但是没有别的桥。', '对大家的出行造成了严重影响对吗？'])('không báo nhầm: %s', (t) => expect(check(t, ZH.slips)).toEqual([]))
})

/** Những lỗi bản duyệt tiếng Anh đã tìm ra. Giữ thành luật để không viết lại lần nữa. */
describe('luật tiếng Anh cho mọi câu trong game', () => {
  const { words: WORDS, issues: ISSUES, file: { reading: READING, interview: INTERVIEW, writing: WRITING, air: FINAL_AIR, front: FINAL_FRONT } } = EN
  const filled = (copy: string, words: string[]) => copy.replace(/\{(\d)\}/g, (_, n: string) => words[Number(n)]!)
  const said = [
    ...ISSUES.flatMap((i) => [i.headline.tokens.join(' '), i.headline.grammar.a, i.headline.grammar.b, i.onAir.model.text, ...i.stories.flatMap((s) => [filled(s.copy, s.blanks.map((b) => b.answer)), ...(s.evidence.type === 'call' ? s.evidence.lines.map((l) => l.text) : s.evidence.type === 'note' ? s.evidence.lines : [])])]),
    ...WORDS.flatMap((w) => w.reviews.map((r) => r.text.replace('___', r.answer))),
    ...READING.paragraphs, ...WRITING.samples, FINAL_AIR.model.text, FINAL_FRONT.lede, FINAL_FRONT.close, ...INTERVIEW.lines.map((l) => l.text),
  ]
  it('không ghép Because… so hay Although… but trong một câu', () => {
    for (const t of said) for (const s of t.split(/(?<=[.!?])\s+/)) expect(s, s).not.toMatch(/^(?:because(?! of)\b.*,\s*so\b|although\b.*,\s*but\b)/i)
  })
  it('không dùng tiền thập phân trước năm 1971', () => {
    for (const t of said) expect(t, t).not.toMatch(/\b(?:\d+|twenty|thirty|forty|fifty)(?:-\w+)? pence\b/i)
  })
  it('câu mẫu của game tự qua được phần soát lỗi', () => {
    for (const t of said) expect(check(t, EN.slips), t).toEqual([])
  })
})

describe('tủ đồ', () => {
  it('mọi lớp tranh nhân vật đều có file', () => {
    for (const c of COURSES) for (const p of new Set(portraitsOf(c.lang))) expect(existsSync(`public/art/${p}.webp`), p).toBe(true)
  })
  it.each(['harriet', 'theo', 'nadia', 'hale'])('%s: sáu đêm sáu bộ đồ khác nhau', (who) => {
    expect(new Set([1, 2, 3, 4, 5, 6].map((d) => RIG[who]!.bodies[d]!.outfit)).size).toBe(6)
  })
  it('tranh thời Đường không lọt sang khóa tiếng Anh', () => { expect(portraitsOf('en').filter((p) => p.startsWith('tang_'))).toEqual([]) })
  it('tranh thời Đường có tên trong danh sách thì có file', () => { for (const n of tang) expect(existsSync(`public/art/tang_${n}.webp`), n).toBe(true) })
})

describe('hai khóa đi cùng một cốt truyện', () => {
  it('cùng số tin, cùng loại dữ kiện, cùng mã từ', () => {
    expect(ZH.words.map((w) => w.id)).toEqual(EN.words.map((w) => w.id))
    for (const e of EN.issues) {
      const z = issueOf(ZH, e.day)
      expect(z.stories.map((s) => [s.id, s.evidence.type])).toEqual(e.stories.map((s) => [s.id, s.evidence.type]))
      expect(z.leads.map((l) => l.from)).toEqual(e.leads.map((l) => l.from))
    }
  })
  it('chữ nhô cao có mặt trong ít nhất bốn trên năm mẩu giấy nặc danh', () => { for (const c of COURSES) expect(c.issues.filter((i) => i.cliffhanger.text.includes(c.paper.raised)).length).toBeGreaterThanOrEqual(4) })
  it('tiếng Trung: bối cảnh thời Đường không có đồ vật thời nay', () => {
    const modern = /汽车|电车|电话|照片|拍照|火车|自行车|货车|公里|混凝土|钢|工程师|司机|医院|护士|打字机|办公室|市议会|市长|收音机|电梯|电影|图书馆|出租|公园|面包|工资|太太|1954|海港|[块元](?=钱|。|，|$)/
    for (const t of [...textsOf(ZH), ...Object.values(ZH.paper).flat().filter((x) => typeof x === 'string')]) expect(t, t).not.toMatch(modern)
    const shown = JSON.stringify([ZH.issues, ZH.file, ZH.world, ZH.words.map((w) => w.reviews)])
    expect(shown.match(/ô tô|xe buýt|xe điện|điện thoại|máy đánh chữ|taxi|radio|bê tông|kỹ sư|1954|chụp ảnh|băng ghi âm|lên sóng/gi) ?? []).toEqual([])
    expect(shown.match(/Harriet|Nadia|Hale|Theo Lark/g) ?? []).toEqual([])
  })
  it('tiếng Trung: không lẫn chữ phồn thể hay dấu câu kiểu Tây sau chữ Hán', () => {
    for (const t of textsOf(ZH)) { expect(t, t).not.toMatch(/\p{Script=Han}[,.!?;:]/u); expect(t, t).not.toMatch(/[橋車門開關發這個們時間長來說話報紙]/) }
  })
})
