import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CASE_DAY, course, issue, loadCourse, openCourse, rememberLang, savedLang } from '../content/course'
import type { Lang } from '../content/types'
import { type Backup, LANGS } from './backup'
import * as srs from './srs'

const DAY_MS = 86_400_000
/** Số thứ tự ngày theo giờ địa phương, để qua nửa đêm là sang số mới. */
export function calendarDay(now = new Date()): number {
  return Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / DAY_MS)
}

export type Phase = 'desk' | 'mail' | 'stories' | 'headline' | 'air' | 'lead' | 'press' | 'case' | 'ending'

export interface StoryResult {
  id: string
  tries: number
  solved: boolean
}
export type CaseStep = 'reading' | 'interview' | 'gaps' | 'score' | 'verdict' | 'writing' | 'air' | 'press'
export interface CaseProgress {
  step: CaseStep
  /** Lượt làm: lượt lẻ dùng câu dự phòng, để làm lại không phải là nhớ đáp án. */
  round: number
  /** Kết quả từng câu, ví dụ r0, i2, g4. */
  marks: Record<string, boolean>
  /** Bài người chơi tự viết, được in thẳng lên số đặc biệt. */
  article?: string
}
export interface Settings {
  music: boolean
  sfx: boolean
  clock: boolean
  readCalls: boolean
}

export interface Save {
  started: boolean
  day: number
  phase: Phase
  /** Phần đang làm dở của số báo, để từ bàn làm việc quay lại đúng chỗ. */
  work: Phase | null
  /** Vị trí trong tin hoặc trong hộp thư, để thoát ra vào lại vẫn đúng chỗ. */
  cursor: number
  mail: string[]
  /** Ngày lịch đã trả lời hết thư. Sang ngày khác thì hộp thư tính lại. */
  mailDoneOn: number | null
  results: StoryResult[]
  history: Record<number, { stars: 1 | 2 | 3; readers: number }>
  leads: Record<number, 'a' | 'b'>
  deck: srs.Deck
  readers: number
  lastPlayed: number | null
  /** Ngày lịch hoàn thành số báo gần nhất. Số kế tiếp mở từ hôm sau. */
  finishedOn: number | null
  dayOffset: number
  caseProgress: CaseProgress
  caseSolved: boolean | null
  settings: Settings
}

interface Actions {
  today(): number
  start(): void
  openMail(): void
  answerMail(id: string, right: boolean): void
  nextMail(): void
  startWork(): void
  recordStory(r: StoryResult, missedWords: string[]): void
  setCursor(n: number): void
  setPhase(p: Phase): void
  addReaders(n: number): void
  chooseLead(l: 'a' | 'b'): void
  finishIssue(stars: 1 | 2 | 3): void
  setCase(p: Partial<CaseProgress>): void
  finishCase(solved: boolean): void
  slipWords(ids: string[]): void
  skipToTomorrow(): void
  setSetting<K extends keyof Settings>(k: K, v: Settings[K]): void
  reset(): void
}

const fresh: Save = {
  started: false, day: 1, phase: 'desk', work: null, cursor: 0, mail: [], mailDoneOn: null, results: [], history: {}, leads: {},
  deck: {}, readers: 1200, lastPlayed: null, finishedOn: null, dayOffset: 0,
  caseProgress: { step: 'reading', round: 0, marks: {} }, caseSolved: null,
  settings: { music: true, sfx: true, clock: true, readCalls: false },
}

/** Bản lưu tiếng Anh giữ tên cũ để ai đang chơi dở không mất gì. */
const saveName = (lang: Lang) => (lang === 'en' ? 'stop-press' : `stop-press-${lang}`)

