// Agua con WebGL: refracción y cáusticas (0), reflejo desde una línea (1) y rayos bajo el agua (2).
// Recibe un canvas y devuelve otro. Si no hay WebGL devuelve el mismo, sin efecto.
const VERTICE = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0,1);}';
const FRAGMENTO = `precision highp float;
varying vec2 v; uniform sampler2D s; uniform vec2 r; uniform float t,f,modo,h,luz; uniform vec3 tinte;
float az(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);
  return mix(mix(az(i),az(i+vec2(1,0)),q.x),mix(az(i+vec2(0,1)),az(i+vec2(1,1)),q.x),q.y);}
float ola(vec2 p){return n(p+vec2(t*.35,t*.22))+.5*n(p*2.1-vec2(t*.5,-t*.3));}
float red(vec2 p){ // malla de luz: crestas finas de dos ruidos deformados
  p+=.55*vec2(n(p*1.3+t*.45),n(p*1.3-t*.4+7.));
  float a=1.-abs(2.*n(p*1.7+t*.25)-1.),b=1.-abs(2.*n(p*1.9-t*.3+3.7)-1.);
  return pow(a,9.)+pow(b,9.)+1.6*pow(a*b,5.);}
void main(){
  vec2 k=vec2(1.,r.y/r.x), p=v*k; vec3 c;
  if(modo<.5){
    float e=.03; vec2 q=p*5.; float o=ola(q);
    vec2 g=vec2(ola(q+vec2(e,0))-o,ola(q+vec2(0,e))-o)/e;
    vec2 d=g*.0065*f; vec2 a=v+d/k;
    c=vec3(texture2D(s,a+d*.12).r,texture2D(s,a).g,texture2D(s,a-d*.12).b);
    c*=mix(vec3(1),tinte,.35); c*=.86+.1*o;
    float l=dot(c,vec3(.3,.6,.1)); c+=luz*vec3(.75,1.,.95)*red(p*3.6+g*.05)*(.07+.34*smoothstep(.1,.55,l)); // los azulejos negros casi no brillan
    vec2 w=v-.5; c*=1.-.55*dot(w,w);
  } else if(modo<1.5){
    if(v.y<h){c=texture2D(s,v).rgb;}
    else{
      float d=(v.y-h)*k.y, z=1./(d+.05);
      float a=n(vec2(p.x*5.,z*2.4+t*1.1))-.5, b=n(vec2(p.x*13.-t*.6,z*6.+t*1.7))-.5;
      vec2 q=vec2(v.x+(a*.05+b*.022)*(.25+d*2.2)*f, h-(v.y-h)*.92-abs(a)*.03*f*d);
      c=texture2D(s,clamp(q,.002,.998)).rgb*tinte;
      c*=1.-.55*smoothstep(0.,.55,d);
      float br=pow(n(vec2(p.x*9.+a*3.,z*9.+t*1.3)),7.); c+=luz*br*(1.-smoothstep(.0,.6,d))*.55;
      c+=luz*.25*exp(-d*70.);
    }
  } else {
    float o=ola(p*4.); vec2 d=vec2(o-.75,ola(p*4.+9.)-.75)*.012*f;
    c=texture2D(s,v+d).rgb;
    vec2 q=vec2(p.x-.62,p.y+.5); float an=atan(q.x,q.y);
    float ray=pow(n(vec2(an*11.+t*.16,t*.2)),2.)*.8+pow(n(vec2(an*27.-t*.22,3.+t*.15)),3.)*.7;
    c+=tinte*ray*luz*exp(-p.y*.95);
    c+=vec3(.8,1.,1.)*red(vec2(p.x*3.,p.y*9.))*luz*.6*exp(-p.y*9.);
  }
  gl_FragColor=vec4(c,1);
}`;

let lienzo, gl, u;
function preparar() {
  lienzo = document.createElement('canvas');
  gl = lienzo.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return;
  const prog = gl.createProgram();
  for (const [tipo, codigo] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, FRAGMENTO]]) {
    const sh = gl.createShader(tipo); gl.shaderSource(sh, codigo); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(sh)); gl = null; return; }
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  u = Object.fromEntries(['r', 't', 'f', 'modo', 'h', 'luz', 'tinte'].map((k) => [k, gl.getUniformLocation(prog, k)]));
}

export function agua(fuente, { modo, t, fuerza = 1, linea = 0, luz = 1, tinte = [1, 1, 1] }) {
  if (!lienzo || gl?.isContextLost()) preparar();
  if (!gl) return fuente;
  const { width: W, height: H } = fuente;
  if (lienzo.width !== W || lienzo.height !== H) { lienzo.width = W; lienzo.height = H; }
  gl.viewport(0, 0, W, H);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, fuente);
  gl.uniform2f(u.r, W, H); gl.uniform1f(u.t, t + 20); gl.uniform1f(u.f, fuerza); gl.uniform1f(u.modo, modo);
  gl.uniform1f(u.h, linea); gl.uniform1f(u.luz, luz); gl.uniform3f(u.tinte, ...tinte);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  return lienzo;
}
