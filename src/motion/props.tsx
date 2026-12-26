import { type HTMLAttributes, type ReactNode, type RefObject, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { fx } from '../engine/audio'
import { Ink } from '../ui/Ink'
import { calm, gsap, useGSAP } from './core'
import { loudness } from './voice'

/** Mặt bàn hoặc tờ giấy bị nện: lún xuống ngay lập tức rồi nảy về. */
export function jolt(el: Element | null | undefined, power = 1) {
  if (!el || calm()) return
  gsap.fromTo(el, { y: 7 * power, rotation: 0.45 * power }, { y: 0, rotation: 0, duration: 0.55, ease: 'elastic.out(1.1,.32)', overwrite: true, clearProps: 'transform' })
}
/** Lắc đầu: sai rồi. */
export function shake(el: Element | null | undefined, px = 7) {
  if (!el || calm()) return
  gsap.fromTo(el, { x: 0 }, { x: px, duration: 0.42, ease: 'jolt', overwrite: true, clearProps: 'transform' })
}

const KEPT = ['font', 'letter-spacing', 'line-height', 'text-align', 'color', 'background', 'box-shadow', 'filter', 'clip-path', 'padding', 'min-height', 'height', 'width', 'display', 'gap', 'justify-items', 'align-content', 'align-items', 'place-items', 'border', 'border-radius']
/**
 * Bản sao đặt trên cùng, đúng chỗ bản thật đang nằm. Mảnh giấy bị gỡ khỏi bàn thì React xóa ngay trong một khung hình,
 * nên phần rơi, trượt hay bay đi là của bản sao. Kiểu dáng chép từ bản thật vì ra ngoài khay thì các luật CSS theo khay không còn áp dụng.
 */
function replica(el: Element | null | undefined): HTMLElement | null {
  if (!el || calm()) return null
  const r = el.getBoundingClientRect()
  if (r.width === 0 || r.bottom < 0 || r.top > innerHeight) return null
  const g = el.cloneNode(true) as HTMLElement
  const real = [el, ...el.querySelectorAll('*')], copy = [g, ...g.querySelectorAll<HTMLElement>('*')]
  real.forEach((n, i) => { const s = getComputedStyle(n); for (const k of KEPT) copy[i]!.style.setProperty(k, s.getPropertyValue(k)); copy[i]!.style.animation = copy[i]!.style.transition = 'none' })
  g.setAttribute('aria-hidden', 'true')
  g.inert = true
  g.classList.add('tossed')
  Object.assign(g.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, transform: 'none', translate: 'none' })
  document.body.append(g)
  return g
}
/** Bị búng khỏi bàn: bay vọt lên rồi rơi. */
export function toss(el: Element | null | undefined) {
  const g = replica(el)
  if (g) gsap.to(g, { duration: 1.1, rotation: 70, physics2D: { velocity: 420, angle: -70, gravity: 1900 }, ease: 'none', onComplete: () => g.remove() })
}
/** Cả nhóm trượt khỏi mép dưới, mỗi mảnh chậm hơn mảnh trước một chút và nghiêng một kiểu. */
export function spill(els: Iterable<Element>, delay = 0) {
  ;[...els].forEach((el, i) => {
    const g = replica(el)
    if (g) gsap.to(g, { y: innerHeight - el.getBoundingClientRect().top + 80, rotation: (i % 2 ? 1 : -1) * (9 + i * 3), duration: 0.34, delay: delay + i * 0.035, ease: 'power2.in', onComplete: () => g.remove() })
  })
}
/** Gạt một mảnh giấy sang bên. */
export function whisk(el: Element | null | undefined) {
  const g = replica(el)
  if (g) gsap.to(g, { x: -g.getBoundingClientRect().right - 40, rotation: -7, duration: 0.26, ease: 'power2.in', onComplete: () => g.remove() })
}
/** Hàm tính quãng rơi từ ngoài mép dưới màn hình, để không mảnh nào nằm chờ sẵn trong tầm mắt. */
export const below = (_: number, el: Element) => innerHeight - el.getBoundingClientRect().top + 40

/**
 * Ngăn kéo tự cao thấp theo thứ bên trong. Mọi thứ phía trên và phía dưới trượt theo chiều cao thay vì nhảy trong một khung hình.
 * Thứ mới vào được phép thò ra ngoài ngăn, nên nó trông như chui lên từ sau lớp giấy bên dưới.
 */
