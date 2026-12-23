/* MetraSlate honeycomb world: one WebGL scene behind the page.
 *
 *   var w = new MS.World(canvas, { light: false })
 *   w.set({ fit: 6, tilt: 40, wave: 7, ... })   any of the values in MS.REST; everything on screen follows from them
 *   w.box(x, y, width, height)                   the part of the window the subject should sit in, in CSS pixels
 *   w.spec(index, lit, lift)                     light or raise one cell (cells are numbered outwards from the centre)
 *   w.where(x, y, z)                             where a point of the world is on screen
 *   w.draw(milliseconds)
 *   w.put(cell, lit, lift); w.flush()            light cells from more than one scene at once
 *   w.panel(id, { o, x, y, z, rx, ry, rz, s })   a real product screen standing in the scene, placed in the camera's frame
 *
 * Edit this file by hand; nothing generates it any more.
 *
 * 10,242 cells are drawn as one instanced mesh. The flat comb is an equal-area map of the globe, so it can curl into
 * the globe (curl 0..1) without tearing; from there the cells can fly into the MetraSocial mark (mark 0..1). */
(function () {
  'use strict'
  var MS = window.MS = window.MS || {}, S3 = Math.sqrt(3), N = 10242, IND = 20
  MS.REST = {
    x: 0, y: 0, z: 0, fit: 3, tilt: 0, turn: 0,          // camera: target, radius to show, lean and heading in degrees
    fade: 3,                                             // the comb fades out this many times the shown radius away
    wave: 0, soft: 2, ripple: 0, lift: 0,                // lit disc: radius, width of its front, height of the front, height of lit cells
    fill: 0, ind: 0, mix: 0, sea: 1,                     // neon edge or solid colour; industry colours; mixed for the globe; light over the oceans
    idle: 1, curl: 0, spin: 0, arcs: 0, air: 0, mark: 0, mx: 0, my: 0, ms: .1,
    gx: 0, gy: 0, gz: 1, gs: .7, gtilt: 0, gturn: 0, groll: 0, psi: 0, line: 0, due: 0, ring: 0,
    roll: 0, fov: 30,                                    // camera bank, and lens: a wide lens (60) exaggerates depth
    hx: 0, hy: 0, hr: -9, ha: 0,                         // a ring running out from a landing: centre, radius, height
    tower: 0, tr: 3,                                     // cells grow into columns, clear of the target by tr
    map: 0,                                              // the comb becomes a map of the United States
    open: 0, inside: 0, ghost: 0, gpsi: 150, lim: 0, unc: 0, // gauge taken apart; workings lit; the true-pressure needle; limits and uncertainty on the dial
    flock: 0, dust: 1
  }
  function hsl(L, C, h) { // oklch to sRGB, 0..1
    var a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180), l = Math.pow(L + .3963377774 * a + .2158037573 * b, 3), m = Math.pow(L - .1055613458 * a - .0638541728 * b, 3), s = Math.pow(L - .0894841775 * a - 1.291485548 * b, 3)
    return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(function (v) { v = Math.min(1, Math.max(0, v)); return v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055 })
  }
  // calibration is always the MetraSlate violet; neighbours in the comb get hues far apart
  var HUE = [290, 60, 200, 350, 130, 25, 235, 95, 320, 170, 45, 255, 145, 5, 215, 75, 335, 185, 40, 240], ALT = [0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 1]
  MS.palette = function (light) { return HUE.map(function (h, i) { return i ? (light ? hsl(ALT[i] ? .60 : .68, .17, h) : hsl(ALT[i] ? .64 : .74, .155, h)) : light ? [.431, .322, .902] : [.514, .424, .953] }) }
  MS.css = function (c) { return 'rgb(' + c.map(function (v) { return Math.round(v * 255) }).join(' ') + ')' }

  var PLACE = [
    'attribute vec2 aFlat; attribute vec3 aDir; attribute vec4 aBits; attribute vec3 aMark; attribute vec2 aRand; attribute vec2 aSpec; attribute float aLand; attribute float aMap;',
    'uniform float uR,uCurl,uMark,uWave,uSoft,uRipple,uLift,uFill,uInd,uMix,uSea,uIdle,uTime,uFade,uLight,uTower,uTr,uMap; uniform vec4 uHit; uniform vec3 uTarget,uMarkAt,uPal[' + IND + '],uAxis; uniform float uSpin;',
    'varying float vLit,vFade,vFace; varying vec3 vCol;',
    'vec3 turnBy(vec3 v,vec3 k,float a){return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a));}',
    // gives the cell centre, its up direction and its two sideways directions, plus how lit it is
    'void place(out vec3 at,out vec3 up,out vec3 ex,out vec3 ey,out float size,out float high){',
    '  float th=acos(clamp(aDir.z,-1.,1.)),ph=atan(aDir.y,aDir.x),k=uCurl; vec2 lam=2.*uR*sin(th*.5)*vec2(cos(ph),sin(ph));',
    '  vec2 p=mix(aFlat,lam,smoothstep(0.,1.,k)); float rho=length(p),d0=length(aFlat);',
    '  vec2 dir=rho>1e-4?p/rho:vec2(1.,0.); float t=0.,Rk=1e6;',
    '  if(k>.002){Rk=uR/k;t=2.*asin(min(1.,rho/(2.*Rk)));at=vec3(Rk*sin(t)*dir,Rk*(cos(t)-1.));}else at=vec3(p,0.);',
    '  up=vec3(sin(t)*dir,cos(t)); vec3 rh=vec3(cos(t)*dir,-sin(t)),tv=vec3(-dir.y,dir.x,0.);',
    '  ex=rh*dir.x-tv*dir.y; ey=rh*dir.y+tv*dir.x; float a=aBits.x*k,c=cos(a),s=sin(a); vec3 e=ex*c+ey*s; ey=ey*c-ex*s; ex=e;',
    '  size=mix(1.,aBits.y,k);',
    '  if(k>.5){vec3 mid=vec3(0.,0.,-Rk);at=turnBy(at-mid,uAxis,uSpin)+mid;up=turnBy(up,uAxis,uSpin);ex=turnBy(ex,uAxis,uSpin);ey=turnBy(ey,uAxis,uSpin);}',
    '  float q=(uWave-d0)/uSoft, wave=uWave>0.?smoothstep(0.,1.,q):0., front=uWave>0.?exp(-pow(q-1.1,2.)*1.6)*step(-.6,q):0.;',
    '  wave*=step(-.5,aLand); float lit=wave*mix(1.,aLand>.5?1.:uSea,smoothstep(.3,1.,k)); lit=max(lit,aSpec.x);',
    '  float hd=length(aFlat-uHit.xy)-uHit.z, hit=uHit.w*exp(-hd*hd*.55); lit=max(lit,min(1.,hit*1.6));',
    '  float tw=uTower*smoothstep(uTr,uTr*2.6,length(aFlat-uTarget.xy))*(.15+aRand.x*aRand.x*1.9); lit=max(lit,min(.55,tw*.10)*step(.72,aRand.y));',
    '  lit=max(lit,uMap*aMap*.17);',
    '  high=aSpec.y+uRipple*front+uLift*lit*(.25+.75*aRand.x)+hit*.5+tw+uMap*aMap*.55;',
    '  vec3 col=mix(uPal[0],uPal[int(aBits.z+.5)],uInd); col=mix(col,uPal[int(aBits.w+.5)],uMix);',
    '  float m=0.; if(uMark>0.){m=smoothstep(0.,1.,clamp(uMark*1.7-aRand.y*.7,0.,1.)); float on=step(.5,aMark.z);',
    '    vec3 to=vec3(uMarkAt.xy+aMark.xy*uMarkAt.z,uTarget.z); vec3 gone=at+up*18.*m; vec3 goal=mix(gone,to,on);',
    '    at=mix(at,goal,m)+vec3(0.,0.,sin(3.14159*m)*(10.+16.*aRand.x))*on;',
    '    up=normalize(mix(up,vec3(0.,0.,1.),m)); ex=normalize(mix(ex,vec3(1.,0.,0.),m)); ey=cross(up,ex); size=mix(size,on*uMarkAt.z*.985,m); high*=1.-m;',
    '    vec3 v=mix(uPal[0],mix(vec3(.42,.27,1.),vec3(.80,.72,1.),smoothstep(-80.,70.,aMark.y+aMark.x*-.25)),1.-uLight*.55); vec3 sil=mix(mix(vec3(.62),vec3(.96),.5+.5*sin(aMark.x*.05+aMark.y*.09)),vec3(.16,.14,.22)*(1.+.5*sin(aMark.x*.05+aMark.y*.09)),uLight);',
    '    col=mix(col,aMark.z>1.5?sil:v,m*on); lit=mix(lit,on,m);}',
    '  float idle=uIdle*(.10+.07*sin(uTime*.9+aFlat.x*.53+aFlat.y*.9)+.30*pow(max(0.,cos(aFlat.y*.55-uTime*.55+aFlat.x*.12)),10.));',
    '  vLit=max(lit,idle*(1.-uFill)*(1.-m)*(1.-.85*uMap)); vCol=col;',
    '  float far=length(at.xy-uTarget.xy); vFade=mix(1.-smoothstep(uFade*.45,uFade,far),1.,smoothstep(.0,.4,k))*mix(1.,.30+.70*aMap,uMap);',
    '}'].join('\n')
  var VERT = PLACE + [
    'attribute vec3 position; uniform mat4 viewMatrix,projectionMatrix; uniform vec3 cameraPosition; varying vec2 vLoc; varying float vShade,vPx,vTop; uniform float uPx;',
    'void main(){ vec3 at,up,ex,ey; float size,high; place(at,up,ex,ey,size,high);',
    '  vec3 p=at+(ex*position.x+ey*position.y)*size*.965+up*(position.z>.5?high:-.34*size);',
    '  vec3 eye=normalize(cameraPosition-p); vFace=dot(up,eye); vLoc=position.xy; vTop=step(.5,position.z);',
    '  vec3 L=normalize(vec3(-.45,.65,.8)); vec3 side=normalize(ex*position.x+ey*position.y); vShade=position.z>.5?.80+.26*max(0.,dot(up,L)):.34+.30*max(0.,dot(side,L));',
    '  vec4 v=viewMatrix*vec4(p,1.); vPx=uPx*size/max(.01,-v.z); gl_Position=projectionMatrix*v; }'].join('\n')
  var FRAG = [
    'precision highp float; varying float vLit,vFade,vFace,vShade,vPx,vTop; varying vec3 vCol; varying vec2 vLoc; uniform float uFill,uLight,uMark; uniform vec3 uBg;',
    'void main(){ vec2 a=abs(vLoc); float e=.866-max(a.y,a.x*.866+a.y*.5); float w=max(.022,1.1/max(vPx,1.)); float line=1.-smoothstep(w,w*2.2,e);',
    '  float lit=clamp(vLit,0.,1.),fill=max(uFill,smoothstep(.3,.9,uMark));',
    // resting cell: dark slate or white enamel, one light edge
    '  vec3 base=mix(mix(vec3(.036,.033,.050),vec3(.082,.076,.112),smoothstep(-.9,.9,vLoc.y)),mix(vec3(.925,.915,.965),vec3(.995,.992,1.),smoothstep(-.9,.9,vLoc.y)),uLight);',
    '  vec3 edge=mix(vec3(.20,.17,.33),vec3(.80,.77,.91),uLight);',
    '  vec3 c=mix(base,edge,line*.85);',
    // neon: the edge burns and spills inwards
    '  float spill=exp(-e*5.5); vec3 hot=mix(mix(vCol,vec3(1.),.42),vCol,uLight); vec3 neon=mix(c,mix(vCol,base,.25),spill*lit*mix(.75,.55,uLight)); neon=mix(neon,hot,line*lit);',
    // solid: a glazed tile with a lit top-left bevel
    '  float bev=1.-smoothstep(.05,.17,e); float dir=dot(normalize(vLoc+1e-4),normalize(vec2(-.5,.86))); vec3 tile=vCol*(1.+.10*vLoc.y); tile=mix(tile,mix(tile*.72,mix(tile,vec3(1.),.42),smoothstep(-.4,.7,dir)),bev*smoothstep(3.,9.,vPx));',
    '  vec3 solid=mix(c,tile,lit); c=mix(neon,solid,fill); if(vTop<.5)c=mix(base*.75,vCol*.62,lit*max(fill,.45)); c*=mix(vShade,1.,uLight*.25);',
    '  if(vPx<9.)c=mix(c,mix(base,vCol*.94,lit*max(fill,.6)),(1.-vPx/9.)*.6);',
    '  gl_FragColor=vec4(mix(uBg,c,vFade),1.); }'].join('\n')
  // soft light around lit cells. In dark mode it adds light; in light mode it tints.
  var HVERT = PLACE + [
    'attribute vec3 position; uniform mat4 viewMatrix,projectionMatrix; uniform vec3 cameraPosition; varying vec2 vLoc; varying float vOn;',
    'void main(){ vec3 at,up,ex,ey; float size,high; place(at,up,ex,ey,size,high); vec3 eye=normalize(cameraPosition-at); vFace=dot(up,eye); vLoc=position.xy;',
    '  vOn=vLit*smoothstep(.0,.35,vFace)*vFade; float s=vOn>.13?1.9*size:0.; gl_Position=projectionMatrix*viewMatrix*vec4(at+(ex*position.x+ey*position.y)*s+up*(high+.05),1.); }'].join('\n')
  var HFRAG = 'precision highp float; varying vec2 vLoc; varying float vOn; varying vec3 vCol; uniform float uLight,uFill,uGlow; void main(){ float r=length(vLoc); float a=pow(max(0.,1.-r),1.8)*vOn*uGlow*mix(.62,.20,uFill)*mix(1.,.55,uLight); gl_FragColor=vec4(vCol*a,a*uLight); }'

  function World(canvas, o) {
    var T = window.THREE, me = this; o = o || {}; this.el = canvas; this.s = Object.assign({}, MS.REST); this.b = null; this.quality = 1; this.slow = 0; this.last = 0
    var r = this.r = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.keep }); r.setClearColor(0, 1)
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(30, 1, .1, 2000)
    this.u = { uR: { value: MS.R }, uPx: { value: 1 }, uGlow: { value: 1 }, uBg: { value: new T.Vector3 }, uTarget: { value: new T.Vector3 }, uMarkAt: { value: new T.Vector3 }, uAxis: { value: new T.Vector3(0, Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)) }, uTower: { value: 0 }, uTr: { value: 3 }, uMap: { value: 0 }, uHit: { value: new T.Vector4 }, uTime: { value: 0 }, uLight: { value: 0 }, uPal: { value: [] } }
    ;['curl', 'mark', 'wave', 'soft', 'ripple', 'lift', 'fill', 'ind', 'mix', 'sea', 'idle', 'fade', 'spin'].forEach(function (k) { me.u['u' + k[0].toUpperCase() + k.slice(1)] = { value: 0 } })
    this.cells(); this.gaugeParts(); this.air(); this.arcs(); this.extras(); this.theme(!!o.light); this.size(); window.addEventListener('resize', function () { me.size() })
    // the page's own honeycomb is painted behind this canvas; while the canvas covers the window nobody can see it, so it rests
    var back = document.querySelector('.hc-bg'), hid = false; this.rest = function () { var r = canvas.getBoundingClientRect(), on = canvas.style.opacity === '1' && r.top <= 60 && r.bottom >= window.innerHeight - 1 && r.width >= window.innerWidth - 20; if (back && on !== hid) { hid = on; back.style.visibility = on ? 'hidden' : '' } }
    if (back) { window.addEventListener('scroll', this.rest, { passive: true }); window.addEventListener('resize', this.rest); setInterval(this.rest, 1000) }
  }
  var P = World.prototype
  P.cells = function () {
    var T = window.THREE, raw = atob(MS.cells), dv = new DataView(new ArrayBuffer(raw.length)); for (var i = 0; i < raw.length; i++) dv.setUint8(i, raw.charCodeAt(i))
    var flat = new Float32Array(N * 2), dir = new Float32Array(N * 3), bits = this.bits = new Float32Array(N * 4), mark = new Float32Array(N * 3), rand = new Float32Array(N * 2), land = new Float32Array(N), spec = this.sp = new Float32Array(N * 2), map = new Float32Array(N); this.want = new Float32Array(N * 2); this.used = []; this.flat = flat; this.dir = dir; this.land = land
    for (i = 0; i < N; i++) {
      var o = i * 16, q = dv.getInt8(o), r = dv.getInt8(o + 1), k = dv.getUint8(o + 10), m = dv.getUint8(o + 11), h = Math.sin(i * 12.9898) * 43758.5453
      flat[2 * i] = 1.5 * q; flat[2 * i + 1] = S3 * (r + q / 2)
      for (var j = 0; j < 3; j++) dir[3 * i + j] = dv.getInt16(o + 2 + 2 * j, true) / 32767
      bits[4 * i] = dv.getUint8(o + 8) / 255 * Math.PI / 3 - Math.PI / 6; bits[4 * i + 1] = dv.getUint8(o + 9) / 127; bits[4 * i + 2] = k & 127; bits[4 * i + 3] = m & 63; land[i] = k >> 7
      mark[3 * i] = dv.getInt16(o + 12, true) / 100; mark[3 * i + 1] = dv.getInt16(o + 14, true) / 100; mark[3 * i + 2] = m >> 6; rand[2 * i] = h - Math.floor(h); h = Math.sin(i * 78.233) * 9631.77; rand[2 * i + 1] = h - Math.floor(h)
    }
    if (MS.us) { var on = atob(MS.us.land); for (i = 0; i < N; i++) map[i] = on.charCodeAt(i >> 3) >> (i & 7) & 1 }
    var g = new T.InstancedBufferGeometry, v = [], ix = []; for (j = 0; j < 6; j++) { var x = Math.cos(j * Math.PI / 3), y = Math.sin(j * Math.PI / 3); v.push(x, y, 1) } for (j = 0; j < 6; j++) v.push(v[j * 3], v[j * 3 + 1], 1); for (j = 0; j < 6; j++) v.push(v[j * 3], v[j * 3 + 1], 0)
    ix.push(0, 1, 2, 0, 2, 3, 0, 3, 5, 3, 4, 5); for (j = 0; j < 6; j++) { var n = (j + 1) % 6; ix.push(6 + j, 12 + j, 12 + n, 6 + j, 12 + n, 6 + n) }
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix)
    var A = { aFlat: [flat, 2], aDir: [dir, 3], aBits: [bits, 4], aMark: [mark, 3], aRand: [rand, 2], aLand: [land, 1], aSpec: [spec, 2], aMap: [map, 1] }, at = this.at = {}
    Object.keys(A).forEach(function (k) { at[k] = new T.InstancedBufferAttribute(A[k][0], A[k][1]); g.setAttribute(k, at[k]) }); at.aSpec.setUsage(T.DynamicDrawUsage); g.instanceCount = N
    var M = new T.RawShaderMaterial({ vertexShader: 'precision highp float;' + VERT.replace('varying float vLit', '\nvarying float vLit'), fragmentShader: FRAG, uniforms: this.u }), mesh = new T.Mesh(g, M); mesh.frustumCulled = false; this.scene.add(mesh); this.comb = mesh
    var h2 = new T.InstancedBufferGeometry; h2.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); h2.setIndex([0, 1, 2, 0, 2, 3]); Object.keys(at).forEach(function (k) { h2.setAttribute(k, at[k]) }); h2.instanceCount = N
    this.halo = new T.Mesh(h2, new T.RawShaderMaterial({ vertexShader: 'precision highp float;' + HVERT, fragmentShader: HFRAG, uniforms: this.u, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })); this.halo.frustumCulled = false; this.halo.renderOrder = 2; this.scene.add(this.halo)
  }
  P.spec = function (i, lit, lift) { var s = this.sp; if (s[2 * i] !== lit || s[2 * i + 1] !== lift) { s[2 * i] = lit; s[2 * i + 1] = lift; this.at.aSpec.needsUpdate = true } }
  // scenes ask for lit cells with put(); flush() sends only what changed. Two scenes can overlap while one hands over to the next.
  P.put = function (i, lit, lift) { if (i == null) return; var w = this.want; if (!w[2 * i] && !w[2 * i + 1]) this.used.push(i); w[2 * i] = Math.max(w[2 * i], lit, 1e-6); w[2 * i + 1] = Math.max(w[2 * i + 1], lift || 0) }
  P.flush = function () { var w = this.want, was = this.was || [], me = this; was.forEach(function (i) { if (!w[2 * i]) me.spec(i, 0, 0) }); this.used.forEach(function (i) { me.spec(i, w[2 * i], w[2 * i + 1]); w[2 * i] = w[2 * i + 1] = 0 }); this.was = this.used; this.used = [] }
  P.assign = function (fn) { for (var i = 0; i < N; i++) this.bits[4 * i + 2] = fn(i); this.at.aBits.needsUpdate = true }
  P.cut = function (n) { for (var i = n; i < N; i++) this.land[i] = -1; this.at.aLand.needsUpdate = true } // cells past n never light with the wave
  P.index = function (q, r) { var x = 1.5 * q, y = S3 * (r + q / 2); for (var i = 0; i < N; i++) if (Math.abs(this.flat[2 * i] - x) < .01 && Math.abs(this.flat[2 * i + 1] - y) < .01) return i }

  // a 0 to 300 psi pressure gauge, turned on a lathe
  P.gaugeParts = function () {
    var T = window.THREE, me = this, G = this.g = new T.Group, body = this.gb = new T.Group; G.add(body); this.scene.add(G)
    var env = new T.Scene, bx = function (x, y, z, w, h, c, k) { var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m) }
    env.background = new T.Color(.035, .03, .06); bx(-4, 5, 6, 5, 5, '#ffffff', 7); bx(6, 1, 2, 3, 6, '#7a5cff', 9); bx(-6, -3, 1, 3, 5, '#9a62ff', 4); bx(2, -6, 4, 6, 2, '#dfe4ff', 2.5); bx(0, 7, -2, 8, 2, '#ffffff', 3); bx(0, 0, 9, 3, 1, '#ffffff', 1.5)
    var pm = new T.PMREMGenerator(this.r), tex = this.env = pm.fromScene(env, .03).texture
    function mat(c, metal, rough, e) { return new T.MeshStandardMaterial({ color: c, metalness: metal, roughness: rough, envMap: tex, envMapIntensity: e || 1 }) }
    var steel = mat('#b9b8c4', 1, .2, 1.15), dark = this.caseMat = mat('#14121c', .85, .36, 1), stem = mat('#c4c0cc', 1, .28, 1), white = this.needleMat = mat('#f6f4ff', 0, .35, 1), hub = mat('#7a62e8', .9, .25, 1.2)
    function lathe(p, m) { function cut(n) { var g = new T.LatheGeometry(p.map(function (a) { return new T.Vector2(a[0], a[1]) }), n); g.rotateX(Math.PI / 2); return g } var o = new T.Mesh(cut(96), m); o.userData.small = cut(36); m.side = T.DoubleSide; return o }
    var A = this.parts = { back: new T.Group, works: new T.Group, face: new T.Group, hand: new T.Group, rim: new T.Group, glass: new T.Group }; Object.keys(A).forEach(function (k) { body.add(A[k]) })
    A.back.add(lathe([[0, -.62], [.86, -.62], [.95, -.58], [.99, -.48], [1, -.1], [1.03, -.08]], dark)); A.rim.add(lathe([[1.03, -.1], [1.12, -.08], [1.15, -.03], [1.158, .02], [1.15, .07], [1.125, .115], [1.085, .135], [1.045, .125], [1.018, .09], [1.004, .02], [1, -.02]], steel))
    var cv = this.dial = document.createElement('canvas'); cv.width = cv.height = 1024; this.dialTex = new T.CanvasTexture(cv); this.dialTex.colorSpace = T.SRGBColorSpace; this.dialTex.anisotropy = 8; this.dialTex.generateMipmaps = true
    this.dialMat = new T.MeshStandardMaterial({ map: this.dialTex, emissiveMap: this.dialTex, emissive: '#ffffff', emissiveIntensity: .5, roughness: .6, envMap: tex, envMapIntensity: .5 }); var d = new T.Mesh(new T.CircleGeometry(1.005, 96), this.dialMat); A.face.add(d)
    // the part of the scale round 150 psi again, eight times sharper, for the close-up
    var cv2 = this.dial2 = document.createElement('canvas'); cv2.width = 2560; cv2.height = 1164; this.dial2Tex = new T.CanvasTexture(cv2); this.dial2Tex.colorSpace = T.SRGBColorSpace; this.dial2Tex.anisotropy = 8; this.dial2Mat = this.dialMat.clone(); this.dial2Mat.map = this.dial2Mat.emissiveMap = this.dial2Tex; var d2 = new T.Mesh(new T.PlaneGeometry(.66 * 1.005, .66 * 1164 / 2560 * 1.005), this.dial2Mat); d2.position.set(0, .79 * 1.005, .0015); A.face.add(d2); this.d2 = d2
    ;[[.17, .3, 48, -1.18], [.26, .24, 6, -1.4], [.165, .34, 48, -1.68]].forEach(function (a) { var o = new T.Mesh(new T.CylinderGeometry(a[0], a[0], a[1], a[2]), stem); o.position.set(0, a[3], -.28); A.works.add(o) })
    // the pressure line: a brass nut and a hose, there whenever the needle is off zero
    var L = this.line = new T.Group, brass = mat('#e2b468', 1, .28, 1.1), rub = mat('#17151f', 0, .7, .8), nut = new T.Mesh(new T.CylinderGeometry(.25, .25, .3, 6), brass), col = new T.Mesh(new T.CylinderGeometry(.17, .2, .22, 28), brass); this.hoseMat = rub; nut.position.set(0, -1.93, -.28); col.position.set(0, -2.16, -.28)
    L.add(nut, col, new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0, -2.2, -.28], [0, -2.6, -.29], [.18, -3.1, -.34], [.9, -3.7, -.44], [2.2, -4.2, -.5], [4.4, -4.9, -.5], [8, -6.4, -.5]].map(function (p) { return new T.Vector3(p[0], p[1], p[2]) })), 90, .1, 14, false), rub)); L.visible = false; body.add(L)
    for (var i = 0; i < 7; i++) { var t = new T.Mesh(new T.TorusGeometry(.166, .014, 8, 40), stem); t.rotation.x = Math.PI / 2; t.position.set(0, -1.55 - i * .042, -.28); A.works.add(t) }
    var sh = new T.Shape; [[-.028, 0], [-.02, .6], [-.0035, .905], [.0035, .905], [.02, .6], [.028, 0], [.04, -.24], [.03, -.3], [-.03, -.3], [-.04, -.24]].forEach(function (p, i) { i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]) })
    this.needle = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .012, bevelEnabled: false }), white); this.needle.position.z = .045; A.hand.add(this.needle, lathe([[0, .12], [.05, .117], [.085, .1], [.095, .065], [.095, .015]], hub))
    // window glass: one soft diagonal reflection
    var gc = document.createElement('canvas'); gc.width = gc.height = 256; var c = gc.getContext('2d'), gr = c.createLinearGradient(20, 10, 200, 250); gr.addColorStop(0, 'rgba(255,255,255,.34)'); gr.addColorStop(.34, 'rgba(255,255,255,.10)'); gr.addColorStop(.35, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(180,160,255,.05)'); c.fillStyle = gr; c.fillRect(0, 0, 256, 256)
    var glass = new T.Mesh(new T.CircleGeometry(1.01, 64), new T.MeshBasicMaterial({ map: new T.CanvasTexture(gc), transparent: true, depthWrite: false })); glass.position.z = .115; glass.renderOrder = 4; A.glass.add(glass); this.mats = { steel: steel, stem: stem, hub: hub }
    this.works(mat); this.marks(); this.flockParts()
    // the due ring: a hexagon round the gauge that empties as its due date comes closer
    var rv = [], ra = [], n = 192; function hx(a, k) { var w = ((a % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6, R = k * .866 / Math.cos(w); return [R * Math.cos(a), R * Math.sin(a)] }
    for (i = 0; i <= n; i++) { var a = Math.PI / 2 - i / n * 2 * Math.PI, p = hx(a, .955), q = hx(a, .845); rv.push(p[0], p[1], 0, q[0], q[1], 0); ra.push(i / n, 0, i / n, 1) }
    var rg = new T.BufferGeometry, ri = []; for (i = 0; i < n; i++) ri.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); rg.setAttribute('position', new T.Float32BufferAttribute(rv, 3)); rg.setAttribute('uv', new T.Float32BufferAttribute(ra, 2)); rg.setIndex(ri)
    this.ru = { p: { value: 1 }, a: { value: 1 }, c: { value: new T.Vector3 }, t: { value: new T.Vector3 } }
    this.ring = new T.Mesh(rg, new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: this.ru, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float p,a;uniform vec3 c,t;void main(){float on=1.-smoothstep(p,p+.004,v.x);float b=smoothstep(0.,.18,v.y)*smoothstep(1.,.82,v.y);gl_FragColor=vec4(mix(t,c,on),a*b*mix(.55,1.,on));}' })); this.ring.renderOrder = 3; this.scene.add(this.ring)
  }
  P.paintDial = function (light) {
    var me = this
    function face(cv, tex, cx, cy, span) { // paints the square of the dial centred on (cx, cy), span wide, where the dial is 2 wide
      var c = cv.getContext('2d'), k = cv.width / 1024 * 2 / span, C = 512, R = C * .985, g = c.createRadialGradient(C, C, 40, C, C, C)
      function at(p, r) { var a = (-135 + p * .9) * Math.PI / 180; return [C + r * R * Math.sin(a), C - r * R * Math.cos(a)] }
      c.setTransform(k, 0, 0, k, -(C + cx * C) * k + cv.width / 2, -(C - cy * C) * k + cv.height / 2)
      if (light) { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#eeecf6') } else { g.addColorStop(0, '#1b1824'); g.addColorStop(.72, '#121018'); g.addColorStop(1, '#08070b') } c.fillStyle = g; c.fillRect(0, 0, 1024, 1024)
      for (var p = 0; p <= 300; p += 1) { var q = p % 50 === 0 ? [.77, 5, light ? '#14101c' : '#fff'] : p % 10 === 0 ? [.82, 3, light ? '#14101c' : '#fff'] : p % 5 === 0 ? [.853, 2, light ? '#4b4557' : '#e8e4f4'] : [.873, 1.2, light ? '#857f93' : '#9f98b6'], a = at(p, q[0]), b = at(p, .925); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineWidth = q[1]; c.strokeStyle = q[2]; c.stroke() }
      c.beginPath(); c.arc(C, C, .945 * R, 135 * Math.PI / 180, 45 * Math.PI / 180); c.lineWidth = 4; c.strokeStyle = light ? '#6e52e6' : '#836cf3'; c.stroke()
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = light ? '#14101c' : '#fff'; c.font = '600 58px "ArchExpS",sans-serif'; for (p = 0; p <= 300; p += 50) { a = at(p, .64); c.fillText(p, a[0], a[1]) } c.fillStyle = light ? '#6e52e6' : '#b69af7'; c.font = '600 48px "Arch",sans-serif'; c.fillText('psi', C, C + R * .4); tex.needsUpdate = true
    }
    face(me.dial, me.dialTex, 0, 0, 2); face(me.dial2, me.dial2Tex, 0, .79, .66)
  }
  // a rim of violet air behind the globe
  P.air = function () { var T = window.THREE, u = this.au = { a: { value: 0 }, l: { value: 0 } }; this.airM = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float a,l;void main(){float r=length(v)*1.6;float g=exp(-max(0.,r-.97)*7.)*smoothstep(1.6,1.15,r);g*=a*mix(.62,.34,l)*(.75+.45*dot(normalize(v+1e-5),vec2(-.5,.86)));gl_FragColor=vec4(vec3(.48,.37,.97)*g,g*l);}' })); this.airM.renderOrder = -1; this.scene.add(this.airM) }
  // links between people on the globe
  P.arcs = function () {
    var T = window.THREE, R = MS.R, pts = [], tt = [], ids = [], i, seed = 11, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }; for (i = 0; i < N; i++) if (this.land[i]) ids.push(i)
    var D = this.dir, n = 0; while (n < 70) { var a = ids[Math.floor(rnd() * ids.length)], b = ids[Math.floor(rnd() * ids.length)], A = new T.Vector3(D[3 * a], D[3 * a + 1], D[3 * a + 2]), B = new T.Vector3(D[3 * b], D[3 * b + 1], D[3 * b + 2]), w = A.angleTo(B); if (w < .25 || w > 1.3 || A.z < -.35) continue; var s = rnd(), last = null
      for (i = 0; i <= 32; i++) { var t = i / 32, p = A.clone().multiplyScalar(Math.sin((1 - t) * w)).addScaledVector(B, Math.sin(t * w)).divideScalar(Math.sin(w)).multiplyScalar(R + 1 + Math.sin(Math.PI * t) * w * 9); if (last) { pts.push(last.x, last.y, last.z, p.x, p.y, p.z); tt.push((i - 1) / 32, s, t, s) } last = p } n++ }
    var g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(tt, 2)); this.lu = { a: { value: 0 }, t: { value: 0 }, c: { value: new T.Vector3 } }
    this.lines = new T.LineSegments(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.lu, vertexShader: 'varying vec2 v;varying float f;void main(){v=uv;vec3 n=normalize(mat3(modelMatrix)*position);vec4 w=modelMatrix*vec4(position,1.);f=smoothstep(-.05,.25,dot(n,normalize(cameraPosition-w.xyz)));gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying vec2 v;varying float f;uniform float a,t;uniform vec3 c;void main(){float g=a*1.6-v.y*.6;float on=1.-smoothstep(g-.02,g,v.x);float k=fract(v.x-t*.22-v.y);gl_FragColor=vec4(c,f*on*min(1.,a*2.)*(.30+.70*pow(k,6.)));}' })); this.lines.frustumCulled = false; this.lines.renderOrder = 3; this.scene.add(this.lines)
  }
  P.theme = function (light) {
    this.light = light; var u = this.u, p = MS.palette(light), T = window.THREE, bg = light ? [.965, .965, .973] : [0, 0, 0]; u.uLight.value = light ? 1 : 0; u.uPal.value = p.map(function (c) { return new T.Vector3(c[0], c[1], c[2]) }); u.uBg.value.set(bg[0], bg[1], bg[2]); this.r.setClearColor(new T.Color().setRGB(bg[0], bg[1], bg[2], T.SRGBColorSpace), 1)
    this.paintDial(light); this.dialMat.emissiveIntensity = this.dial2Mat.emissiveIntensity = light ? .62 : .5; this.extrasTheme(light); this.needleMat.color.set(light ? '#1b1624' : '#f6f4ff'); this.hoseMat.color.set(light ? '#3a3450' : '#17151f'); this.caseMat.color.set(light ? '#4a4558' : '#14121c'); this.au.l.value = light ? 1 : 0
    this.ru.c.value.set.apply(this.ru.c.value, light ? [.431, .322, .902] : [.80, .73, 1]); this.ru.t.value.set.apply(this.ru.t.value, light ? [.80, .77, .91] : [.22, .19, .34]); this.lu.c.value.set.apply(this.lu.c.value, light ? [.36, .24, .82] : [.92, .88, 1])
  }
  P.size = function () { var w = this.el.clientWidth, h = this.el.clientHeight, top = w < 760 ? 2 : 1.7; if (!w || !h) return; this.W = w; this.H = h; this.r.setPixelRatio(Math.max(.8, Math.min(window.devicePixelRatio || 1, top) * this.quality)); this.r.setSize(w, h, false); this.cam.aspect = w / h; if (!this.b) this.b = [0, 0, w, h] }
  P.box = function (x, y, w, h) { this.b = [x, y, w, h] }
  P.set = function (v) { Object.assign(this.s, v) }
  P.where = function (x, y, z) { var v = this.tmp || (this.tmp = new THREE.Vector3); v.set(x, y, z || 0).project(this.cam); return { x: (v.x + 1) / 2 * this.W, y: (1 - v.y) / 2 * this.H, px: this.pxu } }
  P.pace = function (ms) {
    var dt = ms - (this.last || ms), g = this.gaps || (this.gaps = []); this.last = ms; if (dt <= 0 || dt > 200 || this.settled) { if (dt > 200) g.length = 0; return } g.push(dt); if (g.length < 50) return
    var m = g.sort(function (a, b) { return a - b })[25]; g.length = 0; if (m < 24) { this.before = 0; return }
    if (this.before && m > this.before * .85) { this.quality = this.better; this.settled = true; this.size(); return } // fewer pixels changed nothing, so something else sets the pace
    if (this.quality <= .55) return; this.better = this.quality; this.before = m; this.quality *= .8; this.size()
  }
  P.draw = function (ms) {
    var s = this.s, u = this.u, rad = Math.PI / 180, b = this.b, t = ms / 1000, cam = this.cam, H = this.H, W = this.W
    // if this phone or computer can't keep up, draw fewer pixels
    this.pace(ms)
    ;['curl', 'mark', 'wave', 'soft', 'ripple', 'lift', 'fill', 'ind', 'mix', 'sea', 'idle', 'spin'].forEach(function (k) { u['u' + k[0].toUpperCase() + k.slice(1)].value = s[k] })
    cam.fov = s.fov; var per = 2 * s.fit / Math.min(b[2], b[3]), dist = per * H / 2 / Math.tan(cam.fov / 2 * rad); this.pxu = 1 / per; this.dist = dist; u.uFade.value = s.fade * s.fit * Math.max(1, Math.max(W, H) / Math.min(b[2], b[3]) * .8)
    // cells are numbered outwards from the centre, so a close view only needs the first few hundred
    var reach = Math.hypot(s.x, s.y) + u.uFade.value; this.comb.geometry.instanceCount = this.halo.geometry.instanceCount = s.curl > 0 || s.mark > 0 || s.map > 0 ? N : Math.min(N, Math.ceil(Math.PI * reach * reach / 2.598 * 1.08) + 80)
    u.uTime.value = t; u.uTower.value = s.tower; u.uTr.value = s.tr; u.uMap.value = s.map; u.uHit.value.set(s.hx, s.hy, s.hr, s.ha); u.uTarget.value.set(s.x, s.y, s.z); u.uMarkAt.value.set(s.mx, s.my, s.ms)
    var ti = s.tilt * rad, a = s.turn * rad; cam.up.set(-Math.sin(a) * Math.cos(ti), Math.cos(a) * Math.cos(ti), Math.sin(ti)); cam.position.set(s.x + dist * Math.sin(ti) * Math.sin(a), s.y - dist * Math.sin(ti) * Math.cos(a), s.z + dist * Math.cos(ti)); cam.lookAt(s.x, s.y, s.z); if (s.roll) cam.rotateZ(s.roll * rad); cam.near = Math.max(.1, dist * .02); cam.far = dist + 400
    cam.setViewOffset(W, H, W / 2 - (b[0] + b[2] / 2), H / 2 - (b[1] + b[3] / 2), W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld()
    u.uPx.value = H * this.r.getPixelRatio() / 2 / Math.tan(cam.fov / 2 * rad)
    this.halo.visible = this.quality > .7 && s.mark < .98
    var G = this.g; G.visible = s.gs > .004; if (G.visible) { G.position.set(s.gx, s.gy, s.gz + (s.idle ? Math.sin(t * 1.1) * .03 * s.gs : 0)); G.scale.setScalar(s.gs); G.rotation.set(s.gtilt * rad, s.gturn * rad, s.groll * rad, 'XYZ'); if (this.hand) G.quaternion.premultiply(this.hand); this.needle.rotation.z = (135 - s.psi * .9) * rad; this.line.visible = s.line > .01; this.line.position.y = -2.6 * (1 - s.line) }
    this.ring.visible = s.ring > .01; if (this.ring.visible) { this.ring.position.set(s.rx || 0, s.ry || 0, (s.rz || 0) + .03); this.ru.p.value = s.due; this.ru.a.value = s.ring }
    this.airM.visible = s.air > .01; if (this.airM.visible) { this.airM.position.set(0, 0, -MS.R); this.airM.scale.setScalar(MS.R * 2 * 1.6 * 1.035); this.airM.quaternion.copy(cam.quaternion); this.au.a.value = s.air }
    this.lines.visible = s.arcs > .01; if (this.lines.visible) { this.lines.position.set(0, 0, -MS.R); this.lines.quaternion.setFromAxisAngle(u.uAxis.value, s.spin); this.lu.a.value = s.arcs; this.lu.t.value = t }
    this.extrasDraw(s, t, per); if (this.lab) this.lab.draw(t); this.r.render(this.scene, cam)
  }
  /* ---------- What the public site adds to the shared scene ---------- */
  // the workings of a pressure gauge: pressure straightens the curved tube, its tip pulls the link, the link turns the toothed sector, the sector turns the pinion and the needle
  var PIV = [.30, -.20], RS = .325, RP = .0355, TAIL = .2
  P.works = function (mat) {
    var T = window.THREE, W = this.parts.works, brass = this.mats.brass = mat('#e2b468', 1, .36, 1.35), gear = this.mats.gear = mat('#efeaf8', .75, .46, 1.2), me = this
    function add(g, m, x, y, z, to) { var o = new T.Mesh(g, m); o.position.set(x, y, z); (to || W).add(o); return o }
    add(new T.BoxGeometry(.24, .26, .16), brass, 0, -.72, -.28)                               // the socket the tube is fixed to
    this.tubeG = new T.BufferGeometry; this.tubeN = [72, 14]; var n = 73 * 14, ix = [], i, j
    for (i = 0; i < 72; i++) for (j = 0; j < 14; j++) { var a = i * 14 + j, b = i * 14 + (j + 1) % 14; ix.push(a, b, a + 14, b, b + 14, a + 14) }
    this.tubeG.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); this.tubeG.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3)); this.tubeG.setIndex(ix); brass.side = T.DoubleSide
    var tube = new T.Mesh(this.tubeG, brass); tube.frustumCulled = false; W.add(tube)
    this.cap = add(new T.SphereGeometry(.062, 20, 14), brass, 0, 0, -.28); this.link = add(new T.BoxGeometry(1, .028, .02), gear, 0, 0, -.2)
    function toothed(r, from, to, n, depth, inner) { var s = new T.Shape, k, a, first = true; function pt(r, a) { var x = r * Math.cos(a), y = r * Math.sin(a); first ? s.moveTo(x, y) : s.lineTo(x, y); first = false } for (k = 0; k < n; k++) { a = from + (to - from) * k / n; var d = (to - from) / n; pt(r - depth, a); pt(r - depth, a + d * .25); pt(r + depth, a + d * .42); pt(r + depth, a + d * .72); pt(r - depth, a + d * .92) } if (inner) inner(s); s.closePath(); return new T.ExtrudeGeometry(s, { depth: .03, bevelEnabled: false }) }
    var half = 22 * Math.PI / 180
    this.sector = new T.Group; this.sector.position.set(PIV[0], PIV[1], -.215); W.add(this.sector)
    this.sector.add(new T.Mesh(toothed(RS, Math.PI - half, Math.PI + half, 17, .011, function (s) { s.lineTo(-.03, -.05); s.lineTo(TAIL + .02, -.03); s.lineTo(TAIL + .02, .03); s.lineTo(-.03, .05) }), gear))
    this.pinion = new T.Mesh(toothed(RP, 0, 2 * Math.PI, 11, .009), gear); this.pinion.position.set(0, 0, -.215); W.add(this.pinion)
    var pin = new T.CylinderGeometry(.013, .013, .3, 16); pin.rotateX(Math.PI / 2); add(pin, gear, 0, 0, -.12); var pv = new T.CylinderGeometry(.026, .026, .07, 20); pv.rotateX(Math.PI / 2); add(pv, this.mats.hub, PIV[0], PIV[1], -.2)
    var plate = new T.Shape; [[-.09, -.62], [.34, -.62], [.40, -.14], [.10, .10], [-.09, .10]].forEach(function (p, i) { i ? plate.lineTo(p[0], p[1]) : plate.moveTo(p[0], p[1]) }); add(new T.ExtrudeGeometry(plate, { depth: .02, bevelEnabled: false }), this.caseMat, 0, 0, -.34)
  }
  P.flex = function (psi) { // one pose of the workings for a pressure
    var f = psi / 300, G = this.tubeG, pos = G.attributes.position.array, nor = G.attributes.normal.array, n = this.tubeN, o = 0, tip
    for (var i = 0; i <= n[0]; i++) { var s = i / n[0], a = (262 - s * 268) * Math.PI / 180, r = .63 + f * .09 * s * s * s, ca = Math.cos(a), sa = Math.sin(a), sq = 1 - .25 * Math.max(0, (s - .94) / .06); for (var j = 0; j < n[1]; j++) { var b = j / n[1] * 2 * Math.PI, u = Math.cos(b) * .042 * sq, v = Math.sin(b) * .088 * sq; pos[o] = (r + u) * ca; pos[o + 1] = (r + u) * sa; pos[o + 2] = v - .28; var nx = Math.cos(b) / .042, nz = Math.sin(b) / .088, l = Math.hypot(nx, nz); nor[o] = nx / l * ca; nor[o + 1] = nx / l * sa; nor[o + 2] = nz / l; o += 3 } tip = [r * ca, r * sa] }
    G.attributes.position.needsUpdate = G.attributes.normal.needsUpdate = true; this.cap.position.set(tip[0], tip[1], -.28)
    var turn = (psi - 150) * .9 * Math.PI / 180 * RP / RS; this.sector.rotation.z = turn; this.pinion.rotation.z = -(psi - 150) * .9 * Math.PI / 180
    var q = [PIV[0] + TAIL * Math.cos(turn), PIV[1] + TAIL * Math.sin(turn)], L = this.link, dx = tip[0] - q[0], dy = tip[1] - q[1]; L.position.set((tip[0] + q[0]) / 2, (tip[1] + q[1]) / 2, -.17); L.rotation.z = Math.atan2(dy, dx); L.scale.x = Math.hypot(dx, dy) + .03
  }
  // glowing marks on the dial: the limits either side of 150 psi, the uncertainty round the reading, and the needle a perfect gauge would show
  P.marks = function () {
    var T = window.THREE, F = this.parts.face, rad = Math.PI / 180, me = this
    function glow(o) { return new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, toneMapped: false, color: o || '#836cf3' }) }
    function ang(p) { return (225 - p * .9) * rad }
    function arc(p0, p1, r0, r1, m) { return new T.Mesh(new T.RingGeometry(r0, r1, 48, 1, ang(p1), ang(p0) - ang(p1)), m) }
    function tick(p, r0, r1, w, m) { var a = ang(p), g = new T.PlaneGeometry(r1 - r0, w), o = new T.Mesh(g, m); o.position.set(Math.cos(a) * (r0 + r1) / 2, Math.sin(a) * (r0 + r1) / 2, .004); o.rotation.z = a; return o }
    this.limM = glow(); this.limE = glow('#cfc2ff'); this.uncM = glow('#ffffff'); this.ghM = glow('#a48dff')
    var a = arc(147, 153, .775, .93, this.limM); a.position.z = .003; F.add(a, tick(147, .74, .965, .0045, this.limE), tick(153, .74, .965, .0045, this.limE))
    this.uncG = new T.Group; var b = arc(150 - .59, 150 + .59, .885, .968, this.uncM); this.uncG.position.z = .042; this.uncG.add(b); this.parts.hand.add(this.uncG)
    this.ghost = this.needle.clone(); this.ghost.material = this.ghM; this.ghost.position.z = .03; this.parts.hand.add(this.ghost)
  }
  // a floor of gauges, one to a cell, drawn as one batch
  P.flockParts = function () {
    var T = window.THREE, me = this, F = this.fl = new T.Group, spots = [], q, r; F.visible = false; this.scene.add(F); this.gb.updateMatrixWorld(true)
    for (q = -5; q <= 5; q++) for (r = -6; r <= 6; r++) { var x = 1.5 * q, y = S3 * (r + q / 2), d = Math.hypot(x, y); if (d > .5 && d < 8.2) spots.push([x, y, d]) } spots.sort(function (a, b) { return a[2] - b[2] }); this.spots = spots
    ;['back', 'face', 'rim', 'works'].forEach(function (k) { me.parts[k].children.slice().forEach(function (m) { if (!m.isMesh || m === me.link || m === me.cap || m === me.d2 || m.geometry === me.tubeG || m.material.transparent || (k === 'works' && !(m.geometry.type === 'CylinderGeometry' && m.position.y < -1))) return; var i = new T.InstancedMesh(m.userData.small || (m.geometry.type === 'CircleGeometry' ? new T.CircleGeometry(m.geometry.parameters.radius, 40) : m.geometry), m.material, spots.length); i.userData.base = m.matrixWorld.clone(); i.frustumCulled = false; F.add(i) }) })
    var h = new T.InstancedMesh(this.needle.geometry, this.needle.material, spots.length); h.userData.needle = true; h.frustumCulled = false; F.add(h)
  }
  P.placeFlock = function (k, s, t) {
    var T = window.THREE, F = this.fl, up = 1.75 * .56 * Math.sin(Math.max(0, s.gtilt) * Math.PI / 180), M = this.fm || (this.fm = [new T.Matrix4, new T.Matrix4, new T.Quaternion, new T.Vector3, new T.Vector3, new T.Euler]), sp = this.spots; F.visible = k > .003; if (!F.visible) return; F.position.set(s.ox || 0, s.oy || 0, 0)
    for (var i = 0; i < sp.length; i++) { var p = sp[i], g = MS.clamp(k * 1.9 - p[2] / 8.2 * .9, 0, 1), e = g * g * (3 - 2 * g), h = Math.sin(i * 12.9898) * 43758.5453; h -= Math.floor(h)
      M[3].set(p[0], p[1], .42 + up + (1 - e) * 5 + Math.sin(t * 1.1 + i) * .02); var pk = this.pick && this.pick.i === i ? Math.min(1, (t - this.pick.t) * 3) : 0; pk = pk * pk * (3 - 2 * pk); M[3].z += pk * 1.1; M[4].setScalar(Math.max(1e-4, e * .56) * (1 + pk * .9)); M[5].set(s.gtilt * Math.PI / 180, s.gturn * Math.PI / 180, 0); M[2].setFromEuler(M[5]); M[0].compose(M[3], M[2], M[4])
      F.children.forEach(function (c) { if (c.userData.needle) { M[1].makeRotationZ(135 * Math.PI / 180); M[1].elements[14] = .045; M[1].premultiply(M[0]) } else M[1].multiplyMatrices(M[0], c.userData.base); c.setMatrixAt(i, M[1]) }) }
    F.children.forEach(function (c) { c.instanceMatrix.needsUpdate = true })
  }
  P.extras = function () {
    var T = window.THREE, i, seed = 5, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
    // dust in the air, for depth
    var n = 420, p = new Float32Array(n * 3); for (i = 0; i < n * 3; i++) p[i] = rnd(); var g = new T.BufferGeometry; g.setAttribute('position', new T.BufferAttribute(p, 3)); this.du = { t: { value: 0 }, f: { value: 1 }, a: { value: 1 }, l: { value: 0 }, at: { value: new T.Vector3 }, px: { value: 1 } }
    this.dust = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.du, vertexShader: 'uniform float t,f,px;uniform vec3 at;varying float v;void main(){vec3 s=vec3(7.,7.,3.6)*f;vec3 p=mod(position*s+vec3(t*.10,t*.05,t*.07)*f-at*vec3(1.,1.,0.),s)-s*vec3(.5,.5,0.);v=smoothstep(0.,.12,p.z/s.z)*smoothstep(1.,.6,p.z/s.z)*(.35+.65*fract(position.x*91.7));vec4 m=viewMatrix*vec4(p+vec3(at.xy,at.z),1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(px*f*.018*(.4+fract(position.y*57.3)*1.4)/-m.z,1.,9.);}', fragmentShader: 'varying float v;uniform float a,l;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(.78,.70,1.),vec3(.43,.32,.90),l),a*v*pow(max(0.,1.-r),1.6)*mix(.75,.35,l));}' })); this.dust.frustumCulled = false; this.dust.renderOrder = 1; this.scene.add(this.dust)
    // sparks thrown out by a landing
    n = 260; p = new Float32Array(n * 3); for (i = 0; i < n; i++) { var a = rnd() * 6.283, e = rnd(); p[3 * i] = Math.cos(a) * (.4 + e); p[3 * i + 1] = Math.sin(a) * (.4 + e); p[3 * i + 2] = .3 + rnd() * 1.5 } g = new T.BufferGeometry; g.setAttribute('position', new T.BufferAttribute(p, 3)); this.su = { k: { value: 0 }, at: { value: new T.Vector3 }, sc: { value: 1 }, px: { value: 1 }, l: { value: 0 } }
    this.sparks = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.su, vertexShader: 'uniform float k,sc,px;uniform vec3 at;varying float v;void main(){float q=k*(1.2+fract(position.x*37.)*.6);vec3 p=at+sc*vec3(position.xy*(1.-exp(-q*3.))*2.1,max(.05,position.z*q*2.4-q*q*3.));v=max(0.,1.-q);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(px*sc*.05*v/-m.z,0.,14.);}', fragmentShader: 'varying float v;uniform float l;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(.86,.80,1.),vec3(.43,.32,.90),l),v*pow(max(0.,1.-r),1.3));}' })); this.sparks.frustumCulled = false; this.sparks.visible = false; this.sparks.renderOrder = 5; this.scene.add(this.sparks)
    this.routes = {}; this.panels = {}
  }
  P.extrasTheme = function (l) { this.du.l.value = this.su.l.value = l ? 1 : 0; this.limM.color.set(l ? '#6e52e6' : '#836cf3'); this.limE.color.set(l ? '#4a2fd0' : '#d8ccff'); this.uncM.color.set(l ? '#17121f' : '#ffffff'); this.ghM.color.set(l ? '#6e52e6' : '#a48dff'); var me = this; Object.keys(this.routes).forEach(function (k) { me.routes[k].material.uniforms.c.value.set(l ? '#6e52e6' : '#b9a6ff') }); Object.keys(this.panels).forEach(function (k) { me.load(me.panels[k]) }) }
  P.burst = function (x, y, z, k, scale) { this.sparks.visible = k > 0 && k < 1; if (this.sparks.visible) { this.su.k.value = k; this.su.at.value.set(x, y, z); this.su.sc.value = scale || 1 } }
  // a glowing line in the air from a to b, drawn up to p and wiped from q
  P.route = function (id, a, b, h, p, q, o, thick) {
    var T = window.THREE, m = this.routes[id], key = [a, b, h, thick].join()
    if (o < .004) return
    if (!m) { m = this.routes[id] = new T.Mesh(new T.BufferGeometry, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { p: { value: 0 }, q: { value: 0 }, o: { value: 0 }, t: { value: 0 }, c: { value: new T.Color(this.light ? '#6e52e6' : '#b9a6ff') } }, vertexShader: 'varying float v;void main(){v=uv.x;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying float v;uniform float p,q,o,t;uniform vec3 c;void main(){if(v>p||v<q)discard;float head=exp(-(p-v)*14.)*step(p,.999);gl_FragColor=vec4(mix(c,vec3(1.),head*.8),o*(.55+.45*head+.25*pow(fract(v*3.-t*.8),8.)));}' })); m.frustumCulled = false; m.renderOrder = 4; this.scene.add(m) }
    if (m.userData.key !== key) { m.userData.key = key; var A = new T.Vector3(a[0], a[1], a[2]), B = new T.Vector3(b[0], b[1], b[2]); m.geometry.dispose(); m.geometry = new T.TubeGeometry(new T.CubicBezierCurve3(A, A.clone().lerp(B, .18).setZ(A.z + h * 1.33), A.clone().lerp(B, .82).setZ(B.z + h * 1.33), B), 64, thick || .05, 8, false) }
    m.userData.on = true; var u = m.material.uniforms; u.p.value = p; u.q.value = q || 0; u.o.value = o; u.t.value = this.u.uTime.value
  }
  MS.along = function (a, b, h, t) { var u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t], c = [[a[0], a[1], a[2]], [MS.lerp(a[0], b[0], .18), MS.lerp(a[1], b[1], .18), a[2] + h * 1.33], [MS.lerp(a[0], b[0], .82), MS.lerp(a[1], b[1], .82), b[2] + h * 1.33], [b[0], b[1], b[2]]]; return [0, 1, 2].map(function (i) { return k[0] * c[0][i] + k[1] * c[1][i] + k[2] * c[2][i] + k[3] * c[3][i] }) }
  // a picture is unpacked and sent to the graphics chip as it arrives, not in the middle of the scene that first shows it
  P.picture = function (u, done) { var im = new Image; im.src = u; im.decode().then(function () { var t = new THREE.Texture(im); t.anisotropy = 8; t.needsUpdate = true; done(t) }, function () {}) }
  // real screens. MS.screens[id] = { dark, light, w, h } and, for a narrow window, { m: { dark, light, w, h } }
  P.load = function (p) { var T = window.THREE, me = this, c = p.userData.c, u = c[this.light ? 'light' : 'dark']; if (p.userData.src === u) return; p.userData.src = u; me.picture(u, function (t) { if (p.userData.src !== u) return; t.colorSpace = T.NoColorSpace; me.r.initTexture(t); p.material.uniforms.m.value = t; p.userData.ready = true; if (me.onload) me.onload() }) }
  P.panel = function (id, v) {
    var T = window.THREE, c = MS.screens[id]; if (!c) return; var k = c.m && this.b[2] < 520 ? id + '-m' : id; if (k !== id) c = c.m
    var p = this.panels[k]
    if (!p) { p = this.panels[k] = new T.Mesh(new T.PlaneGeometry(1, 1, 24, 1), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, uniforms: { m: { value: null }, o: { value: 0 }, a: { value: c.w / c.h }, l: { value: 0 }, g: { value: 0 }, bend: { value: 0 }, q: { value: new T.Vector4(0, 0, 0, 0) } }, vertexShader: 'varying vec2 v;uniform float bend;void main(){v=uv;vec3 p=position;p.z+=bend*(p.x*p.x-.08);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D m;uniform float o,a,l,g;uniform vec4 q;void main(){vec2 p=(v-.5)*vec2(a,1.),h=vec2(a,1.)*.5-.022;float d=length(max(abs(p)-h+.03,0.))-.03;float aa=fwidth(p.y)*1.4+1e-5;vec3 c=pow(texture2D(m,v).rgb,vec3(mix(.84,1.,l)));float s=v.x*.8+v.y*.6;c+=vec3(.8,.75,1.)*.16*exp(-pow((s-g)*7.,2.))*(1.-l);float in_=1.-smoothstep(-aa,aa,d);float rim=1.-smoothstep(.0035,.0035+aa,abs(d));vec3 v0=mix(vec3(.62,.52,1.),vec3(.43,.32,.90),l);float glow=exp(-max(d,0.)*mix(95.,120.,l))*(1.-in_)*mix(.8,.35,l);vec3 col=mix(mix(v0,c,in_),v0,rim);if(q.w>0.){vec2 z=p-(q.xy-.5)*vec2(a,1.);float n=length(z),t=clamp(q.z,0.,1.),b=clamp(-q.z,0.,1.);col=mix(col,vec3(.55,.42,1.),.55*q.w*(1.-smoothstep(.045-.02*(1.-b),.055-.02*(1.-b),n)));col=mix(col,vec3(.62,.5,1.),q.w*(1.-t)*exp(-pow((n-.03-t*.22)*70.,2.))*step(.001,t));}gl_FragColor=vec4(col,o*max(max(in_,rim),glow));}' })); p.userData.c = c; p.renderOrder = 6; p.frustumCulled = false; this.scene.add(p); this.load(p) }
    p.userData.v = v; p.userData.on = true
  }
  P.extrasDraw = function (s, t, per) {
    var me = this, T = window.THREE, A = this.parts, x = s.open, e = MS.seg, H = this.H, cam = this.cam, b = this.b
    this.placeFlock(s.flock, s, t); A.glass.visible = s.fit > .16
    if (this.g.visible) {
      // front to back, one after the other
      A.glass.position.z = 2.5 * e(x, 0, .5); A.rim.position.z = 2.0 * e(x, .06, .56); A.hand.position.z = 1.62 * e(x, .16, .7); A.face.position.z = 1.2 * e(x, .3, .84); A.back.position.z = -.95 * e(x, .4, 1)
      if (x > .01) this.flex(s.psi); A.works.children.forEach(function (c) { if (c.position.y > -1) c.visible = x > .01 })
      this.limM.opacity = s.lim * .42; this.limE.opacity = s.lim; this.uncM.opacity = s.unc * .9; this.ghM.opacity = s.ghost * .85; this.ghost.visible = s.ghost > .01; this.ghost.rotation.z = (135 - s.gpsi * .9) * Math.PI / 180; this.uncG.rotation.z = -(s.psi - 150) * .9 * Math.PI / 180; this.uncG.visible = s.unc > .01
    }
    var pr = this.r.getPixelRatio(), k = H * pr / 2 / Math.tan(cam.fov / 2 * Math.PI / 180); this.dust.visible = s.dust > .01 && s.curl < .5; this.du.t.value = t; this.du.f.value = s.fit; this.du.a.value = s.dust * (1 - s.map * .6); this.du.at.value.set(s.x, s.y, s.z); this.du.px.value = this.su.px.value = k
    Object.keys(this.panels).forEach(function (id) {
      var p = me.panels[id], d = p.userData, v = d.v; p.visible = !!(d.on && d.ready && v.o > .004); d.on = false; if (!p.visible) return
      // the panel is placed in the camera's own frame: x and y in shown radii from the subject's centre, z towards the viewer
      var c = d.c, a = c.w / c.h, w = Math.min(b[2] * (v.w || .94), b[3] * (v.h || .84) * a) * per * (v.s == null ? 1 : v.s), F = s.fit, near = 1 - (v.z || 0) * F / me.dist; w *= near
      p.position.set((v.x || 0) * F * near, (v.y || 0) * F * near, (v.z || 0) * F).applyQuaternion(cam.quaternion).add(me.tm || (me.tm = new T.Vector3)); p.position.set(p.position.x + s.x, p.position.y + s.y, p.position.z + s.z)
      p.quaternion.copy(cam.quaternion).multiply((me.tq || (me.tq = new T.Quaternion)).setFromEuler((me.te || (me.te = new T.Euler)).set((v.rx || 0) * Math.PI / 180, (v.ry || 0) * Math.PI / 180, (v.rz || 0) * Math.PI / 180)))
      p.scale.set(w, w / a, w); var u = p.material.uniforms; u.o.value = v.o; u.l.value = me.light ? 1 : 0; u.g.value = v.shine == null ? -1 : v.shine * 2.2 - .4; u.bend.value = v.bend || 0; if (v.tap) u.q.value.set(v.tap[0], v.tap[1], v.tap[2], v.tap[3]); else u.q.value.w = 0; p.userData.px = [w / per, w / a / per]
    })
    Object.keys(this.routes).forEach(function (k) { var m = me.routes[k]; m.visible = !!m.userData.on; m.userData.on = false })
  }
  MS.World = World

  /* Keyframes. MS.track([[0,{fit:3}],[1,{fit:9,wave:4}]]) returns a function of time that gives every value,
   * easing between the two frames either side. A value not named in a frame keeps the one before it. */
  // on a big zoom the target moves with the zoom, so what matters stays in view
  MS.zoomed = function (f0, f1, e) { var r = f1 / f0; return r > 3 || r < 1 / 3 ? (Math.exp(Math.log(r) * e) - 1) / (r - 1) : e }
  MS.track = function (keys) {
    var full = [], prev = Object.assign({}, MS.REST); keys.forEach(function (k) { prev = Object.assign({}, prev, k[1]); full.push([k[0], prev]) }); var LOG = { fit: 1 }
    return function (t) { var i = 0; while (i < full.length - 2 && t >= full[i + 1][0]) i++; var a = full[i], b = full[i + 1] || a, q = MS.clamp((t - a[0]) / ((b[0] - a[0]) || 1), 0, 1), e = q * q * (3 - 2 * q), o = {}, z = MS.zoomed(a[1].fit, b[1].fit, e); for (var k in a[1]) { var x = a[1][k], y = b[1][k] == null ? x : b[1][k]; o[k] = x === y ? x : LOG[k] ? Math.exp(Math.log(x) + (Math.log(y) - Math.log(x)) * e) : x + (y - x) * (k === 'x' || k === 'y' ? z : e) } return o }
  }
})()
