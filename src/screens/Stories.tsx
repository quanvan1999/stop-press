import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { course, issue, sayOf } from '../content/course'
import type { Story } from '../content/types'
import { WORD, fx, nowPlaying, speak } from '../engine/audio'
import { accepts, passMark } from '../engine/grade'
import { useGame } from '../engine/store'
import { clipOf, keyOf } from '../engine/units'
import { Button, Folio } from '../ui/bits'
import { Clipping, Gap, Sizer, fill, filled, halfHint, remember } from '../ui/Copy'
import { Evidence } from '../ui/Evidence'
import { calm, gsap, useEnter } from '../motion/core'
import { type Beat, Fold, Stamped, below, gain, shake, spill, toss, useIdle, useReflow, whisk } from '../motion/props'
import { travel } from '../motion/wipe'

/** Chấm trước rồi mới đóng dấu: đỏ là được đăng, đen là trả về sửa. */
type Status = 'edit' | 'passing' | 'failing' | 'wrong' | 'right' | 'told'
const FIRST_TRY = 40, LATER_TRY = 20, COMPLAINT = -15, IN_TIME = 10

function useDeadline(seconds: number | undefined, running: boolean) {
  const [left, setLeft] = useState(seconds ?? 0)
  useEffect(() => {
    if (!seconds || !running || left <= 0) return
    const id = setInterval(() => setLeft((v) => { if (v <= 11 && v > 1) fx('tick'); return Math.max(0, v - 1) }), 1000)
    return () => clearInterval(id)
  }, [seconds, running, left <= 0])
  return left
}

