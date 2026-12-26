import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { course, lexicon, sayOf, units } from '../content/course'
import { WORD, nowPlaying, speak } from '../engine/audio'
import { useGame } from '../engine/store'
import { beats, clipOf, keyOf, syllables } from '../engine/units'
import { calm, clamp, gsap } from '../motion/core'
import { Icon } from './bits'

/** Một từ trong câu. Có trong từ điển thì chạm vào sẽ nghe được cách đọc; dấu câu và khoảng trắng để ngoài. */
export function Unit({ text }: { text: string }) {
  const [, open, core, end] = text.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/su)!
  if (!core || !lexicon.has(keyOf(text))) return text
  return <>{open}<span className="wd" data-say={keyOf(text)}>{core}</span>{end}</>
}
/** Câu thuộc thứ tiếng đang học, từ nào cũng chạm được. */
export function T({ text }: { text: string }) {
  return units(text).map((u, i) => <Fragment key={i}><Unit text={u} /></Fragment>)
}

interface Shown { n: number; text: string; vi: string; at: HTMLElement; quiet: boolean }
const HOLD_MS = 380

/** Đường đi của từng thanh trên khuông năm bậc, vẽ trong ô 30 x 24. */
const TONES = ['M12 13h5', 'M3 5h24', 'M3 17C12 15 20 10 27 4', 'M3 11C9 22 15 22 19 16L27 7', 'M4 3 26 21']

/**
 * Phiếu cách đọc. Trong câu thì chạm vào từ; trên thẻ và nút thì nhấn giữ, vì chạm đã có việc khác.
 * Nằm ở lớp trên cùng của trình duyệt nên hiện được cả trên sổ từ và bảng manh mối.
 */
export function Pronounce() {
  const [shown, setShown] = useState<Shown | null>(null)
  const n = useRef(0)
  useEffect(() => {
    let timer = 0, from = { x: 0, y: 0 }, held = false
    const show = (at: HTMLElement) => {
      const key = at.dataset.say!, vi = at.dataset.vi
      setShown({ n: ++n.current, text: vi === undefined ? at.textContent! : key, vi: vi ?? lexicon.get(key)?.vi ?? '', at, quiet: !!nowPlaying() || useGame.getState().settings.readCalls })
    }
    const wordAt = (e: Event) => (e.target instanceof Element ? e.target.closest<HTMLElement>('[data-say]') : null)
    /** Chữ nằm trên nút còn bấm được thì chạm là bấm nút, phải nhấn giữ mới xem cách đọc. */
    const onButton = (el: Element) => !!el.closest('button:not([aria-disabled=true])')
    const down = (e: PointerEvent) => {
      const el = wordAt(e)
      held = false
      clearTimeout(timer)
      if (!el || e.button !== 0 || !onButton(el)) return
      from = { x: e.clientX, y: e.clientY }
      timer = window.setTimeout(() => { held = true; navigator.vibrate?.(12); show(el) }, HOLD_MS)
    }
    const move = (e: PointerEvent) => { if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 7) clearTimeout(timer) }
    const up = () => clearTimeout(timer)
    const click = (e: MouseEvent) => {
      // Cú bấm sinh ra khi nhấc tay sau lúc nhấn giữ không phải là bấm nút.
      if (held) { held = false; e.preventDefault(); e.stopPropagation(); return }
      if (e.target instanceof Element && e.target.closest('.pron')) return
      const el = wordAt(e)
      if (el && !onButton(el)) show(el); else setShown(null)
    }
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') setShown(null) }
    const away = () => setShown(null)
    const o = { capture: true }
    addEventListener('pointerdown', down, o); addEventListener('pointermove', move, o); addEventListener('pointerup', up, o); addEventListener('pointercancel', up, o)
    addEventListener('click', click, o); addEventListener('keydown', escape, o); addEventListener('scroll', away, o); addEventListener('resize', away)
    return () => {
      clearTimeout(timer)
      removeEventListener('pointerdown', down, o); removeEventListener('pointermove', move, o); removeEventListener('pointerup', up, o); removeEventListener('pointercancel', up, o)
      removeEventListener('click', click, o); removeEventListener('keydown', escape, o); removeEventListener('scroll', away, o); removeEventListener('resize', away)
    }
  }, [])
  return shown && createPortal(<Slip key={shown.n} {...shown} />, shown.at.closest('dialog') ?? document.body)
}

