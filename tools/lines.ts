/** Liệt kê mọi câu và mọi từ cần thu của một khóa, kèm giọng của từng nhân vật.
 * Dùng: node --experimental-strip-types tools/lines.ts en|zh */
import type { Course } from '../src/content/types.ts'
import { clipOf, cut, keyOf, parseLexicon } from '../src/engine/units.ts'
import { phrasesOf } from './texts.ts'

type Voice = [name: string, speed: number]
const CAST = {
  en: {
    narrator: ['bf_emma', 0.9], harriet: ['bf_emma', 0.86], theo: ['bm_lewis', 0.97], asker: ['bm_lewis', 0.95], hale: ['bm_george', 0.92], nadia: ['bf_isabella', 0.93],
    callers: { d1s3: ['bm_daniel', 0.95], d1s5: ['bf_lily', 0.95], d2s4: ['bm_fable', 0.92], d3s4: ['bf_alice', 0.93], d4s4: ['bm_lewis', 0.95], d5s4: ['bf_lily', 0.9] },
  },
  zh: {
    narrator: ['zf_005', 0.9], harriet: ['zf_022', 0.95], theo: ['zm_068', 0.95], asker: ['zm_068', 0.92], hale: ['zm_053', 1], nadia: ['zf_027', 0.88],
    callers: { d1s3: ['zm_010', 0.88], d1s5: ['zf_048', 1], d2s4: ['zm_014', 0.92], d3s4: ['zf_083', 0.92], d4s4: ['zm_033', 0.92], d5s4: ['zf_060', 0.95] },
  },
} satisfies Record<string, { callers: Record<string, Voice> } & Record<'narrator' | 'harriet' | 'theo' | 'asker' | 'hale' | 'nadia', Voice>>

const lang = process.argv[2] === 'zh' ? 'zh' : 'en'
const { COURSE: c } = (await import(`../src/content/${lang}/index.ts`)) as { COURSE: Course }
const cast = CAST[lang], lexicon = parseLexicon(c.lexicon)
export interface Take { path: string; id: string; text: string; units: string[]; say?: string; voice: string; speed: number; phone: boolean }
const out: Take[] = []
const add = (id: string, text: string, [voice, speed]: Voice, phone = false) => {
  if (!out.some((o) => o.id === id)) out.push({ path: `voice/${lang}/${id}`, id, text, units: cut(text, lang, lexicon), voice, speed, phone })
}
for (const i of c.issues) {
  for (const s of i.stories) {
    if (s.evidence.type !== 'call') continue
    const who = s.evidence.speaker.portrait, voice = who === 'nadia' || who === 'hale' ? cast[who] : (cast.callers as Record<string, Voice>)[s.id]
    if (!voice) throw new Error(`Chưa phân vai: ${s.id}`)
    for (const l of s.evidence.lines) add(l.audio, l.text, voice as Voice, lang === 'en') // thời Đường không có điện thoại: người báo tin đứng ngay cửa nên giọng nghe rõ
  }
  add(i.headline.audio, i.headline.tokens.join(c.joiner) + (lang === 'zh' ? '。' : '.'), cast.narrator as Voice)
  if (i.onAir.question) add(i.onAir.question.audio, i.onAir.question.text, cast.asker as Voice)
  add(i.onAir.model.audio, i.onAir.model.text, cast.narrator as Voice)
}
for (const l of c.file.interview.lines) add(l.audio, l.text, (l.who === 'hale' ? cast.hale : cast.theo) as Voice)
add(c.file.air.model.audio, c.file.air.model.text, cast.narrator as Voice)
c.file.ending.secret.lines.forEach((t, n) => add(c.file.ending.secret.audio[n]!, t, cast.harriet as Voice))
for (const w of c.words) add(`w_${w.id}`, w.term, cast.narrator as Voice)

/** Tiếng đọc của từng từ và từng thẻ, cho phần chạm để nghe. */
const sayOf = (t: string) => cut(t, lang, lexicon).map((u) => lexicon.get(keyOf(u))?.say ?? '').join(' ')
for (const k of new Set([...lexicon.keys(), ...phrasesOf(c)])) {
  const [voice, speed] = cast.narrator
  out.push({ path: `word/${lang}/${clipOf(k)}`, id: k, text: k, units: [k], say: lexicon.get(k)?.say ?? sayOf(k), voice: voice as string, speed: speed as number, phone: false })
}
const clash = out.map((o) => o.path).filter((p, n, all) => all.indexOf(p) !== n)
if (clash.length) throw new Error(`Hai mục cùng một file: ${clash.join(', ')}`)
console.log(JSON.stringify(out))
