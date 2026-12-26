import { describe, expect, it } from 'vitest'
import { answer, due, isKnown, learn, mailbag, slip } from '../../src/engine/srs'

describe('lịch ôn', () => {
  it('quay lại đúng ngày 1, 3, 7 rồi vào sổ đã nhớ', () => {
    let d = learn({}, ['a'], 100)
    const seen: number[] = []
    for (let day = 100; day < 120; day++) {
      if (due(d, day).includes('a')) { seen.push(day - 100); d = answer(d, 'a', true, day) }
    }
    expect(seen).toEqual([1, 3, 7])
    expect(isKnown(d.a)).toBe(true)
  })
  it('sai thì quay lại hôm sau và giữ nguyên bước', () => {
    let d = answer(learn({}, ['a'], 0), 'a', true, 1)
    d = answer(d, 'a', false, 3)
    expect(d.a).toEqual({ stage: 1, due: 4, lapses: 1 })
  })
  it('học lại một từ không xóa tiến độ cũ', () => {
    const d = answer(learn({}, ['a'], 0), 'a', true, 1)
    expect(learn(d, ['a'], 5)).toEqual(d)
  })
  it('từ đã nhớ mà dùng sai thì quay lại ôn', () => {
    let d = learn({}, ['a'], 0)
    for (const t of [1, 3, 7]) d = answer(d, 'a', true, t)
    d = slip(d, 'a', 10)
    expect(due(d, 11)).toEqual(['a'])
  })
  it('ngày thường tối đa 6 thư, ưu tiên từ hay sai; nghỉ lâu hoặc phá án thì lấy hết', () => {
    const ids = Array.from({ length: 9 }, (_, i) => `w${i}`)
    let d = learn({}, ids, 0)
    d = slip(d, 'w8', 0)
    expect(mailbag(d, 1, { lastPlayed: 0, caseDay: false })).toHaveLength(6)
    expect(mailbag(d, 1, { lastPlayed: 0, caseDay: false })[0]).toBe('w8')
    expect(mailbag(d, 5, { lastPlayed: 0, caseDay: false })).toHaveLength(9)
    expect(mailbag(d, 1, { lastPlayed: 0, caseDay: true })).toHaveLength(9)
  })
})
