import type { Lang } from '../content/types'

/** Một từ trong từ điển nhỏ của khóa học: cách đọc và nghĩa ngắn. */
export interface Entry { say: string; vi: string }
export type Lexicon = Map<string, Entry>

export function parseLexicon(raw: string): Lexicon {
  const out: Lexicon = new Map()
  for (const line of raw.split('\n')) {
    if (!line.trim()) continue
    const [word, say, vi] = line.split('|')
    if (!word || !say || !vi) throw new Error(`Dòng từ điển hỏng: ${line}`)
    if (out.has(word)) throw new Error(`Từ điển có hai dòng cho: ${word}`)
    out.set(word, { say, vi })
  }
  return out
}

const HAN = /\p{Script=Han}/u
const LONGEST = 8
/** Dấu mở ngoặc đi với chữ đứng sau nó, các dấu còn lại đi với chữ đứng trước. */
const OPENS = /[“‘（《]/

/** Tiếng Trung viết liền: cắt theo từ dài nhất có trong từ điển. */
function cutHan(text: string, lexicon: Lexicon): string[] {
  const out: string[] = []
  let lead = ''
  for (let i = 0; i < text.length;) {
    const c = text[i]!
    if (!HAN.test(c) && !/\d/.test(c)) {
      if (OPENS.test(c) || out.length === 0) lead += c
      else out[out.length - 1] += c
      i++
      continue
    }
    let n = Math.min(LONGEST, text.length - i)
    while (n > 1 && !lexicon.has(text.slice(i, i + n))) n--
    if (n === 1 && /\d/.test(c)) n = text.slice(i).match(/^\d+/)![0].length
    out.push(lead + text.slice(i, i + n))
    lead = ''
    i += n
  }
  if (lead) out.push(lead)
  return out
}

/** Cắt câu thành từng từ. Mỗi mảnh giữ luôn dấu câu và khoảng trắng dính theo, nên ghép lại đúng nguyên văn. */
export function cut(text: string, lang: Lang, lexicon: Lexicon): string[] {
  return lang === 'zh' ? cutHan(text, lexicon) : text.match(/^\s+|\S+\s*/g) ?? []
}

/** Từ một mảnh trong câu ra đúng mục từ điển: bỏ dấu câu, khoảng trắng và chữ hoa. */
export const keyOf = (unit: string) => unit.toLowerCase().replace(/[’‘]/g, "'").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')

/** Tên file tiếng đọc của một từ hoặc cụm từ. */
export const clipOf = (key: string) => (HAN.test(key) ? [...key].map((c) => c.codePointAt(0)!.toString(16)).join('') : key.replace(/[^a-z0-9]+/g, '-'))

export type Tone = 1 | 2 | 3 | 4 | 0
const PINYIN = /(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?[aeiouü]+(?:(?:ngr|nr|ng|n|r)(?![aeiouü]))?/g
const MARKS = ['\u0304', '\u0301', '\u030c', '\u0300']
/** Tách pinyin viết liền thành từng âm tiết kèm thanh điệu (0 là thanh nhẹ). */
export function syllables(say: string): { text: string; tone: Tone }[] {
  const bare = [...say.toLowerCase().normalize('NFC')], flat = bare.map((c) => (c === 'ü' ? c : c.normalize('NFD').replace(/[\u0304\u0301\u030c\u0300]/g, '').normalize('NFC'))).join('')
  return [...flat.matchAll(PINYIN)].map((m) => {
    const text = bare.slice(m.index, m.index + m[0].length).join(''), marks = text.normalize('NFD')
    return { text, tone: (MARKS.findIndex((k) => marks.includes(k)) + 1) as Tone }
  })
}

const VOWEL = /eɪ|aɪ|ɔɪ|əʊ|aʊ|ɪə|eə|ʊə|[iuɑɔɜ]ː|[aɑɒæʌəɜeɪiɔoʊu]/y
/** Nhịp của một từ tiếng Anh: mỗi âm tiết mạnh (2), vừa (1) hay nhẹ (0), đọc từ phiên âm. */
export function beats(ipa: string): (0 | 1 | 2)[] {
  const out: (0 | 1 | 2)[] = []
  let next: 0 | 1 | 2 = 0
  for (let i = 0; i < ipa.length;) {
    const c = ipa[i]!
    if (c === 'ˈ') next = 2
    if (c === 'ˌ') next = 1
    VOWEL.lastIndex = i
    const v = VOWEL.exec(ipa)?.[0]
    // Phụ âm l, n đứng sau một phụ âm khác mà không có nguyên âm theo sau cũng thành một âm tiết: people, station.
    const alone = !v && /[ln]/.test(c) && /[ptkbdɡfvszʃʒθð]/.test(ipa[i - 1] ?? '') && !/[aɑɒæʌəɜeɪiɔoʊu]/.test(ipa[i + 1] ?? '')
    if (v || alone) { out.push(next); next = 0 }
    i += v?.length ?? 1
  }
  return out
}
