import { type Lexicon, cut, keyOf, parseLexicon } from '../engine/units.ts'
import type { Course, Issue, Lang, Word } from './types'

const KEY = 'stop-press-lang'
/** Mỗi thứ tiếng nằm trong một gói riêng, chỉ tải gói đang học. */
const LOADERS: Record<Lang, () => Promise<{ COURSE: Course }>> = { en: () => import('./en/index.ts'), zh: () => import('./zh/index.ts') }

/** Khóa học đang mở. Các màn chơi đọc biến này lúc vẽ; đổi khóa thì App dựng lại toàn bộ màn hình. */
export let course: Course
export let lexicon: Lexicon

export const savedLang = (): Lang => (localStorage.getItem(KEY) === 'zh' ? 'zh' : 'en')
export async function loadCourse(lang: Lang): Promise<Course> {
  // Phông chữ Hán về cùng lúc với nội dung, để tên báo không hiện bằng phông máy rồi mới đổi. Thiếu phông thì vẫn chơi được.
  const fonts = lang === 'zh' ? ['Han Head', 'Han Text'].map((f) => document.fonts.load(`20px "${f}"`, '号')) : []
  const [{ COURSE }] = await Promise.all([LOADERS[lang](), Promise.allSettled(fonts)])
  return COURSE
}
export function openCourse(next: Course) { course = next; lexicon = parseLexicon(next.lexicon) }
export function rememberLang(lang: Lang) { localStorage.setItem(KEY, lang) }

export const issueOf = (c: Course, day: number): Issue => {
  const found = c.issues.find((i) => i.day === day)
  if (!found) throw new Error(`Không có số báo ngày ${day}`)
  return found
}
export const wordOf = (c: Course, id: string): Word => {
  const found = c.words.find((w) => w.id === id)
  if (!found) throw new Error(`Không có từ: ${id}`)
  return found
}
export const issue = (day: number) => issueOf(course, day)
export const word = (id: string) => wordOf(course, id)

/** Cắt câu theo từ điển của khóa đang học. */
export const units = (text: string) => cut(text, course.lang, lexicon)
/** Cách đọc của một từ hay cả cụm: có trong sổ từ thì lấy ở đó, không thì ghép cách đọc của từng từ. */
export const sayOf = (text: string): string =>
  course.words.find((w) => w.term === text)?.say.replace(/\//g, '') ?? units(text).map((u) => lexicon.get(keyOf(u))?.say ?? '').filter(Boolean).join(' ')

/** Mọi khóa đều có năm số báo rồi tới đêm phá án. */
export const LAST_ISSUE = 5
export const CASE_DAY = LAST_ISSUE + 1
/** Phải đúng bao nhiêu phần hồ sơ thì mới được kết luận. */
export const PASS_RATIO = 0.7
