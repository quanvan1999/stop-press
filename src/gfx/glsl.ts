import { course } from '../content/course'
import tang from '../content/tang.json'
/** Các hàm in ấn dùng chung cho ảnh tĩnh và cảnh động, để mọi hình có cùng một lưới chấm. */
export const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p*.5+.5; gl_Position = vec4(p,0.,1.); }`

export const PRINT = `
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
/* Lưới chấm nghiêng: 0 ở tâm chấm, 1 ở giữa các chấm. Vùng tối tự đảo thành lỗ giấy nhỏ như bản in thật. */
float screenAt(vec2 px, float pitch, float a){
  float c=cos(a), s=sin(a); vec2 q = mat2(c,-s,s,c)*px*3.14159265/pitch;
  return .5 - .25*(cos(q.x*2.)+cos(q.y*2.));
}
/* ink: lượng mực 0..1. aa: bề rộng làm mịn mép chấm. Nét đen đặc luôn vượt ngưỡng nên không bị vỡ. */
float plate(float ink, vec2 px, float pitch, float a, float aa){
  float m = vnoise(px*.045)*.05 + vnoise(px*.6)*.05 - .05;
  float t = clamp(ink*1.10 - .035 + m*smoothstep(0.,.25,ink), 0., 1.);
  float k = smoothstep(-aa, aa, t - screenAt(px,pitch,a));
  k = mix(k, 1., smoothstep(.86,.95,t));
  return k * smoothstep(.03,.09,t);
}
/* Tách ảnh gốc thành hai bản kẽm: đen và đỏ. */
vec2 separate(vec3 c){
  float hi = max(c.r,max(c.g,c.b));
  float red = smoothstep(.16,.42, c.r-max(c.g,c.b));
  float k = 1. - hi/mix(1.,.80,red);
  return vec2(clamp(k,0.,1.), red);
}
`

export const INK = { paper: [0.898, 0.882, 0.835], ink: [0.09, 0.086, 0.078], red: [0.761, 0.216, 0.129] } as const

export function program(gl: WebGL2RenderingContext, frag: string): WebGLProgram {
  const p = gl.createProgram()
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]] as const) {
    const s = gl.createShader(type)
    if (!s) throw new Error('Không tạo được shader')
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'Lỗi shader')
    gl.attachShader(p, s)
  }
  gl.bindAttribLocation(p, 0, 'p')
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'Lỗi link shader')
  return p
}

export function quad(gl: WebGL2RenderingContext) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
}

export function texture(gl: WebGL2RenderingContext, img: TexImageSource): WebGLTexture {
  const t = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, t)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return t
}

let loading = 0
const idle = new Set<() => void>()
/** Xong khi mọi tranh màn hình vừa gọi đã sẵn sàng, hoặc khi quá thời hạn vì mạng chậm. */
export function imagesReady(limit: number): Promise<void> {
  return new Promise((done) => {
    const end = () => { idle.delete(end); clearTimeout(id); requestAnimationFrame(() => requestAnimationFrame(() => done())) }
    const id = setTimeout(end, limit)
    // Chờ hai khung cho React gắn màn mới và gọi tranh của nó.
    requestAnimationFrame(() => requestAnimationFrame(() => (loading === 0 ? end() : idle.add(end))))
  })
}
const cache = new Map<string, Promise<HTMLImageElement>>()
export function loadImage(src: string): Promise<HTMLImageElement> {
  let p = cache.get(src)
  if (!p) {
    p = (async () => {
      loading++
      try {
        const img = new Image()
        img.src = src
        await img.decode()
        return img
      } finally { if (--loading === 0) for (const f of [...idle]) f() }
    })()
    cache.set(src, p)
  }
  return p
}
/** Tranh riêng của bối cảnh thời Đường, do tools/art.py ghi. Tên nào chưa có trong này thì khóa tiếng Trung dùng tạm tranh năm 1954. */
const TANG = new Set<string>(tang)
export const art = (name: string) => `${import.meta.env.BASE_URL}art/${course.lang === 'zh' && TANG.has(name) ? 'tang_' : ''}${name}.webp`
