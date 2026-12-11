/* Standard by MetraSlate: interactive tour engine. The screens and hotspots live in flow.js. */
(function () {
  var D = window.MS_DEMO, S = D.screens, TOUR = D.tours.lead
  var root = document.documentElement
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches
  var $ = function (id) { return document.getElementById(id) }
  var frame = $('frame'), viewport = $('viewport'), canvas = $('canvas'), guide = $('guide')
  var state = { screen: null, mode: 'explore', route: 'lead', step: 0, cert: false, depth: 0, fit: false, shot: null }
  var FX = window.MSFX || { ripple: function () {}, portal: function () {} }

  function phone() { return innerWidth <= 760 }
  function theme() { return root.dataset.theme === 'light' ? 'light' : 'dark' }
  function src(id, t) { if (S[id].pending) return ''; return 'screens/' + S[id].file + '-' + (t || theme()) + '.webp' }
  function aspect(id) { var r = S[id].ref; return r[0] / r[1] }
  function box(sp, id) { var r = S[id].ref, b = sp.r; return { x: b[0] / r[0] * 100, y: b[1] / r[1] * 100, w: (b[2] - b[0]) / r[0] * 100, h: (b[3] - b[1]) / r[1] * 100 } }
  function step() { return TOUR[state.step] }
  function onPath() {
    if (state.mode !== 'tour') return false
    var s = step()
    return s.screen === 'cert' ? state.cert : (!state.cert && s.screen === state.screen)
  }

  /* ---------- preload ---------- */
  var loaded = {}
  function preload(id, t) {
    var u = src(id, t); if (!u) return Promise.resolve(null); if (loaded[u]) return loaded[u]
    var im = new Image(); im.decoding = 'async'; im.src = u
    loaded[u] = (im.decode ? im.decode() : Promise.resolve()).catch(function () {}).then(function () { return im })
    return loaded[u]
  }
  function preloadNext(id) {
    var seen = {}
    S[id].spots.forEach(function (sp) { if (S[sp.to] && !seen[sp.to]) { seen[sp.to] = 1; preload(sp.to) } })
  }

  /* ---------- layout ---------- */
  function layout() {
    if (!state.screen) return
    var a = aspect(state.screen), top = parseFloat(getComputedStyle(root).getPropertyValue('--top')) || 64
    if (!phone()) {
      var gh = guide.offsetHeight || 110
      var aw = innerWidth - 48, ah = innerHeight - top - 44 - gh - 18
      var fw = Math.max(320, Math.min(aw, ah * a, 1560)), fh = fw / a
      frame.style.width = fw + 'px'; frame.style.height = fh + 'px'
      document.body.style.setProperty('--fw', Math.max(fw, Math.min(aw, 720)) + 'px')
      canvas.style.width = ''; canvas.style.height = ''; canvas.style.marginTop = ''
    } else {
      var gb = guide.getBoundingClientRect().top || innerHeight * 0.7
      var h = Math.max(200, Math.min(gb - top - 12 - 14, 560))
      frame.style.width = ''; frame.style.height = h + 'px'
      // A Screen coming card shows whole on a phone: there is nothing to pan across.
      if (state.fit || S[state.screen].pending) {
        var cw = innerWidth, ch = cw / a
        canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px'; canvas.style.marginTop = Math.max(0, (h - 2 - ch) / 2) + 'px'
      } else {
        canvas.style.width = Math.round((h - 2) * a) + 'px'; canvas.style.height = (h - 2) + 'px'; canvas.style.marginTop = ''
      }
    }
  }
  var lt = 0
  addEventListener('resize', function () { cancelAnimationFrame(lt); lt = requestAnimationFrame(layout) })
  if (window.ResizeObserver) new ResizeObserver(function () { if (phone()) layout() }).observe(guide)

  /* ---------- building a screen ---------- */
  function build(id) {
    var shot = document.createElement('div'); shot.className = 'shot'; shot.dataset.id = id
    if (S[id].pending) { shot.appendChild(pendingCard(id)); decorate(shot); return shot }
    var img = new Image(); img.alt = S[id].title + ' screen in Standard by MetraSlate'; img.src = src(id); img.decoding = 'async'
    shot.appendChild(img)
    decorate(shot)
    return shot
  }
  // a screen still to be captured: a quiet card in its place, with its one button where the hotspot sits
  function pendingCard(id) {
    var sc = S[id], card = document.createElement('div'), sp = sc.spots[0], b = box(sp, id)
    card.className = 'pend'
    card.innerHTML = '<div class="pend-in"><p class="pend-k">Screen coming</p><p class="pend-h"></p><p class="pend-p"></p></div><span class="pend-btn btn" aria-hidden="true"></span>'
    card.querySelector('.pend-h').textContent = sc.title
    card.querySelector('.pend-p').textContent = sc.need
    var btn = card.querySelector('.pend-btn'); btn.textContent = sp.label
    btn.style.left = b.x + '%'; btn.style.top = b.y + '%'; btn.style.width = b.w + '%'; btn.style.height = b.h + '%'
    return card
  }
  function decorate(shot) {
    var id = shot.dataset.id
    shot.querySelectorAll('.spot,.hint').forEach(function (n) { n.remove() })
    var tgt = onPath() ? step().target : null
    S[id].spots.forEach(function (sp) {
      if (sp.tourOnly && state.mode !== 'tour') return
      var b = box(sp, id), el = document.createElement('button')
      el.type = 'button'; el.className = 'spot'; el.setAttribute('aria-label', sp.label); el.title = sp.label
      el.style.left = b.x + '%'; el.style.top = b.y + '%'; el.style.width = b.w + '%'; el.style.height = b.h + '%'
      if (tgt && sp.id === tgt) {
        el.classList.add('is-target')
        var hint = document.createElement('div'), at = step().hintAt, ref = S[id].ref
        hint.textContent = step().hint
        if (Array.isArray(at)) {
          hint.className = 'hint mid'
          hint.style.left = (at[0] / ref[0] * 100) + '%'; hint.style.top = (at[1] / ref[1] * 100) + '%'
        } else {
          var below = at ? at === 'below' : b.y + b.h < 78
          hint.className = 'hint' + (below ? '' : ' up')
          hint.style.left = Math.min(90, Math.max(10, b.x + b.w / 2)) + '%'
          hint.style.top = (below ? b.y + b.h + 2.2 : b.y - 2.2) + '%'
        }
        shot.appendChild(hint)
      }
      el.addEventListener('click', function (e) { e.stopPropagation(); press(sp, e, el) })
      shot.appendChild(el)
    })
  }

  /* ---------- navigation ---------- */
  function go(id, o) {
    o = o || {}
    if (id === 'cert') return openCert()
    if (id === 'finish') return showFinish()
    if (!S[id]) return
    if (state.cert) closeCert(true)
    var old = state.shot, same = old && old.dataset.id === id
    if (same && !o.force) { decorate(old); renderGuide(); camera(true); return }
    if (old) {
      // freeze the old screen at its size so it doesn't stretch while the frame changes shape
      var r = old.getBoundingClientRect(); old.style.width = r.width + 'px'; old.style.height = r.height + 'px'; old.style.right = 'auto'; old.style.bottom = 'auto'
      old.classList.remove('enter', 'rev'); old.classList.add('leave'); if (o.rev) old.classList.add('rev')
      if (o.origin) old.style.transformOrigin = o.origin
      setTimeout(function () { old.remove() }, still ? 0 : 520)
    }
    state.screen = id
    var shot = build(id)
    if (old && !still) { shot.classList.add('enter'); if (o.rev) shot.classList.add('rev'); if (o.origin) shot.style.transformOrigin = o.origin }
    canvas.appendChild(shot); state.shot = shot
    layout()
    var t = $('screenTitle'); t.textContent = S[id].title; t.classList.remove('swap'); void t.offsetWidth; t.classList.add('swap')
    document.title = S[id].title + ': Standard by MetraSlate interactive tour | MetraSlate'
    if (o.push !== false) { history.pushState({ demo: id }, '', '#' + id); state.depth++ }
    $('btnBack').disabled = state.depth <= 0
    renderGuide(); preloadNext(id); camera(false)
    if (o.toast) toast(o.toast)
    if (old && !still) { frame.classList.remove('sheen'); void frame.offsetWidth; frame.classList.add('sheen') }
  }

  function press(sp, e, el) {
    var c = canvas.getBoundingClientRect(), x = e.clientX, y = e.clientY
    if (!e.clientX && !e.clientY && el) { var b = el.getBoundingClientRect(); x = b.left + b.width / 2; y = b.top + b.height / 2 }
    ripple(x - c.left, y - c.top); FX.ripple(x, y)
    if (onPath() && sp.id && sp.id === step().target && state.step < TOUR.length - 1) state.step++
    var ox = ((x - c.left) / c.width * 100).toFixed(1) + '% ' + ((y - c.top) / c.height * 100).toFixed(1) + '%'
    go(sp.to, { origin: ox, toast: sp.toast })
  }

  function ripple(x, y) {
    if (still) return
    var r = document.createElement('span'); r.className = 'ripple'; r.style.left = x + 'px'; r.style.top = y + 'px'
    canvas.appendChild(r); setTimeout(function () { r.remove() }, 650)
  }

  // tap somewhere that isn't clickable: show everything that is
  canvas.addEventListener('click', function () {
    var s = state.shot; if (!s) return
    s.classList.remove('flash'); void s.offsetWidth; s.classList.add('flash')
    setTimeout(function () { s.classList.remove('flash') }, 1150)
  })

  /* ---------- phone camera ---------- */
  function camera(keep) {
    if (!phone() || state.fit || S[state.screen].pending) return
    var tgt = state.shot && state.shot.querySelector('.is-target')
    if (!keep) { viewport.style.scrollBehavior = 'auto'; viewport.scrollLeft = 0; viewport.style.scrollBehavior = '' }
    if (tgt) {
      setTimeout(function () {
        var l = tgt.offsetLeft + tgt.offsetWidth / 2 - viewport.clientWidth / 2
        viewport.scrollTo({ left: Math.max(0, l), behavior: still ? 'auto' : 'smooth' })
      }, keep || still ? 0 : 420)
    }
  }
  $('btnFit').addEventListener('click', function () {
    state.fit = !state.fit; this.setAttribute('aria-pressed', state.fit); layout(); camera(true)
  })

  /* ---------- the guide ---------- */
  function renderGuide() {
    var k = $('guideK'), h = $('guideH'), p = $('guideP'), prev = $('guidePrev'), next = $('guideNext')
    var bar = $('guideBar'), body = guide.querySelector('.guide-body')
    if (state.mode === 'tour') {
      var s = step(), n = state.step + 1
      bar.innerHTML = TOUR.map(function (_, i) { return '<i' + (i <= state.step ? ' class="on"' : '') + '></i>' }).join('')
      k.textContent = 'Step ' + n + ' of ' + TOUR.length
      if (onPath()) {
        h.textContent = s.title; p.textContent = s.text
        next.textContent = s.hint; next.dataset.act = 'next'
        prev.hidden = state.step === 0
      } else {
        h.textContent = 'You stepped off the tour'
        p.textContent = 'Keep clicking around, or pick the tour back up where you left it.'
        next.textContent = 'Back to the tour'; next.dataset.act = 'resume'; prev.hidden = true
      }
    } else {
      bar.innerHTML = ''
      k.textContent = 'Explore on your own'
      h.textContent = S[state.screen].title
      p.textContent = (phone() ? 'Tap' : 'Click') + ' anything on the screen. Tap an empty spot to see what you can click, or use Go to for any screen.'
      next.textContent = 'Take the tour'; next.dataset.act = 'tour'; prev.hidden = true
    }
    $('certNext').hidden = !(state.mode === 'tour' && step().screen === 'cert')
    if (!$('certNext').hidden) $('certNext').textContent = step().hint
    body.classList.remove('swap'); void body.offsetWidth; body.classList.add('swap')
    $('btnMode').setAttribute('aria-pressed', state.mode === 'explore')
  }

  function goStep(i, rev) {
    state.step = i
    var s = step()
    if (s.screen === 'cert') {
      if (state.screen !== 'certificates') go('certificates', { rev: rev })
      openCert()
    } else go(s.screen, { rev: rev, force: false })
  }

  $('guideNext').addEventListener('click', function (e) {
    var act = this.dataset.act
    FX.ripple(e.clientX, e.clientY)
    if (act === 'tour') return showIntro()
    if (act === 'resume') return goStep(state.step)
    var s = step()
    if (s.screen === 'cert') return certNext()
    var sp = S[state.screen].spots.filter(function (x) { return x.id === s.target })[0]
    var el = state.shot && state.shot.querySelector('.is-target')
    if (sp) {
      if (el) { var b = el.getBoundingClientRect(); press(sp, { clientX: b.left + b.width / 2, clientY: b.top + b.height / 2 }, el) }
      else go(sp.to)
    }
  })
  $('guidePrev').addEventListener('click', function () {
    if (state.mode !== 'tour' || state.step === 0) return
    if (state.cert && step().screen === 'cert') { closeCert(); state.step--; renderGuide(); decorate(state.shot); return }
    goStep(state.step - 1, true)
  })

  /* ---------- modes ---------- */
  function startTour(route) {
    if (typeof route === 'string' && D.tours[route]) state.route = route
    TOUR = D.tours[state.route]
    hideIntro(); hideFinish()
    state.mode = 'tour'; state.step = 0
    if (state.cert) closeCert(true)
    if (state.screen === TOUR[0].screen) { decorate(state.shot); renderGuide(); camera(true) } else go(TOUR[0].screen)
    FX.portal(false)
  }
  function explore() {
    hideIntro(); hideFinish()
    state.mode = 'explore'
    if (state.shot) decorate(state.shot)
    renderGuide(); layout()
  }
  $('btnMode').addEventListener('click', function () {
    if (state.mode === 'tour') explore()
    else { state.mode = 'tour'; if (!onPath()) goStep(state.step); else { decorate(state.shot); renderGuide() } }
  })

  /* ---------- intro and finish ---------- */
  function hideIntro() { var i = $('intro'); if (!i.classList.contains('out')) { i.classList.add('out'); setTimeout(function () { i.hidden = true }, 600) } }
  function showFinish() {
    var f = $('finish'); f.hidden = false; f.classList.add('out'); void f.offsetWidth; f.classList.remove('out')
    setTimeout(function () { $('finishExplore').focus() }, 50)
  }
  function hideFinish() { var f = $('finish'); if (!f.hidden) { f.classList.add('out'); setTimeout(function () { f.hidden = true }, 600) } }
  function showIntro() {
    hideFinish()
    var i = $('intro'); i.hidden = false; void i.offsetWidth; i.classList.remove('out')
    setTimeout(function () { var f = firstStart(); if (f) f.focus() }, 50)
  }
  // One button per starting point. A new start (an Asset customer, say) needs only a
  // button with data-route and a matching entry in TOURS.
  Array.prototype.forEach.call(document.querySelectorAll('#intro [data-route]'), function (b) {
    if (!D.tours[b.dataset.route]) { b.hidden = true; return }
    b.addEventListener('click', function () { startTour(b.dataset.route) })
  })
  function firstStart() { return document.querySelector('#intro [data-route]:not([hidden])') }
  $('introExplore').addEventListener('click', explore)
  $('finishExplore').addEventListener('click', explore)
  $('finishRestart').addEventListener('click', showIntro)

  /* ---------- the certificate ---------- */
  var certFrame = $('certFrame')
  function certTheme() {
    try { var d = certFrame.contentDocument; if (d && d.documentElement) d.documentElement.dataset.theme = theme() } catch (e) {}
  }
  certFrame.addEventListener('load', function () {
    try {
      var d = certFrame.contentDocument, st = d.createElement('style')
      st.textContent = 'header.bar{display:none!important}'
      d.head.appendChild(st)
      // links inside the certificate open outside the tour
      d.querySelectorAll('a[href]').forEach(function (a) { a.target = '_top' })
    } catch (e) {}
    certTheme()
  })
  function openCert() {
    var c = $('cert')
    if (!certFrame.getAttribute('src')) certFrame.src = '../sample-certificate/'
    state.cert = true; c.hidden = false; void c.offsetWidth; c.classList.add('open')
    if (state.shot) decorate(state.shot)
    renderGuide()
    setTimeout(function () { ($('certNext').hidden ? $('certClose') : $('certNext')).focus() }, 80)
  }
  function closeCert(quiet) {
    var c = $('cert'); state.cert = false; c.classList.remove('open')
    setTimeout(function () { if (!state.cert) c.hidden = true }, still ? 0 : 450)
    if (!quiet) { if (state.shot) decorate(state.shot); renderGuide() }
  }
  function certNext() {
    state.step = Math.min(state.step + 1, TOUR.length - 1)
    closeCert(true); go(step().screen)
  }
  $('certClose').addEventListener('click', function () { closeCert() })
  $('certNext').addEventListener('click', certNext)
  $('cert').addEventListener('click', function (e) { if (e.target === this) closeCert() })

  /* ---------- go to palette ---------- */
  var pal = $('palette'), palQ = $('palQ'), palList = $('palList'), palSel = 0, palItems = []
  var ORDER = ['Technician', 'Lab', 'Quality', 'Customers', 'Sales', 'Records', 'Operations', 'Communication', 'Company']
  function palRender() {
    var q = palQ.value.trim().toLowerCase()
    palItems = Object.keys(S).filter(function (id) { var s = S[id]; return !s.pending && (!q || (s.title + ' ' + s.group).toLowerCase().indexOf(q) >= 0) })
      .sort(function (a, b) { return ORDER.indexOf(S[a].group) - ORDER.indexOf(S[b].group) || S[a].title.localeCompare(S[b].title) })
    palSel = Math.min(palSel, Math.max(0, palItems.length - 1))
    palList.innerHTML = palItems.map(function (id, i) {
      return '<li role="option" data-id="' + id + '" aria-selected="' + (i === palSel) + '"' + (id === state.screen ? ' class="cur"' : '') + '><span>' + S[id].title + '</span><small>' + S[id].group + '</small></li>'
    }).join('')
  }
  function palOpen() { pal.hidden = false; palQ.value = ''; palSel = 0; palRender(); setTimeout(function () { palQ.focus() }, 10) }
  function palClose() { pal.hidden = true }
  function palPick(id) { palClose(); if (id) go(id) }
  $('btnGo').addEventListener('click', palOpen)
  palQ.addEventListener('input', function () { palSel = 0; palRender() })
  palList.addEventListener('click', function (e) { var li = e.target.closest('li'); if (li) palPick(li.dataset.id) })
  palList.addEventListener('mousemove', function (e) {
    var li = e.target.closest('li'); if (!li) return
    var i = palItems.indexOf(li.dataset.id); if (i !== palSel) { palSel = i; palList.querySelectorAll('li').forEach(function (n, j) { n.setAttribute('aria-selected', j === i) }) }
  })
  pal.addEventListener('click', function (e) { if (e.target === pal) palClose() })
  palQ.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); palSel = (palSel + (e.key === 'ArrowDown' ? 1 : -1) + palItems.length) % palItems.length; palRender()
      var cur = palList.children[palSel]; if (cur) cur.scrollIntoView({ block: 'nearest' })
    } else if (e.key === 'Enter') { e.preventDefault(); palPick(palItems[palSel]) }
  })

  /* ---------- top bar ---------- */
  $('btnBack').addEventListener('click', function () {
    if (state.cert) return closeCert()
    if (state.depth > 0) history.back(); else go(D.start, { rev: true })
  })
  $('btnHome').addEventListener('click', function () { go(D.start, { rev: true }) })
  $('btnTheme').addEventListener('click', function (e) {
    var t = theme() === 'light' ? 'dark' : 'light'
    FX.ripple(e.clientX, e.clientY)
    var shot = state.shot
    var apply = function () {
      root.dataset.theme = t
      try { localStorage.setItem('metraslate-theme', t) } catch (err) {}
      var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'light' ? '#f6f6f8' : '#000000'
      if (shot) { var im = shot.querySelector('img'); if (im) im.src = src(shot.dataset.id, t); shot.classList.remove('theme-in'); void shot.offsetWidth; shot.classList.add('theme-in') }
      certTheme()
      if (state.screen) preloadNext(state.screen)
    }
    if (shot) preload(shot.dataset.id, t).then(apply); else apply()
  })
  addEventListener('popstate', function () {
    var id = (location.hash || '').slice(1)
    state.depth = Math.max(0, state.depth - 1)
    if (state.cert) closeCert(true)
    if (S[id]) go(id, { push: false, rev: true })
    else go(D.start, { push: false, rev: true })
  })

  /* ---------- keys ---------- */
  addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); pal.hidden ? palOpen() : palClose(); return }
    if (e.key === 'Escape') {
      if (!pal.hidden) return palClose()
      if (state.cert) return closeCert()
      if (!$('finish').hidden) return explore()
      return
    }
    var tag = (e.target && e.target.tagName) || ''
    if (/INPUT|TEXTAREA/.test(tag) || !pal.hidden || !$('intro').hidden && !$('intro').classList.contains('out')) return
    if (state.mode === 'tour' && e.key === 'ArrowRight') $('guideNext').click()
    if (state.mode === 'tour' && e.key === 'ArrowLeft' && !$('guidePrev').hidden) $('guidePrev').click()
  })

  /* ---------- toast ---------- */
  var tt = 0
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('on')
    clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('on') }, 2200)
  }

  /* ---------- start ---------- */
  var first = (location.hash || '').slice(1)
  var start = S[first] ? first : D.start
  history.replaceState({ demo: start }, '', '#' + start)
  preload(start).then(function () {
    go(start, { push: false })
    requestAnimationFrame(function () { document.body.classList.add('ready'); layout() })
  })
  if (S[first]) { $('intro').hidden = true; $('intro').classList.add('out') }
  else setTimeout(function () { var f = firstStart(); if (f) f.focus() }, 60)
  // hidden helper for checking hotspot placement: add ?spots to the address
  if (/[?&]spots\b/.test(location.search)) document.body.classList.add('show-spots')
})()
