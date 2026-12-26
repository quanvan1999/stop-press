import { type PointerEvent as RPointerEvent, type ReactNode, useLayoutEffect, useRef } from 'react'
import { course, sayOf } from '../content/course'
import { fx } from '../engine/audio'
import { syllables } from '../engine/units'
import { cutEdge } from './bits'
import { T } from './Say'
import { Carry, type Flight, type Paper, morph, paperState } from '../motion/carry'
import { calm, clamp } from '../motion/core'

/** Tách câu mẫu thành chữ và chỗ trống. */
export function fill(copy: string, slot: (i: number) => ReactNode): ReactNode[] {
  // Dấu câu đứng ngay sau chỗ trống được buộc vào chỗ trống, để không bao giờ rơi xuống đầu dòng sau.
  return copy.split(/(\{\d\}[，。、；：！？”）.,;:!?]*)/).map((part, k) => {
    const m = part.match(/^\{(\d)\}(.*)$/)
    return m ? <span key={k} className="tight">{slot(Number(m[1]))}{m[2]}</span> : part && <T key={k} text={part} />
  })
}
export const filled = (copy: string, answers: string[]) => copy.replace(/\{(\d)\}/g, (_, n: string) => answers[Number(n)] ?? '')

/** Cột đỡ vô hình: chỗ trống luôn rộng bằng thẻ dài nhất, để dán thẻ vào thì câu không xô dòng. */
export const Sizer = ({ texts }: { texts: string[] }) => <span className="sizer" aria-hidden="true">{texts.map((t) => <i key={t}>{t}</i>)}</span>

const flights = new Map<string, Flight>()
/**
 * Ghi lại chỗ đứng và đà bay trước khi thẻ đổi chỗ. Thẻ mới gắn ở chỗ kia sẽ bay tiếp từ đây, và chỉ kêu “cạch” khi chạm giấy.
 * `then` chạy đúng lúc chạm giấy. `nth` là thứ tự trong nhóm thẻ cùng bay: đi sau một nhịp và vòng theo một đường khác.
 */
export function remember(id: string, el: Element, sound: 'place' | 'lift' | null = 'place', { then, nth = 0 }: { then?: () => void; nth?: number } = {}) {
  const land = () => { if (sound) fx(sound); then?.() }
  if (calm()) return land()
  const c = carries.get(el)
  const f: Flight = c ? c.flight(land, c.moving ? 0 : -520) : { ...centre(el), vx: 0, vy: -420, turn: 0, lift: 0.5, land }
  if (nth > 0) { f.wait = nth * 0.055; f.vx += (nth % 2 ? 1 : -1) * (160 + nth * 90); f.vy -= nth * 130 }
  flights.set(id, f)
}
const centre = (el: Element) => { const r = el.getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 } }
const carries = new WeakMap<Element, Carry>()

