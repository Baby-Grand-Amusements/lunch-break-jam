// The light you see. The ground, walls, roofs and people all run this same test:
// walk from the point towards the sun, tile by tile, and ask if a building is in the way.
// It is the rule in sim.js (`hit`), in GLSL. There are no shadow maps, so there is nothing to disagree.
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Vector4, Vector3 } from '@babylonjs/core/Maths/math.vector'
import { ShaderStore } from '@babylonjs/core/Engines/shaderStore'

// Buildings are drawn at VS tiles per storey, and the sun is lowered to match,
// so ground shadows land exactly where the rules put them.
export const VS = 0.56, RECTS = 12

ShaderStore.ShadersStore.townVertexShader = `
precision highp float;
attribute vec3 position; attribute vec3 normal; attribute vec4 color;
uniform mat4 world; uniform mat4 viewProjection;
varying vec3 vP; varying vec3 vN; varying vec4 vC; varying vec3 vA;
void main(){
  vec4 w = world * vec4(position,1.);
  vP = w.xyz; vN = mat3(world) * normal; vC = color; vA = world[3].xyz;
  gl_Position = viewProjection * w;
}`

ShaderStore.ShadersStore.townFragmentShader = `
precision highp float;
varying vec3 vP; varying vec3 vN; varying vec4 vC; varying vec3 vA;
uniform vec4 H[21];
uniform vec4 beams[${RECTS}]; uniform vec4 sheets[${RECTS}]; uniform vec4 smokes[${RECTS}];
uniform vec4 sun;      // to-sun x, to-sun y, tan, day strength
uniform vec4 sunCol; uniform vec4 skyCol;
uniform vec4 mode;     // x: 0 ground 1 building 2 person, y: ghost, z: glow, w: debug
uniform vec4 hover;    // tile x, y, kind, time
uniform float samples; uniform vec4 cnt; uniform vec4 lamps[6];

float hAt(vec2 c){
  if(c.x<0.||c.y<0.||c.x>8.||c.y>8.) return 0.;
  int i = int(c.y*9.+c.x+.5); int q = i/4; int r = i-q*4;
  vec4 v = H[q];
  return r==0?v.x:r==1?v.y:r==2?v.z:v.w;
}
bool inR(vec4 r, vec2 p){ return p.x>=r.x&&p.y>=r.y&&p.x<r.z&&p.y<r.w; }
float march(vec3 p){
  vec2 d = sun.xy; d += vec2(abs(d.x)<1e-5?1e-5:0., abs(d.y)<1e-5?1e-5:0.);
  vec2 c = floor(p.xy), st = sign(d), inv = 1./d;
  vec2 tm = (c + max(st,0.) - p.xy)*inv, td = abs(inv);
  float t = 0.;
  for(int i=0;i<18;i++){
    float z = p.z + t*sun.z;
    if(z > 6.) return 1.;
    if(z < hAt(c)-.004) return 0.;
    if(tm.x<tm.y){ t=tm.x; tm.x+=td.x; c.x+=st.x; } else { t=tm.y; tm.y+=td.y; c.y+=st.y; }
  }
  return 1.;
}
float litAt(vec3 p){
  float l = sun.w > 0. ? march(p) : 0.;
  for(int i=0;i<${RECTS};i++) if(float(i)<cnt.z && inR(smokes[i],p.xy)) l = 0.;
  for(int i=0;i<${RECTS};i++) if(float(i)<cnt.x && inR(beams[i],p.xy)) l = 1.;
  if(p.z<.3) for(int i=0;i<${RECTS};i++) if(float(i)<cnt.y && inR(sheets[i],p.xy)) l = 0.;
  return l;
}
float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }

void main(){
  vec3 n = normalize(vN);
  vec3 g = vec3(vP.x+4.5, vP.z+4.5, vP.y/${VS.toFixed(3)});
  vec3 a = vec3(vA.x+4.5, vA.z+4.5, 0.);
  vec3 alb = vC.rgb;
  float lit, ao = 1., beam = 0.;
  if(mode.x > 1.5){ lit = litAt(a); }
  else {
    vec3 q = g + vec3(n.x,n.z,0.)*.004;
    if(n.y > .9) q.z = max(0., q.z);
    if(samples > 1.5 && mode.w < .5){
      vec3 dx = dFdx(g)*.25, dy = dFdy(g)*.25;
      lit = (litAt(q+dx*1.5+dy*.5)+litAt(q-dx*1.5-dy*.5)+litAt(q+dy*1.5-dx*.5)+litAt(q-dy*1.5+dx*.5))*.25;
    } else lit = litAt(q);
  }
  for(int i=0;i<${RECTS};i++) if(float(i)<cnt.x && inR(beams[i],g.xy)) beam = 1.;
  if(mode.w > .5){ gl_FragColor = vec4(vec3(lit),1.); return; }

  bool board = g.x>0.&&g.y>0.&&g.x<9.&&g.y<9.;
  if(mode.x < .5 && n.y > .9 && board && vP.y > -.02){
    vec2 c = floor(g.xy), f = fract(g.xy);
    vec2 e = min(f,1.-f);
    bool sq = abs(c.x-4.)<1.5&&abs(c.y-4.)<1.5;
    // cobbles
    vec2 k = g.xy*(sq?6.:7.); k.x += step(1.,mod(k.y,2.))*.5;
    vec2 kf = abs(fract(k)-.5);
    float joint = smoothstep(.5,.40,max(kf.x,kf.y));
    alb *= .955 + .045*joint + (hash(floor(k)+c*.1)-.5)*.055 + (noise(g.xy*1.7)-.5)*.07;
    float line = smoothstep(.0,.022,min(e.x,e.y));
    alb *= mix(.90,1.,line);
    // soft contact shade where walls meet the street
    float hl=hAt(c+vec2(-1,0)),hr=hAt(c+vec2(1,0)),hd=hAt(c+vec2(0,-1)),hu=hAt(c+vec2(0,1));
    float w=.16;
    if(hl>.5) ao*=mix(.78,1.,smoothstep(0.,w,f.x)); if(hr>.5) ao*=mix(.78,1.,smoothstep(0.,w,1.-f.x));
    if(hd>.5) ao*=mix(.78,1.,smoothstep(0.,w,f.y)); if(hu>.5) ao*=mix(.78,1.,smoothstep(0.,w,1.-f.y));
    if(c.x==hover.x&&c.y==hover.y&&hover.z>0.){
      float b = 1.-smoothstep(.03,.07,min(e.x,e.y));
      vec3 hc = hover.z>1.5?vec3(.85,.25,.2):vec3(1.,.78,.25);
      alb = mix(alb,hc,.18+.75*b);
    }
  } else if(mode.x < .5) alb *= .93+.14*noise(g.xy*2.3+g.z*3.);

  float ndl = mode.x>1.5 ? .9 : max(0., dot(n, normalize(vec3(sun.x,sun.z*.9+.25,sun.y))));
  if(n.y>.9) ndl = max(ndl,.88);
  float day = sun.w;
  vec3 amb = skyCol.rgb*(.66+.34*n.y + .10*n.x - .06*n.z)*ao;
  vec3 col = alb*(amb + sunCol.rgb*lit*ndl*mix(1.,ao,.3));
  if(beam>0.) col += alb*vec3(.20,.15,.03)*lit;
  for(int i=0;i<6;i++) if(lamps[i].w>0.){ vec3 q=vP-lamps[i].xyz; col += alb*vec3(1.,.60,.26)*lamps[i].w*exp(-dot(q,q)*1.15); }
  // windows
  col = mix(col, vC.rgb*1.15, vC.a*mode.z);
  if(mode.y>.5){ float s = step(.5,fract((gl_FragCoord.x+gl_FragCoord.y)/14.)); col = mix(col, vec3(1.,.86,.45), .16+.14*s); }
  float r = length(vP.xz); col = mix(col, skyCol.rgb*1.25, smoothstep(8.5,16.,r));
  gl_FragColor = vec4(pow(clamp(col,0.,1.),vec3(.95)),1.);
}`

