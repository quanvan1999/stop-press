import { Spring, clamp, gsap } from './core'

/** Trạng thái một thẻ lúc rời chỗ cũ, để thẻ mới gắn vào chỗ khác bay tiếp từ đúng chỗ đó với đúng đà đó. */
export interface Flight {
  cx: number; cy: number; vx: number; vy: number; turn: number; lift: number; land?: () => void
  /** Chờ bấy nhiêu giây ở chỗ cũ rồi mới bay, để cả nhóm không bay chồng lên nhau. */
  wait?: number
  /** Khổ giấy và dòng nghĩa ở chỗ cũ: mẩu giấy gấp dần lại hoặc mở dần ra trong lúc bay. */
  paper?: Paper
}
export interface Paper { w: number; h: number; gloss: HTMLElement[] }

const paperOf = (el: Element) => el.querySelector<HTMLElement>('.clip-paper')
export const paperState = (el: Element): Paper | undefined => {
  const p = paperOf(el)
  return p ? { w: p.offsetWidth, h: p.offsetHeight, gloss: [...p.querySelectorAll('small')].map((s) => { const c = s.cloneNode(true) as HTMLElement; c.style.setProperty('height', `${s.offsetHeight}px`); return c }) } : undefined
}
/** Đổi khổ giấy từ từ. Lề âm bù lại phần chênh, nên hàng chữ chung quanh không bị xô. */
export function morph(el: Element, from: Paper | undefined) {
  const p = paperOf(el)
  if (!p || !from) return
  const w = p.offsetWidth, h = p.offsetHeight, mine = [...p.querySelectorAll<HTMLElement>('small')]
  if (Math.abs(w - from.w) < 1 && Math.abs(h - from.h) < 1) return
  const time: KeyframeAnimationOptions = { duration: 260, easing: 'cubic-bezier(.3,.8,.3,1)' }
  p.animate([{ width: `${from.w}px`, height: `${from.h}px`, margin: `${(h - from.h) / 2}px ${(w - from.w) / 2}px`, minHeight: '0px' }, { width: `${w}px`, height: `${h}px`, margin: '0px', minHeight: '0px' }], time)
  if (mine.length > 0 && from.gloss.length === 0) mine.forEach((s) => s.animate([{ height: '0px', overflow: 'hidden' }, { height: `${s.offsetHeight}px`, overflow: 'hidden' }], time))
  if (mine.length === 0) from.gloss.forEach((s) => { s.setAttribute('aria-hidden', 'true'); p.append(s); void s.animate([{ height: s.style.height, overflow: 'hidden' }, { height: '0px', overflow: 'hidden' }], time).finished.finally(() => s.remove()) })
}

/**
 * Một mẩu giấy cầm trên tay. Vị trí, độ nghiêng và độ cao đều là lò xo:
 * kéo nhanh thì giấy ngả theo đà, nhấc lên thì to ra và bóng xa dần, thả ra thì rơi về chỗ.
 */
export class Carry {
  private x = new Spring(0, 0, 900, 46)
  private y = new Spring(0, 0, 900, 46)
  private turn = new Spring(0, 0, 260, 15)
  private lift = new Spring(0, 0, 420, 24)
  private tiltX = new Spring(0, 0, 260, 20)
  private tiltY = new Spring(0, 0, 260, 20)
  private running = false
  private land: (() => void) | undefined
  private held = false
  private wait = 0
  constructor(private el: HTMLElement) { el.addEventListener('reflow', this.nudge); el.addEventListener('stir', this.stir) }
  /** Hàng giấy vừa dồn lại: bắt đầu từ chỗ cũ rồi trượt tới chỗ mới. */
  private nudge = (e: Event) => { if (this.held) return; const [dx, dy] = (e as CustomEvent<[number, number]>).detail; this.x.value += dx; this.y.value += dy; this.paint(); this.start() }
  destroy() { this.el.removeEventListener('reflow', this.nudge); this.el.removeEventListener('stir', this.stir); this.stop() }
  get moving() { return this.held }

