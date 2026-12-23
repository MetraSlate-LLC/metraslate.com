/* The MetraGnomes who work in the lab, one for each job, the driver's truck, and the two desks the short story doesn't need: one at the
 * shipping dock and one for billing. Load after lab.js and before stories.js. Only demo.html uses it.
 *
 *   MS.crew                 the jobs, in the order the work reaches them
 *   lab.people[id]          { g: group, x, y } in the room; lab.crowd({ on: id }) says who is working; everyone else looks at the visitor
 *   lab.greet(seconds)      MetraGnome's entrance: a door comes up, he walks out, tips his hat, and goes back in; -1 puts it all away
 *   MS.host                 how he looks; everything he does stays the same whatever stands here
 *   lab.haul                what the driver and the truck are doing: { x, face, ride, at: [x, y], look, phone, beam: [x, y, z], sign } */
(function () {
  'use strict'
  var MS = window.MS, P = MS.Lab.prototype, M = MS.Lab.make, box = M.box, cyl = M.cyl, PI = Math.PI, sin = Math.sin, cos = Math.cos
  // where each one stands, the way they face, the middle of their screen, the colour of their hat in the dark and in the light, and how they look
  MS.crew = {
    customer: { name: 'Customer', x: -5.72, y: -5.9, face: -.55, at: [-4.85, -5.05, 1.25], shirt: ['#e8a44c', '#e39a3a'], coat: '#5b3f78', beard: '#f1ecfb', round: 1 },
    service: { name: 'Customer service', x: -3.62, y: -2.0, face: .5, at: [-4.85, -1.05, 1.66], shirt: ['#8a6cff', '#7a5df0'], coat: '#2f3a6e', braid: '#f0c26a' },
    shipping: { name: 'Shipping', x: 6.62, y: -2.1, face: .62, at: [5.95, -1.24, 1.45], shirt: ['#ff7f5c', '#f26a45'], coat: '#4a3f63', beard: '#8a5636' },
    driver: { name: 'Driver', x: 2.75, y: -4.95, face: 2.9, at: [4.5, -4.3, 1.2], shirt: ['#6fcf6a', '#46b04a'], coat: '#8a5a36', beard: '#d9d2ea' },
    technician: { name: 'Technician', x: 2.72, y: .95, face: .72, at: [1.62, 1.9, 1.68], shirt: ['#d9ccff', '#b9a7f5'], coat: '#f7f5ff', beard: '#d9743a' },
    reviewer: { name: 'Reviewer', x: .62, y: -2.55, face: -.5, at: [1.38, -1.42, 1.46], shirt: ['#3fc1b0', '#25a896'], coat: '#4c4470', beard: '#f1ecfb', round: 1 },
    billing: { name: 'Billing', x: -2.28, y: -4.15, face: -.5, at: [-1.45, -3.05, 1.46], shirt: ['#5b9dff', '#3f86f0'], coat: '#26365f', braid: '#7a4a33' }
  }
  MS.host = { shirt: ['#7c5cff', '#6a48ee'], hat: '#2e2549', coat: '#241c3a', beard: '#f7f3ff', size: 1.16, at: [-.4, -5.9] }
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
    // a gnome: boots, a round belly with a belt, mittens, a big nose, a beard or braids, and a tall felt hat, standing on a crate to reach the desk
    this.people = {}; this.haul = {}; var felt = {}
    function mat(c, o) { var k = c + (o || ''); return felt[k] = felt[k] || new T.MeshStandardMaterial({ color: c, metalness: 0, roughness: .78, envMap: me.w.env, envMapIntensity: .7, emissive: c, emissiveIntensity: .1 }) }
    this.felt = felt; this.skin = mat('#f3c3a4'); this.nose = mat('#ee9f86'); this.gear = new T.MeshStandardMaterial({ color: '#2a243c', metalness: .3, roughness: .4, envMap: this.w.env })
    // everything of one material that moves together is drawn as one piece
    function fuse(g) {
      var by = {}; g.children.slice().forEach(function (o) { if (o.isMesh && !o.material.transparent && !o.material.map && !o.keep) (by[o.material.uuid] = by[o.material.uuid] || []).push(o) })
      Object.keys(by).forEach(function (k) {
        var l = by[k]; if (l.length < 2) return; var pos = [], nor = []; l.forEach(function (o) { o.updateMatrix(); var q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(o.matrix); pos.push(q.attributes.position.array); nor.push(q.attributes.normal.array); g.remove(o) })
        function all(a) { var n = 0, r; a.forEach(function (x) { n += x.length }); r = new Float32Array(n); n = 0; a.forEach(function (x) { r.set(x, n); n += x.length }); return r }
        var G = new T.BufferGeometry; G.setAttribute('position', new T.BufferAttribute(all(pos), 3)); G.setAttribute('normal', new T.BufferAttribute(all(nor), 3)); g.add(new T.Mesh(G, l[0].material))
      })
    }
    function turned(l, n, sx, sy) { var g = new T.LatheGeometry(l.map(function (p) { return new T.Vector2(p[0], p[1]) }), n || 36); g.rotateX(PI / 2); g.scale(sx || 1, sy || 1, 1); return g }
    function limb(p, r) { return new T.TubeGeometry(new T.CatmullRomCurve3(p.map(function (q) { return new T.Vector3(q[0], q[1], q[2]) })), 16, r, 12, false) }
    var body = turned([[0, .1], [.26, .1], [.33, .16], [.365, .3], [.35, .46], [.29, .64], [.22, .76], [.12, .82], [0, .83]], 40, 1, .9), belt = turned([[.36, .3], [.375, .3], [.375, .38], [.362, .38]], 40, 1, .9)
    // the hat leans back and folds over near its tip
    var hat = turned([[.31, -.015], [.335, .01], [.325, .035], [.27, .075], [.235, .16], [.19, .32], [.135, .5], [.085, .66], [.045, .78], [.02, .85], [0, .865]], 36, 1, .98), pt = hat.attributes.position
    for (var i = 0; i < pt.count; i++) { var z = Math.max(0, pt.getZ(i) - .06), q = z / .8; pt.setY(i, pt.getY(i) - .16 * q * q); pt.setX(i, pt.getX(i) + .2 * q * q * q); pt.setZ(i, pt.getZ(i) - .1 * q * q * q) } hat.computeVertexNormals()
    var head = new T.SphereGeometry(.225, 32, 24); head.scale(1, .95, .95)
    var beard = turned([[0, -.5], [.03, -.47], [.085, -.36], [.15, -.21], [.2, -.05], [.205, .05], [.15, .1], [0, .1]], 30, 1, .62), ball = new T.SphereGeometry(1, 20, 16), eye = new T.MeshBasicMaterial({ color: '#17121f' })
    var crate = box(.78, .62, .3, .05)
    // the MetraSlate mark, laid on something round: how wide it is there, its size, how high it starts, and which side
    var HAT = [[.335, .01], [.325, .035], [.27, .075], [.235, .16], [.19, .32], [.135, .5]], BODY = [[.365, .3], [.35, .46], [.29, .64], [.22, .76]], sewn = new T.MeshBasicMaterial({ map: this.signs[0], transparent: true, depthWrite: false })
    function mark(prof, w, z0, back, lean, flat) {
      var h = w / 1.2, g = new T.PlaneGeometry(1, 1, 16, 12), p = g.attributes.position; for (var i = 0; i < p.count; i++) {
        var z = z0 + (p.getY(i) + .5) * h, k = 0; while (k < prof.length - 2 && z > prof[k + 1][1]) k++; var r = MS.lerp(prof[k][0], prof[k + 1][0], (z - prof[k][1]) / (prof[k + 1][1] - prof[k][1])) + .012, a = p.getX(i) * w / r, q = lean ? Math.max(0, z - .06) / .8 : 0
        p.setXYZ(i, (back ? 1 : -1) * r * sin(a) + .2 * q * q * q, (back ? -1 : 1) * r * (flat || 1) * cos(a) - .16 * q * q, z - .1 * q * q * q)
      } var o = new T.Mesh(g, sewn); o.renderOrder = 3; return o
    }
    function gnome(id, c) {
      var g = new T.Group, up = new T.Group, h = new T.Group, m = new T.MeshStandardMaterial({ color: c.shirt[0], metalness: 0, roughness: .7, envMap: me.w.env, envMapIntensity: .8, emissive: c.shirt[0], emissiveIntensity: .16 }), coat = mat(c.coat), low = id === 'driver' || c.size ? 0 : .3, arms = [], cap = null
      g.position.set(c.x, c.y, 0); g.rotation.z = c.face; me.g.add(g); if (low) { var k = new T.Mesh(crate, me.mat('wood')); g.add(k); var stand = k } up.position.z = low; g.add(up)
      function add(geo, x, y, z, mt, to, s) { var o = new T.Mesh(geo, mt || me.gear); o.position.set(x, y, z); if (s) o.scale.set(s[0], s[1], s[2]); (to || h).add(o); return o }
      add(body, 0, 0, 0, coat, up); add(belt, 0, 0, 0, me.gear, up); add(box(.11, .03, .09, .015), 0, .34, .295, me.mat('brass'), up)
      ;[-1, 1].forEach(function (s) {
        add(ball, s * .15, .07, .085, me.gear, up, [.12, .19, .085])
        var arm = new T.Group; arm.position.set(s * .25, .02, .68); up.add(arm); arms.push(arm); arm.add(new T.Mesh(limb([[0, 0, 0], [s * .09, .1, -.08], [s * .06, .26, -.08], [-s * .06, .4, -.02]], .072), coat)); add(ball, -s * .08, .44, 0, m, arm, [.085, .09, .085])
      })
      h.position.z = .93; up.add(h); add(head, 0, 0, 0, me.skin); if (c.beanie) c.beanie(h, m); else if (id === 'host') { cap = new T.Group; cap.position.z = .1; h.add(cap); add(hat, 0, 0, 0, mat(c.hat), cap); cap.add(mark(HAT, .36, .1, 0, 1)); up.add(mark(BODY, .5, .33, 1, 0, .9)); add(turned([[.322, .036], [.302, .1], [.31, .1], [.332, .036]], 36, 1, .98), 0, 0, 0, new T.MeshBasicMaterial({ color: '#cfc2ff' }), cap); add(ball, 0, -.02, .1, mat(c.beard), h, [.19, .17, .09]) } else add(hat, 0, 0, .1, m); add(ball, 0, .235, -.01, me.nose, h, [.07, .075, .065]); [-1, 1].forEach(function (s) { add(ball, s * .085, .2, .055, eye, h, [.022, .016, .03]); add(ball, s * .215, -.01, -.01, me.skin, h, [.045, .06, .07]) })
      if (c.beard) { var bm = mat(c.beard); add(beard, 0, .13, -.08, bm, h, c.round ? [1.15, 1.2, .84] : null).rotation.x = .5; [-1, 1].forEach(function (s) { var u = add(ball, s * .075, .225, -.075, bm, h, [.095, .045, .04]); u.rotation.y = s * .38 }) }
      if (c.braid) { var hm = mat(c.braid); [-1, 1].forEach(function (s) { add(ball, s * .19, .06, .02, hm, h, [.07, .13, .13]); for (var j = 0; j < 5; j++) add(ball, s * (.215 + .012 * j), .14, -.1 - j * .085, hm, h, [.058 - j * .004, .055, .055]); add(ball, s * .27, .14, -.52, m, h, [.05, .05, .035]); add(ball, s * .272, .14, -.58, hm, h, [.04, .035, .055]) }); add(new T.TorusGeometry(.05, .012, 8, 18, PI), 0, .205, -.085, me.nose).rotation.x = -PI / 2 }
      if (id === 'service') { add(new T.TorusGeometry(.245, .017, 10, 40, PI), 0, 0, .0).rotation.x = PI / 2; [-1, 1].forEach(function (s) { var e = cyl(.07, .07, .05, 20); e.rotateY(PI / 2); add(e, s * .25 - .025, .01, 0) }); add(limb([[.25, .02, -.03], [.24, .16, -.1], [.12, .24, -.12]], .012), 0, 0, 0); add(ball, .11, .245, -.12, me.gear, h, [.025, .025, .025]) }
      if (id === 'technician') { [-1, 1].forEach(function (s) { add(new T.TorusGeometry(.075, .016, 10, 26), s * .088, .222, .06, me.mat('brass')).rotation.x = PI / 2 }); add(limb([[-.02, .235, .06], [.02, .235, .06]], .011), 0, 0, 0, me.mat('brass')) }
      if (c.size) { [-1, 1].forEach(function (s) { add(new T.TorusGeometry(.082, .015, 10, 30), s * .096, .232, .05).rotation.x = PI / 2; add(limb([[s * .178, .225, .06], [s * .235, .1, .06], [s * .235, -.02, .05]], .011), 0, 0, 0) }); add(limb([[-.018, .262, .065], [.018, .262, .065]], .012), 0, 0, 0) }
      if (id === 'reviewer') { [-1, 1].forEach(function (s) { add(new T.TorusGeometry(.06, .009, 10, 26), s * .075, .235, .04).rotation.x = PI / 2 }); add(box(.3, .02, .38, .02), .0, .5, .55, me.mat('white'), up) }
      if (id === 'billing') add(box(.24, .02, .17, .02), 0, .47, .63, me.mat('steel'), up)
      if (id === 'shipping') { var pc = add(limb([[0, 0, 0], [0, 0, .14]], .012), .2, .1, .08, me.mat('brass')); pc.rotation.x = -1.1 }
      if (id === 'driver') {
        add(limb([[-.24, .1, .74], [-.05, .32, .56], [.2, .28, .36], [.36, .02, .3]], .022), 0, 0, 0, me.gear, up); add(box(.12, .26, .2, .03), .4, -.02, .16, me.mat('wood'), up)
        var ph = me.phone = new T.Group; ph.position.set(.09, .5, .06); ph.rotation.set(-.5, 0, 0); arms[0].add(ph); add(box(.2, .025, .36, .02), 0, 0, 0, me.gear, ph); me.phoneFace = add(new T.PlaneGeometry(.17, .32), 0, -.014, .18, new T.MeshBasicMaterial({ color: '#8f7bff' }), ph); me.phoneFace.rotation.x = PI / 2
      }
      fuse(up); fuse(h); arms.forEach(fuse); return { g: g, up: up, h: h, m: m, c: c, arms: arms, cap: cap, stand: stand, low: low, z: c.face, k: Object.keys(me.people).length * 1.7 }
    }
    Object.keys(MS.crew).forEach(function (id) { me.people[id] = gnome(id, MS.crew[id]) })
    // MetraGnome and his door: a lit way through that stands on the floor by itself
    var ho = this.host = gnome('host', Object.assign({ x: 0, y: 0, face: PI }, MS.host)); ho.g.visible = false
    var dr = this.door = new T.Group, lit = this.lit = new T.MeshBasicMaterial({ color: '#a58fff' }), leaf = this.leaf = new T.Group, wd = this.leafM = mat('#3a2c66'); dr.position.set(MS.host.at[0], MS.host.at[1], 0); dr.visible = false; this.g.add(dr); function dm(geo, m, x, y, z, to) { var o = new T.Mesh(geo, m); o.position.set(x, y, z); (to || dr).add(o); return o }
    ;[-1, 1].forEach(function (s) { dm(box(.12, .2, 2.62, .03), me.gear, s * .86, 0, 0); dm(box(.035, .22, 2.5, .01), lit, s * .79, 0, .02) }); dm(box(1.84, .2, .12, .03), me.gear, 0, 0, 2.54); dm(box(1.6, .22, .035, .01), lit, 0, 0, 2.5); dm(box(1.9, .5, .05, .02), me.gear, 0, -.1, 0)
    function wash(w, h, f) { var c = document.createElement('canvas'), q = c.getContext('2d'); c.width = w; c.height = h; f(q, w, h); var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t }
    this.way = dm(new T.PlaneGeometry(1.56, 2.46), new T.MeshBasicMaterial({ map: wash(128, 200, function (q, w, h) { var a = q.createRadialGradient(w / 2, h * .62, 4, w / 2, h * .62, h * .72); a.addColorStop(0, '#ffffff'); a.addColorStop(.3, '#d9ccff'); a.addColorStop(1, '#6d4bff'); q.fillStyle = a; q.fillRect(0, 0, w, h) }) }), 0, .06, 1.27); this.way.rotation.x = PI / 2
    this.pool = dm(new T.PlaneGeometry(3.6, 3.2), new T.MeshBasicMaterial({ map: wash(128, 128, function (q, w, h) { q.scale(1, 1.72); var a = q.createRadialGradient(w / 2, 2, 2, w / 2, 2, w / 2); a.addColorStop(0, 'rgba(190,170,255,.95)'); a.addColorStop(.45, 'rgba(150,124,255,.4)'); a.addColorStop(1, 'rgba(124,92,255,0)'); q.fillStyle = a; q.fillRect(0, 0, w, h) }), transparent: true, opacity: 0, depthWrite: false }), 0, -1.72, .07)
    leaf.position.set(-.77, -.05, .04); dr.add(leaf); dm(box(1.54, .07, 2.44, .02), wd, .77, 0, 0, leaf); [.32, 1.42].forEach(function (z) { dm(box(1.14, .1, .84, .03), me.gear, .77, 0, z, leaf); dm(box(1.02, .115, .72, .03), wd, .77, 0, z + .06, leaf) }); dm(ball, me.mat('brass'), 1.4, -.1, 1.2, leaf).scale.set(.06, .06, .06); dm(ball, me.mat('brass'), 1.4, .1, 1.2, leaf).scale.set(.06, .06, .06); fuse(leaf); fuse(dr)
    this.kit = { gnome: gnome, mat: mat, fuse: fuse, turned: turned, limb: limb, ball: ball, mark: mark, sewn: sewn }
    // the driver's truck: an open seat, a bed at the back for the box
    var tr = this.truck = new T.Group, paint = this.paint = mat('#7a5df0'); this.g.add(tr); function tm(geo, m, x, y, z, r) { var o = new T.Mesh(geo, m); o.position.set(x, y, z); if (r) o.rotation.set(r[0], r[1], r[2]); tr.add(o); return o }
    tm(box(2.5, 1.06, .2, .08), me.gear, 0, 0, .24); tm(box(1.35, 1.16, .1, .04), paint, -.55, 0, .44); [-1, 1].forEach(function (s) { tm(box(1.35, .07, .3, .03), paint, -.55, s * .55, .5) }); tm(box(.07, 1.1, .3, .03), paint, -1.2, 0, .5); tm(box(.08, 1.12, .78, .04), paint, .16, 0, .44)
    tm(box(.62, 1.1, .5, .16), paint, 1.0, 0, .42); tm(box(.5, .9, .14, .05), me.mat('wood'), .45, 0, .44); var gl = tm(box(.04, .96, .42, .02), new T.MeshStandardMaterial({ color: '#b9adff', transparent: true, opacity: .28, roughness: .1, metalness: 0, envMap: me.w.env, depthWrite: false }), .74, 0, .9); gl.rotation.y = -.16; tm(new T.TorusGeometry(.13, .02, 8, 24), me.gear, .66, .2, .98, [0, PI / 2 - .5, 0])
    ;[-1, 1].forEach(function (s) { tm(ball, new T.MeshBasicMaterial({ color: '#fff3cf' }), 1.3, s * .36, .68).scale.set(.05, .1, .1);[-.72, .92].forEach(function (x) { var w = cyl(.25, .25, .16, 28); w.rotateX(PI / 2); var o = tm(w, me.mat('rubber'), x, s * .53 + .08, .25); o.keep = 1; (me.wheels = me.wheels || []).push(o); var u = cyl(.11, .11, .18, 20); u.rotateX(PI / 2); tm(u, me.mat('steel'), x, s * .53 + .09, .25) }) })
    fuse(tr)
    // what the phone sends out while it reads a label
    this.beam = new T.Mesh(new T.ConeGeometry(1, 1, 4, 1, true), new T.MeshBasicMaterial({ color: '#8f7bff', transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false, blending: T.NormalBlending })); this.beam.geometry.translate(0, -.5, 0); this.beam.visible = false; this.g.add(this.beam)
    var B = T.Box3, V = T.Vector3; Object.keys(MS.crew).forEach(function (id) { var c = MS.crew[id]; me.hits.push({ n: 'person:' + id, b: new B(new V(c.x - .45, c.y - .45, 0), new V(c.x + .45, c.y + .45, 2.05)) }) })
  }
  P.theme = function (l) {
    theme.call(this, l); if (!this.people) return; var me = this
    Object.keys(this.felt).forEach(function (k) { me.felt[k].emissiveIntensity = l ? .34 : .1 }); this.gear.color.set(l ? '#4a4460' : '#2a243c')
    this.day = l; this.lit.color.set(l ? '#7c5cff' : '#a58fff'); this.people.host = this.host; Object.keys(this.people).forEach(function (id) { var p = me.people[id]; p.m.color.set(p.c.shirt[l ? 1 : 0]); p.m.emissive.set(p.c.shirt[l ? 1 : 0]); p.m.emissiveIntensity = l ? .36 : .16 }); delete this.people.host
  }
  // the entrance, by the second: the door rises, opens, he walks out, tips his hat, and later goes back in and the door goes with him
  P.greet = function (T) {
    var d = this.door, p = this.host; if (!d) return; var s = MS.seg, on = T >= 0 && T < 7.6; d.visible = on; p.g.visible = on && T > .95 && T < 6.6; if (!on) return
    var up = s(T, 0, .6) * (1 - s(T, 7.0, 7.5)), open = s(T, .65, 1.35) * (1 - s(T, 6.5, 6.95)), out = s(T, 1.0, 2.5) - s(T, 5.05, 6.45), turn = s(T, 4.6, 5.15), a = MS.host.at, walk = (T > 1.05 && T < 2.4 || T > 5.1 && T < 6.4) ? 1 : 0, k = MS.host.size || 1
    d.scale.set(1, 1, Math.max(.001, up)); this.leaf.rotation.z = -1.95 * open; this.pool.material.opacity = (this.day ? .5 : .75) * open * up; this.way.visible = open > .01
    var hand = s(T, 2.6, 2.95) * (1 - s(T, 4.0, 4.35)), tip = s(T, 2.95, 3.3) * (1 - s(T, 3.75, 4.05)), step = walk * Math.abs(sin(T * 8.4))
    p.g.position.set(a[0], a[1] + .42 - 1.75 * out, 0); p.g.rotation.z = PI + PI * turn; p.g.scale.setScalar(k); p.up.position.z = .05 * step; p.up.rotation.set(-.13 * tip, walk * .07 * sin(T * 8.4), 0); p.up.scale.z = 1 + .012 * sin(T * 1.6)
    p.arms[1].rotation.set(1.3 * hand + .12 * tip, 0, -.42 * hand); p.arms[0].rotation.set(-.35 + .3 * walk * sin(T * 8.4), 0, 0); p.h.rotation.x = .06 * hand - .1 * tip; p.h.rotation.z = .05 * sin(T * 1.1)
    p.cap.position.set(.05 * tip, .03 * tip, .1 + .2 * tip); p.cap.rotation.set(-.2 * tip, .3 * tip, 0)
  }
  P.crowd = function (s) { this.who = s }
  P.draw = function (t) {
    draw.call(this, t); if (!this.people || !this.g.visible) return; var me = this, w = this.who || {}, H = this.haul
    // the truck, and the driver in it or beside it
    var on = MS.clamp((me.clock - 7.0) / .6, 0, 1), tr = this.truck; tr.visible = on > 0; tr.scale.setScalar(Math.max(.001, 1 - (1 - on) * (1 - on) * (1 - on) * (1 - 2.6 * on))); tr.position.set(H.x || 0, H.y || 0, H.go ? .012 * Math.abs(sin(t * 21)) : 0); tr.rotation.z = H.face || 0; this.wheels.forEach(function (o) { o.rotation.y = (H.x || 0) * 4 })
    Object.keys(this.people).forEach(function (id, i) {
      var p = me.people[id], c = p.c, busy = w.on === id ? 1 : 0, k = me.k('person:' + id), drive = id === 'driver'; p.b = me.snap ? busy : (p.b || 0) + (busy - (p.b || 0)) * .08
      var on = MS.clamp((me.clock - 6.6 - i * .16) / .6, 0, 1), b = 1 - on; p.g.visible = on > 0; p.g.scale.setScalar(Math.max(.001, 1 - b * b * b * (1 - 2.6 * on)))
      // at work they face the screen; otherwise they look out at whoever is watching, and back at their work now and then
      var away = .5 + .5 * MS.clamp(5 * sin(t * .22 + p.k * 2.3) - 3.6, -1, 1), out = PI + (w.turn || 0) * PI / 180 - (c.x > 4 ? -.25 : c.x < -4 ? .25 : 0), z = drive ? H.look : busy ? c.face : MS.lerp(out, c.face + (c.face < 0 ? 2 * PI : 0), away)
      if (id === 'customer' && H.sign > 0) z = MS.lerp(z, -2.0, H.sign)
      var d = ((z - p.z) % (2 * PI) + 3 * PI) % (2 * PI) - PI; p.z += me.snap || Math.abs(d) < .004 ? d : d * .1; p.g.rotation.z = p.z
      if (drive) { p.g.position.set(H.at[0], H.at[1], H.at[2] || 0); p.arms[0].rotation.x = H.ride ? .3 : MS.lerp(0, .5, H.phone || 0); me.phone.scale.setScalar(Math.max(.001, H.phone || 0)); }
      var step = drive && H.walk ? Math.abs(sin(t * 9)) : 0
      p.up.scale.z = 1 + .012 * sin(t * 1.5 + p.k); p.up.rotation.x = -.06 * p.b * (drive ? 0 : 1); p.up.rotation.y = step ? .07 * sin(t * 9) : 0; p.up.position.z = p.low + (k < .6 ? .3 * sin(PI * k / .6) : 0) + .05 * step
      if (!drive && busy) p.arms.forEach(function (a, j) { a.rotation.x = .05 * sin(t * 7 + j * 2.1) * p.b }); else if (!drive) p.arms.forEach(function (a) { a.rotation.x *= .9 })
      if (k < 1.6) p.arms[drive ? 1 : 0].rotation.x = 1.5 * sin(Math.min(1, k * 4) * PI / 2) * (1 - MS.clamp(k - 1.2, 0, .4) / .4) + (k < 1.2 ? .25 * sin(k * 14) : 0); else if (drive) p.arms[1].rotation.x = 0
      if (id === 'customer' && H.sign > 0) p.arms[1].rotation.x = .25 * H.sign + .1 * sin(t * 8) * H.sign
      p.h.rotation.z = (1 - p.b) * .3 * sin(t * .37 + p.k * 2) * sin(t * .13 + p.k); p.h.rotation.x = -.12 * p.b + .03 * sin(t * .9 + p.k)
    })
    var bm = this.beam, B = H.beam; bm.visible = !!B && B[3] > 0; if (bm.visible) { var T = THREE, a = this.bv = this.bv || [new T.Vector3, new T.Vector3, new T.Vector3(0, -1, 0)]; a[0].set(0, 0, .18); this.phone.updateWorldMatrix(true, false); this.phone.localToWorld(a[0]); this.g.worldToLocal(a[0]); a[1].set(B[0], B[1], B[2]).sub(a[0]); var L = a[1].length(); bm.position.copy(a[0]); bm.quaternion.setFromUnitVectors(a[2], a[1].normalize()); bm.scale.set(.3, L, .3); bm.material.opacity = (.2 + .1 * sin(t * 12)) * B[3] }
    this.snap = 0
  }
})()
