/* 2B görünüm: WebGL yoksa (ya da 3B çok yavaşsa ve öğrenci öneriyi kabul ederse) site WebGL'siz çalışır.
   - Tanecik kartları: aynı THREE sahnesi Canvas 2D ile çizilir; ekleme, dokunma, çevirme ve canlandırma değişmez.
   - Laboratuvar: 3B sahneden sabit kamerayla (CAM) alınmış görseller; benzetim, sıcaklık ve grafik aynen çalışır.
   - Kaplar (5–7. aşama): saydam zeminli görseller; işaret halkası ve etiketler kartın kendi sahnesinden gelir.
   Görseller gorsel/2b/ klasöründedir ve yalnız bu görünümde yüklenir. */
(function (T) {
  'use strict';
  const PREF = 'tuy-gorunum', OTO = 'tuy-2b-oto', DON = 'tuy-2b-don';
  const oku = (d, k) => { try { return d.getItem(k); } catch (e) { return null; } };
  const yaz = (d, k, v) => { try { if (v == null) d.removeItem(k); else d.setItem(k, v); } catch (e) { /* özel pencere */ } };
  const ses = (function () { try { return sessionStorage; } catch (e) { return { getItem: () => null, setItem() {}, removeItem() {} }; } })();
  const yer = (function () { try { return localStorage; } catch (e) { return ses; } })();
  const glVar = (function () {
    try { const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl'); if (!g) return false; const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); return true; } catch (e) { return false; }
  })();
  const Iki = T.Iki = { glVar, on: !glVar || oku(yer, PREF) === '2b' || !!oku(ses, OTO) };

  /** Görünümü değiştir: sayfa yeniden açılır, kayıtlı ilerleme ve aşama korunur */
  const ac = () => { try { T.State.save(); } catch (e) { /* */ } yaz(ses, DON, '1'); location.reload(); };
  Iki.sec = function (iki) { yaz(yer, PREF, iki ? '2b' : null); yaz(ses, OTO, null); if (!iki) yaz(ses, 'tuy-3b-dene', '1'); ac(); };
  Iki.oto = function () { yaz(ses, OTO, '1'); ac(); };
  /** Sayfa görünüm değişimi için mi yeniden açıldı? (karşılama sayfası atlanır, kısa bilgi verilir) */
  Iki.donus = function () {
    const d = oku(ses, DON), dene = oku(ses, 'tuy-3b-dene'); yaz(ses, DON, null); yaz(ses, 'tuy-3b-dene', null);
    if (Iki.on && (dene || oku(ses, OTO))) setTimeout(() => T.U.toast(dene ? 'Bu cihazda 3B görünüm açılamadı. 2B görünümle devam ediyorsun.' : '3B görünüm durdu. 2B görünümle devam ediyorsun.', 5000), 700);
    // cihazda 3B hiç yoksa ilk açılışta bir kez söylenir (öneriyi kabul edene söylenmez)
    else if (!glVar && !oku(yer, 'tuy-2b-ipucu')) { yaz(yer, 'tuy-2b-ipucu', '1'); setTimeout(() => T.U.toast('Bu cihazda 3B görünüm yok, 2B görünümle açıldı.', 5000), 1200); }
    return !!d;
  };
  /** Kullanırken 3B bağlam kaybolur ve geri gelmezse 2B'ye geç */
  Iki.izle = function () {
    if (Iki.on) return;
    ['lab-canvas', 'model-canvas'].forEach((id) => {
      const c = document.getElementById(id); let z = 0;
      const bekle = () => { clearTimeout(z); z = setTimeout(() => { if (document.hidden) bekle(); else Iki.oto(); }, 4000); };
      c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); bekle(); });
      c.addEventListener('webglcontextrestored', () => { clearTimeout(z); });
    });
  };
  /* ---------------- Yavaş cihazda 2B önerisi ----------------
     Laboratuvar ve tanecik döngüleri art arda çizdikleri her karede Iki.olc() çağırır. Ortalama kare süresi
     toplam 6 sn boyunca 20 kare/sn'nin altında kalırsa öneri bir kez çıkar; "3B'de kal" denirse bu cihazda yinelenmez. */
  const SORMA = 'tuy-2b-sorma', YAVAS = 50, SURE = 6000;
  const olcum = {};
  Iki.yavas = false;
  let sorma = !!oku(yer, SORMA), gorundu = 0; // gorundu: sekmeye dönüldüğü an
  document.addEventListener('visibilitychange', () => { gorundu = performance.now(); });
  Iki.olc = function (ad, bas) { // bas: çizim yeni başlıyor, aradaki boşluk sayılmaz
    if (Iki.on || Iki.yavas || sorma) return;
    const o = olcum[ad] || (olcum[ad] = { son: 0, ort: 16, top: 0, n: 0 }), t = performance.now(), ms = Math.min(1000, t - o.son);
    o.son = t;
    if (bas || document.hidden || t - gorundu < 3000) return;
    o.ort += (ms - o.ort) * 0.12;
    if (o.ort > YAVAS) { o.top += ms; o.n++; } else { o.top = Math.max(0, o.top - ms * 2); if (!o.top) o.n = 0; }
    if (o.top > SURE && o.n > 6) { Iki.yavas = true; oner(); }
  };
  /** Deney sürerken, bir pencere ya da rehber açıkken ve kart büyütülmüşken sorma */
  const mesgul = () => {
    const d = document, L = T.Lab, S = T.State.data;
    return d.hidden || ['pouring', 'reacting'].includes(L.state) || (T.App.current === 1 && L.state === 'done' && !S.done[1]) ||
      !!d.querySelector('#modal:not(.hidden), #intro, body.tut-on, .kart-acik, .s7-mov, #settings-menu:not(.hidden)');
  };
  function oner() {
    if (mesgul()) { setTimeout(oner, 1000); return; }
    const h = T.U.h, kok = document.documentElement, kapat = () => { k.remove(); ro.disconnect(); window.removeEventListener('resize', olcu); kok.classList.remove('iki-soru'); };
    const k = h('div', { id: 'iki-oner', role: 'dialog', 'aria-labelledby': 'iki-oner-b' },
      h('p', { id: 'iki-oner-b', text: '3B görünüm bu cihazda yavaş çalışıyor. 2B’ye geçmek ister misin?' }),
      h('small', { text: 'Kaldığın yerden devam edersin.' }),
      h('div', null,
        h('button.btn.ghost', { type: 'button', text: '3B’de kal', onclick: () => { sorma = true; yaz(yer, SORMA, '1'); kapat(); } }),
        h('button.btn.primary', { type: 'button', text: '2B’ye geç', onclick: () => { if (mesgul()) { kapat(); oner(); return; } Iki.sec(true); } })));
    document.body.appendChild(k);
    // telefonda kutu düğmeleri örtmesin: çalışma alanı kutunun boyu kadar kısalır (style.css, .iki-soru)
    const olcu = () => { const b = k.offsetHeight; if (b) kok.style.setProperty('--iki-h', (b + 14) + 'px'); };
    const ro = new ResizeObserver(olcu); ro.observe(k); window.addEventListener('resize', olcu);
    kok.classList.add('iki-soru'); olcu();
  }
  if (!Iki.on || typeof THREE === 'undefined') return;
  document.documentElement.classList.add('iki-b');

  /* ---------------- Görseller ---------------- */
  const etiket = ((document.querySelector('script[src*="js/core/iki-b.js"]') || {}).src || '').match(/\?v=[^&#]+/);
  const depo = {};
  const gorsel = Iki.gorsel = function (ad) {
    if (depo[ad]) return depo[ad];
    const i = depo[ad] = new Image();
    i.onload = () => { i.hazir = true; if (T.Lab && T.Lab.ready) T.Lab.wake(0.8); };
    i.src = 'gorsel/2b/' + ad + '.webp' + (etiket ? etiket[0] : '');
    return i;
  };

  /* ---------------- Laboratuvar ---------------- */
  // görsellerin çekildiği sabit kamera: kare kadraj, yarı genişlik = 0,62 × uzaklık
  const CAM = { fov: 2 * Math.atan(0.62) * 180 / Math.PI, t: [-0.07, 0.985, 0.17], d: 0.95, phi: 0.95 };
  const REG = [0.31, 0.37, 0.67, 0.64], GEAR = [0.22, 0.44, 0.44, 0.64]; // görsellerin tam kare içindeki yeri (0–1)
  Iki.CAM = CAM; Iki.REG = REG; Iki.GEAR = GEAR;
  const kameraKur = Iki.kameraKur = (c) => { const [x, y, z] = CAM.t; c.fov = CAM.fov; c.aspect = 1; c.position.set(x, y + CAM.d * Math.cos(CAM.phi), z + CAM.d * Math.sin(CAM.phi)); c.lookAt(x, y, z); c.updateProjectionMatrix(); c.updateMatrixWorld(); return c; };
  const kareAdi = () => {
    const L = T.Lab, s = L.sim, a = L.pourAnim, r = L.reaction;
    if (!r) return null;
    if (!s || !s.started) return r.id + '-once';
    if (a && ['settle', 'pour', 'stop'].includes(a.phase)) return r.id + '-dok';
    const D = L.obsDuration();
    return r.id + (L.state === 'done' || s.t > D * 0.9 ? '-son' : s.t > D * 0.5 ? '-t2' : '-t1');
  };
  let kare = null, eski = null, gecis = 0, lcdM = null;
  function labCiz(x, cv, p) {
    const L = T.Lab, c = L.camera, v = c && c.view; if (!v || !L.thermo) return;
    const N = v.fullWidth, ox = -v.offsetX, oy = -v.offsetY, W = cv.width / p, H = cv.height / p;
    const koy = (i, R) => { if (i && i.hazir) x.drawImage(i, ox + R[0] * N, oy + R[1] * N, (R[2] - R[0]) * N, (R[3] - R[1]) * N); };
    x.setTransform(p, 0, 0, p, 0, 0); x.globalAlpha = 1; x.imageSmoothingQuality = 'high';
    const m = gorsel(document.documentElement.getAttribute('data-theme') === 'light' ? 'masa-acik' : 'masa-koyu');
    x.fillStyle = '#3b4147'; x.fillRect(0, 0, W, H);
    if (m.hazir) {
      const w = m.width, h = m.height;
      koy(m, [0, 0, 1, 1]);
      // görselin dışında kalan kenarlar: en dıştaki çizgi uzatılır
      if (ox > 0) x.drawImage(m, 0, 0, 1, h, 0, oy, ox + 1, N);
      if (ox + N < W) x.drawImage(m, w - 1, 0, 1, h, ox + N - 1, oy, W - ox - N + 1, N);
      if (oy > 0) x.drawImage(m, 0, 0, w, 1, ox, 0, N, oy + 1);
      if (oy + N < H) x.drawImage(m, 0, h - 1, w, 1, Math.min(0, ox), oy + N - 1, Math.max(W, N), H - oy - N + 1);
    }
    const ad = kareAdi();
    if (ad !== kare && (!ad || gorsel(ad).hazir)) { eski = kare; kare = ad; gecis = performance.now(); L.wake(0.7); }
    const k = Math.min(1, (performance.now() - gecis) / 450);
    if (eski && k < 1) koy(depo[eski], REG);
    if (kare) { x.globalAlpha = eski && k < 1 ? k : 1; koy(depo[kare], REG); x.globalAlpha = 1; }
    const g = L.safetyGear;
    if (kare && g && g.visible) { x.globalAlpha = L.safetyAnim ? Math.max(0, 1 - L.safetyAnim.t / 0.7) : 1; koy(gorsel('koruyucu'), GEAR); x.globalAlpha = 1; }
    // beyaz duman canlı çizilir (görsellerde yoktur)
    if (kare && L.smoke && L.smoke.items.length) {
      const u = new THREE.Vector3(), tan = Math.tan(CAM.fov * Math.PI / 360);
      L.smoke.items.forEach((o) => {
        u.copy(o.position).applyMatrix4(c.matrixWorldInverse); const r = o.scale.x / (2 * -u.z * tan) * N;
        u.applyMatrix4(c.projectionMatrix); x.save(); x.globalAlpha = Math.max(0, Math.min(1, o.material.opacity));
        x.translate((u.x + 1) / 2 * W, (1 - u.y) / 2 * H); x.rotate(-o.material.rotation); x.drawImage(o.material.map.image, -r / 2, -r / 2, r, r); x.restore();
      });
    }
    // termometre ekranı canlı çizilir: görseldeki değer değil, benzetimdeki değer okunur
    if (kare) {
      if (!lcdM) L.thermo.meter.traverse((o) => { if (o.material && o.material.map === L.thermo.lcd) lcdM = o; });
      if (lcdM) {
        lcdM.updateWorldMatrix(true, false);
        const g2 = lcdM.geometry.parameters, q = (a, b) => { const u = new THREE.Vector3(a * g2.width / 2, b * g2.height / 2, 0).applyMatrix4(lcdM.matrixWorld).project(c); return [(u.x + 1) / 2 * W, (1 - u.y) / 2 * H]; };
        const A = q(-1, 1), B = q(1, 1), C = q(-1, -1), im = L.thermo.lcd.image, iw = im.width, ih = im.height;
        x.save(); x.transform((B[0] - A[0]) / iw, (B[1] - A[1]) / iw, (C[0] - A[0]) / ih, (C[1] - A[1]) / ih, A[0], A[1]); x.drawImage(im, 0, 0); x.restore();
      }
    }
  }
  /** Laboratuvar denetleyicisini sabit görsele uyarla (App.start, Lab.init'ten önce çağırır) */
  Iki.kur = function () {
    const L = T.Lab, U = T.U;
    L.canRoom = false;
    T.OrbitLite.prototype.update = function () {};
    T.OrbitLite.prototype._zoom = function () {};
    // görüş: ilgilenilen kutu boş alana sığacak kadar büyütülür; kamera yerinde durur, yalnız kadraj kayar
    const P0 = kameraKur(new THREE.PerspectiveCamera(50, 1, 0.05, 40)), v = new THREE.Vector3();
    const kutu = () => {
      const m = L.thermo.meter.position; let b, d = 0.045;
      if (L.thermoZoom) { b = [m.x - 0.035, m.x + 0.035, m.y, m.y + 0.09, m.z]; d = 0.01; } else b = L._interest(L.state === 'idle' ? 'done' : L.state);
      const r = [9, 9, -9, -9];
      for (const X of [b[0], b[1]]) for (const Y of [b[2], b[3]]) for (const Z of [b[4] - d, b[4] + d]) { v.set(X, Y, Z).project(P0); r[0] = Math.min(r[0], v.x); r[1] = Math.min(r[1], -v.y); r[2] = Math.max(r[2], v.x); r[3] = Math.max(r[3], -v.y); }
      return r;
    };
    let g = null;
    L._updateOffset = function (dt, force) {
      const f = L._fr || (L._fr = L.freeRect()), b = kutu(), s = Math.min(f.w * 0.86 / (b[2] - b[0]), f.h * 0.7 / (b[3] - b[1]));
      const h = { s, x: f.x - (b[0] + b[2]) / 2 * s, y: f.y - (b[1] + b[3]) / 2 * s, W: f.W, H: f.H };
      const k = !g || force ? 1 : 1 - Math.exp(-dt * 6);
      if (g && !force && g.W === h.W && g.H === h.H && Math.abs(h.s - g.s) < 0.1 && Math.abs(h.x - g.x) < 0.1 && Math.abs(h.y - g.y) < 0.1) return false;
      g = g ? { s: g.s + (h.s - g.s) * k, x: g.x + (h.x - g.x) * k, y: g.y + (h.y - g.y) * k, W: h.W, H: h.H } : h;
      kameraKur(L.camera); L.camera.setViewOffset(2 * g.s, 2 * g.s, g.s - g.x, g.s - g.y, h.W, h.H);
      return true;
    };
    // küçük behere dokunmak dökümü başlatır (görselde beher sürüklenmez)
    const bas = L._pointerDown;
    L._pointerDown = function (e) { bas.call(L, e); if (L.dragging) { L.dragging = null; L.renderer.domElement.style.cursor = ''; L.pour(); } return true; };
    L.on('state', (st) => { if (st === 'ready') { ['once', 'dok', 't1', 't2', 'son'].forEach((n) => gorsel(L.reaction.id + '-' + n)); gorsel('koruyucu'); } });
  };

  /* ---------------- Kaplar (makroskobik kartlar) ---------------- */
  // görseller: hedef (0; 0,0625; 0), uzaklık 0,6, eğim 0,12, fov 44°, kare
  Iki.KAP = { t: [0, 0.0625, 0], d: 0.6, pitch: 0.12, fov: 44, asp: 1 };
  Iki.kap = function (id, s) {
    const i = gorsel('kap-' + id + '-' + (s === 'before' ? 'once' : 'son'));
    const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: { image: i }, transparent: true })), h = 2 * Iki.KAP.d * Math.tan(Iki.KAP.fov * Math.PI / 360);
    o.position.set(...Iki.KAP.t); o.scale.set(h * Iki.KAP.asp, h, 1); o.userData.noFit = true; o.userData.zemin = true; o.raycast = () => {};
    return o;
  };

  /* ---------------- Çizici: THREE.WebGLRenderer yerine ---------------- */
  const V = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3(), M = new THREE.Matrix4();
  const L = new THREE.Vector3(3, 5, 6).normalize(), css = (c, k, a) => { const q = c.clone().convertLinearToSRGB(); const f = (v) => Math.round(255 * Math.max(0, Math.min(1, k < 0 ? v * (1 + k) : v + (1 - v) * k))); return `rgba(${f(q.r)},${f(q.g)},${f(q.b)},${a})`; };
  class R2 {
    constructor(o) { this.domElement = (o && o.canvas) || document.createElement('canvas'); this.x = this.domElement.getContext('2d'); this.pr = 1; this.vp = null; this.sc = null; this.st = false; this.shadowMap = {}; this.capabilities = { getMaxAnisotropy: () => 1, isWebGL2: false }; this.info = { render: {}, memory: {}, programs: [] }; this.autoClear = true;
      return new Proxy(this, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' ? () => null : undefined)), set: (t, k, v) => { t[k] = v; return true; } }); }
    // netlik değişince tuval de yeniden boyutlanır (three.js gibi); yoksa çizilen termometre ekranı cihazdan kayar
    setPixelRatio(p) { this.pr = p; if (this.w) this.setSize(this.w, this.h); } getPixelRatio() { return this.pr; }
    setSize(w, h) { this.w = w; this.h = h; this.domElement.width = Math.round(w * this.pr); this.domElement.height = Math.round(h * this.pr); }
    setViewport(x, y, w, h) { this.vp = [x, y, w, h]; } setScissor(x, y, w, h) { this.sc = [x, y, w, h]; } setScissorTest(b) { this.st = b; }
    clear() { this.x.setTransform(1, 0, 0, 1, 0, 0); this.x.clearRect(0, 0, this.domElement.width, this.domElement.height); }
    render(scene, cam) {
      if (this.domElement.id === 'lab-canvas') { labCiz(this.x, this.domElement, this.pr); return; }
      const x = this.x, p = this.pr, cv = this.domElement, H = cv.height / p, vp = this.vp || [0, 0, cv.width / p, H];
      if (!this.st) this.clear();
      x.save(); x.setTransform(p, 0, 0, p, 0, 0);
      if (this.st && this.sc) { x.beginPath(); x.rect(this.sc[0], H - this.sc[1] - this.sc[3], this.sc[2], this.sc[3]); x.clip(); }
      scene.updateMatrixWorld(); if (!cam.parent) cam.updateMatrixWorld();
      const ortho = cam.isOrthographicCamera, ox = vp[0], oy = H - vp[1] - vp[3], w = vp[2], h = vp[3], f = ortho ? 0 : h / 2 / Math.tan(cam.fov * Math.PI / 360);
      const pro = (v) => { S.copy(v).applyMatrix4(cam.matrixWorldInverse); const d = -S.z; if (ortho) return [ox + v.x, oy + h - v.y, d]; return [ox + w / 2 + S.x * f / d, oy + h / 2 - S.y * f / d, d]; };
      const it = [];
      const gez = (o) => { if (!o.visible) return; const m = o.material, g = o.geometry;
        if (m && m.visible === false) return o.children.forEach(gez);
        if (o.isSprite && m.map && m.map.image && m.map.image.hazir !== undefined ? m.map.image.hazir : o.isSprite && m.map && m.map.image && !(m.map.image instanceof Image)) { V.setFromMatrixPosition(o.matrixWorld); const q = pro(V); o.getWorldScale(A); it.push({ t: 's', o, q, w: A.x * f / q[2], h: A.y * f / q[2], d: o.userData.zemin ? 1e6 : m.depthTest === false ? -1e3 + q[2] : q[2] - 0.05, a: m.opacity }); }
        else if (o.isMesh && g && m && !Array.isArray(m) && m.colorWrite !== false) {
          const sp = g.type === 'SphereGeometry' && (!g.parameters.thetaLength || g.parameters.thetaLength > 3.1);
          if (sp && !o.isInstancedMesh) { V.setFromMatrixPosition(o.matrixWorld); const q = pro(V); o.getWorldScale(A); const r = A.x * g.parameters.radius * f / q[2]; if (m.opacity > 0.01 && r > 0.2) it.push({ t: 'k', q, r, m, d: q[2] }); }
          else if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); V.setFromMatrixPosition(M); const q = pro(V); const r = M.getMaxScaleOnAxis() * ((g.parameters && g.parameters.radius) || 0.5) * f / q[2]; if (r > 0.15) it.push({ t: 'k', q, r, m, d: q[2] }); } }
          else if (g.attributes.position) { const P = g.attributes.position, I = g.index, n = I ? I.count : P.count; if (n > 60000) return; const dr = g.drawRange, s0 = dr.start, e = Math.min(n, dr.start + dr.count);
            for (let i = s0; i + 2 < e; i += 3) { const [a, b, c] = I ? [I.getX(i), I.getX(i + 1), I.getX(i + 2)] : [i, i + 1, i + 2]; A.fromBufferAttribute(P, a).applyMatrix4(o.matrixWorld); B.fromBufferAttribute(P, b).applyMatrix4(o.matrixWorld); C.fromBufferAttribute(P, c).applyMatrix4(o.matrixWorld); const qa = pro(A), qb = pro(B), qc = pro(C), al = (qb[0] - qa[0]) * (qc[1] - qa[1]) - (qc[0] - qa[0]) * (qb[1] - qa[1]); if (!ortho && ((m.side === 0 && al > 0) || Math.abs(al) < 0.05)) continue; N.copy(B).sub(A).cross(C.sub(A)).normalize(); it.push({ t: 't', q: [qa, qb, qc], l: Math.abs(N.dot(L)), m, d: Math.max(qa[2], qb[2], qc[2]) * 0.5 + (qa[2] + qb[2] + qc[2]) / 6 }); } } }
        else if (o.isLine && g.attributes.position) { const P = g.attributes.position, st = o.isLineSegments ? 2 : 1, I = g.index, n = I ? I.count : P.count; for (let i = 0; i + 1 < n; i += st) { A.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(o.matrixWorld); B.fromBufferAttribute(P, I ? I.getX(i + 1) : i + 1).applyMatrix4(o.matrixWorld); const a = pro(A), b = pro(B); it.push({ t: 'c', a, b, m, d: (a[2] + b[2]) / 2 }); } }
        o.children.forEach(gez); };
      gez(scene); it.sort((a, b) => b.d - a.d); 
      for (const i of it) { const m = i.m, al = m ? (m.transparent ? m.opacity : 1) : 1;
        if (i.t === 'k') { const [X, Y] = i.q, r = i.r, g = x.createRadialGradient(X - r * 0.35, Y - r * 0.42, r * 0.05, X, Y, r); if (m.isMeshBasicMaterial) { x.fillStyle = css(m.color, 0, al); } else { g.addColorStop(0, css(m.color, 0.75, al)); g.addColorStop(0.22, css(m.color, 0.22, al)); g.addColorStop(0.62, css(m.color, -0.04, al)); g.addColorStop(1, css(m.color, -0.55, al)); x.fillStyle = g; } x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); }
        else if (i.t === 's') { x.globalAlpha = i.a; const c = i.o.center; x.drawImage(i.o.material.map.image, i.q[0] - i.w * c.x, i.q[1] - i.h * (1 - c.y), i.w, i.h); x.globalAlpha = 1; }
        else if (i.t === 'c') { x.strokeStyle = css(m.color, 0, al); x.lineWidth = 1; x.beginPath(); x.moveTo(i.a[0], i.a[1]); x.lineTo(i.b[0], i.b[1]); x.stroke(); }
        else { if (ortho) { x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; } else { const ta = m.transmission ? 0.05 : al; if (ta < 0.004) continue; x.fillStyle = css(m.color || new THREE.Color(0xcccccc), m.isMeshBasicMaterial ? 0 : -0.45 + i.l * 0.5, ta); }
          x.beginPath(); x.moveTo(i.q[0][0], i.q[0][1]); x.lineTo(i.q[1][0], i.q[1][1]); x.lineTo(i.q[2][0], i.q[2][1]); x.closePath(); x.fill(); if (!ortho && al > 0.9 && !m.transmission) { x.strokeStyle = x.fillStyle; x.lineWidth = 0.6; x.stroke(); } x.globalCompositeOperation = 'source-over'; } }
      x.restore();
    }
  }
  THREE = Object.assign({}, THREE, { WebGLRenderer: R2, PMREMGenerator: class { fromScene() { return { texture: null }; } fromEquirectangular() { return { texture: null }; } dispose() {} } });
})(window.TUY = window.TUY || {});
