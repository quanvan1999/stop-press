import { course } from '../content/course'
import { useGame } from './store'

const BASE = `${import.meta.env.BASE_URL}audio/`
type Fx = 'key0' | 'key1' | 'key2' | 'key3' | 'ding' | 'lift' | 'place' | 'paper' | 'stamp' | 'hangup' | 'ring' | 'chime' | 'pickup' | 'press' | 'right' | 'fanfare' | 'tick'
const LEVEL: Partial<Record<Fx, number>> = { key0: 0.35, key1: 0.35, key2: 0.35, key3: 0.35, tick: 0.5, press: 0.6, ring: 0.6, chime: 0.6, fanfare: 0.8 }
/** Độ dài vòng lặp thật; file có thêm một đoạn nối ở cuối. */
const LOOPS = { night: { length: 16 * 4 * (60 / 72), gain: 0.16 }, harbour: { length: 20, gain: 0.2 } } as const

let ctx: AudioContext | null = null
let bed: GainNode | null = null
const buffers = new Map<string, Promise<AudioBuffer>>()

function context(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext()
    bed = ctx.createGain()
    bed.connect(ctx.destination)
  }
  return ctx
}
function buffer(name: string): Promise<AudioBuffer> {
  let b = buffers.get(name)
  if (!b) {
    b = fetch(`${BASE}fx/${name}.m4a`).then((r) => r.arrayBuffer()).then((a) => context().decodeAudioData(a))
    buffers.set(name, b)
  }
  return b
}

/** Dựng bộ âm thanh lúc trang vừa mở, khi màn còn đen: mất cỡ 130 ms, để tới lúc bấm nút thì cú bấm đầu tiên bị khựng. */
export const warmAudio = () => { context() }
/** Trước lần chạm đầu tiên thì mọi tiếng đều bỏ qua, nếu không chúng dồn lại rồi vang lên cùng lúc. */
let unlocked = false
let bedStarted = false
/** Gọi trong lần chạm đầu tiên: trình duyệt chỉ cho phát tiếng sau khi người chơi tương tác. */
export async function unlock() {
  const c = context()
  unlocked = true
  if (c.state !== 'running') await c.resume()
  if (bedStarted) return
  bedStarted = true
  bed!.gain.value = 0
  for (const [name, o] of Object.entries(LOOPS)) {
    const src = c.createBufferSource()
    src.buffer = await buffer(name)
    src.loop = true
    src.loopStart = 0.15
    src.loopEnd = 0.15 + o.length
    const g = c.createGain()
    g.gain.value = o.gain
    src.connect(g).connect(bed!)
    src.start()
  }
  syncBed(1.5)
}

let speaking = false
function syncBed(seconds = 0.4) {
  if (!ctx || !bed) return
  const on = useGame.getState().settings.music && !document.hidden
  bed.gain.cancelScheduledValues(ctx.currentTime)
  bed.gain.setTargetAtTime(on ? (speaking ? 0.22 : 1) : 0, ctx.currentTime, seconds / 3)
}
useGame.subscribe((s, p) => { if (s.settings.music !== p.settings.music) syncBed() })
document.addEventListener('visibilitychange', () => { if (document.hidden) stopVoice(); syncBed(0.15) })

export function fx(name: Fx, rate = 1) {
  if (!useGame.getState().settings.sfx || !ctx || !unlocked) return
  const c = ctx
  void buffer(name).then((b) => {
    const s = c.createBufferSource()
    s.buffer = b
    s.playbackRate.value = rate
    const g = c.createGain()
    g.gain.value = LEVEL[name] ?? 0.7
    s.connect(g).connect(c.destination)
    s.start()
  })
}
export const key = () => fx(`key${Math.floor(Math.random() * 4)}` as Fx, 0.94 + Math.random() * 0.12)
export function preloadFx() {
  for (const n of ['key0', 'key1', 'key2', 'key3', 'ding', 'lift', 'place', 'paper', 'stamp', 'hangup', course.world.call.ring, 'pickup', 'press', 'right', 'fanfare', 'tick']) void buffer(n)
}

let current: { el: HTMLAudioElement; id: string; done: () => void } | null = null
/** Câu đang được đọc và đã đọc tới giây thứ mấy, tính theo giờ của file gốc dù phát chậm. */
export const nowPlaying = () => (current && !current.el.paused ? { id: current.id, time: current.el.currentTime, length: current.el.duration || Infinity } : null)
export function stopVoice() {
  if (!current) return
  const c = current
  current = null
  c.el.pause()
  c.done()
}

/** Mã bắt đầu bằng chuỗi này là tiếng đọc của một từ lẻ, không phải lời thoại. */
export const WORD = 'word:'
/** Phát lần lượt từng câu. Trả về true nếu nghe hết, false nếu bị dừng giữa chừng. */
export async function speak(ids: string[], opts: { rate?: number; onLine?: (i: number) => void; pause?: number } = {}): Promise<boolean> {
  stopVoice()
  speaking = true
  syncBed(0.2)
  let finished = true
  for (let i = 0; i < ids.length; i++) {
    opts.onLine?.(i)
    const el = new Audio(ids[i]!.startsWith(WORD) ? `${BASE}word/${course.lang}/${ids[i]!.slice(WORD.length)}.m4a` : `${BASE}voice/${course.lang}/${ids[i]}.m4a`)
    el.preload = 'auto'
    el.preservesPitch = true
    el.playbackRate = opts.rate ?? 1
    const ended = await new Promise<boolean>((resolve) => {
      current = { el, id: ids[i]!, done: () => resolve(false) }
      el.onended = () => resolve(true)
      el.onerror = () => resolve(false)
      el.play().catch(() => resolve(false))
    })
    if (!ended) { finished = false; break }
    if (i < ids.length - 1) await new Promise((r) => setTimeout(r, opts.pause ?? 260))
    if (current?.el !== el) { finished = false; break }
  }
  if (finished) current = null
  if (!current) { speaking = false; syncBed(0.6) }
  return finished
}
