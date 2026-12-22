/* The people who work in the lab, one for each job, and the two desks the short story doesn't need: one at the shipping dock and
 * one for billing. Load after lab.js and before stories.js. Only demo.html uses it.
 *
 *   MS.crew                 the jobs, in the order the work reaches them
 *   lab.people[id]          { g: group, x, y } in the room; lab.crowd({ on: id, t: seconds }) moves them a little */
(function () {
  'use strict'
  var MS = window.MS, P = MS.Lab.prototype, M = MS.Lab.make, box = M.box, cyl = M.cyl, PI = Math.PI, sin = Math.sin, cos = Math.cos
  // where each one stands, the way they face, the middle of their screen, and the colour of their shirt in the dark and in the light
  MS.crew = {
    customer: { name: 'Customer', x: -5.72, y: -5.9, face: -.55, at: [-4.85, -5.05, 1.25], shirt: ['#e8a44c', '#e39a3a'] },
    service: { name: 'Customer service', x: -3.62, y: -2.0, face: .5, at: [-4.85, -1.05, 1.66], shirt: ['#8a6cff', '#7a5df0'] },
    shipping: { name: 'Shipping', x: 6.62, y: -2.1, face: .62, at: [5.95, -1.24, 1.45], shirt: ['#ff7f5c', '#f26a45'] },
    technician: { name: 'Technician', x: 2.72, y: .95, face: .72, at: [1.62, 1.9, 1.68], shirt: ['#f2f0ff', '#ffffff'] },
    reviewer: { name: 'Reviewer', x: .62, y: -2.55, face: -.5, at: [1.38, -1.42, 1.46], shirt: ['#3fc1b0', '#25a896'] },
    billing: { name: 'Billing', x: -2.28, y: -4.15, face: -.5, at: [-1.45, -3.05, 1.46], shirt: ['#5b9dff', '#3f86f0'] }
  }
  var room = P.room, movers = P.movers, theme = P.theme, draw = P.draw
  P.room = function () {
    room.call(this); var a = this.add.bind(this)
    function desk(x, y, w, t) { a(box(w, .95, .09, .06), 'wood', x, y, .82, t, .8);[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { a(box(.1, .1, .82, .02), 'steel', x + c[0] * (w / 2 - .14), y + c[1] * .36, 0, t + .1, 0) }) }
    function monitor(x, y, z, w, h, t) { a(box(.36, .26, .03, .03), 'steel', x, y + .02, z, t, 0); a(box(.07, .05, .3, .02), 'steel', x, y + .08, z + .02, t, 0); a(box(w + .1, .07, h + .1, .05), 'body', x, y + .04, z + .2, t + .1) }
    monitor(1.38, -1.42, .91, .96, .6, 6.5)
    desk(-1.45, -3.0, 1.9, 6.6); monitor(-1.45, -3.05, .91, .96, .6, 6.8)
    // the dock's screen, on a post
    a(cyl(.3, .26, .05), 'steel', 5.95, -1.15, 0, 6.8, 0); a(cyl(.045, .045, 1.1), 'steel', 5.95, -1.15, .04, 6.85, 0); a(box(1.06, .07, .7, .05), 'body', 5.95, -1.2, 1.1, 6.95); a(box(.9, .34, .04, .03), 'wood', 5.95, -1.4, 1.02, 6.95, 0)
  }
  P.movers = function () {
    movers.call(this); var T = THREE, me = this, blank = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true
    // every screen shows the part of the job done at that desk
    this.screens = []
    function scr(id, w, h, x, y, z, t0, to) {
      var m = new T.MeshBasicMaterial({ color: '#000', map: blank }), o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.x = PI / 2; (to || me.g).add(o); o.t0 = t0
      me.screens.push({ o: o, load: function (l) { var u = (MS.base || '') + 'demo/at-' + id + (l ? '-light' : '-dark') + '.webp'; if (this.u === u) return; this.u = u; me.w.picture(u, function (t) { t.colorSpace = T.SRGBColorSpace; me.w.r.initTexture(t); m.map = t; m.needsUpdate = true }) } })
    }
    this.g.children.slice().forEach(function (c) { if (c.isMesh && c.t0 != null && c.geometry.type === 'PlaneGeometry') me.g.remove(c) }); this.m.laptop.children.slice().forEach(function (c) { if (c.geometry.type === 'PlaneGeometry') me.m.laptop.remove(c) })
    scr('technician', 1.28, .8, 1.62, 1.905, 1.68, 3.6); scr('service', 1.04, .65, -4.85, -1.045, 1.66, 6.6); scr('customer', .93, .58, 0, -.024, .33, 0, this.m.laptop); scr('reviewer', .96, .6, 1.38, -1.422, 1.46, 7.2); scr('billing', .96, .6, -1.45, -3.052, 1.46, 7.5); scr('shipping', .96, .6, 5.95, -1.242, 1.45, 7.6)
    // the people: a turned body, two arms on the desk, a round head
    this.people = {}; this.skin = new T.MeshStandardMaterial({ color: '#d9d0f5', metalness: 0, roughness: .55, envMap: this.w.env, envMapIntensity: .8, emissive: '#d9d0f5', emissiveIntensity: .12 }); this.gear = new T.MeshStandardMaterial({ color: '#2a243c', metalness: .3, roughness: .4, envMap: this.w.env })
    var body = new T.LatheGeometry([[0, 0], [.25, 0], [.275, .04], [.25, .5], [.235, .8], [.27, 1.1], [.3, 1.28], [.285, 1.39], [.2, 1.47], [.09, 1.5], [.085, 1.58]].map(function (p) { return new T.Vector2(p[0], p[1]) }), 40); body.rotateX(PI / 2); body.scale(1, .8, 1)
    var head = new T.SphereGeometry(.2, 32, 24); head.scale(.94, 1, 1.1)
    function limb(p, r) { return new T.TubeGeometry(new T.CatmullRomCurve3(p.map(function (q) { return new T.Vector3(q[0], q[1], q[2]) })), 18, r, 12, false) }
    Object.keys(MS.crew).forEach(function (id) {
      var c = MS.crew[id], g = new T.Group, up = new T.Group, m = new T.MeshStandardMaterial({ color: c.shirt[0], metalness: .05, roughness: .5, envMap: me.w.env, envMapIntensity: .9, emissive: c.shirt[0], emissiveIntensity: .16 }), h = new T.Group; g.position.set(c.x, c.y, 0); g.rotation.z = c.face; me.g.add(g); g.add(up); up.add(new T.Mesh(body, m)); h.position.z = 1.79; up.add(h); h.add(new T.Mesh(head, me.skin))
      ;[-1, 1].forEach(function (s) { up.add(new T.Mesh(limb([[s * .26, 0, 1.33], [s * .37, .06, 1.1], [s * .31, .3, 1.02], [s * .17, .5, 1.06]], .066), m)); var hand = new T.Mesh(new T.SphereGeometry(.078, 16, 12), me.skin); hand.position.set(s * .16, .54, 1.065); up.add(hand) })
      function add(geo, x, y, z, mat, to) { var o = new T.Mesh(geo, mat || me.gear); o.position.set(x, y, z); (to || h).add(o); return o }
      if (id === 'service') { add(new T.TorusGeometry(.215, .018, 10, 40, PI), 0, 0, .03).rotation.x = PI / 2; [-1, 1].forEach(function (s) { var e = cyl(.062, .062, .05, 20); e.rotateY(PI / 2); add(e, s * .2 - .025, 0, 0) }); add(limb([[.21, 0, -.02], [.21, .14, -.09], [.1, .21, -.11]], .011), 0, 0, 0) }
      if (id === 'shipping') { var cap = new T.SphereGeometry(.212, 28, 12, 0, 2 * PI, 0, PI / 2); cap.rotateX(PI / 2); add(cap, 0, 0, .05, m); var pk = cyl(.17, .17, .02, 28); pk.scale(1, .9, 1); add(pk, 0, .17, .055, m); up.add(new T.Mesh(limb([[0, -.235, .95], [0, -.235, 1.0]], .02), me.gear)) }
      if (id === 'technician') { [-1, 1].forEach(function (s) { add(new T.TorusGeometry(.062, .012, 10, 26), s * .075, .185, .03).rotation.x = PI / 2 }); add(limb([[-.02, .2, .03], [.02, .2, .03]], .01), 0, 0, 0); add(box(.02, .012, .5, 0), 0, -.236, .45, null, up) }
      if (id === 'reviewer') add(box(.3, .02, .38, .02), .0, .52, .98, me.mat('white'), up)
      if (id === 'billing') { var br = cyl(.205, .19, .06, 28); add(br, 0, 0, .1, me.gear) }
      me.people[id] = { g: g, up: up, h: h, m: m, c: c, k: Object.keys(me.people).length * 1.7 }
    })
    var B = T.Box3, V = T.Vector3; Object.keys(MS.crew).forEach(function (id) { var c = MS.crew[id]; me.hits.push({ n: 'person:' + id, b: new B(new V(c.x - .42, c.y - .42, 0), new V(c.x + .42, c.y + .42, 2.05)) }) })
  }
  P.theme = function (l) {
    theme.call(this, l); if (!this.people) return; var me = this
    this.skin.color.set(l ? '#e9e1fb' : '#d9d0f5'); this.skin.emissive.set(l ? '#e9e1fb' : '#d9d0f5'); this.skin.emissiveIntensity = l ? .38 : .12; this.gear.color.set(l ? '#4a4460' : '#2a243c')
    Object.keys(this.people).forEach(function (id) { var p = me.people[id]; p.m.color.set(p.c.shirt[l ? 1 : 0]); p.m.emissive.set(p.c.shirt[l ? 1 : 0]); p.m.emissiveIntensity = l ? .4 : .16 })
  }
  P.crowd = function (s) { this.who = s }
  P.draw = function (t) {
    draw.call(this, t); if (!this.people || !this.g.visible) return; var me = this, w = this.who || {}
    Object.keys(this.people).forEach(function (id, i) {
      var p = me.people[id], busy = w.on === id ? 1 : 0, k = me.k('person:' + id); p.b = (p.b || 0) + (busy - (p.b || 0)) * .08
      var on = MS.clamp((me.clock - 6.6 - i * .16) / .6, 0, 1), b = 1 - on; p.g.visible = on > 0; p.g.scale.setScalar(Math.max(.001, 1 - b * b * b * (1 - 2.6 * on)))
      p.up.scale.z = 1 + .008 * sin(t * 1.5 + p.k); p.up.rotation.x = -.05 * p.b; p.up.position.z = k < .6 ? .22 * sin(PI * k / .6) : 0
      p.h.rotation.z = (1 - p.b) * .42 * sin(t * .37 + p.k * 2) * sin(t * .13 + p.k) + (k < 1.6 ? 0 : 0); p.h.rotation.x = -.16 * p.b + .03 * sin(t * .9 + p.k)
    })
  }
})()
