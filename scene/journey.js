/* Plays the scenes in stories.js with the scroll. A page holds
 *   <div class="jr" data-journey> with <section class="jpin" data-story="asset" data-from="3" data-to="20" style="--len:3">
 * and in each section .beat elements with data-in and data-out in seconds of that scene.
 * The 3D files load after the page is readable. With reduced motion, no WebGL or no script, the page is an ordinary
 * article with one still picture a section. */
(function () {
  'use strict'
  var root = document.documentElement, jr = document.querySelector('[data-journey]'); if (!jr) return
  var here = document.currentScript.src.replace(/scene\/journey\.js.*$/, ''), $ = function (s, e) { return Array.prototype.slice.call((e || document).querySelectorAll(s)) }
  var gl = false; try { var c = document.createElement('canvas'); gl = !!(c.getContext('webgl2') || c.getContext('webgl')) } catch (e) {}
  if (!gl || matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData)) return
  root.classList.add('jlive')
  var list = ['vendor/three.min.js', 'scene/cells.js', 'scene/us.js', 'scene/scroll.js', 'scene/world.js', 'scene/lab.js', 'scene/stories.js'], v = (document.currentScript.src.match(/\?.*$/) || [''])[0]
  // the words follow the scroll from the first moment; the picture joins when it has loaded
  var pins = $('.jpin', jr).map(function (el) { var ti = el.classList.contains('jprod') && el.querySelector('.jtitle'); return { el: el, title: ti ? +ti.dataset.out : 0, story: el.dataset.story, from: +el.dataset.from, to: +el.dataset.to, copy: el.querySelector('.jcopy'), beats: $('.beat', el).map(function (b) { return { e: b, a: b.dataset.in == null ? -9 : +b.dataset.in, b: b.dataset.out == null ? 99 : +b.dataset.out } }) } })
  var vh = 1, clamp = function (v, a, b) { return v < a ? a : v > b ? b : v }, seg = function (p, a, b) { var t = clamp((p - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
  function measure() { vh = root.clientHeight; pins.forEach(function (p) { var r = p.el.getBoundingClientRect(); p.top = r.top + scrollY; p.len = r.height / vh - 1 }); var r = jr.getBoundingClientRect(); jr.end = r.bottom + scrollY }
  // where the scroll is: section i, its second t, and how far (e) into the move to the next section
  var goal = 0, pos = 0, last = 0, world = null, W = 0, H = 0, pinBox, rail = $('.jrail a'), mark0 = $('.jlogo0', jr)[0], on = true
  function place() { var y = scrollY, g = 0; for (var i = 0; i < pins.length; i++) { var p = pins[i], t = (y - p.top) / vh; if (t < 0) { if (!i) g = 0; break } g = i + (t <= p.len ? .8 * t / p.len : .8 + .2 * clamp(t - p.len, 0, 1)) } goal = g }
  function words() {
    var i = Math.min(pins.length - 1, Math.floor(pos)), f = pos - i
    pins.forEach(function (p, k) {
      var o = k === i ? 1 - seg(f, .815, .875) : k === i + 1 ? seg(f, .93, .99) : 0; if (k === i && k === pins.length - 1) o = 1
      if (p.o !== o) { p.o = o; p.copy.style.opacity = o; p.copy.style.visibility = o > .01 ? 'visible' : 'hidden' }
      if (o > 0) { var t = k === i ? p.from + Math.min(1, f / .8) * (p.to - p.from) : p.from; p.beats.forEach(function (b) { var q = (b.a <= p.from ? 1 : seg(t, b.a, b.a + .45)) * (b.b >= p.to ? 1 : 1 - seg(t, b.b - .45, b.b)); if (b.q !== q) { b.q = q; b.e.style.opacity = q.toFixed(3); b.e.style.visibility = q > .01 ? 'visible' : 'hidden'; b.e.style.setProperty('--up', ((1 - q) * (t < (b.a + b.b) / 2 ? 18 : -18)).toFixed(1) + 'px') } }) }
    })
    if (mark0) { var q = pins[0].story === 'lab' ? 1 - seg(i ? 99 : pins[0].from + Math.min(1, f / .8) * (pins[0].to - pins[0].from), 1.5, 3) : i ? 0 : 1 - seg(f, .8, .9); if (q !== mark0.q) { mark0.q = q; mark0.style.opacity = q; mark0.style.visibility = q > .01 ? 'visible' : 'hidden' } }
    rail.forEach(function (a) { a.classList.toggle('on', a.dataset.at === pins[f > .9 && pins[i + 1] ? i + 1 : i].story) })
  }
  function box(i, t, e) { // the subject sits above the words on a phone and beside them on a desktop
    var MS = window.MS, L = MS.lerp, nav = W < 900 ? 64 : 72, half = H * (H < 720 ? .50 : H < 780 ? .55 : H < 800 ? .59 : .63), side = W >= 900 ? [W * .45, nav, W * .55 - 60, H - nav - 24] : [0, nav, W, half - nav], b = side
    if (pins[i].title && W < 900) half -= (1 - seg(t, pins[i].title - .4, pins[i].title + .4)) * H * .16; if (pins[i].title && W < 900) b[3] = side[3] = half - nav; if (pins[i].story === 'lab') e = Math.max(e, seg(t, 1.8, 3.4)); if (pins[i].el.classList.contains('jhero') && W < 900) { var top = H * .30, h = [0, top, W, half + 14 - top]; b = h.map(function (v, k) { return L(v, side[k], e) }) }
    if (pins[i].story === 'metrasocial') { var k = seg(t, 20, 21.4); b = b.map(function (v, n) { return L(v, [0, nav, W, H - nav - 24][n], k) }) }
    world.box(b[0], b[1], b[2], b[3])
  }
  function logo(t) { return function (s) { // the cells land exactly where the real logo is on the page
    var im = $('.jmark img').filter(function (e) { return e.offsetParent })[0]; if (!im || t < 20) return; var r = im.getBoundingClientRect(), b = world.b, k = 2 * s.fit / Math.min(b[2], b[3]), done = seg(t, 21.9, 22.2)
    s.ms = r.width / 244 * k; s.mx = (r.left + r.width / 2 - b[0] - b[2] / 2) * k; s.my = -(r.top + r.height / 2 - b[1] - b[3] / 2) * k; $('.jmark img').forEach(function (e) { e.style.opacity = done })
  } }
  function frame(now) {
    if (!on) return; requestAnimationFrame(frame)
    var dt = Math.min(80, now - last); last = now; pos += (goal - pos) * (1 - Math.exp(-dt / 85)); if (Math.abs(goal - pos) < 1e-4) pos = goal
    words(); if (!world) return
    var past = scrollY > jr.end - vh * .02, o = 1 - seg(scrollY, jr.end - vh * .9, jr.end - vh * .15), el = world.el; var ob = (o * seg(now, world.t0, world.t0 + 700)).toFixed(3); if (el.o !== ob) { el.o = ob; el.style.opacity = ob; pinBox.style.opacity = o }
    if (past) return
    var i = Math.min(pins.length - 1, Math.floor(pos)), f = pos - i, p = pins[i], n = pins[i + 1], t = p.from + Math.min(1, f / .8) * (p.to - p.from), e = n ? seg(f, .8, 1) : 0
    box(i, t, e); MS.moment(world, now, p.story, t, n && n.story, n && n.from, e, pinBox, p.story === 'metrasocial' ? logo(t) : p.story === 'lab' && W < 900 ? function (s) { if (s.fit > 4 && s.map === 0) s.fit *= 1.1 } : null)
  }
  function start() {
    var MS = window.MS, canvas = document.createElement('canvas'); MS.base = here; canvas.className = 'jworld'; canvas.setAttribute('aria-hidden', 'true'); jr.insertBefore(canvas, jr.firstChild); pinBox = document.createElement('div'); pinBox.className = 'jpins'; pinBox.setAttribute('aria-hidden', 'true'); jr.appendChild(pinBox)
    Object.keys(MS.screens).forEach(function (k) { [MS.screens[k], MS.screens[k].m].filter(Boolean).forEach(function (s) { s.dark = here + s.dark; s.light = here + s.light }) })
    var light = function () { return root.dataset.theme === 'light' }
    Promise.all([document.fonts.load('58px ArchExpS', '0123'), document.fonts.load('600 48px Arch', 'psi')]).then(function () {
      try { world = new MS.World(canvas, { light: light() }) } catch (e) { return }
      MS.setStage(world); W = world.W; H = world.H; world.t0 = performance.now(); MS.world = world; root.classList.add('jworldon')
      addEventListener('resize', function () { W = world.W; H = world.H }); new MutationObserver(function () { world.theme(light()) }).observe(root, { attributes: true, attributeFilter: ['data-theme'] })
      pins.forEach(function (p) { var need = { asset: 'equip', lab: 'portal', standard: 'readings', omnical: 'budget' }[p.story]; if (need) world.box(0, 64, W >= 900 ? W * .55 : W, H * .5), world.panel(need, { o: 0 }) })
    })
  }
  function load(i) { if (i === list.length) return start(); var s = document.createElement('script'); s.src = here + list[i] + v; s.onload = function () { load(i + 1) }; document.head.appendChild(s) }
  measure(); place(); pos = goal; addEventListener('scroll', place, { passive: true }); addEventListener('resize', function () { measure(); place() }); addEventListener('load', measure); if (window.ResizeObserver) new ResizeObserver(function () { measure(); place() }).observe(document.body)
  document.addEventListener('visibilitychange', function () { var was = on; on = !document.hidden; if (on && !was) { last = performance.now(); requestAnimationFrame(frame) } }); requestAnimationFrame(frame)
  if (document.readyState === 'complete') load(0); else addEventListener('load', function () { setTimeout(load, 60, 0) })
  // tapping the screen that is standing in the scene opens it full size
  jr.addEventListener('click', function (ev) { if (!world || ev.target.closest('a,button')) return; if (world.lab && world.lab.tap(ev.clientX, ev.clientY)) return; Object.keys(world.panels).forEach(function (k) { var p = world.panels[k], d = p.userData; if (!p.visible || d.v.o < .6) return; var b = world.b, cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2; if (Math.abs(ev.clientX - cx) < d.px[0] / 2 && Math.abs(ev.clientY - cy) < d.px[1] / 2) { var id = k.replace('-m', ''), s = window.MS.screens[id]; if (window.MSFX && MSFX.zoom) MSFX.zoom({ src: root.dataset.theme === 'light' ? s.light : s.dark, w: s.w, h: s.h, alt: s.alt, cap: s.alt + '. Demo data.' }) } }) })
})()