function Slip(s: Shown) {
  const ref = useRef<HTMLDivElement>(null)
  const id = WORD + clipOf(keyOf(s.text))
  useLayoutEffect(() => {
    const el = ref.current!
    if (el.showPopover) el.showPopover()
    s.at.classList.add('wd-on')
    const a = s.at.getClientRects()[0] ?? s.at.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, mid = a.left + a.width / 2
    const above = a.top - h - 12 > 8, left = clamp(mid - w / 2, 8, Math.max(8, innerWidth - w - 8)), tail = clamp(mid - left, 18, w - 18)
    Object.assign(el.style, { left: `${left}px`, top: `${above ? a.top - h - 12 : a.bottom + 12}px`, transformOrigin: `${tail}px ${above ? '100%' : '0%'}` })
    el.style.setProperty('--tail', `${tail}px`)
    el.classList.toggle('pron-under', !above)
    const pop = calm() ? null : gsap.fromTo(el, { scale: 0.55, rotation: above ? -7 : 7, y: above ? 14 : -14 }, { scale: 1, rotation: 0, y: 0, duration: 0.42, ease: 'back.out(1.7)' })
    if (!s.quiet) void speak([id])
    return () => { pop?.kill(); s.at.classList.remove('wd-on') }
  }, [])
  const say = sayOf(s.text)
  return (
    <div ref={ref} className="pron" popover="manual" role="status">
      <div className="pron-top">
        {course.lang === 'zh' ? <Han id={id} text={s.text} say={say} /> : <Latin id={id} text={s.text} say={say} />}
        <div className="pron-ctl">
          <button type="button" className="icon-btn" onClick={() => speak([id])} aria-label="Nghe lại"><Icon name="play" fill /></button>
          <button type="button" className="icon-btn" onClick={() => speak([id], { rate: 0.6 })} aria-label="Nghe chậm"><Icon name="slow" /></button>
        </div>
      </div>
      {s.vi && <p className="pron-vi">{s.vi}</p>}
    </div>
  )
}

/** Từng âm tiết sáng lên, hoặc từng thanh được vẽ ra, đúng lúc tiếng đọc đi qua nó. */
function useSweep(id: string, n: number, paint: (el: Element, i: number, k: number) => void) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const cells = [...(ref.current?.querySelectorAll('[data-beat]') ?? [])]
    let was = -1
    const tick = () => {
      const p = nowPlaying(), at = p?.id === id && p.length < Infinity ? clamp((p.time / p.length) * 1.12, 0, 1) : 1
      if (at === was) return
      was = at
      cells.forEach((c, i) => paint(c, i, clamp(at * n - i, 0, 1)))
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [id, n])
  return ref
}

function Latin({ id, text, say }: { id: string; text: string; say: string }) {
  const b = say.split(' ').map(beats), n = b.flat().length
  const ref = useSweep(id, n, (el, _, k) => el.classList.toggle('on', k > 0.15))
  return (
    <div className="pron-word" ref={ref as React.RefObject<HTMLDivElement>}>
      <b lang={course.tag}>{text}</b><span className="ipa">/{say}/</span>
      {n > 1 && <span className="beats" role="img" aria-label="Nhịp: chấm to là âm tiết nhấn">{b.map((w, i) => <span key={i}>{w.map((v, j) => <i key={j} data-beat className={`beat-${v}`} />)}</span>)}</span>}
    </div>
  )
}

function Han({ id, text, say }: { id: string; text: string; say: string }) {
  const s = syllables(say), chars = [...text.replace(/[^\p{Script=Han}\p{N}]/gu, '')]
  // Chữ 儿 cuối từ không thành âm tiết riêng mà uốn lưỡi âm trước.
  const cells = chars.length > s.length ? chars.reduce<string[]>((out, c) => { if (c === '儿' && out.length) out[out.length - 1] += c; else out.push(c); return out }, []) : chars
  const paired = cells.length === s.length
  const ref = useSweep(id, s.length, (el, _, k) => { (el as SVGPathElement).style.strokeDashoffset = String(1 - k) })
  return (
    <div className="pron-word pron-han" ref={ref as React.RefObject<HTMLDivElement>}>
      {!paired && <b lang={course.tag}>{text}</b>}
      <div className="tones">{s.map((x, i) => (
        <span key={i}><svg viewBox="0 0 30 24" aria-hidden="true"><path d={TONES[x.tone]} className="ghost" /><path d={TONES[x.tone]} pathLength="1" data-beat /></svg><i>{x.text}</i>{paired && <b lang={course.tag}>{cells[i]}</b>}</span>
      ))}</div>
    </div>
  )
}
