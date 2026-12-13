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

  // The Products menu in the header: a tap or click opens it; Escape, a pick or a click elsewhere closes it.
  var prod = document.querySelector('.nav-prod')
  if (prod) {
    var pb = prod.querySelector('.nav-prod-btn')
    var setOpen = function (o) { prod.classList.toggle('open', o); pb.setAttribute('aria-expanded', o ? 'true' : 'false') }
    pb.addEventListener('click', function (ev) { ev.stopPropagation(); setOpen(!prod.classList.contains('open')) })
    prod.querySelectorAll('.nav-prod-menu a').forEach(function (a) { a.addEventListener('click', function () { setOpen(false); a.blur() }) })
    document.addEventListener('click', function (ev) { if (!prod.contains(ev.target)) setOpen(false) })
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && prod.classList.contains('open')) { setOpen(false); pb.focus() } })
  }

  // A product's "Join the ... waitlist" button preselects that product in the form.
  document.querySelectorAll('[data-product]').forEach(function (a) {
    a.addEventListener('click', function () {
      var s = document.getElementById('f-product')
      if (s) s.value = a.getAttribute('data-product')
    })
  })

  // Waitlist sign-up: posts to the endpoint the site's demo requests already use; falls back to email.
  var form = document.getElementById('demo-form')
  if (!form) return
  var status = document.getElementById('form-status')
  var ENDPOINT = 'https://console.staging.metraslate.com/site-demo-request'
  function say(msg, cls) { status.textContent = msg; status.className = 'form-status ' + (cls || '') }
  function mailto(d) {
    var body = 'Name: ' + d.name + '\nCompany: ' + d.company + '\nEmail: ' + d.email + '\nPhone: ' + d.phone + '\nInterested in: ' + d.labType + '\n\n' + d.heard
    return 'mailto:hello@metraslate.com?subject=' + encodeURIComponent('Waitlist: ' + d.company) + '&body=' + encodeURIComponent(body)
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
    var notes = f.notes.value.trim(), wantsDemo = f.demo ? f.demo.checked : false
    var d = {
      name: f.name.value.trim(), company: f.company.value.trim(), email: f.email.value.trim(),
      phone: f.phone.value.trim(), labType: f.product.value, instrumentsAYear: '',
      heard: ('Waitlist sign-up\nProduct interest: ' + f.product.value + '\nScheduled demo: ' + (wantsDemo ? 'Yes' : 'No') + (notes ? '\nNotes: ' + notes : '')).slice(0, 1000),
      website: f.website.value
    }
    var button = form.querySelector('button[type=submit]')
    button.disabled = true
    say('Sending…')
    fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(d) })
      .then(function (r) {
        if (r.ok) { form.reset(); say(wantsDemo ? 'You are on the waitlist. We will contact you when there is availability to schedule your demo, in the order sign-ups were received.' : 'You are on the waitlist. Thank you.', 'ok'); return }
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
;(function () {
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches
  var nav = document.querySelector('.nav')
  function onScroll() { if (nav) nav.classList.toggle('scrolled', window.scrollY > 8) }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll()
  if (still) return

  // Reveal: only things below the fold are hidden first, so nothing on screen blinks.
  var sel = '.section h2,.section .sub,.section .rule,.section-logo,.product,.flow li,.feature-copy,.feature .shot,.mini,.st,.tool-grid .c,.pair .shot,.band,.split > *,.trust-grid .c,.pub,.demo-form,.welcome,.footer-top > *,.ml-col'
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } })
    }, { rootMargin: '0px 0px 6% 0px', threshold: 0 })
    document.querySelectorAll(sel).forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) return
      var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.matches(sel) })
      el.style.setProperty('--d', (Math.max(0, sibs.indexOf(el)) % 6) * 0.05 + 's')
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

