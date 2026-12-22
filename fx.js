// MetraSlate site effects: the living honeycomb, the portal into the demo form,
// the scroll-driven screen story and zoomable screenshots.
(function () {
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches

  /* ---------- Full-size viewer: every screen opens here; pinch, drag, double-tap or scroll to zoom inside it, never the page ---------- */
  var ZOOM = (function () {
    if (!window.HTMLDialogElement) return null
    var coarse = matchMedia('(pointer:coarse)').matches
    var dlg = document.createElement('dialog'); dlg.className = 'zoom lb'
    dlg.innerHTML = '<button class="portal-close" type="button" aria-label="Close the full-size screen"><span aria-hidden="true">×</span></button>' +
      '<div class="lb-view" role="img"><div class="lb-stage"></div></div><p class="zoom-cap"></p><p class="lb-hint">' + (coarse ? 'Pinch or double-tap to zoom' : 'Scroll or double-click to zoom') + '</p>'
    document.body.appendChild(dlg)
    var view = dlg.querySelector('.lb-view'), stage = dlg.querySelector('.lb-stage'), cap = dlg.querySelector('.zoom-cap')
    var W = 1600, H = 900, fit = 1, z = 1, tx = 0, ty = 0, from = null, pts = {}, g = null, lastTap = 0, tapT = 0, MAX = 6
    function n() { return Object.keys(pts).length }
    function list() { return Object.keys(pts).map(function (k) { return pts[k] }) }
    function clamp() {
      z = Math.max(1, Math.min(MAX, z))
      var mx = Math.max(0, (W * fit * z - view.clientWidth) / 2), my = Math.max(0, (H * fit * z - view.clientHeight) / 2)
      tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty))
    }
    function apply() {
      stage.style.transform = 'translate(-50%,-50%) translate(' + tx + 'px,' + ty + 'px) scale(' + (fit * z) + ')'
      dlg.classList.toggle('zoomed', z > 1.01)
    }
    function layout() { fit = Math.min(view.clientWidth / W, view.clientHeight / H) || 1; clamp(); apply() }
    function zoomAt(z2, cx, cy) {
      z2 = Math.max(1, Math.min(MAX, z2))
      var r = view.getBoundingClientRect(), px = cx - (r.left + r.width / 2), py = cy - (r.top + r.height / 2), k = z2 / z
      tx = px - (px - tx) * k; ty = py - (py - ty) * k; z = z2; clamp(); apply()
    }
    function reset() { z = 1; tx = 0; ty = 0; apply() }
    function onImage(x, y) { var r = stage.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom }
    function begin() {
      var a = list()
      if (a.length >= 2) g = { pinch: true, d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1, mx: (a[0].x + a[1].x) / 2, my: (a[0].y + a[1].y) / 2, z: z, tx: tx, ty: ty, moved: true }
      else if (a.length === 1) g = { x: a[0].x, y: a[0].y, tx: tx, ty: ty, moved: g ? g.moved : false }
    }
    view.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return
      try { view.setPointerCapture(e.pointerId) } catch (x) {}
      if (!n()) g = null
      pts[e.pointerId] = { x: e.clientX, y: e.clientY }; begin()
    })
    view.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId] || !g) return
      pts[e.pointerId] = { x: e.clientX, y: e.clientY }
      var a = list()
      if (g.pinch && a.length >= 2) {
        var d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), mx = (a[0].x + a[1].x) / 2, my = (a[0].y + a[1].y) / 2
        z = g.z; tx = g.tx; ty = g.ty; zoomAt(g.z * d / g.d, g.mx, g.my)
        tx += mx - g.mx; ty += my - g.my; clamp(); apply()
      } else if (!g.pinch) {
        var dx = e.clientX - g.x, dy = e.clientY - g.y
        if (Math.abs(dx) + Math.abs(dy) > 8) g.moved = true
        if (z > 1.01) { tx = g.tx + dx; ty = g.ty + dy; clamp(); apply() }
      }
    })
    function up(e) {
      if (!pts[e.pointerId]) return
      delete pts[e.pointerId]
      if (n()) { var was = g; begin(); if (g) g.moved = true; return }
      var tap = g && !g.pinch && !g.moved; g = null
      if (!tap || e.type === 'pointercancel') return
      var x = e.clientX, y = e.clientY, now = Date.now()
      if (now - lastTap < 320) { lastTap = 0; clearTimeout(tapT); if (z > 1.01) reset(); else zoomAt(2.5, x, y); return }
      lastTap = now
      if (!onImage(x, y) && z <= 1.01) tapT = setTimeout(close, 320)
    }
    view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up)
    view.addEventListener('wheel', function (e) { e.preventDefault(); zoomAt(z * Math.exp(-e.deltaY * 0.0018), e.clientX, e.clientY) }, { passive: false })
    view.addEventListener('dblclick', function (e) { e.preventDefault() })
    ;['gesturestart', 'gesturechange'].forEach(function (t) { dlg.addEventListener(t, function (e) { e.preventDefault() }) })
    function close() { if (dlg.open) dlg.close() }
    dlg.querySelector('.portal-close').addEventListener('click', close)
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target === cap) close() })
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); close() })
    dlg.addEventListener('keydown', function (e) {
      var r = view.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2
      if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomAt(z * 1.4, cx, cy) }
      else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomAt(z / 1.4, cx, cy) }
      else if (e.key === '0') { e.preventDefault(); reset() }
    })
    dlg.addEventListener('close', function () { stage.innerHTML = ''; pts = {}; g = null; if (from) from.focus({ preventScroll: true }) })
    window.addEventListener('resize', function () { if (dlg.open) layout() })
    return {
      open: function (o) {
        from = o.from || null; W = o.w || 1600; H = o.h || 900
        stage.style.width = W + 'px'; stage.style.height = H + 'px'
        stage.innerHTML = ''
        if (o.frame) { var f = document.createElement('iframe'); f.title = o.alt || ''; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.src = o.frame; stage.appendChild(f) }
        else {
          var im = document.createElement('img'); im.alt = o.alt || ''; im.draggable = false
          im.onload = function () { if (im.naturalWidth && (Math.abs(im.naturalWidth / im.naturalHeight - W / H) > .01)) { W = im.naturalWidth; H = im.naturalHeight; stage.style.width = W + 'px'; stage.style.height = H + 'px'; layout() } }
          im.src = o.src; stage.appendChild(im)
        }
        cap.textContent = o.cap || ''; view.setAttribute('aria-label', 'Zoomable: ' + (o.alt || 'screen'))
        z = 1; tx = 0; ty = 0
        dlg.showModal(); layout()
        if (!still) dlg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' })
      }
    }
  })()
  var root = document.documentElement
  var FX = window.MSFX = { ripple: function () {}, portal: function () {} }
  if (ZOOM) FX.zoom = ZOOM.open

  /* ---------- 1. Honeycomb backdrop ---------- */
  // The grid is a still image on a fixed layer that never redraws. All motion is CSS opacity and transform on the
  // compositor: a slow breathe, a light wave down the screen, and (mouse only) a glow that follows the pointer.
  // Nothing here listens to scroll, so scrolling never waits on JavaScript.
  var hc = document.querySelector('.hc-bg')
  ;(function () {
    if (!hc) return
    hc.classList.add('tiles')
    if (still) return
    hc.innerHTML = '<i class="hc-br"></i><b class="hc-wv"><i></i></b>'
    if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return
    var pt = document.createElement('b'); pt.className = 'hc-pt'; pt.innerHTML = '<i></i>'; hc.appendChild(pt)
    var inner = pt.firstChild, R = 420, x = 0, y = 0, tx = 0, ty = 0, raf = 0, on = false
    function step() {
      raf = 0; x += (tx - x) * 0.18; y += (ty - y) * 0.18
      var ox = x - R, oy = y - R
      pt.style.transform = 'translate3d(' + ox + 'px,' + oy + 'px,0)'
      inner.style.transform = 'translate3d(' + (-ox) + 'px,' + (-oy) + 'px,0)'
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.5) raf = requestAnimationFrame(step)
    }
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return
      tx = e.clientX; ty = e.clientY
      if (!on) { on = true; x = tx; y = ty; pt.classList.add('on') }
      if (!raf) raf = requestAnimationFrame(step)
    }, { passive: true })
    document.addEventListener('pointerleave', function () { on = false; pt.classList.remove('on') })
  })()
  FX.portal = function (on, x, y) { if (!hc) return; if (x != null) hc.style.transformOrigin = x + 'px ' + y + 'px'; hc.classList.toggle('portal', !!on) }

  /* ---------- 2. Portal into the waitlist form ---------- */
  ;(function () {
    var form = document.getElementById('demo-form'), home = form && form.parentNode
    if (!form || !window.HTMLDialogElement) return
    var dlg = document.createElement('dialog')
    dlg.className = 'portal'
    dlg.setAttribute('aria-labelledby', 'portal-title')
    dlg.innerHTML = '<div class="portal-ring" aria-hidden="true"></div>' +
      '<button class="portal-close" type="button" aria-label="Close and go back to the page"><span aria-hidden="true">×</span></button><div class="portal-body">' +
      '<p class="kick">Join the waitlist</p><h2 id="portal-title">Demos are scheduled. <em>Your place starts here.</em></h2>' +
      '<p class="sub">Every demo is a scheduled, live session on the software. Join the waitlist and we will contact you to arrange a time. Or write to <a href="mailto:hello@metraslate.com">hello@metraslate.com</a>.</p>' +
      '<div class="portal-slot"></div><button class="portal-back btn btn-ghost" type="button">Back to the page</button></div>'
    document.body.appendChild(dlg)
    var slot = dlg.querySelector('.portal-slot'), body = dlg.querySelector('.portal-body'), ring = dlg.querySelector('.portal-ring')
    var opener = null, ox = 0, oy = 0, open = false, keepY = 0, holding = false
    // closing steps back in history, and the browser would scroll to the section's anchor: keep the reader where they were
    function hold() { if (holding) window.scrollTo({ top: keepY, behavior: 'instant' }) }
    window.addEventListener('popstate', hold); window.addEventListener('hashchange', hold)
    function hexPath(cx, cy, r) {
      var pts = []
      for (var i = 0; i < 6; i++) { var a = Math.PI / 3 * i; pts.push((cx + r * Math.cos(a)).toFixed(1) + 'px ' + (cy + r * Math.sin(a) * 1).toFixed(1) + 'px') }
      return 'polygon(' + pts.join(',') + ')'
    }
    function far(x, y) { return Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.25 }
    // While a portal moves, the page behind it holds still, so the browser only draws the portal.
    var calm = function (on) { document.documentElement.classList.toggle('portaling', on) }
    FX.calm = calm
    function show(e, a) {
      calm(true)
      opener = a; keepY = scrollY
      var r = a.getBoundingClientRect()
      ox = e && e.clientX ? e.clientX : r.left + r.width / 2; oy = e && e.clientY ? e.clientY : r.top + r.height / 2
      slot.appendChild(form)
      dlg.showModal(); open = true
      document.body.classList.add('portal-open')
      try { history.pushState({ portal: 1 }, '', '#waitlist') } catch (err) {}
      FX.portal(true, ox, oy)
      if (still) { dlg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: 'both' }) }
      else {
        var R = far(ox, oy)
        dlg.animate([{ clipPath: hexPath(ox, oy, 6) }, { clipPath: hexPath(ox, oy, R) }], { duration: 820, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'both' })
        ring.style.left = ox + 'px'; ring.style.top = oy + 'px'
        ring.animate([{ transform: 'translate(-50%,-50%) scale(.02)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(' + (R / 60).toFixed(2) + ')', opacity: 0.0 }], { duration: 900, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'both' })
        body.animate([{ opacity: 0, transform: 'scale(.86) translateY(24px)', filter: 'blur(8px)' }, { opacity: 0, offset: .45 }, { opacity: 1, transform: 'none', filter: 'none' }], { duration: 950, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' })
        dlg.querySelector('.portal-close').animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 0, offset: .5 }, { opacity: 1, transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' })
      }
      setTimeout(function () { var f = form.querySelector('input:not([tabindex="-1"])'); if (f && open) f.focus({ preventScroll: true }) }, still ? 50 : 700)
    }
    function hide(fromPop) {
      if (!open) return
      open = false; holding = true
      FX.portal(false)
      var done = function () {
        dlg.close(); document.body.classList.remove('portal-open'); calm(false)
        home.appendChild(form)
        if (opener) opener.focus({ preventScroll: true })
        hold(); setTimeout(function () { holding = false }, 300)
      }
      if (still) { dlg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'both' }).onfinish = done }
      else dlg.animate([{ clipPath: hexPath(ox, oy, far(ox, oy)) }, { clipPath: hexPath(ox, oy, 4) }], { duration: 520, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'both' }).onfinish = done
      if (!fromPop && history.state && history.state.portal) { try { history.back() } catch (err) {} }
    }
    document.querySelectorAll('a[href="#waitlist"]').forEach(function (a) {
      a.addEventListener('pointerdown', function () { calm(true) })
      a.addEventListener('pointercancel', function () { if (!open) calm(false) })
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return
        e.preventDefault(); show(e, a)
      })
    })
    // Arriving from another page's waitlist link opens the form straight away.
    if (location.hash === '#waitlist') { var a0 = document.querySelector('a[href="#waitlist"]'); if (a0) setTimeout(function () { show(null, a0) }, 400) }
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); hide() })
    dlg.querySelector('.portal-close').addEventListener('click', function () { hide() })
    dlg.querySelector('.portal-back').addEventListener('click', function () { hide() })
    dlg.addEventListener('click', function (e) { if (e.target === dlg) hide() })
    window.addEventListener('popstate', function () { if (open) hide(true) })
  })()

  /* ---------- 2b. Warp: every jump to another part of the site goes through a portal ---------- */
  ;(function () {
    var warp = document.createElement('div')
    warp.className = 'warp'; warp.setAttribute('aria-hidden', 'true')
    warp.innerHTML = '<div class="warp-hex"></div><div class="warp-ring"></div><img class="warp-mark" src="' + (document.querySelector('script[src*="fx.js"]').getAttribute('src').replace(/fx\.js(\?.*)?$/, '')) + 'brand/metraslate-mark.svg" alt="">'
    document.body.appendChild(warp)
    var hex = warp.querySelector('.warp-hex'), ring = warp.querySelector('.warp-ring'), mark = warp.querySelector('.warp-mark'), busy = false
    var base = mark.getAttribute('src').replace(/metraslate-mark\.svg$/, '')
    function pickMark() { mark.src = base + (root.dataset.theme === 'light' ? 'metraslate-mark-light-wide.svg' : 'metraslate-mark.svg') }
    // Every part of the portal moves only by transform and opacity, so the graphics chip draws it and a busy page cannot make it stutter.
    // The hexagon is a fixed shape that grows from the tap until its flat sides clear the farthest corner of the screen.
    function far(x, y) { return Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) / 0.866 + 8 }
    var HEX = 180 // half the hexagon's drawn width, in CSS pixels (see .warp-hex)
    var E_COVER = 'cubic-bezier(.45,0,.15,1)', E_OUT = 'cubic-bezier(.16,1,.3,1)'
    var live = []
    function stop() { live.forEach(function (a) { try { a.cancel() } catch (e) {} }); live = [] }
    function run(el, frames, opts) { var a = el.animate(frames, opts); live.push(a); return a }
    // open the portal at (x, y); resolves when the screen is covered
    function cover(x, y) {
      var s = far(x, y) / HEX
      stop(); pickMark()
      warp.style.opacity = '1'; warp.style.visibility = 'visible'
      FX.portal(true, x, y)
      hex.style.left = ring.style.left = x + 'px'; hex.style.top = ring.style.top = y + 'px'
      run(ring, [{ transform: 'translate(-50%,-50%) scale(.05)', opacity: .9 }, { transform: 'translate(-50%,-50%) scale(' + (s * 1.5).toFixed(2) + ')', opacity: 0 }], { duration: 460, easing: E_OUT, fill: 'both' })
      run(mark, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.86)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 260, delay: 170, easing: E_OUT, fill: 'both' })
      return run(hex, [{ transform: 'translate(-50%,-50%) scale(.03)' }, { transform: 'translate(-50%,-50%) scale(' + s.toFixed(3) + ')' }], { duration: 400, easing: E_COVER, fill: 'both' }).finished
    }
    // lift it off the new spot: the cover fades and the mark eases forward and away
    function reveal() {
      FX.portal(false)
      run(mark, [{ opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.18)' }], { duration: 240, easing: 'cubic-bezier(.4,0,1,1)', fill: 'both' })
      run(warp, [{ opacity: 1 }, { opacity: 0 }], { duration: 340, delay: 40, easing: E_OUT, fill: 'both' }).finished.then(function () {
        warp.style.visibility = 'hidden'; stop(); busy = false
      }, function () {})
    }
    function targetOf(a) {
      var h = a.getAttribute('href')
      if (h === '#top') return document.documentElement
      try { return document.querySelector(h) } catch (e) { return null }
    }
    function jump(el) {
      if (el === document.documentElement) window.scrollTo({ top: 0, behavior: 'instant' })
      else el.scrollIntoView({ behavior: 'instant', block: 'start' })
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]')
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download')) return
      var h = a.getAttribute('href')
      if (h === '#waitlist' || h === '#main' || a.closest('dialog')) return
      var x = e.clientX || innerWidth / 2, y = e.clientY || innerHeight / 2
      if (h.charAt(0) === '#' && h.length > 1) {
        var el = targetOf(a); if (!el) return
        e.preventDefault()
        if (still) { jump(el); try { history.pushState(null, '', h) } catch (err) {} return }
        if (busy) return; busy = true
        cover(x, y).then(function () {
          jump(el); try { history.pushState(null, '', h) } catch (err) {}
          requestAnimationFrame(function () { requestAnimationFrame(reveal) })
        })
        return
      }
      // another page of this site (not a PDF or a mail link): portal out, then go
      var u; try { u = new URL(a.href, location.href) } catch (err) { return }
      if (u.origin !== location.origin || /\.pdf$/i.test(u.pathname) || u.pathname === location.pathname) return
      // remember the spot and the link, so closing that page brings the reader back here
      try {
        var same = [].slice.call(document.querySelectorAll('a[href="' + h.replace(/"/g, '\\"') + '"]'))
        sessionStorage.setItem('ms-return', JSON.stringify({ path: location.pathname, y: Math.round(scrollY), href: h, i: same.indexOf(a) }))
      } catch (err) {}
      if (still) return
      e.preventDefault(); if (busy) return; busy = true
      try { sessionStorage.setItem('ms-warp', '1') } catch (err) {}
      cover(x, y).then(function () { location.href = a.href })
    })
    // arriving through a portal from another page of the site: the head script covered the first frame (html.warp-in),
    // and site.css lifts that cover; here only the flag is cleared
    try { sessionStorage.removeItem('ms-warp') } catch (err) {}
    // coming back with the browser's Back button after leaving through a portal
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) { stop(); warp.style.visibility = 'hidden'; busy = false; FX.portal(false); root.classList.remove('warp-in'); try { sessionStorage.removeItem('ms-warp') } catch (err) {} }
      back()
    })
    // back from another page of the site (its close link or the browser's Back): the same spot, the same link in focus
    function back() {
      var r; try { r = JSON.parse(sessionStorage.getItem('ms-return') || 'null') } catch (err) {}
      var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0]
      var returning = false; try { returning = sessionStorage.getItem('ms-returning') === '1'; sessionStorage.removeItem('ms-returning') } catch (err) {}
      if (!r || r.path !== location.pathname || !(returning || (nav && nav.type === 'back_forward'))) return
      try { sessionStorage.removeItem('ms-return') } catch (err) {}
      if (location.hash && location.hash !== '#') { try { history.replaceState(null, '', location.pathname + location.search) } catch (err) {} }
      var put = function () { window.scrollTo({ top: r.y, behavior: 'instant' }) }
      put(); requestAnimationFrame(put); setTimeout(put, 250)
      var same = document.querySelectorAll('a[href="' + String(r.href).replace(/"/g, '\\"') + '"]'), a = same[r.i]
      if (a) setTimeout(function () { a.focus({ preventScroll: true }) }, 0)
    }
  })()

  /* ---------- 3. Screen story: one screen per step, each shown whole while its step is read ---------- */
  ;(function () {
    var story = document.querySelector('.story')
    if (!story) return
    var steps = [].slice.call(story.querySelectorAll('.story-step'))
    var screens = [].slice.call(story.querySelectorAll('.story-screen'))
    var dots = [].slice.call(story.querySelectorAll('.story-dots i'))
    var wide = matchMedia('(min-width: 901px)'), ticking = false, cur = -1
    // A step owns the stage from the moment its top crosses the line 60% down the window until the
    // next step's top does, so everything in a step (its button included) is read beside its own screen.
    function active() {
      var line = innerHeight * 0.6, k = 0
      for (var i = 0; i < steps.length; i++) if (steps[i].getBoundingClientRect().top <= line) k = i
      return k
    }
    function show(k) {
      if (k === cur) return
      var back = k < cur
      story.setAttribute('data-dir', back ? 'up' : 'down')
      screens.forEach(function (s, i) {
        s.classList.toggle('was', i === cur)
        s.classList.toggle('on', i === k)
        s.setAttribute('aria-hidden', i === k ? 'false' : 'true')
      })
      steps.forEach(function (s, i) { s.classList.toggle('on', i === k) })
      dots.forEach(function (s, i) { s.classList.toggle('on', i === k); s.classList.toggle('done', i < k) })
      cur = k
    }
    function place() { ticking = false; if (wide.matches) show(active()) }
    function q() { if (!ticking) { ticking = true; requestAnimationFrame(place) } }
    window.addEventListener('scroll', q, { passive: true }); window.addEventListener('resize', q)
    story.classList.add('live'); place()
    dots.forEach(function (d, i) {
      d.setAttribute('role', 'button'); d.setAttribute('tabindex', '0'); d.setAttribute('aria-label', 'Show step ' + (i + 1))
      function go() { steps[i].scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' }) }
      d.addEventListener('click', go)
      d.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go() } })
    })
  })()

  /* ---------- 4. Screens: tilt toward the pointer, open full size on click ---------- */
  ;(function () {
    var fine = matchMedia('(pointer:fine)').matches
    document.querySelectorAll('.shot .frame:not(.live-frame)').forEach(function (fr) {
      fr.classList.add('lux')
      if (fine && !still && !fr.closest('.hero')) {
        fr.addEventListener('pointermove', function (e) {
          var r = fr.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
          fr.style.setProperty('--rx', (-y * 6).toFixed(2) + 'deg'); fr.style.setProperty('--ry', (x * 8).toFixed(2) + 'deg')
          fr.style.setProperty('--gx', ((x + 0.5) * 100).toFixed(1) + '%'); fr.style.setProperty('--gy', ((y + 0.5) * 100).toFixed(1) + '%')
        })
        fr.addEventListener('pointerleave', function () { fr.style.setProperty('--rx', '0deg'); fr.style.setProperty('--ry', '0deg') })
      }
    })
    function visibleImg(fr) { var ims = fr.querySelectorAll('img'); for (var i = 0; i < ims.length; i++) if (ims[i].offsetParent !== null) return ims[i]; return ims[0] }
    document.querySelectorAll('.shot .frame:not(.live-frame)').forEach(function (fr) {
      if (!fr.closest('.story-stage')) { fr.setAttribute('tabindex', '0'); fr.setAttribute('role', 'button') }
      var im0 = visibleImg(fr), lf = fr.querySelector('.li-box iframe')
      fr.setAttribute('aria-label', 'Open full size: ' + (im0 ? im0.alt : lf ? lf.title : 'screen'))
      fr.style.cursor = 'zoom-in'
      function openIt() {
        if (!ZOOM) return
        var fc = fr.parentNode.querySelector('figcaption'), box = fr.querySelector('.li-box')
        if (box && lf) {
          ZOOM.open({ frame: lf.getAttribute('data-src') + '?mode=' + (document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'),
            w: +box.getAttribute('data-w') || 1600, h: +box.getAttribute('data-h') || 900, alt: lf.title, cap: fc ? fc.textContent : lf.title, from: fr })
          return
        }
        function biggest(im) {
          var cur = im.currentSrc || im.src, base = cur.split('/').pop().replace(/-\d+\.webp$/, ''), best = cur, bw = 0
          var sets = [im].concat([].slice.call(im.parentNode.querySelectorAll('source')))
          sets.forEach(function (el) { (el.srcset || '').split(',').forEach(function (c) { var m = c.trim().split(/\s+/), w = parseInt(m[1], 10) || 0; if (m[0] && m[0].indexOf(base) > -1 && w > bw) { bw = w; best = new URL(m[0], location.href).href } }) })
          return best
        }
        var im = visibleImg(fr); if (!im) return
        ZOOM.open({ src: biggest(im), w: im.naturalWidth || 1600, h: im.naturalHeight || 900, alt: im.alt, cap: fc ? fc.textContent : im.alt, from: fr, fromImg: im })
      }
      fr.addEventListener('click', openIt)
      fr.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openIt() } })
    })
  })()

  /* ---------- 6. Counters count up, logos assemble as they arrive ---------- */
  ;(function () {
    if (still || !('IntersectionObserver' in window)) return
    var counts = [].slice.call(document.querySelectorAll('[data-count]'))
    counts.forEach(function (c) { c.textContent = '0' })
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return
        cio.unobserve(e.target)
        var el = e.target, n = +el.dataset.count, t0 = performance.now()
        ;(function tick(now) {
          var p = Math.max(0, Math.min(1, (now - t0) / 1400)), k = 1 - Math.pow(1 - p, 4)
          el.textContent = Math.round(n * k).toLocaleString('en-US')
          if (p < 1) requestAnimationFrame(tick)
        })(t0)
      })
    }, { threshold: .6 })
    counts.forEach(function (c) { cio.observe(c) })
    var logos = [].slice.call(document.querySelectorAll('.product-logo,.section-logo'))
    logos.forEach(function (l) { l.classList.add('lx') })
    var lio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('lx-in'); lio.unobserve(e.target) } })
    }, { threshold: .35 })
    logos.forEach(function (l) { lio.observe(l) })
  })()

  /* ---------- 5. Buttons send a ripple through the honeycomb ---------- */
  document.querySelectorAll('.btn').forEach(function (b) {
    b.addEventListener('pointerdown', function (e) { FX.ripple(e.clientX, e.clientY) })
  })

  /* ---------- Live screens: still pictures in the page; the live screen opens full size on click (a phone opens the full-size picture, which pinch-zooms) ---------- */
  ;(function () {
    var frames = document.querySelectorAll('.live-frame'); if (!frames.length) return
    var W = 1904, H = 895, root = document.documentElement
    var touch = matchMedia('(pointer:coarse)').matches || window.innerWidth < 761
    function theme() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark' }
    function url(fr) { var q = fr.getAttribute('data-q'); return fr.getAttribute('data-screen') + '?mode=' + theme() + (q ? '&' + q : '') }
    function setMode(f) { try { var d = f.contentDocument; if (d && d.documentElement) d.documentElement.dataset.mode = theme() } catch (e) {} }
    if (!window.HTMLDialogElement) return
    var dlg = document.createElement('dialog'); dlg.className = 'zoom live-zoom'
    dlg.innerHTML = '<button class="portal-close" type="button" aria-label="Close the full-size screen"><span aria-hidden="true">×</span></button><div class="live-stage"><iframe title=""></iframe></div><img class="live-poster" alt=""><p class="zoom-cap"></p>'
    document.body.appendChild(dlg)
    var big = dlg.querySelector('iframe'), stage = dlg.querySelector('.live-stage'), poster = dlg.querySelector('.live-poster'), cap = dlg.querySelector('.zoom-cap'), from = null
    big.addEventListener('load', function () { setMode(big) })
    if (window.MutationObserver) new MutationObserver(function () {
      if (!dlg.open || !from) return
      if (touch) poster.src = from.getAttribute('data-poster') + '-' + theme() + '.webp?v=1'; else setMode(big)
    }).observe(root, { attributes: true, attributeFilter: ['data-theme'] })
    function fitBig() {
      var cs = getComputedStyle(dlg), padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)
      var s = Math.min(Math.min(window.innerWidth * 0.94, window.innerWidth - padX) / W, (window.innerHeight * 0.84) / H)
      stage.style.width = (W * s) + 'px'; stage.style.height = (H * s) + 'px'; big.style.transform = 'scale(' + s + ')'
    }
    function openIt(fr) {
      from = fr
      var fc = fr.parentNode.querySelector('figcaption'); cap.textContent = fc ? fc.textContent : (fr.getAttribute('data-alt') || '')
      dlg.classList.toggle('still', touch)
      if (touch && ZOOM) { ZOOM.open({ src: fr.getAttribute('data-poster') + '-' + theme() + '.webp?v=1', w: W, h: H, alt: fr.getAttribute('data-alt') || '', cap: cap.textContent, from: fr }); return }
      if (touch) { poster.alt = fr.getAttribute('data-alt') || ''; poster.src = fr.getAttribute('data-poster') + '-' + theme() + '.webp?v=1'; dlg.showModal() }
      else { big.title = fr.getAttribute('data-alt') || ''; big.src = url(fr); dlg.showModal(); fitBig() }
    }
    frames.forEach(function (fr) {
      fr.setAttribute('role', 'button'); fr.setAttribute('tabindex', '0')
      fr.setAttribute('aria-label', (touch ? 'Open full size: ' : 'Open the live screen: ') + (fr.getAttribute('data-alt') || 'screen'))
      fr.addEventListener('click', function () { openIt(fr) })
      fr.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openIt(fr) } })
    })
    window.addEventListener('resize', function () { if (dlg.open && !touch) fitBig() })
    dlg.querySelector('.portal-close').addEventListener('click', function () { dlg.close() })
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close() })
    dlg.addEventListener('close', function () { big.removeAttribute('src'); poster.removeAttribute('src'); if (from) from.focus() })
  })()
})();

// Short pages: a link to anything inside a closed "See more" card opens that card first.
(function () {
  function openTo() {
    var h = decodeURIComponent(location.hash.slice(1)); if (!h) return
    var el = document.getElementById(h); if (!el) return
    var d = el.closest('details.more')
    if (d && !d.open) { d.open = true; requestAnimationFrame(function () { el.scrollIntoView() }) }
  }
  addEventListener('hashchange', openTo)
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', openTo); else openTo()
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.more-close'); if (!b) return
    var d = b.closest('details.more'); d.open = false
    var r = d.getBoundingClientRect(); if (r.top < 0) d.scrollIntoView({ block: 'start' })
    d.querySelector('summary').focus({ preventScroll: true })
  })
})()
