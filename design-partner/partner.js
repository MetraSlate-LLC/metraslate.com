// Design partnership application: posts to the same endpoint as the waitlist, so it creates the lead and
// sends the notice the same way. Falls back to email when it cannot reach the endpoint.
;(function () {
  var form = document.getElementById('dp-form')
  if (!form) return
  var status = document.getElementById('form-status')
  var ENDPOINT = 'https://console.staging.metraslate.com/site-demo-request'
  var kind = form.getAttribute('data-kind'), product = form.getAttribute('data-product')
  function say(msg, cls) { status.textContent = msg; status.className = 'form-status ' + (cls || '') }
  function answers() {
    var out = []
    form.querySelectorAll('[data-q]').forEach(function (el) {
      var v = el.value.trim()
      if (v) out.push(el.getAttribute('data-q') + ': ' + v)
    })
    return out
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
    var d = {
      name: f.name.value.trim(), company: f.company.value.trim(), email: f.email.value.trim(),
      phone: f.phone.value.trim(), labType: 'Design partnership: ' + kind,
      instrumentsAYear: f.volume ? f.volume.value : '',
      heard: ('Design partnership application\nProduct: ' + product + '\n' + answers().join('\n')).slice(0, 1000),
      website: f.website.value
    }
    var button = form.querySelector('button[type=submit]')
    button.disabled = true
    say('Sending…')
    fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(d) })
      .then(function (r) {
        if (r.ok) { form.reset(); say('Thank you. Your application for a ' + product + ' design partnership is in, and we will follow up with you directly.', 'ok'); return }
        return r.json().catch(function () { return {} }).then(function (j) {
          if (r.status === 422 && j && j.error) { say(j.error, 'err'); return }
          throw new Error('send failed')
        })
      })
      .catch(function () {
        say('We could not send that from here, so your email app is opening with the application filled in.', 'err')
        var body = 'Name: ' + d.name + '\nCompany: ' + d.company + '\nEmail: ' + d.email + '\nPhone: ' + d.phone + '\n\n' + d.heard
        window.location.href = 'mailto:hello@metraslate.com?subject=' + encodeURIComponent('Design partnership (' + kind + '): ' + d.company) + '&body=' + encodeURIComponent(body)
      })
      .finally(function () { button.disabled = false })
  })
})()
