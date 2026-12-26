import { useEffect, useRef } from 'react'
import { fx, preloadFx, unlock } from '../engine/audio'
import { useGame, useLang } from '../engine/store'
import { course } from '../content/course'
import { mountHarbour, type Stage } from '../gfx/harbour'
import { Button } from '../ui/bits'
import { LangTags } from '../ui/LangTags'
import { SplitText, appear, calm, gsap, useEnter } from '../motion/core'
import { below, jolt } from '../motion/props'
import { prepareWipe, travel } from '../motion/wipe'

/** Màn dọc: cả vòm cầu nằm gọn dưới tấm bìa. Màn ngang: bìa bên trái, cầu lớn bên phải. Trăng luôn ở trong lòng vòm. */
function layout(card: HTMLElement): Stage {
  const w = innerWidth, h = innerHeight
  const wide = w >= 900 && w > h
  const horizon = wide ? 0.33 : 0.37
  const free = 1 - (card.offsetTop + card.offsetHeight) / h - horizon - 0.03
  const bridgeH = wide ? Math.min(0.42, (w / h) * 0.235) : Math.max(0.13, Math.min(free, 0.26))
  const bridgeX = wide ? (w / h) * 0.17 : 0
  return { horizon, bridgeX, bridgeH, moon: [bridgeX + bridgeH * 0.26, bridgeH * 0.62, bridgeH * (wide ? 0.125 : 0.15)] }
}

export function Title({ onEnter }: { onEnter: () => void }) {
  const started = useGame((s) => s.started)
  const day = useGame((s) => s.day)
  const lang = useLang((s) => s.lang)
  const canvas = useRef<HTMLCanvasElement>(null)
  const card = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Giữ sẵn tấm bìa: cảnh nạp xong có thể muộn hơn lúc người chơi đã bấm vào game.
    const board = card.current!
    let off: (() => void) | undefined, live = true
    mountHarbour(canvas.current!, { still: calm(), layout: () => layout(board) }).then((d) => { if (live) off = d; else d() }, (e: unknown) => console.error('Không dựng được cảnh bến cảng', e))
    return () => { live = false; off?.() }
  }, [lang])
  const root = useRef<HTMLElement>(null)
  // Tấm bìa rơi xuống và đung đưa như treo bằng dây; tên game được đóng xuống từng chữ, mỗi chữ làm tấm bìa giật nhẹ.
  const greeted = useRef(false)
  useEnter(root, (tl) => {
    const h1 = SplitText.create('.title h1', { type: 'words,chars', charsClass: 'ch', aria: 'auto' })
    tl.from('.title-card', { y: () => -innerHeight, rotation: -14, duration: 0.8 }, 0.35)
      .fromTo('.title-card', { rotation: 0 }, { rotation: 2.4, duration: 1.8, ease: 'sway', immediateRender: false }, 1.05)
    appear(tl, h1.chars, { scale: 2.6, duration: 0.15, ease: 'slam', stagger: 0.075 }, 1)
    tl.add(() => jolt(document.querySelector('.title-paper'), 0.5), 1.8)
      .from('.title-sub', { clipPath: 'inset(0 0 100% 0)', y: -12, duration: 0.6 }, 1.85)
    if (greeted.current) return
    greeted.current = true
    tl.from('.title-go .lang-tag', { y: below, rotation: (i: number) => (i ? 9 : -9), duration: 0.65, stagger: 0.08 }, 1.7)
      .from('.title-go .btn', { y: below, duration: 0.7 }, 1.85)
    appear(tl, '.title-go > p', { y: 70, duration: 0.5 }, 2.35)
  }, [lang])
  /** Đổi thứ tiếng: tấm bìa cũ bị giật ngược lên, tấm bìa của tờ báo kia rơi xuống thay. */
  const swap = (change: () => void) => {
    if (calm()) return change()
    fx('paper')
    gsap.timeline({ onComplete: change }).to('.title-card', { y: 14, duration: 0.09, ease: 'power2.out', overwrite: true }).to('.title-card', { y: -innerHeight, rotation: 11, duration: 0.3, ease: 'power2.in' })
      .to('.title-scene', { opacity: 0, duration: 0.32, ease: 'power1.in' }, 0.07)
  }
  useEffect(() => {
    if (calm()) return
    prepareWipe()
    const x = gsap.quickTo(card.current, 'rotationY', { duration: 0.8, ease: 'power3.out' }), y = gsap.quickTo(card.current, 'rotationX', { duration: 0.8, ease: 'power3.out' })
    gsap.set(card.current, { transformPerspective: 900 })
    const move = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; x((e.clientX / innerWidth - 0.5) * 11); y((e.clientY / innerHeight - 0.5) * -8) }
    addEventListener('pointermove', move)
    return () => removeEventListener('pointermove', move)
  }, [])
  const enter = () => { void unlock(); preloadFx(); fx('pickup'); travel(() => { useGame.getState().start(); onEnter() }) }
  return (
    <main className="title" ref={root}>
      <canvas key={lang} ref={canvas} className="title-scene" aria-hidden="true" />
      <div ref={card} className="title-card">
        <p className="title-paper" lang={course.tag}>{course.paper.name}</p>
        <h1 key={lang} lang={course.tag}>{course.paper.game}</h1>
        <p className="title-sub">Bạn là biên tập viên ca đêm. Viết cho đúng, tìm ra sự thật, và nhớ từng từ {course.label} trên đường đi.</p>
      </div>
      <div className="title-go">
        <LangTags swap={swap} />
        <Button kind="red" onClick={enter}>{started ? `Quay lại tòa soạn, số ${Math.min(day, 6)}` : 'Nhận ca đêm'}</Button>
        <p>{course.world.call.hint}</p>
      </div>
    </main>
  )
}
