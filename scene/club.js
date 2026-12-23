/* After hours: the lab closes, the lights go down, and MetraGnome is at the DJ booth. Load after crew.js; only demo.html uses it. Leave this
 * file out and the demo ends in the lit lab, with him at his door.
 *
 *   lab.club.play(seconds)  the party, by the second: the booth comes up, the crew hop in and dance; -1 puts it all away
 *   lab.club.at             the middle of the booth, in the room
 *   lab.club.drop()         a tap: everyone jumps and a ring runs out across the floor */
(function () {
  'use strict'
  var MS = window.MS, P = MS.Lab.prototype, M = MS.Lab.make, box = M.box, cyl = M.cyl, PI = Math.PI, sin = Math.sin, cos = Math.cos, movers = P.movers, draw = P.draw
  var AT = [.35, -1.5], BEAT = 60 / 96, SPOT = { customer: [-2.15, -1.3], service: [-2.75, -.55], billing: [-3.0, -1.75], technician: [2.15, -1.3], shipping: [2.75, -.55], reviewer: [3.0, -1.75], driver: [-1.2, -2.35] }
  P.movers = function () {
    movers.call(this); var T = THREE, me = this, K = this.kit, G = new T.Group, C = this.club = { g: G, at: AT, t: -1, hit: -9 }; G.position.set(AT[0], AT[1], 0); G.visible = false; this.g.add(G)
    var neon = new T.MeshBasicMaterial({ color: '#a58fff' }), dark = C.dark = new T.MeshStandardMaterial({ color: '#171226', metalness: .35, roughness: .38, envMap: this.w.env, envMapIntensity: .55 })
    function put(geo, m, x, y, z, to) { var o = new T.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); (to || G).add(o); return o }
    function flat(w, h, m, x, y, z, to) { var o = put(new T.PlaneGeometry(w, h), m, x, y, z, to); o.rotation.x = PI / 2; return o }
    function glow(c, a) { var cv = document.createElement('canvas'), q = cv.getContext('2d'), g; cv.width = cv.height = 128; g = q.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(0, 0, 128, 128); var t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: a }) }
    // him and his booth, cut out of his clip: 76 pictures, a nod every 15.05, played there and back
    var dj = C.dj = MS.Cutout((MS.base || '') + 'scene/art/dj.pack' + (MS.v || ''), 2.24, .022); G.add(dj.g)
    // a stack of speakers each side, whose cones move with the beat
    C.cones = []; C.stacks = [-1, 1].map(function (s) {
      var S = new T.Group; S.position.set(s * 2.4, .25, 0); S.rotation.z = -s * .22; G.add(S); [[0, 1.0, .36], [1.0, .72, .25]].forEach(function (q) { put(box(.98, .8, q[1] - .03, .06), dark, 0, 0, q[0], S); var r = put(new T.TorusGeometry(q[2] + .02, .017, 8, 44), neon, 0, -.42, q[0] + q[1] / 2, S); r.rotation.x = PI / 2; var c = new T.Group; c.position.set(0, -.405, q[0] + q[1] / 2); S.add(c); var k = cyl(q[2], q[2] * .55, .05, 40); k.rotateX(PI / 2); put(k, K.mat('#2b2342'), 0, 0, 0, c); put(K.ball, K.mat('#4a3f70'), 0, -.03, 0, c).scale.set(q[2] * .36, .05, q[2] * .36); C.cones.push(c) }); K.fuse(S); return S
    })
    // light: a glow behind him and on the floor, and four beams that sweep slowly
    C.back = flat(7.4, 6, glow('rgba(124,92,255,.85)', 0), 0, 1.7, 1.9); C.pool = put(new T.PlaneGeometry(9, 6.5), glow('rgba(110,80,240,.7)', 0), 0, -1.2, .06)
    C.beams = [[-2.6, '#7c5cff'], [-1.1, '#c9b8ff'], [1.1, '#8f6bff'], [2.6, '#5b9dff']].map(function (b, i) {
      var g = new T.CylinderGeometry(.62, .05, 7, 32, 1, true); g.rotateX(PI / 2); g.translate(0, 0, 3.5); var o = put(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { a: { value: 0 }, c: { value: new T.Color(b[1]) } }, vertexShader: 'varying float z;varying vec3 n,e;void main(){z=position.z/7.;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*vec3(position.xy,0.));e=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float z;varying vec3 n,e;uniform float a;uniform vec3 c;void main(){gl_FragColor=vec4(c*a*pow(abs(dot(n,e)),1.5)*pow(clamp(1.-z,0.,1.),1.4),1.);}' }), b[0], 1.5, .1); o.renderOrder = 2; return o
    })
    this.w.scene.traverse(function (o) { if (G.children.indexOf(o) >= 0 && o.isMesh) o.frustumCulled = false })
    C.drop = function () { this.hit = this.t }
    C.play = function (t) { this.t = t }
  }
  // the ring that runs out across the floor; called before the floor is drawn
  P.floorshow = function (s) {
    var C = this.club, t = C.t, on = MS.seg(t, 1.2, 2.4), b = t / BEAT; if (t < 0) return
    var q = t - C.hit, e = q < 2 ? q / 2 : (b / 4) % 1; s.hx = this.at[0] + AT[0]; s.hy = this.at[1] + AT[1]; s.hr = 1 + 11 * e; s.ha = on * (q < 2 ? .55 : .3) * (1 - e) * Math.min(1, e * 6)
  }
  P.draw = function (now) {
    var C = this.club, t = C ? C.t : -1, me = this; draw.call(this, now); if (!C) return; var on = t >= 0 && this.g.visible, s = MS.seg
    if (on !== C.was) { C.was = on; C.g.visible = on; Object.keys(this.people).forEach(function (id) { var p = me.people[id]; if (p.stand) p.stand.visible = !on; if (!on) { p.g.position.set(p.c.x, p.c.y, 0); p.up.position.y = 0; p.arms.forEach(function (a) { a.rotation.set(0, 0, 0) }) } }); this.felt && Object.keys(this.felt).forEach(function (k) { me.felt[k].envMapIntensity = on ? .5 : .7 }) } if (!on) return
    var b = t / BEAT, pulse = Math.pow(1 - b % 1, 2.2), j = t - C.hit, jump = j >= 0 && j < .62 ? .62 * sin(PI * j / .62) : 0
    function up(o, a, d) { var q = MS.clamp((t - a) / d, 0, 1), e = 1 - q; o.visible = q > 0; o.scale.setScalar(Math.max(.001, 1 - e * e * e * (1 - 2.6 * q))) }
    C.stacks.forEach(function (o, i) { up(o, .35 + i * .12, .6) }); C.cones.forEach(function (c, i) { c.position.y = -.405 - .045 * pulse * (i % 2 ? .6 : 1) })
    var lit = s(t, .9, 2.0); C.back.material.opacity = lit * (.62 + .1 * pulse); C.pool.material.opacity = lit * (.5 + .1 * pulse); C.beams.forEach(function (o, i) { o.material.uniforms.a.value = s(t, 1.2 + i * .2, 2.2 + i * .2) * .62; o.rotation.set(-.12 + .16 * sin(t * .31 + i * 1.9), .5 * sin(t * .42 + i * 1.3) + (i - 1.5) * .16, 0) })
    // he comes up out of the floor with his booth, and nods on the beat
    var p = C.dj, rise = 1 - Math.pow(1 - MS.clamp((t - .1) / .9, 0, 1), 3); p.show(function (k) { var f = (b + k / 24 / BEAT) * 15.05 % 150; return f > 75 ? 150 - f : f }); p.g.position.z = MS.lerp(-2.3, .02, rise); p.g.visible = p.ready && t > .1; p.face(this.w.cam); p.m.color.setScalar(MS.lerp(.2, 1, s(t, .5, 1.4)))
    Object.keys(this.people).forEach(function (id, i) {
      var p = me.people[id], a = SPOT[id], q = MS.clamp((t - 1.1 - i * .13) / .6, 0, 1), e = 1 - q, f = b + (i % 2 ? .5 : 0), o = i * 1.7, h = s(sin(t * .8 + o), .1, .6); p.g.visible = q > 0; p.g.scale.setScalar(Math.max(.001, 1 - e * e * e * (1 - 2.6 * q))); p.g.position.set(AT[0] + a[0], AT[1] + a[1], jump * (.8 + .2 * sin(o)))
      p.g.rotation.z = PI + (a[0] < 0 ? -.42 : .42) + .3 * sin(PI * f * .5 + o); p.z = p.g.rotation.z; p.up.position.z = .1 * Math.abs(sin(PI * f)); p.up.rotation.set(0, .09 * sin(PI * f), 0); p.h.rotation.set(-.08 * Math.abs(sin(PI * f)), .1 * sin(PI * f), 0); if (id === 'driver') me.phone.scale.setScalar(.001)
      p.arms.forEach(function (m, n) { m.rotation.set((n ? h : 1 - h) * 1.7 + .28 * sin(2 * PI * f + n * PI), 0, 0) })
    })
  }
})()