// Capabilities: product tabs, search across the list, and fold or open every area.
;(function () {
  var sec = document.getElementById('capabilities')
  if (!sec) return
  sec.classList.add('js-cap')
  var tabs = [].slice.call(sec.querySelectorAll('[role=tab]')), panels = [].slice.call(sec.querySelectorAll('.cap-panel'))
  var q = document.getElementById('cap-q'), hits = document.getElementById('cap-hits'), fold = document.getElementById('cap-fold')
  var areas = [].slice.call(sec.querySelectorAll('.cap-area'))
  var narrow = window.matchMedia('(max-width:700px)').matches || document.body.classList.contains('cap-clean')
  if (narrow) areas.forEach(function (d) { d.open = false })
  function syncFold() { if (!fold) return; var any = areas.some(function (d) { return !d.hidden && d.open && !d.closest('[hidden]') }); fold.textContent = any ? 'Collapse all' : 'Open all' }
  function select(k, focus) {
    tabs.forEach(function (t) { var on = t.dataset.cap === k; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus() })
    panels.forEach(function (p) { p.hidden = p.dataset.cap !== k })
    syncFold()
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(t.dataset.cap) })
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
      if (d) { e.preventDefault(); select(tabs[(i + d + tabs.length) % tabs.length].dataset.cap, true) }
    })
  })
  sec.querySelectorAll('.cap-go').forEach(function (b) { b.addEventListener('click', function () { select(b.dataset.go, true); sec.scrollIntoView({ behavior: 'smooth', block: 'start' }) }) })
  if (fold) fold.addEventListener('click', function () {
    var open = fold.textContent === 'Open all'
    areas.forEach(function (d) { if (!d.closest('[hidden]')) d.open = open })
    syncFold()
  })
  areas.forEach(function (d) { d.addEventListener('toggle', syncFold) })
  // search: every product at once; each tab shows how many of its capabilities match
  var items = [].slice.call(sec.querySelectorAll('.cap-area li')).map(function (li) {
    return { li: li, b: li.querySelector('b'), s: li.querySelector('span'), bt: li.querySelector('b').textContent, st: li.querySelector('span').textContent, area: li.closest('.cap-area').querySelector('.cap-area-name').textContent, text: (li.closest('.cap-area').querySelector('.cap-area-name').textContent + ' ' + li.textContent).toLowerCase() }
  })
  var asset = sec.querySelector('#cap-asset')
  function mark(el, txt, words) {
    if (!words.length) { el.textContent = txt; return }
    var re = new RegExp('(' + words.map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }).join('|') + ')', 'gi')
    el.textContent = ''
    txt.split(re).forEach(function (part, i) {
      if (i % 2) { var m = document.createElement('mark'); m.textContent = part; el.appendChild(m) } else if (part) el.appendChild(document.createTextNode(part))
    })
  }
  var timer = 0, only = null
  function run() {
    var words = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
    var on = words.length || only
    var per = {}
    items.forEach(function (it) {
      var ok = words.every(function (w) { return it.text.indexOf(w) !== -1 }) && (!only || only.a.indexOf(it.area) !== -1 || only.n.indexOf(it.bt) !== -1)
      it.li.hidden = !ok
      mark(it.b, it.bt, ok ? words : []); mark(it.s, it.st, ok ? words : [])
      if (ok) { var k = it.li.closest('.cap-panel').dataset.cap; per[k] = (per[k] || 0) + 1 }
    })
    areas.forEach(function (d) {
      var shown = d.querySelectorAll('li:not([hidden])').length
      d.hidden = shown === 0
      if (on && shown) d.open = true
      d.querySelector('.cap-area-n').textContent = on ? shown + ' of ' + d.querySelectorAll('li').length : d.querySelectorAll('li').length
    })
    tabs.forEach(function (t) {
      var k = t.dataset.cap, n = t.querySelector('.cap-tab-n')
      var c = (per[k] || 0) + (k === 'standard' ? per.asset || 0 : 0)
      n.textContent = on ? c : n.dataset.total
    })
    panels.forEach(function (p) {
      var none = p.querySelector('.cap-empty')
      var any = p.querySelectorAll('li:not([hidden])').length
      var inh = p.dataset.cap === 'standard' ? per.asset || 0 : 0
      if (!any && on) { if (!none) { none = document.createElement('p'); none.className = 'cap-empty'; p.appendChild(none) } none.textContent = inh ? 'Standard by MetraSlate includes all ' + inh + ' of these through Asset by MetraSlate. Open the Asset by MetraSlate tab to see them.' : 'No ' + p.querySelector('.cap-panel-title').textContent + ' capability matches “' + q.value.trim() + '”.' }
      else if (none) none.remove()
    })
    var total = Object.keys(per).reduce(function (a, k) { return a + per[k] }, 0)
    if (hits) hits.textContent = on ? (only && !words.length ? only.t + ': ' + total : total + (total === 1 ? ' match' : ' matches')) : ''
    // land on a tab that has matches when the open one has none
    var cur = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true' })[0].dataset.cap
    if (on && !per[cur]) { var k2 = ['standard', 'asset', 'omnical'].filter(function (k) { return per[k] })[0]; if (k2) select(k2) }
    if (narrow && !on) areas.forEach(function (d) { d.open = false })
    syncFold()
  }
  if (!q) { select('standard'); return }
  var ph = q.placeholder
  q.addEventListener('input', function () { only = null; q.placeholder = ph; clearTimeout(timer); timer = setTimeout(run, 90) })
  // platform cards open their part of the list
  document.querySelectorAll('[data-cap-f]').forEach(function (b) {
    b.addEventListener('click', function () {
      only = JSON.parse(b.dataset.capF); q.value = ''; q.placeholder = 'Showing ' + only.t + '. Type to search everything'; clearTimeout(timer); run()
      sec.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  })
  select('standard')
})()

