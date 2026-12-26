import { course } from '../content/course'
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { art, loadImage } from '../gfx/glsl'
import { type PrintOptions, type Source, printer } from '../gfx/printer'
import type { CharacterId, Mood } from '../content/types'
import { look } from '../content/wardrobe'
import { figure } from '../gfx/figure'
import { useGame } from '../engine/store'
import { calm, clamp, gsap } from '../motion/core'
import { loudness } from '../motion/voice'

interface Props extends Pick<PrintOptions, 'focus' | 'pitch' | 'night' | 'zoom' | 'fit' | 'fade' | 'spots'> {
  /** Tên tranh trong public/art, hoặc hàm tự ghép tranh. Hàm phải giữ nguyên giữa các lần vẽ. */
  src: string | (() => Promise<Source>)
  alt: string
  className?: string
  /** Mực hiện dần khi ảnh xuất hiện. */
  reveal?: boolean
  /** Nhân vật sống: thở, nghiêng đầu, gật theo tiếng. Giá trị là chỗ gốc cổ. */
  neck?: [number, number]
  /** Đang nói thì đầu nhúc nhích theo đúng độ to của giọng. */
  talking?: boolean
}
export { calm }

/** Người trong tranh cử động 12 hình mỗi giây, như phim vẽ tay, cùng nhịp với cảnh bến cảng. */
const FPS = 12
const gaze = { x: 0 }
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') gaze.x = (e.clientX / innerWidth - 0.5) * 2 })

const WIDE = '(min-width: 900px)'
export const useWide = () => useSyncExternalStore((cb) => { const q = matchMedia(WIDE); q.addEventListener('change', cb); return () => q.removeEventListener('change', cb) }, () => matchMedia(WIDE).matches)

/** Ảnh được in bằng lưới chấm ở đúng độ phân giải màn hình, nên không bao giờ bị vân moiré khi co giãn. */
export function Ink({ src, alt, className, focus, zoom, pitch, night, reveal, fit, fade, spots, neck, talking }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const drawn = useRef(false)
  const speaks = useRef(false)
  speaks.current = !!talking
  const fx = focus?.[0], fy = focus?.[1], dim = fade?.join(), inks = spots?.join(), nx = neck?.[0], ny = neck?.[1]
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let live = true, raf = 0, img: Source | null = null, develop = reveal && !calm() ? 0 : 1, seen = true
    const alive = nx !== undefined && ny !== undefined && !calm()
    // Mỗi người một nhịp thở riêng, để hai người đứng cạnh nhau không phập phồng cùng lúc.
    const own = [...alt].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7) / 997
    const body = { turn: 0, nod: 0, lean: 0 }
    const pose = (t: number) => {
      const loud = speaks.current ? loudness() : 0
      const look = Math.sin(t * 0.43 + own * 9) * 0.5 + Math.sin(t * 0.19 + own * 30) * 0.5
      body.turn += (clamp(look * 0.012 + gaze.x * 0.016 + loud * Math.sin(t * 5.3) * 0.03, -0.05, 0.05) - body.turn) * 0.35
      body.nod += (loud * 0.011 - body.nod) * 0.6
      body.lean += (gaze.x * 0.006 + Math.sin(t * 0.31 + own * 5) * 0.003 - body.lean) * 0.15
      return { neck: [nx!, ny!] as [number, number], breath: Math.sin(t * 1.45 + own * 6), ...body }
    }
    const draw = (t = 0) => {
      if (!img || !live || el.clientWidth === 0) return
      printer().print(img, el, el.clientWidth, el.clientHeight, Math.min(devicePixelRatio || 1, 3), {
        focus: fx === undefined || fy === undefined ? undefined : [fx, fy], zoom, pitch, night, develop, fit, fade: dim ? (dim.split(',').map(Number) as [number, number, number, number]) : undefined, spots: inks?.split(','),
        pose: alive ? pose(t) : undefined,
      })
      drawn.current = true
    }
    const ro = new ResizeObserver(() => draw(performance.now() / 1000))
    const io = new IntersectionObserver(([e]) => { seen = e!.isIntersecting })
    let frame = -1
    const breathe = (t: number) => { const f = Math.floor(t * FPS); if (f === frame || !seen || document.hidden) return; frame = f; draw(f / FPS) }
    const picture = typeof src === 'string' ? loadImage(art(src)) : src()
    picture.then((i) => {
      if (!live) return
      const show = () => { img = i; ro.observe(el); draw(performance.now() / 1000) }
      // Đổi nét mặt như phim vẽ tay: rụt người lại, thay tranh đúng lúc thấp nhất, rồi bật lên.
      if (alive && drawn.current) gsap.timeline().set(el, { transformOrigin: '50% 100%' }).to(el, { scaleY: 0.955, scaleX: 1.018, duration: 0.09, ease: 'power2.out' }).add(() => { if (live) show() }).to(el, { scaleY: 1.022, scaleX: 0.992, duration: 0.12, ease: 'power2.out' }).to(el, { scaleY: 1, scaleX: 1, duration: 0.5, ease: 'elastic.out(1,.45)', clearProps: 'transform' })
      else show()
      if (alive) { io.observe(el); gsap.ticker.add(breathe) }
      if (develop === 1) return
      const t0 = performance.now()
      const step = (t: number) => {
        develop = Math.min(1, (t - t0) / 520)
        draw(t / 1000)
        if (develop < 1 && live) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    }, (e: unknown) => console.error(`Không tải được ảnh ${typeof src === 'string' ? src : alt}`, e))
    return () => { live = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); gsap.ticker.remove(breathe) }
  }, [src, alt, fx, fy, zoom, pitch, night, reveal, fit, dim, inks, nx, ny])
  return <canvas ref={ref} role="img" aria-label={alt} className={`ink ${className ?? ''}`} />
}

/** Gốc cổ của các tranh liền. Tranh ghép lớp thì có điểm nối thật trong rig.json. */
const NECK: [number, number] = [0.47, 0.47]
export function Portrait({ who, mood = 'neutral', className, close, otherPose, talking, pitch }: { who: CharacterId; mood?: Mood; className?: string; close?: boolean; otherPose?: boolean; talking?: boolean; pitch?: number }) {
  const day = useGame((s) => s.day)
  const l = useMemo(() => look(who, mood, day, otherPose), [who, mood, day, otherPose])
  const src = useMemo(() => () => figure(l), [l])
  return <Ink src={src} neck={'whole' in l ? NECK : [l.to.x, l.to.y]} talking={talking} spots={'whole' in l ? undefined : l.to.spots} alt={who === 'caller' ? 'Người giấu mặt' : `${course.world.cast[who].name}, ${course.world.cast[who].job}`} className={`portrait ${'whole' in l ? '' : 'layered'} ${className ?? ''}`} focus={close ? ('whole' in l ? [0.47, 0.16] : [0.47, 0.03]) : [0.5, 1]} zoom={close ? ('whole' in l ? 1.75 : 1.5) : 1} fit={close ? 'cover' : 'contain'} pitch={pitch ?? (close ? 2.3 : 2.6)} />
}
