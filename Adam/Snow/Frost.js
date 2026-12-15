// Christmas Mode's corner frost, adapted from Frostline by Yorben Vander Sleyen.
// MIT license in LICENSE.txt. Allocate a WebGL context only after three idle minutes.
const vertex=`#version 300 es
out vec2 uv;
void main() {
    vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    uv = vec2(p.x, 1.0 - p.y);
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
const fragment=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 fragColor;
uniform vec2 res;
uniform float amount, time;

float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
               mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
    float a = 0.5, s = 0.0;
    for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; }
    return s;
}

void main() {
    vec2 p = uv * res;
    float m = min(res.x, res.y);
    vec2 c = vec2(p.x < res.x * 0.5 ? 0.0 : res.x, p.y < res.y * 0.5 ? 0.0 : res.y);
    vec2 v = p - c;
    float r = length(v) / m;
    vec2 q = min(p, res - p) / m;
    float edgeD = min(q.x, q.y);
    float reach = amount * 0.32;
    // Cheap reject before the noise: far from every corner and edge.
    if (r > reach + 0.08 && edgeD > amount * 0.035 + 0.03) { fragColor = vec4(0.0); return; }
    float n = fbm(p / 85.0);
    float rr = r + (n - 0.5) * 0.14;
    float cornerMask = 1.0 - smoothstep(reach * 0.62, reach, rr);
    float edgeReach = amount * 0.03;
    float edgeMask = 1.0 - smoothstep(edgeReach * 0.3, edgeReach + 0.004, edgeD + (n - 0.5) * 0.025);
    float mask = max(cornerMask, edgeMask * 0.8);
    if (mask <= 0.002) { fragColor = vec4(0.0); return; }

    // Ice needles radiating from the corner, feathery dendrites, fine detail.
    float ang = atan(v.y, v.x);
    float lr = log(length(v) + 12.0);
    float nd = vnoise(vec2(ang * 34.0, lr * 2.2)) * 0.65 + vnoise(vec2(ang * 90.0, lr * 5.0)) * 0.35;
    float needles = pow(1.0 - abs(nd * 2.0 - 1.0), 12.0);
    vec2 wp = p / 26.0 + vec2(fbm(p / 64.0), fbm(p / 64.0 + 7.3)) * 2.2;
    float f = fbm(wp);
    float feathers = pow(1.0 - abs(f * 2.0 - 1.0), 11.0);
    float fine = pow(1.0 - abs(vnoise(p / 2.6 + f * 3.0) * 2.0 - 1.0), 16.0);
    float dense = 1.0 - smoothstep(0.0, max(reach, 0.001), rr);
    float haze = 0.04 + 0.16 * dense * dense;
    float a = mask * (haze + 0.38 * feathers + 0.28 * needles * (0.3 + dense) + 0.10 * fine);
    vec3 col = mix(vec3(0.78, 0.89, 1.0), vec3(1.0), clamp(feathers + needles * 0.6 + fine, 0.0, 1.0));
    float g = hash12(floor(p / 2.5));
    float glint = step(0.994, g) * pow(max(0.0, sin(time * (0.8 + g * 2.0) + g * 40.0)), 16.0) * mask;
    col += glint * 1.2;
    a = clamp(a + glint * 0.5, 0.0, 0.6);
    fragColor = vec4(min(col, vec3(1.0)) * a, a);
}
`;

export function createFrost(snow,signal) {
  const canvas=document.createElement("canvas"),
    gl=canvas.getContext("webgl2",{antialias:false,depth:false,powerPreference:"low-power"});
  if (!gl) return null;
  const program=gl.createProgram();
  for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const res=gl.getUniformLocation(program,"res"),strength=gl.getUniformLocation(program,"amount"),
    clock=gl.getUniformLocation(program,"time");
  canvas.style.cssText=snow.style.cssText;
  canvas.setAttribute("aria-hidden","true");
  canvas.id="christmasFrost";
  snow.before(canvas);
  signal.addEventListener("abort",()=>{
    canvas.remove();
    gl.deleteProgram(program);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  },{once:true});
  return {canvas,paint(w,h,amount,time) {
    const width=Math.ceil(w*.75),height=Math.ceil(h*.75);
    if (canvas.width!==width || canvas.height!==height) {
      canvas.width=width;
      canvas.height=height;
      gl.viewport(0,0,width,height);
    }
    canvas.style.top=snow.style.top;
    canvas.style.left=snow.style.left;
    canvas.style.width=w+"px";
    canvas.style.height=h+"px";
    gl.uniform2f(res,w,h);
    gl.uniform1f(strength,amount);
    gl.uniform1f(clock,time%4096);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }};
}
