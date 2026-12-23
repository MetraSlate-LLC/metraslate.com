/* The lab, played one job at a time. The room is scene/lab.js with scene/crew.js, the screens are listed in demo/steps.js.
 *
 * Everything is a list of beats: the lab from above, then for each part of the job one beat to get there and one beat a screen, then the end.
 * Each beat has its own clock and what is on screen follows from the beat and its second, so it can be paused, stepped, or recorded:
 *   MS.demo.play('technician')   one person's part        MS.demo.play()   the whole job, in order
 *   MS.demo.step(1 or -1)        next or back             MS.demo.tick(seconds)   moves the clock by hand, for video
 *   MS.demo.cut([[beat, { len: seconds }], ...])          a shorter version, for video */
(function () {
  'use strict'
  var root = document.documentElement, el = document.getElementById('demo'); if (!el) return
  var here = document.currentScript.src.replace(/demo\/demo\.js.*$/, ''), v = (document.currentScript.src.match(/\?.*$/) || [''])[0], $ = function (s) { return el.querySelector(s) }, $$ = function (s) { return Array.prototype.slice.call(el.querySelectorAll(s)) }
  var MS = window.MS, clamp = function (v, a, b) { return v < a ? a : v > b ? b : v }, seg = function (p, a, b) { var t = clamp((p - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }, lerp = function (a, b, t) { return a + (b - a) * t }
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, gl = false; try { var tc = document.createElement('canvas'); gl = !calm && !!(tc.getContext('webgl2') || tc.getContext('webgl')) } catch (e) {}
  root.classList.add('dmlive'); if (!gl) root.classList.add('dmflat')
  function make(t, c, h) { var e = document.createElement(t); e.className = c; if (h) e.innerHTML = h; return e }
  var svg = function (p) { return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>' }, ICON = { pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 4.500 19 12 7 19.500Z" fill="currentColor"/>', back: '<path d="M15 5 8 12l7 7"/>', next: '<path d="m9 5 7 7-7 7"/>', lab: '<path d="M4 11 12 4l8 7M6.500 9.500V20h11V9.500"/>' }

  // ---- beats
  var NAME = { customer: 'Customer', service: 'Customer service', shipping: 'Shipping', driver: 'Driver', technician: 'Technician', reviewer: 'Reviewer', billing: 'Billing' }
  // screens that open a new page are shown whole for a moment before moving in
  var WHOLE = 'a1 a2 b1 b3 c1 c3 c5 d1 d3 d6 p1 p3 p8 p9 p11 q1 q2 m1 m3 q9 e1 e2 e12 f1 f4 f5 f17 g1 g2 g3 h1 h3 h5 i1 i2 i6 i7 i9 r1 r2 n1 r9 j1'.split(' '), ALL = [{ k: 'over' }]
  MS.job.forEach(function (s, n) {
    var last = null; ALL.push({ k: 'go', s: n, who: s.who, len: s.who === 'driver' ? 4 : 3 })
    s.steps.forEach(function (x, i) { var o = x[5] || {}, whole = WHOLE.indexOf(x[0]) >= 0 && last !== x[0], words = x[1].split(/\s+/).length; last = x[0]; ALL.push({ k: 'step', s: n, i: i, n: s.steps.length, who: s.who, id: x[0], say: x[1], at: x[2], see: x[3], val: x[4], psi: o.psi, ref: o.ref, wide: o.wide, dev: o.dev, all: o.all, paper: o.paper, to: o.to == null ? 1 : o.to, whole: whole, len: (whole ? .75 : 0) + clamp(1.1 + words * .21, 1.8, 3.5) + (x[4] ? .6 : 0) + (o.paper ? 1.9 : 0) }) })
  }); ALL.push({ k: 'end' })
  ALL.forEach(function (b, i) { b.i0 = i })
  var list = ALL, at = 0, t = 0, mode = null, seen = {}, paused = calm, was = null, clock = 0, built = 0, ready = false
  function go(n) { n = clamp(n, 0, list.length - 1); if (n === at) return; was = list[at]; at = n; t = 0; enter() }
  function step(d) {
    var b = list[at]; if (b.k === 'over') { if (d > 0) play(); return }
    if (d < 0 && t > 1.6 && b.k === 'step') { t = 0; return }
    if (d < 0 && at > 0 && list[at - 1].k === 'go') { go(at - 2 >= 0 ? at - 2 : 0); return }
    if (d > 0 && at === list.length - 1) return over(); go(at + d)
  }
  function play(who) {
    mode = who || null; was = list[at]; list = who ? ALL.filter(function (b) { return b.k !== 'over' && b.k !== 'end' && b.who === who }) : ALL.slice(1); at = 0; t = 0; if (!calm) setPause(false); enter()
  }
  function over() { if (mode) seen[mode] = 1; was = list[at]; mode = null; list = ALL; at = 0; t = 0; enter() }
  function finish() { if (mode) over(); else go(at + 1) }

  // ---- the page
  var pins = make('div', 'dm-pins'), card = make('div', 'dm-card', '<p></p><h2></h2>'), work = make('div', 'dm-work', '<div class="dm-head"><p><i></i><span></span></p><h2></h2></div><div class="dm-scr" role="img"><div class="dm-pan"></div><b class="dm-ring"></b><b class="dm-dot"></b><span class="dm-dev">In development</span></div><div class="dm-say"><p aria-live="polite"></p><span></span></div>'), bar = make('div', 'dm-bar')
  el.appendChild(pins); el.appendChild(card); el.appendChild(work); el.appendChild(bar)
  var scr = work.querySelector('.dm-scr'), pan = work.querySelector('.dm-pan'), ring = work.querySelector('.dm-ring'), dot = work.querySelector('.dm-dot'), say = work.querySelector('.dm-say p'), num = work.querySelector('.dm-say span')
  function button(c, l, i) { var b = make('button', c, svg(i)); b.type = 'button'; b.setAttribute('aria-label', l); return b }
  var bp = button('dm-pp', 'Pause', ICON.pause), bl = button('dm-lab', 'Back to the lab', ICON.lab), bb = button('dm-back', 'Back', ICON.back), bn = button('dm-next', 'Next', ICON.next), parts = make('div', 'dm-parts'); parts.setAttribute('role', 'group'); parts.setAttribute('aria-label', 'Parts of the job'); [bl, bp, parts, bb, bn].forEach(function (e) { bar.appendChild(e) })
  MS.job.forEach(function (s, n) { var b = make('button', '', '<span><i></i></span>'); b.type = 'button'; b.setAttribute('aria-label', (n + 1) + ' of ' + MS.job.length + ': ' + s.title); b.addEventListener('click', function () { if (mode) { was = list[at]; mode = null; list = ALL.slice(1); at = -1 } for (var i = 0; i < list.length; i++) if (list[i].k === 'go' && list[i].s === n) { if (at < 0) at = i ? 0 : list.length - 1; go(i); break } b.blur() }); b.f = b.querySelector('i'); parts.appendChild(b) })
  function setPause(p) { paused = p; bp.innerHTML = svg(p ? ICON.play : ICON.pause); bp.setAttribute('aria-label', p ? 'Play' : 'Pause') }
  bp.addEventListener('click', function () { var b = list[at]; if (b.k === 'over') { play(); return } if (b.k === 'end') { play(); return } setPause(!paused); bp.blur() }); bl.addEventListener('click', function () { over(); bl.blur() }); bb.addEventListener('click', function () { step(-1); bb.blur() }); bn.addEventListener('click', function () { step(1); bn.blur() }); if (calm) setPause(true)
  $$('[data-play]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); play(b.dataset.play || null); b.blur(); if (scrollY > 40) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }) }) })
  var tags = {}; Object.keys(NAME).forEach(function (id) { var b = make('button', 'dm-tag', '<i></i>' + NAME[id]); b.type = 'button'; b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); b.dataset.who = id; b.addEventListener('click', function () { play(id) }); pins.appendChild(b); tags[id] = b })

  // ---- pictures: this screen and the next few, unpacked before they are needed
  var shots = {}, light = function () { return root.dataset.theme === 'light' }
  function src(b) { return here + 'demo/' + b.id + (b.paper ? '' : light() ? '-light' : '-dark') + '.webp' }
  function shot(b) { var u = src(b), s = shots[u]; if (!s) { s = shots[u] = { im: new Image, ok: false, used: 0 }; s.im.alt = ''; s.im.decoding = 'async'; s.im.draggable = false; s.im.src = u; s.im.decode().then(function () { s.ok = true }, function () { s.ok = s.im.complete && s.im.naturalWidth > 0 }) } s.used = clock; return s }
  function near(n) { var c = 0; for (var i = at; i < list.length && c < n; i++) if (list[i].k === 'step') { shot(list[i]); c++ } }
  function tidy() { var k = Object.keys(shots); if (k.length < 14) return; k.sort(function (a, b) { return shots[a].used - shots[b].used }).slice(0, k.length - 10).forEach(function (u) { if (shots[u].im.parentNode) return; delete shots[u] }) }

  // ---- layout
  var W = 0, H = 0, V = { x: 0, y: 0, w: 0, h: 0 }, wide = false
  function measure() {
    W = el.clientWidth; H = el.clientHeight; wide = W >= 900; if (world) world.size()
    if (wide) { V.w = Math.min(W * .60, (H - 200) * 1.6, 1240); V.h = V.w / 1.6; V.x = W - V.w - Math.max(28, W * .03); V.y = 72 + (H - 72 - 66 - V.h) / 2 }
    else { V.w = W - 20; V.x = 10; V.h = clamp(H * .39, 210, V.w * 1.02); V.y = H - 62 - 72 - V.h }
    scr.style.width = V.w + 'px'; scr.style.height = V.h + 'px'; work.style.setProperty('--px', V.x + 'px'); work.style.setProperty('--py', V.y + 'px'); work.style.setProperty('--pw', V.w + 'px'); work.style.setProperty('--ph', V.h + 'px')
  }
  function look(b) { // the part of the screen to show: centre and width, in the screen's own pixels
    var sw = b.paper ? b.paper[0] : 1440, sh = b.paper ? b.paper[1] : 900, a = V.w / V.h, full = Math.min(sw, sh * a)
    if (b.paper) return { sw: sw, sh: sh, full: [sw / 2, Math.min(sh, sw / a) / 2, sw], near: [sw / 2, lerp(Math.min(sh, sw / a) / 2, Math.max(sh, sw / a) - sw / a / 2, b.to), sw] }
    var w = Math.min(full, wide ? (b.dev || b.all ? full : clamp(V.w * 1.04, 860, 1160)) : b.wide || (b.dev ? 440 : 500)), c = b.see || (b.at ? [b.at[0] + b.at[2] / 2, b.at[1] + b.at[3] / 2] : [720, 300])
    function fit(c, w) { var h = w / a; return [clamp(c[0], w / 2, sw - w / 2), clamp(c[1], h / 2, sh - h / 2), w] }
    if (b.at && b.at[2] < w) { var m = 26, h = w / a; c = [clamp(c[0], b.at[0] + b.at[2] + m - w / 2, b.at[0] - m + w / 2), clamp(c[1], b.at[1] + b.at[3] + m - h / 2, b.at[1] - m + h / 2)] }
    return { sw: sw, sh: sh, full: fit(c, full), near: fit(c, w) }
  }
  var view = null, from = null, shown = [], place = null, held = null
  function enter() {
    var b = list[at]; near(4); if (b.val) shot(ALL[b.i0 + 1]); tidy(); el.dataset.beat = b.k; el.classList.toggle('dm-one', !!mode)
    if (b.k === 'go') { card.firstChild.textContent = NAME[b.who] + (mode ? '' : ', ' + (b.s + 1) + ' of ' + MS.job.length); card.lastChild.textContent = MS.job[b.s].title }
    if (b.k !== 'over' && b.k !== 'end') { work.querySelector('.dm-head span').textContent = NAME[b.who]; work.querySelector('.dm-head h2').textContent = MS.job[b.s].title; work.style.setProperty('--who', 'var(--c-' + b.who + ')'); card.style.setProperty('--who', 'var(--c-' + b.who + ')') }
    if (b.k === 'step') { say.textContent = b.say; scr.classList.toggle('dev', !!b.dev); num.textContent = (b.i + 1) + ' of ' + b.n; scr.setAttribute('aria-label', (b.dev ? 'Employee app design, in development, sample data: ' : 'Screen from Standard by MetraSlate, sample data: ') + b.say); from = was && was.k === 'step' && !b.whole && !b.paper && !was.paper && was.s === b.s && view ? view.slice() : null; held = from ? null : place }
    if (b.k === 'over') $$('[data-who]').forEach(function (e) { e.classList.toggle('done', !!seen[e.dataset.who]) })
    MS.job.forEach(function (s, n) { var on = b.s === n; if (on) parts.children[n].setAttribute('aria-current', 'step'); else parts.children[n].removeAttribute('aria-current') })
    poseTo(b)
  }
  function screens(b) {
    var L = look(b), s = shot(b), p0 = b.whole ? .75 : 0, q = seg(t, p0, p0 + (b.paper ? b.len - 1.2 : .7)), a = from || L.full, c = from && !b.whole ? from : b.whole || b.paper ? L.full : L.near
    if (!b.whole && !b.paper && !from) c = L.near; if (b.paper) q = seg(t, .9, b.len - .5)
    view = [lerp(c[0], L.near[0], q), lerp(c[1], L.near[1], q), Math.exp(lerp(Math.log(c[2]), Math.log(L.near[2]), q))]
    var k = V.w / view[2], x = V.w / 2 - view[0] * k, y = V.h / 2 - view[1] * k; pan.style.width = L.sw + 'px'; pan.style.height = L.sh + 'px'; pan.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) scale(' + k.toFixed(5) + ')'; place = { x: x, y: y, k: k, w: L.sw, h: L.sh }
    // the last picture stays underneath, exactly where it was, while this one comes in
    var n = ALL[b.i0 + 1], typed = b.val && shot(n).ok ? n : null, want = [], old = was && was.k === 'step' && was.s === b.s && t < .3 ? shot(was) : null
    if (old && old !== s) want.push([old.im, 1, '']); want.push([s.im, old && old !== s ? seg(t, 0, .24) : 1, '']); if (typed) { var z = seg(t, b.len - 1.15, b.len - .45), r = b.at, pc = function (v, of) { return (v / of * 100).toFixed(3) + '%' }; if (z > 0) want.push([shot(n).im, 1, 'inset(' + pc(r[1] - 2, 900) + ' ' + pc(1440 - r[0] - (r[2] + 2) * z, 1440) + ' ' + pc(900 - r[1] - r[3] - 2, 900) + ' ' + pc(r[0] - 2, 1440) + ')']) }
    shown.forEach(function (im) { if (!want.some(function (w) { return w[0] === im })) im.remove() })
    want.forEach(function (w, i) { var im = w[0]; if (im.parentNode !== pan || pan.children[i] !== im) pan.insertBefore(im, pan.children[i] || null); im.style.opacity = w[1]; im.style.clipPath = w[2]; var h = old && im === old.im && im !== s.im && held, y0 = im.style; y0.left = h ? (h.x - x) / k + 'px' : ''; y0.top = h ? (h.y - y) / k + 'px' : ''; y0.width = h ? h.w * h.k / k + 'px' : ''; y0.height = h ? h.h * h.k / k + 'px' : '' }); shown = want.map(function (w) { return w[0] })
    // the control being used
    var o = b.at ? seg(t, p0 + .45, p0 + .8) * (1 - seg(t, b.len - .12, b.len)) : 0, press = b.val ? 0 : seg(t, b.len - .55, b.len - .35) * (1 - seg(t, b.len - .3, b.len - .12)); ring.style.opacity = dot.style.opacity = o
    if (o) { var m = 5, bx = Math.max(2, x + b.at[0] * k - m), by = y + b.at[1] * k - m, bw = Math.min(V.w - 2 - bx, x + (b.at[0] + b.at[2]) * k + m - bx), bh = b.at[3] * k + 2 * m; ring.style.width = bw + 'px'; ring.style.height = bh + 'px'; ring.style.transform = 'translate(' + bx.toFixed(1) + 'px,' + by.toFixed(1) + 'px) scale(' + (1 - .05 * press).toFixed(3) + ')'; ring.at = [bx, by, bw, bh]
      var dx = Math.min(V.w - 16, bx + Math.min(bw - 4, 190)), dy = Math.min(V.h - 16, by + bh - 1), far = 1 - seg(t, p0 + .5, b.len - .75); dot.style.transform = 'translate(' + (dx + far * 60).toFixed(1) + 'px,' + (dy + far * 74).toFixed(1) + 'px) scale(' + (1 - .4 * press).toFixed(3) + ')'; dot.style.opacity = b.val ? 0 : o * .95 } else ring.at = null
  }

  // ---- the room
  var world = null, X = 0, Y = 0, cam = null, camA = null, camB = null, camT = 1, camLen = 1.6, box = null, boxA = null, lift = 1, rush = false, open = 0, host = -1, late0 = 0, TIP = 4.3, DARK = 1.5, club = false // MetraGnome's entrance, in seconds; the lab starts coming up behind him at TIP
  var POSE = {
    over: { x: .35, y: -1.0, z: .7, fit: 7.300, tilt: 55, turn: 10, fov: 40 }, door: { x: -.4, y: -6.7, z: 1.16, fit: 1.75, tilt: 77, turn: 9, fov: 36 }, tall: { x: -.1, y: -1.1, z: .7, fit: 6.300, tilt: 50, turn: 8, fov: 40 },
    customer: { x: -4.85, y: -5.35, z: 1.32, fit: 1.180, tilt: 70, turn: 24, fov: 36 }, service: { x: -4.4, y: -1.35, z: 1.45, fit: 1.150, tilt: 71, turn: -22, fov: 36 }, shipping: { x: 5.4, y: -.5, z: 1.25, fit: 1.450, tilt: 66, turn: -16, fov: 40 },
    technician: { x: 1.35, y: 1.6, z: 1.55, fit: 1.150, tilt: 73, turn: -16, fov: 38 }, test: { x: -.62, y: 1.85, z: 1.68, fit: .9, tilt: 80, turn: -2, fov: 32 }, reviewer: { x: 1.5, y: -1.8, z: 1.5, fit: 1.150, tilt: 69, turn: 20, fov: 36 }, billing: { x: -1.6, y: -3.4, z: 1.45, fit: 1.150, tilt: 70, turn: 22, fov: 36 },
    club: { x: .35, y: -1.7, z: 1.3, fit: 3, tilt: 78, turn: 7, fov: 40 }, driver: { x: -3.85, y: -5.7, z: 1.1, fit: 1.5, tilt: 68, turn: 6, fov: 36 }, dock: { x: 4.9, y: -2.9, z: 1.0, fit: 2.5, tilt: 62, turn: -14, fov: 38 }
  }
  Object.keys(NAME).forEach(function (id) { POSE['to ' + id] = Object.assign({}, POSE[id], { fit: POSE[id].fit * 1.32 }) }); Object.assign(POSE['to technician'], { x: 1.5, y: 1.4, z: 1.7, fit: 1.9, turn: 14, tilt: 70 }); Object.assign(POSE['to shipping'], { x: 5.8, y: -.6, z: 1.35, fit: 2.1 }); // a phone shows the whole gnome
  POSE['test wide'] = Object.assign({}, POSE.test, { x: -.5, fit: 1.14 })
  function hail(b) { return b.k === 'over' && host >= 0 && host < TIP + .4 }
  function enters(p, dt) { if (p.ready || host < .6 || host >= TIP) return host + dt; late0 += dt; return p.failed || late0 > 6 ? TIP : host } // the door waits for his pictures, but not for long
  function party(b) { return b.k === 'end' && !calm && t >= DARK && !!world && !!world.lab.club && world.lab.club.dj.ready } // the lab has closed, and MetraGnome is at the booth
  function pose(b) {
    if (party(b)) { var q = area(b), w = Math.min(q[2], q[3]); POSE.club.fit = Math.max(4.2 * w / q[2], 1.8 * w / q[3]); return POSE.club }
    if (hail(b)) return POSE.door
    if (b.id === 'i13' || b.k === 'go' && b.s === RECEIVE) return POSE.dock; if (b.k !== 'over' && b.k !== 'end') return POSE[b.psi ? (wide ? 'test wide' : 'test') : !wide && b.k === 'go' ? 'to ' + b.who : b.who]; if (wide) return el.dataset.film && b.k === 'over' ? Object.assign({}, POSE.over, { fit: 5.4 }) : POSE.over
    var a = area(b), m = Math.min(a[2], a[3]); POSE.tall.fit = Math.max(8.5 * m / a[2], 4.6 * m / a[3]); return POSE.tall // everyone has to fit, whatever the shape of the window
  }
  function area(b) { // where in the window the subject sits
    if (hail(b)) return [0, 60, W, H - 130]
    if (b.k === 'over' || b.k === 'end') return el.dataset.film ? [0, 20, W, H * .74] : wide ? [W * .435, 72, W * .565 - 30, H - 72 - 60] : [0, 60, W, Math.max(150, lead(b) - 60)]
    if (b.k === 'go') return wide ? [0, 72, W, H - 72 - 190] : [0, 60, W, H - 60 - 200]
    return wide ? [24, 84, V.x - 48, H * .44] : [0, 58, W, V.y - 58 - 74]
  }
  function lead(b) { var c = b.k === 'end' ? $('.dm-end') : $('.dm-over'); return c.offsetTop }
  function poseTo(b) { // a move that is cut short hands over the view as it is, and its speed
    var late = camT > .85 && camT < .98; rush = camT > .2 && camT < .98; var p = pose(b), from = cam ? Object.assign({}, cam, { fit: cam.fit * lift }) : Object.assign({}, p); lift = 1
    if (camB === p && boxA && box) { boxA = box.slice(); camA = from; camT = 0; camLen = late ? 1.45 : .9; return }
    camA = from; camB = p; camT = cam ? 0 : 1; camLen = b.k === 'go' ? 1.9 : b.k === 'step' ? 1.1 : 1.7; boxA = (box || area(b)).slice()
  }
  function arc(a, b, h, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) + 4 * h * t * (1 - t)] }
  var PICKUP = 5, RECEIVE = 6, TEST = 7, REVIEW = 8, BILL = 9, SHIP = 10, DELIVER = 11, END = 12, TRUCK = [4.55, -4.15], STOP = [-.35, -6.9] // the parts of the job by number, and where the truck stands
  var SITE = [-3.95, -5.35, 1.66], BENCH = [.25, 1.85, 1.98], DOCK = [4.66, .2, 1.98], ASK = [-4.85, -5.05, 1.45], FRONT = [-4.85, -1.05, 1.9], turn3 = { q: null, v: [0, 0] }, looked = [0, 0]
  function room(ms, dt) {
    var b = list[at], g = b.k === 'go' ? t : 99, n = b.k === 'over' ? -1 : b.k === 'end' ? END + 1 : b.s, L = world.lab, p = { show: true }, s, e
    camT = Math.min(1, camT + dt / camLen); e = rush ? 1 - Math.pow(1 - camT, 2.2) : seg(camT, 0, 1); var ar = area(b); cam = cam || {}; Object.keys(camB).forEach(function (k) { cam[k] = lerp(camA[k], camB[k], e) }); var hop = Math.hypot(camA.x - camB.x, camA.y - camB.y); box = ar.map(function (v, i) { return lerp(boxA[i], v, e) }); cam.fit = Math.min(box[2], box[3]) * Math.exp(lerp(Math.log(camA.fit / Math.min(boxA[2], boxA[3])), Math.log(camB.fit / Math.min(ar[2], ar[3])), e)); // the size on the glass eases, whatever shape the window's free part takes on the way
    world.box(box[0], box[1], box[2], box[3])
    s = Object.assign({}, MS.REST, cam, { x: X + cam.x, y: Y + cam.y, fade: 7, idle: .35, dust: 1, ox: X, oy: Y }); lift = 1 + Math.min(1.3, hop * .16) * Math.sin(Math.PI * seg(camT, 0, 1)); s.fit *= lift; s.turn += looked[0] + 1.6 * Math.sin(clock * .24); s.tilt = clamp(s.tilt + looked[1], 0, 86)
    // the truck and the driver: out along the front to the customer, back to the dock, and out again
    var out = n === PICKUP || n === DELIVER, home = !out && n !== RECEIVE && n !== END, d = n === RECEIVE || n === END || out ? (b.k === 'go' ? seg(g, .7, 2.6) : 1) : 1, way = out ? d : 1 - d, h = L.haul, id = b.k === 'step' ? b.id : ''; if (home) way = 0
    h.x = lerp(TRUCK[0], STOP[0], way); h.y = lerp(TRUCK[1], STOP[1], way); h.go = b.k === 'go' && d > 0 && d < 1; h.face = Math.PI * (out ? 1 : n === RECEIVE || n === END ? 1 - seg(g, .5, 1.1) : 1); if (home) h.face = Math.PI
    if (n === RECEIVE && b.k === 'step' || n === END && b.k === 'step' || n > RECEIVE && home) h.face = 0; if (out && n === DELIVER) h.face = b.k === 'go' ? Math.PI * seg(g, .5, 1.1) : Math.PI
    var P0 = [2.75, -4.95, 0], P1 = [-2.72, -5.75, 0], P2 = [-4.42, -6.75, 0], seat = [h.x + (Math.cos(h.face) > 0 ? .45 : -.45), h.y, .28], sg = b.dev && /^(m[67]|n[45])$/.test(id), sg0 = sg && /^(m6|n4)$/.test(id) ? seg(t, 0, .7) : sg ? 1 : 0, back = /^(q9|r9)$/.test(id) ? seg(t, 0, .7) : 0
    h.ride = 0; h.walk = 0; h.phone = b.dev && !/^(m[12])$/.test(id) ? 1 : b.dev ? 1 : back ? 1 - back : 0; h.sign = back ? 1 - back : sg0
    if (b.k === 'go' && (out || n === RECEIVE || n === END)) { var from = out ? P0 : P1, to = out ? P1 : P0, i1 = seg(g, .1, .7), i2 = seg(g, 2.6, 3.2); h.at = i2 > 0 ? arc(seat, to, .5, i2) : i1 < 1 ? arc(from, seat, .5, i1) : seat; h.ride = i1 >= 1 && i2 <= 0 ? 1 : 0; h.look = i2 > .5 ? (out ? 1.3 : 2.9) : h.face - Math.PI / 2 }
    else if (out) { h.at = back ? arc(P2, P1, 0, back) : sg0 ? arc(P1, P2, 0, sg0) : P1; h.look = sg0 && !back ? lerp(1.3, 1.02, sg0) : 1.3; h.walk = back > 0 && back < 1 || sg0 > 0 && sg0 < 1 ? 1 : 0 }
    else { h.at = P0; h.look = 2.9 }
    h.beam = id === 'm4' || id === 'n2' ? [SITE[0], SITE[1] - .05, SITE[2] - .05, seg(t, .3, .6)] : id === 'm5' || id === 'n3' ? [SITE[0], SITE[1] - .05, SITE[2] - .05, 1 - seg(t, 0, .3)] : null
    // where the gauge is, and what it reads: nothing but the pressure on the bench ever moves its needle
    var G = SITE.concat(.34), up = 74, psi = 0, spin = 0, bed = [h.x + (Math.cos(h.face) > 0 ? -.55 : .55), h.y, .56], load = 0
    if (id === 'q9') { e = seg(t, .3, 1.3); G = arc(SITE, [bed[0], bed[1], 1.0], .8, e).concat(lerp(.34, .22, e) * (1 - seg(t, 1.25, 1.45))) }
    if (n === RECEIVE) { e = seg(g, 2.5, 2.95); G = [4.66, .2, lerp(1.1, DOCK[2], e), .34 * e]; spin = 360 * e }
    if (n === TEST) { e = seg(g, .3, 1.7); G = arc(DOCK, BENCH, .45, e).concat(lerp(.34, .44, e)); spin = -360 * e }
    if (n === REVIEW || n === BILL) G = BENCH.concat(.44)
    if (n === SHIP) { e = seg(g, .2, 1.5); G = arc(BENCH, [4.66, .2, 1.72], 1.3, e).concat(lerp(.44, .3, e)); if (b.i > 0) G[3] = .3 * (1 - (b.i > 3 ? 1 : seg(b.i === 3 ? t : 0, 0, .3))); if (b.i === 3) G[2] = lerp(1.72, 1.0, seg(t, 0, .35)) }
    if (n === DELIVER) { e = seg(g, 3.1, 3.9); G = arc([bed[0], bed[1], 1.1], SITE, .7, e).concat(.34 * seg(g, 3.05, 3.3)) }
    if (n === TEST && b.k === 'step') { var pv = list[at - 1], was5 = pv && pv.psi || 0; psi = lerp(was5, b.psi || 0, seg(t, .15, b.psi ? 1.25 : 1)); p.ref = lerp(pv && pv.ref || 0, b.ref || 0, seg(t, .1, b.ref ? 1.1 : 1)) } p.ref = p.ref || 0
    if (n < 0 || club) G[3] *= seg(built, .7, 1.4)
    s.gx = X + G[0]; s.gy = Y + G[1]; s.gz = G[2]; s.gs = G[3] < .02 ? 0 : G[3]; s.gtilt = lerp(up, s.tilt, .7); s.gturn = s.turn * .8 + spin; s.psi = psi; if (n >= TEST && n <= BILL) { s.gtilt = 82; s.gturn = 0 }
    // the room builds itself while the first words are read
    if (host >= 0) { var h0 = hail(b); host = b.k === 'over' && host < MS.host.gone ? enters(L.host, dt) : -1; if (h0 && !hail(b)) poseTo(b) } L.greet(b.k === 'end' && (calm || !L.club || !L.club.dj.ready) ? t - .6 : host); if (party(b) !== club) { club = !club; if (club) poseTo(b); if (club) el.dataset.theme = 'dark'; else delete el.dataset.theme; if (light()) world.theme(!club) }
    if (light() || world.el.style.opacity !== '1') world.el.style.opacity = b.k === 'end' && light() && L.club && L.club.dj.ready && !calm ? 1 - seg(t, DARK - .3, DARK - .03) + seg(t, DARK + .1, DARK + .5) : 1
    if (club) built = Math.max(0, 9 - (t - DARK) * 9); else if (!(host >= 0 && host < TIP)) built = Math.min(9, built + dt * (calm ? 99 : at === 0 && b.k === 'go' && !b.s ? 5 : 2.1)); L.clock = Math.max(.01, built); FL.forEach(function (f) { world.put(f[0], .34 * (f[2] ? seg(built, 6.4, 7.4) : seg(built, .2 + f[1] * .62, .8 + f[1] * .62)), .034) })
    // the request, the quote and the approval go between the two desks
    if (b.k === 'go' && n >= 1 && n <= 3 && g > .5 && g < 1.7) { e = seg(g, .5, 1.7); p.hex = [(n === 2 ? arc(FRONT, ASK, .7, e) : arc(ASK, FRONT, .7, e)).concat(1)] } p.ding = (n === 1 || n === 3) && b.k === 'go' && g > 1.65 ? g - 1.65 : null
    // the box: on the truck, onto the rollers, opened, and later packed and loaded again
    var K = .62; if (id === 'q9' || n === RECEIVE && g < 1.9 || n === DELIVER && g < 4) p.box = { x: bed[0], y: bed[1], z: bed[2], r: h.face, o: K * (id === 'q9' ? seg(t, 0, .3) : 1), open: id === 'q9' ? 1 - seg(t, 1.45, 1.75) : n === DELIVER ? seg(g, 2.8, 3.15) : 0 }
    else if (n === RECEIVE || n === TEST && g < 3) { e = n === RECEIVE ? seg(g, 1.9, 2.35) : 1; var a0 = arc(bed, [4.66, .2, .68], 1.1, e); p.box = { x: a0[0], y: a0[1], z: a0[2], o: lerp(K, 1, e), open: n === RECEIVE ? seg(g, 2.35, 2.7) : 1 } }
    else if (n >= TEST && n <= SHIP) { var pk = n === SHIP && b.i >= 3 ? (b.i > 3 ? 1 : seg(t, .35, .75)) : 0, ld = id === 'i13' ? seg(t, .4, 1.3) : 0, a3 = arc([4.66, .2, .68], bed, 1.1, ld); p.box = { x: a3[0], y: a3[1], z: a3[2], o: lerp(1, K, ld), open: 1 - pk } } p.door = 0
    // the papers
    var c = n < REVIEW ? [0, 0, 0, 0] : n > REVIEW || b.k !== 'step' ? (n > REVIEW ? [1, 1, 1, 1] : [1, 1, 0, 0]) : [1, 1, b.i >= 3 ? 1 : 0, b.i > 4 ? 1 : b.i === 4 ? seg(t, .3, .6) : 0]; L.cert(c[0], c[1], c[2], c[3]); if (n === REVIEW && b.i === 4) p.stamp = seg(t, 0, .3) * (1 - seg(t, .55, 1))
    if (n === REVIEW) p.cert = { x: 2.45, y: -1.95, z: 1.95, s: .95 * (b.k === 'go' ? seg(g, 1.2, 1.9) : 1) + .001, o: b.k === 'go' ? seg(g, 1.2, 1.7) : 1 }
    if (n === BILL) p.inv = { x: -.62, y: -3.35, z: 1.86, s: .85 * (b.i >= 4 ? 1 : 0) + .001, o: b.i >= 4 ? (b.i === 4 ? seg(t, 0, .4) : 1) : 0 }
    if (n >= END) { e = n > END ? 1 : seg(g, .5, 1.9); var a1 = arc([2.3, -1.9, 1.9], [-5.75, -4.95, 2.2], 1.6, e), a2 = arc([-.7, -3.3, 1.9], [-4.15, -4.95, 2.35], 1, e); p.cert = { x: a1[0], y: a1[1], z: a1[2], s: .72, o: n > END ? 0 : 1 }; p.inv = { x: a2[0], y: a2[1], z: a2[2], s: .72, o: n > END ? 0 : 1 } }
    if (L.club) { L.club.play(club ? t - DARK - .7 : -1); if (club) L.floorshow(s) } L.crowd({ on: b.who, turn: s.turn }); L.pose(p); world.s = s; world.labels = []; world.burst(X + 2.2, Y - 1.8, 1.2, n === REVIEW && b.i === 4 ? clamp((t - .35) / 1.2, 0, 1) : 0, .6); world.hand = turn3.q; world.flush(); if (!MS.demo.dry) world.draw(ms)
    // names over their heads, where there is room for them
    var tag = b.k === 'over' && wide ? seg(built, 7.4, 8.6) : 0; Object.keys(tags).forEach(function (id) { var c = MS.crew[id], e = tags[id]; if (e.o !== tag) { e.o = tag; e.style.opacity = tag; e.style.visibility = tag > .02 ? 'visible' : 'hidden' } if (tag > 0) { var q = world.where(X + c.x, Y + c.y, 2.32); e.style.transform = 'translate(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px) translate(-50%,-50%)' } })
  }
  var FL = []
  // ---- one frame
  var OP = {}; function fade(e, o) { if (e.o === o) return; e.o = o; e.style.opacity = o.toFixed(3); e.style.visibility = o > .01 ? 'visible' : 'hidden' }
  var ovr = $('.dm-over'), end = $('.dm-end')
  function tick(dt, ms) {
    clock += dt; var b = list[at], wait = b.k === 'step' && !shot(b).ok, nx = list[at + 1]
    if (!wait && (!paused || b.k === 'over' || t < (b.k === 'step' ? b.len - .8 : b.len ? b.len - .35 : 9))) t += dt
    if (!paused && b.len && t >= b.len && !(nx && nx.k === 'step' && !shot(nx).ok)) { finish2(b); b = list[at] }
    if (b.k === 'over' && !calm && !paused && auto && t > (late ? 13 + TIP : 13) && !Object.keys(seen).length) { play(); b = list[at] }
    var tgt = b.k === 'step' ? 1 : 0; open = calm ? tgt : clamp(open + (tgt ? 1 : -1) * dt / .55, 0, 1)
    fade(ovr, b.k === 'over' ? seg(host >= 0 ? host - TIP - 1.05 : t, .1, .6) : Math.max(0, (ovr.o || 0) - dt * 4)); fade(end, b.k === 'end' ? seg(t, .5, 1.1) : Math.max(0, (end.o || 0) - dt * 4)); fade(card, b.k === 'go' ? seg(t, .25, .6) * (calm ? 1 : 1 - seg(t, b.len - .3, b.len)) : 0); var o = seg(open, 0, 1); fade(work, o); if (o > 0) { scr.style.transform = o === 1 ? '' : 'translateY(' + ((1 - o) * 46).toFixed(1) + 'px) scale(' + lerp(.86, 1, o).toFixed(4) + ')' }
    if (b.k === 'step') screens(b)
    parts.childNodes.forEach(function (e, n) { var f = mode ? (b.s === n ? prog(b) : 0) : b.k === 'end' || b.s > n ? 1 : b.s === n ? prog(b) : 0; f = Math.round(f * 100) / 100; if (e.v !== f) { e.v = f; e.f.style.transform = 'scaleX(' + f + ')' } })
    if (world) room(ms, dt)
  }
  function prog(b) { return b.k === 'step' ? (b.i + Math.min(1, t / b.len)) / b.n : 0 }
  function finish2(b) { if (at === list.length - 1) { if (mode) over(); return } go(at + 1) }
  var auto = true, late = false, last = 0, on = true, vis = true
  function frame(ms) { if (!on) return; requestAnimationFrame(frame); var dt = Math.min(.08, (ms - last) / 1000); last = ms; if (!vis || MS.demo.manual || document.querySelector('dialog[open]')) return; spring(dt); tick(dt, ms) }
  document.addEventListener('visibilitychange', function () { var w = on; on = !document.hidden; if (on && !w) { last = performance.now(); requestAnimationFrame(frame) } })
  addEventListener('scroll', function () { vis = scrollY < el.offsetTop + el.offsetHeight * .92 }, { passive: true }); addEventListener('resize', measure)

  // ---- touch. On a screen: the ringed control goes on, anywhere else opens the screen full size, sideways goes on or back. In the room: turn the gauge, look round, tap a person.
  var P = null
  function onGauge(x, y) { if (!world || !world.g.visible) return false; var g = world.g.position, s = world.s, c = world.where(g.x, g.y, g.z), r = c.px * s.gs * 1.2; return r > 20 && Math.hypot(x - c.x, y - c.y) < Math.max(34, r) }
  function rotate(dx, dy) { var T = THREE, m = world.cam.matrixWorld.elements, q = turn3.a || (turn3.a = new T.Quaternion), u = turn3.u || (turn3.u = new T.Vector3); turn3.q = turn3.q || new T.Quaternion; turn3.q.premultiply(q.setFromAxisAngle(u.set(m[4], m[5], m[6]), dx * .0095)); turn3.q.premultiply(q.setFromAxisAngle(u.set(m[0], m[1], m[2]), dy * .0095)) }
  function spring(dt) { if (P || !world) return; var k = Math.exp(-dt * 1.6); if (clock > (turn3.t || 0) + 2) { looked = looked.map(function (v) { return Math.abs(v) < .02 ? 0 : v * k }); if (turn3.q) { turn3.q.slerp(turn3.i || (turn3.i = new THREE.Quaternion), 1 - Math.exp(-dt * 3)); if (Math.abs(turn3.q.w) > .99999) turn3.q = null } } }
  el.addEventListener('pointerdown', function (e) { if (e.button > 0 || e.target.closest('button,a')) return; var r = el.getBoundingClientRect(); P = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: e.timeStamp, scr: !!e.target.closest('.dm-work') && !!e.target.closest('.dm-scr'), g: onGauge(e.clientX - r.left, e.clientY - r.top) } })
  addEventListener('pointermove', function (e) { if (!P || e.pointerId !== P.id) return; var X0 = e.clientX - P.x0, Y0 = e.clientY - P.y0; if (!P.way && Math.hypot(X0, Y0) > 8) P.way = P.scr ? 'swipe' : P.g ? 'gauge' : 'look'; var dx = e.clientX - P.x, dy = e.clientY - P.y; P.x = e.clientX; P.y = e.clientY; if (P.way === 'gauge') rotate(dx, dy); if (P.way === 'look' && world) looked = [clamp(looked[0] - dx * .16, -48, 48), clamp(looked[1] - dy * .1, -24, 16)]; turn3.t = clock })
  function up(e) {
    if (!P || e.pointerId !== P.id) return; var p = P; P = null; if (e.type === 'pointercancel') return; var dx = e.clientX - p.x0; if (p.way === 'swipe') { if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1); return } if (p.way) return
    var b = list[at]; if (p.scr && b.k === 'step') { var r = scr.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, a = ring.at; if (a && x > a[0] - 12 && x < a[0] + a[2] + 12 && y > a[1] - 14 && y < a[1] + a[3] + 14) { go(at + 1 < list.length ? at + 1 : at); return } if (window.MSFX && MSFX.zoom) MSFX.zoom({ src: src(b), w: b.paper ? b.paper[0] : 1440, h: b.paper ? b.paper[1] : 900, alt: b.say, cap: b.say + (/[.]$/.test(b.say) ? '' : '.') + (b.dev ? ' Employee app, in development.' : '') + ' Sample data.' }); return }
    if (host >= 0 && host < TIP) { host = TIP; return } // a tap goes straight to the lab
    if (club) { world.lab.club.drop(); return }
    if (world && world.lab.tap(e.clientX, e.clientY)) { var h = world.lab.last; if (h.indexOf('person:') === 0 && (b.k === 'over' || b.k === 'end')) play(h.slice(7)); auto = false }
  }
  addEventListener('pointerup', up); addEventListener('pointercancel', up); el.addEventListener('dragstart', function (e) { e.preventDefault() })
  addEventListener('keydown', function (e) { if (scrollY > 40 || e.altKey || e.ctrlKey || e.metaKey || (e.target.closest && e.target.closest('input,textarea,select,dialog'))) return; if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'Escape' && !document.querySelector('dialog[open]')) over(); else if (e.key === ' ' && !(e.target.closest && e.target.closest('button,a'))) bp.click(); else return; e.preventDefault() })
  addEventListener('scroll', function () { auto = false }, { once: true, passive: true })

  // ---- start
  function start() {
    MS.base = here; MS.v = v; var canvas = document.createElement('canvas'); canvas.className = 'dm-world'; canvas.setAttribute('aria-hidden', 'true'); el.insertBefore(canvas, el.firstChild); MS.Lab.rows = [[60, 58, 60, 62], [150, 148, 151, 152], [240, 238, 241, 242], [300, 298, 301, 302]]
    Promise.all([document.fonts.load('58px ArchExpS', '0123'), document.fonts.load('600 48px Arch', 'psi')]).then(function () {
      try { world = new MS.World(canvas, { light: light() }) } catch (e) { world = null; root.classList.add('dmflat'); return begin() }
      MS.setStage(world); MS.world = world; X = MS.places.L[0]; Y = MS.places.L[1]; FL = world.lab.floor.slice(); var have = {}; FL.forEach(function (f) { have[f[0]] = 1 }); for (var i = 0; i < 10242; i++) { var x = world.flat[2 * i] - X, y = world.flat[2 * i + 1] - Y; if (!have[i] && (Math.hypot(x + 1.6, y + 3.7) < 2.0 || Math.hypot(x - 6.3, y + 1.7) < 1.7 || Math.hypot(x - 4.2, y + 4.3) < 2.1 || x > -2.9 && x < 3.6 && Math.abs(y - lerp(-6.65, -4.35, clamp((x + 2.4) / 6, 0, 1))) < 1.0)) FL.push([i, 0, 1]) }
      measure()
      // every part of the job is drawn once before anything shows, so nothing is being prepared while the camera moves
      var todo = ALL.filter(function (b) { return b.k !== 'step' || b.psi || b.id === 'g5' || b.id === 'h5' }), done = function () { list = ALL; at = 0; t = 0; was = null; built = 0; world.last = 0; begin(); canvas.style.opacity = 1 }, warm = function () { var b = todo.shift(); if (!b) return done(); at = ALL.indexOf(b); t = 1.5; built = 9; cam = box = boxA = null; enter(); room(performance.now(), 0); requestAnimationFrame(warm) }
      world.r.compileAsync(world.scene, world.cam).then(warm, warm)
    })
  }
  function begin() { measure(); boxA = null; box = null; cam = null; var h = location.hash.slice(1); if (world) { world.lab.host.load(); if (world.lab.club) setTimeout(world.lab.club.dj.load, 6000); if (!NAME[h]) { host = 0; late = true } } enter(); if (NAME[h]) play(h); ready = true; MS.demo.ready = true; requestAnimationFrame(function (ms) { last = ms; frame(ms) }) }
  new MutationObserver(function () { if (world) world.theme(light() && !club); shown.forEach(function (i) { i.remove() }); shown = []; near(4) }).observe(root, { attributes: true, attributeFilter: ['data-theme'] })
  MS.demo = { play: play, step: step, over: over, go: function (id, s) { for (var i = 0; i < ALL.length; i++) if (ALL[i].id === id) { list = ALL.slice(1); mode = null; was = ALL[i - 1]; at = i - 1; t = s || 0; enter(); open = 1; camT = 1; return } }, seek: function (n, s) { host = -1; if (world) world.lab.snap = 1; list = ALL; was = null; at = n; t = s || 0; enter(); camT = 1 }, tick: function (dt, ms) { spring(dt); tick(dt, ms) }, state: function () { var b = list[at]; return { at: at, n: list.length, k: b.k, id: b.id, s: b.s, i: b.i, t: t, mode: mode, paused: paused } }, pause: setPause, beats: ALL, cut: function (l) { list = l.map(function (x) { return Object.assign({}, ALL[x[0]], x[1]) }); mode = null; was = null; at = 0; t = 0; cam = box = boxA = null; view = null; built = 0; open = 0; setPause(false); enter() }, loaded: function () { return !list.slice(at, at + 3).some(function (b) { return b.k === 'step' && (!shot(b).ok || b.val && !shot(ALL[b.i0 + 1]).ok) }) }, built: function (v) { built = v }, host: function (v) { host = v; poseTo(list[at]); camT = 1 } }
  measure(); if (!gl) return begin()
  var files = ['vendor/three.min.js', 'scene/cells.js', 'scene/us.js', 'scene/scroll.js', 'scene/world.js', 'scene/lab.js', 'scene/cutout.js', 'scene/crew.js', 'scene/club.js', 'scene/stories.js']
  function load(i) { if (i === files.length) return start(); var s = document.createElement('script'); s.src = here + files[i] + v; s.onload = function () { load(i + 1) }; s.onerror = function () { root.classList.add('dmflat'); begin() }; document.head.appendChild(s) }
  if (document.readyState === 'complete') load(0); else addEventListener('load', function () { load(0) })
})()