export function Fold({ children, className = '', ...rest }: { children: ReactNode; className?: string } & HTMLAttributes<HTMLDivElement>) {
  const box = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null), was = useRef<number | null>(null)
  useLayoutEffect(() => {
    const b = box.current!, h = inner.current!.offsetHeight, old = was.current
    was.current = h
    if (old === null || old === h || calm()) return
    const from = b.style.height ? b.offsetHeight : old
    gsap.fromTo(b, { height: from }, { height: h, duration: 0.3, ease: 'paper', overwrite: true, clearProps: 'height' })
  })
  return <div ref={box} className="fold" {...rest}><div ref={inner} className={className}>{children}</div></div>
}

/** Mực văng quanh dấu: mỗi con dấu một kiểu, nhưng vẽ lại thì vẫn y như cũ. */
function blobs(seed: string, n: number) {
  let h = 11
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const r = () => { h = (h * 1103515245 + 12345) >>> 0; return (h >>> 16) / 65535 }
  return Array.from({ length: n }, (_, i) => {
    const a = ((i + r() * 0.8) / n) * Math.PI * 2, far = 1.04 + r() ** 2 * 0.5, big = (1 - (far - 1) * 1.6) * (0.7 + r() * 1.7)
    return { x: Math.cos(a) * 50 * far, y: Math.sin(a) * 24 * far + Math.sign(Math.sin(a)) * 3, r: Math.max(0.45, big), a: (a * 180) / Math.PI, long: 1 + (far - 1) * 2.6 }
  })
}

/**
 * Con dấu gỗ nện xuống giấy. Nhấc lên cao thì to và bóng xa, chạm giấy thì khựng lại vài khung hình
 * cho mắt kịp thấy cú nện, rồi mới bật lên và để lại dấu mực.
 *
 * `beats` là những việc nối theo cú nện: [số giây sau khi chạm giấy, việc cần làm]. Điểm, lời nhận xét và nút bấm
 * đều chờ ở đây, nên không bao giờ có kết quả nào hiện ra trước con dấu. Chỉ đọc một lần lúc con dấu được giơ lên.
 */
export type Beat = [number, () => void]
export function Stamped({ label, black, faded, sheet, beats = [] }: { label: string; black?: boolean; faded?: boolean; sheet: RefObject<HTMLElement | null>; beats?: Beat[] }) {
  const spot = useRef<HTMLSpanElement>(null)
  const ink = useMemo(() => blobs(label, 15), [label])
  useGSAP(() => {
    const hit = () => { fx('stamp'); navigator.vibrate?.(35) }
    if (calm()) { hit(); beats.forEach(([, act]) => act()); return }
    const tl = gsap.timeline()
    tl.set('.mark, .splat', { autoAlpha: 0 })
      .fromTo('.stamp-block', { autoAlpha: 1, x: 110, y: -260, scale: 2.1, rotation: 19, '--h': 1 }, { x: 0, y: 0, scale: 1, rotation: 0, '--h': 0, duration: 0.2, ease: 'slam' })
      .add(() => { hit(); jolt(sheet.current); jolt(sheet.current?.parentElement?.querySelector('.dock'), 0.5) })
      .set('.mark, .splat', { autoAlpha: 1 })
      .fromTo('.splat ellipse', { scale: 0.2, x: (i: number) => -ink[i]!.x * 0.45, y: (i: number) => -ink[i]!.y * 0.45 }, { scale: 1, x: 0, y: 0, duration: 0.16, ease: 'power4.out', transformOrigin: '50% 50%' })
      .fromTo('.stamp-block', { scaleY: 0.96 }, { scaleY: 1, duration: 0.075, ease: 'none', immediateRender: false }, '<')
      .to('.stamp-block', { x: 170, y: -innerHeight * 0.75, scale: 2.2, rotation: 24, '--h': 1, duration: 0.36, ease: 'power1.in' }, 0.285)
      .set('.stamp-block', { autoAlpha: 0 })
      .fromTo('.mark', { scale: 1.02 }, { scale: 1, duration: 0.3, immediateRender: false }, 0.28)
    beats.forEach(([after, act]) => tl.add(act, 0.2 + after))
  }, { scope: spot })
  return (
    <span ref={spot} className={`mark-spot ${black ? 'mark-black' : ''} ${faded ? 'mark-ghost' : ''}`} aria-hidden="true">
      <svg className="splat" viewBox="-80 -45 160 90">{ink.map((b, i) => <g key={i} transform={`translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.a.toFixed(0)})`}><ellipse rx={(b.r * b.long).toFixed(2)} ry={b.r.toFixed(2)} /></g>)}</svg>
      <span className="mark">{label}</span>
      <Ink src="prop_stamp" alt="" className="stamp-block" fit="contain" pitch={2.4} />
    </span>
  )
}

