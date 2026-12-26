import { type ReactNode, useEffect, useRef } from 'react'
import { fx } from '../engine/audio'
import { calm, gsap, useEnter } from '../motion/core'
import { Icon } from './bits'

export function Panel({ title, onClose, children, className = '' }: { title: string; onClose: () => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current; d?.showModal(); return () => d?.close() }, [])
  // Tập giấy được rút lên mặt bàn, đóng lại thì trượt xuống đúng đường đó.
  useEnter(ref, (tl, el) => {
    tl.from(el, { y: () => innerHeight, rotation: 2.5, duration: 0.55, clearProps: 'transform' })
      .from(el.querySelectorAll('.words li, .settings li, .danger'), { y: () => innerHeight * 0.5, duration: 0.6, stagger: 0.04 }, 0.08)
  })
  const closing = useRef(false)
  const close = () => {
    if (closing.current) return
    closing.current = true
    fx('paper')
    if (calm()) return onClose()
    ref.current!.classList.add('closing')
    gsap.to(ref.current, { y: innerHeight * 1.02, rotation: -2, duration: 0.3, ease: 'power2.in', onComplete: onClose })
  }
  return (
    <dialog ref={ref} className={`panel ${className}`} aria-label={title} onCancel={(e) => { e.preventDefault(); close() }} onClick={(e) => { if (e.target === e.currentTarget) close() }}>
      <div className="panel-in">
        <header><h2>{title}</h2><button type="button" className="icon-btn" onClick={close} aria-label="Đóng"><Icon name="close" /></button></header>
        <div className="panel-body">{children}</div>
      </div>
    </dialog>
  )
}