export const useGame = create<Save & Actions>()(
  persist(
    (set, get) => ({
      ...fresh,
      today: () => calendarDay() + get().dayOffset,
      start: () => set({ started: true }),
      openMail: () => {
        const s = get()
        const today = s.today()
        // Đang ôn dở thì giữ nguyên túi thư, chỉ bốc túi mới khi chưa có.
        if (s.mail.length > 0 && s.cursor < s.mail.length) return set({ phase: 'mail' })
        const mail = srs.mailbag(s.deck, today, { lastPlayed: s.lastPlayed, caseDay: s.day >= CASE_DAY })
        set(mail.length === 0 ? { mailDoneOn: today } : { phase: 'mail', mail, cursor: 0, lastPlayed: today })
      },
      answerMail: (id, right) => set((s) => ({ deck: srs.answer(s.deck, id, right, get().today()) })),
      nextMail: () => set((s) => {
        const cursor = s.cursor + 1
        return cursor >= s.mail.length ? { cursor: 0, mail: [], mailDoneOn: get().today(), phase: 'desk' } : { cursor }
      }),
      startWork: () => set((s) => ({
        phase: s.day >= CASE_DAY ? 'case' : 'stories', work: s.day >= CASE_DAY ? 'case' : 'stories', cursor: 0, results: [], lastPlayed: get().today(),
      })),
      recordStory: (r, missed) => set((s) => {
        let deck = s.deck
        for (const id of missed) deck = srs.slip(deck, id, get().today())
        return { deck, results: [...s.results.filter((x) => x.id !== r.id), r] }
      }),
      setCursor: (cursor) => set({ cursor }),
      setPhase: (phase) => set(phase === 'desk' || phase === 'mail' ? { phase } : { phase, work: phase }),
      addReaders: (n) => set((s) => ({ readers: Math.max(0, s.readers + n) })),
      chooseLead: (l) => set((s) => ({ leads: { ...s.leads, [s.day]: l } })),
      finishIssue: (stars) => set((s) => ({
        deck: srs.learn(s.deck, issue(s.day).newWords, get().today()),
        history: { ...s.history, [s.day]: { stars, readers: s.readers } },
        finishedOn: get().today(), day: s.day + 1, phase: 'desk', work: null, cursor: 0, results: [], mail: [],
      })),
      setCase: (p) => set((s) => ({ caseProgress: { ...s.caseProgress, ...p } })),
      finishCase: (solved) => set({ caseSolved: solved, phase: 'ending', work: 'ending' }),
      slipWords: (ids) => set((s) => ({ deck: ids.reduce((d, id) => srs.slip(d, id, get().today()), s.deck) })),
      skipToTomorrow: () => set((s) => ({ dayOffset: s.dayOffset + 1, mail: [], cursor: 0 })),
      setSetting: (k, v) => set((s) => ({ settings: { ...s.settings, [k]: v } })),
      reset: () => set({ ...fresh, settings: get().settings }),
    }),
    // Chỗ nào bản lưu không có thì lấy từ ván mới, để ván của thứ tiếng này không lẫn sang ván của thứ tiếng kia.
    { name: saveName(savedLang()), version: 1, merge: (saved, now) => ({ ...now, ...fresh, ...(saved as Partial<Save> | undefined) }) },
  ),
)

/** Thứ tiếng đang học. App dựng lại mọi màn hình khi giá trị này đổi. */
export const useLang = create<{ lang: Lang }>()(() => ({ lang: savedLang() }))

/** Đổi thứ tiếng: mỗi thứ tiếng có tiến độ riêng, còn cài đặt âm thanh thì mang theo. */
export async function prepareLang(lang: Lang): Promise<() => void> {
  const next = await loadCourse(lang)
  return () => {
    const { settings } = useGame.getState()
    openCourse(next)
    rememberLang(lang)
    useGame.persist.setOptions({ name: saveName(lang) })
    void useGame.persist.rehydrate()
    useGame.setState({ settings })
    useLang.setState({ lang })
    document.documentElement.dataset.course = course.lang
  }
}

/** Tiến độ của từng thứ tiếng đã chơi, đọc thẳng từ nơi đang lưu. */
export function savedRuns(): Backup['saves'] {
  const runs: Backup['saves'] = {}
  for (const lang of LANGS) {
    const text = localStorage.getItem(saveName(lang))
    if (!text) continue
    const { settings: _, ...run }: Save = { ...fresh, ...(JSON.parse(text) as { state: Partial<Save> }).state }
    if (run.started) runs[lang] = run
  }
  return runs
}

/** Thay tiến độ bằng bản lưu đã kiểm tra. Thứ tiếng nào tệp không có thì để yên. Trả về hàm thay thật, để gọi lúc mực phủ kín màn. */
export async function prepareRestore(backup: Backup): Promise<() => void> {
  const change = await prepareLang(backup.lang)
  return () => {
    const { settings } = useGame.getState()
    const next = Object.entries(backup.saves).map(([lang, run]) => [saveName(lang as Lang), JSON.stringify({ state: { ...run, settings }, version: 1 })] as const)
    const old = next.map(([name]) => [name, localStorage.getItem(name)] as const)
    try { for (const [name, text] of next) localStorage.setItem(name, text) } catch (e) {
      // Hết chỗ giữa chừng thì trả lại cả hai bản cũ, không để nửa cũ nửa mới.
      for (const [name, text] of old) { if (text === null) localStorage.removeItem(name); else localStorage.setItem(name, text) }
      throw e
    }
    change()
  }
}

export const issueIsOpen = (s: Pick<Save, 'finishedOn'>, today: number) => s.finishedOn === null || today > s.finishedOn
