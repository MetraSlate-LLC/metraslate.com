/* After hours: the lab closes, the lights go down, and MetraGnome is at the DJ booth. Load after crew.js; only demo.html uses it. Leave this
 * file out and the demo ends in the lit lab, with him at his door.
 *
 *   lab.club.play(seconds)  the party, by the second: the booth comes up, the crew hop in and dance; -1 puts it all away
 *   lab.club.at             the middle of the booth, in the room
 *   lab.club.drop()         a tap: everyone jumps and a ring runs out across the floor */
(function () {
  'use strict'
  var MS = window.MS, P = MS.Lab.prototype, M = MS.Lab.make, box = M.box, cyl = M.cyl, PI = Math.PI, sin = Math.sin, cos = Math.cos, movers = P.movers, draw = P.draw, theme = P.theme
  var AT = [.35, -1.5], BEAT = 60 / 96, SPOT = { customer: [-2.35, -1.05], service: [-3.05, .1], billing: [-3.35, -1.5], technician: [2.35, -1.05], shipping: [3.05, .1], reviewer: [3.4, -1.45], driver: [-1.35, -1.75] }
  P.movers = function () {
    movers.call(this); var T = THREE, me = this, K = this.kit, G = new T.Group, C = this.club = { g: G, at: AT, t: -1, hit: -9 }; G.position.set(AT[0], AT[1], 0); G.visible = false; this.g.add(G)
    var neon = new T.MeshBasicMaterial({ color: '#a58fff' }), dark = C.dark = new T.MeshStandardMaterial({ color: '#171226', metalness: .35, roughness: .38, envMap: this.w.env, envMapIntensity: .55 })
    function put(geo, m, x, y, z, to) { var o = new T.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); (to || G).add(o); return o }
    function flat(w, h, m, x, y, z, to) { var o = put(new T.PlaneGeometry(w, h), m, x, y, z, to); o.rotation.x = PI / 2; return o }
    function glow(c, a) { var cv = document.createElement('canvas'), q = cv.getContext('2d'), g; cv.width = cv.height = 128; g = q.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(0, 0, 128, 128); var t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: a }) }
    // the booth: a dark front with the mark on it, edged in neon, two decks and a mixer on top
    var B = C.booth = new T.Group; G.add(B)
    put(box(2.7, .8, 1.12, .07), dark, 0, 0, 0, B); put(box(2.9, 1.0, .07, .05), dark, 0, 0, 1.12, B); [[2.92, .035, .03, 0, -.5, 1.14], [2.72, .03, .03, 0, -.41, .06], [.03, .03, 1.06, -1.345, -.41, .06], [.03, .03, 1.06, 1.345, -.41, .06], [.035, 1.0, .03, -1.45, 0, 1.14], [.035, 1.0, .03, 1.45, 0, 1.14]].forEach(function (b) { put(box(b[0], b[1], b[2], 0), neon, b[3], b[4], b[5], B) })
    flat(1.22, 1.017, K.sewn, 0, -.425, .59, B).renderOrder = 3; put(box(.44, .56, .1, .03), dark, 0, .06, 1.19, B); [-.12, 0, .12].forEach(function (x, i) { put(box(.05, .05, .025, .01), neon, x, -.02 + .1 * (i % 2), 1.29, B) })
    C.decks = [-.78, .78].map(function (x) { put(box(.86, .7, .07, .04), dark, x, .06, 1.19, B); var d = new T.Group; d.position.set(x, .06, 1.265); B.add(d); put(cyl(.29, .29, .03, 40), K.mat('#0d0a16'), 0, 0, 0, d); put(cyl(.1, .1, .035, 28), neon, 0, 0, 0, d); put(box(.03, .16, .012, 0), neon, 0, .19, .028, d); return d })
    K.fuse(B); C.decks.forEach(K.fuse)
    // a stack of speakers each side, whose cones move with the beat
    C.cones = []; C.stacks = [-1, 1].map(function (s) {
      var S = new T.Group; S.position.set(s * 2.05, .25, 0); S.rotation.z = -s * .22; G.add(S); [[0, 1.0, .36], [1.0, .72, .25]].forEach(function (q) { put(box(.98, .8, q[1] - .03, .06), dark, 0, 0, q[0], S); var r = put(new T.TorusGeometry(q[2] + .02, .017, 8, 44), neon, 0, -.42, q[0] + q[1] / 2, S); r.rotation.x = PI / 2; var c = new T.Group; c.position.set(0, -.405, q[0] + q[1] / 2); S.add(c); var k = cyl(q[2], q[2] * .55, .05, 40); k.rotateX(PI / 2); put(k, K.mat('#2b2342'), 0, 0, 0, c); put(K.ball, K.mat('#4a3f70'), 0, -.03, 0, c).scale.set(q[2] * .36, .05, q[2] * .36); C.cones.push(c) }); K.fuse(S); return S
    })
    // light: a glow behind him and on the floor, and four beams that sweep slowly
    C.back = flat(7.4, 6, glow('rgba(124,92,255,.85)', 0), 0, 1.7, 1.9); C.pool = put(new T.PlaneGeometry(9, 6.5), glow('rgba(110,80,240,.7)', 0), 0, -1.2, .06)
    C.beams = [[-2.6, '#7c5cff'], [-1.1, '#c9b8ff'], [1.1, '#8f6bff'], [2.6, '#5b9dff']].map(function (b, i) {
      var g = new T.CylinderGeometry(.62, .05, 7, 32, 1, true); g.rotateX(PI / 2); g.translate(0, 0, 3.5); var o = put(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { a: { value: 0 }, c: { value: new T.Color(b[1]) } }, vertexShader: 'varying float z;varying vec3 n,e;void main(){z=position.z/7.;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*vec3(position.xy,0.));e=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float z;varying vec3 n,e;uniform float a;uniform vec3 c;void main(){gl_FragColor=vec4(c*a*pow(abs(dot(n,e)),1.5)*pow(clamp(1.-z,0.,1.),1.4),1.);}' }), b[0], 1.5, .1); o.renderOrder = 2; return o
    })
    // MetraGnome after hours: beanie, glasses, headphones
    var look = Object.assign({}, MS.host, { x: AT[0], y: AT[1] + .78, face: PI, beanie: function (h, m) {
      var knit = K.mat('#3d3266'), g = new T.Group; g.position.set(0, -.02, .07); h.add(g); K.fuse(g)
      put(K.turned([[.243, 0], [.266, .006], [.272, .03], [.272, .15], [.262, .17], [.25, .172]], 44, 1, .98), knit, 0, 0, 0, g); put(K.turned([[.25, .15], [.258, .2], [.245, .29], [.2, .38], [.12, .44], [.04, .46], [0, .462]], 44, 1, .98), m, 0, 0, 0, g); put(new T.TorusGeometry(.262, .009, 8, 48), neon, 0, 0, .176, g)
      g.add(K.mark([[.272, 0], [.272, .16], [.258, .2], [.245, .29]], .3, .02)); put(K.ball, m, 0, -.03, .02, h).scale.set(.215, .19, .16)
      var band = new T.TorusGeometry(.3, .022, 10, 40, PI); band.rotateX(PI / 2); band.scale(1, 1, 1.42); put(band, dark, 0, -.02, .06, h); [-1, 1].forEach(function (s) { var c = cyl(.105, .095, .08, 28); c.rotateY(s * PI / 2); put(c, dark, s * .235, -.02, 0, h); var r = put(new T.TorusGeometry(.075, .012, 8, 30), neon, s * .318, -.02, 0, h); r.rotation.y = PI / 2 })
    } })
    var dj = C.dj = K.gnome('dj', look); dj.g.visible = false; dj.g.scale.setScalar(look.size)
    this.w.scene.traverse(function (o) { if (G.children.indexOf(o) >= 0 && o.isMesh) o.frustumCulled = false })
    C.drop = function () { this.hit = this.t }
    C.play = function (t) { this.t = t }
    // columns of the floor behind him, as an equaliser
    var w = this.w; C.bars = []; for (var i = 0; i < 900; i++) { var x = w.flat[2 * i] - me.at[0] - AT[0], y = w.flat[2 * i + 1] - me.at[1] - AT[1]; if (y > 2.4 && y < 7.4 && Math.abs(x) < 9.5) C.bars.push([i, x, y]) }
  }
  P.theme = function (l) { theme.call(this, l); if (this.club) { var p = this.club.dj; p.m.color.set(p.c.shirt[0]); p.m.emissive.set(p.c.shirt[0]); p.m.emissiveIntensity = .2 } }
  // the bars behind him, the ring on the floor; called before the floor is drawn
  P.floorshow = function (s) {
    var C = this.club, t = C.t, w = this.w, on = MS.seg(t, 1.2, 2.4), b = t / BEAT; if (t < 0) return
    C.bars.forEach(function (c, i) { var h = .5 + .5 * sin(c[1] * .9 + t * 1.7) * cos(c[2] * 1.3 - t * 1.1 + i), k = Math.pow(1 - b % 1, 2); w.put(c[0], on * (.3 + .6 * h), on * (.25 + (2.1 + .28 * c[2]) * h * (.72 + .28 * k)) * MS.seg(t, 1.0 + Math.abs(c[1]) * .09, 2.0 + Math.abs(c[1]) * .09)) })
    var q = t - C.hit, e = q < 2 ? q / 2 : (b / 4) % 1; s.hx = this.at[0] + AT[0]; s.hy = this.at[1] + AT[1]; s.hr = 1 + 11 * e; s.ha = on * (q < 2 ? .55 : .3) * (1 - e) * Math.min(1, e * 6)
  }
  P.draw = function (now) {
    var C = this.club, t = C ? C.t : -1, me = this; draw.call(this, now); if (!C) return; var on = t >= 0 && this.g.visible, s = MS.seg
    if (on !== C.was) { C.was = on; C.g.visible = C.dj.g.visible = on; Object.keys(this.people).forEach(function (id) { var p = me.people[id]; if (p.stand) p.stand.visible = !on; if (!on) { p.g.position.set(p.c.x, p.c.y, 0); p.up.position.y = 0; p.arms.forEach(function (a) { a.rotation.set(0, 0, 0) }) } }); this.felt && Object.keys(this.felt).forEach(function (k) { me.felt[k].envMapIntensity = on ? .5 : .7 }) } if (!on) return
    var b = t / BEAT, pulse = Math.pow(1 - b % 1, 2.2), bob = Math.abs(sin(PI * b)), j = t - C.hit, jump = j >= 0 && j < .62 ? .62 * sin(PI * j / .62) : 0
    function up(o, a, d) { var q = MS.clamp((t - a) / d, 0, 1), e = 1 - q; o.visible = q > 0; o.scale.setScalar(Math.max(.001, 1 - e * e * e * (1 - 2.6 * q))) }
    C.booth.scale.set(1, 1, Math.max(.001, s(t, 0, .7))); C.stacks.forEach(function (o, i) { up(o, .35 + i * .12, .6) }); C.cones.forEach(function (c, i) { c.position.y = -.405 - .045 * pulse * (i % 2 ? .6 : 1) }); C.decks.forEach(function (d, i) { d.rotation.z = -t * (i ? 2.6 : 3.1) + (i ? .5 * sin(t * 2.2) * Math.max(0, sin(t * .7)) : 0) })
    var lit = s(t, .9, 2.0); C.back.material.opacity = lit * (.62 + .1 * pulse); C.pool.material.opacity = lit * (.5 + .1 * pulse); C.beams.forEach(function (o, i) { o.material.uniforms.a.value = s(t, 1.2 + i * .2, 2.2 + i * .2) * .62; o.rotation.set(-.12 + .16 * sin(t * .31 + i * 1.9), .5 * sin(t * .42 + i * 1.3) + (i - 1.5) * .16, 0) })
    // him: nodding on the beat, a hand on each deck, and now and then one hand in the air
    var p = C.dj, hey = s(sin(t * .62 - 1.1), .55, .8), k = MS.host.size; p.g.visible = t > .5; p.g.position.z = MS.lerp(-1.6, .5, 1 - Math.pow(1 - MS.clamp((t - .5) / .8, 0, 1), 3)) + .25 * jump; p.up.position.z = .035 * bob; p.up.rotation.set(-.05, .05 * sin(PI * b), 0); p.h.rotation.set(-.07 - .13 * bob, 0, .22 * sin(t * .5)); p.g.scale.setScalar(k)
    p.arms[0].rotation.set(-.12 + .1 * sin(t * 5.2), 0, .28 + .1 * sin(t * 2.6)); p.arms[1].rotation.set(MS.lerp(-.12, 1.75 + .22 * sin(PI * 2 * b), hey), 0, MS.lerp(-.28, .15, hey))
    Object.keys(this.people).forEach(function (id, i) {
      var p = me.people[id], a = SPOT[id], q = MS.clamp((t - 1.1 - i * .13) / .6, 0, 1), e = 1 - q, f = b + (i % 2 ? .5 : 0), o = i * 1.7, h = s(sin(t * .8 + o), .1, .6); p.g.visible = q > 0; p.g.scale.setScalar(Math.max(.001, 1 - e * e * e * (1 - 2.6 * q))); p.g.position.set(AT[0] + a[0], AT[1] + a[1], jump * (.8 + .2 * sin(o)))
      p.g.rotation.z = PI + (a[0] < 0 ? -.42 : .42) + .3 * sin(PI * f * .5 + o); p.z = p.g.rotation.z; p.up.position.z = .1 * Math.abs(sin(PI * f)); p.up.rotation.set(0, .09 * sin(PI * f), 0); p.h.rotation.set(-.08 * Math.abs(sin(PI * f)), .1 * sin(PI * f), 0); if (id === 'driver') me.phone.scale.setScalar(.001)
      p.arms.forEach(function (m, n) { m.rotation.set((n ? h : 1 - h) * 1.7 + .28 * sin(2 * PI * f + n * PI), 0, 0) })
    })
  }
})()
