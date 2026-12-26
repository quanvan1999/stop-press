import type { Slip } from '../content/types'

const HAN = /\p{Script=Han}/u
/** Bỏ qua hoa thường, khoảng trắng thừa, dấu câu ở hai đầu và kiểu dấu nháy. */
export function normalise(s: string): string {
  return s.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
}
/** Pinyin gõ kiểu nào cũng nhận: có dấu, có số thanh điệu, viết rời hay viết liền, ü hay v. */
const pinyin = (s: string) => s.normalize('NFD').toLowerCase().replace(/v/g, 'u').replace(/[^a-z]/g, '')
export function accepts(input: string, accept: string[]): boolean {
  if (accept.some((a) => normalise(a) === normalise(input))) return true
  if (!accept.some((a) => HAN.test(a))) return false
  const typed = pinyin(input), han = input.replace(/[^\p{Script=Han}]/gu, '')
  return accept.some((a) => (HAN.test(a) ? a === han : a === typed && !HAN.test(input)))
}

export function stars(firstTry: number, total: number): 1 | 2 | 3 {
  if (firstTry === total) return 3
  return firstTry >= Math.ceil(total * 0.6) ? 2 : 1
}

/** Số tin viết đúng tối thiểu để được đi tiếp. */
export const passMark = (total: number) => Math.ceil(total * 0.8)

export function countSentences(text: string): number {
  return text.split(/[.!?]+(?:\s|$)|[。！？]+/).filter((s) => (s.match(/\p{Script=Han}/gu)?.length ?? 0) >= 5 || s.trim().split(/\s+/).length >= 3).length
}

export function proofread(text: string, slips: Slip[]): { found: string; tip: string }[] {
  return slips.flatMap(({ find, unless, tip }) => { const m = text.match(find); return m && !unless?.test(text) ? [{ found: m[0].replace(/^[.!?\s]+/, ''), tip }] : [] })
}