export class TownMaterial {
  constructor(scene) {
    this.H = new Array(84).fill(0)
    this.mats = ['ground', 'building', 'person', 'ghost'].map((n, i) => {
      const m = new ShaderMaterial('town-' + n, scene, 'town', {
        attributes: ['position', 'normal', 'color'],
        uniforms: ['world', 'viewProjection', 'H', 'beams', 'sheets', 'smokes', 'sun', 'sunCol', 'skyCol', 'mode', 'hover', 'samples', 'cnt', 'lamps'],
      })
      m.backFaceCulling = true
      m._kind = Math.min(i, i === 3 ? 1 : i); m._ghost = i === 3 ? 1 : 0
      return m
    });
    [this.ground, this.building, this.person, this.ghost] = this.mats
    this.v = { sun: new Vector4(), sunCol: new Vector4(1, 1, 1, 1), skyCol: new Vector4(.5, .5, .7, 1), hover: new Vector4(-1, -1, 0, 0) }
    this.glow = .35; this.debug = 0; this.samples = 4
    this.setRects([], [], []); this.setLamps([])
  }
  setLamps(l) { this.lamps = []; for (let i = 0; i < 6; i++) this.lamps.push(...(l[i] || [0, 0, 0, 0])) }
  setHeights(bs) { this.H.fill(0); for (const b of bs) this.H[b.y * 9 + b.x] = b.h }
  setRects(beams, sheets, smokes) {
    const pack = l => { const a = []; for (let i = 0; i < RECTS; i++) a.push(...(l[i] || [-99, -99, -99, -99])); return a }
    this.cnt = new Vector4(beams.length, sheets.length, smokes.length, 0); this.beams = pack(beams); this.sheets = pack(sheets); this.smokes = pack(smokes)
  }
  apply() {
    for (const m of this.mats) {
      m.setArray4('H', this.H); m.setArray4('lamps', this.lamps); m.setArray4('beams', this.beams); m.setArray4('sheets', this.sheets); m.setArray4('smokes', this.smokes)
      m.setVector4('sun', this.v.sun); m.setVector4('sunCol', this.v.sunCol); m.setVector4('skyCol', this.v.skyCol); m.setVector4('hover', this.v.hover)
      m.setVector4('mode', new Vector4(m._kind, m._ghost, this.glow, this.debug)); m.setVector4('cnt', this.cnt); m.setFloat('samples', this.samples)
    }
  }
}