/** Mẩu chữ cắt từ báo. Dùng cho cả thẻ trong khay lẫn thẻ đã dán vào bản tin. Có `gloss` thì ghi thêm cách đọc và nghĩa; `vi` là nghĩa cho phiếu cách đọc. */
export function Clipping({ id, text, gloss, vi, className = '', onTap, onDrop, disabled, label }: {
  id: string; text: string; gloss?: string; vi?: string; className?: string; disabled?: boolean; label?: string
  onTap: (el: HTMLElement) => void
  onDrop?: (slot: number, el: HTMLElement) => void
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const carry = useRef<Carry | null>(null)
  useLayoutEffect(() => {
    const el = ref.current!, c = new Carry(el), from = flights.get(id)
    carry.current = c
    carries.set(el, c)
    flights.delete(id)
    if (from && !calm()) c.arrive(from)
    return () => c.destroy()
  }, [id])
  // Nghĩa của từ hiện ra hay mất đi thì mẩu giấy mở ra hoặc gấp lại, không đổi khổ trong một khung hình.
  const last = useRef<Paper | undefined>(undefined)
  const open = gloss !== undefined
  useLayoutEffect(() => {
    const el = ref.current!, before = last.current
    last.current = paperState(el)
    if (before && !calm() && !el.classList.contains('flying')) morph(el, before)
  }, [open])

  const drag = useRef<{ x: number; y: number; moved: boolean; over: Element | null } | null>(null)
  /** Trình duyệt có thể tự bắn một cú click ngay sau khi thả tay; cú đó không phải là chạm. */
  const draggedAt = useRef(-Infinity)
  const clearOver = () => { drag.current?.over?.classList.remove('over'); if (drag.current) drag.current.over = null }
  const down = (e: RPointerEvent<HTMLButtonElement>) => {
    if (disabled || e.button !== 0) return
    if (!calm()) carry.current?.press()
    if (!onDrop) return
    drag.current = { x: e.clientX, y: e.clientY, moved: false, over: null }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: RPointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (!d) {
      if (e.pointerType !== 'mouse' || disabled || calm()) return
      const r = e.currentTarget.getBoundingClientRect()
      return carry.current?.hover(clamp((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5), clamp((e.clientY - r.top) / r.height - 0.5, -0.5, 0.5))
    }
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 7) return
    if (!d.moved) { d.moved = true; fx('lift'); e.currentTarget.classList.add('dragging') }
    if (calm()) e.currentTarget.style.transform = `translate(${dx}px, ${dy}px)`
    else carry.current?.hold(dx, dy)
    const hit = document.elementsFromPoint(e.clientX, e.clientY).map((n) => n.closest('[data-slot]')).find(Boolean) ?? null
    if (hit !== d.over) { clearOver(); if (hit) { hit.classList.add('over'); fx('tick', 1.3) } d.over = hit }
  }
  const up = (e: RPointerEvent<HTMLButtonElement>) => {
    const d = drag.current, el = e.currentTarget
    if (!d) { if (!disabled) carry.current?.leave(); return }
    const over = d.over
    clearOver()
    drag.current = null
    if (!d.moved) { carry.current?.leave(); return }
    draggedAt.current = e.timeStamp
    el.classList.remove('dragging')
    if (over && onDrop) onDrop(Number(over.getAttribute('data-slot')), el)
    if (calm()) el.style.transform = ''
    else carry.current?.drop()
  }
  return (
    <button ref={ref} type="button" className={`clip ${className}`} data-say={text} data-vi={vi ?? gloss ?? ''} aria-disabled={disabled} aria-label={label} onClick={(e) => { if (!disabled && e.timeStamp - draggedAt.current > 80) onTap(e.currentTarget) }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => { if (!drag.current) carry.current?.leave() }}>
      <span className="clip-paper" style={{ clipPath: cutEdge(text) }}><span lang={course.tag}>{text}</span>{gloss !== undefined && <><small className="ipa">{sayOf(text)}</small><small>{gloss}</small></>}</span>
    </button>
  )
}

/** Chỗ trống phải tự gõ. Bộ gõ tiếng Trung dùng phím Enter để chọn chữ, nên lúc đang ghép chữ thì Enter chưa phải là gửi. */
export function Gap({ answer, hint, value, onChange, onEnter, locked, bad, shown = answer, label = 'Điền từ', autoFocus }: {
  answer: string; hint: string; value: string; onChange: (v: string, el: HTMLInputElement) => void; onEnter?: () => void; locked: boolean; bad?: boolean; shown?: string; label?: string; autoFocus?: boolean
}) {
  const width = (course.lang === 'zh' ? hint.length : answer.length) + 1.5
  return (
    <span className={`slot slot-type ${locked ? 'locked' : ''} ${bad ? 'bad' : ''}`}>
      {locked ? <b><T text={course.lang === 'zh' ? answer : shown} /></b> : <input lang={course.tag} autoFocus={autoFocus} value={value} placeholder={hint} style={{ width: `${width}ch` }} aria-label={`${label}, gợi ý ${hint}`} autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false}
        onChange={(e) => onChange(e.target.value, e.target)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) onEnter?.() }} />}
    </span>
  )
}

/** Gợi ý thêm sau hai lần sai: viết sẵn nửa đầu của đáp án. */
export function halfHint(answer: string): string {
  if (course.lang !== 'zh') return answer.slice(0, Math.ceil(answer.length / 2)) + '_'.repeat(Math.floor(answer.length / 2))
  const s = syllables(sayOf(answer)), known = Math.ceil(s.length / 2)
  return s.map(({ text }, i) => (i < known ? text : text[0] + '_'.repeat(text.length - 1))).join(' ')
}
