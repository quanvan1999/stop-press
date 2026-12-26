import { INK, PRINT, imagesReady, program, quad } from '../gfx/glsl'
import { calm, gsap, lowerCurtain, raiseCurtain } from './core'

/**
 * Chuyển cảnh bằng mực: chấm in lớn dần thành mảng mực đặc, đổi màn ở phía sau, rồi chấm nhỏ lại và cảnh mới hiện ra.
 * Bản đỏ in lệch chạy trước bản đen, nên mép sóng luôn có một dải đỏ.
 */
const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform vec2 size, way; uniform float dpr, front, uncover, iris; uniform vec3 ink, red;
${PRINT}
float order(vec2 px, vec2 box){
  if (iris > .5) { vec2 c = (px-box*vec2(.5,.56))/length(box)*1.9; return 1.-clamp(length(c),0.,1.); }
  vec2 c = px-box*.5; float reach = dot(abs(way), box)*.5;
  return dot(c, way)/reach*.5+.5 + (vnoise(px*.011)-.5)*.10;
}
float amount(float d, float at){ at = mix(-.13, 1.13, at); float s = .42; float k = clamp((at*(1.+s)-d)/s, 0., 1.); return uncover > .5 ? 1.-k : k; }
void main(){
  vec2 px = v*size/dpr, box = size/dpr;
  float pitch = clamp(min(box.x,box.y)*.034, 13., 24.), aa = clamp(1.3/(pitch*dpr), .01, .1), d = order(px, box);
  float t = amount(d, front), tr = amount(d, uncover > .5 ? front-.055 : front+.055);
  float k = smoothstep(-aa, aa, t*1.06-.03 - screenAt(px, pitch, .7854));
  float r = smoothstep(-aa, aa, tr*1.06-.03 - screenAt(px+3., pitch, .7854));
  float a = max(k, r);
  vec3 c = mix(red, ink + (hash(floor(px*dpr))-.5)*.02, k);
  o = vec4(c*a, a);
}`

const WAYS = { next: [0.94, -0.34], back: [-0.94, -0.34], down: [0.12, -0.99], night: [0, 1] } satisfies Record<string, [number, number]>
export type Way = keyof typeof WAYS

let canvas: HTMLCanvasElement | null = null
let draw: ((front: number, uncover: boolean, way: Way) => void) | null = null
function stage() {
  if (canvas) return
  canvas = document.createElement('canvas')
  canvas.className = 'wipe'
  canvas.setAttribute('aria-hidden', 'true')
  document.body.append(canvas)
  const el = canvas, gl = el.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false })
  if (!gl) return
  const prog = program(gl, FRAG)
  quad(gl)
  gl.useProgram(prog)
  const u = Object.fromEntries(['size', 'way', 'dpr', 'front', 'uncover', 'iris', 'ink', 'red'].map((n) => [n, gl.getUniformLocation(prog, n)]))
  gl.uniform3f(u.ink!, ...INK.ink); gl.uniform3f(u.red!, ...INK.red)
  draw = (front, uncover, way) => {
    const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr)
    if (el.width !== W || el.height !== H) { el.width = W; el.height = H; gl.viewport(0, 0, W, H) }
    gl.uniform2f(u.size!, W, H); gl.uniform1f(u.dpr!, dpr)
    gl.uniform2f(u.way!, WAYS[way][0]!, WAYS[way][1]!); gl.uniform1f(u.iris!, way === 'night' ? 1 : 0)
    gl.uniform1f(u.front!, front); gl.uniform1f(u.uncover!, uncover ? 1 : 0)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}
/** Dựng sẵn lúc rảnh để lần chuyển cảnh đầu tiên không bị khựng vì biên dịch shader. */
export function prepareWipe() { stage(); draw?.(0, false, 'next') }

/** rest: đứng yên. cover: mực đang phủ. dark: kín mực, màn mới đang dựng. open: mực đang rút, màn mới đã dùng được. */
let phase: 'rest' | 'cover' | 'dark' | 'open' = 'rest'
const run = { t: 0, way: 'next' as Way }
/**
 * Đi sang màn khác. `act` đổi trạng thái game khi màn hình đã kín mực, nên màn cũ không bao giờ phải vẽ lại với dữ liệu mới.
 * Lúc mực đang phủ và lúc kín mực thì không nhận bấm, để bấm đúp không đi hai lần. Lúc mực đang rút thì nhận ngay:
 * mực dâng ngược lại từ đúng chỗ đang dở, không bắt người chơi nhanh tay phải chờ và không nuốt cú bấm nào.
 */
export function travel(act: () => void, way: Way = 'next') {
  if (phase === 'cover' || phase === 'dark') return
  if (calm()) return act()
  stage()
  if (!draw || !canvas) return act()
  const el = canvas, paint = draw, root = document.getElementById('root')!, slow = way === 'night' ? 1.9 : 1
  const turning = phase === 'open'
  phase = 'cover'
  root.inert = true
  el.style.visibility = 'visible'
  const uncover = () => {
    phase = 'open'
    el.style.pointerEvents = 'none'
    raiseCurtain()
    run.t = 0; run.way = way
    gsap.to(run, { t: 1, duration: 0.5 * slow, ease: 'sine.out', overwrite: true, onUpdate: () => paint(run.t, true, way), onComplete: () => { el.style.visibility = 'hidden'; phase = 'rest' } })
  }
  const dark = () => {
    paint(1, false, way)
    phase = 'dark'
    el.style.pointerEvents = 'auto'
    root.inert = false // mở khóa trước khi dựng màn mới, để ô chữ tự nhận con trỏ được
    lowerCurtain()
    act()
    void imagesReady(900).then(uncover)
  }
  if (turning) { const from = run.way; gsap.to(run, { t: 0, duration: 0.1 + 0.22 * run.t, ease: 'sine.inOut', overwrite: true, onUpdate: () => paint(run.t, true, from), onComplete: dark }); return }
  run.t = 0
  gsap.to(run, { t: 1, duration: 0.3 * slow, ease: way === 'night' ? 'power1.inOut' : 'sine.in', overwrite: true, onUpdate: () => paint(run.t, false, way), onComplete: dark })
}
