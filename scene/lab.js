/* The lab. A room builds itself out of light, then one job runs through it, from the customer's request to the certificate
 * back in the customer's hands. Made of stations, so a longer demo can use the same room.
 *
 *   var lab = new MS.Lab(world, [x, y])     x, y: where on the honeycomb its middle stands
 *   lab.clock = seconds                     how much of the room has been built (0 nothing, 9 all of it)
 *   lab.pose({...})                         where the moving things are: see REST
 *   lab.tap(clientX, clientY)               true if something in the room answered
 *   MS.stories.lab                          the 30 second story, for the page scroll and for video
 *
 * Everything that stands still is one mesh and one set of lines; each corner carries the moment its part appears. */
(function () {
  'use strict'
  var MS = window.MS, seg = MS.seg, lin = MS.lin, PI = Math.PI, sin = Math.sin, cos = Math.cos
  // surfaces: colour in the dark, colour in the light, metal, rough, glow
  var KIND = { body: ['#1b1826', '#ffffff', .25, .42, 0], trim: ['#2c2740', '#e2ddf3', .35, .4, 0], steel: ['#b9b8c4', '#c9c6d6', 1, .26, 0], wall: ['#100e18', '#f1eefa', .1, .7, 0], glow: ['#8f78ff', '#7a5df0', 0, .5, 1], wood: ['#3a2f55', '#d9d0f2', .1, .5, 0], brass: ['#e2b468', '#d9a441', 1, .28, 0], card: ['#b98a55', '#c99a62', 0, .8, 0], glass: ['#07060c', '#171323', .6, .12, 0], white: ['#f4f2ff', '#ffffff', 0, .5, .35], rubber: ['#0b0a10', '#4a4460', 0, .8, 0], yellow: ['#ffc83a', '#ffc021', 0, .35, .12] }, NAMES = Object.keys(KIND)

  function shape(w, h, r) { var T = THREE, s = new T.Shape, x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2); s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s }
  function box(w, d, h, r) { // a box standing on z = 0 with softened edges
    if (r === 0) { var g = new THREE.BoxGeometry(w, d, h); g.translate(0, 0, h / 2); return g }
    var b = Math.min(.03, h / 4, w / 6, d / 6), e = new THREE.ExtrudeGeometry(shape(w - 2 * b, d - 2 * b, r || .05), { depth: h - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 4 }); e.translate(0, 0, b); return e
  }
  function cyl(r1, r2, h, n) { var g = new THREE.CylinderGeometry(r2, r1, h, n || 28); g.rotateX(PI / 2); g.translate(0, 0, h / 2); return g }
  function tube(pts, r) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]) })), 40, r, 10, false) }

  function Lab(w, at) {
    var T = THREE, me = this; this.w = w; this.at = at; this.clock = 0; this.p = {}; this.hits = []; this.kick = {}
    var G = this.g = new T.Group; G.position.set(at[0], at[1], 0); G.visible = false; w.scene.add(G)
    this.u = { uB: { value: 0 }, uCol: { value: [] }, uMat: { value: NAMES.map(function (n) { return new T.Vector3(KIND[n][2], KIND[n][3], KIND[n][4]) }) }, uGlow: { value: new T.Color('#a690ff') }, uOff: { value: 0 }, uLt: { value: 0 } }
    this.parts = []; this.room(); this.bake(); this.movers(); this.theme(w.light); w.lab = this
    var old = w.theme; w.theme = function (l) { old.call(w, l); me.theme(l) }
  }
  var P = Lab.prototype
  // ---- the room, station by station. add(geometry, kind, x, y, z, second it appears, how far it drops)
  P.add = function (g, kind, x, y, z, t, drop, rot, plain) { if (rot) { if (rot[0]) g.rotateX(rot[0]); if (rot[1]) g.rotateY(rot[1]); if (rot[2]) g.rotateZ(rot[2]) } g.translate(x, y, z); this.parts.push({ g: g, k: NAMES.indexOf(kind), t: t, d: drop == null ? 1.4 : drop, e: plain }) }
  P.room = function () {
    var a = this.add.bind(this), i, j, x, y, z, t
    // walls: three panels at the back, the dock door, one side wall
    for (i = 0; i < 4; i++) { x = -5.1 + i * 2.32; a(box(2.26, .14, 3.5, .06), 'wall', x, 4.35, 0, 4.2 + i * .22, 2.4); a(box(2.26, .05, .05, 0), 'glow', x, 4.25, 3.32, 4.7 + i * .22, 0, null, 1); a(box(2.26, .05, .035, 0), 'glow', x, 4.25, .12, 4.7 + i * .22, 0, null, 1) }
    a(box(.5, .22, 3.5, .06), 'trim', 3.27, 4.35, 0, 5.1, 2.4); a(box(.5, .22, 3.5, .06), 'trim', 6.05, 4.35, 0, 5.2, 2.4); a(box(3.28, .3, .75, .06), 'trim', 4.66, 4.35, 2.75, 5.35, 1.2); a(box(2.3, .06, .06, 0), 'glow', 4.66, 4.16, 2.70, 5.6, 0, null, 1)
    for (i = 0; i < 3; i++) { y = 3.2 - i * 2.05; a(box(.14, 2.0, 3.5 - i * .9, .06), 'wall', -6.32, y, 0, 4.0 - i * .1 + .4, 2.4); a(box(.05, 2.0, .035, 0), 'glow', -6.22, y, .12, 4.8, 0, null, 1) }
    // reference standards: a rack of instruments, and a cabinet with a set of brass weights
    x = -4.95; y = 3.55; t = 3.6; a(box(1.5, 1.0, 3.0, .08), 'body', x, y, 0, t); for (i = 0; i < 6; i++) { z = .28 + i * .43; a(box(1.32, .08, .37, .03), i % 2 ? 'trim' : 'steel', x, y - .52, z, t + .35 + i * .1, 0); a(box(.5, .05, .2, .02), 'glass', x - .28, y - .57, z + .085, t + .45 + i * .1, 0); for (j = 0; j < 3; j++) a(cyl(.045, .04, .06, 18), 'rubber', x + .16 + j * .17, y - .56, z + .19, t + .5 + i * .1, 0, [PI / 2, 0, 0], 1) }
    x = -3.1; a(box(1.7, .85, 1.05, .06), 'body', x, 3.65, 0, 3.8); a(box(.78, .05, .8, .03), 'trim', x - .41, 3.21, .12, 4.1, 0); a(box(.78, .05, .8, .03), 'trim', x + .41, 3.21, .12, 4.15, 0); a(box(1.8, .95, .07, .04), 'wood', x, 3.65, 1.05, 4.2, .6)
    // the calibration bench: the first thing to grow round the gauge
    y = 1.95; a(box(4.5, 1.35, .1, .06), 'wood', .2, y, .86, 1.9, .8);[[-1.9, -.5], [2.3, -.5], [-1.9, .5], [2.3, .5]].forEach(function (c, k) { a(box(.12, .12, .86, .02), 'steel', c[0], y + c[1], 0, 2.1 + k * .06, 0) }); a(box(4.2, 1.0, .06, .03), 'trim', .2, y, .28, 2.3, 0)
    a(box(4.4, .46, .06, .03), 'wood', .2, y + .42, 1.62, 2.5, .8); [-1.9, .2, 2.3].forEach(function (c) { a(box(.07, .3, .68, .02), 'steel', c, y + .42, .95, 2.4, 0) }); a(box(4.3, .03, .03, 0), 'glow', .2, y + .2, 1.6, 2.8, 0, null, 1)
    ;[[-1.45, .95], [-.35, .85], [1.55, 1.1]].forEach(function (c, k) { a(box(c[1], .42, .42, .04), k % 2 ? 'steel' : 'body', c[0], y + .42, 1.68, 2.8 + k * .14); a(box(c[1] * .5, .04, .22, .02), 'glass', c[0] - c[1] * .16, y + .2, 1.78, 2.95 + k * .14, 0); for (j = 0; j < 2; j++) a(cyl(.05, .045, .05, 18), 'rubber', c[0] + c[1] * (.2 + j * .17), y + .2, 1.89, 3 + k * .14, 0, [PI / 2, 0, 0], 1) })
    a(box(1.05, .7, .42, .06), 'trim', -1.25, y - .12, .96, 2.6); a(cyl(.05, .05, .1), 'brass', -.66, y - .1, 1.17, 2.9, 0, [0, PI / 2, 0]); a(tube([[-.6, y - .1, 1.17], [-.35, y - .3, 1.10], [-.12, y - .24, 1.04], [.06, y - .1, 1.04]], .026), 'rubber', 0, 0, 0, 3, 0, null, 1)
    a(box(.42, .42, .12, .04), 'steel', .25, y - .1, .96, 1.5, .5); a(cyl(.085, .085, .12), 'brass', .25, y - .1, 1.08, 1.6, .4)
    a(box(.5, .34, .04, .03), 'steel', 1.62, y - .02, .96, 2.7, 0); a(box(.08, .06, .4, .02), 'steel', 1.62, y + .06, .98, 2.75, 0); a(box(1.42, .07, .92, .05), 'body', 1.62, y, 1.22, 2.9)
    a(cyl(.34, .30, .06), 'steel', .3, .35, 0, 3.0, 0); a(cyl(.045, .045, .56), 'steel', .3, .35, .05, 3.05, 0)
    a(box(3.6, .22, .09, .04), 'steel', .2, 1.7, 3.5, 3.1, -1); a(box(3.4, .14, .04, 0), 'glow', .2, 1.7, 3.46, 3.3, -1, null, 1); a(cyl(.012, .012, 1.2), 'steel', -1.2, 1.7, 3.58, 3.1, -1, null, 1); a(cyl(.012, .012, 1.2), 'steel', 1.6, 1.7, 3.58, 3.1, -1, null, 1)
    // the front desk
    x = -4.5; y = -1.1; a(box(2.5, .85, 1.0, .08), 'body', x, y, 0, 5.4); a(box(2.7, 1.0, .08, .05), 'wood', x, y, 1.0, 5.6, .6); a(box(2.3, .04, .05, 0), 'glow', x, y - .44, .2, 5.9, 0, null, 1); a(box(.4, .3, .03, .03), 'steel', x - .35, y + .1, 1.08, 5.8, 0); a(box(.07, .05, .3, .02), 'steel', x - .35, y + .16, 1.1, 5.85, 0); a(box(1.15, .07, .76, .05), 'body', x - .35, y + .1, 1.28, 5.95); a(cyl(.19, .17, .05), 'wood', x + .75, y - .1, 1.08, 6, .4)
    // the review desk with the seal press
    x = 1.75; y = -1.55; a(box(2.3, 1.05, .09, .06), 'wood', x, y, .82, 6.0, .8);[[-1, -.38], [1, -.38], [-1, .38], [1, .38]].forEach(function (c) { a(box(.1, .1, .82, .02), 'steel', x + c[0], y + c[1], 0, 6.15, 0) }); a(box(.5, .62, .1, .04), 'body', x + .78, y + .05, .91, 6.3); a(box(.16, .16, .85, .04), 'steel', x + .78, y + .3, 1.0, 6.4, 0)
    // the shipping dock: rollers from the door to the front
    x = 4.66; for (i = 0; i < 2; i++) { a(box(.09, 5.6, .16, .03), 'steel', x + (i ? .72 : -.72), 1.25, .5, 5.6, .8); for (j = 0; j < 4; j++) a(box(.09, .09, .5, .02), 'steel', x + (i ? .72 : -.72), -1.2 + j * 1.65, 0, 5.7, 0); a(box(.09, 4.2, .16, .03), 'steel', x + (i ? .72 : -.72), 6.15, .5, 6.1, .8); a(box(.09, .09, .5, .02), 'steel', x + (i ? .72 : -.72), 7.9, 0, 6.2, 0) } for (i = 0; i < 42; i++) a(cyl(.065, .065, 1.36, 14), i % 6 === 5 ? 'glow' : 'steel', x - .68, -1.42 + i * .232, .6, 5.75 + i * .025, .5, [0, PI / 2, 0], 1)
    a(box(.8, .7, .62, .03), 'card', 6.3, .9, 0, 6.5); a(box(.62, .6, .5, .03), 'card', 6.25, .92, .62, 6.7); a(box(.7, .8, .8, .03), 'card', 6.4, -.1, 0, 6.6)
    // the customer's own site, a little way off
    x = -4.6; y = -5.3; a(box(2.0, .9, .08, .05), 'wood', x, y, .78, 7.2, .8);[[-.85, -.3], [.85, -.3], [-.85, .3], [.85, .3]].forEach(function (c) { a(box(.08, .08, .78, .02), 'steel', x + c[0], y + c[1], 0, 7.3, 0) }); a(box(1.0, .66, .04, .04), 'steel', x - .25, y - .05, .86, 7.45, .4)
  }
  // one mesh for all of it
  P.bake = function () {
    var T = THREE, pos = [], nor = [], inf = [], fr = [], L = [], LI = [], LF = [], B = new T.Box3, v = new T.Vector3
    this.parts.forEach(function (p) {
      var g = p.g.index ? p.g.toNonIndexed() : p.g, a = g.attributes.position.array, n = g.attributes.normal.array; B.setFromBufferAttribute(g.attributes.position); var cx = (B.min.x + B.max.x) / 2, cy = (B.min.y + B.max.y) / 2, z0 = B.min.z, h = Math.max(.02, B.max.z - z0)
      for (var i = 0; i < a.length; i++) { pos.push(a[i]); nor.push(n[i]) } for (i = 0; i < a.length / 3; i++) { inf.push(p.t, p.k, p.d); fr.push(cx, cy, z0, h) }
      if (!p.e) { var bx = new T.BoxGeometry(B.max.x - B.min.x, B.max.y - B.min.y, h), e = new T.EdgesGeometry(p.g.type === 'CylinderGeometry' ? p.g : bx, 40); if (p.g.type !== 'CylinderGeometry') e.translate(cx, cy, z0 + h / 2); var q = e.attributes.position.array; for (i = 0; i < q.length; i++) L.push(q[i]); for (i = 0; i < q.length / 3; i++) { LI.push(p.t, p.k, p.d); LF.push(cx, cy, z0, h) } }
    })
    function buf(ps, ns, i, f) { var g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); if (ns) g.setAttribute('normal', new T.Float32BufferAttribute(ns, 3)); g.setAttribute('aI', new T.Float32BufferAttribute(i, 3)); g.setAttribute('aF', new T.Float32BufferAttribute(f, 4)); return g }
    var u = this.u, V = 'attribute vec3 aI;attribute vec4 aF;uniform float uB;varying float vK,vG,vH;\nvec3 grow(vec3 p){float q=clamp((uB-aI.x)/.85,0.,1.),b=1.-q;float e=1.-b*b*b*(1.-2.2*q);vG=q;vH=(p.z-aF.z)/aF.w;vK=aI.y;p.xy=aF.xy+(p.xy-aF.xy)*mix(.55,1.,min(1.,e));p.z+=(1.-e)*aI.z;return p;}\n'
    var m = new T.MeshStandardMaterial({ envMap: this.w.env, envMapIntensity: 1, side: T.DoubleSide }); m.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, u); s.vertexShader = V + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=grow(position);')
      s.fragmentShader = 'varying float vK,vG,vH;uniform vec3 uCol[' + NAMES.length + '],uMat[' + NAMES.length + '],uGlow;uniform float uOff,uLt;\n' + s.fragmentShader.replace('#include <color_fragment>', 'if(vG<=.12)discard;float cut=(vG-.12)/.62;if(vH>cut)discard;int kk=int(vK+.5);vec3 mm=uMat[kk];diffuseColor.rgb=uCol[kk];').replace('float roughnessFactor = roughness;', 'float roughnessFactor=mm.y;').replace('float metalnessFactor = metalness;', 'float metalnessFactor=mm.x;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mm.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mm.x;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=uCol[kk]*mm.z*(1.-uOff*.9);totalEmissiveRadiance+=uGlow*exp(-(cut-vH)*26.)*2.4*step(vG,.999)*(1.-smoothstep(.75,1.,vG));totalEmissiveRadiance+=uCol[kk]*(1.-mm.x)*uLt*.42;')
    }
    this.mesh = new T.Mesh(buf(pos, nor, inf, fr), m); this.mesh.frustumCulled = false; this.g.add(this.mesh)
    this.lm = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uB: u.uB, c: u.uGlow, a: { value: .34 } }, vertexShader: V + 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(grow(position),1.);gl_Position.z-=.0006*gl_Position.w;}', fragmentShader: 'varying float vK,vG,vH;uniform vec3 c;uniform float a;void main(){if(vG<=0.)discard;float f=smoothstep(0.,.25,vG)*mix(1.,a,smoothstep(.55,1.,vG));gl_FragColor=vec4(mix(c,vec3(1.),.35*(1.-vG)),f);}' })
    this.lines = new T.LineSegments(buf(L, null, LI, LF), this.lm); this.lines.frustumCulled = false; this.lines.renderOrder = 1; this.g.add(this.lines); this.parts = null
  }
  P.theme = function (l) {
    var u = this.u; u.uCol.value = NAMES.map(function (n) { return new THREE.Color(KIND[n][l ? 1 : 0]) }); u.uGlow.value.set(l ? '#6e52e6' : '#a690ff'); u.uLt.value = l ? 1 : 0; this.lm.uniforms.a.value = l ? .55 : .34
    var me = this; Object.keys(this.mats).forEach(function (k) { var m = me.mats[k]; if (KIND[k]) { m.color.set(KIND[k][l ? 1 : 0]); m.emissive.set(KIND[k][l ? 1 : 0]); m.emissiveIntensity = KIND[k][4] + (l ? .42 * (1 - KIND[k][2]) : .02) } }); this.cone.material.uniforms.a.value = l ? .10 : .20; this.sheetArt(l); this.screens.forEach(function (s) { s.load(l) })
    this.sign.material.map = this.signs[l ? 1 : 0]; this.sign.material.needsUpdate = true
  }
  // ---- things that move
  P.mat = function (k) { var K = KIND[k]; return this.mats[k] || (this.mats[k] = new THREE.MeshStandardMaterial({ color: K[0], metalness: K[2], roughness: K[3], emissive: K[0], emissiveIntensity: K[4], envMap: this.w.env, side: THREE.DoubleSide })) }
  P.movers = function () {
    var T = THREE, me = this, G = this.g, M = {}; this.mats = {}; this.screens = []; this.m = M
    function mesh(g, k, to, x, y, z) { var o = new T.Mesh(g, typeof k === 'string' ? me.mat(k) : k); o.position.set(x || 0, y || 0, z || 0); (to || G).add(o); return o }
    function group(x, y, z) { var g = new T.Group; g.position.set(x, y, z); G.add(g); return g }
    // roll-up door
    M.door = group(4.66, 4.3, 0); for (var i = 0; i < 9; i++) mesh(box(2.3, .07, .29, .02), i % 2 ? 'trim' : 'body', M.door, 0, 0, i * .305)
    // the box: walls, four flaps, tape, label
    var b = M.box = group(0, 0, 0), W = 1.02, D = .8, H = .92, th = .03; mesh(box(W, D, th, 0), 'card', b); mesh(box(W, th, H, 0), 'card', b, 0, -D / 2); mesh(box(W, th, H, 0), 'card', b, 0, D / 2); mesh(box(th, D, H, 0), 'card', b, -W / 2); mesh(box(th, D, H, 0), 'card', b, W / 2); M.flaps = []
    ;[[0, -D / 2, W, D / 2, 0], [0, D / 2, W, D / 2, PI], [-W / 2, 0, D, W / 2, -PI / 2], [W / 2, 0, D, W / 2, PI / 2]].forEach(function (f, k) { var h = new T.Group, q = new T.Group; h.position.set(f[0], f[1], H + (k < 2 ? .012 : 0)); h.rotation.z = f[4]; var g = box(f[2] * .98, f[3], .022, 0); g.translate(0, f[3] / 2, 0); mesh(g, 'card', q); h.add(q); b.add(h); M.flaps.push(q) })
    M.tape = mesh(box(.16, D + .02, .012, 0), 'glow', b, 0, 0, H + .035); M.lab = mesh(new T.PlaneGeometry(.44, .3), new T.MeshBasicMaterial({ color: '#ffffff' }), b, .18, -D / 2 - .034, .55); M.lab.rotation.x = PI / 2; this.lc = document.createElement('canvas'); this.lc.width = 220; this.lc.height = 150; M.lab.material.map = new T.CanvasTexture(this.lc)
    var c = this.lc.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 220, 150); c.fillStyle = '#17121f'; c.font = '600 24px Arch,sans-serif'; c.fillText('Pressure gauge', 16, 38); for (i = 0; i < 34; i++) c.fillRect(16 + i * 5.5, 62, (i * 7 % 5) * .7 + 1, 66)
    // screens on the desks show the real software
    var blank = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.colorSpace = T.SRGBColorSpace; blank.needsUpdate = true
    function scr(src, w, h, x, y, z, rx, rz, t0, to) { var m = new T.MeshBasicMaterial({ color: '#000', map: blank }), o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz || 0); (to || G).add(o); o.t0 = t0; me.screens.push({ o: o, load: function (l) { var u = (MS.base || '') + 'scene/screens/' + src + (l ? '-light' : '-dark') + '.webp'; if (this.u === u) return; this.u = u; me.w.picture(u, function (t) { t.colorSpace = T.SRGBColorSpace; me.w.r.initTexture(t); m.map = t }) } }); return o }
    scr('readings-m', 1.30, .79, 1.62, 1.905, 1.68, PI / 2, 0, 3.6); scr('quote', 1.04, .64, -4.85, -1.045, 1.66, PI / 2, 0, 6.6)
    var lap = M.laptop = group(-4.85, -5.05, .9); mesh(box(1.0, .04, .66, .04), 'body', lap); scr('portal', .93, .58, 0, -.024, .33, PI / 2, 0, 0, lap); lap.rotation.x = -.22
    // numbers on the instruments
    this.dc = document.createElement('canvas'); this.dc.width = 512; this.dc.height = 256; this.dt = new T.CanvasTexture(this.dc); M.ref = mesh(new T.PlaneGeometry(.82, .3), new T.MeshBasicMaterial({ map: this.dt }), G, -1.25, 1.467, 1.2); M.ref.rotation.x = PI / 2
    M.leds = []; for (i = 0; i < 6; i++) { var L = mesh(new T.PlaneGeometry(.44, .14), new T.MeshBasicMaterial({ color: '#8f78ff', transparent: true, opacity: .0 }), G, -5.23, 2.945, .28 + i * .43 + .185); L.rotation.x = PI / 2; M.leds.push(L) }
    ;[[-1.60, .4], [-.49, .36], [1.37, .48]].forEach(function (c) { var L = mesh(new T.PlaneGeometry(c[1], .15), new T.MeshBasicMaterial({ color: '#8f78ff', transparent: true, opacity: 0 }), G, c[0], 2.125, 1.89); L.rotation.x = PI / 2; M.leds.push(L) })
    // brass weights, bell, duck, stool, seal press
    M.w = [.2, .165, .135, .11, .085].map(function (r, k) { var g = group(-3.72 + k * .34 - k * k * .012, 3.45, 1.12); mesh(cyl(r, r, r * 1.7, 32), 'brass', g); mesh(cyl(r * .34, r * .5, r * .5, 24), 'brass', g, 0, 0, r * 1.7); mesh(new T.SphereGeometry(r * .5, 20, 14), 'brass', g, 0, 0, r * 2.4); return g })
    M.bell = group(-3.75, -1.2, 1.13); var bg = new T.SphereGeometry(.15, 28, 14, 0, 2 * PI, 0, PI / 2); bg.rotateX(PI / 2); mesh(bg, 'brass', M.bell); mesh(cyl(.026, .026, .05), 'steel', M.bell, 0, 0, .15)
    M.duck = group(1.02, 1.42, .97); var d = new T.SphereGeometry(.15, 24, 18); d.scale(1.25, .95, .85); mesh(d, 'yellow', M.duck, 0, 0, .12); mesh(new T.SphereGeometry(.1, 22, 16), 'yellow', M.duck, -.1, 0, .30); var bk = new T.ConeGeometry(.045, .1, 14); bk.rotateZ(PI / 2); mesh(bk, 'card', M.duck, -.22, 0, .29); var tl = new T.ConeGeometry(.06, .14, 14); tl.rotateZ(-PI / 3); mesh(tl, 'yellow', M.duck, .19, 0, .19);[-1, 1].forEach(function (s) { mesh(new T.SphereGeometry(.016, 10, 8), 'rubber', M.duck, -.175, s * .05, .335) }); M.duck.rotation.z = -.5 + PI / 2 * .35
    M.stool = group(.3, .35, .6); mesh(cyl(.36, .38, .11), 'wood', M.stool)
    M.press = group(2.53, -1.5, 1.62); mesh(box(.5, .52, .14, .05), 'body', M.press); mesh(cyl(.13, .13, .3), 'steel', M.press, 0, -.08, -.28); mesh(cyl(.17, .17, .06), 'glow', M.press, 0, -.08, -.32)
    // the certificate
    this.cc = document.createElement('canvas'); this.cc.width = 720; this.cc.height = 930; this.ct = new T.CanvasTexture(this.cc); this.ct.colorSpace = T.SRGBColorSpace; this.ct.anisotropy = 8; M.cert = new T.Mesh(new T.PlaneGeometry(.72, .93, 12, 1), new T.MeshBasicMaterial({ map: this.ct, side: T.DoubleSide, transparent: true })); G.add(M.cert)
    this.ic = document.createElement('canvas'); this.ic.width = 720; this.ic.height = 930; this.it = new T.CanvasTexture(this.ic); this.it.colorSpace = T.SRGBColorSpace; this.it.anisotropy = 8; M.inv = new T.Mesh(M.cert.geometry, new T.MeshBasicMaterial({ map: this.it, side: T.DoubleSide, transparent: true })); G.add(M.inv)
    // light: a cone under the lamp, a beam on the first gauge, and the request itself
    function beam(r0, r1, h, a) { var g = new T.CylinderGeometry(r0, r1, h, 48, 1, true); g.rotateX(PI / 2); g.translate(0, 0, h / 2); return new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { a: { value: a }, c: { value: new T.Color('#8f78ff') } }, vertexShader: 'varying float z;varying vec3 n,e;void main(){z=position.z/' + h.toFixed(2) + ';vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*vec3(position.xy,0.));e=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float z;varying vec3 n,e;uniform float a;uniform vec3 c;void main(){float f=pow(abs(dot(n,e)),1.6);gl_FragColor=vec4(c*a*f*pow(clamp(z,0.,1.),1.3),1.);}' })) }
    this.cone = beam(.9, 2.1, 2.5, .2); this.cone.scale.set(1, .5, 1); this.cone.position.set(.2, 1.75, .96); G.add(this.cone); M.beam = beam(.28, 1.0, 9, .8); M.beam.position.set(.25, 1.85, 1.0); G.add(M.beam)
    M.hex = mesh(cyl(.2, .2, .07, 6), new T.MeshBasicMaterial({ color: '#cbbdff' })); M.hex2 = mesh(cyl(.2, .2, .07, 6), new T.MeshBasicMaterial({ color: '#cbbdff' }))
    // the sign on the wall
    this.signs = ['metraslate-mark.svg', 'metraslate-mark-light-wide.svg'].map(function (f) { var cv = document.createElement('canvas'); cv.width = 864; cv.height = 720; var t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; var im = new Image; im.onload = function () { cv.getContext('2d').drawImage(im, 0, 0, 864, 720); t.needsUpdate = true; if (me.w.onload) me.w.onload() }; im.src = (MS.base || '') + 'brand/' + f; return t }); M.sign = this.sign = new T.Mesh(new T.PlaneGeometry(2.5, 2.08), new T.MeshBasicMaterial({ map: this.signs[0], transparent: true, depthWrite: false })); this.sign.position.set(.2, 4.24, 2.42 + .22); this.sign.rotation.x = PI / 2; G.add(this.sign)
    // what answers a touch, as rough boxes: name, x, y, z, half sizes
    this.hits = [['duck', 1.02, 1.42, 1.15, .32, .3, .3], ['bell', -3.75, -1.2, 1.25, .35, .35, .35], ['weights', -3.1, 3.45, 1.35, .95, .4, .4], ['rack', -4.95, 3.2, 1.5, .8, .5, 1.5], ['lamp', .2, 1.7, 3.5, 1.9, .3, .25], ['stool', .3, .35, .5, .45, .45, .4], ['press', 2.53, -1.5, 1.5, .4, .4, .6], ['door', 4.66, 4.3, 1.3, 1.2, .3, 1.3], ['sign', .2, 4.24, 2.6, 1.2, .2, 1], ['ref', -1.25, 1.8, 1.2, .55, .4, .3]].map(function (h) { return { n: h[0], b: new T.Box3(new T.Vector3(h[1] - h[4], h[2] - h[5], h[3] - h[6]), new T.Vector3(h[1] + h[4], h[2] + h[5], h[3] + h[6])) } })
  }
  // the certificate, drawn as it is filled in: rows, two sign-offs, seal
  P.sheetArt = function (l) {
    var c = this.cc.getContext('2d'), s = this.certState || [0, 0, 0, 0], W = 720, i; c.clearRect(0, 0, W, 930); c.fillStyle = '#fbfaff'; c.beginPath(); c.roundRect(0, 0, W, 930, 22); c.fill(); c.fillStyle = '#6e52e6'; c.fillRect(0, 0, W, 12)
    c.fillStyle = '#17121f'; c.font = '40px ArchExpS,sans-serif'; c.fillText('Certificate of', 48, 92); c.fillText('Calibration', 48, 140); c.font = '600 25px Arch,sans-serif'; c.fillStyle = '#625d6b'; c.fillText('Pressure gauge, 0 to 300 psi', 48, 186)
    c.font = '600 21px Arch,sans-serif'; ['Set Point', 'Lower Limit', 'Reading', 'Upper Limit', 'Result'].forEach(function (t, k) { c.fillText(t, [48, 186, 330, 446, 594][k], 246) })
    ;[[0, -3, 0, 3], [50, 47, 50, 53], [100, 97, 100, 103], [150, 147, 151, 153]].forEach(function (r, k) { var on = MS.clamp(s[0] * 4.4 - k, 0, 1); c.globalAlpha = on; var y = 292 + k * 54; c.fillStyle = k === 3 ? '#ece7ff' : '#f3f1fb'; c.fillRect(36, y - 34, 648, 48); c.fillStyle = '#17121f'; c.font = '600 25px Arch,sans-serif';[r[0] + ' psi', r[1], r[2], r[3], 'Pass'].forEach(function (t, j) { c.fillStyle = j === 4 ? '#1c8f5f' : '#17121f'; c.fillText(t, [48, 186, 330, 446, 594][j], y) }); c.globalAlpha = 1 })
    ;[['Technician signed', s[1]], ['Second person reviewed', s[2]]].forEach(function (r, k) { var y = 584 + k * 74; c.strokeStyle = '#cfc8e6'; c.lineWidth = 3; c.beginPath(); c.roundRect(48, y - 34, 46, 46, 10); c.stroke(); if (r[1] > 0) { c.save(); c.globalAlpha = Math.min(1, r[1] * 1.5); c.fillStyle = '#6e52e6'; c.beginPath(); c.roundRect(48, y - 34, 46, 46, 10); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(59, y - 11); c.lineTo(68, y - 1); c.lineTo(84, y - 22); c.stroke(); c.restore() } c.fillStyle = r[1] > .2 ? '#17121f' : '#8a8693'; c.font = '600 28px Arch,sans-serif'; c.fillText(r[0], 114, y) })
    if (s[3] > 0) { var k = s[3], z = MS.lerp(2.1, 1, Math.min(1, k * 1.6)); c.save(); c.translate(560, 800); c.scale(z, z); c.rotate(-.12); c.globalAlpha = Math.min(1, k * 2); c.beginPath(); for (i = 0; i < 6; i++) c.lineTo(94 * cos(i * PI / 3), 94 * sin(i * PI / 3)); c.closePath(); c.fillStyle = '#6e52e6'; c.fill(); c.lineWidth = 6; c.strokeStyle = '#b9a8f7'; c.beginPath(); for (i = 0; i < 6; i++) c.lineTo(78 * cos(i * PI / 3), 78 * sin(i * PI / 3)); c.closePath(); c.stroke(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '27px ArchExpS,sans-serif'; c.fillText('Sealed', 0, 10); c.restore(); c.textAlign = 'start' }
    this.ct.needsUpdate = true
  }
  P.invoiceArt = function () {
    var c = this.ic.getContext('2d'); c.fillStyle = '#fbfaff'; c.beginPath(); c.roundRect(0, 0, 720, 930, 22); c.fill(); c.fillStyle = '#6e52e6'; c.fillRect(0, 0, 720, 12); c.fillStyle = '#17121f'; c.font = '64px ArchExpS,sans-serif'; c.fillText('Invoice', 48, 120)
    ;[[250, 'Calibration'], [340, 'Certificate'], [430, 'Return shipping']].forEach(function (r) { c.fillStyle = '#f3f1fb'; c.fillRect(36, r[0] - 50, 648, 74); c.fillStyle = '#625d6b'; c.font = '600 34px Arch,sans-serif'; c.fillText(r[1], 60, r[0]); c.fillStyle = '#cfc8e6'; c.beginPath(); c.roundRect(540, r[0] - 26, 120, 24, 12); c.fill() })
    c.fillStyle = '#ece7ff'; c.fillRect(36, 560, 648, 120); c.fillStyle = '#17121f'; c.font = '40px ArchExpS,sans-serif'; c.fillText('Total', 60, 634); c.fillStyle = '#6e52e6'; c.beginPath(); c.roundRect(470, 600, 190, 40, 20); c.fill(); this.it.needsUpdate = true
  }
  P.cert = function (a, b, c, d) { var s = [a, b, c, d].map(function (v) { return Math.round(v * 8) / 8 }); if (String(s) !== String(this.certState)) { this.certState = s; this.sheetArt(this.w.light); if (!this.inked) { this.inked = 1; this.invoiceArt() } } }
  P.number = function (v) { var t = v.toFixed(1), c; if (t === this.shown) return; this.shown = t; c = this.dc.getContext('2d'); c.fillStyle = '#07060c'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#cdbfff'; c.textAlign = 'right'; c.font = '112px ArchExpS,sans-serif'; c.fillText(t, 396, 166); c.font = '600 44px Arch,sans-serif'; c.fillText('psi', 490, 166); this.dt.needsUpdate = true }
  // ---- touch
  P.tap = function (cx, cy) {
    if (!this.g.visible || this.clock < 7) return false; var T = THREE, r = this.ray || (this.ray = new T.Raycaster), w = this.w, rc = w.el.getBoundingClientRect(), o = this.g.position, best = null, bd = 1e9, me = this
    r.setFromCamera(new T.Vector2((cx - rc.left) / rc.width * 2 - 1, 1 - (cy - rc.top) / rc.height * 2), w.cam); r.ray.origin.sub(o); var v = new T.Vector3
    var g = w.g.position, list = this.hits.concat(w.s.gs > .05 ? [{ n: 'gauge', b: new T.Box3(new T.Vector3(g.x - o.x - .5, g.y - o.y - .4, g.z - .6), new T.Vector3(g.x - o.x + .5, g.y - o.y + .4, g.z + .5)) }] : []); if (this.p.box && this.p.box.o > .5) { var b = this.p.box; list.push({ n: 'box', b: new T.Box3(new T.Vector3(b.x - .55, b.y - .45, b.z), new T.Vector3(b.x + .55, b.y + .45, b.z + 1)) }) }
    list.forEach(function (h) { if (r.ray.intersectBox(h.b, v)) { var d = v.distanceTo(r.ray.origin); if (d < bd) { bd = d; best = h.n } } }); if (!best) return false; if (best === 'lamp') this.off = !this.off; this.kick[best] = performance.now(); return true
  }
  P.k = function (n) { var t = this.kick[n]; return t ? (performance.now() - t) / 1000 : 99 }
  function hop(t, h, n) { var a = Math.floor(t / .42), q = t / .42 - a; return a < (n || 3) ? h * Math.pow(.45, a) * 4 * q * (1 - q) : 0 }
  P.pose = function (p) { this.p = p }
  P.draw = function (t) {
    var G = this.g, m = this.m, p = this.p, B = this.clock, e = this, w = this.w, on = function (a, d) { return MS.clamp((B - a) / (d || .5), 0, 1) }; G.visible = B > 0 && !!p.show; p.show = false; if (!G.visible) return
    this.u.uB.value = B; var off = this.off ? 1 : 0; this.u.uOff.value += (off - this.u.uOff.value) * .2
    function pop(o, a, base) { var q = on(a, .7), b = 1 - q, s = Math.max(.001, 1 - b * b * b * (1 - 2.6 * q)); o.visible = q > 0; o.scale.setScalar(s * (base || 1)) }
    var kd = e.k('door'); m.door.position.z = 2.62 * Math.max(p.door || 0, .28 * Math.exp(-kd * 1.6) * (kd < 4 ? 1 : 0)); m.door.visible = B > 5.4; m.door.children.forEach(function (c, i) { c.visible = c.position.z + m.door.position.z < 2.9 && B > 5.4 + i * .05 })
    m.w.forEach(function (g, i) { pop(g, 4.4 + i * .1); g.position.z = 1.12 + hop(Math.max(0, e.k('weights') - i * .09), .55); g.rotation.z = Math.min(1, e.k('weights')) * PI })
    pop(m.bell, 6.3); var kb = Math.min(e.k('bell'), p.ding == null ? 99 : p.ding); m.bell.rotation.set(sin(kb * 42) * .22 * Math.exp(-kb * 4), cos(kb * 37) * .18 * Math.exp(-kb * 4), 0); m.bell.scale.multiplyScalar(1 + .35 * Math.exp(-kb * 6))
    pop(m.duck, 8.2); var kq = Math.min(e.k('duck'), p.duck == null ? 99 : p.duck); m.duck.position.z = .97 + hop(kq, .7); m.duck.rotation.z = .05 + (kq < .5 ? kq / .5 * 2 * PI : 0) + sin(t * 1.3) * .06; m.duck.rotation.y = sin(kq * 18) * .3 * Math.exp(-kq * 3)
    pop(m.stool, 3.2); m.stool.rotation.z = 9 * (1 - Math.exp(-Math.min(9, e.k('stool')) * 1.1)); pop(m.press, 6.6); var ks = e.k('press'), st = Math.max(p.stamp || 0, ks < .7 ? sin(PI * ks / .7) : 0); m.press.position.z = 1.72 - .37 * st
    pop(m.laptop, 7.6); this.screens.forEach(function (s) { if (s.o.parent === G) s.o.visible = B > s.o.t0; var c = s.o.material.color, q = seg(B, s.o.t0 + (s.o.parent === G ? 0 : 7.9), s.o.t0 + (s.o.parent === G ? .6 : 8.4)) * (1 - e.u.uOff.value * .0); c.setScalar(q) })
    m.ref.visible = B > 3.3; this.number((p.ref || 0)); var kr = e.k('rack'), kf = e.k('ref'); if (kf < 1.4) this.number(Math.abs(sin(kf * 40)) * 300)
    m.leds.forEach(function (L, i) { var b = on(4.2 + i * .12, .4); L.material.opacity = (kr < 2.4 ? (sin(kr * 16 - i * 1.1) > 0 ? .95 : .1) : .34 + .22 * sin(t * (1.1 + i * .37) + i * 2)) * b })
    this.cone.visible = B > 3.4; this.cone.material.uniforms.a.value = (w.light ? .10 : .22) * on(3.5, .6) * (1 - this.u.uOff.value); m.beam.material.uniforms.a.value = (w.light ? .25 : .85) * (p.beam || 0); m.beam.visible = (p.beam || 0) > .01
    var kg = e.k('sign'), fl = B < 5.8 ? 0 : B < 6.6 ? (sin(B * 61) + sin(B * 23) > -.2 ? .9 : .15) : 1; if (kg < .9) fl = sin(kg * 70) > 0 ? 1 : .2; this.sign.visible = fl > 0; this.sign.material.opacity = fl
    // box
    var b = p.box || { o: 0 }; m.box.visible = b.o > .01; if (m.box.visible) { var kx = e.k('box'); m.box.position.set(b.x, b.y, b.z + hop(kx, .4)); m.box.rotation.set(0, sin(kx * 20) * .1 * Math.exp(-kx * 3), b.r || 0); m.box.scale.setScalar(b.o); m.flaps.forEach(function (f, i) { f.rotation.x = (i < 2 ? 1 : .96) * PI * .62 * b.open * 1.08 }); m.tape.visible = b.open < .02 }
    // certificate
    ;[[p.cert, m.cert], [p.inv, m.inv]].forEach(function (q) { var c = q[0], o = q[1]; o.visible = !!(c && c.o > .01); if (o.visible) { o.position.set(c.x, c.y, c.z); o.scale.setScalar(c.s); o.material.opacity = c.o; o.quaternion.copy(w.cam.quaternion) } })
    ;[m.hex, m.hex2].forEach(function (h, i) { var q = (p.hex || [])[i]; h.visible = !!q; if (q) { h.position.set(q[0], q[1], q[2]); h.rotation.set(t * 3, t * 2.3, 0); h.scale.setScalar(q[3] || 1) } })
    var kk = e.k('gauge'); if (kk < 1.6 && w.g.visible) { w.g.position.z += hop(kk, .35); w.needle.rotation.z -= 2 * PI * (1 - Math.exp(-kk * 4)) * (kk < 1.5 ? 1 : 0) }
  }
  MS.Lab = Lab

  // ---- the 30 second story
  Lab.story = function (w, at) {
    var X = at[0], Y = at[1], F = w.lab.floor = []; for (var i = 0; i < 10242; i++) { var x = w.flat[2 * i] - X, y = w.flat[2 * i + 1] - Y; if (x > -7.4 && x < 7.4 && y > -3.2 && y < 5.4) F.push([i, Math.hypot(x - .25, y - 1.85), 0]); else if (Math.hypot(x + 4.6, y + 5.3) < 1.95) F.push([i, 0, 1]) }
    var bx = X + .25, by = Y + 1.85, GZ = 1.98, desk = [-4.85, -5.05, 1.45], front = [-4.85, -1.05, 1.7]
    var track = MS.track([
      [0, { x: bx, y: by, z: 2.0, gx: bx, gy: by, gz: GZ + .55, gs: .44, fit: .92, fov: 34, tilt: 74, turn: -20, gtilt: 74, gturn: -20, psi: 150, idle: .25, fade: 7, dust: 1 }],
      [2, { fit: 1.05, turn: 4, gturn: 0, gz: GZ, z: 1.9 }],
      [4.4, { x: X, y: Y + 1.2, z: 1.1, fit: 5.000, fov: 40, tilt: 66, turn: -34, idle: .5 }],
      [8, { x: X - .2, y: Y + .2, z: .9, fit: 6.600, tilt: 58, turn: 22 }],
      [9, { x: X - .8, y: Y - .6, turn: 14, fit: 6.700 }],
      [10.4, { x: X - 4.75, y: Y - 5.1, z: 1.25, fit: 1.500, fov: 34, tilt: 70, turn: 8 }],
      [12.2, { turn: -4, fit: 1.550 }],
      [13.2, { x: X - 4.5, y: Y - 1.4, z: 1.35, fit: 2.100, tilt: 64, turn: 16 }],
      [14.4, { turn: 8 }],
      [15.4, { x: X + 4.3, y: Y + 2.2, z: 1.1, fit: 2.600, fov: 44, tilt: 60, turn: 26 }],
      [17.2, { x: X + 3.6, y: Y + 1.2, turn: 18, fit: 2.500 }],
      [18.2, { x: bx, y: by, z: 1.75, fit: 1.150, fov: 32, tilt: 78, turn: -6, gtilt: 80, gturn: 0 }],
      [21.6, { x: bx + .1, turn: 6, fit: 1.250 }],
      [22.8, { x: X + 1.9, y: Y - 1.5, z: 1.5, fit: 1.500, fov: 36, tilt: 62, turn: -10 }],
      [25, { turn: 2, fit: 1.450 }],
      [26, { x: X + 3.9, y: Y + 1.4, z: 1.1, fit: 2.900, fov: 44, tilt: 60, turn: -24 }],
      [27.2, { y: Y + 2.2, turn: -16 }],
      [28.2, { x: X - 4.75, y: Y - 5.1, z: 1.75, fit: 1.700, fov: 34, tilt: 70, turn: 6 }],
      [29, { turn: 0 }],
      [30, { x: X - 1.9, y: Y - 1.7, z: 1.1, fit: 6.100, fov: 40, tilt: 62, turn: -14 }]
    ])
    function arc(a, b, h, t) { return [MS.lerp(a[0], b[0], t), MS.lerp(a[1], b[1], t), MS.lerp(a[2], b[2], t) + 4 * h * t * (1 - t)] }
    function path(t) { // where the gauge is, relative to the room, and how big
      var bench = [.25, 1.85, GZ], site = [-3.95, -5.35, 1.66], out = [4.66, .2, 1.45]
      if (t < 9) return bench.concat(.44); if (t < 10.2) { var e = seg(t, 9, 10.2); return arc(bench, site, 2.2, e).concat(.44 - .1 * e) }
      if (t < 13.4) return site.concat(.34); if (t < 14.2) { e = seg(t, 13.4, 14.2); return arc(site, [-3.0, -5.3, .55], .8, e).concat(.34 * (1 - .75 * e)) }
      if (t < 16.6) return [4.66, .2, 1.1, 0]; if (t < 17.8) { e = seg(t, 16.6, 17.8); return arc(out, bench, 1.5, e).concat(MS.lerp(.1, .44, Math.min(1, e * 2.2))) }
      if (t < 25.2) return bench.concat(.44); if (t < 26) { e = seg(t, 25.2, 26); return arc(bench, [4.66, .2, .9], 1.6, e).concat(.44 * (1 - .8 * Math.max(0, e * 2 - 1))) } return [4.66, .2, .9, 0]
    }
    MS.stories.lab = {
      dur: 30, at: function (t, now) {
        var s = track(t), g = path(t); s.ox = X; s.oy = Y; s.gx = X + g[0]; s.gy = Y + g[1]; s.gz = g[2] + (t < 2 ? .55 * (1 - seg(t, .6, 2)) : 0); s.gs = g[3] < .02 ? 0 : g[3]
        if (t < 1.6) s.gturn += 360 * Math.pow(1 - seg(t, 0, 1.6), 2); if (t > 9 && t < 10.2) s.gturn += 360 * seg(t, 9, 10.2); if (t > 16.6 && t < 17.8) s.gturn -= 360 * seg(t, 16.6, 17.8); if (t > 25.2 && t < 26) s.gturn += 360 * seg(t, 25.2, 26)
        if (t > 2 && t < 17) { s.gturn += s.turn * .8; s.gtilt = MS.lerp(74, s.tilt, .8) }
        s.psi = t < 9 ? 150 + 10 * sin(now / 900) : t < 18.4 ? 0 : 151 * lin(t, 18.4, 18.4) + 0; if (t >= 18.4 && t < 24) { var n = [50, 100, 151, 151], k = Math.min(3, Math.floor((t - 18.4) / .75)), a = k ? n[k - 1] : 0; s.psi = MS.lerp(a, n[k], seg((t - 18.4) / .75 - k, 0, .6)) } else if (t >= 24) s.psi = 151 * (1 - seg(t, 24, 25))
        if (t > 14.95 && t < 16) { s.hx = X + 4.66; s.hy = Y + .2; s.hr = (t - 15.9) * 9; s.ha = t > 15.9 ? .3 * (1 - (t - 15.9) * 9 / 1) : 0 }
        return s
      },
      show: function (t, now, w, k) {
        var L = w.lab, p = { show: k > .02 }, B = t < 1 ? 0 : t < 8.6 ? (t - 1) * 1.18 + .0 : 9; L.clock = Math.max(.01, B) * (k < 1 ? k : 1); p.beam = (1 - seg(t, 2.4, 4)) * seg(t, .1, .8) * k
        // the floor lights up under the room as it grows
        F.forEach(function (f) { var a = f[2] ? seg(B, 6.8, 7.8) : seg(B, .2 + f[1] * .62, .8 + f[1] * .62), pulse = Math.exp(-Math.pow(B - .8 - f[1] * .62, 2) * 3); w.put(f[0], (a * .34 + pulse * .8 * (f[2] ? 0 : 1)) * k, a * .10 * k) })
        // the request: from the customer's laptop to the front desk, then the approval the same way
        if (t > 12.1 && t < 13.1) p.hex = [arc(desk, front, .55, seg(t, 12.1, 13.1)).concat(1)]
        p.ding = t > 13 && t < 15 ? t - 13 : null; p.duck = t > 21.2 && t < 22.6 ? t - 21.2 : null
        // the box: packed at the customer's, in through the door, opened, closed, out again
        var by = t < 15 ? 0 : t < 16.2 ? 7.2 - 7.0 * seg(t, 15, 16.2) : t < 26.2 ? .2 : .2 + 7.6 * seg(t, 26.2, 27.4)
        if (t > 12.8 && t < 14.9) p.box = { x: -3.0, y: -5.3 - 3 * seg(t, 14.4, 14.9), z: .1, o: seg(t, 12.8, 13.2) * (1 - seg(t, 14.6, 14.9)), open: 1 - seg(t, 14.0, 14.35) }
        else if (t >= 15 && t < 27.6) p.box = { x: 4.66, y: by, z: .68, o: 1, open: t < 20 ? seg(t, 16.2, 16.6) : 1 - seg(t, 25.95, 26.2) }
        p.door = Math.max(seg(t, 14.7, 15.2) * (1 - seg(t, 16.0, 16.6)), seg(t, 26, 26.5) * (1 - seg(t, 27.3, 27.8)))
        p.ref = t < 18.4 ? 0 : t < 24 ? [50, 100, 150, 150][Math.min(3, Math.floor((t - 18.4) / .75))] * 1 : 150 * (1 - seg(t, 24, 25))
        // the certificate: fills in, two sign-offs, the seal, then back to the customer
        L.cert(seg(t, 22.4, 23.3), seg(t, 23.4, 23.7), seg(t, 23.9, 24.2), seg(t, 24.5, 24.7)); p.stamp = seg(t, 24.2, 24.5) * (1 - seg(t, 24.7, 25.1))
        if (t > 21.9) { var up = seg(t, 21.9, 22.5), go = seg(t, 27.3, 28.3), big = 1 + .75 * seg(t, 28.9, 30), a = arc([1.55, -1.7, 1.75], [-5.3, -5.0, 2.25 + .35 * (big - 1)], 2.2, go); p.cert = { x: a[0] - .28 * (big - 1), y: a[1], z: a[2] - .7 * (1 - up), s: (1.62 * up + .001) * (1 - .5 * go) * big, o: up * (t > 25.2 ? 1 - seg(t, 25.2, 25.6) + seg(t, 27.3, 27.5) : 1) } }
        if (t > 27.5) { go = seg(t, 27.6, 28.6); a = arc([-4.5, -1.1, 1.9], [-4.4, -5.0, 2.25 + .35 * (big - 1)], 1.2, go); p.inv = { x: a[0] + .28 * (big - 1), y: a[1], z: a[2], s: .81 * seg(t, 27.5, 28) * big + .001, o: seg(t, 27.5, 27.8) } }
        L.pose(p)
        if (t > 24.5 && t < 26) w.burst(X + 2.1, Y - 1.7, 1.2, lin(t, 24.5, 25.8), .7 * k); if (t > 16.5 && t < 18) w.burst(X + 4.66, Y + .2, 1.5, lin(t, 16.6, 17.9), .55 * k)
        var o = function (a, b) { return seg(t, a, a + .4) * (1 - seg(t, b, b + .4)) * k }
        ;[['Reference standards', -4.1, 3.4, 3.25, 5.0], ['Calibration bench', .2, 1.8, 2.75, 5.4], ['Shipping dock', 4.66, 3.4, 4.3, 6.4], ['Front desk', -4.5, -1.1, 2.35, 6.8], ['Review desk', 1.75, -1.5, 2.1, 7.1]].forEach(function (l) { w.labels.push([l[0], X + l[1], Y + l[2], l[3], o(l[4], 8.8), 'step']) })
        w.labels.push(['Customer', X - 4.6, Y - 5.3, 2.0, o(8, 9.4), 'step'])
w.labels.push(['Request', X + MS.lerp(desk[0], front[0], seg(t, 12.1, 13.1)), Y + MS.lerp(desk[1], front[1], seg(t, 12.1, 13.1)), 1.95 + 4 * .55 * seg(t, 12.1, 13.1) * (1 - seg(t, 12.1, 13.1)), o(12.1, 13.0), 'step'])
        var press = function (a) { return t < a ? -seg(t, a - .9, a - .3) * (1 - seg(t, a - .15, a)) : lin(t, a, a + .7) }, dot = function (a) { return seg(t, a - .9, a - .5) * (1 - seg(t, a + .5, a + .8)) }
        MS.swing(w, 'portal', t, 10.3, 12.3, k, { h: .6, w: .86, tap: [.843, .87, press(11.5), dot(11.5)] }); MS.swing(w, 'quote', t, 13.2, 15.0, k, { h: .66, w: .8, tap: [.9, 0.139, press(14.3), dot(14.3)] }); MS.swing(w, 'readings', t, 19.9, 22.0, k, { y: -.30, h: .5 })
      }
    }
  }
})()
