import { type ButtonHTMLAttributes, type ReactNode, useEffect, useState } from 'react'
import { course, lexicon, units } from '../content/course'
import { key } from '../engine/audio'
import { useGame } from '../engine/store'
import { keyOf } from '../engine/units'
import { calm } from '../motion/core'
import { gainInFlight } from '../motion/props'

export function Button({ kind = 'plain', className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'plain' | 'red' | 'quiet' }) {
  return <button type="button" className={`btn btn-${kind} ${className}`} {...rest} />
}

const PATHS = {
  back: 'M15 5 8 12l7 7', close: 'M6 6l12 12M18 6 6 18', play: 'M8 5v14l11-7z', pause: 'M8 5v14M16 5v14', slow: 'M4 12a8 8 0 1 0 3-6.200M4 4v4h4M12 8v4l3 2',
  readers: 'M4 19V6h11v13H4zM15 10h5v7a2 2 0 0 1-2 2h-3M7 9h5M7 12h5M7 15h3', star: 'M12 3.500l2.600 5.600 6.100.7-4.500 4.200 1.200 6L12 17l-5.400 3 1.200-6-4.500-4.200 6.100-.7z',
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21M8.500 21h7', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.800v4.400M9 14.800v4.400',
  book: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6', pin: 'M9 3h6l-1 6 3 3v2H7v-2l3-3zM12 14v7', mail: 'M3 6h18v12H3zM3 7l9 7 9-7', stop: 'M7 7h10v10H7z', check: 'M5 12.500 10 17.500 19.500 7',
} as const
export type IconName = keyof typeof PATHS
export function Icon({ name, size = 22, fill }: { name: IconName; size?: number; fill?: boolean }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.900" strokeLinecap="square" strokeLinejoin="miter"><path d={PATHS[name]} /></svg>
}

export function Stars({ n }: { n: number }) {
  return <span className="stars" role="img" aria-label={`${n} trên 3 sao`}>{[1, 2, 3].map((i) => <span key={i} className={i <= n ? 'on' : ''}><Icon name="star" size={34} fill={i <= n} /></span>)}</span>
}

/** Bộ đếm như đồng hồ công tơ: từng chữ số lăn tới giá trị mới. */
export function Readers() {
  const target = useGame((s) => s.readers)
  const [shown, setShown] = useState(target)
  useEffect(() => {
    let live = true
    const arrive = gainInFlight()
    if (arrive) void arrive.then(() => { if (live) setShown(target) })
    else setShown(target)
    return () => { live = false }
  }, [target])
  const text = shown.toLocaleString('vi-VN')
  return (
    <span className="readers" title="Độc giả"><Icon name="readers" size={18} />
      {/* Đánh số từ hàng đơn vị, để thêm một chữ số thì các chữ số cũ vẫn lăn tiếp. */}
      <b aria-hidden="true">{[...text].map((c, i) => c >= '0' && c <= '9' ? <span key={text.length - i} className="digit"><i style={{ transform: `translateY(${-Number(c) * 10}%)`, transitionDelay: `${(text.length - 1 - i) * 45}ms` }}>{'0123456789'.split('').map((d) => <u key={d}>{d}</u>)}</i></span> : <span key={text.length - i}>{c}</span>)}</b>
      <span className="sr">{target.toLocaleString('vi-VN')} độc giả</span></span>
  )
}

/** Thanh trên cùng, dàn như dòng đầu trang của một tờ báo. */
export function Folio({ title, onBack, children, step }: { title: string; onBack?: () => void; children?: ReactNode; step?: { at: number; of: number } }) {
  return (
    <header className="folio">
      {onBack ? <button type="button" className="icon-btn" onClick={onBack} aria-label="Về bàn làm việc"><Icon name="back" /></button> : <span className="folio-gap" />}
      <div className="folio-mid">
        <span className="folio-title">{title}</span>
        {step && <span className="pips" role="img" aria-label={`Phần ${step.at + 1} trên ${step.of}`}>{Array.from({ length: step.of }, (_, i) => <i key={i} className={i < step.at ? 'done' : i === step.at ? 'now' : ''} />)}</span>}
      </div>
      <div className="folio-end">{children ?? <Readers />}</div>
    </header>
  )
}

/** Chữ đánh máy. Trong các mẩu giấy nặc danh có một chữ luôn nhô cao: đó là manh mối. */
export function Typed({ text, raised, live, hidden, onDone }: { text: string; raised?: boolean; live?: boolean; hidden?: boolean; onDone?: () => void }) {
  const [n, setN] = useState(hidden || (live && !calm()) ? 0 : text.length)
  const han = course.lang === 'zh'
  useEffect(() => {
    if (hidden) return
    if (n >= text.length) { if (live) onDone?.(); return }
    const id = setTimeout(() => { if (text[n] !== ' ') key(); setN(n + 1) }, text[n] === ' ' ? 60 : (han ? 120 : 48) + ((n * 37) % 40))
    return () => clearTimeout(id)
  }, [n, text, live])
  let at = 0
  // Mỗi từ là một khối, vì chữ nhô cao tách dòng được ngay giữa từ.
  return (
    <span className="typed">{units(text).map((u, k) => {
      const start = at, body = u.trimEnd(), say = keyOf(u)
      at += u.length
      return <span key={k}><span className="typed-word" data-say={lexicon.has(say) ? say : undefined}>{[...body].map((c, i) => <span key={i} className={raised && c === course.paper.raised ? 'e' : undefined} style={start + i >= n ? { visibility: 'hidden' } : undefined}>{c}</span>)}</span>{u.slice(body.length)}</span>
    })}</span>
  )
}

/** Mép giấy cắt tay: mỗi mẩu một khác nhưng luôn giống nhau giữa các lần vẽ. */
export function cutEdge(seed: string): string {
  let h = 7
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const r = () => { h = (h * 1103515245 + 12345) >>> 0; return (h >>> 16) / 65535 }
  const a = r() * 3, b = r() * 3, c = r() * 3, d = r() * 3
  return `polygon(0 ${a}px, 34% ${r() * 1.5}px, 100% ${b}px, calc(100% - ${r() * 1.5}px) 60%, 100% calc(100% - ${c}px), 58% calc(100% - ${r() * 1.5}px), 0 calc(100% - ${d}px))`
}