/** Độc giả mới bay từ tờ tin về bộ đếm. Bộ đếm chờ tới nơi rồi mới nhảy số. */
let flying: Promise<void> | null = null
export const gainInFlight = () => flying
export function gain(n: number, from: Element | null | undefined) {
  const box = document.querySelector('.readers')
  if (calm() || !from || !box || n === 0) return
  const a = from.getBoundingClientRect(), b = box.getBoundingClientRect(), el = document.createElement('span')
  el.className = `gain ${n < 0 ? 'gain-loss' : ''}`
  el.setAttribute('aria-hidden', 'true')
  el.textContent = n > 0 ? `+${n}` : `−${-n}`
  document.body.append(el)
  if (n < 0) {
    // Mất độc giả thì con số văng khỏi bộ đếm, ra phía mép gần nhất để không rơi ngang qua câu đang sửa.
    gsap.set(el, { left: b.left + b.width / 2, top: b.bottom, xPercent: -50 })
    gsap.fromTo(el, { scale: 1.2 }, { duration: 1, scale: 1, rotation: 38, physics2D: { velocity: 260, angle: innerWidth - b.right < b.left ? -48 : -132, gravity: 900 }, ease: 'none', onComplete: () => el.remove() })
    return shake(box, 5)
  }
  // Con số bật ra từ chính con dấu, về phía trong màn hình, nên không che câu vừa viết.
  const x0 = Math.min(a.left + a.width / 2, innerWidth - 60), y0 = a.top + a.height / 2
  gsap.set(el, { left: x0, top: y0, xPercent: -50, yPercent: -50 })
  const dx = b.left + b.width / 2 - x0, dy = b.top + b.height / 2 - y0
  flying = new Promise((done) => {
    gsap.timeline({ onComplete: () => { el.remove(); flying = null; done(); gsap.fromTo(box, { scale: 1.28 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1,.4)', clearProps: 'transform' }) } })
      .fromTo(el, { scale: 0.5 }, { scale: 1.2, duration: 0.14, ease: 'back.out(2.4)' })
      .to(el, { x: dx, duration: 0.38, ease: 'power2.in' }, 0.23).to(el, { y: dy, duration: 0.38, ease: 'power1.inOut' }, 0.23).to(el, { scale: 0.72, rotation: 10, duration: 0.38, ease: 'power1.in' }, 0.23)
  })
}

/** Vụn giấy báo tung lên một lần, cho những lúc thật sự đáng mừng. */
export function scraps(from: Element | null, n = 26) {
  if (!from || calm()) return
  const r = from.getBoundingClientRect(), box = document.createElement('div')
  box.className = 'scraps'
  box.setAttribute('aria-hidden', 'true')
  document.body.append(box)
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i')
    s.className = i % 4 === 0 ? 'red' : i % 3 === 0 ? 'ink' : ''
    box.append(s)
    const w = 7 + Math.random() * 13
    gsap.set(s, { left: r.left + r.width * Math.random(), top: r.top + r.height * 0.3, width: w, height: w * (0.5 + Math.random() * 0.8), rotation: Math.random() * 360 })
    gsap.to(s, { duration: 2.6, ease: 'none', rotation: `+=${(Math.random() - 0.5) * 900}`, rotationX: Math.random() * 1000, physics2D: { velocity: 380 + Math.random() * 520, angle: -90 + (Math.random() - 0.5) * 80, gravity: 900, friction: 0.04 } })
  }
  gsap.delayedCall(2.6, () => box.remove())
}

/** Gạt hết giấy tờ khỏi bàn rồi mới bày việc tiếp theo. */
export function sweep(root: Element | null | undefined, then: () => void) {
  const work = root?.querySelector('.duo-work') ?? root
  if (!work || calm()) return then()
  if (work.classList.contains('leaving')) return
  work.classList.add('leaving')
  const seen = (k: Element) => { const r = k.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight }
  const kids = [...work.children].filter((k) => !k.matches('.folio, .duo-side') && seen(k))
  const papers = kids.filter((k) => !k.matches('.actions, .dock')), knobs = kids.filter((k) => k.matches('.actions, .dock'))
  const who = root?.querySelector('.duo-side')
  const tl = gsap.timeline({ onComplete: () => { work.classList.remove('leaving'); gsap.set([...kids, ...(who ? [who] : [])], { clearProps: 'transform' }); then() } })
  tl.to(papers, { x: (i: number) => (i % 2 ? 1 : -1) * innerWidth * 1.05, rotation: (i: number) => (i % 2 ? 10 : -10), duration: 0.36, ease: 'power2.in', stagger: 0.035 }, 0)
    .to(knobs, { y: below, duration: 0.24, ease: 'power2.in' }, 0)
  // Người đứng cạnh cũng đi ra bằng mép gần nhất, rồi căn phòng trống một nhịp trước khi người sau bước vào.
  if (who && seen(who)) { const r = who.getBoundingClientRect(), left = r.left + r.width / 2 < innerWidth / 2; tl.to(who, { x: left ? -r.right - 60 : innerWidth - r.left + 60, duration: 0.42, ease: 'power2.in' }, 0.04).to({}, { duration: 0.14 }) }
}

/** Cảnh xa và người đứng gần lệch nhau theo con trỏ, nên căn phòng có chiều sâu. Chỉ dành cho chuột. */
export function useParallax(ref: RefObject<HTMLElement | null>, depth: number) {
  useEffect(() => {
    const el = ref.current
    if (!el || calm()) return
    const x = gsap.quickTo(el, 'x', { duration: 0.9, ease: 'power3.out' }), y = gsap.quickTo(el, 'y', { duration: 0.9, ease: 'power3.out' })
    const move = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; x((e.clientX / innerWidth - 0.5) * depth); y((e.clientY / innerHeight - 0.5) * depth * 0.5) }
    addEventListener('pointermove', move)
    return () => { removeEventListener('pointermove', move); gsap.killTweensOf(el); gsap.set(el, { clearProps: 'transform' }) }
  }, [ref, depth])
}

/** Cho thứ gì đó nhúc nhích theo tiếng đang phát hoặc đang thu. */
export function useLoud<E extends HTMLElement | SVGElement>(ref: RefObject<E | null>, on: boolean, apply: (el: E, v: number) => void, only?: (id: string) => boolean) {
  const fn = useRef(apply)
  fn.current = apply
  useEffect(() => {
    const el = ref.current
    if (!on || !el || calm()) return
    let v = 0
    const tick = () => { const l = loudness(only); v += (l - v) * (l > v ? 0.55 : 0.18); fn.current(el, v < 0.004 ? 0 : v) }
    gsap.ticker.add(tick)
    return () => { gsap.ticker.remove(tick); fn.current(el, 0) }
  }, [on, ref])
}

/** Giữ cho các mẩu giấy trong một hàng trượt tới chỗ mới thay vì nhảy, khi hàng có thêm hoặc bớt mẩu. */
export function useReflow(box: RefObject<HTMLElement | null>, selector: string) {
  const at = useRef(new Map<Element, [number, number]>())
  useLayoutEffect(() => {
    const now = new Map<Element, [number, number]>()
    // Đo theo dàn trang (offset) nên không sai khi mẩu giấy đang bay dở, và so với chính cái khay để khay có xê dịch cũng không tính.
    const home = box.current
    home?.querySelectorAll<HTMLElement>(selector).forEach((el) => {
      const own = el.offsetParent === home, x = el.offsetLeft - (own ? 0 : home.offsetLeft), y = el.offsetTop - (own ? 0 : home.offsetTop)
      now.set(el, [x, y])
      const was = at.current.get(el)
      if (!was || calm()) return
      const dx = was[0] - x, dy = was[1] - y
      if (dx || dy) el.dispatchEvent(new CustomEvent('reflow', { detail: [dx, dy] }))
    })
    at.current = now
  })
}

/** Lúc người chơi còn đang đọc: vài giây một lần, gió lùa làm một góc giấy hé lên. */
export function useIdle(root: RefObject<HTMLElement | null>, on: boolean) {
  useEffect(() => {
    if (!on || calm()) return
    let last = -1
    const stir = () => {
      const cards = [...(root.current?.querySelectorAll('.tray button.clip') ?? [])]
      if (cards.length > 0 && !document.hidden) { last = (last + 1 + Math.floor(Math.random() * Math.max(1, cards.length - 1))) % cards.length; cards[last]!.dispatchEvent(new CustomEvent('stir')) }
      next = gsap.delayedCall(4 + Math.random() * 3, stir)
    }
    let next = gsap.delayedCall(3.5, stir)
    return () => { next.kill() }
  }, [on, root])
}
