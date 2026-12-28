/* Wasser: ein Rinnsal mit Perlen als Höhenfeld, gerechnet auf der Grafikkarte.
   Die Oberfläche bricht das Foto der Wohnung (links geputzt, rechts schmutzig), spiegelt das Fenster und wirft einen Schatten.
   Gibt eine Leinwand zurück, die auf die untere Lage gemalt wird; ohne WebGL zeichnet buehne.js die einfache Fassung. */
window.WASSER = (N, V) => {
"use strict";
const c = document.createElement("canvas"), g = c.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false }); if (!g) return null;
const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const fs = `precision highp float;
uniform vec2 uR,uO;uniform float uD,uT,uDir,uH,uF,uX,uK,uB,uG;uniform vec3 uM;uniform vec2 uW;uniform sampler2D uN,uV;uniform vec4 uP[14];
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float kante(float y){float k=y/uH;return uX+uDir*(sin(y*.021+uT*1.1)*3.2+sin(y*.0087-uT*.7)*5.+sin(k*3.1)*4.+sin(y*.083+uT*.6)*1.1)*uF;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float feld(vec2 q){                                                   // Abstand zur Wasseroberfläche in Punkten, innen negativ
  float a=n1(q.y*.011-uT*.10),b=n1(q.y*.034+7.-uT*.16),e=n1(q.y*.006+31.);
  float w=uK*(7.+19.*a*a+7.*b);w*=mix(.42,1.,smoothstep(.22,.55,e));
  float x=(kante(q.y)-q.x)*uDir,d=abs(x-w*.5)-w*.5;
  for(int i=0;i<14;i++){vec4 t=uP[i];if(t.z>0.){vec2 v=(q-t.xy)/vec2(1.,t.w);float o=atan(v.y,v.x);float r=t.z*(1.+.07*sin(o*2.+t.x)+.05*sin(o*3.+t.y*.1));d=smin(d,length(v)-r,uK*11.);}}
  if(x>-2.&&x<uK*105.){                                              // feine Perlen, dichter an der Kante
    float z=uK*15.;vec2 c0=floor(q/z);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 id=c0+vec2(float(i),float(j));float r=h2(id+3.1);vec2 m=(id+.2+.6*vec2(h2(id),h2(id+9.7)))*z;float nah=1.-clamp((kante(m.y)-m.x)*uDir/(uK*100.),0.,1.);if(r<.05+.30*nah*nah&&abs(m.y-uG)>17.)d=min(d,length((q-m)/vec2(1.,1.15))-uK*(.8+3.1*h2(id+5.5)*h2(id+2.2)));}
  }
  return d;}
float hoehe(vec2 q){float d=feld(q);float R=uK*10.;float u=clamp(1.+d/R,0.,1.);return d>=0.?0.:R*sqrt(max(1.-u*u,0.));}
vec3 raum(vec2 s){vec2 w=vec2((s.x-uM.y)/uM.x,(s.y-uM.z)/uM.x)/uW;w=clamp(w,.001,.999);float l=(kante(s.y)-s.x)*uDir;vec3 a=texture2D(uN,w).rgb,b=texture2D(uV,w).rgb*mix(vec3(1.),vec3(.59,.49,.39),.30*uB);return mix(b,a,smoothstep(-1.,1.,l));}
void main(){
  vec2 q=uO+vec2(gl_FragCoord.x,uR.y*uD-gl_FragCoord.y)/uD;float d=feld(q);
  if(d>uK*16.){gl_FragColor=vec4(0.);return;}
  float aa=1.-smoothstep(-1.1,.7,d);
  vec2 lq=q-vec2(4.5,5.5)*uK;float ds=feld(lq);float sch=.30*(1.-smoothstep(-uK*7.,uK*5.,ds));sch*=1.-aa;          // Schatten, vom Fenster weg
  float licht=.35*(1.-smoothstep(0.,uK*5.,abs(feld(q-vec2(2.,2.5)*uK)+uK*3.)))*(1.-aa);                            // gebündeltes Licht im Schatten
  vec3 col=vec3(0.);
  if(aa>0.){
    float e=1.8;float hx=hoehe(q+vec2(e,0.))-hoehe(q-vec2(e,0.)),hy=hoehe(q+vec2(0.,e))-hoehe(q-vec2(0.,e));vec3 n=normalize(vec3(-hx/(2.*e),-hy/(2.*e),1.));float st=1.-n.z;
    float gr=n1(q.y*.05+uT*.3)*.5+.5;vec2 bre=-n.xy*uK*(24.+40.*st);
    col=vec3(raum(q+bre*.93).r,raum(q+bre).g,raum(q+bre*1.08).b);
    vec2 L=normalize(vec2(-.86,-.5));float hin=dot(n.xy,L);
    col*=1.-.62*smoothstep(.15,.95,hin)*st*1.4;                       // dunkler Saum auf der Lichtseite
    col+=vec3(1.,.93,.80)*smoothstep(.10,.85,-hin)*(.10+.42*st)*gr;  // das Licht sammelt sich gegenüber
    vec3 r=reflect(vec3(0.,0.,-1.),n);float fx=smoothstep(-.93,-.86,r.x)*(1.-smoothstep(-.50,-.40,r.x)),fy=smoothstep(-.62,-.52,r.y)*(1.-smoothstep(.22,.34,r.y)),sp=1.-(1.-smoothstep(.0,.035,abs(r.x+.69)))*.8;sp*=1.-(1.-smoothstep(.0,.03,abs(r.y+.08)))*.8;
    float fr=.05+.95*pow(st,3.);col=mix(col,vec3(.36,.31,.26),fr*.55);col+=vec3(1.,.985,.95)*fx*fy*sp*.62*gr;            // Fensterkreuz als Glanz
    col+=vec3(1.,.99,.96)*pow(max(dot(n,normalize(vec3(-.62,-.44,.65))),0.),46.)*.55;
    col=col*1.02+.012;col=mix(col,1.-exp(-col*1.25-.12),smoothstep(.72,1.25,col));                                   // weiche Schulter statt hartem Weiss
  }
  vec4 unten=vec4(vec3(1.,.92,.78)*licht*.5,max(sch*.9,licht*.5));
  gl_FragColor=vec4(mix(unten.rgb,col,aa),mix(unten.a,1.,aa));}`;
