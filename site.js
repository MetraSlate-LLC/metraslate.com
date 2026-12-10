// Theme switch: dark is the default; a choice made here is saved and wins from then on.
(function () {
  var root = document.documentElement
  var btn = document.querySelector('.theme-toggle')
  function apply(t) {
    root.dataset.theme = t
    var m = document.querySelector('meta[name="theme-color"]')
    if (m) m.content = t === 'light' ? '#f6f6f8' : '#000000'
    if (btn) btn.setAttribute('aria-label', t === 'light' ? 'Switch to dark mode' : 'Switch to light mode')
  }
  apply(root.dataset.theme === 'light' ? 'light' : 'dark')
  if (btn) btn.addEventListener('click', function () {
    var t = root.dataset.theme === 'light' ? 'dark' : 'light'
    try { localStorage.setItem('metraslate-theme', t) } catch (e) {}
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches
    if (document.startViewTransition && !still) document.startViewTransition(function () { apply(t) })
    else apply(t)
  })

  // A "Book a ... demo" button preselects that product in the form.
  document.querySelectorAll('[data-product]').forEach(function (a) {
    a.addEventListener('click', function () {
      var s = document.getElementById('f-product')
      if (s) s.value = a.getAttribute('data-product')
    })
  })

  // Demo request: posts to the same endpoint the current site uses; falls back to email.
  var form = document.getElementById('demo-form')
  if (!form) return
  var status = document.getElementById('form-status')
  var ENDPOINT = 'https://console.staging.metraslate.com/site-demo-request'
  function say(msg, cls) { status.textContent = msg; status.className = 'form-status ' + (cls || '') }
  function mailto(d) {
    var body = 'Name: ' + d.name + '\nCompany: ' + d.company + '\nEmail: ' + d.email + '\nPhone: ' + d.phone + '\nInterested in: ' + d.labType + '\n\n' + d.heard
    return 'mailto:hello@metraslate.com?subject=' + encodeURIComponent('Demo request: ' + d.company) + '&body=' + encodeURIComponent(body)
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault()
    var f = form.elements, bad = null
    ;['name', 'company', 'email'].forEach(function (k) {
      var el = f[k], ok = el.value.trim() !== '' && (k !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()))
      el.setAttribute('aria-invalid', ok ? 'false' : 'true')
      if (!ok && !bad) bad = el
    })
    if (bad) { say('Please add your name, company and a work email.', 'err'); bad.focus(); return }
    var notes = f.notes.value.trim()
    var d = {
      name: f.name.value.trim(), company: f.company.value.trim(), email: f.email.value.trim(),
      phone: f.phone.value.trim(), labType: f.product.value, instrumentsAYear: '',
      heard: ('Product interest: ' + f.product.value + (notes ? '\nWants to see: ' + notes : '')).slice(0, 1000),
      website: f.website.value
    }
    var button = form.querySelector('button[type=submit]')
    button.disabled = true
    say('Sending…')
    fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(d) })
      .then(function (r) {
        if (r.ok) { form.reset(); say('Thanks. We will be in touch shortly to set up a time.', 'ok'); return }
        return r.json().catch(function () { return {} }).then(function (j) {
          if (r.status === 422 && j && j.error) { say(j.error, 'err'); return }
          throw new Error('send failed')
        })
      })
      .catch(function () {
        say('We could not send that from here, so your email app is opening with the request filled in.', 'err')
        window.location.href = mailto(d)
      })
      .finally(function () { button.disabled = false })
  })
})()

// Motion: sections rise in as they scroll into view, the hero screen settles flat, cards follow the pointer.
(function () {
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches
  var nav = document.querySelector('.nav')
  function onScroll() { if (nav) nav.classList.toggle('scrolled', window.scrollY > 8) }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll()
  if (still) return

  // Reveal: only things below the fold are hidden first, so nothing on screen blinks.
  var sel = '.section h2,.section .sub,.section .rule,.section-logo,.product,.flow li,.feature-copy,.feature .shot,.mini,.st,.tool-grid .c,.pair .shot,.band,.split > *,.trust-grid .c,.pub,.demo-form,.welcome,.footer-top > *'
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } })
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 })
    document.querySelectorAll(sel).forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) return
      var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.matches(sel) })
      el.style.setProperty('--d', (Math.max(0, sibs.indexOf(el)) % 6) * 0.08 + 's')
      el.classList.add('rv'); io.observe(el)
    })
  }

  // The hero screen starts tilted back and flattens as you scroll to it.
  var frame = document.querySelector('.hero .shot .frame'), ticking = false
  function tilt() {
    ticking = false
    if (!frame) return
    var r = frame.getBoundingClientRect(), vh = window.innerHeight
    var p = Math.min(1, Math.max(0, (r.top - vh * 0.25) / (vh * 0.6)))
    frame.style.setProperty('--tilt', p.toFixed(3))
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(tilt) } }, { passive: true })
  window.addEventListener('resize', tilt); tilt()

  // The flow line runs the width of the steps.
  var flow = document.querySelector('.flow')
  function width() { if (flow) flow.style.setProperty('--w', flow.offsetWidth + 'px') }
  window.addEventListener('resize', width); width()

  // Cards light up under the pointer.
  document.querySelectorAll('.product,.flow li,.st,.tool-grid .c,.trust-grid .c,.pub,.mini').forEach(function (c) {
    c.classList.add('glow')
    c.addEventListener('pointermove', function (e) {
      var r = c.getBoundingClientRect()
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px')
    })
  })

  // A soft light follows the pointer across the honeycomb behind the page.
  var hc = document.querySelector('.hc-bg'), lit = false, px = 0, py = 0
  if (hc && window.matchMedia('(pointer:fine)').matches) {
    window.addEventListener('pointermove', function (e) {
      px = e.clientX; py = e.clientY
      if (!lit) { lit = true; requestAnimationFrame(function () { lit = false; hc.style.setProperty('--px', px + 'px'); hc.style.setProperty('--py', py + 'px') }) }
    }, { passive: true })
  }
})()
