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
    apply(t)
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