const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) { console.warn("Wasser: " + g.getShaderInfoLog(o)); return null; } return o; };
const a = sh(g.VERTEX_SHADER, vs), b = sh(g.FRAGMENT_SHADER, fs); if (!a || !b) return null;
const P = g.createProgram(); g.attachShader(P, a); g.attachShader(P, b); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) return null; g.useProgram(P);
g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const l = g.getAttribLocation(P, "p"); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
const U = {}; ["uR", "uO", "uD", "uT", "uDir", "uH", "uF", "uX", "uK", "uB", "uG", "uM", "uW", "uN", "uV", "uP"].forEach((n) => U[n] = g.getUniformLocation(P, n));
const tex = (img, i) => { const k = document.createElement("canvas"); k.width = 1600; k.height = 1073; const x = k.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(img, 0, 0, 1600, 1073); const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, k); for (const [p, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, p, v); return t; };
let tN, tV, wohn = null; try { tN = tex(N, 0); tV = tex(V, 1); } catch (e) { return null; } g.uniform1i(U.uN, 0); g.uniform1i(U.uV, 1); g.uniform2f(U.uW, 2528, 1696);
const paar = (i, t) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); }, perl = new Float32Array(56);
return {
  /* X Kante, dir Seite, m Abbildung Welt zu Bildschirm, tropfen [[x, y, r, streck]], paarW: der möblierte Raum kommt über die leere Wohnung */
  male(ctx, { X, dir, zeit, VH, F, K, D, s, ox, oy, tropfen, paarW, G }) {
    const links = Math.floor(X - (dir > 0 ? 118 * K : 34)), B = Math.ceil(118 * K + 34), pb = Math.round(B * D), ph = Math.round(VH * D); if (g.isContextLost()) return false;
    if (c.width !== pb || c.height !== ph) { c.width = pb; c.height = ph; } g.viewport(0, 0, pb, ph);
    if (paarW) { if (!wohn) wohn = tex(paarW, 2); paar(0, wohn); paar(1, tN); } else { paar(0, tN); paar(1, tV); }
    g.uniform2f(U.uR, pb / D, ph / D); g.uniform2f(U.uO, links, 0); g.uniform1f(U.uD, D); g.uniform1f(U.uT, zeit % 1000); g.uniform1f(U.uDir, dir); g.uniform1f(U.uH, VH); g.uniform1f(U.uF, F); g.uniform1f(U.uX, X); g.uniform1f(U.uK, K); g.uniform1f(U.uB, paarW ? 0 : 1); g.uniform1f(U.uG, G); g.uniform3f(U.uM, s, ox, oy);
    perl.fill(0); tropfen.slice(0, 14).forEach((t, i) => perl.set(t, i * 4)); g.uniform4fv(U.uP, perl);
    g.drawArrays(g.TRIANGLES, 0, 3); ctx.drawImage(c, links, 0, B, VH); return true;
  },
};
};
