import { INK, PRINT, program, quad } from './glsl'

/** Ba trục máy in: hai trục thép giữ giấy và một trục mực đỏ ở giữa. Vẽ bằng nét khắc và chấm mực như mọi tranh khác. */
const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform vec2 size; uniform float dpr, spin; uniform vec3 paper, ink, red;
${PRINT}
/* c: tâm và bán kính tính bằng px. Trả về (đen, đỏ, phủ). */
vec3 cylinder(vec2 px, float c, float r, float turn, float isRed){
  float d = (px.y-c)/r;
  if(abs(d) >= 1.) {
    /* bóng của trục đổ xuống mặt giấy */
    float s = smoothstep(1.9,1.,-d)*step(d,0.);
    return vec3(s*.72, 0., s);
  }
  float n = sqrt(1.-d*d), ang = asin(d)/3.14159;
  float light = pow(clamp(n*.62+d*.62,0.,1.),2.2);
  float glint = smoothstep(.10,.0,abs(d-.46));
  float k = 1.-clamp(light*.75+glint*.6,0.,1.);
  /* vết xước và bụi mực bám trên trục, chạy theo vòng quay */
  float a = ang*7.+turn;
  float nick = smoothstep(.70,.76,vnoise(vec2(px.x*.055, a*5.)))*n;
  float groove = smoothstep(.42,.5,abs(fract(px.x/46.)-.5));
  k = clamp(k + nick*.55 + groove*.35, 0., 1.);
  k = max(k, smoothstep(.90,.985,abs(d)));
  return isRed > .5 ? vec3(clamp(k*1.15-.35,0.,1.), .97, 1.) : vec3(k, 0., 1.);
}
void main(){
  vec2 px = v*size/dpr; float H = size.y/dpr;
  float R = clamp(H*.062, 34., 62.);
  vec3 s = cylinder(px, H*.845, R, spin, 0.);
  vec3 b = cylinder(px, H*.155, R, spin, 0.); if(b.z > s.z) s = b;
  vec3 m = cylinder(px, H*.50, R*.62, -spin*1.6, 1.); if(m.z > s.z) s = m;
  float pitch = 3.1, aa = clamp(1.76/(pitch*dpr),.05,.5);
  float k = plate(clamp(s.x,0.,1.), px, pitch, .7854, aa);
  float rd = plate(s.y, px+vec2(.6,-.4), pitch, .2618, aa);
  float solid = step(.999, s.z);
  vec3 col = mix(paper, paper*red, rd);
  col = mix(col, ink, k*.965);
  float al = max(solid, k*step(.01,s.z));
  o = vec4(col*al, al);
}`

export function mountRollers(canvas: HTMLCanvasElement): { draw: (spin: number) => void; destroy: () => void } {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false })
  if (!gl) throw new Error('Trình duyệt không hỗ trợ WebGL2')
  const prog = program(gl, FRAG)
  quad(gl)
  gl.useProgram(prog)
  const u = (n: string) => gl.getUniformLocation(prog, n)
  gl.uniform3f(u('paper'), ...INK.paper); gl.uniform3f(u('ink'), ...INK.ink); gl.uniform3f(u('red'), ...INK.red)
  const size = u('size'), ratio = u('dpr'), spinAt = u('spin')
  return {
    draw(spin) {
      const dpr = Math.min(devicePixelRatio || 1, 2)
      const W = Math.max(1, Math.round(canvas.clientWidth * dpr)), H = Math.max(1, Math.round(canvas.clientHeight * dpr))
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H) }
      gl.uniform2f(size, W, H); gl.uniform1f(ratio, dpr); gl.uniform1f(spinAt, spin)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    destroy: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  }
}
