// The MetraSlate survey, carried natively from its Google Form.
// Every item below is the form's own wording, in form order. Answers post to the
// form's formResponse endpoint, so they land in the same responses sheet.
;(function (global) {
  'use strict'

  var FORM_ID = '1FAIpQLSf6icnuRmwt5dIeiUfVkXBX-LdGCE4wFGbIpzdQ2weW5vcotw'
  var ENDPOINT = 'https://docs.google.com/forms/d/e/' + FORM_ID + '/formResponse'
  var SUBMIT = 'submit'

  // Sections in form order. Section 0 is the start; each page break begins the next.
  // Options are "text" or ["text", target], where target is a section index or "submit".
  var SECTIONS = [
    // section 0
    {"id": null, "title": "How calibration work gets done: a MetraSlate survey", "questions": [
      {"id": "1926336185", "type": "radio", "title": "Would you like to take part?", "entry": "525032956", "req": true, "options": [["Yes", 1], ["No", "submit"]]}
    ]},
    // section 1
    {"id": "1919678267", "title": "About your work", "questions": [
      {"id": "1230120906", "type": "radio", "title": "Do you work for a calibration laboratory?", "entry": "1721612282", "req": true, "options": [["Yes", 3], ["No", 2]]}
    ]},
    // section 2
    {"id": "14714507", "title": "Calibration at your organization", "questions": [
      {"id": "26939042", "type": "radio", "title": "Does your organization have a calibration program or equipment that needs to be calibrated?", "entry": "885262973", "req": true, "options": [["Yes", 8], ["No", 9]]}
    ]},
    // section 3
    {"id": "1436520637", "title": "Your laboratory", "questions": [
      {"id": "549521205", "type": "radio", "title": "Which best describes your role?", "entry": "1116622553", "options": ["Staff or specialist", "Supervisor or team lead", "Manager", "Regional leader", "Director", "Executive or owner", "Other", "Prefer not to answer"]},
      {"id": "601229819", "type": "radio", "title": "About how many people work at your laboratory?", "entry": "1163245199", "options": ["1 to 5", "6 to 20", "21 to 50", "51 to 100", "More than 100", "Not sure"]},
      {"id": "2015696284", "type": "radio", "title": "Is your laboratory accredited to ISO/IEC 17025?", "entry": "1560385652", "options": ["Yes", "No", "In progress", "Not sure"]},
      {"id": "364985946", "type": "radio", "title": "Who does your laboratory calibrate for?", "entry": "705751186", "options": ["Outside customers", "Our own organization only", "Both", "Not sure"]}
    ]},
    // section 4
    {"id": "1352212952", "title": "The calibration work at your laboratory", "help": ["Answer the next questions for the calibration work done at your laboratory."], "questions": [
      {"id": "1858890411", "type": "radio", "title": "On a typical working day, how many different programs or online systems do you use for this work?", "entry": "218057975", "help": ["Include email, spreadsheets and portals; count each program once."], "options": ["0", "1", "2", "3 to 4", "5 to 7", "8 or more", "Not sure"]},
      {"id": "27535160", "type": "para", "title": "Which programs or online systems do you personally use for this work? Optional.", "entry": "1760851112", "help": ["List as many as you remember, including custom tools."]},
      {"id": "219949721", "type": "check", "title": "What do you use to record calibration measurements and results? Select all that apply.", "entry": "1432305407", "options": ["Paper", "Spreadsheet", "Fillable document or PDF", "Calibration software", "Custom application or script", "Instrument software", "Other", "Not part of my work", "Not sure"]},
      {"id": "1591006622", "type": "check", "title": "Which parts of a datasheet are calculated automatically in your current process? Select all that apply.", "entry": "1560690372", "help": ["A datasheet is the worksheet or screen where you enter calibration results. It is not a manufacturer's specification sheet."], "options": ["Unit conversions", "Errors or deviations", "Limits or tolerances", "Uncertainty", "Pass/fail decisions", "Certificate fields", "Other", "None", "Not sure"]},
      {"id": "1504007810", "type": "radio", "title": "Can you see the labor and other costs associated with a job using the tools you currently have?", "entry": "14355278", "options": ["Available and I use it", "Available but I do not use it", "Not available as far as I know", "We do not use software for this", "Not part of my work", "Not sure"]},
      {"id": "56731070", "type": "radio", "title": "In the last four working weeks, how often did you enter the same information into more than one system?", "entry": "482785505", "options": ["Never", "Less than once a week", "On 1 to 2 days a week", "On 3 to 4 days a week", "Every working day", "Not part of my work", "Not sure"]},
      {"id": "1703034595", "type": "radio", "title": "On a typical working day over the last four weeks, about how much of your own time was spent correcting or redoing work because of errors, missing information or review findings?", "entry": "1600759654", "help": ["Include days with no rework when estimating. Exclude planned checks, normal adjustments and routine first-time work."], "options": ["None", "Less than 15 minutes", "15 to under 30 minutes", "30 to under 60 minutes", "1 to under 2 hours", "2 to under 4 hours", "4 hours or more", "Varies too much to estimate", "Not sure", "Not part of my work"]},
      {"id": "1615846164", "type": "radio", "title": "How satisfied are you with your current software overall?", "entry": "1838256736", "options": ["Very satisfied", "Somewhat satisfied", "Neither satisfied nor dissatisfied", "Somewhat dissatisfied", "Very dissatisfied", "Not applicable", "Not sure"]},
      {"id": "411162676", "type": "para", "title": "What would you change about the way this work gets done, if anything? Optional.", "entry": "2031464669"},
      {"id": "64644440", "type": "check", "title": "In the past 12 months, what steps has your organization taken regarding software for this work, as far as you know? Select all that apply.", "entry": "1335565431", "options": ["Kept the current setup", "Changed settings or processes", "Added an integration", "Evaluated alternatives", "Ran a trial", "Bought or replaced software", "Other", "Not sure"]},
      {"id": "1340558396", "type": "radio", "title": "Which arrangement would you prefer for this work?", "entry": "568794625", "options": ["One system covering most tasks", "Specialized systems connected to each other", "Separate systems without needing connections", "No preference", "Not sure"]},
      {"id": "802743913", "type": "radio", "title": "Do you know approximately what your laboratory pays for the software it uses for calibration work?", "entry": "562905418", "options": [["Yes, I know", 5], ["I can estimate", 5], ["No", 6], ["Prefer not to answer", 6]]}
    ]},
    // section 5
    {"id": "130354922", "title": "What that software costs", "help": ["Every question here is optional. Skip anything you do not know or would rather not share."], "questions": [
      {"id": "760896632", "type": "radio", "title": "Whose software costs does your answer cover?", "entry": "1840965534", "options": ["My own access", "One team or department", "One site or laboratory", "Several sites", "Whole organization", "Other scope", "Not sure"]},
      {"id": "1696097766", "type": "radio", "title": "Which currency are you reporting?", "entry": "511836654", "options": ["USD", "CAD", "GBP", "EUR", "AUD", "Other", "Not sure"]},
      {"id": "1986356857", "type": "radio", "title": "What period does your cost estimate cover?", "entry": "1731493256", "options": ["One month", "One year", "One-time purchase", "Another period", "Not sure"]},
      {"id": "1278088688", "type": "radio", "title": "Approximately how much is paid for that software in the period you selected?", "entry": "97388862", "help": ["Amounts are in the currency you selected."], "options": ["0 / no direct charge", "More than 0 but under 100", "100 to under 500", "500 to under 1,000", "1,000 to under 5,000", "5,000 to under 10,000", "10,000 to under 25,000", "25,000 to under 100,000", "100,000 or more", "Not sure", "Prefer not to answer"]}
    ]},
    // section 6
    {"id": "1428042785", "title": "One question about MetraSlate", "questions": [
      {"id": "1308960345", "type": "radio", "title": "Before today, how familiar were you with MetraSlate?", "entry": "1326551996", "options": ["Hadn't heard of it", "Knew the name", "Had seen information or a demonstration", "Had tried or used it", "Not sure"]}
    ]},
    // section 7
    {"id": "1768883273", "title": "Standard, by MetraSlate", "help": ["This is a short description, not a demonstration. It will suit some laboratories and not others.", "Standard, by MetraSlate, is software for the whole business of a calibration lab, end to end. It carries each job from the customer's first request to the paid invoice: the quote, the work order, the work, pickup and delivery, and the invoice. At the bench the technician records each reading. Standard works out the uncertainty of each result from the reference standards used, applies the guard band your service level calls for, decides whether the instrument passed, and produces the certificate. Your customer follows the job in their own portal. Purchasing, stock, time and the accounting are in the same system."], "questions": [
      {"id": "541781057", "type": "radio", "title": "Compared with what your laboratory uses now, how would a system like this be?", "entry": "1218415641", "options": ["Much worse", "Somewhat worse", "About the same", "Somewhat better", "Much better", "Cannot tell from a description"]},
      {"id": "1363263694", "type": "para", "title": "What would make this unsuitable for you, if anything? Optional.", "entry": "814128041"},
      {"id": "862451053", "type": "radio", "title": "What would you like to do next?", "entry": "1026792023", "options": ["Talk through my needs", "See a demonstration", "Discuss pricing", "Discuss a pilot at my lab", "Receive updates", "Nothing further right now"]},
      {"id": "1107764665", "type": "radio", "title": "If you are exploring a solution, what part would you play in choosing it?", "entry": "1963057998", "options": ["Use it", "Recommend or evaluate it", "Approve the purchase", "More than one of these", "Not sure", "Not applicable"]},
      {"id": "1580057034", "type": "radio", "title": "When would you want to explore it?", "entry": "1147712841", "options": ["Now or in the next 3 months", "In 4 to 12 months", "Later", "Just exploring", "Not sure", "Not applicable"]}
    ]},
    // section 8
    {"id": "1304420186", "title": "Your equipment and calibration program", "help": ["Answer for the equipment your organization sends out for calibration."], "questions": [
      {"id": "577669977", "type": "radio", "title": "Which best describes your role?", "entry": "1913054181", "options": ["Staff or specialist", "Supervisor or team lead", "Manager", "Regional leader", "Director", "Executive or owner", "Other", "Prefer not to answer"]},
      {"id": "1628155703", "type": "radio", "title": "Approximately how many items of equipment are within your responsibility?", "entry": "1517240723", "options": ["1 to 25", "26 to 100", "101 to 500", "501 to 2,000", "More than 2,000", "None personally", "Not sure"]},
      {"id": "1896794160", "type": "radio", "title": "How easy is it to identify which equipment is due for calibration?", "entry": "1293319790", "options": ["Very easy", "Somewhat easy", "Neither easy nor difficult", "Somewhat difficult", "Very difficult", "Not part of my work", "Not sure"]},
      {"id": "2069126216", "type": "radio", "title": "How easy is it to retrieve an equipment item's certificate and calibration history?", "entry": "806419498", "options": ["Very easy", "Somewhat easy", "Neither easy nor difficult", "Somewhat difficult", "Very difficult", "Not part of my work", "Not sure"]},
      {"id": "2086934591", "type": "radio", "title": "Do you use a customer portal for calibration or service work?", "entry": "777291870", "options": ["Use one", "Available but do not use it", "Not available as far as I know", "Not sure"]},
      {"id": "527021547", "type": "radio", "title": "How satisfied are you with your current software overall?", "entry": "708696878", "options": ["Very satisfied", "Somewhat satisfied", "Neither satisfied nor dissatisfied", "Somewhat dissatisfied", "Very dissatisfied", "Not applicable", "Not sure"]},
      {"id": "962650561", "type": "para", "title": "What would you change about the way this work gets done, if anything? Optional.", "entry": "1151475061"},
      {"id": "794705982", "type": "radio", "title": "What would you like to do next about Asset or Asset Light?", "entry": "1947938702", "help": ["Asset Light focuses on equipment and calibration records. Asset covers broader asset and business operations."], "options": ["Talk through my needs", "See a demonstration", "Discuss pricing", "Discuss a pilot at my lab", "Receive updates", "Nothing further right now"]}
    ]},
    // section 9
    {"id": "1332465209", "title": "Your industry and workflow", "help": ["Answer for your own day-to-day work."], "questions": [
      {"id": "1291220485", "type": "short", "title": "What industry are you in?", "entry": "2111122302"},
      {"id": "1500035854", "type": "radio", "title": "On a typical working day, how many different programs or online systems do you use for this work?", "entry": "18026934", "help": ["Include email, spreadsheets and portals; count each program once."], "options": ["0", "1", "2", "3 to 4", "5 to 7", "8 or more", "Not sure"]},
      {"id": "1894767933", "type": "para", "title": "What would you change about the way this work gets done, if anything? Optional.", "entry": "1545131049"}
    ]},
    // section 10
    {"id": "88379510", "title": "Finish or request a follow-up", "help": ["You can submit your feedback without sharing your name or email. If you choose follow-up, your contact details will be linked with these answers so we can discuss the interests and next steps you selected."], "questions": [
      {"id": "788581147", "type": "radio", "title": "May MetraSlate follow up with you about the interests and next steps you selected?", "entry": "1669404499", "req": true, "options": [["Yes, link my contact details with these answers for that follow-up", 11], ["No, submit without contact details", "submit"]]}
    ]},
    // section 11
    {"id": "1032581116", "title": "Your optional follow-up details", "help": ["Only provide details you want us to use for your requested follow-up. No contact details will be included in public survey summaries."], "questions": [
      {"id": "1528751385", "type": "short", "title": "Email for the follow-up you requested", "entry": "169392360"},
      {"id": "627043979", "type": "short", "title": "Name (optional)", "entry": "275533738"},
      {"id": "1734802663", "type": "short", "title": "Organization (optional)", "entry": "893785846"}
    ]}
  ]

  // Where each section goes when no answered choice in it says otherwise
  // (the "After section" setting in Google Forms). A page break's NAV value belongs
  // to the section that ends at that break.
  var DEFAULTS = [
    1,       // 0  start                                    -> About your work
    2,       // 1  About your work                          -> next
    3,       // 2  Calibration at your organization         -> next (its required question always routes)
    4,       // 3  Your laboratory                          -> next
    6,       // 4  The calibration work at your laboratory  -> One question about MetraSlate
    6,       // 5  What that software costs                 -> next
    7,       // 6  One question about MetraSlate            -> next
    10,      // 7  Standard, by MetraSlate                  -> Finish or request a follow-up
    10,      // 8  Your equipment and calibration program   -> Finish or request a follow-up
    10,      // 9  Your industry and workflow               -> next
    SUBMIT,  // 10 Finish or request a follow-up            -> submit
    SUBMIT   // 11 Your optional follow-up details          -> submit (last section)
  ]

  function optText(o) { return typeof o === 'string' ? o : o[0] }
  function optGo(o) { return typeof o === 'string' ? null : o[1] }

  // Where to go after section i, given answers keyed by entry id.
  function nextSection(i, answers) {
    var go = null
    SECTIONS[i].questions.forEach(function (q) {
      if (q.type !== 'radio') return
      var a = answers[q.entry]
      if (a == null || a === '') return
      q.options.forEach(function (o) { if (optText(o) === a && optGo(o) != null) go = optGo(o) })
    })
    return go != null ? go : DEFAULTS[i]
  }

  function isAnswered(q, a) {
    if (q.type === 'check') return Array.isArray(a) && a.length > 0
    return typeof a === 'string' && a.trim() !== ''
  }

  // Required questions in section i that still need an answer.
  function missing(i, answers) {
    return SECTIONS[i].questions.filter(function (q) { return q.req && !isAnswered(q, answers[q.entry]) })
  }

  // The request body: answers from visited sections only, then pageHistory and fvv.
  function buildParams(history, answers) {
    var p = new URLSearchParams()
    history.forEach(function (i) {
      SECTIONS[i].questions.forEach(function (q) {
        var a = answers[q.entry]
        if (!isAnswered(q, a)) return
        if (q.type === 'check') a.forEach(function (v) { p.append('entry.' + q.entry, v) })
        else p.append('entry.' + q.entry, q.type === 'radio' ? a : a.trim())
      })
    })
    p.append('pageHistory', history.join(','))
    p.append('fvv', '1')
    return p
  }

  // Rough steps left from section i (current included), for the progress bar.
  // An unanswered routing question is assumed to take its first choice.
  function stepsLeft(i, answers) {
    var n = 0, guard = 0
    while (i !== SUBMIT && guard++ < 20) {
      n++
      var s = SECTIONS[i], next = nextSection(i, answers)
      s.questions.forEach(function (q) {
        if (q.type === 'radio' && !isAnswered(q, answers[q.entry]) && q.options.length && optGo(q.options[0]) != null) next = optGo(q.options[0])
      })
      i = next
    }
    return n
  }

  function send(params) {
    return fetch(ENDPOINT, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString()
    })
  }

  global.MetraSlateSurvey = {
    ENDPOINT: ENDPOINT, SUBMIT: SUBMIT, SECTIONS: SECTIONS, DEFAULTS: DEFAULTS,
    nextSection: nextSection, missing: missing, buildParams: buildParams, stepsLeft: stepsLeft,
    optText: optText, optGo: optGo
  }

  if (typeof document === 'undefined') return

  /* ---------------- page ---------------- */

  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches
  var intro = document.getElementById('intro')
  var stage = document.getElementById('survey')
  var done = document.getElementById('sv-done')
  var form = document.getElementById('sv-form')
  var host = document.getElementById('sv-sections')
  var startBtn = document.getElementById('sv-start')
  var backBtn = document.getElementById('sv-back')
  var nextBtn = document.getElementById('sv-next')
  var status = document.getElementById('sv-status')
  var bar = document.getElementById('sv-progress')
  var about = document.getElementById('sv-about')
  var aboutHome = document.getElementById('sv-about-home')
  var aboutStage = document.getElementById('sv-about-stage')
  if (!intro || !stage || !form || !host) return

  var STORE = 'metraslate-survey'
  var EMAIL_ENTRY = '169392360'
  var AUTOCOMPLETE = { '169392360': 'email', '275533738': 'name', '893785846': 'organization' }
  var history = [0]
  var sending = false

  function el(tag, attrs, kids) {
    var n = document.createElement(tag)
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (attrs[k] == null) return
      if (k === 'text') n.textContent = attrs[k]
      else if (k === 'class') n.className = attrs[k]
      else n.setAttribute(k, attrs[k])
    })
    ;(kids || []).forEach(function (c) { if (c) n.appendChild(c) })
    return n
  }
  function helpParas(list, cls, id) {
    if (!list || !list.length) return null
    var box = el('div', { class: cls, id: id })
    list.forEach(function (t) { box.appendChild(el('p', { text: t })) })
    return box
  }

  var HEX = '<svg class="tick" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.4 6.3l2.4 2.3 4.8-5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>'

  function renderQuestion(q, qi) {
    var card = el('div', { class: 'q-card', 'data-entry': q.entry })
    var helpId = 'help-' + q.entry, errId = 'err-' + q.entry
    var err = el('p', { class: 'q-err', id: errId, hidden: '' })
    var tag = q.req ? el('span', { class: 'q-req', text: 'Required' }) : null
    var help = helpParas(q.help, 'q-help', helpId)
    card.style.setProperty('--i', qi)

    if (q.type === 'radio' || q.type === 'check') {
      var fs = el('fieldset', { class: 'q-set' })
      if (help) fs.setAttribute('aria-describedby', helpId)
      if (q.req) fs.setAttribute('aria-required', 'true')
      var lg = el('legend', { class: 'q-title' })
      lg.appendChild(document.createTextNode(q.title))
      fs.appendChild(lg)
      if (tag) fs.appendChild(tag)
      if (help) fs.appendChild(help)
      var short = q.options.length >= 4 && q.options.every(function (o) { return optText(o).length <= 30 })
      var grid = el('div', { class: 'opts' + (short ? ' opts-2' : '') })
      q.options.forEach(function (o, oi) {
        var id = 'q-' + q.entry + '-' + oi
        var input = el('input', { type: q.type === 'radio' ? 'radio' : 'checkbox', id: id, name: 'entry.' + q.entry, value: optText(o) })
        if (q.req && q.type === 'radio' && oi === 0) input.required = true
        var hx = el('span', { class: 'hx', 'aria-hidden': 'true' })
        if (q.type === 'check') { hx.classList.add('hx-check'); hx.innerHTML = HEX }
        var label = el('label', { class: 'opt-tile', for: id }, [input, hx, el('span', { class: 'opt-text', text: optText(o) })])
        grid.appendChild(label)
      })
      fs.appendChild(grid)
      if (q.type === 'radio' && !q.req) {
        var clear = el('button', { type: 'button', class: 'q-clear', hidden: '', text: 'Clear selection' })
        clear.addEventListener('click', function () {
          grid.querySelectorAll('input').forEach(function (i) { i.checked = false })
          clear.hidden = true; changed()
          var first = grid.querySelector('input'); if (first) first.focus()
        })
        grid.addEventListener('change', function () { clear.hidden = false })
        fs.appendChild(clear)
      }
      fs.appendChild(err)
      card.appendChild(fs)
    } else {
      var fid = 'q-' + q.entry
      var lab = el('label', { class: 'q-title', for: fid, text: q.title })
      var field
      if (q.type === 'para') {
        field = el('textarea', { id: fid, name: 'entry.' + q.entry, rows: '4' })
      } else {
        var isEmail = q.entry === EMAIL_ENTRY
        field = el('input', { id: fid, name: 'entry.' + q.entry, type: isEmail ? 'email' : 'text' })
        if (isEmail) { field.setAttribute('inputmode', 'email'); field.setAttribute('spellcheck', 'false') }
      }
      field.setAttribute('autocomplete', AUTOCOMPLETE[q.entry] || 'off')
      if (help) field.setAttribute('aria-describedby', helpId)
      card.appendChild(lab)
      if (tag) card.appendChild(tag)
      if (help) card.appendChild(help)
      card.appendChild(field)
      card.appendChild(err)
    }
    return card
  }

  SECTIONS.forEach(function (s, i) {
    var sec = el('section', { class: 'sv-section', 'data-section': i, hidden: '', 'aria-labelledby': 'sv-h-' + i })
    var h = el('h2', { id: 'sv-h-' + i, tabindex: '-1' })
    if (i === 0) {
      h.appendChild(document.createTextNode('How calibration work gets done: '))
      h.appendChild(el('em', { text: 'a MetraSlate survey' }))
    } else h.textContent = s.title
    sec.appendChild(el('div', { class: 'sv-head' }, [h, helpParas(s.help, 'sv-help')]))
    var list = el('div', { class: 'q-list' })
    s.questions.forEach(function (q, qi) { list.appendChild(renderQuestion(q, qi)) })
    sec.appendChild(list)
    host.appendChild(sec)
  })

  function readAnswers() {
    var a = {}
    SECTIONS.forEach(function (s) {
      s.questions.forEach(function (q) {
        var name = 'entry.' + q.entry
        if (q.type === 'check') {
          a[q.entry] = Array.prototype.map.call(form.querySelectorAll('input[name="' + name + '"]:checked'), function (i) { return i.value })
        } else if (q.type === 'radio') {
          var c = form.querySelector('input[name="' + name + '"]:checked'); a[q.entry] = c ? c.value : null
        } else {
          var f = form.elements.namedItem(name); a[q.entry] = f ? f.value : ''
        }
      })
    })
    return a
  }

  function writeAnswers(a) {
    Object.keys(a || {}).forEach(function (entry) {
      var name = 'entry.' + entry, v = a[entry]
      form.querySelectorAll('input[name="' + name + '"]').forEach(function (i) {
        if (i.type === 'radio') i.checked = i.value === v
        else if (i.type === 'checkbox') i.checked = Array.isArray(v) && v.indexOf(i.value) > -1
        else if (typeof v === 'string') i.value = v
      })
      var t = form.querySelector('textarea[name="' + name + '"]')
      if (t && typeof v === 'string') t.value = v
      if (typeof v === 'string' && v) {
        var clear = form.querySelector('[data-entry="' + entry + '"] .q-clear'); if (clear) clear.hidden = false
      }
    })
  }

  function save() {
    try { sessionStorage.setItem(STORE, JSON.stringify({ a: readAnswers(), h: history })) } catch (e) {}
  }
  function forget() { try { sessionStorage.removeItem(STORE) } catch (e) {} }

  function current() { return history[history.length - 1] }

  function showError(card, msg) {
    var err = card.querySelector('.q-err')
    err.textContent = msg; err.hidden = false
    card.classList.add('is-missing')
    var target = card.querySelector('fieldset') || card.querySelector('input,textarea')
    var d = (target.getAttribute('aria-describedby') || '').split(' ').filter(Boolean)
    if (d.indexOf(err.id) < 0) d.push(err.id)
    target.setAttribute('aria-describedby', d.join(' '))
    if (target.tagName !== 'FIELDSET') target.setAttribute('aria-invalid', 'true')
  }
  function clearError(card) {
    var err = card.querySelector('.q-err')
    if (!err || err.hidden) return
    err.hidden = true; err.textContent = ''
    card.classList.remove('is-missing')
    var target = card.querySelector('fieldset') || card.querySelector('input,textarea')
    var d = (target.getAttribute('aria-describedby') || '').split(' ').filter(function (x) { return x && x !== err.id })
    if (d.length) target.setAttribute('aria-describedby', d.join(' ')); else target.removeAttribute('aria-describedby')
    target.removeAttribute('aria-invalid')
  }

  function emailLooksOff(a) {
    var v = (a[EMAIL_ENTRY] || '').trim()
    return v !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
  }

  function refresh() {
    var i = current(), a = readAnswers()
    var goingTo = nextSection(i, a)
    var label = nextBtn.querySelector('.lbl'), arr = nextBtn.querySelector('.arr')
    label.textContent = goingTo === SUBMIT ? 'Submit' : 'Next'
    arr.textContent = goingTo === SUBMIT ? '↗' : '→'
    var before = history.length - 1, left = stepsLeft(i, a)
    var pct = Math.round(100 * before / (before + left))
    bar.style.setProperty('--p', pct / 100)
    bar.setAttribute('aria-valuenow', pct)
    bar.setAttribute('aria-valuetext', pct + '%')
    var num = document.getElementById('sv-pct'); if (num) num.textContent = pct + '%'
  }

  function changed(e) {
    if (e && e.target) { var card = e.target.closest('.q-card'); if (card) clearError(card) }
    status.textContent = ''
    refresh(); save()
  }
  form.addEventListener('change', changed)
  form.addEventListener('input', function (e) {
    var card = e.target.closest('.q-card'); if (card) clearError(card)
    save()
  })

  function sectionEl(i) { return host.querySelector('[data-section="' + i + '"]') }

  function scrollToStage() {
    var top = stage.getBoundingClientRect().top + window.scrollY - 90
    if (Math.abs(window.scrollY - top) > 4) window.scrollTo({ top: Math.max(0, top), behavior: still ? 'auto' : 'smooth' })
  }

  // Swap the visible section with a short fade and slide. dir: 1 forward, -1 back.
  function show(i, dir, focus) {
    var out = host.querySelector('.sv-section:not([hidden])')
    var inn = sectionEl(i)
    function enter() {
      if (out) { out.hidden = true; out.classList.remove('leave', 'leave-back') }
      inn.hidden = false
      inn.classList.remove('enter', 'enter-back')
      if (!still) { void inn.offsetWidth; inn.classList.add(dir < 0 ? 'enter-back' : 'enter') }
      refresh()
      if (focus) { scrollToStage(); var h = inn.querySelector('h2'); h.focus({ preventScroll: true }) }
    }
    if (out && out !== inn && !still) {
      out.classList.add(dir < 0 ? 'leave-back' : 'leave')
      stage.classList.remove('sweep'); void stage.offsetWidth; stage.classList.add('sweep')
      setTimeout(enter, 220)
    } else enter()
  }

  function begin() {
    function go() {
      if (aboutStage && about) aboutStage.appendChild(about)
      intro.hidden = true
      stage.hidden = false
      if (!still) { stage.classList.remove('arrive'); void stage.offsetWidth; stage.classList.add('arrive') }
      show(current(), 1, true)
    }
    if (still) go()
    else { intro.classList.add('depart'); setTimeout(go, 380) }
  }

  function backToIntro() {
    stage.hidden = true
    intro.hidden = false
    intro.classList.remove('depart')
    if (aboutHome && about) aboutHome.appendChild(about)
    window.scrollTo({ top: 0, behavior: 'auto' })
    startBtn.focus()
  }

  startBtn.addEventListener('click', function () { begin() })

  backBtn.addEventListener('click', function () {
    if (sending) return
    status.textContent = ''
    if (history.length <= 1) { backToIntro(); return }
    history.pop(); save()
    show(current(), -1, true)
  })

  form.addEventListener('submit', function (e) {
    e.preventDefault()
    if (sending) return
    var i = current(), a = readAnswers()
    var need = missing(i, a)
    var firstBad = null
    need.forEach(function (q) {
      var card = form.querySelector('.q-card[data-entry="' + q.entry + '"]')
      showError(card, 'Choose one to continue')
      if (!firstBad) firstBad = card
    })
    if (i === 11 && emailLooksOff(a)) {
      var ec = form.querySelector('.q-card[data-entry="' + EMAIL_ENTRY + '"]')
      showError(ec, 'Add a full email address, like name@example.com, or leave this blank')
      if (!firstBad) firstBad = ec
    }
    if (firstBad) {
      status.textContent = need.length ? 'Choose one to continue' : 'Check the email address to continue'
      var f = firstBad.querySelector('input,textarea')
      firstBad.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' })
      if (f) f.focus({ preventScroll: true })
      return
    }
    var next = nextSection(i, a)
    if (next === SUBMIT) { submit(a); return }
    history.push(next); save()
    show(next, 1, true)
  })

  function submit(a) {
    sending = true
    nextBtn.disabled = true; backBtn.disabled = true
    nextBtn.querySelector('.lbl').textContent = 'Sending'
    status.textContent = 'Sending your answers…'
    send(buildParams(history, a)).then(function () {
      forget()
      finish()
    }).catch(function () {
      sending = false
      nextBtn.disabled = false; backBtn.disabled = false
      refresh()
      status.textContent = 'Your answers did not send. Check your connection, then select Submit again.'
    })
  }

  function finish() {
    function go() {
      stage.hidden = true
      done.hidden = false
      if (!still) done.classList.add('arrive')
      window.scrollTo({ top: 0, behavior: 'auto' })
      done.focus({ preventScroll: true })
    }
    if (still) go()
    else { stage.classList.add('depart'); setTimeout(go, 380) }
  }

  // A soft light follows the pointer across each question card.
  if (!still && window.matchMedia('(pointer:fine)').matches) {
    host.addEventListener('pointermove', function (e) {
      var c = e.target.closest && e.target.closest('.q-card'); if (!c) return
      var r = c.getBoundingClientRect()
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px')
    })
  }

  // Pick up where this tab left off, if the page was reloaded part way through.
  try {
    var saved = JSON.parse(sessionStorage.getItem(STORE) || 'null')
    if (saved && saved.a) {
      writeAnswers(saved.a)
      var h = Array.isArray(saved.h) ? saved.h.filter(function (n) { return typeof n === 'number' && SECTIONS[n] }) : []
      // Keep the saved path only if it still follows the routing from the saved answers.
      var ok = h.length > 0 && h[0] === 0
      for (var k = 0; ok && k < h.length - 1; k++) ok = nextSection(h[k], saved.a) === h[k + 1]
      if (ok) history = h
      if (history.length > 1) startBtn.querySelector('.lbl').textContent = 'Continue'
    }
  } catch (e) {}
  refresh()
})(typeof window !== 'undefined' ? window : globalThis)
