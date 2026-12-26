import { INK, PRINT, art, loadImage, program, quad, texture } from './glsl'

/**
 * Cảnh bến cảng đêm. Trời, trăng và nước được tính trong shader; thành phố và cầu là tranh vẽ.
 * Mặt nước phản chiếu đúng những gì ở phía trên, kéo dọc và vỡ theo sóng, rồi khắc thành nét ngang.
 */
const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D bridge, city; uniform vec2 size, parallax; uniform float dpr, time, bridgeA, cityA, horizon, intro; uniform vec2 stage; uniform vec3 moon;
uniform vec3 paper, ink, red;
${PRINT}
float asp;
/* Cầu dẫn hai đầu lặp lại mãi, mỗi nhịp thấp hơn một chút, nên màn hình rộng tới đâu cũng không lộ mép tranh. */
vec4 bridgeAt(vec2 uv){
  const float span = .1;
  float x = uv.x > .5 ? 1.-uv.x : uv.x, n = x < 0. ? ceil(-x/span) : 0.;
  vec2 q = vec2(x+n*span, uv.y+n*.012);
  if(q.y<=0.||q.y>=1.) return vec4(0.);
  q.x = uv.x > .5 ? 1.-q.x : q.x;
  /* đạo hàm lấy từ toạ độ chưa gấp để không có đường chỉ ở chỗ nối */
  return textureGrad(bridge, q, dFdx(uv), dFdy(uv));
}
vec2 over(vec2 under, vec4 tex){ vec2 s = separate(tex.rgb); return mix(under, s, smoothstep(.3,.7,tex.a)); }
/* p: x theo chiều cao màn hình, gốc ở giữa; y tính từ đường chân trời lên. Trả về (đen, đỏ). */
vec2 above(vec2 p){
  float y = max(p.y,0.);
  float cloud = vnoise(vec2(p.x*2.6+time*.010, y*9.))*.6 + vnoise(vec2(p.x*6.-time*.014, y*22.))*.4;
  float k = mix(.60,.95, smoothstep(0.,.46,y));
  k -= smoothstep(.45,.85,cloud)*.20*smoothstep(.62,.05,y);
  float d = length(p-moon.xy)/moon.z;
  k = mix(k, k-.27, smoothstep(6.,1.,d)*(1.-cloud*.45));
  k = mix(k, .02 + .11*smoothstep(.50,.72,vnoise((p-moon.xy)/moon.z*2.1+3.)), smoothstep(1.02,.97,d));
  vec2 s = vec2(k,0.);
  float bw = stage.y, cw = bw*.62; vec2 cuv = vec2((p.x-stage.x+parallax.x*.006)/(cw*cityA)+.36, p.y/cw);
  if(cuv.y<1.) { vec2 c = over(s, texture(city,cuv)); s = vec2(mix(s.x, mix(c.x,.55,.30), 1.), c.y); }
  vec2 b = vec2(p.x-stage.x+parallax.x*.016, p.y);
  s = over(s, bridgeAt(vec2(b.x/(bw*bridgeA)+.5, b.y/bw+.015)));
  /* đèn hiệu đỏ trên đỉnh vòm, nhịp ba giây */
  float lamp = length(b-vec2(0.,bw*.958)), beat = smoothstep(.0,.25,fract(time/3.))*smoothstep(.75,.35,fract(time/3.));
  s = mix(s, vec2(0.,1.), smoothstep(.0052,.0036,lamp)*(.35+.65*beat));
  s.y = max(s.y, smoothstep(.040,.0,lamp)*.62*beat); s.x -= smoothstep(.040,.0,lamp)*.35*beat*step(.0052,lamp);
  float haze = smoothstep(.10,.0,y)*(.35+.65*vnoise(vec2(p.x*3.+time*.05, time*.02)));
  s.x = mix(s.x, .30, haze*.42);
  return s;
}
void main(){
  asp = size.x/size.y;
  vec2 px = v*size/dpr;
  vec2 p = vec2((v.x-.5)*asp, v.y-horizon);
  vec2 s;
  if(p.y >= 0.) s = above(p);
  else {
    float depth = -p.y/horizon;
    /* khoảng cách phối cảnh: gần chân trời sóng dày và nhỏ, gần người xem sóng thưa và to */
    float z = 1./(depth*3.2+.11);
    vec2 w = vec2(p.x*z*4.2, z*11.);
    float wave = vnoise(w+vec2(time*.24, time*.55)) + .5*vnoise(w*2.1+vec2(-time*.33, time*.8)) - .75;
    float amp = mix(.003,.040,depth);
    vec2 q = vec2(p.x + wave*amp, -p.y*(1.05+depth*.35) + wave*amp*1.6);
    s = above(q);
    s.x = mix(s.x, .90, .22 + depth*.42);
    s.y *= .75;
    /* mép nước: bóng tối mỏng nơi bờ và trụ cầu chạm mặt nước */
    s.x = mix(s.x, 1., smoothstep(.030,.0,depth)*(.55+.45*vnoise(vec2(p.x*38.,time*.9))));
    /* vệt trăng vỡ thành từng mảnh theo sóng */
    float mx = abs(p.x - moon.x);
    float path = smoothstep(.035+depth*.12, 0., mx+wave*.03);
    s.x -= path*smoothstep(-.05,.35,wave)*.75;
    /* nét khắc ngang kiểu tranh in, dày mỏng theo sóng */
    float ln = abs(fract(z*7.+wave*.55)-.5)*2.;
    s.x += (smoothstep(.35,.0,ln)-.35)*.20*smoothstep(.02,.2,depth);
    s.x = clamp(s.x,0.,1.);
  }
  s = mix(vec2(1.,0.), s, intro);
  float pitch = 3.1, aa = clamp(1.76/(pitch*dpr),.05,.5);
  float k = plate(clamp(s.x,0.,1.), px, pitch, .7854, aa);
  float r = plate(s.y*.97, px+vec2(.6,-.4), pitch, .2618, aa);
  float grain = (hash(floor(px*dpr))-.5)*.035 + (vnoise(px*.35)-.5)*.03;
  vec3 col = paper+grain;
  col = mix(col, col*red, r);
  col = mix(col, ink+grain*.6, k*.965);
  o = vec4(col,1.);
}`

/** Bố cục cảnh, tính theo chiều cao màn hình: chân trời, tâm cầu (so với giữa màn), chiều cao cầu, trăng (x, y từ chân trời, bán kính). */
export interface Stage { horizon: number; bridgeX: number; bridgeH: number; moon: [number, number, number] }

/** Vẽ 12 hình mỗi giây như phim hoạt hình vẽ tay; lưới chấm đứng yên nên không nhấp nháy. */
const FPS = 12

export async function mountHarbour(canvas: HTMLCanvasElement, opts: { still: boolean; layout: () => Stage }): Promise<() => void> {
  const [bridge, city] = await Promise.all([loadImage(art('bridge')), loadImage(art('skyline'))])
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false })
  if (!gl) throw new Error('Trình duyệt không hỗ trợ WebGL2')
  gl.clearColor(...INK.ink, 1); gl.clear(gl.COLOR_BUFFER_BIT) // khung chưa vẽ thì đen đặc, khác màu mực, nên lộ ra thành một nhịp chớp
  const prog = program(gl, FRAG)
  quad(gl)
  gl.useProgram(prog)
  const u = (n: string) => gl.getUniformLocation(prog, n)
  gl.activeTexture(gl.TEXTURE0); texture(gl, bridge); gl.uniform1i(u('bridge'), 0)
  gl.activeTexture(gl.TEXTURE1); texture(gl, city); gl.uniform1i(u('city'), 1)
  gl.uniform1f(u('bridgeA'), bridge.naturalWidth / bridge.naturalHeight)
  gl.uniform1f(u('cityA'), city.naturalWidth / city.naturalHeight)
  gl.uniform3f(u('paper'), ...INK.paper); gl.uniform3f(u('ink'), ...INK.ink); gl.uniform3f(u('red'), ...INK.red)
  const par = { x: 0, tx: 0 }
  const move = (e: PointerEvent) => { par.tx = (e.clientX / innerWidth - 0.5) * 2 }
  addEventListener('pointermove', move)
  let raf = 0, last = -1
  const t0 = performance.now()
  const draw = (now: number) => {
    const dpr = Math.min(devicePixelRatio || 1, 2)
    const W = Math.round(canvas.clientWidth * dpr), H = Math.round(canvas.clientHeight * dpr)
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H) }
    const t = (now - t0) / 1000
    par.x += (par.tx - par.x) * 0.12
    gl.uniform2f(u('size'), W, H)
    gl.uniform2f(u('parallax'), par.x, 0)
    gl.uniform1f(u('dpr'), dpr)
    gl.uniform1f(u('time'), opts.still ? 4 : Math.floor(t * FPS) / FPS + 4)
    const st = opts.layout()
    gl.uniform1f(u('horizon'), st.horizon)
    gl.uniform2f(u('stage'), st.bridgeX, st.bridgeH)
    gl.uniform3f(u('moon'), ...st.moon)
    gl.uniform1f(u('intro'), opts.still ? 1 : Math.min(1, t / 1.1))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop)
    const frame = Math.floor(((now - t0) / 1000) * FPS)
    if (frame === last || document.hidden) return
    last = frame
    draw(now)
  }
  let ro: ResizeObserver | undefined
  if (opts.still) { ro = new ResizeObserver(() => draw(performance.now())); ro.observe(canvas) } else raf = requestAnimationFrame(loop)
  return () => {
    cancelAnimationFrame(raf)
    ro?.disconnect()
    removeEventListener('pointermove', move)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
