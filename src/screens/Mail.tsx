import { type CSSProperties, useMemo, useRef, useState } from 'react'
import { course, word } from '../content/course'
import { fx } from '../engine/audio'
import { accepts } from '../engine/grade'
import { useGame } from '../engine/store'
import { Button, Folio } from '../ui/bits'
import { Duo } from '../ui/Duo'
import { Ink } from '../ui/Ink'
import { Clipping, Gap, Sizer, remember } from '../ui/Copy'
import { T } from '../ui/Say'
import { appear, calm, gsap, useEnter } from '../motion/core'
import { type Beat, Fold, Stamped, below, gain, shake, spill, useIdle } from '../motion/props'
import { travel } from '../motion/wipe'

function shuffle<T>(xs: T[], seed: number): T[] {
  const a = [...xs]
  let h = seed + 1
  for (let i = a.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = (h >>> 16) % (i + 1); [a[i], a[j]] = [a[j]!, a[i]!] }
  return a
}

/** Phong bì của lá thư đang đọc, nằm trên chồng thư còn chưa mở. */
function Envelopes({ from, left }: { from: string; left: number }) {
  return (
    <div className="post" aria-hidden="true">
      {Array.from({ length: Math.min(left, 4) }, (_, i) => <i key={i} className="env env-shut" style={{ '--i': i + 1 } as CSSProperties} />)}
      <div className="env env-top">
        <p className="env-from">{from}</p>
        <div className="env-stamp"><Ink src="skyline" alt="" fit="cover" focus={[0.5, 0.6]} pitch={2} /><b>{course.paper.postage}</b></div>
        <span className="env-cancel"><b>{course.paper.city}</b><i>{course.paper.cancel}</i></span>
        <p className="env-to" lang={course.tag}>{course.paper.envelope.map((l) => <span key={l}>{l}<br /></span>)}</p>
      </div>
      <p className="post-left">{left > 0 ? `Còn ${left} thư chưa mở` : 'Lá thư cuối đêm nay'}</p>
    </div>
  )
}

