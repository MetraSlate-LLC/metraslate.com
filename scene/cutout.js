/* A picture that moves, standing in the room: MetraGnome, cut out of his clips. The pictures come in one file (made by tools/ad/pack.py)
 * and only the next few are kept ready, so a phone never holds a whole clip.
 *
 *   MS.Cutout(url, height, foot)   height of the picture in the room, and how much of it is below his feet
 *     .g .m                        the group to place, and its material
 *     .load()                      fetches the file once; .ready says that it can be shown
 *     .show(f, dt)                 shows picture f(0), with f(1), f(2)... being the ones that come after it
 *     .face(cam)                   turns it to whoever is looking */
(function () {
  'use strict'
  var MS = window.MS, AHEAD = 9
  MS.Cutout = function (url, height, foot) {
    var T = window.THREE, me = { g: new T.Group, ready: false }, blobs = null, held = {}, busy = 0, now = -1, cv = document.createElement('canvas'), q = cv.getContext('2d'), tex = new T.CanvasTexture(cv)
    tex.colorSpace = T.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = tex.magFilter = T.LinearFilter; tex.premultiplyAlpha = true
    me.m = new T.MeshBasicMaterial({ map: tex, transparent: true, premultipliedAlpha: true, depthWrite: false, toneMapped: false }); var o = new T.Mesh(new T.PlaneGeometry(1, 1), me.m); o.rotation.x = Math.PI / 2; o.renderOrder = 3; me.g.add(o) // after the light beams, so none of them crosses his face
    me.load = function () {
      if (me.asked) return; me.asked = true
      fetch(url).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer() }).then(function (b) {
        var h = new DataView(b), n = h.getUint32(0, true), at = 12 + 4 * n, l = []; cv.width = h.getUint32(4, true); cv.height = h.getUint32(8, true); for (var i = 0; i < n; i++) { var s = h.getUint32(12 + 4 * i, true); l.push(new Blob([new Uint8Array(b, at, s)], { type: 'image/webp' })); at += s }
        blobs = l; o.scale.set(height * cv.width / cv.height, height, 1); o.position.z = height * (.5 - foot); return createImageBitmap(l[0]).then(function (p) { held[0] = p; put(0); me.ready = true })
      }).catch(function () { me.failed = true })
    }
    function put(i) { if (i === now) return; now = i; q.clearRect(0, 0, cv.width, cv.height); q.drawImage(held[i], 0, 0); tex.needsUpdate = true }
    function open(i) { held[i] = 0; busy++; createImageBitmap(blobs[i]).then(function (p) { held[i] = p }, function () { delete held[i] }).then(function () { busy-- }) }
    me.show = function (f) {
      if (!me.ready) return; var want = {}, i, k, n = blobs.length
      for (k = 0; k < AHEAD; k++) { i = MS.clamp(Math.round(f(k)), 0, n - 1); if (!want[i]) { want[i] = 1; if (held[i] === undefined && busy < 4) open(i) } }
      i = MS.clamp(Math.round(f(0)), 0, n - 1); if (held[i]) put(i)
      Object.keys(held).forEach(function (j) { if (held[j] && !want[j]) { held[j].close(); delete held[j] } })
    }
    me.at = function () { return now }
    me.face = function (cam) { var p = me.g.getWorldPosition(me.p = me.p || new T.Vector3); me.g.rotation.z = Math.atan2(cam.position.x - p.x, p.y - cam.position.y) }
    return me
  }
})()