function StoryDesk({ story, day, first, onDone }: { story: Story; day: number; first: boolean; onDone: (solved: boolean) => void }) {
  const { assist } = issue(day)
  const clockOn = useGame((s) => s.settings.clock)
  const { addReaders, recordStory } = useGame.getState()
  const typed = story.blanks.some((b) => b.typed)
  const [placed, setPlaced] = useState<(string | null)[]>(() => story.blanks.map(() => null))
  const [input, setInput] = useState<string[]>(() => story.blanks.map(() => ''))
  const [locked, setLocked] = useState<boolean[]>(() => story.blanks.map(() => false))
  const [status, setStatus] = useState<Status>('edit')
  const [tries, setTries] = useState(0)
  const [removed, setRemoved] = useState<string | null>(null)
  const [peek, setPeek] = useState<string | null>(null)
  const [complaint, setComplaint] = useState('')
  const [aim, setAim] = useState<number | null>(null)
  const needsFind = story.evidence.type === 'photo' && !!story.evidence.find
  const [found, setFound] = useState(!needsFind)
  const missed = useRef(new Set<string>())
  const root = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const tray = useRef<HTMLDivElement>(null)
  const leaving = useRef(false)
  const dock = useRef<HTMLDivElement>(null)
  const seconds = clockOn ? assist.clockSeconds : undefined
  const left = useDeadline(seconds, status === 'edit' || status === 'wrong')
  const helping = tries >= 2
  const values = typed ? input : placed
  const ready = values.every((v) => !!v?.trim()) && found
  const finished = status === 'right' || status === 'told'
  const stamping = status === 'passing' || status === 'failing'
  const target = aim !== null && placed[aim] === null ? aim : placed.findIndex((p) => p === null)

  // Câu đang viết luôn phải nằm trọn phía trên khay thẻ, nhất là khi có phản hồi mới hiện ra.
  const untouched = status === 'edit' && values.every((v) => !v) && tries === 0 && !peek && (!needsFind || !found)
  // Theo dõi kích thước thay vì đo một lần, vì khay cao lên khi lời độc giả và nghĩa của thẻ hiện ra.
  useLayoutEffect(() => {
    const s = sheet.current, d = dock.current
    if (untouched || !s || !d) return
    const keep = () => {
      const over = s.getBoundingClientRect().bottom + 10 - d.getBoundingClientRect().top
      // Khay cao lên từ từ nên trang cũng cuộn theo từng chút; chỉ khi hụt hẳn một đoạn mới cần cuộn êm.
      if (over > 0) scrollBy({ top: over, behavior: calm() || over < 40 ? 'auto' : 'smooth' })
    }
    const ro = new ResizeObserver(keep)
    ro.observe(s); ro.observe(d)
    return () => ro.disconnect()
  }, [untouched, status, placed])

  // Tin mới: dữ kiện ném lên bàn từ bên phải, tờ tin rơi xuống từ trên, rồi thẻ được chia ra.
  useEnter(root, (tl) => {
    // Xong thì gỡ hẳn transform: còn sót lại là tờ tin thành một lớp riêng, và thẻ đang bay sẽ chui xuống dưới khay.
    tl.from('.evidence', { x: () => innerWidth * 0.9, rotation: 9, duration: 0.6, clearProps: 'transform' })
      .from('.copy', { y: () => -innerHeight * 0.9, rotation: -5, duration: 0.6, clearProps: 'transform' }, 0.1)
      .from('.tray .clip', { y: below, rotation: (i: number) => (i % 2 ? 16 : -14), duration: 0.6, stagger: 0.06, clearProps: 'transform' }, 0.26)
      .from('.dock .actions', { y: below, duration: 0.55, clearProps: 'transform' }, 0.4)
  })
  useIdle(root, status === 'edit' || status === 'wrong')
  useReflow(tray, '.clip:not([aria-hidden])')
  const cardIn = (slot: number) => sheet.current?.querySelector(`[data-slot="${slot}"] .clip`)
  const cardOut = (text: string) => [...(tray.current?.querySelectorAll<HTMLElement>('button.clip') ?? [])].find((c) => c.dataset.say === text)
  /** Xong tin: tờ tin bị hút lên ống khí nén, dữ kiện gạt sang trái, rồi tin sau mới tới. */
  const leave = (solved: boolean) => {
    if (leaving.current) return
    leaving.current = true
    fx('paper')
    if (calm()) return onDone(solved)
    gsap.timeline({ onComplete: () => onDone(solved) })
      .to(sheet.current, { y: 10, scaleY: 0.97, duration: 0.09, ease: 'power2.out' })
      .to(sheet.current, { y: -innerHeight, scaleX: 0.72, scaleY: 1.3, duration: 0.3, ease: 'power3.in' })
      .to(root.current!.querySelector('.evidence'), { x: -innerWidth, rotation: -7, duration: 0.32, ease: 'power2.in' }, 0.06)
      .to(dock.current, { y: 260, duration: 0.3, ease: 'power2.in' }, 0.04)
  }

  /** Người chơi bắt tay vào sửa: lời phàn nàn được gạt sang bên. */
  const resume = () => { if (status === 'wrong') whisk(dock.current?.querySelector('.slip')); setStatus('edit') }
  const place = (text: string, slot: number, el: HTMLElement) => {
    if (locked[slot] || stamping || finished) return
    remember(text, el)
    const old = placed[slot]
    if (old) { const o = sheet.current?.querySelector(`[data-slot="${slot}"] .clip`); if (o) remember(old, o, null) }
    resume(); setAim(null)
    setPlaced(placed.map((p, i) => (i === slot ? text : p === text ? null : p)))
  }
  const tapCard = (text: string, el: HTMLElement) => {
    if (assist.glosses === 'tap' && !helping && peek !== text) { fx('tick'); setPeek(text); if (!nowPlaying() && !useGame.getState().settings.readCalls) void speak([WORD + clipOf(keyOf(text))]); return } // lần chạm đầu chỉ xem nghĩa và nghe đọc
    if (target >= 0) { setPeek(null); place(text, target, el) }
  }
  const lift = (slot: number, el: HTMLElement) => {
    const text = placed[slot]
    if (!text || locked[slot] || stamping || finished) return
    remember(text, el, null); fx('lift'); resume(); setAim(slot)
    setPlaced(placed.map((p, i) => (i === slot ? null : p)))
  }

  /** Bấm Đăng khi còn thiếu: nút chỉ lún nhẹ, còn chỗ đang thiếu thì nháy hai lần. */
  const short = () => {
    fx('tick')
    const holes = found ? root.current!.querySelectorAll('.slot-line, .slot-type input:placeholder-shown') : root.current!.querySelectorAll('.photo figcaption b')
    if (!calm()) gsap.fromTo(holes, { scaleY: 1, backgroundColor: 'rgb(184 50 29 / .5)' }, { scaleY: found ? 1.22 : 1, backgroundColor: 'rgb(184 50 29 / .1)', duration: 0.13, yoyo: true, repeat: 3, stagger: 0.05, overwrite: true, clearProps: 'transform,backgroundColor' })
  }
  const stamp = () => {
    if (stamping || finished) return
    if (!ready) return short()
    if (status === 'wrong') whisk(dock.current?.querySelector('.slip'))
    setStatus(verdicts().every(Boolean) ? 'passing' : 'failing'); setPeek(null)
  }
  const verdicts = () => story.blanks.map((b, i) => (b.typed ? accepts(input[i]!, b.typed.accept) : placed[i] === b.answer))
  const mark = () => sheet.current?.querySelector('.mark-spot:last-of-type .mark')
  /** Con dấu quyết định mọi thứ đi sau nó: chạm giấy, rồi điểm bay, rồi lời nhận xét, rồi nút bấm. */
  const beatsFor = (): Beat[] => {
    if (status !== 'passing' && status !== 'failing') return []
    const right = verdicts(), n = tries + 1, solved = right.every(Boolean)
    const report = () => {
      setTries(n)
      story.blanks.forEach((b, i) => { if (!right[i] && b.word) missed.current.add(b.word) })
    }
    if (solved) {
      const won = (n === 1 ? FIRST_TRY : LATER_TRY) + (seconds && left > 0 ? IN_TIME : 0)
      return [[0.3, () => { fx('right'); gain(won, mark()); addReaders(won) }], [0.22, () => {
        report(); recordStory({ id: story.id, tries: n, solved }, [...missed.current])
        clearTray(); setLocked(story.blanks.map(() => true)); setStatus('right')
      }]]
    }
    return [[0.3, () => { gain(COMPLAINT, mark()); addReaders(COMPLAINT) }], [0.46, () => {
      report(); fx('hangup')
      const bad = right.findIndex((r) => !r)
      setComplaint(story.wrong[placed[bad] ?? '*'] ?? story.wrong['*'] ?? '')
      // Thẻ sai tự bay về khay; ở lần thứ ba thì thẻ đúng bay từ khay vào thay.
      if (!typed) right.forEach((r, i) => { const c = r ? null : cardIn(i); if (c) remember(placed[i]!, c, 'lift', { nth: i }) })
      else shake(sheet.current)
      if (n >= 3) {
        clearTray(story.blanks.map((b) => b.answer))
        if (!typed) story.blanks.forEach((b, i) => { const c = right[i] ? null : cardOut(b.answer); if (c) remember(b.answer, c) })
        setPlaced(story.blanks.map((b) => b.answer)); setInput(story.blanks.map((b) => b.answer))
        setLocked(story.blanks.map(() => true)); setStatus('told')
        return recordStory({ id: story.id, tries: n, solved }, [...missed.current])
      }
      if (n === 2) {
        const gone = story.cards.find((c) => !story.blanks.some((b) => b.answer === c.text))?.text ?? null
        if (gone) toss(cardOut(gone))
        setRemoved(gone)
      }
      setLocked(right); setPlaced(placed.map((p, i) => (right[i] ? p : null))); setInput(input.map((p, i) => (right[i] ? p : '')))
      setStatus('wrong')
    }]]
  }
  /** Tin đã chốt thì thẻ thừa và nút Đăng trượt khỏi bàn, nhường chỗ cho lời nhận xét. */
  const clearTray = (keep: string[] = []) => {
    const cards = [...(tray.current?.querySelectorAll<HTMLElement>('button.clip') ?? [])].filter((c) => !keep.includes(c.dataset.say!))
    spill([...cards, ...(dock.current?.querySelectorAll('.stamp-btn') ?? [])])
  }

  const hintFor = (i: number) => (helping ? halfHint(story.blanks[i]!.answer) : story.blanks[i]!.typed!.hint)

  return (
    <div className="story" ref={root}>
      <section className="evidence" aria-label="Dữ kiện">
        <Evidence data={story.evidence} found={found} onFound={() => setFound(true)} call={{ showText: assist.callText === 'shown' || finished, slowKey: status === 'wrong' || (tries > 0 && !finished), maxListens: assist.maxListens }} />
      </section>

      <section className="work" aria-label="Bản tin">
        <div ref={sheet} className={`copy sheet s-${status}`}>
          <div className="copy-head"><span>{story.slug}</span>{seconds !== undefined && !finished && <Deadline left={left} total={seconds} />}</div>
          <p className="copy-text" lang={course.tag}>
            {fill(story.copy, (i) => {
              const b = story.blanks[i]!
              if (b.typed) {
                return <Gap answer={b.answer} hint={hintFor(i)} value={input[i]!} shown={input[i]} locked={locked[i]!} label={`Chỗ trống ${i + 1}`}
                  onChange={(v, el) => { fx(`key${v.length % 4}` as 'key0'); resume(); tap(el); setInput(input.map((x, j) => (j === i ? v : x))) }}
                  onEnter={() => { const next = [...(sheet.current?.querySelectorAll('input') ?? [])].find((n) => !n.value); if (next) next.focus(); else stamp() }} />
              }
              const text = placed[i]
              return <span className={`slot ${text ? 'full' : ''} ${locked[i] ? 'locked' : ''}`} data-slot={i}>
                <Sizer texts={story.cards.map((c) => c.text)} />
                {text ? <Clipping id={text} text={text} vi={story.cards.find((c) => c.text === text)?.vi} className="in-slot" disabled={locked[i]} label={locked[i] ? text : `${text}. Chạm để gỡ ra`} onTap={(el) => lift(i, el)} onDrop={(slot, el) => place(text, slot, el)} /> : <button type="button" className={`slot-line ${story.blanks.length > 1 && target === i && found ? 'aim' : ''}`} aria-label={`Chỗ trống ${i + 1}`} aria-pressed={target === i} onClick={() => { fx('tick'); setAim(i) }} />}
              </span>
            })}
          </p>
          {typed && !finished && course.paper.typeHelp && <p className="type-help">{course.paper.typeHelp}</p>}
          {tries > 0 && !finished && (stamping || status === 'edit') && <span className="mark-spot mark-black mark-ghost" aria-hidden="true"><span className="mark">Sửa lại</span></span>}
          {(stamping || finished || status === 'wrong') && <Stamped key={status === 'told' ? 'told' : status === 'failing' || status === 'wrong' ? 'failing' : 'pass'} sheet={sheet} black={status !== 'passing' && status !== 'right'} faded={status === 'wrong'} label={status === 'told' ? 'Đính chính' : status === 'failing' || status === 'wrong' ? 'Sửa lại' : 'Đăng'} beats={beatsFor()} />}
        </div>

        <div ref={dock} className="dock">
        <Fold className="feedback" aria-live="polite">
          {status === 'wrong' && <div className="slip slip-wrong"><b>Độc giả gọi tới</b><p>{complaint}</p>{helping && !typed && <small>Tổng biên tập đã bỏ bớt một thẻ và ghi nghĩa cho bạn.</small>}</div>}
          {status === 'right' && <div className="slip slip-right"><b>{tries === 1 ? 'Chuẩn ngay lần đầu' : 'Đã sửa đúng'}</b><p>{story.why}</p></div>}
          {status === 'told' && <div className="slip slip-wrong"><b>Tổng biên tập sửa giúp</b><p>{story.why}</p></div>}
          {first && day === 1 && status === 'edit' && tries === 0 && placed.every((p) => !p) && found && <p className="nudge">Chạm từ để nghe đọc. Thẻ thì nhấn giữ.</p>}
          {first && status === 'edit' && assist.glosses === 'tap' && !typed && tries === 0 && !peek && placed.every((p) => !p) && <p className="nudge">Chạm một lần để xem nghĩa, chạm lần nữa để dán.</p>}
          {status === 'edit' && seconds !== undefined && left === 0 && <p className="nudge">Thợ in: “Muộn rồi sếp! Thôi cứ viết cho đúng.”</p>}
        </Fold>
        <Fold>{!typed && !finished && (
          <div className="tray" ref={tray} role="group" aria-label="Thẻ từ">
            {story.cards.map((c) => c.text === removed ? null : placed.includes(c.text)
              ? <span key={c.text} className="clip-hole"><Hole text={c.text} gloss={assist.glosses === 'shown' || helping ? c.vi : undefined} /></span>
              : <Clipping key={c.text} id={c.text} text={c.text} disabled={!found} vi={c.vi} gloss={assist.glosses === 'shown' || helping || peek === c.text ? c.vi : undefined} className={peek === c.text ? 'peek' : ''} onTap={(el) => tapCard(c.text, el)} onDrop={(slot, el) => place(c.text, slot, el)} />)}
          </div>
        )}</Fold>
          <footer className="actions">
            {finished
              ? <Button kind="red" className="rise" autoFocus onClick={() => leave(status === 'right')}>Tin tiếp theo</Button>
              : <button type="button" className="stamp-btn" aria-disabled={!ready || stamping} onClick={stamp}><span>Đăng</span></button>}
          </footer>
        </div>
      </section>
    </div>
  )
}