function Letter({ id, left, first, onNext }: { id: string; left: number; first: boolean; onNext: () => void }) {
  const w = word(id)
  // Giữ nguyên bước ôn lúc mở thư: trả lời xong thì bước trong sổ đã đổi.
  const [stage] = useState(() => useGame.getState().deck[id]!.stage)
  const r = w.reviews[stage]!
  const typed = !r.options
  const options = useMemo(() => shuffle(r.options ?? [], id.length + stage * 7 + useGame.getState().today()), [id, stage])
  const [pick, setPick] = useState<string | null>(null)
  const [text, setText] = useState('')
  /** Đã biết đúng sai nhưng con dấu còn chưa xong thì chỉ có `mark`; `result` là lúc được cho người chơi biết. */
  const [mark, setMark] = useState<'right' | 'wrong' | null>(null)
  const [result, setResult] = useState<'right' | 'wrong' | null>(null)
  const sheet = useRef<HTMLElement>(null), dock = useRef<HTMLDivElement>(null)
  const leaving = useRef(false)
  // Màn rộng: thư rút ra từ chính phong bì bên trái. Màn hẹp: thư trượt lên từ dưới bàn.
  useEnter(sheet, (tl, el) => {
    const env = document.querySelector('.env-top')
    if (env) {
      if (first) tl.from('.post', { x: () => -innerWidth * 0.6, rotation: -16, duration: 0.75 }, 0)
      else tl.from(env, { x: 14, y: 22, rotation: 3, duration: 0.4 }, 0)
      const a = env.getBoundingClientRect(), b = el.getBoundingClientRect()
      tl.from(el, { x: a.left + a.width / 2 - b.left - b.width / 2, y: a.top - b.top, scale: 0.72, rotation: -6, duration: 0.7, clearProps: 'transform' }, first ? 0.4 : 0.12)
    } else tl.from(el, { y: () => innerHeight * 0.9, rotation: 5, duration: 0.65, clearProps: 'transform' }, 0.05)
    appear(tl, '.postmark', { scale: 1.8, duration: 0.18, ease: 'slam' }, 0.62)
    tl.from(dock.current!.querySelectorAll('.tray .clip'), { y: below, rotation: (i: number) => (i % 2 ? 16 : -14), duration: 0.6, stagger: 0.06, clearProps: 'transform' }, 0.35)
      .from(dock.current!.querySelectorAll('.actions'), { y: below, duration: 0.55, clearProps: 'transform' }, 0.4)
  })
  useIdle(dock, !pick)
  /** Thư đã xong thì gạt đi; phong bì rỗng bay theo, để lộ lá kế tiếp trong chồng. */
  const leave = () => {
    if (leaving.current) return
    leaving.current = true
    fx('paper')
    if (left === 0) return travel(onNext, 'back')
    if (calm()) return onNext()
    const tl = gsap.timeline({ defaults: { duration: 0.34, ease: 'power2.in' }, onComplete: onNext })
    tl.to(sheet.current, { x: innerWidth * 0.8, rotation: 12 }, 0).to(dock.current, { y: 260 }, 0)
    const env = document.querySelector('.env-top')
    if (env) tl.to(env, { x: -innerWidth * 0.5, y: -80, rotation: -30 }, 0.05)
  }
  const [before, after] = r.text.split('___') as [string, string]

  const grade = (value: string) => {
    if (mark) return
    const ok = typed ? accepts(value, r.accept!) : value === r.answer
    setMark(ok ? 'right' : 'wrong')
    useGame.getState().answerMail(id, ok)
  }
  /** Thẻ bay vào chỗ trống trước, chạm giấy rồi mới tới con dấu. */
  const choose = (o: string, el: HTMLElement) => {
    if (pick) return
    setPick(o)
    remember(o, el, 'place', { then: () => grade(o) })
  }
  const beats: Beat[] = mark === 'right'
    ? [[0.3, () => { fx('right'); gain(10, sheet.current?.querySelector('.mark')); useGame.getState().addReaders(10) }], [0.22, () => reveal('right')]]
    : [[0.12, () => { fx('hangup'); shake(sheet.current) }], [0.4, () => reveal('wrong')]]
  const reveal = (v: 'right' | 'wrong') => { spill(dock.current?.querySelectorAll('.tray button.clip, .actions .btn') ?? []); setResult(v) }
  return (
    <Duo still side={<Envelopes from={r.from} left={left} />}>
      <article className="letter sheet" ref={sheet}>
        <div className="postmark" aria-hidden="true"><span>{course.paper.city}</span></div>
        <p className="letter-from">{r.from}</p>
        {r.fact && <p className="fact">{r.fact}</p>}
        <p className="copy-text" lang={course.tag}><T text={before} />
          {typed
            ? <Gap answer={r.answer} hint={r.hint!} value={text} onChange={(v) => { fx('key1'); setText(v) }} onEnter={() => { if (text.trim()) grade(text) }} locked={mark !== null} autoFocus />
            : <span className={`slot ${pick ? 'full' : ''} ${mark ? 'locked' : ''}`} data-slot={0}><Sizer texts={options} />{pick ? <Clipping key={result === 'wrong' ? 'fixed' : 'picked'} id={pick} text={result === 'wrong' ? r.answer : pick} className={`in-slot ${result === 'wrong' ? 'fixed' : ''}`} disabled onTap={() => {}} /> : <span className="slot-line" />}</span>}
          <T text={after} /></p>
        {typed && !mark && course.paper.typeHelp && <p className="type-help">{course.paper.typeHelp}</p>}
        {mark && <Stamped sheet={sheet} black={mark === 'wrong'} label={mark === 'right' ? 'Đã trả lời' : 'Ôn lại mai'} beats={beats} />}
      </article>
      <div className="dock" ref={dock}>
      <Fold className="feedback" aria-live="polite">
        {result && <div className={`slip slip-${result}`}><b lang={course.tag}><T text={w.term} /></b><p>{w.vi}. {result === 'wrong' ? w.tip : stage === 2 ? 'Từ này vào sổ Đã nhớ.' : `Gặp lại sau ${stage === 0 ? 2 : 4} ngày.`}</p></div>}
      </Fold>
      <Fold>{!typed && !result && <div className="tray" role="group" aria-label="Thẻ từ">{options.map((o) => o === pick ? <span key={o} className="clip-hole"><span className="clip" aria-hidden="true"><span className="clip-paper"><span>{o}</span></span></span></span> : <Clipping key={o} id={o} text={o} onTap={(el) => choose(o, el)} onDrop={(_, el) => choose(o, el)} />)}</div>}</Fold>
      <footer className="actions">
        {result ? <Button kind="red" className="rise" autoFocus onClick={leave}>Thư tiếp theo</Button> : typed && <Button kind="red" disabled={!text.trim() || !!mark} onClick={() => grade(text)}>Gửi trả lời</Button>}
      </footer>
      </div>
    </Duo>
  )
}

export function Mail() {
  const { mail, cursor, nextMail, setPhase } = useGame()
  const id = mail[cursor]
  if (!id) return null
  return (
    <div className="screen narrow duo screen-mail">
      <Folio title="Hộp thư độc giả" step={{ at: cursor, of: mail.length }} onBack={() => travel(() => setPhase('desk'), 'back')} />
      <Letter key={`${cursor}-${id}`} id={id} left={mail.length - cursor - 1} first={cursor === 0} onNext={nextMail} />
    </div>
  )
}
