import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import { CustomWiggle } from 'gsap/CustomWiggle'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { Physics2DPlugin } from 'gsap/Physics2DPlugin'
import { SplitText } from 'gsap/SplitText'

gsap.registerPlugin(useGSAP, CustomEase, CustomWiggle, DrawSVGPlugin, Physics2DPlugin, SplitText)

/**
 * Mỗi vật chuyển động theo chất liệu của nó, và chỉ có bấy nhiêu kiểu:
 *   paper  giấy: lướt nhanh rồi hãm dần vì cản gió
 *   slam   vật nặng rơi xuống: càng gần đích càng nhanh, dừng đột ngột
 *   lead   chữ chì: chạm rồi nảy đúng một cái nhỏ
 *   sway   vật treo: đung đưa rồi tắt dần, kết thúc ở chỗ cũ
 *   jolt   mặt bàn bị nện: rung nhanh, tắt ngay
 */
CustomEase.create('paper', '.16,1,.3,1')
CustomEase.create('slam', '.72,0,1,.55')
CustomEase.create('lead', 'M0,0 C0.3,0 0.38,0.6 0.46,1 0.52,0.93 0.58,0.93 0.66,1 0.74,0.985 0.8,0.985 1,1')
CustomWiggle.create('sway', { wiggles: 5, type: 'easeOut' })
CustomWiggle.create('jolt', { wiggles: 7, type: 'easeOut' })

// Máy vừa khựng (nạp tiếng, dựng màn) thì chuyển động chạy tiếp từ chỗ đang dở, không nhảy cóc.
gsap.ticker.lagSmoothing(80, 24)

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export { gsap, SplitText, useGSAP }

/** Đang có màn mực che kín thì chờ nó mở ra, để không ai diễn sau tấm màn. */
let opening: Promise<void> | null = null
let raise: (() => void) | null = null
export function lowerCurtain() { opening = new Promise((r) => { raise = r }) }
export function raiseCurtain() { raise?.(); opening = null; raise = null }
export const curtainUp = () => opening ?? Promise.resolve()

/**
 * Màn vào của một khối. Trạng thái đầu được đặt trước khi trình duyệt vẽ, nên không có khung hình nào bị chớp.
 * Người chơi tắt chuyển động thì không chạy gì cả: mọi thứ đã đứng sẵn ở chỗ cuối.
 */
export function useEnter(scope: React.RefObject<HTMLElement | null>, build: (tl: gsap.core.Timeline, root: HTMLElement) => void, deps: unknown[] = []) {
  useGSAP(() => {
    if (calm() || !scope.current) return
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'paper', duration: 0.5 } })
    build(tl, scope.current)
    // Thời gian 0 phải được vẽ ngay để đặt trạng thái đầu.
    tl.progress(0.0001).progress(0)
    let live = true
    if (opening) void opening.then(() => { if (live) tl.play() }); else tl.play()
    return () => { live = false }
  }, { scope, dependencies: deps, revertOnUpdate: true })
}

/** Như `tl.from`, nhưng vật hiện ra đặc ngay từ khung đầu. Mực và giấy không có lúc nào trong suốt. */
export function appear(tl: gsap.core.Timeline, target: gsap.TweenTarget, vars: gsap.TweenVars, at?: gsap.Position) {
  tl.from(target, vars, at)
  return tl.from(target, { autoAlpha: 0, duration: 0.001, ease: 'none', stagger: vars.stagger }, '<')
}

/** Lò xo tắt dần. Giữ được vận tốc khi đổi đích giữa chừng, nên thả tay hay chạm tiếp đều liền mạch. */
export class Spring {
  velocity = 0
  constructor(public value: number, public target = value, public stiffness = 420, public damping = 30) {}
  step(dt: number) {
    const n = Math.max(1, Math.ceil(dt / 0.006)), h = dt / n
    for (let i = 0; i < n; i++) {
      this.velocity += (-this.stiffness * (this.value - this.target) - this.damping * this.velocity) * h
      this.value += this.velocity * h
    }
  }
  resting(eps: number) { return Math.abs(this.value - this.target) < eps && Math.abs(this.velocity) < eps * 12 }
  settle() { this.value = this.target; this.velocity = 0 }
}
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
