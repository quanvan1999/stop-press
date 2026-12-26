import { useEffect, useRef } from 'react'
import { course, units } from '../content/course'
import { nowPlaying } from '../engine/audio'
import { Unit } from '../ui/Say'
import { gsap } from './core'

let mic = 0
/** Độ to của micro đang thu, để đèn và micro nhúc nhích theo giọng người chơi. */
export const setMicLevel = (v: number) => { mic = v }

/** Tiếng to tới đâu ngay lúc này, 0 tới 1. `only`: chỉ tính khi đang đọc đúng câu bắt đầu bằng chuỗi này. */
export function loudness(only?: (id: string) => boolean): number {
  const p = nowPlaying()
  if (!p || (only && !only(p.id))) return only ? 0 : mic
  const e = course.voices[p.id]?.e
  if (!e) return 0
  const at = p.time / 0.05, i = Math.floor(at), a = parseInt(e[i] ?? '0', 16), b = parseInt(e[i + 1] ?? '0', 16)
  return (a + (b - a) * (at - i)) / 15
}

/** Lời thoại sáng lên từng từ đúng lúc được đọc. Chữ luôn nằm sẵn trong trang nên câu không bao giờ xô dòng. */
export function Spoken({ id, text }: { id: string; text: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current, w = course.voices[id]?.w
    if (!el || !w) return
    const words = [...el.children]
    let at = -2
    const tick = () => {
      const p = nowPlaying(), mine = p?.id === id
      let n = -1
      if (mine) while (n + 1 < w.length && w[n + 1]! / 100 <= p.time + 0.04) n++
      if (n === at) return
      at = n
      el.classList.toggle('speaking', mine)
      words.forEach((c, i) => { c.className = mine ? (i === n ? 'w w-now' : i < n ? 'w w-said' : 'w') : 'w' })
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [id, text])
  return <span ref={ref} className="spoken">{units(text).map((t, i) => <span key={i} className="w"><Unit text={t} /></span>)}</span>
}

/** Lời thoại chưa được đọc: hiện dạng sóng của đúng câu đó, tô dần theo tiếng. Nhìn được nhịp nói mà không lộ chữ. */
export function Wave({ id, seconds = 0.1 }: { id: string; seconds?: number }) {
  const ref = useRef<SVGSVGElement>(null)
  const e = course.voices[id]?.e ?? ''
  const step = Math.max(1, Math.round(seconds / 0.05)), bars: number[] = []
  for (let i = 0; i < e.length; i += step) bars.push(Math.max(...[...e.slice(i, i + step)].map((c) => parseInt(c, 16))) / 15)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const rects = [...el.children]
    let at = -1
    const tick = () => {
      const p = nowPlaying(), n = p?.id === id ? Math.ceil(p.time / (step * 0.05)) : 0
      if (n === at) return
      at = n
      rects.forEach((r, i) => r.setAttribute('class', i < n ? 'on' : ''))
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [id, step])
  return <svg ref={ref} className="wave" role="img" aria-label="Lời thoại đang ẩn" viewBox={`0 0 ${bars.length * 6} 20`} style={{ width: `${bars.length * 6}px` }}>{bars.map((b, i) => { const h = 2 + b * 17; return <rect key={i} x={i * 6} y={10 - h / 2} width="3.2" height={h} /> })}</svg>
}
