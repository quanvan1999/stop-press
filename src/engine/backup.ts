import { CASE_DAY, LAST_ISSUE } from '../content/course'
import type { Course, Lang } from '../content/types'
import type { CaseProgress, Phase, Save, StoryResult } from './store'
import type { WordState } from './srs'

/** Tiến độ của một thứ tiếng. Cài đặt âm thanh thuộc về cái máy nên không đi theo tệp. */
export type Run = Omit<Save, 'settings'>
export interface Backup {
  savedAt: string
  /** Thứ tiếng đang học lúc xuất, để nhập xong là ngồi đúng bàn đó. */
  lang: Lang
  saves: Partial<Record<Lang, Run>>
}
/** Lỗi mà người chơi đọc được. Mọi lỗi khác là lỗi của trò chơi. */
export class BackupError extends Error {}

const APP = 'stop-press', FORMAT = 1
export const MAX_BYTES = 1_000_000
export const LANGS: Lang[] = ['en', 'zh']

type Check<T> = (v: unknown) => v is T
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isText = (v: unknown): v is string => typeof v === 'string'
const isBool = (v: unknown): v is boolean => typeof v === 'boolean'
const int = (min: number, max = Number.MAX_SAFE_INTEGER) => (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= min && (v as number) <= max
const oneOf = <T extends string | number>(...all: T[]) => (v: unknown): v is T => (all as unknown[]).includes(v)
const orNull = <T>(c: Check<T>) => (v: unknown): v is T | null => v === null || c(v)
const list = <T>(c: Check<T>) => (v: unknown): v is T[] => Array.isArray(v) && v.every(c)
const dict = <T>(c: Check<T>, key: (k: string) => boolean = () => true) => (v: unknown): v is Record<string, T> => isObj(v) && Object.entries(v).every(([k, x]) => key(k) && c(x))
/** Kiểu bắt buộc khai đủ mọi trường: thêm trường vào `Save` mà quên ở đây thì không biên dịch được. */
const shape = <T extends object>(fields: { [K in keyof T]-?: Check<T[K]> }) => (v: unknown): v is T =>
  isObj(v) && Object.entries<Check<unknown>>(fields).every(([k, c]) => c(v[k]))

const PHASES: Record<Phase, 'issue' | 'case' | 'none'> = { desk: 'none', mail: 'none', stories: 'issue', headline: 'issue', air: 'issue', lead: 'issue', press: 'issue', case: 'case', ending: 'case' }
const isPhase = oneOf(...(Object.keys(PHASES) as Phase[]))
/** Số thứ tự ngày, tới khoảng năm 2240. Xa hơn thì chắc chắn là tệp hỏng, và sẽ khóa số báo kế tiếp mãi mãi. */
const isDate = int(0, 100_000)
const isIssue = (k: string) => int(1, LAST_ISSUE)(Number(k))

const RUN: { [K in keyof Run]-?: Check<Run[K]> } = {
  started: isBool, day: int(1, CASE_DAY), phase: isPhase, work: orNull(isPhase), cursor: int(0), mail: list(isText), mailDoneOn: orNull(isDate),
  results: list(shape<StoryResult>({ id: isText, tries: int(0), solved: isBool })),
  history: dict(shape<Run['history'][number]>({ stars: oneOf(1, 2, 3), readers: int(0) }), isIssue),
  leads: dict(oneOf('a', 'b'), isIssue),
  deck: dict(shape<WordState>({ stage: int(0, 3), due: int(0), lapses: int(0) })),
  readers: int(0), lastPlayed: orNull(isDate), finishedOn: orNull(isDate), dayOffset: isDate,
  caseProgress: shape<CaseProgress>({
    step: oneOf('reading', 'interview', 'gaps', 'score', 'verdict', 'writing', 'air', 'press'), round: int(0), marks: dict(isBool),
    article: (v): v is string | undefined => v === undefined || isText(v),
  }),
  caseSolved: orNull(isBool),
}
const isRun = shape<Run>(RUN)

/** Dữ liệu đúng kiểu rồi, giờ khớp nó với nội dung khóa học hiện tại để không màn nào mở ra một từ hay một tin không có. */
function settle(raw: Run, course: Course): Run {
  const run = Object.fromEntries(Object.keys(RUN).map((k) => [k, raw[k as keyof Run]])) as unknown as Run
  const known = new Set(course.words.map((w) => w.id))
  run.deck = Object.fromEntries(Object.entries(run.deck).filter(([id]) => known.has(id)))
  // Túi thư có từ lạ thì bỏ, lần mở sau sẽ bốc túi mới từ sổ từ.
  if (run.cursor >= run.mail.length || run.mail.some((id) => !(id in run.deck))) run.mail = []
  if (run.work && PHASES[run.work] !== (run.day === CASE_DAY ? 'case' : 'issue')) run.work = null
  if (run.mail.length === 0) {
    const stories = course.issues[run.day - 1]?.stories.length ?? 0
    // Lượt sửa tin sai đếm từ 100.
    if (run.cursor % 100 > stories || run.cursor >= 200) run.cursor = 0
  }
  run.phase = 'desk'
  return run
}

export function pack(saves: Backup['saves'], lang: Lang, now = new Date()): string {
  return JSON.stringify({ app: APP, format: FORMAT, savedAt: now.toISOString(), lang, saves }, null, 1)
}

const two = (n: number) => String(n).padStart(2, '0')
export const fileName = (now = new Date()) => `toa-soan-gio-chot-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}.json`

/** Đọc và kiểm tra hết rồi mới trả về. Có một chỗ sai là ném lỗi, nên không bao giờ nhập được nửa bản lưu. */
export async function unpack(text: string, load: (lang: Lang) => Promise<Course>): Promise<Backup> {
  let file: unknown
  try { file = JSON.parse(text) } catch { throw new BackupError('Tệp này không phải bản lưu của trò chơi, hoặc đã bị cắt mất một phần.') }
  if (!isObj(file) || file.app !== APP || !int(1)(file.format)) throw new BackupError('Tệp này không phải bản lưu của trò chơi.')
  if (file.format > FORMAT) throw new BackupError('Bản lưu này xuất từ phiên bản mới hơn. Bạn tải lại trang rồi nhập lại nhé.')
  const broken = new BackupError('Bản lưu này bị hỏng nên không nhập được.')
  const { savedAt, lang, saves: found } = file
  if (!isText(savedAt) || Number.isNaN(Date.parse(savedAt)) || !oneOf(...LANGS)(lang) || !isObj(found) || !(lang in found)) throw broken
  const saves: Backup['saves'] = {}
  for (const l of LANGS) {
    const run = found[l]
    if (run === undefined) continue
    if (!isRun(run)) throw broken
    saves[l] = settle(run, await load(l))
  }
  return { savedAt, lang, saves }
}
