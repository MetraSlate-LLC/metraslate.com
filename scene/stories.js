/* The scenes. One per product, each 24 seconds long on a beat of half a second (120 beats a minute, a bar is 2 seconds).
 * The home page and the product pages play them with the scroll; the videos play the same scenes with a clock.
 *
 *   story.at(t, now)            what the camera, the gauge and the honeycomb do at second t (values: MS.REST in world.js)
 *   story.show(t, now, w, k)    lit cells, screens, routes and labels at second t, k = how much of this scene is showing
 *
 * The places are cells of one honeycomb: the owner's site and the lab are where they are on the map of the United States. */
(function () {
  'use strict'
  var MS = window.MS, seg = MS.seg, lin = MS.lin, S3 = Math.sqrt(3), sin = Math.sin, cos = Math.cos, PI = Math.PI
  MS.screens = {
    equip: { alt: 'The equipment register in Asset by MetraSlate', dark: 'scene/screens/equip-dark.webp', light: 'scene/screens/equip-light.webp', w: 1500, h: 540, m: { dark: 'scene/screens/equip-m-dark.webp', light: 'scene/screens/equip-m-light.webp', w: 687, h: 288 } },
    readings: { alt: 'A pressure gauge calibration in Standard by MetraSlate', dark: 'scene/screens/readings-dark.webp', light: 'scene/screens/readings-light.webp', w: 1229, h: 582, m: { dark: 'scene/screens/readings-m-dark.webp', light: 'scene/screens/readings-m-light.webp', w: 642, h: 370 } },
    budget: { alt: 'An uncertainty budget in OmniCal Suite by MetraSlate', dark: 'scene/screens/budget-dark.webp', light: 'scene/screens/budget-light.webp', w: 1500, h: 529, m: { dark: 'scene/screens/budget-m-dark.webp', light: 'scene/screens/budget-m-light.webp', w: 532, h: 362 } },
    portal: { alt: 'The customer portal in Standard by MetraSlate', dark: 'scene/screens/portal-m-dark.webp', light: 'scene/screens/portal-m-light.webp', w: 651, h: 307 },
    quote: { alt: 'A quote waiting for the customer to approve it, in the customer portal', dark: 'scene/screens/quote-m-dark.webp', light: 'scene/screens/quote-m-light.webp', w: 559, h: 339 },
    floor: { alt: 'The lab floor in Standard by MetraSlate', dark: 'scene/screens/floor-dark.webp', light: 'scene/screens/floor-light.webp', w: 1500, h: 622, m: { dark: 'scene/screens/floor-m-dark.webp', light: 'scene/screens/floor-m-light.webp', w: 718, h: 414 } }
  }
  var O, L, near = {}, labs = [], hash = function (i) { var h = sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
  MS.setStage = function (w) { // where things are, once the cells are known
    var P = function (i) { return [w.flat[2 * i], w.flat[2 * i + 1]] }; O = P(MS.us.show[0]); L = P(MS.us.show[1])
    ;[['O', O], ['L', L]].forEach(function (a) { var l = []; for (var i = 0; i < 10242; i++) { var x = w.flat[2 * i] - a[1][0], y = w.flat[2 * i + 1] - a[1][1], d = Math.hypot(x, y); if (d < 11) l.push({ i: i, x: x, y: y, d: d }) } near[a[0]] = l.sort(function (p, q) { return p.d - q.d }) })
    var show = MS.us.show.slice(1); labs = MS.us.labs.map(function (l) { var p = P(l[0]); return { i: l[0], n: l[1], city: l[2], x: p[0], y: p[1], d: Math.hypot(p[0] - O[0], p[1] - O[1]), fit: show.indexOf(l[0]) >= 0 } })
    MS.places = { O: O, L: L, labs: labs, near: near, show: show.map(P) }; build(); if (MS.Lab) { if (!w.lab) new MS.Lab(w, L); MS.Lab.story(w, w.lab.at) }
  }
  function cellAt(set, q, r) { var x = 1.5 * q, y = S3 * (r + q / 2); for (var k = 0; k < set.length; k++) if (Math.abs(set[k].x - x) < .01 && Math.abs(set[k].y - y) < .01) return set[k].i }
  function mix(a, b, e) { var o = {}, z = MS.zoomed(a.fit, b.fit, e); for (var k in a) o[k] = a[k] === b[k] ? a[k] : k === 'x' || k === 'y' ? MS.lerp(a[k], b[k], z) : k === 'fit' ? Math.exp(MS.lerp(Math.log(a[k]), Math.log(b[k]), e)) : MS.lerp(a[k], b[k], e); return o }
  MS.mix = mix
  function screen(w, id, t, a, b, k, o) { // a screen swings in at a, holds, and swings away at b
    var i = seg(t, a, a + .75), u = seg(t, b - .7, b), v = Object.assign({ o: Math.min(1, i * 1.6) * (1 - u) * k, z: .34 + (1 - i) * .5 + u * .6, ry: (1 - i) * -62 + u * 34 - 4 * cos((t - a) * .9), rx: 3 + (1 - i) * 10, x: (1 - i) * .25 - u * .3, y: .02, bend: .16 * (1 - i) + .05, shine: lin(t, a + .5, a + 2.1) }, o); w.panel(id, v)
  }
  MS.swing = screen
  function label(w, text, x, y, z, o, cls) { if (o > .01) w.labels.push([text, x, y, z, o, cls || '']) }
  MS.stories = {}
  // draw one moment: scene a at second ta, or part way (e) from it to scene b at second tb. Labels go in the element box.
  MS.moment = function (w, now, a, ta, b, tb, e, box, adjust) {
    var A = MS.stories[a], B = b && e > 0 ? MS.stories[b] : null, s = A.at(ta, now); if (B) s = mix(s, B.at(tb, now), e); if (adjust) adjust(s); w.s = s; w.labels = []
    var ka = B ? 1 - seg(e, .1, .6) : 1; w.burst(0, 0, 0, 0); A.show(ta, now, w, ka); if (B) B.show(tb, now, w, seg(e, .4, .95)); w.flush(); w.draw(now); if (box) MS.label(w, box)
  }
  MS.label = function (w, box) {
    var have = box.children, n = w.labels.length; while (have.length < n) box.appendChild(document.createElement('span'))
    for (var i = 0; i < have.length; i++) { var e = have[i], l = w.labels[i]; if (!l) { if (e.style.opacity !== '0') e.style.opacity = 0; continue } var p = w.where(l[1], l[2], l[3]); if (e.textContent !== l[0]) { e.textContent = l[0]; e.hw = 0 } if (l[5] === 'step' || l[5] === 'card') { if (!e.hw) e.hw = e.offsetWidth / 2 + 8; p.x = Math.max(e.hw, Math.min(w.W - e.hw, p.x)) } if (e.className !== l[5]) e.className = l[5]; e.style.opacity = l[4].toFixed(3); var a = l[5].slice(-2); e.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) translate(' + (a === ' l' ? '-104%' : a === ' r' ? '4%' : '-50%') + ',-50%)' }
  }
  // what a tap shows. In the crowd of gauges: that gauge's record. On the map: how many accredited labs are there.
  var RECORDS = [['Test bench 2', 'Mar 4, 2027'], ['Boiler room', 'Jan 19, 2027'], ['Paint line', 'May 11, 2027'], ['Compressor 3', 'Feb 8, 2027'], ['Hydraulic press', 'Apr 22, 2027'], ['Pump house', 'Jun 2, 2027'], ['Receiving', 'Jan 27, 2027']]
  MS.touch = function (w, story, t, x, y) {
    var best = -1, bd = 1e9, near = function (i, X, Y, Z, r) { var p = w.where(X, Y, Z), d = Math.hypot(p.x - x, p.y - y); if (d < (r || Math.max(22, p.px * .9)) && d < bd) { bd = d; best = i } }
    if (story === 'asset' && t > 6 && t < 16.5) { w.spots.forEach(function (p, i) { near(i, O[0] + p[0], O[1] + p[1], 1.2) }); if (best < 0) return false; w.pick = { i: best, t: w.u.uTime.value }; return true }
    if (story === 'metrologistics' && t > 6.4) { labs.forEach(function (l, i) { near(i, l.x, l.y, 1.5, 30) }); if (best < 0) return false; w.pick = { lab: labs[best], t: w.u.uTime.value }; return true }
    return false
  }
  function build() {
    var S = MS.stories, ox = O[0], oy = O[1], lx = L[0], ly = L[1]
    function story(name, dur, frames, tweak, show) { var tr = MS.track(frames.map(function (f) { return [f[0], f[1]] })); S[name] = { dur: dur, at: function (t, now) { var s = tr(t); s.ox = ox; s.oy = oy; if (tweak) tweak(s, t, now); s.rx = s.gx; s.ry = s.gy; return s }, show: show || function () {} } }

    // ---- the opening: one gauge
    story('hero', 4, [
      [0, { x: ox, y: oy - .3, z: .5, gx: ox, gy: oy, fit: 1.46, fov: 34, tilt: 6, gs: .74, gz: .9, gturn: -28, gtilt: 2, psi: 0, idle: 1, fade: 5 }],
      [4, { gturn: 26, gtilt: 8, tilt: 20 }]
    ], function (s, t, now) { s.gturn += sin(now / 1900) * 9; s.gtilt += cos(now / 2300) * 3 })

    // ---- why gauges are calibrated: it comes apart, the tube bends, and a worn one reads wrong
    story('why', 12, [
      [0, { x: ox, y: oy - .22, z: .6, gx: ox, gy: oy, fit: 1.78, fov: 32, tilt: 14, gs: .74, gz: .9, gturn: 6, gtilt: 6, psi: 0, line: 0, fade: 5 }],
      [1.2, {}],
      [2.6, { line: 1, open: 1, gturn: -58, gtilt: 12, tilt: 4, fit: 1.95, y: oy - .35, z: 1.1, gz: .95, x: ox - .55 }],
      [5.6, { gturn: -40, gtilt: 6, fit: 1.34, x: ox + .04, z: .8, psi: 150 }],
      [7.6, { open: 0, gturn: 0, gtilt: 0, tilt: 0, x: ox, fit: 1.4, z: .5 }],
      [8, { ghost: 0 }], [8.8, { ghost: 1, psi: 150 }], [10, { psi: 166 }], [12, { fit: 1.44 }]
    ], function (s, t, now) { var f = seg(t, 2.6, 3.4) * (1 - seg(t, 6.4, 7.4)); s.psi = t < 2.6 ? 0 : MS.lerp(s.psi, 150 + 120 * sin(now / 900), f); s.gturn += sin(now / 2100) * 5 * (1 - seg(t, 6.5, 7.6)) }, function (t, now, w, k) {
      var o = seg(t, 9.4, 10.2) * k; label(w, 'Real pressure', ox - .01, oy + 1.03 * .74, 1.02, o, 'step l'); label(w, 'What it shows', ox + .19, oy + .99 * .74, 1.02, o, 'step r')
    })

    // ---- Asset by MetraSlate: many instruments, one of them due
    var due = near.O.filter(function (c) { return c.d > .5 && c.d < 8 }).map(function (c, k) { return { i: c.i, d: c.d, h: hash(k + 3) } })
    story('asset', 24, [
      [0, { x: ox, y: oy, z: .75, gx: ox, gy: oy, fit: 1.34, fov: 46, tilt: 60, turn: -46, gs: .7, gz: 1.35, gtilt: 52, gturn: -30, psi: 0, fade: 6 }],
      [3.6, { tilt: 44, turn: -12, gturn: 0, gtilt: 40, fit: 1.5 }],
      [4.2, { flock: 0 }],
      [6.6, { flock: 1, fit: 4.6, fov: 58, tilt: 60, turn: 18, z: .6, gs: .56, gz: 1.12, gtilt: 44 }],
      [9, { turn: 40, fit: 5, tilt: 56 }],
      [12, { turn: 58, fit: 5.6, tilt: 44 }],
      [16, { turn: 66, fit: 5.8, tilt: 40 }],
      [17.6, { turn: 0, fit: 1.5, fov: 34, tilt: 24, z: .5, gs: .6, gz: .62, gtilt: 0, ring: 1, due: 1, flock: .0 }],
      [20, { due: .1, tilt: 18 }],
      [24, { fit: 1.9, turn: 10, due: 0 }]
    ], function (s, t) { if (t > 4 && t < 16.6) { s.gturn += s.turn * seg(t, 4.5, 6.6) * (1 - seg(t, 16, 17)); } },
    function (t, now, w, k) {
      var on = seg(t, 5.6, 7.6) * (1 - seg(t, 16.2, 17.2)), flag = seg(t, 8.6, 10)
      due.forEach(function (c) { var hot = c.h > .82, p = lin(t, 8 + c.d * .16, 8.7 + c.d * .16), v = on * (.16 + (hot ? .84 * flag * (.7 + .3 * sin(now / 240 + c.d)) : .22 * sin(PI * p))); w.put(c.i, v * k, hot ? .0 : 0) })
      w.put(near.O[0].i, (.35 + .5 * seg(t, 16.8, 17.8) * (.75 + .25 * sin(now / 260))) * k, 0)
      if (w.pick && w.pick.i != null && t < 16.6) { var g = w.spots[w.pick.i], c = RECORDS[w.pick.i % 7], po = seg(now / 1000 - w.pick.t, .15, .5) * k; screen(w, 'equip', t, 11.7, 16.4, k * (1 - po)); label(w, 'Location: ' + c[0] + '\nDue: ' + c[1] + '\nDemo data', ox + g[0], oy + g[1], 1.75, po, 'card') }
      else screen(w, 'equip', t, 11.7, 16.4, k)
    })

    // ---- Metrologistics by MetraSlate: the map, the search, the trip
    var far = 62, pickAt = 17
    story('metrologistics', 24, [
      [0, { x: ox, y: oy, z: .4, gx: ox, gy: oy, fit: 1.7, fov: 36, tilt: 34, turn: -16, gs: .62, gz: .5, psi: 0, ring: 1, due: .34, fade: 5 }],
      [2.6, { due: 0, turn: 4, fit: 1.5 }],
      [4, { fit: 1.8, turn: 0 }],
      [6.6, { x: 2, y: -2, z: 0, fit: 55, fov: 40, tilt: 36, map: 1, gs: 5.4, gz: 7, gtilt: 26, ring: 0, fade: 5, idle: 1 }],
      [9, { turn: 8, tilt: 44, fit: 53 }],
      [12, { turn: -6, tilt: 42, fit: 52 }],
      [16, { x: 20, y: 0, fit: 34, turn: 8, tilt: 50 }],
      [17, {}],
      [19.4, { x: 30, y: 8, fit: 17, turn: -14, tilt: 52, gs: 4.200 }],
      [20.4, { x: lx, y: ly, fit: 15 }],
      [24, { turn: 10, fit: 17, x: lx }]
    ], function (s, t) {
      var f = seg(t, pickAt, 19.5); if (t > 5) { var p = MS.along([ox, oy, 7], [lx, ly, 6.500], 9, f); s.gx = p[0]; s.gy = p[1]; if (t > 6.6) s.gz = p[2]; s.groll = -18 * sin(PI * f) }
      if (t > 9.6 && t < 13) { s.hx = ox; s.hy = oy; s.hr = lin(t, 9.6, 12.8) * 100 - 4; s.ha = 1.6 * (1 - seg(t, 12.2, 13)) }
      if (t > 19.5) { s.hx = lx; s.hy = ly; s.hr = (t - 19.5) * 26; s.ha = 1.6 * (1 - seg(t, 19.7, 21)) }
    }, function (t, now, w, k) {
      var up = seg(t, 5, 5.2)
      if (up > 0) labs.forEach(function (l) {
        var r = seg(t, 5.2 + l.d * .018, 6.2 + l.d * .018), scan = lin(t, 9.6, 12.8) * 100 - 4, hit = seg(scan, l.d, l.d + 3), h = 1.1 + Math.min(7, l.n) * .55
        if (l.fit) { var c = Math.abs(l.x - lx) < .1 && Math.abs(l.y - ly) < .1, gone = c ? 1 : 1 - .75 * seg(t, pickAt, pickAt + .8); w.put(l.i, r * (.75 + .25 * hit) * gone * k, (h * r + (6.500 - h) * hit * gone * (c ? 1 - seg(t, 18.6, 19.4) * .55 : 1)) * k) }
        else w.put(l.i, r * MS.lerp(.75 + .25 * hash(l.i), .10, hit) * k, h * r * MS.lerp(1, .22, hit) * k)
      })
      w.put(MS.us.show[0], k, 0)
      MS.places.show.forEach(function (p, j) { var c = j === 0, a = 13.2 + j * .5, o = c ? 1 - seg(t, 20, 20.8) : 1 - seg(t, pickAt, pickAt + .6); w.route('ml' + j, [ox, oy, 2], [p[0], p[1], 6.6], 9 + j * 2, seg(t, a, a + 1.1), c ? lin(t, 18.2, 19.5) : 0, o * k * (t > a ? 1 : 0), .16) })
      if (t > 19.5) w.burst(lx, ly, 3, lin(t, 19.5, 21.3), 4 * k)
      if (w.pick && w.pick.lab) { var l = w.pick.lab, po = seg(now / 1000 - w.pick.t, 0, .35) * k; w.put(l.i, po, (6 + 5 * po) * po); label(w, l.city + ': ' + l.n + (l.n > 1 ? ' accredited labs' : ' accredited lab'), l.x, l.y, 13 * po, po, 'step') }
    })

    // ---- Standard by MetraSlate: nine steps of one job, one a beat
    var steps = ['Quote', 'Work order', 'Receive', 'Calibrate', 'Review', 'Certificate', 'Deliver', 'Invoice', 'Portal'], at = [[-1, 2], [0, 1], [1, 1], [1, 0], [0, 0], [-1, 1], [-1, 0], [0, -1], [1, -1]].map(function (c) { return [1.5 * c[0], S3 * (c[1] + c[0] / 2), cellAt(near.L, c[0], c[1])] })
    var cal = at[3], cx = lx + cal[0], cy = ly + cal[1]
    story('standard', 24, [
      [0, { x: lx, y: ly, z: 1.6, gx: lx, gy: ly, fit: 3.200, fov: 56, tilt: 66, turn: -34, gs: .6, gz: 9, gtilt: 44, gturn: -160, psi: 0, fade: 6 }],
      [1, { gz: 1.150, gturn: 0, z: .6, fit: 2.600 }],
      [3.6, { turn: 0, tilt: 50, fit: 2.400 }],
      [4.4, { x: lx, y: ly + .4, fit: 4.200, fov: 46, tilt: 46, turn: -14, z: .3, gs: .5 }],
      [8.6, { turn: 16 }],
      [10, { fit: 4.700, tilt: 34, turn: 24 }],
      [12, { turn: 10 }],
      [12.8, { x: cx, y: cy - .3, z: .5, gs: .74, gz: .72, gtilt: 0, tilt: 0, turn: 0, fit: 1.380, fov: 30, psi: 0, lim: 0, line: 0 }],
      [13.3, { line: 1, psi: 0 }],
      [14.1, { psi: 151, lim: 1 }],
      [14.6, {}],
      [17, { fit: 1.460, psi: 151 }],
      [17.5, { psi: 0, line: 1 }],
      [17.8, { line: 0, y: cy, tilt: 20, turn: -18, ring: 1, due: 0, fit: 1.500, lim: 0, gs: .6, gz: .56 }],
      [19.4, { due: 1, turn: 6 }],
      [20.4, { fit: 1.7 }],
      [24, { turn: 18, fit: 2 }]
    ], function (s, t) {
      if (t < 1) { var f = lin(t, 0, 1); s.gz = MS.lerp(9, 1.15, f * f) } else if (t < 4) s.gz = 1.15 + .22 * Math.abs(sin((t - 1) * 2 * PI)) * Math.exp(-(t - 1) * 3.2)
      if (t >= 1 && t < 4) { s.hx = lx; s.hy = ly; s.hr = (t - 1) * 9; s.ha = 1.5 * Math.exp(-(t - 1) * 1.5) }
      if (t > 3.8 && t < 12.8) { // one hop a beat
        var b = MS.clamp((t - 4) / .5, 0, 8), i = Math.floor(b), q = b - i, a = at[i], n = at[Math.min(8, i + 1)], e = seg(q, .35, 1), in_ = seg(t, 3.5, 4), out = seg(t, 12, 12.8)
        var gx = lx + MS.lerp(a[0], n[0], e), gy = ly + MS.lerp(a[1], n[1], e), gz = .98 + sin(PI * e) * .9
        s.gx = MS.lerp(MS.lerp(lx, gx, in_), cx, out); s.gy = MS.lerp(MS.lerp(ly, gy, in_), cy, out); s.gz = MS.lerp(MS.lerp(1.15, gz, in_), .72, out) + sin(PI * lin(t, 3.5, 4)) * 1.2; s.gtilt = MS.lerp(40, 0, out); s.gturn = s.turn * (1 - out)
      } else if (t >= 12.8) { s.gx = cx; s.gy = cy }
    }, function (t, now, w, k) {
      if (t > 1) w.burst(lx, ly, .5, lin(t, 1, 2.6), .9 * k)
      if (t < 4.2) w.put(near.L[0].i, k * (.3 + .7 * Math.exp(-Math.max(0, t - 1) * 1.2) * (t > 1 ? 1 : 0)), 0)
      at.forEach(function (a, i) { var on = seg(t, 3.9 + i * .5, 4.15 + i * .5) * (1 - seg(t, 12, 12.7)), pop = Math.exp(-Math.max(0, t - 4 - i * .5) * 3.4); w.put(a[2], on * k, on * (.12 + .5 * pop) * k); label(w, steps[i], lx + a[0], ly + a[1] - .5, .5, on * k, 'step') })
      w.put(at[3][2], seg(t, 12.2, 13) * (.45 + .55 * seg(t, 17.4, 19.4)) * k, 0)
      screen(w, 'readings', t, 14, 17.4, k)
    })

    // ---- OmniCal Suite by MetraSlate: into the dial
    var tools = ['Datasheets', 'Uncertainty budgets', 'Calculators', 'Thread tools'], dock = [[0, 1], [1, 0], [0, -1], [-1, 0]].map(function (c) { return [1.5 * c[0], S3 * (c[1] + c[0] / 2), cellAt(near.L, c[0], c[1])] })
    var gs = .74, tipY = ly + .845 * gs
    story('omnical', 24, [
      [0, { x: lx, y: ly - .3, z: .7, gx: lx, gy: ly, fit: 1.440, fov: 30, tilt: 22, turn: -20, gs: gs, gz: .72, psi: 0, line: 0, fade: 5 }],
      [.9, { line: 1 }],
      [1.4, { psi: 0 }],
      [3, { psi: 151, tilt: 8, turn: 0, fit: 1.380 }],
      [4, { tilt: 0 }],
      [6, { y: tipY, z: .73, fit: .105, lim: 1, roll: 0 }],
      [8, { fit: .098, roll: 3 }],
      [9.4, { unc: 1, fit: .062, x: lx + .009, y: ly + .885 * gs, roll: -3 }],
      [11.6, { fit: .056, roll: 0 }],
      [13, { x: lx, y: ly - .1, z: .6, fit: 1.700, tilt: 26, turn: 20, lim: .6, unc: 0 }],
      [16, { turn: 32 }],
      [17.2, { x: lx, y: ly + .1, z: .3, fit: 2.900, fov: 44, tilt: 36, turn: -8, gs: 0, gz: .3, gtilt: 34, lim: 0, line: 0, psi: 0 }],
      [20, { turn: 6 }],
      [24, { turn: 14, fit: 3.200 }]
    ], function (s, t) { if (t > 16.4) s.gturn = s.turn * seg(t, 16.4, 17.2) }, function (t, now, w, k) {
      w.put(near.L[0].i, (.3 + .7 * seg(t, 16.6, 17)) * k, .35 * seg(t, 16.6, 17) * k)
      dock.forEach(function (a, i) { var b = 17 + i * .5, on = seg(t, b, b + .3), pop = Math.exp(-Math.max(0, t - b - .1) * 3.4); w.put(a[2], on * k, on * (.12 + .7 * pop) * k); label(w, tools[i], lx + a[0], ly + a[1], .5, on * k, 'step') })
      label(w, 'Your current software', lx, ly, .3, seg(t, 16.6, 17) * k, 'step old')
      label(w, 'Lower Limit 147', lx - .0405 * gs * 1.02, ly + .80 * gs, .74, seg(t, 6, 6.500) * (1 - seg(t, 8, 8.500)) * k, 'lim l'); label(w, 'Upper Limit 153', lx + .0405 * gs * 1.02, ly + .80 * gs, .74, seg(t, 6.500, 7) * (1 - seg(t, 8, 8.500)) * k, 'lim r')
      var off = w.user ? w.user.psi : 0, mv = Math.min(1, Math.abs(off) * 3), uo = seg(t, 9.200, 9.700) * (1 - seg(t, 11.700, 12.200)) * k, an = (w.s.psi - 150) * .9 * PI / 180
      label(w, 'Uncertainty 0.59 psi', lx + .0142 * gs, ly + .872 * gs, .74, uo * (1 - mv), 'lim r')
      if (off) { var rd = w.s.psi, far = Math.abs(rd - 150), word = far + .59 <= 3 ? 'Inside the limits' : far - .59 > 3 ? 'Outside the limits' : 'Too close to the limit to be sure'; label(w, 'Reading ' + rd.toFixed(1) + ' psi\n' + word, lx + sin(an) * .80 * gs, ly + cos(an) * .80 * gs, .74, uo * mv, 'card'); label(w, 'Lower Limit 147', lx - .0405 * gs * 1.02, ly + .90 * gs, .74, uo * mv * seg(-off, 0, 1), 'lim'); label(w, 'Upper Limit 153', lx + .0405 * gs * 1.02, ly + .90 * gs, .74, uo * mv * seg(off, 0, 1), 'lim') }
      screen(w, 'budget', t, 12.4, 16.6, k)
    })

    // ---- MetraSocial by MetraSlate: from one lab to the world, then the logo
    var R = MS.R
    story('metrasocial', 24, [
      [0, { x: lx, y: ly, z: 0, gx: lx, gy: ly, gs: 0, fit: 2.600, fov: 50, tilt: 56, turn: -30, fade: 5, lift: 0 }],
      [3.4, { turn: 10, fit: 3.200 }],
      [5, { x: 0, y: 0, fit: 92, fov: 34, tilt: 24, turn: 0, wave: 60, soft: 20, fade: 9, lift: 1.600, fill: .5 }],
      [6, { z: -14, curl: .34, fit: 88, tilt: 0, wave: 112, soft: 14 }],
      [7.600, { z: -R, curl: 1, fit: 53, sea: .05, air: .9, lift: 2.200, fill: 1, spin: .25 }],
      [8, { arcs: 0 }], [11, { arcs: 1, spin: -.500 }],
      [15.400, { spin: -1.500, fit: 48 }],
      [16.200, { mix: 1 }], [17, { mix: 1 }], [19.400, { mix: 0, spin: -2.300, fit: 53 }],
      [20, { arcs: .9 }], [20.500, { arcs: 0, mark: .12 }], [22, { mark: 1, air: 0, spin: -2.600 }], [24, {}]
    ], function (s, t, now) { if (t > 7.6 && t < 22) s.spin += sin(now / 7000) * .10 }, function (t, now, w, k) {
      if (t < 5) { w.put(near.L[0].i, k * (.75 + .25 * sin(now / 260)), .5 * seg(t, .4, 1) * k); near.L.forEach(function (c) { if (c.d > .5) { var q = (t * 3.4 - 1.4) - c.d; w.put(c.i, .8 * Math.exp(-q * q * .8) * k, 0) } }) }
    })
  }
})()
