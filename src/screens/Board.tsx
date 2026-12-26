import { useLayoutEffect, useRef, useState } from 'react'
import { course } from '../content/course'
import type { Clue } from '../content/types'
import { useGame } from '../engine/store'
import { fx } from '../engine/audio'
import { calm, gsap, useEnter } from '../motion/core'
import { Typed, cutEdge } from '../ui/bits'
import { Ink } from '../ui/Ink'
import { Panel } from '../ui/Panel'
import { T } from '../ui/Say'

type Item = { key: string; day: number; clue?: Clue; anon?: { text: string; vi: string }; fresh: boolean }

/** `through`: số báo mới nhất đã in xong. `live`: đang ghim manh mối vừa tìm được. */
export function Pins({ through, live, onTyped }: { through: number; live?: boolean; onTyped?: () => void }) {
  const leads = useGame((s) => s.leads)
  const wrap = useRef<HTMLDivElement>(null)
  const [path, setPath] = useState<{ d: string[]; w: number; h: number }>({ d: [], w: 0, h: 0 })
  const [landed, setLanded] = useState(() => !live || calm())
  // Bản dịch chỉ hiện sau khi máy chữ gõ xong, không thì nó kể trước câu đang được gõ.
  const [read, setRead] = useState(() => !live || calm())
  const items: Item[] = course.issues.filter((i) => i.day <= through).flatMap((i) => {
    const fresh = !!live && i.day === through
    const lead = i.leads.find((l) => l.id === leads[i.day])
    return [
      { key: i.fixedClue.id, day: i.day, clue: i.fixedClue, fresh },
      ...(lead ? [{ key: lead.clue.id, day: i.day, clue: lead.clue, fresh }] : []),
      { key: `anon${i.day}`, day: i.day, anon: i.cliffhanger, fresh },
    ]
  })
  const shown = live ? items.filter((i) => i.fresh) : items
  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return
    const measure = () => {
      // Đo theo vị trí dàn trang chứ không theo hình đang chuyển động, để len luôn trúng đinh.
      const pts = [...el.querySelectorAll<HTMLElement>('.pinned')].map((c) => [c.offsetLeft + c.offsetWidth / 2, c.offsetTop] as const)
      // Sợi len hơi chùng giữa hai đinh ghim.
      const d = pts.slice(1).map(([x, y], i) => { const [a, b] = pts[i]!; return `M${a} ${b}Q${(a + x) / 2} ${(b + y) / 2 + Math.min(26, Math.hypot(x - a, y - b) * 0.1)} ${x} ${y}` })
      setPath({ d, w: el.offsetWidth, h: el.offsetHeight })
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [shown.length])
  // Giấy bay tới, đinh ghim đóng xuống, tờ giấy đung đưa quanh đinh, rồi sợi len mới kéo sang tờ kế tiếp.
  useEnter(wrap, (tl, el) => {
    if (path.w === 0) return
    const gap = live ? 0.62 : Math.min(0.12, 1.2 / shown.length), yarn = [...el.querySelectorAll<SVGPathElement>('.yarn g')]
    el.querySelectorAll('.pinned').forEach((c, i) => {
      const at = (live ? 0.3 : 0.18) + i * gap, side = i % 2 ? 1 : -1
      tl.fromTo(c, { x: () => { const r = c.getBoundingClientRect(); return side > 0 ? innerWidth - r.left + 90 : -r.right - 90 }, y: 160, rotation: side * 24 }, { x: 0, y: 0, rotation: side * 5, transformOrigin: '50% 0%', duration: live ? 0.42 : 0.36 }, at)
        .fromTo(c.querySelector('.tack'), { y: -70, scale: 2.4 }, { y: 0, scale: 1, duration: 0.14, ease: 'slam' }, at + 0.34)
        .fromTo(c.querySelector('.tack'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.001 }, at + 0.34)
        .to(c, { rotation: 0, duration: 1.3, ease: 'elastic.out(1,.22)', clearProps: 'transform' }, at + 0.48)
      if (live) tl.add(() => fx('place'), at + 0.48)
      if (yarn[i - 1]) tl.fromTo(yarn[i - 1]!.children, { drawSVG: '0%' }, { drawSVG: '100%', duration: live ? 0.4 : 0.3, ease: 'power2.inOut' }, at + 0.42)
      if (live && i === shown.length - 1) tl.add(() => setLanded(true), at + 0.6)
    })
  }, [path.w > 0])
  /** Chạm vào một tờ thì nó đung đưa quanh cái đinh. */
  const swing = (el: HTMLElement) => { if (!calm() && !gsap.isTweening(el)) gsap.fromTo(el, { rotation: 0, transformOrigin: '50% 0%' }, { rotation: 4.5, duration: 1.4, ease: 'sway', clearProps: 'transform' }) }
  if (shown.length === 0) return <p className="empty">Chưa có manh mối nào. In xong số báo đầu tiên, bạn sẽ có thứ để ghim lên đây.</p>
  return (
    <div className={`pins ${live ? 'pins-live' : ''} ${path.w === 0 ? 'unmeasured' : ''}`} ref={wrap}>
      {shown.map((it, n) => (
        <article key={it.key} className={`pinned ${it.anon ? 'pinned-anon' : ''} tilt-${(n * 7 + it.day) % 5}`} onPointerEnter={(e) => swing(e.currentTarget)}>
          <i className="tack" aria-hidden="true" />
          {it.anon
            ? <div className="scrap" style={{ clipPath: cutEdge(it.key) }} lang={course.tag}>{live ? <Typed key={String(landed)} text={it.anon.text} raised live={landed} hidden={!landed} onDone={() => { setRead(true); onTyped?.() }} /> : <Typed text={it.anon.text} raised />}<small lang="vi" className={!live ? undefined : read ? 'read' : 'unread'}>{it.anon.vi}</small></div>
            : <div className={`clue clue-${it.clue!.kind}`}>
              {it.clue!.photo && <Ink src={it.clue!.photo} alt={it.clue!.title} className="clue-photo" pitch={2.6} />}
              <b>{it.clue!.title}</b><p lang={course.tag}><T text={it.clue!.body} /></p><small>{it.clue!.vi}</small>
            </div>}
        </article>
      ))}
      <svg className="yarn" width={path.w} height={path.h} aria-hidden="true">{path.d.map((d, i) => <g key={i}><path d={d} className="yarn-shadow" /><path d={d} /></g>)}</svg>
    </div>
  )
}

export function Board({ onClose }: { onClose: () => void }) {
  const day = useGame((s) => s.day)
  return <Panel title="Bảng manh mối" onClose={onClose} className="panel-board"><Pins through={day - 1} /></Panel>
}
