// The two pictures drawn by the graphics card: the black hole and the hole in the page. WebGL, no library.
// Both are transparent where nothing happens, so they sit on the page in light and dark.
const NOISE = `precision highp float;varying vec2 v;uniform vec2 res;uniform float time,k,paper;uniform vec2 c0;uniform vec3 pcol;uniform sampler2D t;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){s+=a*vn(p);p=m*p;a*=.5;}return s;}
`;
// Light rays are bent step by step around the hole (Schwarzschild null geodesics, in units of its radius); those that get
// past land on the table behind it, whose lines are the texture t. k: size, 0 to 1.
const HOLE = NOISE + `
vec3 disk(vec2 p){float r=length(p),a=atan(p.y,p.x)-time*2.6/pow(r,1.5)*2.;float n=fbm(vec2(r*5.,a*1.6))*.75+fbm(vec2(r*15.,a*3.2))*.45;float f=smoothstep(1.9,2.4,r)*smoothstep(7.,2.6,r);float d=pow(1.+.55*(-p.y/r),3.);
return mix(vec3(1.,.36,.08),vec3(1.,.9,.72),clamp(n*f*d*.9,0.,1.))*n*n*f*d*6.;}
void main(){float u=13.2/max(k,.02);vec2 pp=vec2(v.x*res.x/res.y,v.y),p=(pp-c0)*u;float b0=length(p);
if(b0>15.){vec4 q=texture2D(t,v);gl_FragColor=q*1.;return;}
vec3 ro=vec3(p,9.),rd=vec3(0.,0.,-1.);vec3 l=cross(ro,rd);float h2=dot(l,l);vec3 col=vec3(0.);float tr=1.,cap=0.;vec2 hit=p;
vec3 nn=normalize(vec3(-.16+.05*sin(time*.5),.95,.30)),ax=normalize(cross(nn,vec3(1.,0.,0.))),ay=cross(nn,ax);float od=dot(ro,nn);
for(int i=0;i<230;i++){float r2=dot(ro,ro),r=sqrt(r2);if(r<1.){cap=1.;break;}float dt=clamp(.085*r,.03,.55);rd+=-1.5*h2*ro/(r2*r2*r)*dt;ro+=rd*dt;float d1=dot(ro,nn);
if(d1*od<0.){vec3 q=ro-rd*dt*(d1/(d1-od));vec3 e=disk(vec2(dot(q,ay),dot(q,ax)));col+=tr*e;tr*=clamp(1.-.6*max(e.r,e.g),0.,1.);}od=d1;if(ro.z<-4.2||r>30.){hit=ro.xy;break;}}
hit=mix(hit,p,smoothstep(9.,15.,b0));vec2 uv=(hit/u+c0);uv.x*=res.y/res.x;vec4 b=texture2D(t,uv);if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)b=vec4(0.);
float dark=(1.-smoothstep(0.,1.25,b0/5.8))*.92;col=col/(1.+col*.35);float ea=clamp(max(col.r,max(col.g,col.b)),0.,1.);
vec4 o=mix(b*(1.-dark)+vec4(0.,0.,0.,dark*(1.-b.a*(1.-dark))),vec4(0.,0.,0.,1.),cap);o*=mix(tr,1.,cap);o.a=max(o.a,cap);gl_FragColor=vec4(min(o.rgb+col,1.),clamp(max(o.a,ea),0.,1.));}`;
// The page, torn: paper fibres at the edge, cracks, and a sky far behind it. k: size, 0 to 1.
const TEAR = NOISE + `
float R(vec2 p){float a=atan(p.y,p.x);vec2 n=vec2(cos(a),sin(a));return (.34+.12*(vn(n*1.7+9.)-.5)+.15*(vn(n*4.+3.)-.5)+.06*(vn(n*13.)-.5)+.014*(vn(n*50.)-.5))*k;}
vec3 sky(vec2 p){vec2 q=p+vec2(time*.012,0.);float n=fbm(q*2.2+fbm(q*3.)*1.3),m=fbm(q*3.4+7.);vec3 c=vec3(.006,.008,.02);c+=vec3(.55,.12,.32)*pow(smoothstep(.36,.8,n),1.6)*1.7;c+=vec3(.08,.28,.62)*pow(smoothstep(.36,.85,m),1.5)*2.;c+=vec3(1.,.72,.42)*pow(smoothstep(.5,.9,n*m*2.1),2.)*1.3;
for(int i=0;i<3;i++){float f=float(i),s=46.+f*46.;vec2 g=(p+vec2(time*(.022-.006*f),0.))*s,j=floor(g);float h=h1(j+f*17.);if(h>.955){float d=length(fract(g)-.5);c+=exp(-d*d*mix(26.,70.,h1(j)))*mix(vec3(1.,.8,.6),vec3(.7,.85,1.),h1(j+3.))*(h1(j+5.)*1.7+.4)*(.75+.25*sin(time*3.+h*900.));}}return c;}
void main(){vec2 pp=vec2(v.x*res.x/res.y,v.y),p=pp-c0;float r=length(p),a=atan(p.y,p.x),d=r-R(p);vec4 o=texture2D(t,v);
float sh=(1.-smoothstep(0.,.13,length(p+vec2(-.01,.022))-R(p+vec2(-.01,.022))))*.42*step(.001,k);o=o*(1.-sh)+vec4(0.,0.,0.,sh);
float ck=0.;for(int i=0;i<9;i++){float f=float(i),an=f*.72+.35*h1(vec2(f,3.)),w=.24*(fbm(vec2(r*14.,f))-.5),da=atan(sin(a-an-w),cos(a-an-w)),l=(.09+.17*h1(vec2(f,9.)))*k;ck=max(ck,smoothstep(.0035,0.,abs(da)*r-.0024*(1.-d/l))*step(d,l)*step(0.,d));}
o=mix(o,vec4(vec3(.10,.085,.075)*(1.-paper)+vec3(.75)*paper,1.),ck*.9);
float rim=(.022+.03*vn(vec2(cos(a),sin(a))*4.+2.))*k,fib=fbm(vec2(a*30.,r*60.));if(d<rim)o=vec4(mix(pcol*.86,vec3(1.),fib*(1.-.6*paper))*(.70+.45*smoothstep(0.,max(rim,.0001),d)),1.);
if(d<0.)o=vec4(sky(p*1.25+vec2(3.,1.))*(1.-.78*smoothstep(-.07,0.,d)),1.);gl_FragColor=clamp(o,0.,1.);}`;

export function createSpace() {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = {}, make = (n) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, n === 'hole' ? HOLE : TEAR)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return p; };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  return {
    canvas: cv,
    // which: 'hole' | 'tear'; base: a canvas with the table's lines; o: { k, time, x, y (centre, 0 to 1 of the picture), paper [r,g,b] 0..1, dark }
    draw(which, base, w, h, o) {
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const p = prog[which] ??= make(which); gl.useProgram(p); gl.viewport(0, 0, w, h);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, base);
      const U = (n) => gl.getUniformLocation(p, n); gl.uniform2f(U('res'), w, h); gl.uniform1f(U('time'), o.time); gl.uniform1f(U('k'), o.k); gl.uniform2f(U('c0'), o.x * w / h, 1 - o.y); gl.uniform1f(U('paper'), o.dark ? 1 : 0); gl.uniform3f(U('pcol'), ...o.paper);
      gl.drawArrays(gl.TRIANGLES, 0, 3); return cv;
    },
  };
}
