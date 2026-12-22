/* Plays the scenes in stories.js by itself, one step at a time. A page holds
 *   <div class="jr" data-journey="step"> with <section class="jpin" data-story="asset" data-from="3" data-to="20">
 * and in each section .beat elements with data-in and data-out in seconds of that scene, and data-hint for what a finger can do there.
 *
 * data-journey="step"  the first screen stays put: a swipe, the wheel or an arrow key moves one step, and the page scrolls on after the last one
 * data-journey="play"  the scene plays in the first screen and the page scrolls as any page does
 *
 * The scene runs on its own clock and never follows the finger, so a fast swipe cannot make it race. Everything the scenes need
 * is prepared before the first step ends. With reduced motion, no WebGL or no script, the page is an ordinary article with one
 * still picture a section. */
(function () {
  'use strict'
  var root = document.documentElement, jr = document.querySelector('[data-journey]'); if (!jr) return
  var here = document.currentScript.src.replace(/scene\/journey\.js.*$/, ''), $ = function (s, e) { return Array.prototype.slice.call((e || document).querySelectorAll(s)) }
  var gl = false; try { var c = document.createElement('canvas'); gl = !!(c.getContext('webgl2') || c.getContext('webgl')) } catch (e) {}
  if (!gl || matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData)) return
  root.classList.add('jlive')
  var list = ['vendor/three.min.js', 'scene/cells.js', 'scene/us.js', 'scene/scroll.js', 'scene/world.js', 'scene/lab.js', 'scene/stories.js'], v = (document.currentScript.src.match(/\?.*$/) || [''])[0]
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v }, seg = function (p, a, b) { var t = clamp((p - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }, lerp = function (a, b, t) { return a + (b - a) * t }
  var steps = jr.dataset.journey === 'step', beats = []
  var pins = $('.jpin', jr).map(function (el, i) {
    var ti = el.classList.contains('jprod') && el.querySelector('.jtitle'), p = { el: el, title: ti ? +ti.dataset.out : 0, story: el.dataset.story, from: +el.dataset.from, to: +el.dataset.to, copy: el.querySelector('.jcopy') }, bs = $('.beat', el)
    p.beats = bs.map(function (b, k) { var o = { e: b, pin: i, a: k ? +b.dataset.in : p.from, b: k < bs.length - 1 ? +b.dataset.out : p.to, first: !k, last: k === bs.length - 1, hint: b.dataset.hint, read: +b.dataset.read || clamp(1.3 + b.textContent.trim().split(/\s+/).length * .25, 2.8, 6.4) }; beats.push(o); return o }); return p
  })
  // ---- the clock. at = the step being shown, t = second of its scene, go = a move to another step that is under way
  var at = 0, t = pins[0].from, been = 0, go = null, next = 0, paused = false, wait = 0, now = 0, world = null, ready = false, on = true, seen = true, W = 0, H = 0, vh = 1, pinBox, hint, bar = {}
  function step(d) { // one step, and at most one more waiting
    if (go) { next = go.d === d ? d : 0; if (go.d !== d && go.q < .5) { go = null } else return true }
    var n = at + d; if (n < 0 || n >= beats.length) return false; move(n, d); return true
  }
  function move(n, d, slow) {
    var a = beats[at], b = beats[n]; letGo(true); wait = 0
    if (a.pin === b.pin) go = { n: n, d: d, t0: t, t1: b.a, q: 0, dur: clamp(Math.abs(b.a - t) / 3.4, .5, 1.05) }
    else go = { n: n, d: d, cross: true, q: 0, dur: slow ? 1.5 : 1.05 }
  }
  function jump(n) { if (n !== at || go) { go = null; next = 0; move(n, n < at ? -1 : 1) } }
  function clock(dt) {
    if (go) {
      go.q = Math.min(1, go.q + dt / go.dur); if (!go.cross) t = lerp(go.t0, go.t1, go.q * go.q * (3 - 2 * go.q))
      if (go.q === 1) { at = go.n; t = beats[at].a; been = 0; go = null; if (next) { var d = next; next = 0; step(d) } mark() } return
    }
    var b = beats[at], hold = paused || !ready || document.querySelector('dialog[open]') || touch.id != null || now < wait || (document.activeElement && document.activeElement !== document.body && jr.contains(document.activeElement) && document.activeElement.matches(':focus-visible'))
    been += dt; if (t < b.a) { t = Math.min(b.a, t + dt); been = 0; return }
    if (hold && !(at && t < b.b - .4 && !paused && ready)) return // a held scene still reaches its picture, then waits
    t = Math.min(b.b, t + dt * clamp((b.b - b.a) / b.read, .45, 1)); if (hold || t < b.b || been < b.read || at === beats.length - 1) return
    var n = beats[at + 1]; if (n.pin === b.pin) { at++; been = 0; mark() } else move(at + 1, 1, true)
  }
  // ---- words, hints and the bar
  function words() {
    pins.forEach(function (p, k) {
      var cur = beats[at].pin, to = go && go.cross ? beats[go.n].pin : -1, o = k === cur ? (to < 0 ? 1 : 1 - seg(go.q, 0, .32)) : k === to ? seg(go.q, .62, 1) : 0
      if (p.o !== o) { p.o = o; p.copy.style.opacity = o; p.copy.style.visibility = o > .01 ? 'visible' : 'hidden' }
      if (o > 0) { var ln = Math.round(line - p.top); if (p.ln !== ln) { p.ln = ln; p.copy.style.setProperty('--line', ln + 'px') } var s = k === cur ? t : beats[go.n].a; p.beats.forEach(function (b) { var q = (b.first ? 1 : seg(s, b.a - .1, b.a + .35)) * (b.last ? 1 : 1 - seg(s, b.b, b.b + .4)); if (k === to) q = b === beats[go.n] ? 1 : 0; else if (!go && b === beats[at] && s >= b.a) q = Math.max(q, seg(s, b.a - .1, b.a + .35)); if (b.q !== q) { b.q = q; b.e.style.opacity = q.toFixed(3); b.e.style.visibility = q > .01 ? 'visible' : 'hidden'; b.e.style.setProperty('--up', ((1 - q) * (s < (b.a + b.b) / 2 ? 18 : -18)).toFixed(1) + 'px') } }) }
    })
    if (logo0) { var q = beats[at].pin ? 0 : 1 - seg(t, 1.5, 3); if (go && go.cross) q *= 1 - go.q; if (q !== logo0.q) { logo0.q = q; logo0.style.opacity = q; logo0.style.visibility = q > .01 ? 'visible' : 'hidden' } }
    if (hint) { var b = beats[at], h = ready && !go && b.hint && !used[b.hint] && t > b.a + .5 ? b.hint : ''; if (hint.now !== h) { hint.now = h; if (h) { hint.textContent = h; hint.style.top = W < 900 ? (b.e.classList.contains('jtitle') ? H - b.e.offsetHeight + 18 : b.top - 46) + 'px' : '' } hint.classList.toggle('on', !!h) } }
    // how far along, as a line that fills inside each part
    if (bar.parts) { var g = steps ? pins : beats; g.forEach(function (p, k) { var f; if (steps) { var cp = beats[at].pin; f = k < cp ? 1 : k > cp ? 0 : clamp((t - p.from) / (p.to - p.from), 0, 1) } else f = k < at ? 1 : k > at ? 0 : clamp((t - p.a) / (p.b - p.a), 0, 1); f = Math.round(f * 200) / 200; if (p.f !== f) { p.f = f; bar.parts[k].firstChild.style.transform = 'scaleX(' + f + ')' } }) }
  }
  var used = {}, logo0 = $('.jlogo0', jr)[0]
  function mark() { var end = at === beats.length - 1; jr.classList.toggle('jfree', !steps || end); if (bar.parts) bar.parts.forEach(function (e, k) { var c = k === (steps ? beats[at].pin : at); if (c) e.setAttribute('aria-current', 'step'); else e.removeAttribute('aria-current') }) }
  function did(k) { used[k] = 1; wait = now + 2600 }
  function controls() {
    var icon = { pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 4.500 19 12 7 19.500Z" fill="currentColor"/>' }, svg = function (p) { return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>' }
    var b = document.createElement('div'); b.className = 'jbar'; b.innerHTML = '<button type="button" class="jpp" aria-label="Pause">' + svg(icon.pause) + '</button><div class="jparts" role="group" aria-label="Steps"></div>' + (steps ? '<a class="jskip" href="#products">Skip</a>' : '') + '<button type="button" class="jnext">Next step</button>'
    var parts = b.querySelector('.jparts'), names = { lab: 'The lab', asset: 'Asset by MetraSlate', metrologistics: 'Metrologistics by MetraSlate', omnical: 'OmniCal Suite by MetraSlate', metrasocial: 'MetraSocial by MetraSlate' }
    bar.parts = (steps ? pins : beats).map(function (p, k) { var e = document.createElement('button'); e.type = 'button'; e.setAttribute('aria-label', steps ? names[p.story] : 'Step ' + (k + 1) + ' of ' + beats.length); e.innerHTML = '<i></i>'; e.firstChild.style.transform = 'scaleX(0)'; var s = document.createElement('span'); s.appendChild(e.firstChild); e.appendChild(s); Object.defineProperty(e, 'firstChild', { get: function () { return s.firstChild } }); e.addEventListener('click', function () { jump(steps ? beats.indexOf(p.beats[0]) : k); e.blur() }); parts.appendChild(e); return e })
    bar.pp = b.querySelector('.jpp'); bar.pp.addEventListener('click', function () { paused = !paused; wait = 0; bar.pp.innerHTML = svg(paused ? icon.play : icon.pause); bar.pp.setAttribute('aria-label', paused ? 'Play' : 'Pause'); bar.pp.blur() }); b.querySelector('.jnext').addEventListener('click', function () { if (!step(1) && steps) leave() })
    var k = b.querySelector('.jskip'); if (k) k.addEventListener('click', function (e) { e.preventDefault(); leave() }); jr.appendChild(b)
    hint = document.createElement('div'); hint.className = 'jhint'; hint.setAttribute('aria-hidden', 'true'); jr.appendChild(hint)
  }
  function leave() { var e = document.getElementById('products') || jr.nextElementSibling; if (e) window.scrollTo({ top: jr.offsetHeight + jr.offsetTop - (W < 900 ? 64 : 72), behavior: 'smooth' }) }
  // ---- the part of the screen the subject sits in: above the words on a phone, beside them on a desktop
  function boxAt(i, t) {
    var nav = W < 900 ? 64 : 72, p = pins[i], half = line - 6
    if (p.title && W < 900) half -= (1 - seg(t, p.title - .4, p.title + .4)) * H * .16
    var b = W >= 900 ? [W * .45, nav, W * .55 - 60, H - nav - 24] : [0, nav, W, half - nav]
    if (p.el.classList.contains('jhero') && W < 900) { var top = H * .30, k = seg(t, 1.8, 3.4), h = [0, top, W, half + 14 - top]; b = h.map(function (v, n) { return lerp(v, b[n], k) }) }
    if (p.story === 'metrasocial') { k = seg(t, 20, 21.4); b = b.map(function (v, n) { return lerp(v, [0, nav, W, H - nav - 60][n], k) }) }
    return b
  }
  function logo(s, t) { // the cells land exactly where the real logo is on the page
    var im = $('.jmark img').filter(function (e) { return e.offsetParent })[0]; if (!im || t < 20) return; var o = jr.getBoundingClientRect(), r = im.getBoundingClientRect(), b = world.b, k = 2 * s.fit / Math.min(b[2], b[3]), done = seg(t, 21.9, 22.2)
    s.ms = r.width / 244 * k; s.mx = (r.left - o.left + r.width / 2 - b[0] - b[2] / 2) * k; s.my = -(r.top - o.top + r.height / 2 - b[1] - b[3] / 2) * k; $('.jmark img').forEach(function (e) { e.style.opacity = done })
  }
  function draw(ms) {
    var MS = window.MS, p = pins[beats[at].pin], q = go && go.cross ? beats[go.n] : null, n = q && pins[q.pin], e = q ? go.q : 0, b = boxAt(beats[at].pin, t)
    if (q) { var b2 = boxAt(q.pin, q.a), k = seg(e, 0, 1); b = b.map(function (v, i) { return lerp(v, b2[i], k) }) } world.box(b[0], b[1], b[2], b[3])
    MS.moment(world, ms, p.story, t, n && n.story, n && q.a, e, pinBox, function (s) { if (p.story === 'lab' && W < 900 && s.fit > 4 && s.map === 0) s.fit *= 1.1; touched(s); if (p.story === 'metrasocial') logo(s, t) })
  }
  var last = 0
  function frame(ms) {
    if (!on) return; requestAnimationFrame(frame); var dt = Math.min(80, ms - last) / 1000; last = ms; now = ms; if (!seen) return
    if (world) spring(dt); clock(dt); line += (beats[go ? go.n : at].top - line) * (1 - Math.exp(-dt * 6)); words(); if (world) { draw(ms); if (!ready) prepare(ms) }
  }
  // ---- everything a scene will need is made, compiled and sent to the graphics chip before that scene is reached
  var todo = null, compiled = false
  function prepare(ms) {
    if (!compiled) return
    if (!todo) { todo = []; pins.forEach(function (p) { for (var s = p.from; s <= p.to; s += .8) todo.push([p.story, s]) }) }
    var MS = window.MS, w = world, b = w.b, from = performance.now()
    while (todo.length && performance.now() - from < 14) { var x = todo.shift(); MS.moment(w, ms, x[0], x[1], null, 0, 0, null, null) }
    w.b = b; draw(ms); if (!todo.length) { ready = true; been = 0; jr.classList.add('jready') }
  }
  function start() {
    var MS = window.MS, canvas = document.createElement('canvas'); MS.base = here; canvas.className = 'jworld'; canvas.setAttribute('aria-hidden', 'true'); jr.insertBefore(canvas, jr.firstChild); pinBox = document.createElement('div'); pinBox.className = 'jpins'; pinBox.setAttribute('aria-hidden', 'true'); jr.appendChild(pinBox)
    Object.keys(MS.screens).forEach(function (k) { [MS.screens[k], MS.screens[k].m].filter(Boolean).forEach(function (s) { s.dark = here + s.dark; s.light = here + s.light }) })
    var light = function () { return root.dataset.theme === 'light' }
    Promise.all([document.fonts.load('58px ArchExpS', '0123'), document.fonts.load('600 48px Arch', 'psi')]).then(function () {
      try { world = new MS.World(canvas, { light: light() }) } catch (e) { world = null; root.classList.remove('jlive'); return }
      MS.setStage(world); measure(); MS.world = world; controls(); mark(); var h = location.hash.slice(1); pins.forEach(function (p) { if (p.el.id === h) { at = beats.indexOf(p.beats[0]); t = p.from; mark() } })
      new MutationObserver(function () { world.theme(light()) }).observe(root, { attributes: true, attributeFilter: ['data-theme'] })
      // the screens each scene shows
      world.box(0, 64, W >= 900 ? W * .55 : W, H * .5); pins.forEach(function (p) { ({ asset: ['equip'], standard: ['readings'], omnical: ['budget'] }[p.story] || []).forEach(function (id) { world.panel(id, { o: 0 }) }) })
      draw(performance.now()); canvas.style.opacity = 1; world.r.compileAsync(world.scene, world.cam).then(function () { compiled = true }, function () { compiled = true })
      MS.player = { step: step, jump: jump, seek: function (story, s, still) { pins.forEach(function (p, i) { if (p.story === story) p.beats.forEach(function (b) { if (s >= b.a - .01) at = beats.indexOf(b) }) }); go = null; next = 0; t = s; been = 0; paused = !!still; mark() }, state: function () { return { at: at, n: beats.length, t: t, go: !!go, ready: ready, story: pins[beats[at].pin].story } } }
    })
  }
  function load(i) { if (i === list.length) return start(); var s = document.createElement('script'); s.src = here + list[i] + v; s.onload = function () { load(i + 1) }; document.head.appendChild(s) }
  function measure() { vh = jr.offsetHeight; if (world) { world.size(); W = world.W; H = world.H } else { W = jr.offsetWidth; H = vh } fit(); see() }
  function fit() { // the words get the room they need and the scene gets the rest
    pins.forEach(function (p) {
      p.beats.forEach(function (b) { var c = b.e.classList, own = c.contains('jtitle') || c.contains('full'); b.top = W >= 900 ? H : Math.round(clamp(H - 64 - (own ? 0 : b.e.offsetHeight), H * .42, H * (own ? .63 : .66))) })
      p.top = Math.min.apply(null, p.beats.map(function (b) { return b.top })); p.copy.style.top = W < 900 ? p.top + 'px' : ''; p.beats.forEach(function (b) { b.e.style.top = W < 900 && b.e.matches('.beat[data-in]:not(.full),.beat[data-out]:not(.jtitle)') ? b.top - p.top + 'px' : '' })
    }); line = beats[at].top
  }
  var line = 0 // where the scene ends and the words begin, now
  function see() { seen = scrollY < jr.offsetTop + vh * .94 }
  addEventListener('scroll', see, { passive: true }); addEventListener('resize', measure); addEventListener('load', measure)
  document.addEventListener('visibilitychange', function () { var was = on; on = !document.hidden; if (on && !was) { last = performance.now(); requestAnimationFrame(frame) } })

  // ---- touch. Up and down is the next or the last step. On the gauge it turns the gauge; sideways looks round the scene.
  var touch = { id: null }, turn = null, spinQ = null, vel = [0, 0], look = [0, 0], lookV = [0, 0], globe = 0, globeV = 0, psi = 0, back = 0
  function locked() { return steps && scrollY < 4 && !(at === beats.length - 1 && !go) }
  function kind() { // what this scene lets a finger do
    var s = world.s, n = pins[beats[at].pin].story; if (n === 'omnical' && s.fit < .2) return 'needle'; if (n === 'metrasocial' && s.curl > .6 && s.mark < .1) return 'globe'; return s.map > .5 ? 'map' : 'look'
  }
  function onGauge(x, y) { var g = world.g, s = world.s; if (!g.visible || s.gs < .05 || s.map > .5 || s.fit < .2) return false; var c = world.where(g.position.x, g.position.y, g.position.z), r = c.px * s.gs * 1.2; return r > 26 && Math.hypot(x - c.x, y - c.y) < Math.max(40, r) }
  function rotate(dx, dy) { // about the camera's own upright and sideways lines, so the gauge follows the finger whichever way it is leaning
    var T = window.THREE, m = world.cam.matrixWorld.elements; spinQ = spinQ || new T.Quaternion; turn = turn || [new T.Quaternion, new T.Vector3]; turn[0].setFromAxisAngle(turn[1].set(m[4], m[5], m[6]), dx * .0095); spinQ.premultiply(turn[0]); turn[0].setFromAxisAngle(turn[1].set(m[0], m[1], m[2]), dy * .0095); spinQ.premultiply(turn[0])
  }
  function touched(s) { world.hand = spinQ; if (look[0] || look[1]) { s.turn += look[0]; s.tilt = clamp(s.tilt + look[1], 0, 86) } s.spin += globe; world.user = { psi: psi }; if (psi) { s.psi = clamp(s.psi + psi, 143, 157); s.fit *= 1 + .5 * Math.min(1, Math.abs(psi) / 1.5) } }
  function letGo(fast) { back = fast ? 9 : back; if (fast) { vel = [0, 0]; lookV = [0, 0] } if (fast && world && world.pick) world.pick = null }
  function spring(dt) { // after a while everything goes back to where the scene has it
    var held = touch.id != null; if (!held && now > wait - 900 && back < 3) back = 3; if (held) back = 0
    if (!held && spinQ) { if (Math.abs(vel[0]) + Math.abs(vel[1]) > 4) { rotate(vel[0] * dt, vel[1] * dt); vel = vel.map(function (v) { return v * Math.exp(-dt * 1.9) }) } if (back) { spinQ.slerp(turn[2] || (turn[2] = new window.THREE.Quaternion), 1 - Math.exp(-dt * back)); if (Math.abs(spinQ.w) > .99999) { spinQ = null; vel = [0, 0] } } }
    if (!held) { var k = Math.exp(-dt * back); look = look.map(function (v, i) { v = v * k + lookV[i] * dt; return Math.abs(v) < .02 ? 0 : v }); lookV = lookV.map(function (v) { return v * Math.exp(-dt * 4) }); psi *= k; if (Math.abs(psi) < .004) psi = 0; globe += globeV * dt; globeV *= Math.exp(-dt * 1.6); if (go && go.cross) globe *= Math.exp(-dt * 6) }
  }
  jr.addEventListener('pointerdown', function (e) {
    if (!world || touch.id != null || e.button > 0 || e.target.closest('.jbar')) return; var r = jr.getBoundingClientRect()
    touch = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: e.timeStamp, t: e.timeStamp, mouse: e.pointerType === 'mouse', way: null, on: e.target.closest('a,button') ? 'link' : onGauge(e.clientX - r.left, e.clientY - r.top) ? 'gauge' : null }
    if (touch.on === 'gauge') vel = [0, 0]; globeV = 0; lookV = [0, 0]
  })
  addEventListener('pointermove', function (e) {
    if (e.pointerId !== touch.id) { if (world && e.pointerType === 'mouse' && jr.contains(e.target)) { var r = jr.getBoundingClientRect(); jr.classList.toggle('jgrab', onGauge(e.clientX - r.left, e.clientY - r.top)) } return }
    var dx = e.clientX - touch.x, dy = e.clientY - touch.y, X = e.clientX - touch.x0, Y = e.clientY - touch.y0, dt = Math.max(1, e.timeStamp - touch.t) / 1000
    if (!touch.way) { if (Math.hypot(X, Y) < 7) return; touch.way = touch.on === 'gauge' ? 'gauge' : Math.abs(Y) > Math.abs(X) && !touch.mouse ? 'swipe' : kind(); if (touch.way !== 'swipe') { did({ gauge: 'Turn the gauge', needle: 'Move the needle', globe: 'Spin the globe' }[touch.way] || 'Look around'); wait = 1e15 } if (jr.setPointerCapture) try { jr.setPointerCapture(e.pointerId) } catch (x) {} }
    touch.x = e.clientX; touch.y = e.clientY; touch.t = e.timeStamp
    if (touch.way === 'gauge') { rotate(dx, dy); vel = [lerp(vel[0], dx / dt, .4), lerp(vel[1], dy / dt, .4)] }
    else if (touch.way === 'swipe') { if (locked()) jr.style.setProperty('--pull', (Math.sign(Y) * 46 * (1 - Math.exp(-Math.abs(Y) / 130))).toFixed(1) + 'px') }
    else if (touch.way === 'globe') { globe += dx * .0052; globeV = lerp(globeV, dx * .0052 / dt, .4) }
    else if (touch.way === 'needle') { var s = world.s; psi = clamp(psi + dx / world.pxu / (.885 * s.gs) / Math.PI * 180 / .9, -4.6, 3.4) }
    else { var big = touch.way === 'map'; look[0] = clamp(look[0] - dx * (big ? .12 : .16), -48, 48); look[1] = clamp(look[1] - dy * .1, -26, 16); lookV = [-dx * .16 / dt * .3, 0] }
  })
  function up(e) {
    if (e.pointerId !== touch.id) return; var X = e.clientX - touch.x0, Y = e.clientY - touch.y0, ms = e.timeStamp - touch.t0, w = touch.way, was = touch; touch = { id: null }; jr.style.setProperty('--pull', '0px')
    if (e.type === 'pointercancel') { if (w && w !== 'swipe') wait = now + 1200; return }
    var flick = !was.mouse && ms < 280 && Math.abs(Y) > 44 && Math.abs(Y) > 1.7 * Math.abs(X)
    if (w === 'swipe' || (w === 'gauge' && flick)) { wait = 0; if (w === 'gauge') letGo(true); if (locked() && (Math.abs(Y) > 34 || flick)) step(Y < 0 ? 1 : -1); return }
    if (w) { wait = now + (w === 'gauge' ? 3400 : 2600); return }
    if (was.on === 'link' || !ready) return; tap(e.clientX, e.clientY)
  }
  addEventListener('pointerup', up); addEventListener('pointercancel', up); jr.addEventListener('dragstart', function (e) { e.preventDefault() })
  function tap(cx, cy) {
    var r = jr.getBoundingClientRect(), x = cx - r.left, y = cy - r.top, MS = window.MS
    if (MS.touch && MS.touch(world, pins[beats[at].pin].story, t, x, y)) { did(beats[at].hint || ''); wait = now + 5200; return }
    if (world.lab && world.lab.tap(cx, cy)) { did('Tap things in the lab'); return }
    Object.keys(world.panels).forEach(function (k) { var p = world.panels[k], d = p.userData; if (!p.visible || d.v.o < .6) return; var b = world.b; if (Math.abs(x - b[0] - b[2] / 2) < d.px[0] / 2 && Math.abs(y - b[1] - b[3] / 2) < d.px[1] / 2) { var s = MS.screens[k.replace('-m', '')]; if (window.MSFX && MSFX.zoom) { wait = now + 4000; MSFX.zoom({ src: root.dataset.theme === 'light' ? s.light : s.dark, w: s.w, h: s.h, alt: s.alt, cap: s.alt + '. Demo data.' }) } } })
  }
  // pulling down at the last step goes back one, though the page can scroll from there
  var ty = null; jr.addEventListener('touchstart', function (e) { ty = steps && at === beats.length - 1 && scrollY < 4 && e.touches.length === 1 ? e.touches[0].clientY : null }, { passive: true })
  jr.addEventListener('touchmove', function (e) { if (ty != null && e.cancelable && (ty === 'back' || e.touches[0].clientY - ty > 5)) { e.preventDefault(); ty = 'back' } }, { passive: false }); jr.addEventListener('touchend', function () { if (ty === 'back') step(-1); ty = null })
  // a wheel or trackpad: one step for each push, however long the coasting after it
  var wh = { t: 0, d: 0, go: 0 }
  jr.addEventListener('wheel', function (e) {
    if (e.ctrlKey || !steps || scrollY > 4) return; var end = at === beats.length - 1 && !go, down = e.deltaY > 0; if (end && down && performance.now() - wh.go > 700) return
    e.preventDefault(); var a = Math.abs(e.deltaY), n = performance.now(), fresh = n - wh.t > 170 || (a > wh.d * 1.6 && a > 24); wh.t = n; wh.d = lerp(wh.d, a, .5); if (a > 5 && fresh && n - wh.go > 620) { wh.go = n; wh.d = a; step(down ? 1 : -1) }
  }, { passive: false })
  addEventListener('keydown', function (e) {
    if (!steps || scrollY > 4 || e.altKey || e.ctrlKey || e.metaKey || (e.target.closest && e.target.closest('input,textarea,select,button,a,dialog,[contenteditable]') && e.key === ' ') || (e.target.closest && e.target.closest('input,textarea,select,dialog'))) return
    var d = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ' ': 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key]; if (!d || (d > 0 && at === beats.length - 1 && !go)) return; e.preventDefault(); if (!e.repeat) step(e.shiftKey && e.key === ' ' ? -1 : d)
  })
  measure(); mark(); words(); requestAnimationFrame(function (ms) { last = ms; frame(ms) })
  if (document.readyState === 'complete') load(0); else addEventListener('load', function () { setTimeout(load, 60, 0) })
})()
