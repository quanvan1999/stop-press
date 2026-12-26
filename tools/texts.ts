/** Gom mọi câu thuộc thứ tiếng đang học trong một khóa: để đo từ điển, phông chữ và giọng đọc. */
import { cut, keyOf, parseLexicon } from '../src/engine/units.ts'
import type { Course } from '../src/content/types.ts'

export function textsOf(c: Course): string[] {
  const out: string[] = []
  const add = (...t: (string | undefined)[]) => { for (const x of t) if (x) out.push(x) }
  for (const i of c.issues) {
    for (const s of i.stories) {
      const e = s.evidence
      if (e.type === 'call') add(...e.lines.map((l) => l.text))
      if (e.type === 'note') add(e.title, ...e.lines, e.sign)
      add(...s.copy.split(/\{\d\}/), ...s.cards.map((k) => k.text), ...s.blanks.map((b) => b.answer))
    }
    add(i.headline.tokens.join(c.joiner), ...i.headline.tokens, i.headline.grammar.a, i.headline.grammar.b, i.onAir.question?.text, i.onAir.model.text, i.frontPhoto.caption, i.weather, i.cliffhanger.text, i.fixedClue.body, ...i.leads.map((l) => l.clue.body))
  }
  for (const w of c.words) { add(w.term); for (const r of w.reviews) add(...r.text.split('___'), r.answer, ...(r.options ?? [])) }
  const f = c.file
  add(f.reading.title, ...f.reading.paragraphs, ...f.reading.items.flat().map((s) => s.text), ...f.interview.lines.map((l) => l.text), ...f.interview.items.flat().flatMap((q) => q.options))
  for (const g of f.gaps.flat()) add(...g.text.split('___'), g.item.accept[0])
  add(...f.writing.samples, ...f.air.cues, f.air.model.text, f.front.headline, f.front.deck, f.front.lede, f.front.close, f.front.caption, ...f.ending.secret.lines)
  return out
}

/** Cụm từ in trên thẻ: nhấn giữ thẻ thì đọc cả cụm. */
export function phrasesOf(c: Course): string[] {
  const all = [...c.issues.flatMap((i) => [...i.stories.flatMap((s) => [...s.cards.map((k) => k.text), ...s.blanks.map((b) => b.answer)]), ...i.headline.tokens]), ...c.words.flatMap((w) => w.reviews.flatMap((r) => [r.answer, ...(r.options ?? [])]))]
  return [...new Set(all.map(keyOf))]
}

export function wordsOf(c: Course): Map<string, string> {
  const lexicon = parseLexicon(c.lexicon), seen = new Map<string, string>()
  for (const t of textsOf(c)) for (const u of cut(t, c.lang, lexicon)) { const k = keyOf(u); if (k && !seen.has(k)) seen.set(k, t) }
  return seen
}
