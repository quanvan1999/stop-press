import { useMemo, useRef, useState } from 'react'
import { course, issue } from '../content/course'
import { fx, speak } from '../engine/audio'
import { useGame } from '../engine/store'
import { Button, Folio, Icon } from '../ui/bits'
import { Duo, Standing } from '../ui/Duo'
import { calm, gsap, useEnter } from '../motion/core'
import { type Beat, Fold, Stamped, gain, shake, spill, useIdle, useReflow, whisk } from '../motion/props'
import { travel } from '../motion/wipe'
import { Clipping, remember } from '../ui/Copy'
import { T } from '../ui/Say'

/** Xáo cố định theo ngày và không bao giờ trùng thứ tự đúng. */
function scramble(tokens: string[]): number[] {
  const order = tokens.map((_, i) => i)
  return [...order.filter((i) => i % 2 === 1).reverse(), ...order.filter((i) => i % 2 === 0)]
}

export function Headline() {
  const day = useGame((s) => s.day)
  const { addReaders, setPhase } = useGame.getState()
  const h = issue(day).headline
  const order = useMemo(() => scramble(h.tokens), [h])
  const [line, setLine] = useState<number[]>([])
  const [state, setState] = useState<'edit' | 'wrong' | 'right' | 'passing' | 'failing'>('edit')
  const [tries, setTries] = useState(0)
  const galley = useRef<HTMLDivElement>(null), stick = useRef<HTMLDivElement>(null), dock = useRef<HTMLDivElement>(null)
  // Chữ chì nặng: rơi xuống khay lộp bộp, nảy đúng một cái.
  useEnter(dock, (tl) => { tl.from('.tray .clip', { y: () => -innerHeight * 0.8, rotation: (i: number) => (i % 2 ? 9 : -11), duration: 0.62, ease: 'lead', stagger: 0.09, clearProps: 'transform', onStart: () => fx('lift') }, 0.45) })
  useIdle(dock, state === 'edit' || state === 'wrong')
  useReflow(stick, '.clip')

  const toggle = (i: number, el: HTMLElement) => {
    if (state === 'right' || stamping) return
    if (state === 'wrong') whisk(dock.current?.querySelector('.slip'))
    const back = line.includes(i)
    remember(`h${i}`, el, back ? null : 'place'); setState('edit')
    if (back) { fx('lift'); setLine(line.filter((x) => x !== i)) } else setLine([...line, i])
  }
  const stamping = state === 'passing' || state === 'failing'
  const full = line.length === h.tokens.length
  const check = () => {
    if (stamping || state === 'right') return
    if (full) return setState(kept() === line.length ? 'passing' : 'failing')
    // Còn thiếu chữ: các mảnh trong khay nhún lên để gọi.
    fx('tick'); dock.current?.querySelectorAll('.tray button.clip').forEach((c) => c.dispatchEvent(new CustomEvent('stir')))
  }
  /** Bao nhiêu mảnh đầu đã đúng chỗ. */
  const kept = () => {
    const orders = [h.tokens.map((_, i) => i), ...(h.alsoRight ?? [])]
    return Math.max(...orders.map((o) => { const bad = line.findIndex((t, i) => t !== o[i]); return bad < 0 ? line.length : bad }))
  }
  const beatsFor = (): Beat[] => {
    if (!stamping) return []
    const good = kept(), n = tries === 0 ? 60 : 30
    if (good === line.length) return [
      [0, () => { void speak([h.audio]); proof() }],
      [0.3, () => { gain(n, galley.current?.querySelector('.mark')); addReaders(n) }],
      [0.22, () => { spill(dock.current?.querySelectorAll('.stamp-btn') ?? []); setState('right') }],
    ]
    return [[0.46, () => {
      setTries(tries + 1); fx('hangup'); shake(galley.current)
      // Mảnh sai tự nhảy khỏi khuôn, lần lượt bay về khay, mỗi mảnh một đường.
      const pieces = stick.current!.querySelectorAll('.clip')
      line.slice(good).forEach((t, k) => remember(`h${t}`, pieces[good + k]!, k ? null : 'lift', { nth: k }))
      // Giữ lại phần đầu đã đúng, chỉ gỡ từ chỗ sai trở đi.
      setLine(line.slice(0, good)); setState('wrong')
    }]]
  }
  /** Lấy bản in thử: trục mực lăn qua hàng chữ, chữ chì trần thành chữ đã in. */
  const proof = () => {
    if (calm()) return
    const el = stick.current!
    gsap.timeline({ delay: 0.5 }).add(() => fx('paper')).fromTo(el, { '--roll': '0%' }, { '--roll': '100%', duration: 0.75, ease: 'power2.inOut', immediateRender: false }).fromTo(el.querySelectorAll('.clip-paper'), { color: '#9b9484' }, { color: '#171614', duration: 0.12, stagger: { amount: 0.55 }, clearProps: 'color', immediateRender: false }, 0.12).set(el, { clearProps: '--roll' })
  }
  return (
    <div className="screen narrow duo screen-headline">
      <Folio title="Chốt tiêu đề" onBack={() => travel(() => setPhase('desk'), 'back')} />
      <Duo side={<Standing who="harriet" mood={state === 'right' ? 'up' : state === 'wrong' ? 'down' : 'neutral'} />}>
      <div className="galley sheet" ref={galley}>
        <p className="galley-vi">{h.vi}</p>
        <div className="galley-bed">
          {/* Cả tiêu đề xếp sẵn mà không vẽ ra: khuôn cao đủ từ đầu, thêm hay bớt chữ thì tờ giấy không co giãn. */}
          <div className="galley-line galley-ghost" lang={course.tag} aria-hidden="true">{h.tokens.map((t) => <span key={t} className="clip type"><span className="clip-paper"><span>{t}</span></span></span>)}</div>
          <div className={`galley-line ${state === 'passing' ? 'right' : state}`} lang={course.tag} ref={stick}>
            {line.map((i) => <Clipping key={i} id={`h${i}`} text={h.tokens[i]!} className="type" disabled={stamping || state === 'right'} onTap={(el) => toggle(i, el)} />)}
            {!full && <span className="caret" aria-hidden="true" />}
          </div>
        </div>
        {state === 'edit' && tries > 0 && <span className="mark-spot mark-black mark-ghost" aria-hidden="true"><span className="mark">Xếp lại</span></span>}
        {state !== 'edit' && <Stamped key={state === 'failing' || state === 'wrong' ? 'failing' : 'pass'} label={state === 'failing' || state === 'wrong' ? 'Xếp lại' : 'Chốt'} black={state === 'failing' || state === 'wrong'} faded={state === 'wrong'} sheet={galley} beats={beatsFor()} />}
      </div>
      <div className="dock" ref={dock}>
      <Fold className="feedback" aria-live="polite">
        {state === 'wrong' && <div className="slip slip-wrong"><b>Chưa đúng thứ tự</b><p>{line.length > 0 ? 'Phần đầu đúng rồi, xếp lại phần sau nhé.' : course.paper.openHint}</p></div>}
        {state === 'right' && (
          <div className="slip grammar"><b>{h.grammar.rule}</b>
            <p lang={course.tag}><T text={h.grammar.a} /></p><p lang={course.tag}><T text={h.grammar.b} /></p><small>{h.grammar.note}</small></div>
        )}
        {state === 'edit' && line.length === 0 && <p className="nudge">Chạm vào từng mảnh chữ theo đúng thứ tự.</p>}
      </Fold>
      <Fold>{state !== 'right' && <div className="tray tray-type" role="group" aria-label="Mảnh chữ">{order.map((i) => line.includes(i) ? <span key={i} className="clip-hole"><span className="clip type"><span className="clip-paper"><span>{h.tokens[i]}</span></span></span></span> : <Clipping key={i} id={`h${i}`} text={h.tokens[i]!} className="type" onTap={(el) => toggle(i, el)} />)}</div>}</Fold>
      <footer className="actions">
        {state === 'right'
          ? <><Button className="rise" onClick={() => speak([h.audio])}><Icon name="play" size={18} fill />Nghe lại</Button><Button kind="red" className="rise" onClick={() => { fx('paper'); travel(() => setPhase('air')) }}>{course.world.air.title}</Button></>
          : <button type="button" className="stamp-btn" aria-disabled={!full || stamping} onClick={check}><span>Chốt</span></button>}
      </footer>
      </div>
      </Duo>
    </div>
  )
}