// Menu for phones and tablets: below the width where the header links fit, a labeled Menu button opens a
// full-screen sheet with every link the header carries. The page stays where it was while the sheet is open.
;(function () {
  var nav = document.querySelector('.nav'), links = document.querySelector('.nav-links'), end = document.querySelector('.nav-end')
  if (!nav || !links || !end) return
  var here = location.pathname.split('/').pop() || 'index.html'
  links.querySelectorAll('a[href]').forEach(function (a) {
    var h = a.getAttribute('href').split('#')[0]
    if (h && h === here && a.getAttribute('href').indexOf('#') < 0) { a.setAttribute('aria-current', 'page'); var p = a.closest('.nav-prod'); if (p) p.classList.add('here') }
  })
  var btn = document.createElement('button')
  btn.type = 'button'; btn.className = 'nav-menu-btn'
  btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'nav-sheet')
  btn.innerHTML = '<span class="nmb-i" aria-hidden="true"><i></i><i></i></span><span class="nmb-t">Menu</span>'
  end.appendChild(btn)
  var sheet = document.createElement('div')
  sheet.className = 'nav-sheet'; sheet.id = 'nav-sheet'; sheet.setAttribute('aria-label', 'Menu'); sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true')
  var html = '<div class="wrap ns-in">'
  var prods = links.querySelectorAll('.nav-prod-menu a.np')
  if (prods.length) {
    html += '<p class="ns-k">Products</p><ul class="ns-prods">'
    prods.forEach(function (a) { html += '<li><a href="' + a.getAttribute('href') + '"' + (a.getAttribute('aria-current') ? ' aria-current="page"' : '') + '>' + a.innerHTML + '</a></li>' })
    html += '</ul>'
  }
  html += '<p class="ns-k">MetraSlate</p><ul class="ns-pages">'
  links.querySelectorAll(':scope > a').forEach(function (a) { html += '<li><a href="' + a.getAttribute('href') + '"' + (a.getAttribute('aria-current') ? ' aria-current="page"' : '') + '>' + a.textContent + '<i aria-hidden="true">→</i></a></li>' })
  html += '<li><a href="' + (document.querySelector('.footer-links a[href*="survey"]') || { getAttribute: function () { return 'survey/' } }).getAttribute('href') + '">Industry survey<i aria-hidden="true">→</i></a></li></ul>'
  var cta = end.querySelector('.btn-primary')
  if (cta) html += '<a class="btn btn-primary btn-lg ns-cta" href="' + cta.getAttribute('href') + '">' + cta.innerHTML + '</a>'
  sheet.innerHTML = html + '</div>'
  document.body.appendChild(sheet)
  var root = document.documentElement, y = 0, open = false
  function setOpen(o) {
    if (o === open) return
    open = o
    if (o) {
      y = window.scrollY
      document.body.style.top = -y + 'px'
      root.classList.add('nav-open')
    } else {
      root.classList.remove('nav-open')
      document.body.style.top = ''
      var prev = root.style.scrollBehavior; root.style.scrollBehavior = 'auto'
      window.scrollTo(0, y); root.style.scrollBehavior = prev
    }
    btn.setAttribute('aria-expanded', o ? 'true' : 'false')
    btn.querySelector('.nmb-t').textContent = o ? 'Close' : 'Menu'
  }
  btn.addEventListener('click', function () { setOpen(!open) })
  sheet.addEventListener('click', function (ev) {
    var a = ev.target.closest('a'); if (!a) return
    setOpen(false)
  })
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && open) { setOpen(false); btn.focus() } })
  window.addEventListener('resize', function () { if (window.innerWidth > 1100 && open) setOpen(false) })
})()

