import { INK, PRINT, program, quad, texture } from './glsl'

const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D img; uniform vec2 size, cover, focus; uniform float dpr, pitch, develop, night; uniform vec4 fade;
uniform vec3 paper, ink, red, spots[3]; uniform float many, imgA; uniform vec2 neck; uniform vec4 life;
${PRINT}
/* Người sống: ngực phồng lên thì vai và đầu nhấc theo; đầu xoay quanh cổ. life = (hít thở, góc nghiêng, gật, nghiêng người).
   Chỉ tranh bên dưới xê dịch, lưới chấm in đứng yên, nên không bị nhấp nháy. */
vec2 alive(vec2 q){
  float chest = smoothstep(neck.y-.44,neck.y-.20,q.y);
  q.x -= life.w*max(q.y,0.)*q.y;
  q.x = neck.x+(q.x-neck.x)*(1.-life.x*.014*chest*(1.-smoothstep(neck.y-.16,neck.y-.02,q.y)));
  q.y -= life.x*.0065*chest;
  float h = smoothstep(neck.y-.045,neck.y+.075,q.y), a = life.y*h;
  vec2 d = (q-neck)*vec2(imgA,1.); d = mat2(cos(a),-sin(a),sin(a),cos(a))*d;
  q = neck+d/vec2(imgA,1.); q.y -= life.z*h;
  return q;
}
vec4 pick(vec2 uv){ vec2 q = (uv-focus)*cover+focus; if (imgA > 0.) q = alive(q); vec4 c = texture(img, q); vec2 in01 = step(vec2(0.),q)*step(q,vec2(1.)); c.a *= in01.x*in01.y; return c; }
float lum(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
/* Trang phục nhiều màu: mỗi màu là một bản kẽm riêng. Vùng phẳng ra màu đặc, chỗ tối thì chồng thêm chấm đen. */
vec2 plates(vec3 c, out vec3 tint){
  tint = red; if (many < .5) return separate(c);
  float hi = max(c.r,max(c.g,c.b)), lo = min(c.r,min(c.g,c.b));
  float sat = smoothstep(.10,.28,(hi-lo)/max(hi,.10)), best = -1.; vec3 n = normalize(c+1e-4);
  for (int i=0;i<3;i++){ float d = dot(n, normalize(spots[i])); if (d>best){ best = d; tint = spots[i]; } }
  return vec2(clamp(1.-mix(hi, lum(c)/lum(tint), sat),0.,1.), sat);
}
void main(){
  vec2 px = v*size/dpr;
  vec4 c = pick(v);
  vec3 tint, tint2; vec2 s = plates(c.rgb, tint);
  /* bản đỏ in lệch khoảng nửa điểm ảnh so với bản đen */
  vec4 c2 = pick(v + vec2(.7,-.5)*dpr/size);
  float r = plates(c2.rgb, tint2).y; if (s.y < .5) tint = tint2;
  float aa = clamp(1.1/(pitch*dpr)*1.6, .05, .5);
  float gain = mix(-1., 0., develop);
  s.x = mix(s.x, smoothstep(.02,.66,s.x), night);
  /* tối dần bằng cách chấm mực to lên, như bản in thật, không phủ lớp mờ */
  s.x = mix(s.x, 1., max(smoothstep(fade.x,fade.y,1.-v.y), smoothstep(fade.z,fade.w,v.x)));
  float k = plate(clamp(s.x+gain*(1.-s.x*.35),0.,1.), px, pitch, .7854, aa);
  float rd = plate(clamp(r*.97+gain,0.,1.), px, pitch, .2618, aa);
  float grain = (hash(floor(px*dpr))-.5)*.035 + (vnoise(px*.35)-.5)*.03;
  vec3 col = paper + grain;
  col = mix(col, col*mix(vec3(1.),tint,.96), rd);
  col = mix(col, ink + grain*.6, k*.965);
  col = mix(col, mix(ink*.95, vec3(.235,.226,.215), dot(col,vec3(.33))*1.1), night);
  float a = smoothstep(.35,.65,c.a);
  o = vec4(col*a, a);
}`

export interface PrintOptions {
  focus?: [number, number]
  /** Phóng to quanh điểm focus, dùng cho cận mặt. */
  zoom?: number
  pitch?: number
  /** 0 là giấy trắng, 1 là in xong. */
  develop?: number
  /** contain giữ trọn hình, không cắt; cover lấp đầy khung. */
  fit?: 'cover' | 'contain'
  /** Vùng tối dần thành mực đặc: từ trên xuống [y0, y1], từ trái sang [x0, x1]. */
  fade?: [number, number, number, number]
  /** Tông tối dùng làm nền phía sau. */
  night?: number
  /** Màu mực của trang phục (#rrggbb). Không có thì chỉ in đen và đỏ. */
  spots?: string[]
  /** Nhân vật đang sống: chỗ gốc cổ (tỉ lệ khung tranh, tính từ trên xuống) và tư thế lúc này. */
  pose?: Pose
}
export interface Pose { neck: [number, number]; breath: number; turn: number; nod: number; lean: number }
export type Source = HTMLImageElement | HTMLCanvasElement
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)

/** Một WebGL context dùng chung cho mọi ảnh in: trình duyệt chỉ cho mở ít context cùng lúc. */
class Printer {
  private canvas = document.createElement('canvas')
  private gl: WebGL2RenderingContext
  private prog: WebGLProgram
  private textures = new Map<Source, WebGLTexture>()
  private places = new Map<string, WebGLUniformLocation | null>()
  constructor() {
    const gl = this.canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true })
    if (!gl) throw new Error('Trình duyệt không hỗ trợ WebGL2')
    this.gl = gl
    this.prog = program(gl, FRAG)
    quad(gl)
  }
  print(img: Source, target: HTMLCanvasElement, w: number, h: number, dpr: number, opts: PrintOptions) {
    const { gl } = this
    const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr))
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H }
    gl.viewport(0, 0, W, H)
    gl.useProgram(this.prog)
    let tex = this.textures.get(img)
    if (!tex) { tex = texture(gl, img); this.textures.set(img, tex) }
    gl.bindTexture(gl.TEXTURE_2D, tex)
    const u = (n: string) => { let at = this.places.get(n); if (at === undefined) { at = gl.getUniformLocation(this.prog, n); this.places.set(n, at) } return at }
    const ia = img.width / img.height, ca = W / H
    const z = opts.zoom ?? 1
    const cover: [number, number] = (ia > ca) === (opts.fit !== 'contain') ? [ca / ia / z, 1 / z] : [1 / z, ia / ca / z]
    const f = opts.focus ?? [0.5, 0.5]
    gl.uniform2f(u('size'), W, H)
    gl.uniform2f(u('cover'), ...cover)
    gl.uniform2f(u('focus'), f[0], 1 - f[1])
    gl.uniform1f(u('dpr'), dpr)
    gl.uniform1f(u('pitch'), opts.pitch ?? 3.1)
    gl.uniform1f(u('develop'), opts.develop ?? 1)
    gl.uniform1f(u('night'), opts.night ?? 0)
    gl.uniform4f(u('fade'), ...(opts.fade ?? [2, 3, 2, 3]))
    const pose = opts.pose
    gl.uniform1f(u('imgA'), pose ? ia : 0)
    gl.uniform2f(u('neck'), pose?.neck[0] ?? 0, 1 - (pose?.neck[1] ?? 0))
    gl.uniform4f(u('life'), pose?.breath ?? 0, pose?.turn ?? 0, pose?.nod ?? 0, pose?.lean ?? 0)
    const spots = opts.spots ?? []
    gl.uniform1f(u('many'), spots.length > 0 ? 1 : 0)
    gl.uniform3fv(u('spots'), [0, 1, 2].flatMap((i) => (spots[i] ? rgb(spots[i]) : [...INK.red])))
    gl.uniform3f(u('paper'), ...INK.paper)
    gl.uniform3f(u('ink'), ...INK.ink)
    gl.uniform3f(u('red'), ...INK.red)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (target.width !== W || target.height !== H) { target.width = W; target.height = H }
    const ctx = target.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, W, H)
    ctx.drawImage(this.canvas, 0, 0)
  }
}

let shared: Printer | null = null
export const printer = () => (shared ??= new Printer())
