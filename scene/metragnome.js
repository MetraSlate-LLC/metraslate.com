/* MetraGnome himself. Load after crew.js. He faces +y and stands on z = 0, about 1.6 tall.
 *
 *   MS.MetraGnome(lab, look)   look: { beard: 'full' | 'short', tone: 'silver' | 'dark', glasses, phones: 'neck' | 'ears' }
 *     .g .up .head .beanie     groups to place, lean, turn; the beanie moves by itself
 *     .hand(side, x, y, z, k)  puts a hand somewhere, in his own space; side -1 or 1; k 0 fingers straight, 1 closed
 *     .leg(side, swing)        swings a leg from the hip */
(function () {
  'use strict'
  var MS = window.MS, PI = Math.PI, sin = Math.sin, cos = Math.cos, M = MS.Lab.make
  function mix(a, b, t) { return a + (b - a) * t }
  function along(l, t) { var i = 0; while (i < l.length - 2 && t > l[i + 1][0]) i++; var q = MS.clamp((t - l[i][0]) / (l[i + 1][0] - l[i][0]), 0, 1); q = q * q * (3 - 2 * q); return mix(l[i][1], l[i + 1][1], q) }
  MS.MetraGnome = function (lab, look) {
    var T = window.THREE, K = lab.kit, me = { g: new T.Group, up: new T.Group, head: new T.Group, beanie: new T.Group }, up = me.up, h = me.head, bn = me.beanie, env = lab.w.env
    function rim(s) { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ vec3 vv=normalize(vViewPosition); float f=pow(1.-clamp(dot(normal,vv),0.,1.),2.6); totalEmissiveRadiance+=f*(vec3(.24,.17,1.)*smoothstep(.1,-.8,normal.x)*1.25+vec3(.95,.16,.72)*smoothstep(.1,.8,normal.x)*.85+vec3(.30,.24,.62)*smoothstep(.2,.9,normal.y)*.5); }') }
    function mt(c, r, e, m) { var o = new T.MeshStandardMaterial({ color: c, roughness: r == null ? .8 : r, metalness: m || 0, envMap: env, envMapIntensity: .85, emissive: c, emissiveIntensity: e == null ? .1 : e }); o.onBeforeCompile = rim; return o }
    var cloth = mt('#2b2638', .85, .12), pants = mt('#221e2d', .9, .1), knit = mt('#6433f2', .85, .2), trim = mt('#7a4cff', .7, .35), skin = mt('#ffcba6', .6, .1), blush = mt('#f5a784', .55, .1), black = mt('#17141f', .55, .08), white = mt('#f4f1fb', .5, .22), steel = mt('#8d88a0', .3, .05, .6), neon = new T.MeshBasicMaterial({ color: '#a58fff' }); skin.emissive.set('#c9744c'); skin.emissiveIntensity = .5; blush.emissive.set('#c25a3c'); blush.emissiveIntensity = .5
    var full = look.beard === 'full', hair = look.tone === 'dark' ? mt('#4b332e', .8, .14) : mt('#dcd8e8', .75, .14), brow = look.tone === 'dark' ? hair : mt('#6c6480', .8, .12)
    function put(geo, m, x, y, z, to, s) { var o = new T.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); if (s) o.scale.set(s[0], s[1], s[2]); (to || up).add(o); return o }
    function skinOf(nu, nv, f) { var g = new T.BufferGeometry, p = [], x = [], i, j, out = 0, mid = [0, 0, 0]; for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) { var q0 = f(i / nu, j / nv); p.push(q0[0], q0[1], q0[2]); for (var n0 = 0; n0 < 3; n0++) mid[n0] += q0[n0] / ((nu + 1) * (nv + 1)) } for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) { var a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; x.push(a, b, d, a, d, c) } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); for (i = 0; i < x.length; i += 3) { var A = 3 * x[i], B = 3 * x[i + 1], C = 3 * x[i + 2], k = [0, 1, 2].map(function (n) { return p[B + n] - p[A + n] }), l = [0, 1, 2].map(function (n) { return p[C + n] - p[A + n] }); var nn = [k[1] * l[2] - k[2] * l[1], k[2] * l[0] - k[0] * l[2], k[0] * l[1] - k[1] * l[0]]; out += nn[0] * (p[A] - mid[0]) + nn[1] * (p[A + 1] - mid[1]) + nn[2] * (p[A + 2] - mid[2]) } if (out < 0) for (i = 0; i < x.length; i += 3) { a = x[i]; x[i] = x[i + 1]; x[i + 1] = a } // faces look outwards whichever way they were drawn
      g.setIndex(x); g.computeVertexNormals()
      var n = g.attributes.normal; for (j = 0; j <= nv; j++) { var q = j * (nu + 1), e = q + nu, P = g.attributes.position; if (Math.hypot(P.getX(q) - P.getX(e), P.getY(q) - P.getY(e), P.getZ(q) - P.getZ(e)) < 1e-4) { var v = [n.getX(q) + n.getX(e), n.getY(q) + n.getY(e), n.getZ(q) + n.getZ(e)], L = Math.hypot(v[0], v[1], v[2]) || 1; [q, e].forEach(function (k) { n.setXYZ(k, v[0] / L, v[1] / L, v[2] / L) }) } } return g }
    var ball = K.ball, limb = K.limb, turned = K.turned
    // a ribbed band, for the hem, the cuffs and the beanie's fold
    function ribbed(r, z0, z1, n, sy, d) { return skinOf(n * 4, 6, function (u, v) { var a = -PI / 2 + u * 2 * PI, q = v * PI, R = r + .012 * sin(q) + (d || .004) * cos(n * a) * sin(q); return [R * cos(a), R * sin(a) * (sy || 1), mix(z0, z1, v)] }) }
    var base = new T.Group; base.position.z = -.075; me.g.add(base); base.add(up)
    // legs: loose trousers with a stripe, and trainers with white soles
    me.legs = [-1, 1].map(function (s) {
      var L = new T.Group; L.position.set(s * .112, 0, .425); L.scale.set(1.06, 1.06, .85); me.g.add(L); L.rotation.z = -s * .2
      put(turned([[.09, -.37], [.103, -.35], [.096, -.3], [.112, -.24], [.108, -.12], [.128, .02], [.12, .1], [0, .1]], 28, 1, .95), pants, 0, 0, 0, L); put(ribbed(.082, -.41, -.35, 16), trim, 0, 0, 0, L)
      put(limb([[s * .104, .02, -.34], [s * .118, .02, -.2], [s * .132, .01, .04]], .012), trim, 0, 0, 0, L)
      var sole = M.box(.175, .35, .05, .085); put(sole, white, 0, .055, -.5, L); put(ball, black, 0, .035, -.44, L, [.083, .155, .08]); put(ball, black, 0, -.05, -.4, L, [.076, .08, .085]); put(ball, white, 0, .17, -.455, L, [.07, .062, .036]); put(limb([[-.083, .02, -.44], [-.05, .075, -.385], [.05, .075, -.385], [.083, .02, -.44]], .013), trim, 0, 0, 0, L); [0, 1, 2].forEach(function (i) { put(limb([[-.04, .075 + i * .032, -.372 - i * .014], [0, .078 + i * .032, -.363 - i * .014], [.04, .075 + i * .032, -.372 - i * .014]], .0065), white, 0, 0, 0, L) })
      K.fuse(L); return L
    })
    // the hoodie: a relaxed fit, a pocket, a hood lying open behind his neck, and the MetraSlate mark on his chest
    var TOR = [[.225, .45], [.25, .5], [.262, .56], [.258, .68], [.262, .78], [.235, .87], [.17, .94], [.1, .97]]
    put(turned([[0, .45]].concat(TOR), 48, 1, .8), cloth); put(ribbed(.226, .425, .485, 40, .8, .005), trim)
    ;[-1, 1].forEach(function (s) { put(limb([[s * .222, .118, .51], [s * .205, .146, .58], [s * .182, .166, .655]], .007), trim) })
    put(skinOf(44, 14, function (u, v) { var a = -PI / 2 + u * 2 * PI, b = v * 2 * PI, back = .5 - .5 * sin(a), R = .165, r = mix(.045, .07, back); return [(R + r * cos(b)) * cos(a), (R * .92 + r * cos(b)) * sin(a) - .015, .915 + .055 * back + r * .9 * sin(b)] }), cloth); put(ball, cloth, 0, -.17, .84, up, [.16, .085, .15])
    ;[-1, 1].forEach(function (s) { put(limb([[s * .1, .155, .88], [s * .118, .19, .82], [s * .116, .198, .765]], .008), white); put(M.cyl(.011, .011, .035, 10), steel, s * .116, .198, .74) })
    // arms: two parts each, bent to wherever the hand has to be
    var LU = .235, LF = .215, sx = .238, sz = .845
    me.arms = [-1, 1].map(function (s) {
      var A = new T.Group, F = new T.Group, H = new T.Group; up.add(A); up.add(F); up.add(H)
      put(turned([[0, -.075], [.05, -.06], [.085, -.01], [.088, .05], [.08, .13], [.084, .2], [.07, .26], [0, .29]], 24), cloth, 0, 0, 0, A); put(turned([[0, -.06], [.066, -.03], [.078, .02], [.074, .1], [.08, .15], [.06, .185], [0, .185]], 24), cloth, 0, 0, 0, F); put(ribbed(.054, .165, .215, 14, 1, .003), trim, 0, 0, 0, F); put(limb([[s * .088, 0, .0], [s * .09, 0, .1], [s * .086, 0, .2]], .009), trim, 0, 0, 0, A)
      put(ball, black, 0, 0, .035, H, [.056, .036, .052]); var fg = new T.Group; fg.position.z = .062; H.add(fg); [-1.5, -.5, .5, 1.5].forEach(function (k) { put(limb([[k * .0255, 0, 0], [k * .027, .004, .03]], .0155), black, 0, 0, 0, fg); put(limb([[k * .027, .004, .024], [k * .027, .0, .055 - Math.abs(k) * .005]], .0128), skin, 0, 0, 0, fg); put(ball, skin, k * .027, 0, .056 - Math.abs(k) * .005, fg, [.0128, .0128, .0128]) }); put(limb([[-s * .042, .01, .02], [-s * .066, .02, .045]], .0165), black, 0, 0, 0, H); put(ball, skin, -s * .07, .022, .056, H, [.0145, .0145, .018])
      K.fuse(A); K.fuse(F); K.fuse(H); K.fuse(fg); return { A: A, F: F, H: H, fg: fg }
    })
    var S = new T.Vector3, E = new T.Vector3, D = new T.Vector3, Q = new T.Vector3, X = new T.Vector3, Y = new T.Vector3, m4 = new T.Matrix4
    function aim(o, at, dir, hint) { X.crossVectors(hint, dir).normalize(); Y.crossVectors(dir, X); m4.makeBasis(X, Y, dir); o.quaternion.setFromRotationMatrix(m4); o.position.copy(at) }
    me.hand = function (s, x, y, z, k, palm) {
      var a = this.arms[s < 0 ? 0 : 1]; S.set(s * sx, 0, sz); D.set(x, y, z).sub(S); var d = Math.min(D.length(), (LU + LF) * .995), hint = new T.Vector3(0, 1, .001); D.normalize(); Q.set(s * .75, -.7, -.45); Q.addScaledVector(D, -Q.dot(D)).normalize(); var c = MS.clamp((LU * LU + d * d - LF * LF) / (2 * LU * d), -1, 1), n = Math.sqrt(1 - c * c)
      E.copy(S).addScaledVector(D, LU * c).addScaledVector(Q, LU * n); var end = S.clone().addScaledVector(D, d), u = E.clone().sub(S).normalize(), f = end.clone().sub(E).normalize(); aim(a.A, S, u, hint); aim(a.F, E, f, hint); var hd = f.clone(); if (palm) hd.lerp(new T.Vector3(palm[0], palm[1], palm[2]), .75).normalize(); aim(a.H, end, hd, palm && palm[3] ? new T.Vector3(palm[3], palm[4], palm[5]) : hint); a.fg.rotation.x = -1.25 * (k || 0)
    }
    me.leg = function (s, w) { this.legs[s < 0 ? 0 : 1].rotation.x = w }
    // the head: big nose, pointed ears, violet eyes half shut, one eyebrow up, half a smile
    h.position.set(0, .015, 1.17); h.scale.setScalar(1.22); up.add(h); var hd = new T.SphereGeometry(.236, 40, 30); hd.scale(1, .93, 1.02); put(hd, skin, 0, 0, 0, h)
    ;[-1, 1].forEach(function (s) {
      var ear = skinOf(20, 12, function (u, v) { var a = u * 2 * PI, r = along([[0, .062], [.25, .068], [.6, .042], [1, .001]], v); return [s * (.2 + .2 * v), -.03 - .06 * v + r * .42 * cos(a) * (cos(a) > 0 ? .55 : 1), .0 + .075 * v * v + .03 * v + r * sin(a)] }); put(ear, skin, 0, 0, 0, h); put(ball, blush, s * .275, -.018, .02, h, [.05, .014, .032]).rotation.y = -s * .35
      var x = s * .083, lift = s > 0 ? .012 : 0; put(ball, white, x, .178, .035, h, [.05, .044, .046]); put(ball, mt('#7c3cff', .35, .5), x - .006, .212, .03, h, [.0265, .013, .029]); put(ball, black, x - .006, .2215, .029, h, [.0125, .006, .015]); put(ball, neon.clone(), x + .004, .2275, .034, h, [.0055, .003, .006]).material.color.set('#fff')
      var lid = new T.SphereGeometry(1, 24, 10, 0, 2 * PI, 0, PI / 2); lid.rotateX(PI / 2); var l = put(lid, skin, x, .179, .04 + lift, h, [.0555, .0505, .049]); l.rotation.set(-.06, -s * .16, 0); put(limb([[x - .053, .2, .04 + lift - s * .009], [x, .231, .0405 + lift], [x + .053, .2, .04 + lift + s * .009]], .0048), brow, 0, 0, 0, h)
      put(skinOf(20, 26, function (u, v) { var a = u * 2 * PI, r = .024 * Math.pow(Math.max(0, sin(PI * Math.pow(v, .72))), .55) + .0004, o = mix(.022, .142, v), up2 = s > 0 ? .115 + .032 * sin(v * PI * .8) : .094 - .006 * sin(v * PI); return [s * o + 0 * a, .218 - .30 * Math.max(0, o - .06) * (o / .14) + r * .55 * cos(a), up2 + r * sin(a) - (s > 0 ? .012 * v : .0 * v)] }), brow, 0, 0, 0, h)
    })
    put(ball, blush, 0, .243, -.028, h, [.056, .06, .05]); [-1, 1].forEach(function (s) { put(ball, blush, s * .042, .222, -.04, h, [.028, .03, .025]) })
    // the beard follows his jaw; how far it goes past the chin is what changes
    var LONG = full ? .125 : .035, WIDE = full ? .062 : 0
    function rh(z) { return .236 * Math.sqrt(Math.max(.1, 1 - z * z / .0625)) }
    put(skinOf(180, 26, function (u, v) {
      var a = mix(-1.92, 1.92, u), q = Math.abs(a) / 1.92, top = along([[0, -.128], [.2, -.112], [.42, -.06], [.7, -.015], [1, .1]], q), bot = mix(full ? -.255 : -.236, full ? -.05 : .01, Math.pow(q, 1.7)) - LONG * Math.exp(-Math.pow(a / (full ? .8 : .62), 2)), w = MS.clamp((v - .12) / .88, 0, 1), z = mix(bot, top, w), r = rh(Math.max(z, -.2)) * (z < -.2 ? 1 - .75 * Math.pow((-.2 - z) / (.09 + LONG), 1.5) : 1), th = (.034 + .02 * (1 - q) + WIDE * (1 - .5 * q)) * Math.pow(sin(PI * mix(.12, 1, w)), .6), ph = 30 * a + 5 * sin(z * 17 + 2.2 * a) + 2.4 * sin(5 * a), ridge = (full ? .0125 : .004) * (cos(ph) + .45 * cos(2.3 * ph + 1)) * sin(PI * w)
      if (v < .12) { var k = v / .12; return [r * .6 * k * sin(a), r * .56 * k * cos(a) + .03, bot + .02 * (1 - k)] } r = Math.max(.02, r) + th + ridge; return [r * sin(a), r * .93 * cos(a) + (z < -.2 ? .02 : 0) * (1 - q), z]
    }), hair, 0, 0, 0, h)
    ;[-1, 1].forEach(function (s) { put(skinOf(16, 14, function (u, v) { var a = u * 2 * PI, r = along([[0, .012], [.3, .03], [.7, .019], [1, .002]], v), x = s * mix(.004, full ? .165 : .118, v); return [x, .232 - 2.6 * x * x + r * .55 * cos(a), -.076 - .03 * sin(v * 2.4) + (s > 0 ? .05 : .03) * v * v + r * .8 * sin(a) * s] }), hair, 0, 0, 0, h) })
    put(limb([[-.055, .222, -.112], [0, .236, -.128], [.05, .224, -.114], [.076, .206, -.094]], .0085), mt('#7a2f35', .7, .05), 0, 0, 0, h)
    put(skinOf(150, 12, function (u, v) { var a = mix(1.55, 2 * PI - 1.55, u), q = Math.abs(u - .5) * 2, z = mix(-.2 + .1 * Math.pow(q, 3), .13, v), th = .03 * Math.pow(sin(PI * mix(.06, .8, v)), .5) * (1 - .4 * Math.pow(q, 6)) + .005 * cos(34 * a + 4 * sin(z * 15)) * (1 - v), r = .236 * Math.sqrt(Math.max(.1, 1 - z * z / .0625)) + th - (v === 0 ? .03 : 0); return [r * sin(a), r * .94 * cos(a), z] }), hair, 0, 0, 0, h)
    // the pin on his hood: one brass hexagon
    var pin = M.cyl(.036, .036, .012, 6); pin.rotateX(-PI / 2); put(pin, mt('#e0b25a', .3, .25, .7), .172, .165, .775).rotation.z = -.55; var pn = M.cyl(.024, .024, .016, 6); pn.rotateX(-PI / 2); put(pn, neon, .172, .165, .775).rotation.z = -.55
    if (look.glasses) { [-1, 1].forEach(function (s) { put(new T.TorusGeometry(.07, .0062, 10, 40), steel, s * .083, .238, .032, h).rotation.x = PI / 2; put(limb([[s * .148, .23, .04], [s * .215, .11, .045], [s * .232, 0, .03]], .0055), steel, 0, 0, 0, h) }); put(limb([[-.016, .243, .045], [0, .25, .05], [.016, .243, .045]], .0058), steel, 0, 0, 0, h) }
    // the beanie: a ribbed fold low on his brow and a slouch that falls back and to one side
    bn.position.set(0, -.02, .138); bn.rotation.set(.13, .05, 0); h.add(bn); put(ribbed(.243, -.02, .09, 38, .97, .006), knit, 0, 0, 0, bn).scale.set(1.03, 1.03, 1); put(ribbed(.236, -.035, .115, 38, .97, .001), knit, 0, 0, 0, bn)
    put(skinOf(152, 26, function (u, v) { var a = -PI / 2 + u * 2 * PI, R = along([[0, .24], [.2, .268], [.42, .24], [.64, .17], [.84, .115], [.95, .066], [1, .004]], v), c = [along([[0, 0], [.3, -.01], [1, -.44]], v), along([[0, 0], [.4, -.05], [1, -.16]], v), along([[0, .07], [.45, .19], [.7, .2], [1, .04]], v)], t = along([[0, 0], [.5, .3], [1, .8]], v), t2 = along([[0, 0], [.3, .08], [1, 1.7]], v), k = R * (1 + .02 * sin(v * 20 + 1.6 * sin(a * 2 + 1))) + .0055 * cos(38 * a) * (1 - v), y = k * sin(a) * .97; var X0 = k * cos(a), Z0 = y * sin(t); return [c[0] + X0 * cos(t2) - Z0 * sin(t2), c[1] + y * cos(t), c[2] + X0 * sin(t2) + Z0 * cos(t2)] }), knit, 0, 0, 0, bn)
    // headphones
    if (look.phones === 'ears') { var bd = new T.TorusGeometry(.292, .02, 10, 44, PI); bd.rotateX(PI / 2); bd.scale(1, 1, 1.18); put(bd, black, 0, -.02, .05, h); [-1, 1].forEach(function (s) { var c = M.cyl(.088, .08, .07, 28); c.rotateY(s * PI / 2); put(c, black, s * .226, -.01, .02, h); put(new T.TorusGeometry(.06, .01, 8, 30), neon, s * .3, -.01, .02, h).rotation.y = PI / 2 }) }
    else { put(limb([[.175, .12, .9], [.215, -.03, .945], [.12, -.21, .99], [-.12, -.21, .99], [-.215, -.03, .945], [-.175, .12, .9]], .019), black); [-1, 1].forEach(function (s) { var c = new T.Group; c.position.set(s * .162, .165, .868); c.rotation.set(-1.2, 0, 0); c.rotation.order = 'ZXY'; c.rotation.z = -s * .5; up.add(c); put(M.cyl(.074, .068, .055, 28), black, 0, 0, 0, c); put(new T.TorusGeometry(.05, .009, 8, 30), neon, 0, 0, .056, c); put(M.cyl(.036, .036, .058, 24), steel, 0, 0, 0, c); K.fuse(c) }) }
    // the mark
    var cv = K.sewn, w = .33, hh = w / 1.2; me.chest = put(skinOf(20, 14, function (u, v) { var x = mix(w / 2, -w / 2, u), z = .478 + v * hh, r = along(TOR.slice(0, 6).map(function (q) { return [q[1], q[0]] }), z) + .012; return [x, .8 * Math.sqrt(r * r - x * x), z] }), cv); me.chest.renderOrder = 3
    var n = 21, uv = []; for (var j = 0; j <= 14; j++) for (var i = 0; i < n; i++) uv.push(i / 20, j / 14); me.chest.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    K.fuse(up); K.fuse(h); K.fuse(bn); me.hand(-1, -.25, .1, .44); me.hand(1, .25, .1, .44); return me
  }
})()