  private start() {
    if (this.running) return
    this.running = true
    // Chộp lấy thẻ khi nó còn đang bay tới: lò xo nhận lại đúng chỗ và đúng góc lúc đó, không nhảy cóc.
    if (gsap.isTweening(this.el)) {
      this.x.value += Number(gsap.getProperty(this.el, 'x')); this.y.value += Number(gsap.getProperty(this.el, 'y')); this.turn.value = Number(gsap.getProperty(this.el, 'rotation'))
      gsap.killTweensOf(this.el)
    }
    gsap.ticker.add(this.tick)
  }
  private tick = (_t: number, ms: number) => {
    if (this.wait > 0) { this.wait -= ms / 1000; return }
    const dt = Math.min(ms, 40) / 1000, all = [this.x, this.y, this.turn, this.lift, this.tiltX, this.tiltY]
    this.turn.target = this.held || this.far() > 6 ? clamp(this.x.velocity * 0.011, -13, 13) : 0
    for (const s of all) s.step(dt)
    if (this.far() < 9 && this.el.classList.contains('flying')) { this.el.classList.remove('flying'); const l = this.land; this.land = undefined; l?.() }
    if (!this.held && this.x.resting(0.15) && this.y.resting(0.15) && this.turn.resting(0.08) && this.lift.resting(0.004) && this.tiltX.resting(0.1) && this.tiltY.resting(0.1)) {
      for (const s of all) s.settle()
      if (this.lift.target === 0 && this.tiltX.target === 0 && this.tiltY.target === 0) { this.stop(); return }
      gsap.ticker.remove(this.tick); this.running = false
    }
    this.paint()
  }
  private far() { return Math.hypot(this.x.value - this.x.target, this.y.value - this.y.target) }
  private paint() {
    const h = Math.max(0, this.lift.value)
    this.el.style.transform = `translate3d(${this.x.value.toFixed(2)}px,${(this.y.value - h * 5).toFixed(2)}px,0) perspective(500px) rotateX(${this.tiltX.value.toFixed(2)}deg) rotateY(${this.tiltY.value.toFixed(2)}deg) rotate(${this.turn.value.toFixed(2)}deg) scale(${(1 + h * 0.075).toFixed(4)})`
    this.el.style.setProperty('--h', h.toFixed(3))
    this.el.style.zIndex = this.held || this.far() > 6 ? '40' : ''
  }
  /** Con trỏ lướt trên thẻ: góc thẻ gần con trỏ chúi xuống. (0,0) là giữa thẻ. */
  hover(px: number, py: number) { this.tiltY.target = px * 16; this.tiltX.target = -py * 16; if (!this.held) this.lift.target = 0.38; this.start() }
  /** Gió lùa qua bàn: góc giấy hé lên rồi tự nằm xuống. */
  private stir = () => { if (this.held || this.running || this.lift.target > 0) return; this.tiltY.velocity += 190; this.tiltX.velocity -= 90; this.lift.velocity += 4.5; this.start() }
  press() { this.lift.target = 0.12; this.start() }
  leave() { this.tiltX.target = this.tiltY.target = 0; if (!this.held) this.lift.target = 0; this.start() }
  hold(dx: number, dy: number) { this.held = true; this.lift.target = 1; this.tiltX.target = this.tiltY.target = 0; this.x.target = dx; this.y.target = dy; this.start() }
  /** Buông ra ngoài chỗ trống: trôi về khay, mềm hơn lúc bám theo tay. */
  drop() { this.held = false; for (const s of [this.x, this.y]) { s.target = 0; s.stiffness = 330; s.damping = 27 } this.lift.target = 0; this.start() }
  flight(land?: () => void, kick = 0): Flight {
    const r = this.el.getBoundingClientRect()
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, vx: this.x.velocity, vy: this.y.velocity + kick, turn: this.turn.value, lift: Math.max(this.lift.value, kick ? 0.55 : 0), land, paper: paperState(this.el) }
  }
  /** Bay từ chỗ cũ về chỗ này. */
  arrive(f: Flight) {
    const r = this.el.getBoundingClientRect()
    this.x = new Spring(f.cx - r.left - r.width / 2, 0, 250, 25); this.y = new Spring(f.cy - r.top - r.height / 2, 0, 250, 25)
    this.x.velocity = f.vx; this.y.velocity = f.vy
    this.turn.value = f.turn; this.lift.value = f.lift; this.lift.velocity = f.lift * 3; this.land = f.land; this.wait = f.wait ?? 0
    this.el.classList.add('flying')
    morph(this.el, f.paper)
    this.paint(); this.start()
  }
  stop() { gsap.ticker.remove(this.tick); this.running = false; this.held = false; this.el.classList.remove('flying'); this.el.style.transform = ''; this.el.style.zIndex = ''; this.el.style.removeProperty('--h') }
}