// Live software screens shown in place (the tool crib, the employee app): each frame loads when it nears the
// screen, is scaled to fit its box, and follows the site's light and dark setting.
;(function () {
  var boxes = document.querySelectorAll('.rd-live .li-box')
  if (!boxes.length) return
  var root = document.documentElement
  function mode() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark' }
  function fit(box) {
    var f = box.querySelector('iframe'); if (!f) return
    var w = +box.getAttribute('data-w') || 1904
    f.style.transform = 'scale(' + (box.clientWidth / w) + ')'
  }
  function load(box) {
    var f = box.querySelector('iframe'); if (!f || f.src) return
    f.src = f.getAttribute('data-src') + '?mode=' + mode()
    fit(box)
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { load(e.target); io.unobserve(e.target) } }) }, { rootMargin: '400px 0px' })
    boxes.forEach(function (b) { io.observe(b) })
  } else boxes.forEach(load)
  if ('ResizeObserver' in window) { var ro = new ResizeObserver(function (es) { es.forEach(function (e) { fit(e.target) }) }); boxes.forEach(function (b) { ro.observe(b) }) }
  else window.addEventListener('resize', function () { boxes.forEach(fit) })
  new MutationObserver(function () {
    boxes.forEach(function (b) { var f = b.querySelector('iframe'); if (f && f.src) f.src = f.getAttribute('data-src') + '?mode=' + mode() })
  }).observe(root, { attributes: true, attributeFilter: ['data-theme'] })
})()

/* has-portal: the waitlist form opens in the pop-up portal, so its section shows one button */
;(function(){
  try{ if (typeof HTMLDialogElement === 'function' && document.getElementById('demo-form')) document.documentElement.classList.add('has-portal'); }catch(e){}
})();

/* links like standard.html#business-intelligence open that See more card */
;(function(){
  function openFromHash(){
    var id = decodeURIComponent((location.hash || '').slice(1));
    if (!id) return;
    var d = document.getElementById(id);
    if (!d || d.tagName !== 'DETAILS') return;
    d.open = true;
    requestAnimationFrame(function(){
      d.scrollIntoView({block:'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
      d.classList.remove('flash'); void d.offsetWidth; d.classList.add('flash');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', openFromHash); else openFromHash();
  window.addEventListener('hashchange', openFromHash);
})();

/* tabs on product pages; without script every panel shows */
;(function(){
  document.querySelectorAll('.feat-tabs').forEach(function(box){
    var tabs = Array.prototype.slice.call(box.querySelectorAll('.rtabs [role=tab]'));
    var panels = Array.prototype.slice.call(box.querySelectorAll('[role=tabpanel]'));
    if (!tabs.length) return;
    box.classList.add('js-tabs');
    function pick(i, focus){
      tabs.forEach(function(t, j){ t.setAttribute('aria-selected', j === i ? 'true' : 'false'); t.tabIndex = j === i ? 0 : -1; });
      panels.forEach(function(p, j){ if (j === i) p.removeAttribute('data-hidden'); else p.setAttribute('data-hidden', ''); });
      if (focus) tabs[i].focus();
      var f = panels[i] && panels[i].querySelector('.li-box');
      if (f) window.dispatchEvent(new Event('resize'));
    }
    tabs.forEach(function(t, i){
      t.addEventListener('click', function(){ pick(i); });
      t.addEventListener('keydown', function(e){
        if (e.key === 'ArrowRight') pick((i + 1) % tabs.length, true);
        if (e.key === 'ArrowLeft') pick((i - 1 + tabs.length) % tabs.length, true);
      });
    });
    pick(0);
  });
})();
