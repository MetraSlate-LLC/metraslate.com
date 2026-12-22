/* Metrologistics lab map. Plots the accredited calibration labs listed in the A2LA and NVLAP public
   directories (data/labs.json, read 2026-12-10) on a US map. Hover or tap a lab for its details and
   its scope of accreditation. Libraries load only when the map nears the screen. */
(function () {
  'use strict';
  var host = document.querySelector('.mla-map[data-map]');
  if (!host) return;
  var fig = host.closest('.mla');
  // The map art is 975 × 610; the view adds an ocean margin so the source note, legend and
  // zoom buttons sit beside the labs instead of on top of them.
  var W = 975, H = 610, X0 = -40, Y0 = -48, VW = W + 80, VH = H + 92, HOME = { lon: -76.2859, lat: 36.8508, name: 'Norfolk, Virginia' };
  var COMMERCIAL = { C1: 'Commercial work accepted', C2: 'Commercial work on conditions', C3: 'Not normally commercial' };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function load(src) {
    return new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s);
    });
  }
  function json(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return r.json(); }); }
  function start() {
    Promise.all([
      load('vendor/d3.min.js').then(function () { return load('vendor/topojson.min.js'); }),
      json('data/us-states.json'), json('data/labs.json')
    ]).then(function (r) { init(r[1], r[2]); }).catch(function () {
      var w = host.querySelector('.mla-wait'); if (w) w.textContent = 'The map could not load. Refresh the page to try again.';
    });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); start(); }
    }, { rootMargin: '600px 0px' });
    io.observe(host);
  } else start();

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function miles(a, b, c, d) {
    var R = 3958.8, r = Math.PI / 180, x = Math.sin((c - a) * r / 2), y = Math.sin((d - b) * r / 2);
    return 2 * R * Math.asin(Math.sqrt(x * x + Math.cos(a * r) * Math.cos(c * r) * y * y));
  }
  function hex(r) {
    var p = [];
    for (var i = 0; i < 6; i++) { var t = Math.PI / 3 * i - Math.PI / 2; p.push((r * Math.cos(t)).toFixed(2) + ',' + (r * Math.sin(t)).toFixed(2)); }
    return 'M' + p.join('L') + 'Z';
  }
  function safe(u) { return /^https:\/\/(customer\.a2la\.org|niws\.nist\.gov)\//.test(u || '') ? u : ''; }

  function init(us, data) {
    var d3 = window.d3, topo = window.topojson;
    var meta = data.meta, proj = d3.geoAlbersUsa().scale(1300).translate([487.5, 305]);
    host.textContent = '';
    host.classList.add('live');

    // Labs at one point (a city center) form one place.
    var places = {}, list = [];
    data.labs.forEach(function (l) {
      var xy = proj([l.lo, l.la]); if (!xy) return;
      l.mi = miles(HOME.lat, HOME.lon, l.la, l.lo);
      var k = xy[0].toFixed(1) + ',' + xy[1].toFixed(1);
      if (!places[k]) { places[k] = { x: xy[0], y: xy[1], labs: [], c: l.c, s: l.s, mi: l.mi }; list.push(places[k]); }
      places[k].labs.push(l);
    });
    list.forEach(function (p) { p.labs.sort(function (a, b) { return a.n.localeCompare(b.n); }); });
    var shown = list.reduce(function (n, p) { return n + p.labs.length; }, 0);

    var svg = d3.select(host).append('svg').attr('viewBox', X0 + ' ' + Y0 + ' ' + VW + ' ' + VH).attr('class', 'mla-svg')
      .attr('role', 'img').attr('aria-label', 'Map of ' + shown + ' accredited calibration labs in the United States');
    var g = svg.append('g');
    var path = d3.geoPath();
    g.append('path').attr('class', 'mla-land').attr('d', path(topo.feature(us, us.objects.states)));
    g.append('path').attr('class', 'mla-border').attr('d', path(topo.mesh(us, us.objects.states, function (a, b) { return a !== b; })));
    var gp = d3.geoPath(proj);
    var rings = [300, 50].map(function (m) {
      var f = d3.geoCircle().center([HOME.lon, HOME.lat]).radius(m / 69.09)();
      return { m: m, f: f, el: g.append('path').attr('class', 'mla-cov mla-cov-' + m).attr('d', gp(f)) };
    });
    var homeXY = proj([HOME.lon, HOME.lat]);
    // The location sits under the lab markers, so a marker on it keeps its count readable;
    // its label stands clear of any marker, to the left.
    var you = svg.append('g').attr('class', 'mla-home').attr('aria-hidden', 'true');
    you.append('circle').attr('class', 'mla-home-halo').attr('r', 15);
    you.append('circle').attr('class', 'mla-home-dot').attr('r', 6);
    var marks = svg.append('g').attr('class', 'mla-marks');
    var youTag = svg.append('g').attr('class', 'mla-home').attr('aria-hidden', 'true');
    var youLabel = youTag.append('text').attr('class', 'mla-home-t').attr('x', -24).attr('y', 4).attr('text-anchor', 'end').text('You');

    // Controls, legend and the card that holds a lab's details.
    var ctl = el('div', 'mla-ctl');
    [['+', 'Zoom in', function () { zoomBy(1.8); }], ['−', 'Zoom out', function () { zoomBy(1 / 1.8); }], ['⤢', 'Show the whole country', function () { fit(null); }]]
      .forEach(function (b) { var x = el('button', '', b[0]); x.type = 'button'; x.setAttribute('aria-label', b[1]); x.title = b[1]; x.onclick = b[2]; ctl.appendChild(x); });
    host.appendChild(ctl);
    var leg = el('div', 'mla-legend mono');
    leg.innerHTML = '<span><i class="a"></i>In coverage</span><span><i class="c"></i>Outside coverage</span><span><i class="y"></i>You</span>';
    host.appendChild(leg);
    var src = el('div', 'mla-src mono', shown + ' labs · A2LA and NVLAP directories · read Dec 10, 2026');
    host.appendChild(src);
    var tip = el('div', 'mla-tip'); tip.hidden = true; tip.setAttribute('role', 'dialog'); tip.setAttribute('aria-label', 'Lab details');
    host.appendChild(tip);

    var cov = 300, t = d3.zoomIdentity, f = 1, hideT = 0, pinned = null, active = null;
    var count = fig && fig.querySelector('.mla-count');

    function within(l) { return !cov || l.mi <= cov; }
    var shownN = 0, countT = 0;
    function setCount() {
      if (!count) return;
      var n = 0; list.forEach(function (p) { p.labs.forEach(function (l) { if (within(l)) n++; }); });
      var label = cov ? ' accredited labs within ' + cov + ' mi' : ' accredited labs nationwide';
      var from = shownN, t0 = performance.now(), id = ++countT;
      shownN = n;
      if (reduce || from === n) { count.textContent = n + label; return; }
      (function tick(now) {
        if (id !== countT) return;
        var p = Math.max(0, Math.min(1, (now - t0) / 700)), k = 1 - Math.pow(1 - p, 3);
        count.textContent = Math.round(from + (n - from) * k) + label;
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    }
    // The first time the map is in view, the labs light up in a wave outward from your location.
    function wave() {
      if (reduce || !('IntersectionObserver' in window)) return;
      host.classList.add('pre');
      var wio = new IntersectionObserver(function (es) {
        if (!es.some(function (e) { return e.isIntersecting; })) return;
        wio.disconnect();
        var h = t.apply(homeXY);
        marks.selectAll('g.mk').style('--d', function (b) {
          return Math.min(1500, Math.hypot(b.x - h[0], b.y - h[1]) * 1.6).toFixed(0) + 'ms';
        });
        host.classList.remove('pre'); host.classList.add('wave');
        setTimeout(function () { host.classList.remove('wave'); }, 2300);
      }, { threshold: .45 });
      wio.observe(host);
    }

    var MAXK = 160;
    var zoom = d3.zoom().scaleExtent([1, MAXK]).translateExtent([[X0, Y0], [X0 + VW, Y0 + VH]])
      .on('zoom', function (e) { t = e.transform; g.attr('transform', t); place(); hide(true); });
    svg.call(zoom).on('dblclick.zoom', null);

    function scaleF() { var w = host.clientWidth || VW; f = Math.max(.9, Math.min(2.6, VW / w)); }
    function zoomBy(k) { svg.transition().duration(reduce ? 0 : 450).call(zoom.scaleBy, k); }
    function fit(pts, pad) {
      if (!pts) { svg.transition().duration(reduce ? 0 : 650).call(zoom.transform, d3.zoomIdentity); return; }
      var x0 = d3.min(pts, function (p) { return p[0]; }), x1 = d3.max(pts, function (p) { return p[0]; });
      var y0 = d3.min(pts, function (p) { return p[1]; }), y1 = d3.max(pts, function (p) { return p[1]; });
      pad = pad || 40;
      var k = Math.min(MAXK, .9 / Math.max((x1 - x0 + pad) / VW, (y1 - y0 + pad) / VH));
      var tr = d3.zoomIdentity.translate(X0 + VW / 2, Y0 + VH / 2).scale(k).translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
      svg.transition().duration(reduce ? 0 : 650).call(zoom.transform, tr);
    }
    // Zoom to an area of several cities. The margin is in screen pixels, and each click at least
    // doubles the zoom, so every group splits apart or reaches the deepest zoom, where its labs are listed.
    function fitGroup(places) {
      var x0 = d3.min(places, function (p) { return p.x; }), x1 = d3.max(places, function (p) { return p.x; });
      var y0 = d3.min(places, function (p) { return p.y; }), y1 = d3.max(places, function (p) { return p.y; });
      var m = 60;
      var k = Math.min((VW - 2 * m) / Math.max(x1 - x0, 1e-6), (VH - 2 * m) / Math.max(y1 - y0, 1e-6));
      k = Math.min(MAXK, Math.max(k, t.k * 2));
      var tr = d3.zoomIdentity.translate(X0 + VW / 2, Y0 + VH / 2).scale(k).translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
      svg.transition().duration(reduce ? 0 : 650).call(zoom.transform, tr);
    }
    function fitRing(m) {
      var r = rings.filter(function (x) { return x.m === m; })[0], b = gp.bounds(r.f);
      fit([b[0], b[1]], 10);
    }

    // Group places that sit close on screen at the current zoom; a group of one place is a lab marker.
    function place() {
      scaleF();
      // Greedy grouping: the busiest places claim their neighbors within R screen units.
      var R = (t.k >= 12 ? 28 : 40) * f, out = [], vis = [];
      list.forEach(function (p) {
        var s = t.apply([p.x, p.y]);
        if (s[0] < X0 - R || s[1] < Y0 - R || s[0] > X0 + VW + R || s[1] > Y0 + VH + R) return;
        vis.push({ p: p, s: s });
      });
      vis.sort(function (a, b) { return b.p.labs.length - a.p.labs.length; });
      vis.forEach(function (v) {
        var b = null;
        for (var i = 0; i < out.length; i++) {
          var dx = out[i].x - v.s[0], dy = out[i].y - v.s[1];
          if (dx * dx + dy * dy < R * R) { b = out[i]; break; }
        }
        if (!b) { b = { x: v.s[0], y: v.s[1], places: [], n: 0, inn: 0 }; out.push(b); }
        b.places.push(v.p); b.n += v.p.labs.length;
        v.p.labs.forEach(function (l) { if (within(l)) b.inn++; });
      });
      out.forEach(function (b) { b.id = b.places.map(function (p) { return p.c + p.s; }).join('|'); });
      var sel = marks.selectAll('g.mk').data(out, function (b) { return b.id; });
      sel.exit().remove();
      var en = sel.enter().append('g').attr('class', 'mk').attr('tabindex', 0).attr('role', 'button');
      en.append('path').attr('class', 'mk-hex');
      en.append('text').attr('class', 'mk-n').attr('text-anchor', 'middle').attr('dy', '.35em');
      en.on('mouseenter', function (e, b) { if (e.pointerType !== 'touch') show(b, this, false); })
        .on('mouseleave', function () { if (!pinned) hide(false); })
        .on('focus', function (e, b) { show(b, this, false); })
        .on('blur', function () { if (!pinned) hide(false); })
        .on('click', function (e, b) { e.stopPropagation(); open(b, this); })
        .on('keydown', function (e, b) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(b, this); } });
      var all = en.merge(sel);
      all.attr('transform', function (b) { return 'translate(' + b.x.toFixed(1) + ',' + b.y.toFixed(1) + ')'; })
        .classed('in', function (b) { return b.inn > 0; })
        .classed('multi', function (b) { return b.places.length > 1; })
        .attr('aria-label', function (b) {
          return b.places.length > 1 ? b.n + ' labs in this area. ' + (deep(b) ? 'Select to list them.' : 'Zoom in.') : b.n + (b.n > 1 ? ' labs in ' : ' lab in ') + b.places[0].c + ', ' + b.places[0].s;
        });
      all.select('.mk-hex').attr('d', function (b) { return hex((b.n > 1 ? Math.min(19, 9 + Math.log2(b.n) * 2.4) : 6.5) * f); });
      all.select('.mk-n').text(function (b) { return b.n > 1 ? b.n : ''; }).style('font-size', (10.5 * f) + 'px');
      var h = t.apply(homeXY);
      you.attr('transform', 'translate(' + h[0] + ',' + h[1] + ') scale(' + f + ')');
      youTag.attr('transform', 'translate(' + h[0] + ',' + h[1] + ') scale(' + f + ')');
      youLabel.attr('font-size', 11);
    }

    function open(b, node) {
      if (b.places.length > 1 && !deep(b)) {   // an area of several cities: zoom in to it
        hide(true);
        fitGroup(b.places);
        return;
      }
      pinned = b; show(b, node, true);   // one place, or places too close to split: list every lab
    }
    // Places so close that even the deepest zoom cannot split them are listed together.
    function deep(b) {
      if (b.places.length < 2) return false;
      if (t.k >= MAXK * .9) return true;
      var xs = b.places.map(function (p) { return p.x; }), ys = b.places.map(function (p) { return p.y; });
      var span = Math.max(d3.max(xs) - d3.min(xs), d3.max(ys) - d3.min(ys));
      return span * MAXK < 28 * f;
    }
    function labItem(l) {
      var li = el('li');
      li.appendChild(el('b', '', l.n));
      var line = l.b === 'NVLAP' ? 'NVLAP lab code ' + l.a : 'A2LA certificate ' + l.a;
      if (l.cc && COMMERCIAL[l.cc]) line += ' · ' + COMMERCIAL[l.cc];
      li.appendChild(el('small', '', line));
      var a = el('a', 'mla-tip-a'), u = safe(l.su);
      a.target = '_blank'; a.rel = 'noopener';
      if (u && !l.sd) { a.href = u; a.textContent = 'Scope of accreditation ↗'; }
      else if (u) { a.href = u; a.textContent = 'Scope of accreditation, NVLAP directory ↗'; }
      else { a.href = l.b === 'NVLAP' ? meta.nvlap : meta.a2la; a.textContent = 'Scope of accreditation: certificate ' + l.a + ' in the ' + l.b + ' directory ↗'; }
      li.appendChild(a);
      return li;
    }
    function closeBtn() {
      var x = el('button', 'mla-tip-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = function () { pinned = null; hide(true); };
      return x;
    }
    function show(b, node, pin) {
      clearTimeout(hideT);
      if (pinned && !pin && pinned !== b) return;
      active = b;
      tip.textContent = '';
      if (b.places.length > 1 && deep(b)) {
        var top2 = el('div', 'mla-tip-top');
        top2.appendChild(el('p', 'mla-tip-h', b.n + ' labs in this area'));
        top2.appendChild(closeBtn());
        tip.appendChild(top2);
        tip.appendChild(el('p', 'mla-tip-s', b.places.map(function (p) { return p.c; }).join(' · ')));
        b.places.slice().sort(function (a, c) { return (a.c + a.s).localeCompare(c.c + c.s); }).forEach(function (p) {
          tip.appendChild(el('p', 'mla-tip-c', p.c + ', ' + p.s + ' · ' + Math.round(p.mi).toLocaleString('en-US') + ' mi from ' + HOME.name));
          var ul2 = el('ul', 'mla-tip-l');
          p.labs.forEach(function (l) { ul2.appendChild(labItem(l)); });
          tip.appendChild(ul2);
        });
      } else if (b.places.length > 1) {
        tip.appendChild(el('p', 'mla-tip-h', b.n + ' labs in this area'));
        tip.appendChild(el('p', 'mla-tip-s', 'Select to zoom in.'));
      } else {
        var p = b.places[0];
        var head = el('div', 'mla-tip-top');
        head.appendChild(el('p', 'mla-tip-h', p.c + ', ' + p.s));
        head.appendChild(closeBtn());
        tip.appendChild(head);
        tip.appendChild(el('p', 'mla-tip-s', p.labs.length + (p.labs.length > 1 ? ' accredited labs' : ' accredited lab') + ' · ' + Math.round(p.mi).toLocaleString('en-US') + ' mi from ' + HOME.name));
        var ul = el('ul', 'mla-tip-l');
        p.labs.forEach(function (l) { ul.appendChild(labItem(l)); });
        tip.appendChild(ul);
        tip.appendChild(el('p', 'mla-tip-f', p.labs[0].p === 'zip' ? 'Shown at the center of its ZIP code.' : 'Shown at the center of ' + p.c + '.'));
      }
      tip.hidden = false;
      var hr = host.getBoundingClientRect(), nr = node.getBoundingClientRect();
      var cx = nr.left + nr.width / 2 - hr.left, cy = nr.top - hr.top, tw = tip.offsetWidth, th = tip.offsetHeight;
      var left = Math.max(8, Math.min(hr.width - tw - 8, cx - tw / 2));
      var top = cy - th - 10;
      if (top < 8) top = Math.min(hr.height - th - 8, nr.bottom - hr.top + 10);
      tip.style.left = left + 'px'; tip.style.top = Math.max(8, top) + 'px';
      tip.classList.toggle('pinned', !!pin);
    }
    function hide(now) {
      clearTimeout(hideT);
      if (now) { tip.hidden = true; pinned = null; active = null; return; }
      hideT = setTimeout(function () { if (!pinned) { tip.hidden = true; active = null; } }, 260);
    }
    tip.addEventListener('mouseenter', function () { clearTimeout(hideT); });
    tip.addEventListener('mouseleave', function () { if (!pinned) hide(false); });
    svg.on('click', function () { if (pinned) hide(true); });
    host.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(true); });

    // Coverage buttons: count the labs in coverage and frame the ring.
    var seg = fig && fig.querySelectorAll('.mla-seg [data-cov]');
    function setCov(m, move) {
      cov = m;
      host.dataset.cov = m;
      if (seg) seg.forEach(function (x) { var on = +x.dataset.cov === m; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      setCount(); place(); wave();
      if (move) { if (m) fitRing(m); else fit(null); }
    }
    if (seg) seg.forEach(function (x) { x.addEventListener('click', function () { setCov(+x.dataset.cov, true); }); });
    window.addEventListener('resize', function () { place(); });
    setCov(300, host.clientWidth < 700);   // on a phone, start framed on the 300 mi ring
  }
})();
