// "Add your lab": the form a calibration lab fills in to be listed in Metrologistics by MetraSlate.
// It does not send yet: it says so, and shows how the listing would read. Going live needs a place for listings to land.
;(function () {
  if (!window.HTMLDialogElement || !document.querySelector('[data-add-lab]')) return
  var STATES = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA PR RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ')
  var dlg = document.createElement('dialog'), opener = null
  dlg.className = 'portal addlab'; dlg.setAttribute('aria-labelledby', 'al-title')
  function field(id, label, attrs, opt) { return '<div class="field"><label for="al-' + id + '">' + label + (opt ? ' <span class="opt">optional</span>' : '') + '</label><input id="al-' + id + '" name="' + id + '" maxlength="200" ' + attrs + (opt ? '' : ' required') + '></div>' }
  dlg.innerHTML = '<button class="portal-close" type="button" aria-label="Close and go back to the page"><span aria-hidden="true">×</span></button><div class="portal-body">' +
    '<div class="al-ask"><p class="kick">Metrologistics by MetraSlate</p><h2 id="al-title">Add your lab</h2>' +
    '<p class="sub">Being listed is free. Until we check it against your scope, your lab will read “Submitted by the lab, not yet verified”.</p>' +
    '<form class="c demo-form" novalidate>' +
    field('lab', 'Lab name', 'autocomplete="organization"') + field('name', 'Contact name', 'autocomplete="name"') +
    '<div class="field wide"><label for="al-email">Contact email</label><input id="al-email" name="email" type="email" autocomplete="email" maxlength="200" required></div>' +
    field('city', 'City', 'autocomplete="address-level2"') +
    '<div class="field"><label for="al-state">State</label><select id="al-state" name="state" autocomplete="address-level1" required><option value="">Choose</option>' + STATES.map(function (s) { return '<option>' + s + '</option>' }).join('') + '</select></div>' +
    field('body', 'Accreditation body', 'autocomplete="off"') + field('cert', 'Certificate number', 'autocomplete="off"') +
    '<div class="field wide"><label for="al-scope">Link to your scope <span class="opt">optional</span></label><input id="al-scope" name="scope" type="url" inputmode="url" maxlength="400" placeholder="https://"></div>' +
    '<fieldset class="wide al-how"><legend>How do you take quote requests?</legend><label><input type="radio" name="how" value="email" checked> Email</label><label><input type="radio" name="how" value="phone"> Phone</label></fieldset>' +
    '<div class="field wide"><label for="al-quote" class="al-ql">Email for quote requests</label><input id="al-quote" name="quote" type="email" maxlength="200" required></div>' +
    '<div class="wide form-foot"><button class="btn btn-primary btn-lg" type="submit">Add your lab</button><p class="form-status" role="status" aria-live="polite"></p></div></form></div>' +
    '<div class="al-done" hidden><h2 tabindex="-1">This is a preview, so nothing was sent or saved</h2><p class="sub">Once this page is live, your lab would show like this.</p><div class="c al-card"><b></b><span class="al-where"></span><span class="al-acc"></span><span class="al-tag">Submitted by the lab, not yet verified</span></div></div>' +
    '<button class="portal-back btn btn-ghost" type="button">Back to the page</button></div>'
  document.body.appendChild(dlg)
  var $ = function (s) { return dlg.querySelector(s) }, form = $('form'), f = form.elements, status = $('.form-status'), done = $('.al-done'), ask = $('.al-ask')
  function say(t) { status.textContent = t; status.className = 'form-status' + (t ? ' err' : '') }
  function open(e) { opener = e.currentTarget; ask.hidden = false; done.hidden = true; say(''); dlg.showModal(); dlg.scrollTop = 0; document.body.classList.add('portal-open') }
  function close() { dlg.close() }
  dlg.addEventListener('close', function () { document.body.classList.remove('portal-open'); if (opener) opener.focus({ preventScroll: true }) })
  dlg.addEventListener('click', function (e) { if (e.target === dlg) close() })
  $('.portal-close').addEventListener('click', close); $('.portal-back').addEventListener('click', close)
  document.querySelectorAll('[data-add-lab]').forEach(function (b) { b.addEventListener('click', open) })
  form.addEventListener('change', function (e) {
    if (e.target.name !== 'how') return
    var phone = f.how.value === 'phone'; $('.al-ql').textContent = phone ? 'Phone for quote requests' : 'Email for quote requests'; f.quote.type = phone ? 'tel' : 'email'; f.quote.value = ''
  })
  function good(el) {
    var v = el.value.trim(); if (!v) return !el.required
    if (el.type === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
    if (el.type === 'tel') return v.replace(/\D/g, '').length >= 10
    if (el.type === 'url') return /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(v)
    return true
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault(); var bad = null
    ;[].forEach.call(f, function (el) { if (!el.name || el.type === 'radio') return; var ok = good(el); el.setAttribute('aria-invalid', ok ? 'false' : 'true'); if (!ok && !bad) bad = el })
    if (bad) { say(bad.value.trim() ? 'Please check the field marked in red.' : 'Please fill in the fields marked in red.'); bad.focus(); return }
    var v = function (k) { return f[k].value.trim() }
    $('.al-card b').textContent = v('lab'); $('.al-where').textContent = v('city') + ', ' + v('state'); $('.al-acc').textContent = v('body') + ' certificate ' + v('cert')
    ask.hidden = true; done.hidden = false; dlg.scrollTop = 0; done.querySelector('h2').focus({ preventScroll: true })
  })
})()