/** Mỗi phím gõ là một nhát búa máy chữ: dòng chữ giật lên rồi về ngay. */
const tap = (el: HTMLElement) => { if (!calm()) gsap.fromTo(el, { y: -2.5 }, { y: 0, duration: 0.14, ease: 'power2.out', overwrite: true }) }

function Hole({ text, gloss }: { text: string; gloss?: string }) {
  return <span className="clip" aria-hidden="true"><span className="clip-paper"><span>{text}</span>{gloss && <><small className="ipa">{sayOf(text)}</small><small>{gloss}</small></>}</span></span>
}

function Deadline({ left, total }: { left: number; total: number }) {
  return <span className={`deadline ${left <= 10 ? 'late' : ''}`} role="timer" aria-label={`Còn ${left} giây`}><i><i style={{ transform: `scaleX(${left / total})` }} /></i><b>{left > 0 ? `${left}s` : 'Hết giờ'}</b></span>
}

export function Stories() {
  const { day, cursor, results, setCursor, setPhase } = useGame()
  const data = issue(day)
  // Danh sách tin của lượt này: lượt đầu cả năm tin, sau đó chỉ những tin phải viết lại.
  const failed = useMemo(() => data.stories.filter((s) => results.some((r) => r.id === s.id && !r.solved)), [data, results])
  const [round, setRound] = useState(0)
  const [redo, setRedo] = useState<Story[]>([])
  const list = round === 0 ? data.stories : redo
  const at = round === 0 ? cursor : cursor - 100
  const story = list[at]

  const after = () => {
    if (at + 1 < list.length) return setCursor(cursor + 1)
    travel(() => setCursor(round === 0 ? data.stories.length : cursor + 1))
  }
  const solved = data.stories.length - failed.length

  useEffect(() => { if (!story && solved >= passMark(data.stories.length)) { setCursor(0); setPhase('headline') } }, [story, solved])

  if (!story) {
    if (solved >= passMark(data.stories.length)) return null
    return (
      <div className="screen narrow">
        <Folio title={`Số ${day}`} onBack={() => travel(() => setPhase('desk'), 'back')} />
        <div className="sheet pad center-text">
          <h2>Còn {failed.length} tin chưa đạt</h2>
          <p>Cần đúng {passMark(data.stories.length)} trên {data.stories.length} tin để lên trang. Viết lại mấy tin sai là được, phần đúng vẫn giữ nguyên.</p>
          <ul className="redo">{failed.map((s) => <li key={s.id}>{s.slug}: <span lang={course.tag}>{filled(s.copy, s.blanks.map(() => '…'))}</span></li>)}</ul>
        </div>
        <footer className="actions"><Button kind="red" onClick={() => { fx('paper'); travel(() => { setRedo(failed); setRound(round + 1); setCursor(100) }) }}>Viết lại</Button></footer>
      </div>
    )
  }
  return (
    <div className="screen screen-story">
      <Folio title={round === 0 ? `Tin ${at + 1}` : 'Viết lại'} step={{ at, of: list.length }} onBack={() => travel(() => setPhase('desk'), 'back')} />
      <StoryDesk key={`${round}-${story.id}`} story={story} day={day} first={at === 0} onDone={after} />
    </div>
  )
}

