// The sample search and the sample due list on the Metrologistics by MetraSlate page. Everything here is made up and nothing is sent.
;(function () {
  var box = document.getElementById('levels'); if (!box) return
  var all = function (s, r) { return [].slice.call((r || box).querySelectorAll(s)) }, list = box.querySelector('.mt-list'), empty = list.querySelector('.mt-empty'), mail = box.querySelector('.mt-mail'), rule = mail.textContent
  function choose(key, then) { var b = all('[data-' + key + ']'); b.forEach(function (x) { x.addEventListener('click', function () { b.forEach(function (y) { y.classList.toggle('on', y === x); y.setAttribute('aria-pressed', y === x) }); then(x.dataset[key]) }) }) }
  choose('who', function (v) { box.classList.toggle('is-paid', v === 'paid') })
  choose('show', function (v) { box.classList.toggle('acc-only', v === 'accredited') })
  all('[data-ask]').forEach(function (b) { b.addEventListener('click', function () {
    var on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.textContent = on ? 'Requested' : 'Request a quote'; mail.textContent = on ? 'This is a sample, so nothing was sent. The request would go to the lab by email.' : rule
  }) })
  all('[data-bid]').forEach(function (b) { var row; b.addEventListener('click', function () {
    var li = b.closest('li')
    if (row) { row.remove(); row = null; b.textContent = 'Add to your bid' } else { row = document.createElement('span'); row.className = 'mt-in'; row.textContent = li.querySelector('b').textContent; row.appendChild(li.querySelector('.mt-tag').cloneNode(true)); list.appendChild(row); b.textContent = 'Remove from your bid' }
    empty.hidden = !!list.querySelector('.mt-in')
  }) })
  all('.mt-due li').forEach(function (li) {
    var s = li.querySelector('select'), b = li.querySelector('[data-pick]'), l = li.querySelector('.mt-sug')
    function say(on) { li.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Chosen' : 'Choose this lab'; l.textContent = s.selectedIndex ? 'Your pick' : 'Suggested lab' }
    s.addEventListener('change', function () { say(false) }); b.addEventListener('click', function () { say(!li.classList.contains('on')) }); say(false)
  })
})()
