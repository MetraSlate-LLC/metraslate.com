/* MetraSlate scroll engine. One loop drives everything on the page; each section gets its own progress.
 *
 *   MS.scroll.add(sectionElement, function (p, s) { ... })
 *     p    0 when the section's pinned stage locks to the top, 1 when it lets go
 *     s.t  the same thing in screen heights: below 0 while arriving, above s.len while leaving
 *     s.on true while any of the section is on screen
 *
 * A pinned section is <section class="pin" style="--len:3"><div class="stage">…</div></section>:
 * it holds the stage still for --len screen heights. Without the class "live" on <html>
 * (no JavaScript, or reduced motion) nothing pins and the page reads as an ordinary article. */
(function () {
  'use strict'
  var MS = window.MS = window.MS || {}
  MS.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v }
  MS.lerp = function (a, b, t) { return a + (b - a) * t }
  /* 0..1 as p crosses a..b, eased at both ends */
  MS.seg = function (p, a, b) { var t = MS.clamp((p - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
  /* the same, straight */
  MS.lin = function (p, a, b) { return MS.clamp((p - a) / (b - a), 0, 1) }
  MS.still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)

  var items = [], frames = [], vh = 0, vw = 0, y = 0, running = false, force = true
  function measure() {
    vh = document.documentElement.clientHeight; vw = document.documentElement.clientWidth
    var top = window.scrollY
    items.forEach(function (it) { var r = it.el.getBoundingClientRect(); it.top = r.top + top; it.h = r.height })
    MS.vh = vh; MS.vw = vw; force = true
  }
  function tick(now) {
    var target = window.scrollY, d = target - y, moving = Math.abs(d) > .3
    // a mouse wheel moves in jumps, so glide between them; a finger is already smooth, so follow it exactly
    y = moving && fine && Math.abs(d) < vh * 2 ? y + d * .22 : target
    if (moving || force) {
      force = false
      items.forEach(function (it) {
        var t = (y - it.top) / vh, len = Math.max(.0001, it.h / vh - 1), on = t > -1.05 && t < len + 1.05
        if (on || it.was) it.fn(MS.clamp(t / len, 0, 1), { t: t, len: len, on: on })
        it.was = on
      })
    }
    for (var i = 0; i < frames.length; i++) frames[i](now, moving)
    if (running) requestAnimationFrame(tick)
  }
  var fine = window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches
  MS.scroll = {
    add: function (el, fn) { if (el) items.push({ el: el, fn: fn, was: true }); return this },
    frame: function (fn) { frames.push(fn); return this },
    measure: measure,
    y: function () { return y },
    refresh: function () { force = true },
    start: function () {
      measure(); y = window.scrollY
      window.addEventListener('resize', measure); window.addEventListener('load', measure)
      if (window.ResizeObserver) new ResizeObserver(measure).observe(document.body)
      document.addEventListener('visibilitychange', function () { var on = !document.hidden; if (on && !running) { running = true; requestAnimationFrame(tick) } else running = on })
      running = true; requestAnimationFrame(tick)
    }
  }
})()
