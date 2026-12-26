import { describe, expect, it } from 'vitest'
import { COURSE as EN } from '../../src/content/en/index'
import type { Lang } from '../../src/content/types'
import { COURSE as ZH } from '../../src/content/zh/index'
import { BackupError, type Run, fileName, pack, unpack } from '../../src/engine/backup'

const load = async (l: Lang) => (l === 'en' ? EN : ZH)
const [w1, w2] = EN.words.map((w) => w.id) as [string, string]
const run = (p: Partial<Run> = {}): Run => ({
  started: true, day: 3, phase: 'desk', work: 'stories', cursor: 2, mail: [], mailDoneOn: 20810, results: [{ id: 'x', tries: 2, solved: true }],
  history: { 1: { stars: 3, readers: 1500 }, 2: { stars: 2, readers: 1700 } }, leads: { 1: 'a', 2: 'b' },
  deck: { [w1]: { stage: 3, due: Number.MAX_SAFE_INTEGER, lapses: 0 }, [w2]: { stage: 1, due: 20812, lapses: 1 } },
  readers: 1700, lastPlayed: 20810, finishedOn: 20809, dayOffset: 2, caseProgress: { step: 'reading', round: 0, marks: {} }, caseSolved: null, ...p,
})
const back = (p: Record<string, unknown>) => unpack(pack({ en: { ...run(), ...p } as Run }, 'en'), load)

describe('bản lưu', () => {
  it('xuất rồi nhập lại thì y nguyên cả hai thứ tiếng', async () => {
    const saves = { en: run(), zh: run({ day: 6, work: 'case', cursor: 0, deck: {}, caseProgress: { step: 'writing', round: 1, marks: { r0: true, g4: false }, article: '桥 “3 tuần”\n…' } }) }
    const b = await unpack(pack(saves, 'zh', new Date('2026-12-23T10:05:00Z')), load)
    expect(b).toEqual({ savedAt: '2026-12-23T10:05:00.000Z', lang: 'zh', saves })
  })
  it('tệp không phải bản lưu, bản mới hơn hay bị cắt đều báo rõ', async () => {
    for (const t of ['', '{', 'null', '[]', '{"a":1}', '{"app":"stop-press"}']) await expect(unpack(t, load), t).rejects.toThrow(/không phải bản lưu/)
    const good = pack({ en: run() }, 'en')
    await expect(unpack(good.slice(0, -40), load)).rejects.toThrow(BackupError)
    await expect(unpack(good.replace('"format": 1', '"format": 2'), load)).rejects.toThrow(/mới hơn/)
    await expect(unpack(good.replace('"lang": "en"', '"lang": "zh"'), load)).rejects.toThrow(/hỏng/)
  })
  it.each(Object.keys(run()).filter((k) => k !== 'phase'))('thiếu hoặc sai trường %s thì từ chối', async (k) => {
    await expect(back({ [k]: undefined })).rejects.toThrow(/hỏng/)
    await expect(back({ [k]: { la: ['?'] } })).rejects.toThrow(/hỏng/)
  })
  it.each([
    { day: 0 }, { day: 7 }, { day: 2.5 }, { readers: -1 }, { finishedOn: 1e9 }, { history: { 9: { stars: 3, readers: 1 } } }, { history: { 1: { stars: 4, readers: 1 } } },
    { leads: { 1: 'c' } }, { deck: { [w1]: { stage: 4, due: 1, lapses: 0 } } }, { mail: [1] }, { caseProgress: { step: 'reading', round: 0, marks: { r0: 1 } } },
  ])('giá trị vô lý: %j', async (p) => { await expect(back(p)).rejects.toThrow(/hỏng/) })
  it('một thứ tiếng hỏng thì không nhập thứ tiếng còn lại', async () => {
    await expect(unpack(pack({ en: run(), zh: { ...run(), day: 99 } }, 'en'), load)).rejects.toThrow(/hỏng/)
  })
  it('từ không còn trong khóa và chỗ đang dở không khớp thì gỡ ra, phần còn lại giữ nguyên', async () => {
    const strange = { stage: 1, due: 5, lapses: 0 }
    const { saves } = await back({ deck: { [w1]: strange, 'tu-la': strange }, mail: [w1, 'tu-la'], cursor: 1, phase: 'mail' })
    expect(saves.en).toMatchObject({ deck: { [w1]: strange }, mail: [], phase: 'desk', day: 3, readers: 1700 })
    expect(Object.keys(saves.en!.deck)).toEqual([w1])
    expect((await back({ cursor: 57 })).saves.en!.cursor).toBe(0)
    expect((await back({ cursor: 101 })).saves.en!.cursor).toBe(101)
    expect((await back({ work: 'case' })).saves.en!.work).toBeNull()
  })
  it('đang trả lời thư dở thì giữ nguyên túi thư', async () => {
    expect((await back({ mail: [w2, w1], cursor: 1, work: null })).saves.en).toMatchObject({ mail: [w2, w1], cursor: 1 })
  })
  it('trường lạ và cài đặt máy không lọt vào', async () => {
    expect((await back({ settings: { music: true }, la: 1 })).saves.en).toEqual(run())
  })
  it('tên tệp có ngày giờ địa phương', () => { expect(fileName(new Date(2026, 11, 3, 7, 5))).toBe('toa-soan-gio-chot-2026-12-03-0705.json') })
})
